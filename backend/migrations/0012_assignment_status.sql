-- Rename assignment statuses: pending/urgent/cancelled → planned, on_going → ongoing
UPDATE training_assignments SET status = 'planned'  WHERE status IN ('pending', 'urgent', 'cancelled');
UPDATE training_assignments SET status = 'ongoing'  WHERE status = 'on_going';
