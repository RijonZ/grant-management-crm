import { z } from "zod";
import { INTERESTS, MUNICIPALITIES, PARTNER_CATEGORIES, SECTORS, SERVICES, SIZES, SOURCES, STAGES } from "../domain/options.ts";

/** Tekst i pastruar; bajti NUL refuzohet sepse PostgreSQL nuk e pranon. */
const text = (max: number) => z.string().trim().max(max).refine((v) => !v.includes("\0"), "Teksti ka karaktere të palejuara.");
const required = (min: number, max: number, message: string) => text(max).refine((v) => v.length >= min, message);
const nui = z.string().trim().regex(/^\d{9}$/, "NUI duhet të ketë 9 shifra.");
const email = z.email("Emaili nuk është i vlefshëm.").max(200);
const password = z.string().min(8, "Fjalëkalimi duhet të ketë së paku 8 karaktere.").max(72);
const amount = z.number().int().min(0).max(100_000_000).nullable();
const intId = z.number().int().positive().max(2_147_483_647);
const status = z.enum(["POTENTIAL", "ACTIVE", "INACTIVE"]);
const interests = z.array(z.enum(INTERESTS)).max(INTERESTS.length).transform((v) => [...new Set(v)]);
const category = { sector: z.enum(SECTORS), municipality: z.enum(MUNICIPALITIES), size: z.enum(SIZES) };

export const idParam = z.coerce.number().pipe(intId);

export const loginSchema = z.object({ email: text(200).toLowerCase(), password: z.string().max(72) });
export const registerSchema = z.object({
  businessName: required(2, 120, "Shkruaj emrin e biznesit."), nui, ...category,
  name: required(2, 80, "Shkruaj emrin dhe mbiemrin."), phone: text(40).default(""),
  email: email.transform((v) => v.toLowerCase()),
  password, interests: interests.default([]),
  code: text(40).toUpperCase().optional(),
});

export const businessSchema = z.object({
  name: required(2, 120, "Shkruaj emrin e biznesit."), nui, ...category, source: z.enum(SOURCES),
  activity: text(200).default(""), investmentNeed: text(300).default(""), investmentAmount: amount.default(null), interests: interests.default([]),
});
/** Pa vlera të paracaktuara, që ndryshimi i një fushe të mos fshijë të tjerat. */
export const businessPatchSchema = z.object({
  name: required(2, 120, "Shkruaj emrin e biznesit."), nui, ...category, source: z.enum(SOURCES),
  activity: text(200), investmentNeed: text(300), investmentAmount: amount, interests,
  status, stage: z.enum(STAGES), unsubscribed: z.boolean(), ownerId: intId.nullable(),
}).partial();
export const businessQuerySchema = z.object({
  q: text(120).optional(), sector: category.sector.optional(), municipality: category.municipality.optional(),
  size: category.size.optional(), status: status.optional(), interest: z.enum(INTERESTS).optional(), page: z.coerce.number().int().min(1).max(100_000).default(1),
});
export const importSchema = z.object({ rows: z.array(z.record(z.string(), z.unknown())).min(1).max(2000) });
export const importRowSchema = businessSchema.pick({ name: true, nui: true, sector: true, municipality: true, activity: true, size: true })
  // Kolonë jo e detyrueshme: kur mungon, interesimet ekzistuese nuk preken.
  .extend({ interests: interests.optional() });

export const contactSchema = z.object({
  name: required(2, 80, "Shkruaj emrin e kontaktit."), position: text(80).default(""), phone: text(40).default(""),
  email: z.union([z.literal(""), email]).default(""),
});
export const activitySchema = z.object({
  type: z.enum(["CALL", "EMAIL", "SMS", "VIBER", "WHATSAPP", "MESSENGER", "INSTAGRAM", "LINKEDIN", "SOCIAL", "MEETING", "NOTE"]),
  summary: required(2, 1000, "Shkruaj një përmbledhje."),
});

