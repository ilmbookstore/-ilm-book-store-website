import React, { useState } from 'react';
import { ArrowRight, Heart, Mail, MapPin, MessageCircle } from 'lucide-react';
import {
  AUTHORS_DIRECTORY,
  PUBLISHERS_DIRECTORY,
  READING_GUIDES,
  STORE_IMAGES,
} from '../data/catalog';
import type { AppPage, Book, CatalogFilters, StoreConfig } from '../types';
import { BookCard } from '../components/BookCard';

interface NavigationProps {
  books: Book[];
  onNavigate: (
    page: AppPage,
    opts?: { bookId?: string; filters?: Partial<CatalogFilters> },
  ) => void;
}

export const PublishersPage: React.FC<NavigationProps> = ({ books, onNavigate }) => {
  const [originFilter, setOriginFilter] = useState<'All' | 'International' | 'Indian'>('All');

  const filtered = PUBLISHERS_DIRECTORY.filter((p) =>
    originFilter === 'All' ? true : p.origin === originFilter,
  );

  return (
    <main className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#E4DFD5] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
            Trusted Publishing Houses
          </p>
          <h1 className="mt-1 font-heading text-3xl sm:text-4xl font-bold text-[#1C2420]">
            Publisher Collections
          </h1>
          <p className="mt-1.5 text-sm text-[#525E57]">
            Original international and Indian Islamic publishing houses stocked by Ilm Book Store.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-sm w-fit">
          {(['All', 'International', 'Indian'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setOriginFilter(tab)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                originFilter === tab
                  ? 'bg-[#144536] text-white'
                  : 'text-[#37413C] hover:text-[#144536]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((pub) => {
          const count = books.filter((b) => b.publisher === pub.name).length;
          return (
            <div
              key={pub.name}
              className="flex flex-col justify-between p-6 bg-white border border-[#E4DFD5] rounded-md"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#525E57]">
                  <span>{pub.origin} Publisher</span>
                  <span className="tabular-nums">{count} titles</span>
                </div>
                <h2 className="mt-2 font-heading text-xl font-bold text-[#1C2420]">
                  {pub.name}
                </h2>
                <p className="mt-1 text-xs font-semibold text-[#144536]">{pub.specialty}</p>
                <p className="mt-3 text-sm text-[#45504A] leading-relaxed">{pub.description}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', { filters: { publisher: pub.name } })
                }
                className="mt-6 h-10 px-4 bg-[#FAF9F6] border border-[#D8D1C4] text-xs font-semibold text-[#144536] rounded-sm hover:bg-[#144536] hover:text-white hover:border-[#144536] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Browse {pub.name}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </main>
  );
};

export const AuthorsPage: React.FC<NavigationProps> = ({ books, onNavigate }) => {
  return (
    <main className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#E4DFD5]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
          Scholars, Translators &amp; Writers
        </p>
        <h1 className="mt-1 font-heading text-3xl sm:text-4xl font-bold text-[#1C2420]">
          Author Directory
        </h1>
        <p className="mt-1.5 text-sm text-[#525E57]">
          Explore classical imams, South Asian scholars, and contemporary authors across our catalog.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {AUTHORS_DIRECTORY.map((author) => {
          const matchingCount = books.filter((b) => b.author.includes(author.name)).length;
          return (
            <div
              key={author.name}
              className="flex flex-col justify-between p-6 bg-white border border-[#E4DFD5] rounded-md"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#144536]">{author.era}</p>
                    <h2 className="mt-1 font-heading text-2xl font-bold text-[#1C2420]">
                      {author.name}
                    </h2>
                  </div>
                  {author.arabicOrUrduName && (
                    <span
                      className="font-arabic text-lg text-[#144536] shrink-0"
                      dir="rtl"
                    >
                      {author.arabicOrUrduName}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm text-[#45504A] leading-relaxed">{author.bio}</p>
                <p className="mt-3 text-xs text-[#525E57]">
                  Topics: {author.featuredTopics.join(' · ')}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-[#F0ECE3] flex items-center justify-between">
                <span className="text-xs text-[#525E57] tabular-nums">
                  {matchingCount} {matchingCount === 1 ? 'edition' : 'editions'} in store
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', { filters: { author: author.name } })}
                  className="text-xs font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>View Books</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
};

export const PublishersAndAuthorsPage: React.FC<NavigationProps> = ({
  books,
  onNavigate,
}) => {
  const [sectionView, setSectionView] = useState<'all' | 'publishers' | 'authors'>('all');
  const [originFilter, setOriginFilter] = useState<'All' | 'International' | 'Indian'>('All');

  const filteredPublishers = PUBLISHERS_DIRECTORY.filter((p) =>
    originFilter === 'All' ? true : p.origin === originFilter,
  );

  return (
    <main className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="pb-6 border-b border-[#E4DFD5] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
            Ilm Book Store Directory
          </p>
          <h1 className="mt-1 font-heading text-3xl sm:text-4xl font-bold text-[#1C2420]">
            Publishers &amp; Authors
          </h1>
          <p className="mt-1.5 text-sm text-[#525E57]">
            Explore trusted Islamic publishing houses alongside classical and contemporary scholars.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-sm w-fit">
          {[
            { id: 'all', label: 'All' },
            { id: 'publishers', label: 'Publishers' },
            { id: 'authors', label: 'Authors' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionView(tab.id as typeof sectionView)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                sectionView === tab.id
                  ? 'bg-[#144536] text-white'
                  : 'text-[#37413C] hover:text-[#144536]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {(sectionView === 'all' || sectionView === 'publishers') && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1C2420]">
                Publisher Collections
              </h2>
              <p className="mt-1 text-sm text-[#525E57]">
                Authentic international and Indian Islamic publishing houses.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-sm w-fit">
              {(['All', 'International', 'Indian'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setOriginFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                    originFilter === tab
                      ? 'bg-[#144536] text-white'
                      : 'text-[#37413C] hover:text-[#144536]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPublishers.map((pub) => {
              const count = books.filter((b) => b.publisher === pub.name).length;
              return (
                <div
                  key={pub.name}
                  className="flex flex-col justify-between p-6 bg-white border border-[#E4DFD5] rounded-md"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#525E57]">
                      <span>{pub.origin} Publisher</span>
                      <span className="tabular-nums">{count} titles</span>
                    </div>
                    <h3 className="mt-2 font-heading text-xl font-bold text-[#1C2420]">
                      {pub.name}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#144536]">{pub.specialty}</p>
                    <p className="mt-3 text-sm text-[#45504A] leading-relaxed">{pub.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('catalog', { filters: { publisher: pub.name } })}
                    className="mt-6 h-10 px-4 bg-[#FAF9F6] border border-[#D8D1C4] text-xs font-semibold text-[#144536] rounded-sm hover:bg-[#144536] hover:text-white hover:border-[#144536] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Browse {pub.name}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {(sectionView === 'all' || sectionView === 'authors') && (
        <section className="space-y-6">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[#1C2420]">
              Scholars &amp; Authors
            </h2>
            <p className="mt-1 text-sm text-[#525E57]">
              Classical imams, South Asian scholars, and contemporary authors.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {AUTHORS_DIRECTORY.map((author) => {
              const matchingCount = books.filter((b) => b.author.includes(author.name)).length;
              return (
                <div
                  key={author.name}
                  className="flex flex-col justify-between p-6 bg-white border border-[#E4DFD5] rounded-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[#144536]">{author.era}</p>
                        <h3 className="mt-1 font-heading text-2xl font-bold text-[#1C2420]">
                          {author.name}
                        </h3>
                      </div>
                      {author.arabicOrUrduName && (
                        <span
                          className="font-arabic text-lg text-[#144536] shrink-0"
                          dir="rtl"
                        >
                          {author.arabicOrUrduName}
                        </span>
                      )}
                    </div>
                    <p className="mt-3 text-sm text-[#45504A] leading-relaxed">{author.bio}</p>
                    <p className="mt-3 text-xs text-[#525E57]">
                      Topics: {author.featuredTopics.join(' · ')}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#F0ECE3] flex items-center justify-between">
                    <span className="text-xs text-[#525E57] tabular-nums">
                      {matchingCount} {matchingCount === 1 ? 'edition' : 'editions'} in store
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('catalog', { filters: { author: author.name } })}
                      className="text-xs font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>View Books</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
};

interface ContactPageProps {
  storeConfig: StoreConfig;
  onSubmitSourcing: (payload: {
    requesterName: string;
    phone: string;
    bookTitle: string;
    authorOrPublisher: string;
    language: string;
    notes: string;
  }) => Promise<void>;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  storeConfig,
  onSubmitSourcing,
}) => {
  const [sourcingName, setSourcingName] = useState('');
  const [sourcingPhone, setSourcingPhone] = useState('');
  const [sourcingTitle, setSourcingTitle] = useState('');
  const [sourcingAuthor, setSourcingAuthor] = useState('');
  const [sourcingLang, setSourcingLang] = useState('English');
  const [sourcingNotes, setSourcingNotes] = useState('');
  const [sourcingBusy, setSourcingBusy] = useState(false);
  const [sourcingDone, setSourcingDone] = useState(false);

  const handleSourcingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourcingName.trim() || !sourcingPhone.trim() || !sourcingTitle.trim()) return;
    setSourcingBusy(true);
    try {
      await onSubmitSourcing({
        requesterName: sourcingName.trim(),
        phone: sourcingPhone.trim(),
        bookTitle: sourcingTitle.trim(),
        authorOrPublisher: sourcingAuthor.trim(),
        language: sourcingLang,
        notes: sourcingNotes.trim(),
      });
      setSourcingDone(true);
      setSourcingTitle('');
      setSourcingAuthor('');
      setSourcingNotes('');
    } finally {
      setSourcingBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="pb-6 border-b border-[#E4DFD5]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
          Reader Support &amp; Book Sourcing
        </p>
        <h1 className="mt-1 font-heading text-3xl sm:text-4xl font-bold text-[#1C2420]">
          Contact Ilm Book Store
        </h1>
        <p className="mt-1.5 text-sm text-[#525E57]">
          Reach out for order support, bulk institutional enquiries, or custom Islamic book sourcing across India.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#E4DFD5] rounded-md p-6 space-y-5">
            <h2 className="font-heading text-xl font-bold text-[#1C2420]">Store Contact</h2>
            <div className="space-y-4 text-sm text-[#45504A]">
              <div className="flex items-start gap-3">
                <MessageCircle className="h-5 w-5 text-[#144536] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1C2420]">WhatsApp Support</p>
                  <p className="text-xs text-[#525E57] mt-0.5">
                    Quick assistance on orders and book availability.
                  </p>
                  <a
                    href={`https://wa.me/${storeConfig.whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-block text-xs font-semibold text-[#144536] hover:underline"
                  >
                    Chat on WhatsApp
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4 border-t border-[#F0ECE3]">
                <Mail className="h-5 w-5 text-[#144536] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1C2420]">Email</p>
                  <a
                    href={`mailto:${storeConfig.storeEmail}`}
                    className="text-xs text-[#144536] hover:underline mt-0.5 inline-block"
                  >
                    {storeConfig.storeEmail}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4 border-t border-[#F0ECE3]">
                <MapPin className="h-5 w-5 text-[#144536] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1C2420]">Delivery Coverage</p>
                  <p className="text-xs text-[#525E57] mt-0.5">
                    Delivering across all serviceable Indian PIN codes. Free shipping above ₹
                    {storeConfig.freeShippingThreshold.toLocaleString('en-IN')}.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E4DFD5] rounded-md p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1C2420]">
                Looking for a Specific Islamic Book?
              </h2>
              <p className="mt-1.5 text-sm text-[#525E57]">
                Share the title or author and our sourcing desk will check availability on WhatsApp.
              </p>
            </div>
            <MessageCircle className="h-6 w-6 text-[#144536] shrink-0 hidden sm:block" />
          </div>

          {sourcingDone && (
            <div className="mb-4 p-3.5 bg-[#EDF5F1] border border-[#C3DDD0] rounded-sm text-xs text-[#144536] font-medium">
              Your sourcing request has been saved. You can also send it on WhatsApp below.
            </div>
          )}

          <form onSubmit={handleSourcingSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <input
              type="text"
              required
              value={sourcingName}
              onChange={(e) => setSourcingName(e.target.value)}
              placeholder="Your Full Name"
              className="h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
            />
            <input
              type="tel"
              required
              value={sourcingPhone}
              onChange={(e) => setSourcingPhone(e.target.value)}
              placeholder="WhatsApp Mobile Number (+91...)"
              className="h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
            />
            <input
              type="text"
              required
              value={sourcingTitle}
              onChange={(e) => setSourcingTitle(e.target.value)}
              placeholder="Book Title (English, Urdu, or Arabic)"
              className="h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm sm:col-span-2 focus:outline-none focus:border-[#144536]"
            />
            <input
              type="text"
              value={sourcingAuthor}
              onChange={(e) => setSourcingAuthor(e.target.value)}
              placeholder="Author or Publisher (Optional)"
              className="h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
            />
            <select
              value={sourcingLang}
              onChange={(e) => setSourcingLang(e.target.value)}
              aria-label="Preferred language"
              className="h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
            >
              <option value="English">English Edition</option>
              <option value="Urdu">Urdu Edition</option>
              <option value="Arabic">Arabic Edition</option>
              <option value="Bilingual">Bilingual Edition</option>
            </select>
            <textarea
              rows={2}
              value={sourcingNotes}
              onChange={(e) => setSourcingNotes(e.target.value)}
              placeholder="Binding preference, edition notes, or delivery city..."
              className="p-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm sm:col-span-2 focus:outline-none focus:border-[#144536]"
            />
            <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={sourcingBusy}
                className="h-11 px-5 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] disabled:opacity-60 cursor-pointer"
              >
                {sourcingBusy ? 'Submitting...' : 'Submit Sourcing Request'}
              </button>
              <a
                href={`https://wa.me/${storeConfig.whatsappNumber}?text=${encodeURIComponent(
                  `Assalamu Alaikum Ilm Book Store, I am looking to source: ${sourcingTitle || 'an Islamic book'} (${sourcingLang}).`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 px-5 bg-white border border-[#144536] text-[#144536] text-sm font-semibold rounded-sm hover:bg-[#EDF5F1] inline-flex items-center gap-2"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Message on WhatsApp</span>
              </a>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
};

interface JournalPageProps extends NavigationProps {
  selectedArticleId?: string | null;
}

export const JournalPage: React.FC<JournalPageProps> = ({
  books,
  selectedArticleId,
  onNavigate,
}) => {
  const [activeId, setActiveId] = useState(selectedArticleId || READING_GUIDES[0].id);
  const article =
    READING_GUIDES.find((g) => g.id === activeId) || READING_GUIDES[0];

  const recommended = books.filter((b) =>
    article.recommendedBookIds.includes(b.id),
  );

  return (
    <main className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#E4DFD5]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
          Ilm Book Store Journal
        </p>
        <h1 className="mt-1 font-heading text-3xl sm:text-4xl font-bold text-[#1C2420]">
          Reading Guides &amp; Book Essays
        </h1>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-4 space-y-3">
          {READING_GUIDES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveId(g.id)}
              className={`w-full text-left p-4 rounded-md border transition-colors cursor-pointer ${
                g.id === article.id
                  ? 'bg-[#144536] text-white border-[#144536]'
                  : 'bg-white text-[#1C2420] border-[#E4DFD5] hover:border-[#144536]'
              }`}
            >
              <p
                className={`text-xs ${
                  g.id === article.id ? 'text-[#D9BC7A]' : 'text-[#525E57]'
                }`}
              >
                {g.category} · {g.readTime}
              </p>
              <h2 className="mt-1 font-heading text-base font-bold">{g.title}</h2>
            </button>
          ))}
        </aside>

        <article className="lg:col-span-8 bg-white border border-[#E4DFD5] rounded-md overflow-hidden">
          <div className="aspect-[16/7] bg-[#EAE5DA]">
            <img
              src={STORE_IMAGES.readingGuide}
              alt={article.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8 space-y-5">
            <div className="text-xs text-[#525E57]">
              <span>{article.category}</span>
              <span aria-hidden="true"> · </span>
              <span>{article.publishedDate}</span>
              <span aria-hidden="true"> · </span>
              <span>{article.readTime}</span>
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
              {article.title}
            </h2>
            <div className="space-y-4 text-base text-[#37413C] leading-relaxed">
              {article.content.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {recommended.length > 0 && (
              <div className="pt-6 border-t border-[#E4DFD5]">
                <h3 className="font-heading text-lg font-bold text-[#1C2420] mb-4">
                  Recommended Editions Mentioned
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {recommended.map((book) => (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => onNavigate('book', { bookId: book.id })}
                      className="text-left p-3.5 bg-[#FAF9F6] border border-[#E4DFD5] rounded-sm hover:border-[#144536] cursor-pointer"
                    >
                      <p className="font-semibold text-sm text-[#1C2420]">{book.title}</p>
                      <p className="text-xs text-[#525E57] mt-0.5">
                        {book.author} · ₹{book.price.toLocaleString('en-IN')}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>
      </div>
    </main>
  );
};

interface WishlistPageProps {
  books: Book[];
  wishlistIds: string[];
  loading?: boolean;
  isSignedIn?: boolean;
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: Book, quantity: number) => void;
  onNavigate: (page: AppPage, opts?: { bookId?: string }) => void;
}

export const WishlistPage: React.FC<WishlistPageProps> = ({
  books,
  wishlistIds,
  loading = false,
  isSignedIn = false,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}) => {
  const savedBooks = books.filter((b) => wishlistIds.includes(b.id));

  if (!loading && !isSignedIn) {
    return (
      <main className="mx-auto max-w-[760px] px-4 sm:px-6 py-14">
        <div className="bg-white border border-[#E4DFD5] rounded-md p-10 text-center space-y-4">
          <Heart className="h-9 w-9 text-[#144536] mx-auto" />
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
            Sign In to View Your Wishlist
          </h1>
          <p className="text-sm text-[#525E57] max-w-md mx-auto">
            Create or sign in to your Ilm Book Store customer account to save books privately and access your reading list every time you return.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="h-10 px-6 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
            >
              Customer Sign In / Register
            </button>
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="h-10 px-5 bg-white border border-[#CFC8BA] text-xs font-semibold text-[#1C2420] rounded-sm hover:border-[#144536] cursor-pointer"
            >
              Browse Books
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-[#E4DFD5]">
        <h1 className="font-heading text-3xl font-bold text-[#1C2420]">
          Saved Reading Wishlist
        </h1>
        <p className="mt-1 text-sm text-[#525E57] tabular-nums">
          {loading && savedBooks.length === 0
            ? 'Loading saved books...'
            : `${savedBooks.length} ${savedBooks.length === 1 ? 'book' : 'books'} saved for later`}
        </p>
      </div>

      {loading && savedBooks.length === 0 ? (
        <div
          className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          aria-busy="true"
        >
          {Array.from({ length: Math.min(4, Math.max(1, wishlistIds.length)) }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white border border-[#E4DFD5] rounded-md overflow-hidden animate-pulse"
            >
              <div className="bg-[#F2EFE9] h-64" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-24 bg-[#EAE5DA] rounded-sm" />
                <div className="h-4 w-full bg-[#EAE5DA] rounded-sm" />
                <div className="h-10 w-full bg-[#EAE5DA] rounded-sm" />
              </div>
            </div>
          ))}
        </div>
      ) : savedBooks.length === 0 ? (
        <div className="mt-10 bg-white border border-[#E4DFD5] rounded-md p-12 text-center">
          <Heart className="h-8 w-8 text-[#6E7872] mx-auto mb-3" />
          <h2 className="font-heading text-xl font-bold text-[#1C2420]">
            Your wishlist is empty
          </h2>
          <p className="mt-1.5 text-sm text-[#525E57]">
            Tap the heart icon on any book to keep your personal reading list here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="mt-5 h-10 px-5 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
          >
            Explore All Books
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              isWishlisted={true}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onSelectBook={(id) => onNavigate('book', { bookId: id })}
            />
          ))}
        </div>
      )}
    </main>
  );
};
