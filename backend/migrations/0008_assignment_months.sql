-- Add planned month range to training assignments
ALTER TABLE training_assignments ADD COLUMN start_month INTEGER;
ALTER TABLE training_assignments ADD COLUMN end_month INTEGER;
