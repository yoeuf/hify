const db = require("./node_modules/better-sqlite3")("C:/Users/youcef/AppData/Roaming/com.pfe.hify/hify.db");

const active = db.prepare("SELECT COUNT(*) as c FROM employees WHERE is_active = 1").get().c;
const all    = db.prepare("SELECT COUNT(*) as c FROM employees").get().c;
console.log("active:", active, "/ total:", all);

const sample = db.prepare("SELECT * FROM employees LIMIT 3").all();
sample.forEach(r => console.log(JSON.stringify(r)));

const ta = db.prepare("SELECT id, department_id, training_id, notes FROM training_assignments WHERE status='completed' LIMIT 1").get();
console.log("sample completed ta:", JSON.stringify(ta));

const emps = db.prepare("SELECT id, grade, department_id, is_active FROM employees WHERE department_id = ?").all(ta.department_id);
console.log("employees in dept", ta.department_id, ":", emps.length);
emps.forEach(r => console.log(JSON.stringify(r)));

// Check what the script built for empsByDeptGrade
const allEmps = db.prepare("SELECT id, grade, department_id FROM employees WHERE is_active = 1").all();
const empsByDeptGrade = {};
for (const emp of allEmps) {
  const key = `${emp.department_id}:${emp.grade}`;
  if (!empsByDeptGrade[key]) empsByDeptGrade[key] = [];
  empsByDeptGrade[key].push(emp.id);
}
const quota = JSON.parse(ta.notes || "{}").quota || {};
console.log("\nQuota for ta", ta.id, ":", quota);
for (const grade of ["cadre", "maitrise", "execution"]) {
  const key = `${ta.department_id}:${grade}`;
  console.log(`  dept ${ta.department_id}:${grade} pool:`, (empsByDeptGrade[key] || []).length, "employees");
}
db.close();
