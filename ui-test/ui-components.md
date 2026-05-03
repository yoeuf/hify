# Air Algerie Design System & Component API

## 🛑 STRICT DIRECTIVES (CRITICAL INSTRUCTIONS)
0. **CROSS-MODULE CONSISTENCY:** This is the highest priority. Every page must be visually identical in structure. All modules MUST use the **84px serif title** standard. Descriptions and dividers under the header are strictly forbidden across all modules. Uniformity is what defines the "App Look."
1. **NO NATIVE HTML:** Never use `<button>`, `<input>`, or `<select>`. You must use the custom components defined below.
2. **NO TAILWIND COLORS:** Strictly forbidden from using standard Tailwind color utility classes (e.g., `bg-blue-500`). Use:
   - Backgrounds: `bg-bg-main`, `bg-code-bg`
   - Text: `text-text-main`, `text-text-h`
   - Accents: `bg-accent` (Crimson), `bg-green` (Secondary)
   - Borders: `border-border-main`
3. **PHYSICALITY & MOVEMENT:**
   - **Rounding:** You MUST use `rounded-(--radius-main)` for containers/inputs and `rounded-(--radius-button)` for buttons. No arbitrary `rounded-` classes.
   - **Elevation:** Use `shadow-(--shadow-main)` for static states. 
   - **Interactive State:** Summary Cards use `variant="magic"`. Form Cards must remain static.
   - **Table Rows:** Automatically scale (`scale-[1.01]`) and shadow-transition on hover. Headers must remain 100% static.
4. **SPACING & GRID ARCHITECTURE (VERTICAL COMPRESSION):** 
    - **NO ARBITRARY MARGINS:** Never use `m-`, `mt-`, or `mb-`. All vertical spacing MUST be handled by `<Stack>`.
    - **SPACING HIERARCHY:**
      - `gap={40}`: Primary Page Header to Main Content.
      - `gap={24}`: Between distinct Cards or Modules.
      - `gap={16}`: Internal spacing between elements inside a Card.
    - **HORIZONTAL UTILIZATION:** Use a **Dynamic Flex Split** (`flex-row`).
      - `lg:flex-[14]`: Primary data.
      - `lg:flex-[5]`: Secondary context.
      - `lg:w-fit`: Tertiary actions.
      - *Exception:* Cinematic Experience modules (Dashboard, Budget) are exempt from this ratio to allow for wide-format visualizations.
 5. **FORM UNIFORMITY & COMPONENT LOCK:**
    - **HEIGHT SYNC:** All Inputs, Selects, and Buttons (size="md") MUST have an identical height of `h-[var(--h-unit)]` (40px).
    - **INTERNAL PADDING LOCK:** 
      - Cards: Default internal padding is `p-5` (20px).
      - Table Rows: Default vertical padding is `py-3` (12px).
    - **TEXT HANDLING:** Use `whitespace-nowrap` for menus. Use `leading-tight` for labels.
    - **DATE TRUTH:** NEVER use `<input type="date">`. Use `<DateInput />`.
 6. **TYPOGRAPHY:** Never use `text-lg` or `font-bold` manually. Use `<Heading>` and `<Text>`. All sans-serif content MUST use **Manrope**.

---

## 🧱 LAYOUT COMPONENTS

### PageWrapper
`import { PageWrapper } from '../../components/layout/PageWrapper'`
Wraps the entire page content. 
- **Variants:** 
  - `locked={true}`: Enforces `h-screen overflow-hidden`. Headers remain stationary. Recommended for complex data tools.
  - `locked={false}`: Standard scrolling page with bottom padding.
- **Padding:** Enforces a premium `pt-28 px-12` layout.

### Stack
`import { Stack } from '../../components/layout/Stack'`
Flex container for spacing. Use the **40/24/16** gap hierarchy for consistency.
- In `locked` pages, use `flex-1 overflow-hidden` on the main Stack to drive internal scrolling.

### FormGroup
`import { FormGroup } from '../../components/layout/FormGroup'`
Usage: `<FormGroup label="Email Address"><Input type="email"/></FormGroup>`

---

## 🧩 DATA DISPLAY

### Card
`import { Card } from '../../components/ui/Card'`
Available variants: `normal` (flat) and `magic` (3D animation).
- **Padding:** Defaults to `p-5`.

### Badge
`import { Badge } from '../../components/ui/Badge'`
Variants: `default`, `success`, `destructive`, `outline`.
*Note:* Badges have a fixed width (`w-[85px]`) for table alignment.

### Table (Separated Rows)
`import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table'`
- **Padding:** Rows use `py-3` for vertical compression.
- **Scroll:** For large datasets, wrap `TableBody` in a `max-h-[500px] overflow-y-auto` container to maintain "App Look."

