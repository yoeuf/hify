const db = require("./node_modules/better-sqlite3")("C:/Users/youcef/AppData/Roaming/com.pfe.hify/hify.db");
const result = db.prepare("UPDATE program_progress SET expiry_date = date(expiry_date, '+3 years')").run();
console.log("updated rows:", result.changes);
const check = db.prepare("SELECT MIN(expiry_date) as mn, MAX(expiry_date) as mx FROM program_progress").get();
console.log("new range:", check.mn, "→", check.mx);
db.close();
