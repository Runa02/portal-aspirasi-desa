BEGIN;

ALTER TABLE reports
  ADD COLUMN IF NOT EXISTS number_report TEXT GENERATED ALWAYS AS (
    'SD-' || EXTRACT(YEAR FROM created_at AT TIME ZONE 'Asia/Jakarta')::integer::text
    || '-' || LPAD(id::text, GREATEST(4, LENGTH(id::text)), '0')
  ) STORED NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_number_report ON reports (number_report);

COMMIT;
