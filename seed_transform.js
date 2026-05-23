"use strict";
const Database = require("./node_modules/better-sqlite3");
const DB_PATH = "C:/Users/youcef/AppData/Roaming/com.pfe.hify/hify.db";

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ── Helpers ───────────────────────────────────────────────────────────────────

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randomDate(start, end) {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return new Date(s + Math.random() * (e - s)).toISOString().split("T")[0];
}

// ── Reset previous run ────────────────────────────────────────────────────────
console.log("Resetting previous run...");
db.prepare("DELETE FROM training_histories").run();
db.prepare("UPDATE training_assignments SET status = 'planned', end_date = NULL, realized_cout_stage = NULL, realized_frais_mission = NULL, realized_frais_hebt_rest = NULL, realized_budget = NULL, realized_frais_formation = NULL").run();
console.log("Reset done.\n");

// ═══════════════════════════════════════════════════════════════════════════════
// PART 1 — TrainingAssignments (40% → completed + TrainingHistory)
// ═══════════════════════════════════════════════════════════════════════════════

console.log("── Part 1: TrainingAssignments ────────────────────────────────");

const allAssignments = db
  .prepare("SELECT id, training_id, department_id, budget_override, notes FROM training_assignments ORDER BY id")
  .all();

const toCompleteCount = Math.round(allAssignments.length * 0.4);
const toComplete = shuffle([...allAssignments]).slice(0, toCompleteCount);
console.log(`Total assignments: ${allAssignments.length} → marking ${toCompleteCount} as completed`);

// All employees (no is_active filter — training applies to all dept employees)
const allEmps = db.prepare("SELECT id, grade, department_id FROM employees").all();
const empsByDeptGrade = {};
for (const emp of allEmps) {
  const key = `${emp.department_id}:${emp.grade}`;
  if (!empsByDeptGrade[key]) empsByDeptGrade[key] = [];
  empsByDeptGrade[key].push(emp.id);
}

// Tracks (employee_id, training_id) to prevent an employee doing the same training twice
const usedPairs = new Set();

const stmtUpdateTA = db.prepare(`
  UPDATE training_assignments
  SET status                   = 'completed',
      end_date                 = ?,
      realized_cout_stage      = ?,
      realized_frais_mission   = ?,
      realized_frais_hebt_rest = ?,
      realized_budget          = ?,
      realized_frais_formation = ?
  WHERE id = ?
`);

const stmtInsertHistory = db.prepare(`
  INSERT INTO training_histories (employee_id, assignment_id, outcome, completion_date)
  VALUES (?, ?, 'completed', ?)
`);

let totalHistories = 0;
let skippedByDuplicate = 0;
let skippedByNoEmployee = 0;

const runPart1 = db.transaction(() => {
  for (const ta of toComplete) {
    const quota = (JSON.parse(ta.notes || "{}").quota) || { cadre: 0, maitrise: 0, execution: 0 };
    const endDate = randomDate("2026-01-01", "2026-04-30");

    // Realized total = budget_override × [0.90, 1.10]
    const factor = 0.90 + Math.random() * 0.20;
    const total = Math.round(ta.budget_override * factor);
    // Split: cout_stage ≈ 87 %, frais_mission ≈ 7.3 %, frais_hebt_rest = remainder
    const coutStage    = Math.round(total * 0.87);
    const fraisMission = Math.round(total * 0.073);
    const fraisHebt    = total - coutStage - fraisMission;

    stmtUpdateTA.run(endDate, coutStage, fraisMission, fraisHebt, total, total, ta.id);

    for (const grade of ["cadre", "maitrise", "execution"]) {
      const needed = quota[grade] || 0;
      if (needed === 0) continue;

      const pool = (empsByDeptGrade[`${ta.department_id}:${grade}`] || [])
        .filter(empId => !usedPairs.has(`${empId}:${ta.training_id}`));

      if (pool.length === 0) {
        skippedByNoEmployee += needed;
        continue;
      }

      const chosen = shuffle([...pool]).slice(0, needed);
      if (chosen.length < needed) skippedByDuplicate += (needed - chosen.length);

      for (const empId of chosen) {
        usedPairs.add(`${empId}:${ta.training_id}`);
        stmtInsertHistory.run(empId, ta.id, endDate);
        totalHistories++;
      }
    }
  }
});

runPart1();
console.log(`✓ ${toCompleteCount} assignments set to completed`);
console.log(`✓ ${totalHistories} training_history records inserted`);
if (skippedByDuplicate > 0)
  console.log(`  (${skippedByDuplicate} slots skipped — employee already did this training)`);
if (skippedByNoEmployee > 0)
  console.log(`  (${skippedByNoEmployee} slots skipped — no employee found for that dept/grade)`);

