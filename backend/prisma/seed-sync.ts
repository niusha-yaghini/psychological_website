import { isDeepStrictEqual } from "node:util";
import { Prisma } from "../src/generated/prisma/client.js";

type Fields = Record<string, unknown>;
type SeedModel = "user" | "doctor" | "patient" | "userSettings" | "workshop" | "podcast" |
  "clinic" | "siteSettings" | "demoIdentity" | "questionnaire" | "question" | "appointment" | "sessionNote" |
  "exercise" | "transaction" | "medication" | "notification";
type Row = Fields & { id: number; userId?: number };
type RecordKey = { id: number } | { userId: number };
type Delegate = {
  findUnique(args: { where: RecordKey }): Promise<Row | null>;
  findMany(args: { where: Fields }): Promise<Row[]>;
  create(args: { data: Fields }): Promise<Row>;
  update(args: { where: RecordKey; data: Fields }): Promise<Row>;
};

type Snapshot = Prisma.InputJsonValue | null;
const snapshot = (value: unknown): Snapshot => value === Prisma.DbNull || value === Prisma.JsonNull ? null : JSON.parse(JSON.stringify(value));
const immutableRelations: Partial<Record<SeedModel, readonly string[]>> = {
  doctor: ["userId"], patient: ["userId"], userSettings: ["userId"],
  appointment: ["doctorId", "patientId"], sessionNote: ["appointmentId", "doctorId"],
  exercise: ["appointmentId", "assignedById"], transaction: ["appointmentId"],
  medication: ["patientId", "doctorId"], notification: ["userId"],
};
const legacyIdentity: Partial<Record<SeedModel, readonly string[]>> = {
  exercise: ["appointmentId", "assignedById", "title", "type", "assignedDate"],
  transaction: ["appointmentId"],
  medication: ["patientId", "doctorId", "name", "startDate"],
  notification: ["userId", "title", "message", "createdAt"],
};

export function buildSynchronizer(tx: Prisma.TransactionClient, version: number) {
  const visited = new Set<string>();
  const counts = { created: 0, updated: 0, unchanged: 0 };

  async function sync(
    model: SeedModel,
    key: string,
    data: Fields,
    owned: readonly string[],
    legacyMatch?: Fields,
  ) {
    if (visited.has(key)) throw new Error(`Duplicate initial key: ${key}`);
    visited.add(key);
    const delegate = tx[model] as unknown as Delegate;
    const primaryKey = model === "demoIdentity" ? "userId" : "id";
    const metadata = await tx.seedRecord.findUnique({ where: { sourceKey: key } });
    const desired: Record<string, Snapshot> = Object.fromEntries(
      owned.filter((field) => data[field] !== undefined).map((field) => [field, snapshot(data[field])]),
    );

    if (!metadata) {
      const identity = legacyIdentity[model];
      const match = legacyMatch ?? (identity && Object.fromEntries(identity.map(field => [field, data[field]])));
      const matches = match ? await delegate.findMany({ where: match }) : [];
      if (matches.length) {
        const tracked = await tx.seedRecord.count({
          where: { model, recordId: { in: matches.map(row => row[primaryKey]!) } },
        });
        if (tracked !== matches.length) {
          throw new Error(`Untracked matching record for ${key}. Reconcile its ownership before seeding.`);
        }
        if (legacyMatch) {
          throw new Error(`Matching record already has a different Seed key for ${key}. Reconcile its ownership before seeding.`);
        }
      }
      const row = await delegate.create({ data });
      const recordId = row[primaryKey]!;
      await tx.seedRecord.create({ data: {
        sourceKey: key, model, recordId, datasetVersion: version, lastApplied: desired,
      } });
      counts.created++;
      return recordId;
    }

    if (metadata.model !== model || metadata.datasetVersion > version) {
      throw new Error(`Seed metadata is incompatible for ${key}`);
    }
    const where = primaryKey === "id" ? { id: metadata.recordId } : { userId: metadata.recordId };
    const row = await delegate.findUnique({ where });
    if (!row) throw new Error(`Seed-managed record missing for ${key}. Review before recreating it.`);
    for (const field of immutableRelations[model] ?? []) {
      if (row[field] !== data[field]) throw new Error(`Seed-managed relationship changed for ${key}.${field}. Reconcile it before seeding.`);
    }

    const previous = metadata.lastApplied as Prisma.JsonObject;
    const patch = Object.fromEntries(Object.entries(desired)
      .filter(([field, value]) => !isDeepStrictEqual(snapshot(row[field]), value))
      .map(([field]) => [field, data[field]]));
    if (Object.keys(patch).length) {
      await delegate.update({ where, data: patch });
      counts.updated++;
    } else {
      counts.unchanged++;
    }
    if (metadata.datasetVersion !== version || !isDeepStrictEqual(previous, desired)) {
      await tx.seedRecord.update({ where: { sourceKey: key }, data: {
        datasetVersion: version, lastApplied: desired, synchronizedAt: new Date(),
      } });
    }
    return metadata.recordId;
  }

  async function reportRetired(prefixes: string[]) {
    const metadata = await tx.seedRecord.findMany({
      where: { OR: prefixes.map((prefix) => ({ sourceKey: { startsWith: prefix } })) },
      select: { sourceKey: true },
    });
    for (const { sourceKey } of metadata) {
      if (!visited.has(sourceKey)) console.warn(`Retired initial definition retained: ${sourceKey}`);
    }
  }

  return { sync, counts, reportRetired };
}
