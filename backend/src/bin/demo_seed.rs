//! Populates the database with a realistic Air Algérie presentation dataset.
//!
//! Run with:
//!   cargo run --bin demo_seed -- sqlite:/full/path/to/hify.db
//!
//! If no path is given the script tries the Tauri AppData location on Windows,
//! then falls back to sqlite:hify.db in the current directory.
//!
//! Credentials after seeding:
//!   Desktop app (admin panel):    admin / 1921
//!   Web portal — Maintenance:     maintenance / maint2025
//!   Web portal — Commercial:      commercial  / comm2025

use sqlx::SqlitePool;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let db_url = resolve_db_url();
    println!("🌱  Seeding demo database: {}", db_url);

    let pool = hify_core::db::init::create_pool(&db_url).await?;
    hify_core::db::init::run_migrations(&pool).await?;

    wipe(&pool).await?;
    println!("   ✓ existing data cleared");

    seed(&pool).await?;

    println!();
    println!("✅  Done — database is ready for the presentation.");
    println!();
    println!("   Desktop app:            admin / 1921");
    println!("   Web portal Maintenance: maintenance / maint2025");
    println!("   Web portal Commercial:  commercial  / comm2025");
    Ok(())
}

fn resolve_db_url() -> String {
    if let Some(arg) = std::env::args().nth(1) {
        return arg;
    }
    #[cfg(target_os = "windows")]
    {
        // Tauri v2 dev bundle identifier defaults to com.tauri.dev
        let candidates = vec![
            format!(
                "sqlite:{}/com.tauri.dev/hify.db",
                std::env::var("APPDATA").unwrap_or_default()
            ),
            format!(
                "sqlite:{}/hify/hify.db",
                std::env::var("APPDATA").unwrap_or_default()
            ),
        ];
        for c in &candidates {
            let path = c.trim_start_matches("sqlite:");
            if std::path::Path::new(path).exists() {
                println!("   (auto-detected db at {})", path);
                return c.clone();
            }
        }
    }
    "sqlite:hify.db".to_string()
}

// ── WIPE ─────────────────────────────────────────────────────────────────────

async fn wipe(pool: &SqlitePool) -> anyhow::Result<()> {
    // Reverse FK order
    for tbl in &[
        "session_proofs",
        "session_attendances",
        "teacher_programs",
        "program_progress",
        "training_histories",
        "system_logs",
        "configurations",
        "sessions",
        "training_assignments",
        "teachers",
        "trainings",
        "recurring_programs",
        "employees",
        "web_users",
        "budget_profiles",
        "years",
    ] {
        sqlx::query(&format!("DELETE FROM {tbl}"))
            .execute(pool)
            .await?;
    }
    // Keep department 100 (Unassigned) required by run_migrations
    sqlx::query("DELETE FROM departments WHERE id != 100")
        .execute(pool)
        .await?;
    Ok(())
}

// ── SEED ORCHESTRATION ───────────────────────────────────────────────────────

async fn seed(pool: &SqlitePool) -> anyhow::Result<()> {
    print!("   years … ");
    seed_years(pool).await?;
    println!("ok");

    print!("   departments … ");
    seed_departments(pool).await?;
    println!("ok");

    print!("   budget profiles … ");
    seed_budget_profiles(pool).await?;
    println!("ok");

    print!("   employees (26) … ");
    seed_employees(pool).await?;
    println!("ok");

    print!("   trainings … ");
    seed_trainings(pool).await?;
    println!("ok");

    print!("   recurring programs … ");
    seed_recurring_programs(pool).await?;
    println!("ok");

    print!("   teachers … ");
    seed_teachers(pool).await?;
    println!("ok");

    print!("   teacher-program links … ");
    seed_teacher_programs(pool).await?;
    println!("ok");

    print!("   training assignments (2025) … ");
    seed_training_assignments(pool).await?;
    println!("ok");

    print!("   training histories … ");
    seed_training_histories(pool).await?;
    println!("ok");

    print!("   sessions … ");
    seed_sessions(pool).await?;
    println!("ok");

    print!("   session attendances … ");
    seed_session_attendances(pool).await?;
    println!("ok");

    print!("   program progress … ");
    seed_program_progress(pool).await?;
    println!("ok");

    print!("   web users … ");
    seed_web_users(pool).await?;
    println!("ok");

    print!("   system logs … ");
    seed_system_logs(pool).await?;
    println!("ok");

    print!("   configurations … ");
    seed_configurations(pool).await?;
    println!("ok");

    Ok(())
}

// ── YEARS ────────────────────────────────────────────────────────────────────

async fn seed_years(pool: &SqlitePool) -> anyhow::Result<()> {
    for (id, value) in [(1, 2025), (2, 2026)] {
        sqlx::query("INSERT INTO years (id, value) VALUES (?, ?)")
            .bind(id)
            .bind(value)
            .execute(pool)
            .await?;
    }
    Ok(())
}

// ── DEPARTMENTS ──────────────────────────────────────────────────────────────

