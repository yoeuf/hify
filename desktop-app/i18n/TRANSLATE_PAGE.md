# Prompt: Add l_i18n translations to a page

Replace `{PAGE}` with the page/module name (e.g. `realisation`, `settings`, `ate`, `employees`).

---

## Prompt

Translate the `{PAGE}` page using the existing l_i18n system.

Follow exactly the same pattern used for the `dashboard` module:

### 1. Identify all hardcoded strings

Scan these files for every hardcoded French (or English) string that should be translatable:
- `desktop-app/src/pages/{PAGE}/**/*.tsx`

Collect every string: section titles, labels, button text, empty states, status labels, dynamic sentences (e.g. `{n} éléments`), month/day names if any.

### 2. Create the translation file

Create `desktop-app/i18n/translations/{PAGE}.ts` following this exact structure:

```ts
type {Page}Translation = {
  keyA: string;
  keyB: string;
  // ... one entry per string
};

export const {PAGE_UPPER}_EN: {Page}Translation = {
  keyA: "English text",
  keyB: "English text",
};

export const {PAGE_UPPER}_FR: {Page}Translation = {
  keyA: "Texte français",
  keyB: "Texte français",
};
```

Naming rules:
- Key names: camelCase, descriptive, no module prefix (the module prefix is added at call time via `t("{PAGE}.key")`).
- For status labels: `statusPending`, `statusCompleted`, etc.
- For section titles: `{section}Title`, `{section}Subtitle`.
- For empty states: `{section}None`, `{section}NoneHint`.
- For dynamic plurals, provide separate singular/plural keys: `itemSingular` / `itemPlural`.

### 3. Register the module

In `desktop-app/i18n/translations/index.ts`, import and add the new module:

```ts
import { {PAGE_UPPER}_EN, {PAGE_UPPER}_FR } from "./{PAGE}";

export const modules = buildModuleConfig({
  // ... existing modules ...
  {PAGE}: {
    en: {PAGE_UPPER}_EN,
    fr: {PAGE_UPPER}_FR,
  },
}) as unknown as ModuleMap;
```

### 4. Wire up each component

In every `.tsx` file under `desktop-app/src/pages/{PAGE}/`:

1. Add the import at the top:
   ```ts
   import { useTranslation } from "l_i18n";
   ```

2. Inside the component function, destructure `t`:
   ```ts
   const { t } = useTranslation();
   ```

3. Replace every hardcoded string with a `t()` call:
   ```ts
   // before
   title="Séances planifiées"
   // after
   title={t("{PAGE}.sessionsTitle")}
   ```

4. For dynamic strings, build them from parts:
   ```ts
   // before
   `${n} nouveaux employés en ${year}`
   // after
   `${n} ${t("{PAGE}.newIn")} ${year}`
   ```

5. For plurals, choose the key based on count:
   ```ts
   const word = count === 1 ? t("{PAGE}.itemSingular") : t("{PAGE}.itemPlural");
   ```

6. For arrays like month names, use per-key entries and a lookup tuple:
   ```ts
   const MONTH_KEYS = ["monthJan","monthFeb",...] as const;
   // then in render:
   t(`{PAGE}.${MONTH_KEYS[date.getMonth()]}`)
   ```

7. For Record/map labels that were previously hardcoded (e.g. `STATUS_META`), split the map into a colors/icons map (static) and resolve labels at render time via `t()`.

### 5. Verify

Run:
```
cd desktop-app && npx tsc --noEmit
```

No new TypeScript errors should appear. All previously hardcoded strings should now go through `t("{PAGE}.<key>")`.

### Reference implementation

See the dashboard module for a complete working example:
- Translation file: `desktop-app/i18n/translations/dashboard.ts`
- Registration: `desktop-app/i18n/translations/index.ts`
- Components: `desktop-app/src/pages/dashboard/Dashboard.tsx` and `sections/*.tsx`