export const taskSchema = z.object({
  title: required(2, 160, "Shkruaj titullin."), type: z.enum(["TASK", "MEETING", "FOLLOW_UP"]), dueAt: z.coerce.date(),
  businessId: intId.nullable().default(null), assigneeId: intId,
});
export const taskPatchSchema = z.object({ done: z.boolean(), dueAt: z.coerce.date() }).partial().refine((v) => Object.keys(v).length > 0, "Nuk ka asgjë për të ndryshuar.");

/** Vetëm kriteret: për provën e thirrjes para se të ruhet. */
export const criteriaSchema = z.object({
  sectors: z.array(z.enum(SECTORS)), municipalities: z.array(z.enum(MUNICIPALITIES)), sizes: z.array(z.enum(SIZES)),
  minAmount: z.number().int().min(0).default(0), maxAmount: z.number().int().min(0).default(0),
});
/** Kontrolli publik në faqen e hyrjes, pa llogari. */
export const checkSchema = z.object(category);
export const grantSchema = z.object({
  title: required(3, 200, "Shkruaj titullin."), institution: required(2, 120, "Shkruaj institucionin."), description: text(2000).default(""),
  sectors: z.array(z.enum(SECTORS)).default([]), municipalities: z.array(z.enum(MUNICIPALITIES)).default([]), sizes: z.array(z.enum(SIZES)).default([]),
  minAmount: z.number().int().min(0), maxAmount: z.number().int().positive().max(1_000_000_000), deadline: z.coerce.date(),
}).refine((g) => g.maxAmount >= g.minAmount, "Shuma maksimale duhet të jetë më e madhe se minimalja.");
export const applicationSchema = z.object({ status: z.enum(["INTERESTED", "PREPARING", "SUBMITTED", "APPROVED", "REJECTED"]) });
export const requestPatchSchema = z.object({ status: z.enum(["NEW", "IN_PROGRESS", "DONE"]) });

export const clientProfileSchema = z.object({
  activity: text(200), investmentNeed: text(300), investmentAmount: amount, interests, shareWithPartner: z.boolean(),
}).partial();
export const messageSchema = z.object({ text: required(1, 1000, "Shkruaj mesazhin.") });
export const serviceRequestSchema = z.object({ service: z.enum(SERVICES), message: required(5, 1000, "Përshkruaj shkurt kërkesën.") });
export const referralSchema = z.object({
  name: required(2, 120, "Shkruaj emrin e biznesit."), nui, ...category,
  contactName: required(2, 80, "Shkruaj personin kontaktues."), phone: required(6, 40, "Shkruaj numrin e telefonit."),
});

export const partnerSchema = z.object({
  name: required(2, 120, "Shkruaj emrin e partnerit."), category: z.enum(PARTNER_CATEGORIES),
  contactName: required(2, 80, "Shkruaj personin kontaktues."), email: email.transform((v) => v.toLowerCase()), password,
});
export const markReadSchema = z.object({ upToId: intId });

export type PartnerInput = z.infer<typeof partnerSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type BusinessInput = z.infer<typeof businessSchema>;
export type BusinessPatch = z.infer<typeof businessPatchSchema>;
export type BusinessQuery = z.infer<typeof businessQuerySchema>;
export type ImportRow = z.infer<typeof importRowSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
export type ActivityInput = z.infer<typeof activitySchema>;
export type TaskInput = z.infer<typeof taskSchema>;
export type TaskPatch = z.infer<typeof taskPatchSchema>;
export type CriteriaInput = z.infer<typeof criteriaSchema>;
export type CheckInput = z.infer<typeof checkSchema>;
export type GrantInput = z.infer<typeof grantSchema>;
export type ApplicationStatusInput = z.infer<typeof applicationSchema>["status"];
export type RequestStatusInput = z.infer<typeof requestPatchSchema>["status"];
export type ClientProfileInput = z.infer<typeof clientProfileSchema>;
export type ServiceRequestInput = z.infer<typeof serviceRequestSchema>;
export type ReferralInput = z.infer<typeof referralSchema>;
