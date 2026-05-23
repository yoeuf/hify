const db = require("./node_modules/better-sqlite3")("C:/Users/youcef/AppData/Roaming/com.pfe.hify/hify.db");

console.log("years:", db.prepare("SELECT * FROM years").all());

// Status breakdown of existing assignments
const stats = db.prepare("SELECT year_id, status, COUNT(*) as c FROM training_assignments GROUP BY year_id, status").all();
console.log("assignment stats:", stats);

// How many employees per dept/grade (to know if we have enough for two rounds)
const pool = db.prepare("SELECT department_id, grade, COUNT(*) as c FROM employees GROUP BY department_id, grade ORDER BY department_id, grade").all();
console.log("employee pool:", pool);

// Existing completed assignments + their assigned employees (first 3 as sample)
const hist = db.prepare(`
  SELECT ta.id, ta.training_id, ta.department_id, ta.notes,
         GROUP_CONCAT(th.employee_id) as emp_ids
  FROM training_assignments ta
  JOIN training_histories th ON th.assignment_id = ta.id
  WHERE ta.status = 'completed'
  GROUP BY ta.id
  LIMIT 3
`).all();
console.log("sample completed with histories:", JSON.stringify(hist, null, 2));

db.close();
