-- Seed program_progress for every existing ATE employee × ATE program pair
-- that doesn't already have a record.
-- Uses INSERT OR IGNORE so it's safe to run repeatedly.
INSERT OR IGNORE INTO program_progress (employee_id, program_id, is_current, expiry_date, hours_count)
SELECT
    e.id,
    rp.id,
    0,
    CASE
        WHEN e.start_date IS NOT NULL AND e.start_date != ''
        THEN date(e.start_date, '+' || rp.recurrence_months || ' months')
        ELSE NULL
    END,
    0.0
FROM employees e
CROSS JOIN recurring_programs rp
WHERE e.ate_status != 'none'
  AND lower(rp.target_group) = 'ate';
