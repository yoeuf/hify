/**
 * Canonical string normalisation used everywhere in Hify for
 * accent-insensitive, case-insensitive comparisons and searching.
 *
 * Rules applied (in order):
 *  1. œ / Œ  →  oe
 *  2. NFD decomposition (é → e + combining accent)
 *  3. Strip all combining diacritical marks  (U+0300–U+036F)
 *  4. Lowercase
 *  5. Collapse whitespace
 *
 * Examples:
 *   "Élodie"  →  "elodie"
 *   "maîtrise" →  "maitrise"
 *   "Œuvre"   →  "oeuvre"
 *   "CADRE"   →  "cadre"
 */
export function normalizeStr(s: string): string {
  return String(s)
    .replace(/[\u0152\u0153]/g, "oe") // Œ / œ → oe
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip combining marks
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Accent/case-insensitive substring check.
 * `normalizeIncludes("Élodie Dupont", "elodie")` → true
 */
export function normalizeIncludes(haystack: string, needle: string): boolean {
  if (!needle) return true;
  return normalizeStr(haystack).includes(normalizeStr(needle));
}
