const apply = (current, update) => typeof update === "function" ? update(current) : update;
const command = (kind, row) => ({ kind, row });

export async function submitAppointmentStatus(appointments, intent, write, refresh) {
  const { appointmentId, expectedStatus, status, cancelReason } = intent;
  if (!["completed", "cancelled"].includes(status)) return { outcome: "conflict" };
  const classify = (rows) => {
    const appointment = rows.find(row => row.id === appointmentId);
    if (appointment?.status === status) return "already-applied";
    if (appointment?.status !== expectedStatus || !["confirmed", "no-show"].includes(expectedStatus)) {
      return "conflict";
    }
    return null;
  };
  const stale = classify(appointments);
  if (stale) return { outcome: stale };
  try {
    const kind = expectedStatus === "no-show" ? "resolve-no-show" : "status";
    const snapshot = await write([command(kind, { appointmentId, status, cancelReason })]);
    return { outcome: "applied", snapshot };
  } catch {
    try {
      const snapshot = await refresh();
      const outcome = classify(snapshot.appointments);
      if (outcome) return { outcome, snapshot };
    } catch {
      // Keep the previous server snapshot if reconciliation fails.
    }
    return { outcome: "failed" };
  }
}

export function appointmentCommands(current, update) {
  const records = new Map(current.map((row) => [row.id, row]));
  return apply(current, update).flatMap((row) => {
    if (row.id == null) return [command("booking", row)];
    const previous = records.get(row.id);
    if (!previous || row === previous) return [];

    const appointmentId = row.id;
    const changes = [];
    if (row.meetingLink !== previous.meetingLink) changes.push(command("link", { appointmentId, meetingLink: row.meetingLink }));
    if (row.sessionNotes !== previous.sessionNotes && row.sessionNotes) {
      changes.push(command("note", { appointmentId, content: row.sessionNotes.summary }));
    }
    if (row.isPaid !== previous.isPaid) changes.push(command("payment", { appointmentId, paid: row.isPaid }));
    if (row.review && !previous.hasReview) changes.push(command("review", { ...row.review, appointmentId }));
    if (row.exercises !== previous.exercises) {
      const oldExercises = new Map(previous.exercises.map((exercise) => [exercise.id, exercise]));
      for (const exercise of row.exercises) {
        if (exercise !== oldExercises.get(exercise.id)) changes.push(command("exercise", { ...exercise, appointmentId }));
        oldExercises.delete(exercise.id);
      }
      for (const id of oldExercises.keys()) changes.push(command("exercise-delete", { appointmentId, id }));
    }
    return changes;
  });
}

export function patientCommands(current, update) {
  const records = new Map(current.map((row) => [row.id, row]));
  return apply(current, update).flatMap((row) => {
    if (row.id == null) return [];
    const previous = records.get(row.id);
    if (!previous || row === previous) return [];
    const changes = [];
    if (row.doctorNotes !== previous.doctorNotes) {
      changes.push(command("patient-note", { patientId: row.id, content: row.doctorNotes }));
    }
    if (row.medications !== previous.medications) {
      const ids = new Set(previous.medications.map(({ id }) => id));
      for (const medication of row.medications) {
        if (!ids.has(medication.id)) changes.push(command("medication", { ...medication, patientId: row.id }));
      }
    }
    return changes;
  });
}

export function progressCommands(current, update) {
  const groups = new Map(current.map((row) => [row.appointmentId, row.exercises]));
  return apply(current, update).flatMap(({ appointmentId, exercises }) => exercises
    .filter((row) => groups.get(appointmentId)?.find(({ id }) => id === row.id)?.completed !== row.completed)
    .map(({ id, completed }) => command("exercise-progress", { appointmentId, id, completed })));
}

export function notificationCommands(current, update) {
  const updated = new Map(apply(current, update).map(({ id, isRead }) => [id, isRead]));
  return current.filter(({ id, isRead }) => updated.has(id) && updated.get(id) !== isRead)
    .map(({ id }) => command("notification", { id, isRead: updated.get(id) }));
}

export function preferenceCommands(preferences, key, update) {
  return [command("preference", { key, value: apply(preferences[key], update) })];
}
