"use strict";
const Database = require("./node_modules/better-sqlite3");
const db = new Database("C:/Users/youcef/AppData/Roaming/com.pfe.hify/hify.db");
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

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

// ── Undo previous run ─────────────────────────────────────────────────────────
const prev = db.prepare("SELECT id FROM years WHERE value = 2025").get();
if (prev) {
  const ids = db.prepare("SELECT id FROM training_assignments WHERE year_id = ?").all(prev.id).map(r => r.id);
  if (ids.length > 0) {
    db.prepare(`DELETE FROM training_histories WHERE assignment_id IN (${ids.join(",")})`).run();
    db.prepare("DELETE FROM training_assignments WHERE year_id = ?").run(prev.id);
  }
  db.prepare("DELETE FROM years WHERE id = ?").run(prev.id);
  console.log(`Removed previous 2025 data (year id ${prev.id})`);
}

// ── 1. Create year 2025 ───────────────────────────────────────────────────────
const year2025Id = db.prepare("INSERT INTO years (value) VALUES (2025)").run().lastInsertRowid;
console.log(`Created year 2025 with id ${year2025Id}`);

// ── 2. Load 2026 assignments ──────────────────────────────────────────────────
const existing = db.prepare(`
  SELECT id, training_id, department_id, duration_days,
         is_reallocated, budget_override, notes, start_month
  FROM training_assignments
  WHERE year_id != ?
  ORDER BY id
`).all(year2025Id);

// ── 3. Who was used in 2026 ───────────────────────────────────────────────────
const histories2026 = db.prepare(`
  SELECT th.assignment_id, th.employee_id
  FROM training_histories th
  JOIN training_assignments ta ON ta.id = th.assignment_id
  WHERE ta.year_id != ?
`).all(year2025Id);

const usedByAssignment = {};
for (const h of histories2026) {
  if (!usedByAssignment[h.assignment_id]) usedByAssignment[h.assignment_id] = new Set();
  usedByAssignment[h.assignment_id].add(h.employee_id);
}

// ── 4. Employee pool ──────────────────────────────────────────────────────────
const empsByDeptGrade = {};
for (const emp of db.prepare("SELECT id, grade, department_id FROM employees").all()) {
  const key = `${emp.department_id}:${emp.grade}`;
  if (!empsByDeptGrade[key]) empsByDeptGrade[key] = [];
  empsByDeptGrade[key].push(emp.id);
}

// ── 5. Decide completed vs cancelled (90–95 %) ────────────────────────────────
const completedCount = Math.round(existing.length * (0.90 + Math.random() * 0.05));
const shuffledExisting = shuffle([...existing]);
const completedSet = new Set(shuffledExisting.slice(0, completedCount).map(a => a.id));

console.log(`${existing.length} assignments → ${completedCount} completed, ${existing.length - completedCount} cancelled`);

// ── 6. Statements ─────────────────────────────────────────────────────────────
const stmtInsertTA = db.prepare(`
  INSERT INTO training_assignments
    (training_id, department_id, year_id, duration_days, status,
     is_reallocated, budget_override, notes, start_month,
     end_date, realized_budget, realized_cout_stage,
     realized_frais_mission, realized_frais_hebt_rest, realized_frais_formation)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
`);

const stmtInsertHistory = db.prepare(`
  INSERT INTO training_histories (employee_id, assignment_id, outcome, completion_date)
  VALUES (?, ?, 'completed', ?)
`);

// ── 7. Insert ─────────────────────────────────────────────────────────────────
let histories = 0, shortfalls = 0;
const usedPairs2025 = new Set();

const run = db.transaction(() => {
  for (const ta of existing) {
    const isCompleted = completedSet.has(ta.id);
    const status = isCompleted ? "completed" : "cancelled";

    let endDate = null, realBudget = null, coutStage = null, fraisMission = null, fraisHebt = null;
    if (isCompleted) {
      endDate      = randomDate("2025-01-01", "2025-12-31");
      const factor = 0.90 + Math.random() * 0.20;
      const total  = Math.round(ta.budget_override * factor);
      coutStage    = Math.round(total * 0.87);
      fraisMission = Math.round(total * 0.073);
      fraisHebt    = total - coutStage - fraisMission;
      realBudget   = total;
    }

    const newId = stmtInsertTA.run(
      ta.training_id, ta.department_id, year2025Id, ta.duration_days, status,
      ta.is_reallocated, ta.budget_override, ta.notes, ta.start_month,
      endDate, realBudget, coutStage, fraisMission, fraisHebt, realBudget
    ).lastInsertRowid;

    if (!isCompleted) continue;

    const quota      = (JSON.parse(ta.notes || "{}").quota) || {};
    const alreadyUsed = usedByAssignment[ta.id] || new Set();

    for (const grade of ["cadre", "maitrise", "execution"]) {
      const needed = quota[grade] || 0;
      if (needed === 0) continue;

      const fresh = shuffle(
        (empsByDeptGrade[`${ta.department_id}:${grade}`] || []).filter(
          id => !alreadyUsed.has(id) && !usedPairs2025.has(`${id}:${ta.training_id}`)
        )
      );

      const chosen = fresh.slice(0, needed);
      if (chosen.length < needed) shortfalls += needed - chosen.length;

      for (const empId of chosen) {
        usedPairs2025.add(`${empId}:${ta.training_id}`);
        stmtInsertHistory.run(empId, newId, endDate);
        histories++;
      }
    }
  }
});

run();

// ── 8. Verify ─────────────────────────────────────────────────────────────────
const v = {
  completed:  db.prepare("SELECT COUNT(*) as c FROM training_assignments WHERE year_id=? AND status='completed'").get(year2025Id).c,
  cancelled:  db.prepare("SELECT COUNT(*) as c FROM training_assignments WHERE year_id=? AND status='cancelled'").get(year2025Id).c,
  histories:  histories,
  overlap:    db.prepare(`
    SELECT COUNT(*) as c
    FROM training_histories th25
    JOIN training_assignments ta25 ON ta25.id = th25.assignment_id AND ta25.year_id = ?
    JOIN training_assignments ta26 ON ta26.training_id = ta25.training_id
                                  AND ta26.department_id = ta25.department_id
                                  AND ta26.year_id != ?
    JOIN training_histories th26 ON th26.assignment_id = ta26.id AND th26.employee_id = th25.employee_id
  `).get(year2025Id, year2025Id).c,
  cancelledCosts: db.prepare("SELECT COUNT(*) as c FROM training_assignments WHERE year_id=? AND status='cancelled' AND (realized_cout_stage IS NOT NULL OR realized_budget IS NOT NULL)").get(year2025Id).c,
};

console.log(`\nCompleted  : ${v.completed} (${(v.completed/existing.length*100).toFixed(1)}%)`);
console.log(`Cancelled  : ${v.cancelled} (${(v.cancelled/existing.length*100).toFixed(1)}%)`);
console.log(`Histories  : ${v.histories}`);
console.log(`Overlap    : ${v.overlap} (should be 0)`);
console.log(`Cancelled with costs : ${v.cancelledCosts} (should be 0)`);
if (shortfalls > 0)
  console.log(`Unfilled slots (no fresh employees) : ${shortfalls}`);

db.close();
console.log("\n✅ Done.");
