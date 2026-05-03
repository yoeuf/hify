-- Replace end_month (integer 1-12) with end_date (full ISO date set on completion)
ALTER TABLE training_assignments ADD COLUMN end_date TEXT;
