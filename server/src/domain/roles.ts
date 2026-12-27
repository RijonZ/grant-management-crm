import type { Role } from "@prisma/client";

export type SessionUser = {
  id: number; name: string; email: string; role: Role;
  businessId: number | null; partnerId: number | null;
};
export const STAFF: Role[] = ["SUPER_ADMIN", "ADMIN", "CONSULTANT"];
export const ADMINS: Role[] = ["SUPER_ADMIN", "ADMIN"];
export const isAdmin = (user: SessionUser) => ADMINS.includes(user.role);