// ═══════════════════════════════════════════════════════════════════════════════
// PART 2 — ProgramProgress (type A/B/C/D distribution + cascade rule)
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n── Part 2: ProgramProgress ─────────────────────────────────────");

// 40 employees × 25 records = 1000 total
// Old employees (A+B): 10% A + 5% B = 15% → 6 employees × 25 = 150 records
// New employees (C+D): 35% C + 50% D = 85% → 34 employees × 25 = 850 records
//
// Cascade rule satisfied automatically:
//   old employee → all 25 records are A or B  (if any A → rest are A/B ✓)
//   new employee → all 25 records are C or D  (if any D → rest are D/C ✓)

const ppEmployees = shuffle(
  db.prepare("SELECT DISTINCT employee_id FROM program_progress").all().map(r => r.employee_id)
);
const totalPPEmployees = ppEmployees.length; // 40
const OLD_EMPS = 6;
const newEmpsCount = totalPPEmployees - OLD_EMPS;

console.log(`pp employees: ${totalPPEmployees} → ${OLD_EMPS} old (A/B), ${newEmpsCount} new (C/D)`);

const oldSet = new Set(ppEmployees.slice(0, OLD_EMPS));

// Pre-shuffle type lists so global counts are exact
const oldTypeList = shuffle([...Array(100).fill("A"), ...Array(50).fill("B")]);   // 150
const newTypeList = shuffle([...Array(350).fill("C"), ...Array(500).fill("D")]);  // 850

const allPP = db
  .prepare("SELECT id, employee_id FROM program_progress ORDER BY employee_id, program_id")
  .all();

const stmtUpdatePP = db.prepare(
  "UPDATE program_progress SET is_current = 0, hours_count = 0, expiry_date = ? WHERE id = ?"
);

let oldIdx = 0, newIdx = 0;

const runPart2 = db.transaction(() => {
  for (const pp of allPP) {
    let expiry;
    if (oldSet.has(pp.employee_id)) {
      const t = oldTypeList[oldIdx++];
      expiry = t === "A"
        ? randomDate("2022-01-01", "2022-12-31")
        : randomDate("2023-01-01", "2023-05-31");
    } else {
      const t = newTypeList[newIdx++];
      expiry = t === "C"
        ? randomDate("2023-06-01", "2023-12-31")
        : randomDate("2024-01-01", "2025-12-31");
    }
    stmtUpdatePP.run(expiry, pp.id);
  }
});

runPart2();
console.log(`✓ ${allPP.length} program_progress records updated`);
console.log("  A (2022):           100 records across 6 employees");
console.log("  B (Jan–May 2023):    50 records across 6 employees");
console.log("  C (Jun–Dec 2023):   350 records across 34 employees");
console.log("  D (2024–2025):      500 records across 34 employees");

// ── Verification summary ──────────────────────────────────────────────────────
console.log("\n── Verification ────────────────────────────────────────────────");
const v = {
  completed:    db.prepare("SELECT COUNT(*) as c FROM training_assignments WHERE status='completed'").get().c,
  histories:    db.prepare("SELECT COUNT(*) as c FROM training_histories").get().c,
  ppTotal:      db.prepare("SELECT COUNT(*) as c FROM program_progress").get().c,
  ppA:          db.prepare("SELECT COUNT(*) as c FROM program_progress WHERE expiry_date < '2023-01-01'").get().c,
  ppB:          db.prepare("SELECT COUNT(*) as c FROM program_progress WHERE expiry_date >= '2023-01-01' AND expiry_date < '2023-06-01'").get().c,
  ppC:          db.prepare("SELECT COUNT(*) as c FROM program_progress WHERE expiry_date >= '2023-06-01' AND expiry_date < '2024-01-01'").get().c,
  ppD:          db.prepare("SELECT COUNT(*) as c FROM program_progress WHERE expiry_date >= '2024-01-01'").get().c,
  current:      db.prepare("SELECT COUNT(*) as c FROM program_progress WHERE is_current = 1").get().c,
  nonzeroHours: db.prepare("SELECT COUNT(*) as c FROM program_progress WHERE hours_count != 0").get().c,
};

console.log(`Completed assignments  : ${v.completed} / ${allAssignments.length}`);
console.log(`Training histories     : ${v.histories}`);
console.log(`PP type A (2022)       : ${v.ppA}   (target 100)`);
console.log(`PP type B (Jan–May 23) : ${v.ppB}   (target 50)`);
console.log(`PP type C (Jun–Dec 23) : ${v.ppC}  (target 350)`);
console.log(`PP type D (2024–25)    : ${v.ppD}  (target 500)`);
console.log(`PP is_current = true   : ${v.current}   (should be 0)`);
console.log(`PP hours_count ≠ 0     : ${v.nonzeroHours}   (should be 0)`);

db.close();
console.log("\n✅ Done.");
