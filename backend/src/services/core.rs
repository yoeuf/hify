use sqlx::SqlitePool;
use crate::db::models::{Year, Department, BudgetProfile, Employee, Configuration};
use anyhow::Result;

// YEARS
pub async fn list_years(pool: &SqlitePool) -> Result<Vec<Year>> {
    Ok(sqlx::query_as::<_, Year>("SELECT id, value FROM years").fetch_all(pool).await?)
}
pub async fn get_year(pool: &SqlitePool, id: i64) -> Result<Year> {
    Ok(sqlx::query_as::<_, Year>("SELECT id, value FROM years WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_year(pool: &SqlitePool, year: Year) -> Result<Year> {
    let res = sqlx::query("INSERT INTO years (value) VALUES (?)")
        .bind(year.value)
        .execute(pool).await?;
    Ok(Year { id: Some(res.last_insert_rowid()), ..year })
}
pub async fn update_year(pool: &SqlitePool, id: i64, year: Year) -> Result<Year> {
    sqlx::query("UPDATE years SET value = ? WHERE id = ?")
        .bind(year.value)
        .bind(id)
        .execute(pool).await?;
    Ok(Year { id: Some(id), ..year })
}
pub async fn delete_year(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM years WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// DEPARTMENTS
pub async fn list_departments(pool: &SqlitePool) -> Result<Vec<Department>> {
    Ok(sqlx::query_as::<_, Department>("SELECT id, name FROM departments").fetch_all(pool).await?)
}
pub async fn get_department(pool: &SqlitePool, id: i64) -> Result<Department> {
    Ok(sqlx::query_as::<_, Department>("SELECT id, name FROM departments WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_department(pool: &SqlitePool, dept: Department) -> Result<Department> {
    let res = sqlx::query("INSERT INTO departments (name) VALUES (?)")
        .bind(&dept.name)
        .execute(pool).await?;
    Ok(Department { id: Some(res.last_insert_rowid()), ..dept })
}
pub async fn update_department(pool: &SqlitePool, id: i64, dept: Department) -> Result<Department> {
    sqlx::query("UPDATE departments SET name = ? WHERE id = ?")
        .bind(&dept.name)
        .bind(id)
        .execute(pool).await?;
    Ok(Department { id: Some(id), ..dept })
}
pub async fn delete_department(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM departments WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// BUDGET PROFILES
pub async fn list_budget_profiles(pool: &SqlitePool) -> Result<Vec<BudgetProfile>> {
    Ok(sqlx::query_as::<_, BudgetProfile>("SELECT * FROM budget_profiles").fetch_all(pool).await?)
}
pub async fn get_budget_profile(pool: &SqlitePool, id: i64) -> Result<BudgetProfile> {
    Ok(sqlx::query_as::<_, BudgetProfile>("SELECT * FROM budget_profiles WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_budget_profile(pool: &SqlitePool, bp: BudgetProfile) -> Result<BudgetProfile> {
    let res = sqlx::query("INSERT INTO budget_profiles (name, mission_fee, transport_fee, max_days, mission_per_night, transport_per_night) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(&bp.name).bind(bp.mission_fee).bind(bp.transport_fee).bind(bp.max_days).bind(bp.mission_per_night).bind(bp.transport_per_night)
        .execute(pool).await?;
    Ok(BudgetProfile { id: Some(res.last_insert_rowid()), ..bp })
}
pub async fn update_budget_profile(pool: &SqlitePool, id: i64, bp: BudgetProfile) -> Result<BudgetProfile> {
    sqlx::query("UPDATE budget_profiles SET name = ?, mission_fee = ?, transport_fee = ?, max_days = ?, mission_per_night = ?, transport_per_night = ? WHERE id = ?")
        .bind(&bp.name).bind(bp.mission_fee).bind(bp.transport_fee).bind(bp.max_days).bind(bp.mission_per_night).bind(bp.transport_per_night).bind(id)
        .execute(pool).await?;
    Ok(BudgetProfile { id: Some(id), ..bp })
}
pub async fn delete_budget_profile(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM budget_profiles WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// EMPLOYEES
pub async fn list_employees(pool: &SqlitePool) -> Result<Vec<Employee>> {
    Ok(sqlx::query_as::<_, Employee>("SELECT * FROM employees").fetch_all(pool).await?)
}
pub async fn list_sub_departments(pool: &SqlitePool) -> Result<Vec<String>> {
    let rows: Vec<(String,)> = sqlx::query_as(
        "SELECT DISTINCT sub_department FROM employees WHERE sub_department IS NOT NULL AND sub_department != '' ORDER BY sub_department"
    )
    .fetch_all(pool)
    .await?;
    Ok(rows.into_iter().map(|(s,)| s).collect())
}
pub async fn get_employee(pool: &SqlitePool, id: i64) -> Result<Employee> {
    Ok(sqlx::query_as::<_, Employee>("SELECT * FROM employees WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_employee(pool: &SqlitePool, emp: Employee) -> Result<Employee> {
    let res = sqlx::query("INSERT INTO employees (name, speciality, grade, department_id, budget_profile_id, ate_status, is_active, start_date, sub_department, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(&emp.name).bind(&emp.speciality).bind(&emp.grade).bind(emp.department_id).bind(emp.budget_profile_id).bind(&emp.ate_status).bind(emp.is_active).bind(&emp.start_date).bind(&emp.sub_department).bind(&emp.metadata)
        .execute(pool).await?;
    Ok(Employee { id: Some(res.last_insert_rowid()), ..emp })
}
pub async fn update_employee(pool: &SqlitePool, id: i64, emp: Employee) -> Result<Employee> {
    sqlx::query("UPDATE employees SET name = ?, speciality = ?, grade = ?, department_id = ?, budget_profile_id = ?, ate_status = ?, is_active = ?, start_date = ?, sub_department = ?, metadata = ? WHERE id = ?")
        .bind(&emp.name).bind(&emp.speciality).bind(&emp.grade).bind(emp.department_id).bind(emp.budget_profile_id).bind(&emp.ate_status).bind(emp.is_active).bind(&emp.start_date).bind(&emp.sub_department).bind(&emp.metadata).bind(id)
        .execute(pool).await?;
    Ok(Employee { id: Some(id), ..emp })
}
pub async fn delete_employee(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM employees WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// CONFIGURATIONS
pub async fn list_configurations(pool: &SqlitePool) -> Result<Vec<Configuration>> {
    Ok(sqlx::query_as::<_, Configuration>("SELECT * FROM configurations").fetch_all(pool).await?)
}
pub async fn get_configuration(pool: &SqlitePool, id: i64) -> Result<Configuration> {
    Ok(sqlx::query_as::<_, Configuration>("SELECT * FROM configurations WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_configuration(pool: &SqlitePool, config: Configuration) -> Result<Configuration> {
    let res = sqlx::query("INSERT INTO configurations (key, value) VALUES (?, ?)")
        .bind(&config.key).bind(&config.value)
        .execute(pool).await?;
    Ok(Configuration { id: Some(res.last_insert_rowid()), ..config })
}
pub async fn update_configuration(pool: &SqlitePool, id: i64, config: Configuration) -> Result<Configuration> {
    sqlx::query("UPDATE configurations SET key = ?, value = ? WHERE id = ?")
        .bind(&config.key).bind(&config.value).bind(id)
        .execute(pool).await?;
    Ok(Configuration { id: Some(id), ..config })
}
pub async fn delete_configuration(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM configurations WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}
