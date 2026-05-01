use sqlx::SqlitePool;
use crate::db::models::{Training, TrainingAssignment, TrainingHistory};
use anyhow::Result;

// TRAININGS
pub async fn list_trainings(pool: &SqlitePool) -> Result<Vec<Training>> {
    Ok(sqlx::query_as::<_, Training>("SELECT * FROM trainings").fetch_all(pool).await?)
}
pub async fn get_training(pool: &SqlitePool, id: i64) -> Result<Training> {
    Ok(sqlx::query_as::<_, Training>("SELECT * FROM trainings WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_training(pool: &SqlitePool, training: Training) -> Result<Training> {
    let res = sqlx::query("INSERT INTO trainings (title, location, category, is_internal) VALUES (?, ?, ?, ?)")
        .bind(&training.title).bind(&training.location).bind(&training.category).bind(training.is_internal)
        .execute(pool).await?;
    Ok(Training { id: Some(res.last_insert_rowid()), ..training })
}
pub async fn update_training(pool: &SqlitePool, id: i64, training: Training) -> Result<Training> {
    sqlx::query("UPDATE trainings SET title = ?, location = ?, category = ?, is_internal = ? WHERE id = ?")
        .bind(&training.title).bind(&training.location).bind(&training.category).bind(training.is_internal).bind(id)
        .execute(pool).await?;
    Ok(Training { id: Some(id), ..training })
}
pub async fn delete_training(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM trainings WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// TRAINING ASSIGNMENTS
pub async fn list_training_assignments(pool: &SqlitePool) -> Result<Vec<TrainingAssignment>> {
    Ok(sqlx::query_as::<_, TrainingAssignment>("SELECT * FROM training_assignments").fetch_all(pool).await?)
}
pub async fn get_training_assignment(pool: &SqlitePool, id: i64) -> Result<TrainingAssignment> {
    Ok(sqlx::query_as::<_, TrainingAssignment>("SELECT * FROM training_assignments WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_training_assignment(pool: &SqlitePool, ta: TrainingAssignment) -> Result<TrainingAssignment> {
    let res = sqlx::query("INSERT INTO training_assignments (training_id, department_id, year_id, duration_days, status, is_reallocated, budget_override, notes, start_month, end_month, realized_budget, realized_cout_stage, realized_frais_mission, realized_frais_hebt_rest, realized_frais_formation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(ta.training_id).bind(ta.department_id).bind(ta.year_id).bind(ta.duration_days).bind(&ta.status).bind(ta.is_reallocated).bind(ta.budget_override).bind(&ta.notes).bind(ta.start_month).bind(ta.end_month).bind(ta.realized_budget).bind(ta.realized_cout_stage).bind(ta.realized_frais_mission).bind(ta.realized_frais_hebt_rest).bind(ta.realized_frais_formation)
        .execute(pool).await?;
    Ok(TrainingAssignment { id: Some(res.last_insert_rowid()), ..ta })
}
pub async fn update_training_assignment(pool: &SqlitePool, id: i64, ta: TrainingAssignment) -> Result<TrainingAssignment> {
    sqlx::query("UPDATE training_assignments SET training_id = ?, department_id = ?, year_id = ?, duration_days = ?, status = ?, is_reallocated = ?, budget_override = ?, notes = ?, start_month = ?, end_month = ?, realized_budget = ?, realized_cout_stage = ?, realized_frais_mission = ?, realized_frais_hebt_rest = ?, realized_frais_formation = ? WHERE id = ?")
        .bind(ta.training_id).bind(ta.department_id).bind(ta.year_id).bind(ta.duration_days).bind(&ta.status).bind(ta.is_reallocated).bind(ta.budget_override).bind(&ta.notes).bind(ta.start_month).bind(ta.end_month).bind(ta.realized_budget).bind(ta.realized_cout_stage).bind(ta.realized_frais_mission).bind(ta.realized_frais_hebt_rest).bind(ta.realized_frais_formation).bind(id)
        .execute(pool).await?;
    Ok(TrainingAssignment { id: Some(id), ..ta })
}
pub async fn delete_training_assignment(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM training_assignments WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}

// TRAINING HISTORIES
pub async fn list_training_histories(pool: &SqlitePool) -> Result<Vec<TrainingHistory>> {
    Ok(sqlx::query_as::<_, TrainingHistory>("SELECT * FROM training_histories").fetch_all(pool).await?)
}
pub async fn get_training_history(pool: &SqlitePool, id: i64) -> Result<TrainingHistory> {
    Ok(sqlx::query_as::<_, TrainingHistory>("SELECT * FROM training_histories WHERE id = ?").bind(id).fetch_one(pool).await?)
}
pub async fn create_training_history(pool: &SqlitePool, th: TrainingHistory) -> Result<TrainingHistory> {
    let res = sqlx::query("INSERT INTO training_histories (employee_id, assignment_id, outcome, completion_date) VALUES (?, ?, ?, ?)")
        .bind(th.employee_id).bind(th.assignment_id).bind(&th.outcome).bind(&th.completion_date)
        .execute(pool).await?;
    Ok(TrainingHistory { id: Some(res.last_insert_rowid()), ..th })
}
pub async fn update_training_history(pool: &SqlitePool, id: i64, th: TrainingHistory) -> Result<TrainingHistory> {
    sqlx::query("UPDATE training_histories SET employee_id = ?, assignment_id = ?, outcome = ?, completion_date = ? WHERE id = ?")
        .bind(th.employee_id).bind(th.assignment_id).bind(&th.outcome).bind(&th.completion_date).bind(id)
        .execute(pool).await?;
    Ok(TrainingHistory { id: Some(id), ..th })
}
pub async fn delete_training_history(pool: &SqlitePool, id: i64) -> Result<()> {
    sqlx::query("DELETE FROM training_histories WHERE id = ?")
        .bind(id)
        .execute(pool).await?;
    Ok(())
}
