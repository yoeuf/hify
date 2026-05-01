-- Break realized budget into the 4 standard Algerian training cost categories
ALTER TABLE training_assignments ADD COLUMN realized_cout_stage REAL;
ALTER TABLE training_assignments ADD COLUMN realized_frais_mission REAL;
ALTER TABLE training_assignments ADD COLUMN realized_frais_hebt_rest REAL;
ALTER TABLE training_assignments ADD COLUMN realized_frais_formation REAL;
