BEGIN;

CREATE TABLE IF NOT EXISTS nutrition_sources (
  id TEXT PRIMARY KEY,
  provider_key TEXT NOT NULL,
  display_name TEXT NOT NULL,
  source_version TEXT,
  license_url TEXT,
  terms_url TEXT,
  import_allowed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE foods ADD COLUMN IF NOT EXISTS normalized_name TEXT;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS name_en TEXT;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS food_kind TEXT;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS food_state TEXT;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS state_basis TEXT;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS edible_part TEXT;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS brand TEXT;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS barcode TEXT;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS crude_fiber_g_per_100g NUMERIC(10, 2) CHECK (crude_fiber_g_per_100g IS NULL OR crude_fiber_g_per_100g >= 0);
ALTER TABLE foods ADD COLUMN IF NOT EXISTS dietary_fiber_g_per_100g NUMERIC(10, 2) CHECK (dietary_fiber_g_per_100g IS NULL OR dietary_fiber_g_per_100g >= 0);
ALTER TABLE foods ADD COLUMN IF NOT EXISTS sodium_mg_per_100g NUMERIC(10, 2) CHECK (sodium_mg_per_100g IS NULL OR sodium_mg_per_100g >= 0);
ALTER TABLE foods ADD COLUMN IF NOT EXISTS record_use TEXT;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS requires_inventory_confirmation BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS validation_status TEXT NOT NULL DEFAULT 'validated';
ALTER TABLE foods ADD COLUMN IF NOT EXISTS nutrition_source_id TEXT REFERENCES nutrition_sources(id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'foods_food_kind_check' AND conrelid = 'foods'::regclass
  ) THEN
    ALTER TABLE foods ADD CONSTRAINT foods_food_kind_check
      CHECK (food_kind IS NULL OR food_kind IN ('ingredient', 'dish', 'processed_food', 'branded_product'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'foods_validation_status_check' AND conrelid = 'foods'::regclass
  ) THEN
    ALTER TABLE foods ADD CONSTRAINT foods_validation_status_check
      CHECK (validation_status IN ('reference_only', 'validated', 'external_pending', 'rejected'));
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS foods_barcode_unique_idx ON foods (barcode) WHERE barcode IS NOT NULL;
CREATE INDEX IF NOT EXISTS foods_normalized_name_idx ON foods (normalized_name);
CREATE INDEX IF NOT EXISTS foods_nutrition_source_id_idx ON foods (nutrition_source_id);

CREATE TABLE IF NOT EXISTS food_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  food_id UUID NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
  alias TEXT NOT NULL CHECK (length(trim(alias)) BETWEEN 1 AND 160),
  normalized_alias TEXT NOT NULL CHECK (length(trim(normalized_alias)) BETWEEN 1 AND 160),
  language_code TEXT,
  alias_kind TEXT NOT NULL DEFAULT 'source',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (food_id, normalized_alias),
  CHECK (alias_kind IN ('source', 'synonym', 'manual'))
);
CREATE INDEX IF NOT EXISTS food_aliases_normalized_alias_idx ON food_aliases (normalized_alias);

CREATE TABLE IF NOT EXISTS nutrition_lookup_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_key TEXT NOT NULL,
  lookup_key TEXT NOT NULL,
  request_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  response_payload JSONB,
  response_status TEXT NOT NULL CHECK (response_status IN ('success', 'not_found', 'error')),
  retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  UNIQUE (provider_key, lookup_key)
);

CREATE TABLE IF NOT EXISTS nutrition_match_outcomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  input_name TEXT NOT NULL,
  normalized_input_name TEXT NOT NULL,
  requested_state TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('auto_match', 'needs_confirmation', 'no_match')),
  candidate_food_id UUID REFERENCES foods(id) ON DELETE SET NULL,
  candidates JSONB NOT NULL DEFAULT '[]'::jsonb,
  rationale JSONB NOT NULL DEFAULT '{}'::jsonb,
  confirmed_food_id UUID REFERENCES foods(id) ON DELETE SET NULL,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS nutrition_match_outcomes_user_created_idx ON nutrition_match_outcomes (user_id, created_at DESC);

COMMIT;
