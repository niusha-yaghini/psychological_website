import { dateTime, normalizeStatus, toEnglishDigits } from "../../src/utils/clinicDates.js";
import type { initialData } from "./index.js";

type Dataset = typeof initialData;

function unique<T>(label: string, records: readonly T[], key: (row: T) => number | string) {
  const result = new Map<number | string, T>();
  for (const row of records) {
    const id = key(row);
    if ((typeof id === "number" && (!Number.isSafeInteger(id) || id <= 0)) || (typeof id === "string" && id.trim() === "")) {
      throw new Error(`Initial data: invalid ${label} identifier ${id}.`);
    }
    if (result.has(id)) throw new Error(`Initial data: duplicate ${label} identifier ${id}.`);
    result.set(id, row);
  }
  return result;
}

function reference<T>(rows: Map<number | string, T>, key: number | string, source: string, target: string): T {
  const found = rows.get(key);
  if (!found) throw new Error(`Initial data: ${source} references missing ${target} ${key}.`);
  return found;
}

type AppointmentInterval = {
  id: number; doctorId: number; patientId: number; startAt: Date; endAt: Date;
};

export function checkAppointmentOverlaps(rows: AppointmentInterval[], managedIds?: ReadonlySet<number>) {
  const ordered = [...rows].sort((first, second) => first.startAt.getTime() - second.startAt.getTime());
  for (const [index, row] of ordered.entries()) {
    for (let next = index + 1; next < ordered.length && ordered[next].startAt < row.endAt; next++) {
      const other = ordered[next];
      if (managedIds && !managedIds.has(row.id) && !managedIds.has(other.id)) continue;
      const participant = row.doctorId === other.doctorId ? "doctor" : row.patientId === other.patientId ? "patient" : null;
      if (participant) throw new Error(`Initial data: appointment ${row.id} overlaps appointment ${other.id} for the same ${participant}.`);
    }
  }
}

export function validateInitialData(data: Dataset) {
  const doctors = unique("doctor", data.doctors, ({ id }) => id);
  const patients = unique("patient", data.patients, ({ id }) => id);
  const appointments = unique("appointment", data.appointments, ({ id }) => id);
  const profiles = { doctor: doctors, patient: patients };
  const profileKey = ({ role, profileId }: { role: string; profileId: number }) => `${role}:${profileId}`;
  const users = unique("user profile", data.users, profileKey);
  unique("user phone", data.users, ({ phone }) => toEnglishDigits(phone).trim());
  unique("demo phone", data.demoAccounts, ({ phone }) => toEnglishDigits(phone).trim());
  unique("demo profile", data.demoAccounts, profileKey);
  const settings = unique("settings profile", data.settings, profileKey);
  for (const role of ["doctor", "patient"] as const) {
    for (const profileId of profiles[role].keys()) {
      const key = `${role}:${profileId}`;
      reference(users, key, key, "user");
      reference(settings, key, key, "settings");
    }
  }
  for (const row of [...data.users, ...data.settings, ...data.demoAccounts]) {
    const key = profileKey(row);
    const profilesForRole = profiles[row.role];
    if (!profilesForRole) throw new Error(`Initial data: invalid identity role on ${key}.`);
    reference(profilesForRole as Map<number | string, { id: number }>, row.profileId, key, row.role);
  }
  for (const row of [...data.users, ...data.demoAccounts]) {
    if (!/^\d{10}$/.test(row.phone)) throw new Error(`Initial data: invalid local phone format for ${profileKey(row)}.`);
  }
  const schedule = new Map<number, { startAt: Date; endAt: Date }>();
  const active: AppointmentInterval[] = [];
  for (const row of data.appointments) {
    const source = `appointment ${row.id}`;
    reference(doctors, row.doctorId, source, "doctor");
    reference(patients, row.patientId, source, "patient");
    const startAt = dateTime(row.date, row.startTime);
    const endAt = dateTime(row.date, row.endTime);
    if (!Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime()) || endAt <= startAt) throw new Error(`Initial data: invalid interval for ${source}.`);
    if (normalizeStatus(row.status) === "CONFIRMED") active.push({ ...row, startAt, endAt });
    schedule.set(row.id, { startAt, endAt });
  }

  checkAppointmentOverlaps(active);

  unique("exercise", data.exercises, ({ seedId }) => seedId);
  unique("exercise source key", data.exercises, ({ sourceKey }) => sourceKey);
  unique("session note appointment", data.sessionNotes, ({ appointmentId }) => appointmentId);
  unique("transaction appointment", data.transactions, ({ appointmentId }) => appointmentId);
  for (const exercise of data.exercises) {
    if (!/^demo:appointment:\d+:exercise:\d+$/.test(exercise.sourceKey)) {
      throw new Error(`Initial data: invalid stable source key for exercise ${exercise.seedId}.`);
    }
    reference(appointments, exercise.appointmentId, `exercise ${exercise.seedId}`, "appointment");
  }
  for (const note of data.sessionNotes) {
    reference(appointments, note.appointmentId, `session note for ${note.appointmentId}`, "appointment");
  }
  for (const transaction of data.transactions) {
    reference(appointments, transaction.appointmentId, `transaction for ${transaction.appointmentId}`, "appointment");
  }
  unique("medication", data.medications, ({ seedId }) => seedId);
  for (const row of data.medications) {
    reference(doctors, row.doctorId, `medication ${row.seedId}`, "doctor");
    reference(patients, row.patientId, `medication ${row.seedId}`, "patient");
  }
  unique("notification", data.notifications, ({ id }) => id);
  for (const row of data.notifications) {
    reference(patients, row.patientId, `notification ${row.id}`, "patient");
    if (!["system", "booking", "cancelled", "reminder", "exercise", "note", "payment", "review"].includes(row.type)) {
      throw new Error(`Initial data: invalid notification type for notification ${row.id}.`);
    }
    if (row.type !== "system" && row.appointmentId === undefined) {
      throw new Error(`Initial data: notification ${row.id} requires an appointment reference.`);
    }
    if (row.appointmentId !== undefined) {
      const appointment = reference(appointments, row.appointmentId, `notification ${row.id}`, "appointment");
      if (appointment.patientId !== row.patientId) {
        throw new Error(`Initial data: notification ${row.id} recipient is outside appointment ${appointment.id}.`);
      }
    }
  }
  unique("workshop", data.workshops, ({ seedId }) => seedId);
  unique("podcast", data.podcasts, ({ seedId }) => seedId);
  unique("clinic", data.clinics, ({ seedId }) => seedId);
  const questionnaires = unique("questionnaire", [data.questionnaire], ({ id }) => id);
  unique("question", data.questions, ({ seedId }) => seedId);
  unique("questionnaire order", data.questions, ({ questionnaireId, order }) => `${questionnaireId}:${order}`);
  for (const row of data.questions) {
    if (!Number.isSafeInteger(row.order) || row.order <= 0) {
      throw new Error(`Initial data: invalid question order ${row.order}.`);
    }
    reference(questionnaires, row.questionnaireId, `question ${row.order}`, "questionnaire");
  }
  return { users, appointments, schedule };
}
