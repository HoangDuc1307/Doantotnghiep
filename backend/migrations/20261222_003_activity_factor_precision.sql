BEGIN;

ALTER TABLE nutrition_profiles
  ALTER COLUMN activity_factor TYPE NUMERIC(4,3)
  USING activity_factor::NUMERIC(4,3);

COMMIT;
