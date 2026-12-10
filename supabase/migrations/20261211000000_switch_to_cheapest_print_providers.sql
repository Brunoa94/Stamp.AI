-- Switch catalog products to the cheapest print provider (cost + NL shipping)
-- =====================================================================
-- Audit of 2026-12-09. For every variant we sell (Black/White for apparel,
-- all available variants otherwise) the production cost was read from
-- Printify shop products, or from temporary draft products created and deleted
-- for the audit, and the standard shipping cost to NL was taken from each
-- provider's shipping profile for that variant. Every candidate provider
-- offers all the variants we sell.
--
--   145  Softstyle Tee   72 Print Clever -> 30 OPT OnDemand    22.41 -> 13.59
--   157  Kids Tee        72 Print Clever -> 30 OPT OnDemand    21.52 -> 14.07
--   1525 Fleece Hoodie   72 Print Clever -> 30 OPT OnDemand    43.34 -> 30.89
--   441, 475, 496, 1389  unchanged (single provider, or already cheapest)
--
-- min_price_cents and shipping_cents were stale (shipping 0 for the three
-- Print Clever products, cost 0 for journal and socks). They now hold the
-- lowest variant cost and the first-item NL shipping of the selected
-- provider, in Printify's billing currency (USD cents).
--
-- Checkout charges one selling price per product for every size, so each
-- price must cover the most expensive size on sale after 21% VAT and ~3%
-- payment fees: price >= (cost + shipping) / (1/1.21 - 0.03).
-- =====================================================================

UPDATE catalog_products AS cp
SET
  print_provider_id = v.print_provider_id,
  min_price_cents = v.min_price_cents,
  shipping_cents = v.shipping_cents,
  updated_at = NOW()
FROM (VALUES
  (145,  30,  890, 469),
  (157,  30,  938, 469),
  (1525, 30, 2310, 779),
  (441,  30,  588, 689),
  (475,  30,  731, 579),
  (496,  26, 1220, 569),
  (1389, 10, 1263, 589)
) AS v(blueprint_id, print_provider_id, min_price_cents, shipping_cents)
WHERE cp.blueprint_id = v.blueprint_id;

-- Selling prices (EUR cents, VAT included). Break-even price in brackets.
UPDATE catalog_products AS cp
SET selling_price_cents = v.selling_price_cents, updated_at = NOW()
FROM (VALUES
  (145,  2499),  -- Softstyle Tee         (18.36)
  (157,  2199),  -- Kids Tee, front print (17.68)
  (1525, 4499),  -- Fleece Hoodie         (38.79)
  (441,  1999),  -- Mug, 11oz only        (16.03)
  (475,  2199),  -- Journal               (18.34)
  (496,  2499),  -- Socks                 (22.46)
  (1389, 2999)   -- Tote AOP              (29.02)
) AS v(blueprint_id, selling_price_cents)
WHERE cp.blueprint_id = v.blueprint_id;

-- Canvas (1159) and pillowcase (229) leave the catalog: at a single price per
-- product their larger sizes cost more to make and ship than they sell for.
UPDATE catalog_products
SET is_active = false, updated_at = NOW()
WHERE blueprint_id IN (1159, 229);

-- Sizes taken off sale:
--   496  socks M: Textildruck Europa (26) no longer offers it
--   441  mug 15oz: costs more than the 11oz price covers
UPDATE product_variants
SET is_available = false, updated_at = NOW()
WHERE (blueprint_id = 496 AND printify_variant_id = 66448)
   OR (blueprint_id = 441 AND printify_variant_id = 62328);

-- sync-cheapest-providers ranks providers by shipping only (the Printify
-- catalog API exposes no production cost), so it would overwrite the choices
-- and costs above. Stop it until it compares cost too.
SELECT cron.unschedule('sync-cheapest-providers') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'sync-cheapest-providers'
);
