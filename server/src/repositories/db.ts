import { Prisma, PrismaClient } from "@prisma/client";

export const db = new PrismaClient();
/** Vetëm emri dhe ID-ja e një personi ose biznesi të lidhur. */
export const person = { select: { id: true, name: true } } as const;

const hasCode = (e: unknown, codes: string[]) => e instanceof Prisma.PrismaClientKnownRequestError && codes.includes(e.code);
export const isUniqueViolation = (e: unknown) => hasCode(e, ["P2002"]);
export const isMissingRecord = (e: unknown) => hasCode(e, ["P2025", "P2003"]);
