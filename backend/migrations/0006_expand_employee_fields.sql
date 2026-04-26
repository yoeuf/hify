-- Add sub_department and metadata (JSON) to employees
ALTER TABLE employees ADD COLUMN sub_department TEXT;
ALTER TABLE employees ADD COLUMN metadata TEXT;
