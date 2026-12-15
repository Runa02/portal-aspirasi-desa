ALTER TABLE report_attachments
  ADD COLUMN IF NOT EXISTS purpose VARCHAR(16) NOT NULL DEFAULT 'before'
  CHECK (purpose IN ('before', 'after'));
