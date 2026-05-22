export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip combining diacritical marks (e.g. é→e, î→i, ä→a)
    .replace(/œ/g, "oe")        // œ ligature not covered by NFD
    .replace(/[-/]/g, " ")           // treat hyphens and slashes as spaces
    .replace(/\s+/g, " ")            // collapse whitespace
    .trim();
}
