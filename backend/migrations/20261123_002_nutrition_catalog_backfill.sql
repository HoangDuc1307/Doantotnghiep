BEGIN;

INSERT INTO nutrition_sources (id, provider_key, display_name, source_version, import_allowed)
VALUES
  ('smiling_vietnam_2013', 'smiling', 'SMILING Vietnam', '2013', FALSE),
  ('vn_food_composition_2007', 'vietnam_food_composition', 'Vietnamese Food Composition Table', '2007', FALSE),
  ('usda_sr_legacy_2018', 'usda_fdc', 'USDA FoodData Central SR Legacy', '2018', FALSE)
ON CONFLICT (id) DO UPDATE SET
  provider_key = EXCLUDED.provider_key,
  display_name = EXCLUDED.display_name,
  source_version = EXCLUDED.source_version,
  updated_at = NOW();

UPDATE foods
SET normalized_name = lower(regexp_replace(trim(description), '\s+', ' ', 'g'))
WHERE normalized_name IS NULL;

UPDATE foods
SET food_kind = 'ingredient'
WHERE food_kind IS NULL;

UPDATE foods
SET nutrition_source_id = CASE
  WHEN source_id LIKE 'SMILING2013:%' THEN 'smiling_vietnam_2013'
  WHEN source_id LIKE 'VN2007:%' THEN 'vn_food_composition_2007'
  WHEN source_id LIKE 'USDA_SR2018:%' THEN 'usda_sr_legacy_2018'
  ELSE nutrition_source_id
END
WHERE nutrition_source_id IS NULL;

UPDATE foods
SET validation_status = 'reference_only',
    requires_inventory_confirmation = TRUE,
    record_use = COALESCE(record_use, 'scope_v1_reference_only')
WHERE source_id ~ '^(SMILING2013|VN2007|USDA_SR2018):';

INSERT INTO food_aliases (food_id, alias, normalized_alias, language_code, alias_kind)
SELECT id, description, normalized_name, 'vi', 'source'
FROM foods
WHERE normalized_name IS NOT NULL
ON CONFLICT (food_id, normalized_alias) DO NOTHING;

COMMIT;
