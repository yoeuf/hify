-- Distinguish the two kinds of session attendees:
--   * assigned     (chosen at session creation) — always have a row; present
--                  may be true (default) or false.
--   * non-assigned (added later in the session detail) — only get a row when
--                  present, and that row's present is always true.
ALTER TABLE session_attendances ADD COLUMN assigned BOOLEAN NOT NULL DEFAULT 0;
