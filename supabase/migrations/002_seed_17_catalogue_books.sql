-- =============================================================================
-- Ilm Book Store: Non-Destructive Catalogue Seed for 17 Books
-- Run in Supabase Dashboard -> SQL Editor. Safe to re-run without duplicates.
--
-- Notes:
--   * Links each book to the existing category by slug without recreating categories.
--   * Skips existing titles/slugs to preserve existing prices, stock, and records.
--   * Leaves price = 0, sale_price = NULL, stock = 0, isbn = NULL, description = NULL
--     so no pricing, stock, ISBN, or description data is invented; complete those
--     fields directly in Admin Dashboard -> Manage Books.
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
  c.id AS category_id,
  0 AS price,
  NULL AS sale_price,
  0 AS stock,
  NULL AS isbn,
  NULL AS description,
  true AS is_active,
  false AS is_featured,
  false AS is_new_arrival,
  0 AS new_arrival_order,
  v.image_url
FROM (
  VALUES
    -- Children Islamic Books
    ('Basic Duas for Children', 'basic-duas-for-children', 'Sr. Nafees Khan', 'Goodword Books', 'English', 'children-islamic-books', '/images/books/01-basic-duas-for-children.jpg'),
    ('Islamic Values for Children', 'islamic-values-for-children', 'Saniyasnain Khan', 'Goodword Books', 'English', 'children-islamic-books', '/images/books/02-islamic-values-for-children.jpg'),
    ('A to Z of Akhlaaq – Moral Values for Children', 'a-to-z-of-akhlaaq-moral-values-for-children', 'Sr. Nafees Khan', 'Goodword Books', 'English', 'children-islamic-books', '/images/books/03-a-to-z-of-akhlaaq.jpg'),
    ('What Do We Say? – A Guide to Islamic Manners', 'what-do-we-say-a-guide-to-islamic-manners', 'Noorah Kathryn Abdullah', 'Kube Publishing Ltd', 'English', 'children-islamic-books', '/images/books/04-what-do-we-say.jpg'),

    -- Prophets Stories
    ('Quran Stories for Little Hearts: Prophet Ibrahim', 'quran-stories-for-little-hearts-prophet-ibrahim', 'Saniyasnain Khan', 'Goodword Books', 'English', 'prophets-stories', '/images/books/05-quran-stories-prophet-ibrahim.jpg'),
    ('Quran Stories for Little Hearts: Prophet Musa', 'quran-stories-for-little-hearts-prophet-musa', 'Saniyasnain Khan', 'Goodword Books', 'English', 'prophets-stories', '/images/books/06-quran-stories-prophet-musa.jpg'),
    ('Quran Stories for Little Hearts: Prophet Yusuf', 'quran-stories-for-little-hearts-prophet-yusuf', 'Saniyasnain Khan', 'Goodword Books', 'English', 'prophets-stories', '/images/books/07-quran-stories-prophet-yusuf.jpg'),
    ('Quran Stories for Little Hearts: Prophet Nuh', 'quran-stories-for-little-hearts-prophet-nuh', 'Saniyasnain Khan', 'Goodword Books', 'English', 'prophets-stories', '/images/books/08-quran-stories-prophet-nuh.jpg'),
    ('Quran Stories for Little Hearts: Prophet Muhammad', 'quran-stories-for-little-hearts-prophet-muhammad', 'Saniyasnain Khan', 'Goodword Books', 'English', 'prophets-stories', '/images/books/09-quran-stories-prophet-muhammad.jpg'),

    -- Quran Tafseer
    ('Tafsir Ibn Kathir', 'tafsir-ibn-kathir', 'Imam Ibn Kathir', 'Darussalam', 'English', 'quran-tafseer', '/images/books/10-tafsir-ibn-kathir.jpg'),
    ('Tafsir As-Sa''di', 'tafsir-as-sadi', 'Shaykh Abdur-Rahman ibn Nasir As-Sa''di', 'Darussalam', 'English', 'quran-tafseer', '/images/books/11-tafsir-as-sadi.png'),
    ('Maariful Quran', 'maariful-quran', 'Mufti Muhammad Shafi', 'Farid Book Depot', 'English', 'quran-tafseer', '/images/books/12-maariful-quran.jpg'),
    ('Tafheem-ul-Qur''an', 'tafheem-ul-quran', 'Syed Abul A''la Maududi', 'Islamic Publications', 'English', 'quran-tafseer', '/images/books/13-tafheem-ul-quran.jpg'),

    -- Urdu Novels
    ('Jannat Kay Pattay (جنت کے پتے)', 'jannat-kay-pattay', 'Nimra Ahmed', 'Ilm-o-Irfan Publishers', 'Urdu', 'urdu-novels', '/images/books/14-jannat-kay-pattay.jpg'),
    ('Mushaf (مصحف)', 'mushaf', 'Nimra Ahmed', 'Zanjabeel', 'Urdu', 'urdu-novels', '/images/books/15-mushaf.jpg'),
    ('Namal (نمل)', 'namal', 'Nimra Ahmed', 'Zanjabeel', 'Urdu', 'urdu-novels', '/images/books/16-namal.jpg'),
    ('Haalim (حالم)', 'haalim', 'Nimra Ahmed', 'Zanjabeel', 'Urdu', 'urdu-novels', '/images/books/17-haalim.jpg')
) AS v(title, slug, author, publisher, language, category_slug, image_url)
JOIN public.categories c ON lower(c.slug) = v.category_slug
WHERE NOT EXISTS (
  SELECT 1
  FROM public.books b
  WHERE lower(trim(b.slug)) = v.slug
     OR lower(trim(b.title)) = lower(trim(v.title))
);
