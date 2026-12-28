import { createContext, useContext } from "react";
import type { Options, User } from "./types";

export type Session = { user: User; options: Options; logout: () => void };
export const SessionContext = createContext<Session | null>(null);
export const useSession = () => useContext(SessionContext)!;
export const isAdmin = (u: User) => u.role === "ADMIN" || u.role === "SUPER_ADMIN";
