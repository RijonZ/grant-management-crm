import type { TaskInput, TaskPatch } from "../validation/schemas.ts";
import { db, person } from "./db.ts";

const include = { business: person, assignee: person } as const;
/** `assigneeId` i papërcaktuar = detyrat e të gjithëve. */
export const taskRepository = {
  list: (assigneeId?: number) => db.task.findMany({ where: { assigneeId }, orderBy: { dueAt: "asc" }, include }),
  listLate: (before: Date, assigneeId?: number) => db.task.findMany({ where: { done: false, dueAt: { lt: before }, assigneeId }, orderBy: { dueAt: "asc" }, include }),
  create: (data: TaskInput) => db.task.create({ data }),
  update: async (id: number, data: TaskPatch, assigneeId?: number) => (await db.task.updateMany({ where: { id, assigneeId }, data })).count > 0,
};