async fn seed_departments(pool: &SqlitePool) -> anyhow::Result<()> {
    let depts = [
        (1i64, "Direction Générale"),
        (2, "Maintenance Aéronautique"),
        (3, "Exploitation Commerciale"),
        (4, "Ressources Humaines"),
        (5, "Direction Informatique"),
        (6, "Sécurité & Sûreté"),
    ];
    for (id, name) in depts {
        sqlx::query("INSERT INTO departments (id, name) VALUES (?, ?)")
            .bind(id)
            .bind(name)
            .execute(pool)
            .await?;
    }
    Ok(())
}

// ── BUDGET PROFILES ──────────────────────────────────────────────────────────

async fn seed_budget_profiles(pool: &SqlitePool) -> anyhow::Result<()> {
    // (id, name, mission_fee/day, transport_fee/day, max_days, mission_per_night, transport_per_night)
    let profiles: &[(i64, &str, f64, f64, i64, bool, bool)] = &[
        (1, "Cadre Supérieur", 4500.0, 2000.0, 10, false, false),
        (2, "Cadre",           3500.0, 1500.0, 10, false, false),
        (3, "Technicien",      2500.0, 1000.0,  7, false, false),
        (4, "Agent",           1800.0,  800.0,  5, false, false),
    ];
    for (id, name, mf, tf, md, mpn, tpn) in profiles {
        sqlx::query(
            "INSERT INTO budget_profiles (id, name, mission_fee, transport_fee, max_days, mission_per_night, transport_per_night)
             VALUES (?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(id).bind(name).bind(mf).bind(tf).bind(md).bind(mpn).bind(tpn)
        .execute(pool).await?;
    }
    Ok(())
}

// ── EMPLOYEES ────────────────────────────────────────────────────────────────

async fn seed_employees(pool: &SqlitePool) -> anyhow::Result<()> {
    // Direction Générale (dept 1)
    e(pool, 1,  "Rachid Boudiaf",    Some("Administration"),          "cadre",    1, 1, "none",     true, "2010-01-15", None,                         meta_full("Directeur Général",                  "1970-03-15", "Ingénieur en Génie Mécanique", "1993-06-20")).await?;
    e(pool, 2,  "Samira Kaci",        Some("Secrétariat de Direction"), "maitrise", 1, 3, "none",     true, "2015-03-01", None,                         None).await?;

    // Maintenance Aéronautique (dept 2)
    e(pool, 3,  "Amar Benali",        Some("Génie Aéronautique"),       "cadre",    2, 2, "none",     true, "2005-07-15", None,                         meta_full("Chef de Département Maintenance",     "1975-08-22", "Ingénieur Aéronautique",       "1998-07-10")).await?;
    e(pool, 4,  "Mohamed Zerrouk",    Some("Maintenance Airbus A320"),   "maitrise", 2, 3, "active",   true, "2012-06-01", Some("Cellule Avions"),        None).await?;
    e(pool, 5,  "Kamel Laïd",         Some("Maintenance Airbus A320"),   "maitrise", 2, 3, "active",   true, "2013-02-15", Some("Cellule Avions"),        None).await?;
    e(pool, 6,  "Said Mansouri",      Some("Mécanicien Moteurs"),        "maitrise", 2, 3, "active",   true, "2014-09-01", Some("Atelier Moteurs"),       None).await?;
    e(pool, 7,  "Houssine Tighilet",  Some("Mécanicien Moteurs"),        "maitrise", 2, 3, "inactive", true, "2011-03-20", Some("Atelier Moteurs"),       None).await?;
    e(pool, 8,  "Farid Hamaïl",       Some("Agent Ligne de Vol"),        "execution",2, 4, "active",   true, "2016-01-10", Some("Ligne de Vol"),          None).await?;
    e(pool, 9,  "Riad Cheriet",       Some("Technicien Avionique"),      "maitrise", 2, 3, "active",   true, "2017-05-08", Some("Ligne de Vol"),          None).await?;

    // Exploitation Commerciale (dept 3)
    e(pool, 10, "Leila Amrani",       Some("Commerce Aérien"),           "cadre",    3, 2, "none",     true, "2008-11-01", None,                         meta_title_birth("Chef Département Commercial",  "1978-05-12")).await?;
    e(pool, 11, "Nassim Hadj",        Some("Ventes & Billetterie"),      "maitrise", 3, 3, "none",     true, "2016-07-01", None,                         None).await?;
    e(pool, 12, "Asma Bentounes",     Some("Réservations"),              "maitrise", 3, 3, "none",     true, "2019-03-15", None,                         None).await?;
    e(pool, 13, "Bilal Khiter",       Some("Agent Guichet"),             "execution",3, 4, "none",     true, "2020-09-01", None,                         None).await?;

    // Ressources Humaines (dept 4)
    e(pool, 14, "Nadia Zeroual",      Some("Gestion des Ressources Humaines"), "cadre", 4, 2, "none", true, "2009-04-01", None,                         None).await?;
    e(pool, 15, "Omar Tounsi",        Some("Paie & Affaires Sociales"),  "maitrise", 4, 3, "none",     true, "2018-01-15", None,                         None).await?;
    e(pool, 16, "Warda Adimi",        None,                              "execution",4, 4, "none",     true, "2021-06-01", None,                         None).await?;
    e(pool, 17, "Sonia Belounis",     Some("Recrutement & Formation"),   "cadre",    4, 2, "none",     true, "2014-08-01", None,                         None).await?;

    // Direction Informatique (dept 5)
    e(pool, 18, "Yassine Hamidi",     Some("Systèmes d'Information"),    "cadre",    5, 1, "none",     true, "2007-09-01", None,                         meta_full("Directeur des Systèmes d'Information","1972-11-30", "Master en Informatique",       "1996-07-05")).await?;
    e(pool, 19, "Meriem Belkacem",    Some("Développement Logiciel"),    "maitrise", 5, 3, "none",     true, "2015-02-01", None,                         None).await?;
    e(pool, 20, "Tarek Bouzidi",      Some("Réseaux & Sécurité"),        "maitrise", 5, 3, "none",     true, "2018-06-15", None,                         None).await?;
    e(pool, 21, "Imane Cherchari",    None,                              "execution",5, 4, "none",     true, "2022-01-10", None,                         None).await?;

    // Sécurité & Sûreté (dept 6)
    e(pool, 22, "Abdelkader Ghioua",  Some("Sécurité Aéroportuaire"),    "cadre",    6, 2, "none",     true, "2010-05-01", None,                         None).await?;
    e(pool, 23, "Djamel Bensalem",    Some("Contrôle Accès"),            "maitrise", 6, 3, "active",   true, "2013-07-20", Some("Contrôle Accès"),        None).await?;
    e(pool, 24, "Fouad Messa",        Some("Contrôle Accès"),            "maitrise", 6, 3, "active",   true, "2014-11-05", Some("Contrôle Accès"),        None).await?;
    e(pool, 25, "Rachida Khelifa",    Some("Intervention d'Urgence"),    "maitrise", 6, 3, "inactive", true, "2012-03-01", Some("Intervention d'Urgence"),None).await?;
    e(pool, 26, "Hamid Meziane",      Some("Agent Sûreté"),              "execution",6, 4, "active",   true, "2017-08-20", Some("Intervention d'Urgence"),None).await?;

    Ok(())
}

fn meta_full(job: &str, birth: &str, diploma: &str, diploma_date: &str) -> Option<String> {
    Some(format!(
        r#"{{"job_title":"{job}","birth_date":"{birth}","diploma":"{diploma}","diploma_date":"{diploma_date}"}}"#
    ))
}

fn meta_title_birth(job: &str, birth: &str) -> Option<String> {
    Some(format!(r#"{{"job_title":"{job}","birth_date":"{birth}"}}"#))
}

#[allow(clippy::too_many_arguments)]
async fn e(
    pool: &SqlitePool,
    id: i64, name: &str, speciality: Option<&str>,
    grade: &str, dept: i64, bp: i64,
    ate: &str, active: bool, start_date: &str,
    sub_dept: Option<&str>, metadata: Option<String>,
) -> anyhow::Result<()> {
    sqlx::query(
        "INSERT INTO employees
         (id, name, speciality, grade, department_id, budget_profile_id, ate_status, is_active, start_date, sub_department, metadata)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)",
    )
    .bind(id).bind(name).bind(speciality).bind(grade)
    .bind(dept).bind(bp).bind(ate).bind(active)
    .bind(start_date).bind(sub_dept).bind(metadata)
    .execute(pool).await?;
    Ok(())
}

// ── TRAININGS ────────────────────────────────────────────────────────────────

async fn seed_trainings(pool: &SqlitePool) -> anyhow::Result<()> {
    // (id, title, location, category, is_internal)
    let rows: &[(i64, &str, &str, &str, bool)] = &[
        // Common
        (1,  "Sécurité Incendie & Évacuation",       "Alger",    "common",   true),
        (2,  "Anglais Professionnel Niveau B2",        "Alger",    "common",   false),
        (3,  "Excel Avancé & Outils Bureautiques",     "Alger",    "common",   true),
        (4,  "Management et Leadership",               "Oran",     "common",   false),
        // Specific
        (5,  "Maintenance Airbus A320 LEAP",           "Toulouse", "specific", false),
        (6,  "Procédures Commerciales Aériennes",      "Alger",    "specific", true),
        (7,  "Cybersécurité & RGPD",                   "Alger",    "specific", false),
        (8,  "Gestion des Ressources Humaines Moderne","Alger",    "specific", false),
        (9,  "Certification Sécurité Aéroportuaire",   "Alger",    "specific", false),
        (10, "Habilitation Électrique B1/B2",          "Alger",    "specific", true),
    ];
    for (id, title, loc, cat, internal) in rows {
        sqlx::query(
            "INSERT INTO trainings (id, title, location, category, is_internal) VALUES (?,?,?,?,?)",
        )
        .bind(id).bind(title).bind(loc).bind(cat).bind(internal)
        .execute(pool).await?;
    }
    Ok(())
}

// ── RECURRING PROGRAMS ───────────────────────────────────────────────────────
//
// 25 CS modules, all targeting "ATE", all on a 36-month recurrence cycle.
// Programs with sessions in this seed:
//   1  — Algorithms & Data Structures  (25 h)  → sessions 1–4
//   9  — Probability & Statistics       (25 h)  → sessions 5–8  ← EXPIRED
//   13 — Cybersecurity Fundamentals     (40 h)  → sessions 9–14
//   8  — Linear Algebra                 (50 h)  → sessions 15–20
//   12 — Machine Learning               (50 h)  → sessions 21–23

async fn seed_recurring_programs(pool: &SqlitePool) -> anyhow::Result<()> {
    let rows: &[(i64, &str, i64, i64)] = &[
        ( 1, "Algorithms & Data Structures",  25, 36),
        ( 2, "Operating Systems",             35, 36),
        ( 3, "Database Management",           45, 36),
        ( 4, "Computer Networks",             35, 36),
        ( 5, "Software Engineering",          45, 36),
        ( 6, "Web Development",               30, 36),
        ( 7, "Object-Oriented Programming",   35, 36),
        ( 8, "Linear Algebra",                50, 36),
        ( 9, "Probability & Statistics",      25, 36),
        (10, "Discrete Mathematics",          50, 36),
        (11, "Artificial Intelligence",       35, 36),
        (12, "Machine Learning",              50, 36),
        (13, "Cybersecurity Fundamentals",    40, 36),
        (14, "Cloud Computing",               25, 36),
        (15, "Mobile Development",            40, 36),
        (16, "Computer Architecture",         40, 36),
        (17, "Compiler Design",               25, 36),
        (18, "Human-Computer Interaction",    50, 36),
        (19, "Project Management",            20, 36),
        (20, "Information Systems",           20, 36),
        (21, "Digital Logic Design",          30, 36),
        (22, "Distributed Systems",           40, 36),
        (23, "Data Mining",                   35, 36),
        (24, "Embedded Systems",              20, 36),
        (25, "Numerical Analysis",            25, 36),
    ];
    for (id, name, hours, months) in rows {
        sqlx::query(
            "INSERT INTO recurring_programs (id, name, target_group, hours, recurrence_months)
             VALUES (?,?,'ATE',?,?)",
        )
        .bind(id).bind(name).bind(hours).bind(months)
        .execute(pool).await?;
    }
    Ok(())
}

// ── TEACHERS ─────────────────────────────────────────────────────────────────

async fn seed_teachers(pool: &SqlitePool) -> anyhow::Result<()> {
    // (id, name, email, phone, is_external, employee_id)
    let rows: &[(i64, &str, &str, &str, bool, Option<i64>)] = &[
        (1, "Amar Benali",          "amar.benali@airalgerie.dz",   "+213 555 01 23 45", false, Some(3)),
        (2, "Leila Amrani",         "leila.amrani@airalgerie.dz",  "+213 555 06 78 90", false, Some(10)),
        (3, "Jean-Pierre Rouquier", "jp.rouquier@aerotech-fr.com", "+33 6 12 34 56 78", true,  None),
        (4, "Zahia Messaoudi",      "z.messaoudi@formpro.dz",      "+213 661 44 55 66", true,  None),
    ];
    for (id, name, email, phone, ext, emp_id) in rows {
        sqlx::query(
            "INSERT INTO teachers (id, name, email, phone, is_external, employee_id, is_active)
             VALUES (?,?,?,?,?,?,1)",
        )
        .bind(id).bind(name).bind(email).bind(phone).bind(ext).bind(emp_id)
        .execute(pool).await?;
    }
    Ok(())
}

// ── TEACHER–PROGRAM LINKS ────────────────────────────────────────────────────

async fn seed_teacher_programs(pool: &SqlitePool) -> anyhow::Result<()> {
    // teacher 1 (Amar Benali):  Algorithms, Database Management, Web Development
    // teacher 2 (Leila Amrani): Probability & Statistics, Machine Learning, Artificial Intelligence
    // teacher 3 (Jean-Pierre):  Cybersecurity, Computer Networks, Cloud Computing
    // teacher 4 (Zahia):        Linear Algebra, Discrete Mathematics, Numerical Analysis
    for (tid, pid) in [
        (1,1),(1,3),(1,6),
        (2,9),(2,12),(2,11),
        (3,13),(3,4),(3,14),
        (4,8),(4,10),(4,25),
    ] {
        sqlx::query(
            "INSERT INTO teacher_programs (teacher_id, program_id) VALUES (?,?)",
        )
        .bind(tid as i64).bind(pid as i64)
        .execute(pool).await?;
    }
    Ok(())
}

// ── TRAINING ASSIGNMENTS ─────────────────────────────────────────────────────

async fn seed_training_assignments(pool: &SqlitePool) -> anyhow::Result<()> {
    // Completed assignments — have realized costs
    ta(pool, 1,  5, 2, 1, 5, "completed", false, None,           Some("Formation externe à Toulouse, 3 techniciens"),       Some(3), Some("2025-03-25"), Some(1400000.0), Some(1200000.0), Some(115000.0), Some(85000.0),  Some(1400000.0)).await?;
    ta(pool, 2,  1, 2, 1, 3, "completed", false, None,           Some("Sécurité incendie — agents MA"),                      Some(2), Some("2025-02-12"), Some(80000.0),   Some(0.0),       Some(80000.0), Some(0.0),       Some(80000.0)).await?;
    ta(pool, 3,  2, 3, 1,10, "completed", false, None,           Some("Anglais B2 — département commercial"),                Some(1), Some("2025-01-31"), Some(500000.0),  Some(0.0),       Some(320000.0),Some(180000.0), Some(500000.0)).await?;
    ta(pool, 4,  8, 4, 1, 3, "completed", false, None,           Some("GRH Moderne — équipe RH"),                           Some(4), Some("2025-04-16"), Some(76000.0),   Some(0.0),       Some(48000.0), Some(28000.0),  Some(76000.0)).await?;
    ta(pool, 5,  3, 5, 1, 2, "completed", false, None,           Some("Excel avancé — Direction Informatique"),              Some(2), Some("2025-02-05"), Some(30000.0),   Some(0.0),       Some(30000.0), Some(0.0),      Some(30000.0)).await?;

    // Ongoing assignments
    ta(pool, 6,  7, 5, 1, 4, "ongoing",   false, None,           Some("Formation certifiante — examen final prévu"),        Some(5), None,              None,            None,            None,          None,           None).await?;
    ta(pool, 7,  9, 6, 1, 5, "ongoing",   true,  None,           Some("Réaffectation suite à annulation Q1"),               Some(5), None,              None,            None,            None,          None,           None).await?;
    ta(pool, 8,  4, 1, 1, 3, "ongoing",   false, None,           None,                                                      Some(5), None,              None,            None,            None,          None,           None).await?;

    // Planned assignments
    ta(pool, 9,  6, 3, 1, 3, "planned",   false, None,           None,                                                      Some(7), None,              None,            None,            None,          None,           None).await?;
    ta(pool, 10,10, 2, 1, 4, "planned",   false, None,           None,                                                      Some(8), None,              None,            None,            None,          None,           None).await?;
    ta(pool, 11, 1, 6, 1, 2, "planned",   false, None,           None,                                                      Some(9), None,              None,            None,            None,          None,           None).await?;
    ta(pool, 12, 2, 5, 1,10, "planned",   false, Some(450000.0), Some("Négociation tarifaire en cours avec prestataire"),   Some(10),None,             None,            None,            None,          None,           None).await?;
    Ok(())
}

#[allow(clippy::too_many_arguments)]
async fn ta(
    pool: &SqlitePool,
    id: i64, training_id: i64, dept_id: i64, year_id: i64, dur: i64,
    status: &str, reallocated: bool, budget_override: Option<f64>, notes: Option<&str>,
    start_month: Option<i64>, end_date: Option<&str>,
    realized_budget: Option<f64>,
    realized_cout_stage: Option<f64>, realized_frais_mission: Option<f64>,
    realized_frais_hebt_rest: Option<f64>, realized_frais_formation: Option<f64>,
) -> anyhow::Result<()> {
    sqlx::query(
        "INSERT INTO training_assignments
         (id, training_id, department_id, year_id, duration_days, status, is_reallocated,
          budget_override, notes, start_month, end_date,
          realized_budget, realized_cout_stage, realized_frais_mission,
          realized_frais_hebt_rest, realized_frais_formation)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
    )
    .bind(id).bind(training_id).bind(dept_id).bind(year_id).bind(dur)
    .bind(status).bind(reallocated).bind(budget_override).bind(notes)
    .bind(start_month).bind(end_date)
    .bind(realized_budget).bind(realized_cout_stage).bind(realized_frais_mission)
    .bind(realized_frais_hebt_rest).bind(realized_frais_formation)
    .execute(pool).await?;
    Ok(())
}

// ── TRAINING HISTORIES ───────────────────────────────────────────────────────

async fn seed_training_histories(pool: &SqlitePool) -> anyhow::Result<()> {
    // Assignment 1 — Maintenance A320 (completed 2025-03-25)
    th(pool, 3,  1, "completed", "2025-03-25").await?;
    th(pool, 4,  1, "completed", "2025-03-25").await?;
    th(pool, 5,  1, "completed", "2025-03-25").await?;

    // Assignment 2 — Sécurité Incendie MA (completed 2025-02-12)
    th(pool, 4,  2, "completed", "2025-02-12").await?;
    th(pool, 5,  2, "completed", "2025-02-12").await?;
    th(pool, 6,  2, "completed", "2025-02-12").await?;
    th(pool, 8,  2, "absent",    "2025-02-12").await?;

    // Assignment 3 — Anglais EC (completed 2025-01-31)
    th(pool, 10, 3, "completed", "2025-01-31").await?;
    th(pool, 11, 3, "completed", "2025-01-31").await?;
    th(pool, 12, 3, "completed", "2025-01-31").await?;
    th(pool, 13, 3, "absent",    "2025-01-31").await?;

    // Assignment 4 — GRH RH (completed 2025-04-16)
    th(pool, 14, 4, "completed", "2025-04-16").await?;
    th(pool, 15, 4, "completed", "2025-04-16").await?;

    // Assignment 5 — Excel DI (completed 2025-02-05)
    th(pool, 19, 5, "completed", "2025-02-05").await?;
    th(pool, 20, 5, "completed", "2025-02-05").await?;
    th(pool, 21, 5, "completed", "2025-02-05").await?;

    Ok(())
}

async fn th(
    pool: &SqlitePool,
    emp_id: i64, assign_id: i64, outcome: &str, date: &str,
) -> anyhow::Result<()> {
    sqlx::query(
        "INSERT INTO training_histories (employee_id, assignment_id, outcome, completion_date)
         VALUES (?,?,?,?)",
    )
    .bind(emp_id).bind(assign_id).bind(outcome).bind(date)
    .execute(pool).await?;
    Ok(())
}

// ── SESSIONS ─────────────────────────────────────────────────────────────────
//
// Five programs have sessions. Session durations are chosen so completing
// all sessions of a program exactly meets the hour requirement:
//
//   Prog 1  Algorithms (25 h):  3 completed × 510 min (8.5 h) = 25.5 h  + 1 upcoming
//   Prog 9  Statistics (25 h):  3 completed × 510 min         = 25.5 h  + 1 upcoming ← EXPIRED
//     Last completed session: 2023-05-04 → expiry 2026-05-04 → expired 16 days ago
//     Renewal session scheduled 2026-05-28 (8 days away) ← LIVE DEMO TARGET
//   Prog 13 Cybersecurity (40 h): 5 completed × 480 min (8 h) = 40 h    + 1 upcoming
//   Prog 8  Linear Algebra (50 h): 5 completed × 600 min (10 h) = 50 h  + 1 upcoming
//   Prog 12 Machine Learning (50 h): 2 completed × 600 min = 20 h (in progress) + 1 upcoming

async fn seed_sessions(pool: &SqlitePool) -> anyhow::Result<()> {
    // ── Program 1 — Algorithms & Data Structures ──────────────────────────────
    sess(pool,  1,  1, Some(1), "2023-06-15", 510, "completed", 1).await?;
    sess(pool,  2,  1, Some(1), "2023-10-20", 510, "completed", 2).await?;
    sess(pool,  3,  1, Some(1), "2024-03-12", 510, "completed", 3).await?;
    sess(pool,  4,  1, Some(1), "2026-07-10", 510, "scheduled", 4).await?; // UPCOMING

    // ── Program 9 — Probability & Statistics (EXPIRED 2026-05-04) ─────────────
    sess(pool,  5,  9, Some(2), "2022-12-10", 510, "completed", 1).await?;
    sess(pool,  6,  9, Some(2), "2023-04-20", 510, "completed", 2).await?;
    sess(pool,  7,  9, Some(2), "2023-05-04", 510, "completed", 3).await?; // expiry = 2026-05-04
    sess(pool,  8,  9, Some(2), "2026-05-28", 510, "scheduled", 4).await?; // UPCOMING — 8 days away

    // ── Program 13 — Cybersecurity Fundamentals ───────────────────────────────
    sess(pool,  9, 13, Some(3), "2024-11-20", 480, "completed", 1).await?;
    sess(pool, 10, 13, Some(3), "2025-01-15", 480, "completed", 2).await?;
    sess(pool, 11, 13, Some(3), "2025-03-10", 480, "completed", 3).await?;
    sess(pool, 12, 13, Some(3), "2025-05-15", 480, "completed", 4).await?;
    sess(pool, 13, 13, Some(3), "2025-07-10", 480, "completed", 5).await?;
    sess(pool, 14, 13, Some(3), "2026-07-15", 480, "scheduled", 6).await?; // UPCOMING

    // ── Program 8 — Linear Algebra ────────────────────────────────────────────
    sess(pool, 15,  8, Some(4), "2024-04-10", 600, "completed", 1).await?;
    sess(pool, 16,  8, Some(4), "2024-08-22", 600, "completed", 2).await?;
    sess(pool, 17,  8, Some(4), "2025-01-15", 600, "completed", 3).await?;
    sess(pool, 18,  8, Some(4), "2025-05-20", 600, "completed", 4).await?;
    sess(pool, 19,  8, Some(4), "2025-10-10", 600, "completed", 5).await?;
    sess(pool, 20,  8, Some(4), "2026-06-15", 600, "scheduled", 6).await?; // UPCOMING

    // ── Program 12 — Machine Learning (in progress) ───────────────────────────
    sess(pool, 21, 12, Some(2), "2024-09-10", 600, "completed", 1).await?;
    sess(pool, 22, 12, Some(2), "2025-02-15", 600, "completed", 2).await?;
    sess(pool, 23, 12, Some(2), "2026-06-05", 600, "scheduled", 3).await?; // UPCOMING

    Ok(())
}

async fn sess(
    pool: &SqlitePool,
    id: i64, prog_id: i64, teacher_id: Option<i64>,
    date: &str, duration: i64, status: &str, order: i64,
) -> anyhow::Result<()> {
    sqlx::query(
        "INSERT INTO sessions (id, program_id, teacher_id, date, duration_minutes, status, session_order)
         VALUES (?,?,?,?,?,?,?)",
    )
    .bind(id).bind(prog_id).bind(teacher_id).bind(date).bind(duration).bind(status).bind(order)
    .execute(pool).await?;
    Ok(())
}

// ── SESSION ATTENDANCES ───────────────────────────────────────────────────────
//
// ATE employees: 4,5,6,7,8,9 (Maintenance) and 23,24,25,26 (Sécurité & Sûreté)

async fn seed_session_attendances(pool: &SqlitePool) -> anyhow::Result<()> {
    // ── Algorithms (sessions 1–3) ─────────────────────────────────────────────
    att(pool,  1, &[4,5,6,23],       &[7,8,9,24,25,26]).await?;
    att(pool,  2, &[4,5,8,23,24],    &[6,7,9,25,26]).await?;
    att(pool,  3, &[4,5,6,8,23],     &[7,9,24,25,26]).await?;

    // ── Statistics (sessions 5–7) — all three sessions fully attended by same group
    att(pool,  5, &[4,5,6,9,23],     &[7,8,24,25,26]).await?;
    att(pool,  6, &[4,5,6,9,23,24],  &[7,8,25,26]).await?;
    att(pool,  7, &[4,5,6,9,23],     &[7,8,24,25,26]).await?;

    // ── Cybersecurity (sessions 9–13) — same four employees all five sessions
    for sess_id in [9,10,11,12,13] {
        att(pool, sess_id, &[4,5,8,23], &[6,7,9,24,25,26]).await?;
    }

    // ── Linear Algebra (sessions 15–19) ──────────────────────────────────────
    att(pool, 15, &[4,5,7,24],         &[6,8,9,23,25,26]).await?;
    att(pool, 16, &[4,5,7,9,24],       &[6,8,23,25,26]).await?;
    att(pool, 17, &[4,5,7,9,23,24],    &[6,8,25,26]).await?;
    att(pool, 18, &[4,5,7,9,23,24],    &[6,8,25,26]).await?;
    att(pool, 19, &[4,5,7,9,23,24],    &[6,8,25,26]).await?;

    // ── Machine Learning (sessions 21–22) ─────────────────────────────────────
    att(pool, 21, &[4,6,9,24],         &[5,7,8,23,25,26]).await?;
    att(pool, 22, &[4,6,9,24],         &[5,7,8,23,25,26]).await?;

    Ok(())
}

async fn att(pool: &SqlitePool, sess_id: i64, present: &[i64], absent: &[i64]) -> anyhow::Result<()> {
    for emp_id in present {
        sqlx::query(
            "INSERT INTO session_attendances (session_id, employee_id, present) VALUES (?,?,1)",
        )
        .bind(sess_id).bind(emp_id)
        .execute(pool).await?;
    }
    for emp_id in absent {
        sqlx::query(
            "INSERT INTO session_attendances (session_id, employee_id, present) VALUES (?,?,0)",
        )
        .bind(sess_id).bind(emp_id)
        .execute(pool).await?;
    }
    Ok(())
}

// ── PROGRAM PROGRESS ─────────────────────────────────────────────────────────
//
// Only seeded for the 5 programs that have sessions.
// The remaining 20 programs get zero-progress records automatically from the
// startup seed (services::recurring::seed_all_ate_progress uses INSERT OR IGNORE).
//
// Session hours used per program:
//   Prog  1 (Algorithms, 25 h):  510 min/sess × 3 done = 25.5 h → CURRENT if all 3 attended
//   Prog  9 (Statistics, 25 h):  510 min/sess × 3 done = 25.5 h → EXPIRED 2026-05-04
//   Prog 13 (Cybersecurity, 40h):480 min/sess × 5 done = 40 h   → CURRENT if all 5 attended
//   Prog  8 (Linear Algebra, 50h):600 min/sess × 5 done = 50 h  → CURRENT if all 5 attended
//   Prog 12 (Machine Learning, 50h):600 min/sess × 2 done = 20h → in progress, nobody current yet

async fn seed_program_progress(pool: &SqlitePool) -> anyhow::Result<()> {
    // (employee_id, program_id, is_current, expiry_date, hours_count)
    let rows: &[(i64, i64, bool, Option<&str>, f64)] = &[
        // ── Prog 1 — Algorithms & Data Structures ────────────────────────────
        // emp4,5,23 attended all 3 sessions (25.5h); others partial
        (4,  1, true,  Some("2027-03-12"), 25.5),
        (5,  1, true,  Some("2027-03-12"), 25.5),
        (6,  1, false, None,               17.0),  // sessions 1 + 3 only
        (7,  1, false, None,                0.0),
        (8,  1, false, None,               17.0),  // sessions 2 + 3 only
        (9,  1, false, None,                0.0),
        (23, 1, true,  Some("2027-03-12"), 25.5),
        (24, 1, false, None,                8.5),  // session 2 only
        (25, 1, false, None,                0.0),
        (26, 1, false, None,                0.0),

        // ── Prog 9 — Probability & Statistics (EXPIRED 2026-05-04) ───────────
        // emp4,5,6,9,23 attended all 3 sessions (25.5h) but cert expired 16 days ago
        (4,  9, false, Some("2026-05-04"), 25.5),
        (5,  9, false, Some("2026-05-04"), 25.5),
        (6,  9, false, Some("2026-05-04"), 25.5),
        (7,  9, false, None,                0.0),
        (8,  9, false, None,                0.0),
        (9,  9, false, Some("2026-05-04"), 25.5),
        (23, 9, false, Some("2026-05-04"), 25.5),
        (24, 9, false, None,                8.5),  // session 6 only
        (25, 9, false, None,                0.0),
        (26, 9, false, None,                0.0),

        // ── Prog 13 — Cybersecurity Fundamentals ─────────────────────────────
        // emp4,5,8,23 attended all 5 sessions (40h) → CURRENT
        (4,  13, true,  Some("2028-07-10"), 40.0),
        (5,  13, true,  Some("2028-07-10"), 40.0),
        (6,  13, false, None,                0.0),
        (7,  13, false, None,                0.0),
        (8,  13, true,  Some("2028-07-10"), 40.0),
        (9,  13, false, None,                0.0),
        (23, 13, true,  Some("2028-07-10"), 40.0),
        (24, 13, false, None,                0.0),
        (25, 13, false, None,                0.0),
        (26, 13, false, None,                0.0),

        // ── Prog 8 — Linear Algebra ───────────────────────────────────────────
        // emp4,5,7,24 attend all 5; emp9,23 join from session 2/3 respectively
        (4,  8, true,  Some("2028-10-10"), 50.0),
        (5,  8, true,  Some("2028-10-10"), 50.0),
        (6,  8, false, None,                0.0),
        (7,  8, true,  Some("2028-10-10"), 50.0),
        (8,  8, false, None,                0.0),
        (9,  8, false, None,               40.0),  // sessions 16–19 only (4 × 10h = 40h)
        (23, 8, false, None,               30.0),  // sessions 17–19 only (3 × 10h = 30h)
        (24, 8, true,  Some("2028-10-10"), 50.0),
        (25, 8, false, None,                0.0),
        (26, 8, false, None,                0.0),

        // ── Prog 12 — Machine Learning (in progress) ──────────────────────────
        // Only 2 sessions done (20h), requirement is 50h — nobody current yet
        (4,  12, false, None, 20.0),
        (5,  12, false, None,  0.0),
        (6,  12, false, None, 20.0),
        (7,  12, false, None,  0.0),
        (8,  12, false, None,  0.0),
        (9,  12, false, None, 20.0),
        (23, 12, false, None,  0.0),
        (24, 12, false, None, 20.0),
        (25, 12, false, None,  0.0),
        (26, 12, false, None,  0.0),
    ];
    for (emp, prog, current, expiry, hours) in rows {
        sqlx::query(
            "INSERT INTO program_progress (employee_id, program_id, is_current, expiry_date, hours_count)
             VALUES (?,?,?,?,?)",
        )
        .bind(emp).bind(prog).bind(current).bind(expiry).bind(hours)
        .execute(pool).await?;
    }
    Ok(())
}

// ── WEB USERS ────────────────────────────────────────────────────────────────

async fn seed_web_users(pool: &SqlitePool) -> anyhow::Result<()> {
    let creds = [
        (1i64, "admin",        "1921",       100i64),
        (2,    "maintenance",  "maint2025",    2),
        (3,    "commercial",   "comm2025",     3),
    ];
    for (id, username, password, dept_id) in creds {
        let pwd = password.to_string();
        let hash = tokio::task::spawn_blocking(move || bcrypt::hash(&pwd, 10))
            .await
            .map_err(|e| anyhow::anyhow!("spawn_blocking panic: {e}"))??;

        sqlx::query(
            "INSERT INTO web_users (id, username, password_hash, password_plain, department_id, is_active)
             VALUES (?,?,?,?,?,1)
             ON CONFLICT(username) DO UPDATE SET
               password_hash  = excluded.password_hash,
               password_plain = excluded.password_plain,
               department_id  = excluded.department_id,
               is_active      = 1",
        )
        .bind(id).bind(username).bind(&hash).bind(password).bind(dept_id)
        .execute(pool).await?;
    }
    Ok(())
}

// ── SYSTEM LOGS ──────────────────────────────────────────────────────────────

async fn seed_system_logs(pool: &SqlitePool) -> anyhow::Result<()> {
    let rows: &[(&str, Option<&str>, Option<i64>, &str, &str, &str)] = &[
        ("import",      Some("employees"),          None,    "Importation de 26 agents depuis Excel",                              r#"{"source":"personnel_2025.xlsx","rows":26}"#,        "2025-01-15T10:30:00Z"),
        ("audit",       Some("training_assignment"),Some(1), "Formation Maintenance A320 — clôturée (3 participants)",             r#"{"assignment_id":1,"outcome":"completed"}"#,         "2025-03-25T17:00:00Z"),
        ("audit",       Some("training_assignment"),Some(3), "Formation Anglais Professionnel — clôturée (4 participants)",        r#"{"assignment_id":3,"outcome":"completed"}"#,         "2025-01-31T16:30:00Z"),
        ("audit",       Some("web_user"),           None,    "Comptes portail web créés pour Maintenance et Commercial",           r#"{"users":["maintenance","commercial"]}"#,            "2025-01-16T09:00:00Z"),
        ("reallocation",Some("training_assignment"),Some(7), "Réaffectation Certification Sécurité Aéroportuaire (Q1 → Q2)",      r#"{"from_month":2,"to_month":5,"reason":"Indisponibilité formateur"}"#, "2025-04-02T10:15:00Z"),
    ];
    for (log_type, entity_type, entity_id, action, payload, ts) in rows {
        sqlx::query(
            "INSERT INTO system_logs (log_type, entity_type, entity_id, action, payload, timestamp)
             VALUES (?,?,?,?,?,?)",
        )
        .bind(log_type).bind(entity_type).bind(entity_id).bind(action).bind(payload).bind(ts)
        .execute(pool).await?;
    }
    Ok(())
}

// ── CONFIGURATIONS ───────────────────────────────────────────────────────────

async fn seed_configurations(pool: &SqlitePool) -> anyhow::Result<()> {
    sqlx::query("INSERT INTO configurations (key, value) VALUES ('app_version', '2.0')")
        .execute(pool)
        .await?;
    Ok(())
}
