import React from 'react';
import { Mail, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import type { AppPage, CatalogFilters, Category, StoreConfig } from '../types';

interface FooterProps {
  storeConfig: StoreConfig;
  categories?: Category[];
  onNavigate: (page: AppPage, opts?: { filters?: Partial<CatalogFilters> }) => void;
}

export const Footer: React.FC<FooterProps> = ({
  storeConfig,
  categories = [],
  onNavigate,
}) => {
  const kidsCategory = categories.find(
    (c) =>
      c.name.toLowerCase().includes('child') ||
      c.name.toLowerCase().includes('kid') ||
      c.slug.toLowerCase().includes('child') ||
      c.slug.toLowerCase().includes('kid'),
  );
  const quranCategory = categories.find(
    (c) => c.name.toLowerCase().includes('quran') || c.slug.toLowerCase().includes('quran'),
  );
  const dynamicCategories = categories.slice(0, 3);
  return (
    <footer className="bg-[#14251F] text-[#E6E2D8] border-t border-[#243B32]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div>
            <h2 className="font-heading text-2xl font-bold text-white">Ilm Book Store</h2>
            <p className="mt-1 text-sm font-medium text-[#D9BC7A]">
              Islamic Books for a Better Life
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#C4CCC7]">
              India’s dedicated online Islamic bookstore bringing authentic English, Urdu, Arabic,
              and children’s literature from respected publishers straight to your doorstep.
            </p>
            <div className="mt-5 space-y-2 text-xs text-[#C4CCC7]">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#D9BC7A] shrink-0" />
                <span>Delivering Across India</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#D9BC7A] shrink-0" />
                <span>{storeConfig.storeEmail}</span>
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-[#D9BC7A] shrink-0" />
                <a
                  href={`https://wa.me/${storeConfig.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white underline underline-offset-2"
                >
                  WhatsApp Support &amp; Sourcing
                </a>
              </div>
            </div>
          </div>

          {/* Shop Collections */}
          <div>
            <h3 className="font-heading text-base font-semibold text-white mb-4">
              Browse Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-[#C4CCC7]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', { filters: { language: 'All', category: 'All' } })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  All Islamic Books
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', { filters: { language: 'English' } })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  English Islamic Books
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', { filters: { language: 'Urdu' } })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Urdu Books (اردو کتب)
                </button>
              </li>
              {dynamicCategories.length > 0 ? (
                dynamicCategories.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate('catalog', {
                          filters: { language: 'All', category: cat.name, categoryId: cat.id },
                        })
                      }
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))
              ) : (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate('catalog', {
                          filters: {
                            category: kidsCategory?.name || "Children's Books",
                            categoryId: kidsCategory?.id || 'All',
                          },
                        })
                      }
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      Children’s Books &amp; Activities
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate('catalog', {
                          filters: {
                            category: quranCategory?.name || 'Quran & Tafsir',
                            categoryId: quranCategory?.id || 'All',
                          },
                        })
                      }
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      Quran &amp; Tafsir Editions
                    </button>
                  </li>
                </>
              )}
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', { filters: { newArrivalsOnly: true } })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  New Arrivals
                </button>
              </li>
            </ul>
          </div>

          {/* Publishers & Scholars */}
          <div>
            <h3 className="font-heading text-base font-semibold text-white mb-4">
              Publishers &amp; Authors
            </h3>
            <ul className="space-y-2.5 text-sm text-[#C4CCC7]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('publishers')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Publishers Directory
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('authors')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Authors &amp; Scholars
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('catalog', { filters: { publisher: 'Kube Publishing' } })
                  }
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Kube Publishing
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('catalog', { filters: { publisher: 'Turath Publishing' } })
                  }
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Turath Publishing
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('catalog', { filters: { publisher: 'Manshurat Publishers' } })
                  }
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Manshurat Publishers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('journal')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Reading Guides &amp; Blog
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Care & Demo Admin */}
          <div>
            <h3 className="font-heading text-base font-semibold text-white mb-4">
              Customer Care &amp; Store
            </h3>
            <ul className="space-y-2.5 text-sm text-[#C4CCC7]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('account')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  My Account &amp; Orders
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('wishlist')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('checkout')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Checkout &amp; India Shipping
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="inline-flex items-center gap-1.5 text-[#D9BC7A] hover:text-white transition-colors cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Demo Admin Dashboard</span>
                </button>
              </li>
            </ul>
            <div className="mt-6 pt-4 border-t border-[#243B32] text-xs text-[#A3B0A9] leading-relaxed">
              Free shipping across India on orders ₹{storeConfig.freeShippingThreshold.toLocaleString('en-IN')}+.
              {storeConfig.codEnabled
                ? ' Cash on Delivery enabled.'
                : ' Prepaid UPI & Card checkout active.'}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#243B32] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A3B0A9]">
          <p>© {new Date().getFullYear()} Ilm Book Store. All rights reserved.</p>
          <p>Authentic Islamic Books · English, Urdu &amp; Arabic · Pan-India Delivery</p>
        </div>
      </div>
    </footer>
  );
};
