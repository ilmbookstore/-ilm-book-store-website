-- =============================================================================
-- Ilm Book Store: Non-Destructive Seed for 3 Best Seller Books
-- Run in Supabase Dashboard -> SQL Editor. Safe to re-run without duplicates.
--
-- Notes:
--   * Skips any book that already exists by slug or normalized title so existing
--     records are reused without duplication.
--   * Stores Original MRP in `price` and Selling Price in `sale_price` to match
--     storefront (supabaseCatalogService) and Admin Dashboard field mapping.
--   * Keeps `stock = 0` until actual warehouse stock is confirmed in Admin.
--   * Cover images are stored locally under public/images/books/.
-- =============================================================================

INSERT INTO public.books (
  title,
  slug,
  author,
  publisher,
  language,
  category_id,
  price,
  sale_price,
  stock,
  isbn,
  description,
  is_active,
  is_featured,
  is_new_arrival,
  new_arrival_order,
  image_url
)
SELECT
  v.title,
  v.slug,
  v.author,
  v.publisher,
  v.language,
  NULL AS category_id,
  v.original_mrp AS price,
  v.selling_price AS sale_price,
  0 AS stock,
  NULL AS isbn,
  v.description,
  true AS is_active,
  false AS is_featured,
  false AS is_new_arrival,
  0 AS new_arrival_order,
  v.image_url
FROM (
  VALUES
    (
      'Seerat-e-Umar Ibn Al-Khattab',
      'seerat-e-umar-ibn-al-khattab',
      'Dr. Ali Muhammad As-Sallabi',
      'S.M. Islamic Books',
      'Roman Urdu',
      1500.00::numeric,
      1100.00::numeric,
      'Blue-and-Gold Edition. Urdu translation in Roman script of Dr. Ali Muhammad As-Sallabi''s biography of Umar ibn al-Khattab (RA).',
      '/images/books/18-seerat-e-umar-ibn-al-khattab.webp'
    ),
    (
      'Ar Raheeq Al-Makhtum',
      'ar-raheeq-al-makhtum-urdu',
      'Safi-ur-Rahman Al-Mubarakpuri',
      'Farid Book Depot',
      'Urdu',
      1200.00::numeric,
      1100.00::numeric,
      'Urdu edition of the award-winning Seerah biography Ar-Raheeq Al-Makhtum by Safi-ur-Rahman Al-Mubarakpuri.',
      '/images/books/19-ar-raheeq-al-makhtum-urdu.jpg'
    ),
    (
      'Tareekh Se Sabak',
      'tareekh-se-sabak',
      'Dr. Israr Ahmed',
      'S.M. Islamic Books',
      'Roman Urdu',
      400.00::numeric,
      300.00::numeric,
      'Roman Urdu edition of Tareekh Se Sabak by Dr. Israr Ahmed.',
      '/images/books/20-tareekh-se-sabak.webp'
    )
) AS v(
  title,
  slug,
  author,
  publisher,
  language,
  original_mrp,
  selling_price,
  description,
  image_url
)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.books b
  WHERE lower(trim(COALESCE(b.slug, ''))) = v.slug
     OR lower(trim(b.title)) = lower(trim(v.title))
);
