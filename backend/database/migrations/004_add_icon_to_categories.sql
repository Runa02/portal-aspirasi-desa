BEGIN;

ALTER TABLE categories ADD COLUMN IF NOT EXISTS icon VARCHAR(32);

UPDATE categories
SET icon = CASE LOWER(TRIM(name))
  WHEN 'drainase' THEN 'droplets'
  WHEN 'infrastruktur' THEN 'construction'
  WHEN 'keamanan' THEN 'shield'
  WHEN 'kebersihan' THEN 'trash'
  WHEN 'kesehatan' THEN 'hospital'
  WHEN 'pendidikan' THEN 'graduation-cap'
  WHEN 'penerangan' THEN 'lightbulb'
  WHEN 'sosial' THEN 'users'
  ELSE 'folder-tree'
END
WHERE icon IS NULL;

ALTER TABLE categories
  ALTER COLUMN icon SET DEFAULT 'folder-tree',
  ALTER COLUMN icon SET NOT NULL;

COMMIT;
