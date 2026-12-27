/** Excel-i ekzekuton qelizat që nisin me këto shenja; apostrofi i kthen në tekst. Numrat e telefonit lejohen. */
const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) && !/^\+[\d ]+$/.test(v) ? `'${v}` : v);
const cell = (v: unknown) => {
  const s = safe(v == null ? "" : String(v));
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
/** BOM në fillim, që Excel-i t'i lexojë saktë ë dhe ç. */
export const toCsv = (rows: unknown[][]) => "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
