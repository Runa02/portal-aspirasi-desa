ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE user_profiles
SET is_verified = TRUE
WHERE is_verified = FALSE
  AND nik IS NOT NULL
  AND phone IS NOT NULL;