---

## 🎛️ INTERACTIVE & FORM

### Button
`import { Button } from '../../components/ui/Button'`
Variants: `primary`, `secondary`, `outline`, `ghost`, `danger`.
Size "md" is locked to 40px height.

### Input & DateInput
`import { Input } from '../../components/ui/Input'`
`import { DateInput } from '../../components/ui/DateInput'`

### Select
`import { Select } from '../../components/ui/Select'`
Fully custom, state-driven dropdown. Replaces native selects for premium consistency.
- **Props:**
  - `value`: Current selected value.
  - `onChange`: Callback receiving the new value.
  - `options`: Array of `{ value: string | number; label: string }`.
  - `placeholder`: Optional label when no value is selected.
  - `isError`: Optional boolean for error state styling.
- **Example:**
  ```tsx
  <Select 
    value={year} 
    onChange={setYear} 
    options={[{value: 2024, label: '2024'}, {value: 2025, label: '2025'}]} 
  />
  ```

---

## 🔡 TYPOGRAPHY

### Heading
`import { Heading } from '../../components/ui/Typography'`
Levels: `1 (84px serif) | 2 (48px serif) | 3 (20px sans) | 4 (16px sans)`.

### Text
`import { Text } from '../../components/ui/Typography'`
Variants: `base`, `muted`, `small` (caps).
Font: `Manrope`.

---

## 🧪 COMPOSITION REFERENCE (VIEWPORT-LOCKED SPLIT)
```tsx
<PageWrapper locked={true}>
  <Stack gap={40} className="flex-1 overflow-hidden">
    
    {/* Stationary Header (Pinned) */}
    <header className="flex-none">
      <Heading level={1}>Maintenance <span className="text-[var(--accent-crimson)]">Logs</span></Heading>
    </header>
    
    {/* Independent Column Scrolling */}
    <div className="flex flex-col lg:flex-row gap-8 items-start flex-1 overflow-hidden">
      
      {/* Primary Column (Independently Scrollable) */}
      <div className="w-full lg:flex-[14] h-full overflow-y-auto pr-4 custom-scrollbar">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Aircraft</TableHead><TableHead>Status</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell><Text weight={600}>Boeing 737-800</Text></TableCell>
              <TableCell><Badge variant="success">Valid</Badge></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      {/* Secondary Column */}
      <div className="w-full lg:flex-[5] h-full overflow-y-auto pr-2 custom-scrollbar">
        <Card variant="normal">
           <Card.Header><Heading level={3}>Details</Heading></Card.Header>
           <Card.Content>
             <Stack gap={16}>
               <FormGroup label="Search Technician"><Input/></FormGroup>
               <Button variant="primary" className="w-full">Generate Report</Button>
             </Stack>
           </Card.Content>
        </Card>
      </div>

      {/* Tertiary Column (Menu - Fit-Content) */}
      <div className="w-full lg:w-fit h-full overflow-y-auto pr-2 custom-scrollbar">
        <Card className="w-full overflow-hidden">
           <div className="p-2">
             {/* Symmetrical Action Item Pattern */}
             <button className="flex items-center gap-4 w-full p-3 px-6 rounded-xl transition-all duration-200 hover:bg-[var(--surface-hover)] text-[var(--text-main)] whitespace-nowrap">
               <div className="w-5 shrink-0 flex items-center justify-center">
                 <span className="text-[var(--text-muted)]"><Icon /></span>
               </div>
               <span className="font-bold text-[12px] flex-1 text-left leading-tight">Dashboard</span>
               <div className="w-5 shrink-0 flex items-center justify-center">
                 <span className="opacity-80"><StatusIcon /></span>
               </div>
             </button>
           </div>
        </Card>
      </div>
    </div>
  </Stack>
</PageWrapper>
```

---

## 🎨 CINEMATIC EXPERIENCE EXCEPTIONS (THE SOUL RULE)
The **Dashboard**, **Budget**, and **Navigation Hub** are designated as "Cinematic Experiences." They are designed to "wow" the user and are exempt from standard data-entry constraints while maintaining structural parity:
1. **Structural Purity**: These modules MUST follow the `locked={true}` architecture. Headers remain pinned, and content scrolls internally.
2. **Typographic Standard**: They must strictly use the **84px serif title** rule. They are forbidden from using secondary descriptions or sub-headers in the navigation area.
3. **Layout & Component Freedom**: These pages are exempt from the 70/30 grid split. They are encouraged to use custom cinematic components (lowercase `card.tsx` and `row.tsx`) that leverage vibrancy, iridescence, and oklch-based color coding.
