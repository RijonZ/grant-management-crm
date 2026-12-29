// Vlerat e lejuara për kategorizim. Ndërfaqja i merr përmes /api/auth/options.
export const SECTORS = ["Bujqësi", "Prodhim", "TIK", "Ndërtim", "Tregti", "Turizëm", "Shërbime"] as const;
export const MUNICIPALITIES = [
  "Prishtinë", "Prizren", "Pejë", "Gjakovë", "Gjilan", "Ferizaj", "Mitrovicë",
  "Podujevë", "Vushtrri", "Suharekë", "Rahovec", "Lipjan",
] as const;
export const SIZES = ["MICRO", "SMALL", "MEDIUM", "LARGE"] as const;
export const STAGES = ["NEW", "CONTACTED", "MEETING", "OFFER", "CONTRACTED", "LOST"] as const;
export const SOURCES = ["PARTNER", "PHONE", "SMS", "SOCIAL", "CAMPAIGN", "RECOMMENDATION", "IMPORT", "WEB"] as const;
export const SERVICES = ["Aplikim për grant", "Plan biznesi", "Konsulencë financiare", "Menaxhim projekti", "Tjetër"] as const;
export const INTERESTS = ["Grante", "Investime", "Financim", "Konsulencë", "Trajnime"] as const;
export const PARTNER_CATEGORIES = ["Kontabilist", "Konsulent", "Furnitor makinerish", "Kompani bujqësore", "Ofrues shërbimesh", "Tjetër"] as const;
