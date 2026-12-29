import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  GripVertical,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { DEFAULT_HERO_TRENDING_BOOKS } from '../data/heroDefaults';
import type { Book, HeroTrendingSlot } from '../types';

interface HeroTrendingAdminSectionProps {
  books: Book[];
  slots: HeroTrendingSlot[];
  tableMissing: boolean;
  hasUnsavedChanges: boolean;
  saving: boolean;
  onChangeSlots: (nextSlots: HeroTrendingSlot[]) => void;
  onSave: () => Promise<void>;
  onDiscard: () => void;
}

function normalizeImageUrl(url?: string | null): string | null {
  const trimmed = (url || '').trim();
  if (!trimmed) return null;
  return trimmed;
}

export const HeroTrendingAdminSection: React.FC<HeroTrendingAdminSectionProps> = ({
  books,
  slots,
  tableMissing,
  hasUnsavedChanges,
  saving,
  onChangeSlots,
  onSave,
  onDiscard,
}) => {
  const [replacingPosition, setReplacingPosition] = useState<1 | 2 | 3 | 4 | null>(null);
  const [selectorSearch, setSelectorSearch] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [brokenCoverIds, setBrokenCoverIds] = useState<Record<string, boolean>>({});

  const assignedBookPositions = useMemo(() => {
    const map = new Map<string, number>();
    for (const slot of slots) {
      if (slot.bookId) map.set(slot.bookId, slot.position);
    }
    return map;
  }, [slots]);

  const filteredCatalogueBooks = useMemo(() => {
    const q = selectorSearch.trim().toLowerCase();
    return [...books]
      .filter((b) => {
        if (!q) return true;
        return (
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.publisher.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const activeDiff = Number(b.isActive !== false) - Number(a.isActive !== false);
        if (activeDiff !== 0) return activeDiff;
        return a.title.localeCompare(b.title);
      });
  }, [books, selectorSearch]);

  const reindexSlots = (ordered: HeroTrendingSlot[]): HeroTrendingSlot[] =>
    ordered.map((slot, idx) => ({
      ...slot,
      position: (idx + 1) as 1 | 2 | 3 | 4,
    }));

  const handleMoveSlot = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= slots.length) return;
    const next = [...slots];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeSlots(reindexSlots(next));
  };

  const handleDropSlot = (dropIndex: number) => {
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null);
      return;
    }
    const next = [...slots];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(dropIndex, 0, moved);
    onChangeSlots(reindexSlots(next));
    setDragIndex(null);
  };

  const handleSelectBookForPosition = (book: Book) => {
    if (!replacingPosition) return;
    const existingPos = assignedBookPositions.get(book.id);
    if (existingPos && existingPos !== replacingPosition) {
      return;
    }

    const next = slots.map((slot) =>
      slot.position === replacingPosition
        ? { ...slot, bookId: book.id, book }
        : slot,
    );
    onChangeSlots(next);
    setReplacingPosition(null);
    setSelectorSearch('');
  };

  const handleResetSlotToDefault = (position: 1 | 2 | 3 | 4) => {
    const next = slots.map((slot) =>
      slot.position === position ? { ...slot, bookId: null, book: null } : slot,
    );
    onChangeSlots(next);
  };

  const activeCoverWarnings = useMemo(() => {
    return slots.filter((slot) => {
      if (!slot.bookId || !slot.book) return false;
      const img = normalizeImageUrl(slot.book.imageUrl);
      return !img || brokenCoverIds[slot.book.id] || slot.book.isActive === false;
    });
  }, [brokenCoverIds, slots]);

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
              Hero Trending Books
            </h1>
            {hasUnsavedChanges && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                Unsaved Changes
              </span>
            )}
          </div>
          <p className="text-sm text-[#525E57] mt-1">
            Manage the four books displayed in the homepage hero banner.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={() => setConfirmDiscardOpen(true)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 h-10 bg-white border border-[#E4DFD5] hover:border-red-300 text-[#525E57] hover:text-red-700 text-sm font-semibold rounded-xl cursor-pointer"
            >
              <RotateCcw size={14} />
              Discard Changes
            </button>
          )}
          <button
            type="button"
            onClick={() => void onSave()}
            disabled={saving || !hasUnsavedChanges || tableMissing}
            className="inline-flex items-center gap-2 px-5 h-10 bg-[#144536] hover:bg-[#0E3328] disabled:opacity-50 text-white text-sm font-semibold rounded-xl cursor-pointer shadow-xs"
          >
            {saving ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Migration Needed Banner */}
      {tableMissing && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl flex items-start gap-3 text-sm text-amber-950">
          <AlertTriangle size={18} className="text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Supabase migration required before saving custom Hero Trending Books
            </p>
            <p className="text-xs text-amber-900 mt-1">
              Run <code className="px-1.5 py-0.5 bg-amber-100 rounded">supabase/migrations/007_hero_trending_books.sql</code> in Supabase Dashboard → SQL Editor to enable persistent storage and admin write policies. Until then, the homepage displays the four default books.
            </p>
          </div>
        </div>
      )}

      {/* Warnings if a selected catalogue book lacks a valid cover image or is inactive */}
      {activeCoverWarnings.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Cover or Visibility Attention Needed</p>
            {activeCoverWarnings.map((slot) => (
              <p key={slot.position} className="text-xs">
                Position {slot.position} ({slot.book?.title}):{' '}
                {slot.book?.isActive === false
                  ? 'This book is currently inactive and will fall back to the default hero cover on the public storefront.'
                  : 'This book does not have a valid cover image URL. The homepage will fall back to the default hero cover artwork unless you upload a cover in Manage Books.'}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Four Ordered Positions Table / Cards */}
      <div className="bg-white border border-[#E4DFD5] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#E4DFD5] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#525E57]">
            Hero Positions (1 to 4) · Drag rows or use arrows to reorder
          </span>
          <span className="text-xs text-[#525E57]">
            Empty positions keep their original default hero book
          </span>
        </div>

        <div className="divide-y divide-[#E4DFD5]">
          {slots.map((slot, index) => {
            const fallbackDefault = DEFAULT_HERO_TRENDING_BOOKS[slot.position - 1];
            const selectedBook = slot.book ?? null;
            const customImg = selectedBook ? normalizeImageUrl(selectedBook.imageUrl) : null;
            const hasBrokenCustomImg =
              selectedBook && customImg ? Boolean(brokenCoverIds[selectedBook.id]) : false;
            const displayCover =
              customImg && !hasBrokenCustomImg ? customImg : fallbackDefault.coverSrc;
            const displayTitle = selectedBook ? selectedBook.title : fallbackDefault.title;
            const displayAuthor = selectedBook ? selectedBook.author : fallbackDefault.author;
            const missingCoverWarning = Boolean(
              selectedBook && (!customImg || hasBrokenCustomImg),
            );

            return (
              <div
                key={`${slot.position}-${slot.bookId ?? 'default'}`}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropSlot(index)}
                onDragEnd={() => setDragIndex(null)}
                className={`p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 transition-colors ${
                  dragIndex === index ? 'bg-[#F2EFE9]/80' : 'hover:bg-[#FAF9F6]/60'
                }`}
              >
                {/* Position + Drag + Cover + Title/Author */}
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      title="Drag to reorder"
                      className="text-[#8E9690] hover:text-[#144536] cursor-grab active:cursor-grabbing"
                    >
                      <GripVertical size={16} />
                    </span>
                    <span className="inline-flex items-center justify-center px-2.5 h-7 rounded-full bg-[#144536] text-white text-xs font-bold whitespace-nowrap">
                      Position {slot.position}
                    </span>
                  </div>

                  <div className="w-12 h-16 rounded-lg overflow-hidden border border-[#E4DFD5] bg-[#F2EFE9] shrink-0">
                    <img
                      src={displayCover}
                      alt={displayTitle}
                      onError={() => {
                        if (selectedBook) {
                          setBrokenCoverIds((prev) => ({
                            ...prev,
                            [selectedBook.id]: true,
                          }));
                        }
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-sm sm:text-base text-[#1C2420] truncate">
                        {displayTitle}
                      </p>
                      {selectedBook ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-[#144536] border border-emerald-200">
                          <CheckCircle2 size={11} />
                          Catalogue Book
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F2EFE9] text-[#525E57] border border-[#E4DFD5]">
                          <Sparkles size={11} />
                          Default Hero Book
                        </span>
                      )}
                      {missingCoverWarning && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                          <AlertTriangle size={11} />
                          Missing Cover Image
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#525E57] mt-0.5 truncate">
                      {displayAuthor}
                      {selectedBook ? ` · ₹${selectedBook.price.toLocaleString('en-IN')}` : ''}
                    </p>
                  </div>
                </div>

                {/* Actions: Reorder + Replace + Reset */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMoveSlot(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move position ${slot.position} up`}
                    className="p-2 rounded-lg border border-[#E4DFD5] bg-white hover:border-[#144536] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveSlot(index, 1)}
                    disabled={index === slots.length - 1}
                    aria-label={`Move position ${slot.position} down`}
                    className="p-2 rounded-lg border border-[#E4DFD5] bg-white hover:border-[#144536] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReplacingPosition(slot.position);
                      setSelectorSearch('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#144536] hover:bg-[#0E3328] text-white text-xs font-semibold cursor-pointer"
                  >
                    <BookOpen size={13} />
                    Replace Book
                  </button>
                  {selectedBook && (
                    <button
                      type="button"
                      onClick={() => handleResetSlotToDefault(slot.position)}
                      title="Revert this position to its default hero book"
                      className="inline-flex items-center gap-1 px-3 h-9 rounded-xl border border-[#E4DFD5] hover:border-[#144536] text-[#525E57] hover:text-[#1C2420] text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      Reset
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Preview Panel Before Saving */}
      <div className="bg-[#072219] border border-[#1F4A39] rounded-2xl p-5 sm:p-6 text-white">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-[#E3C16E]" />
            <h2 className="font-serif text-base font-bold text-[#F1D58A]">
              Live Hero Shelf Preview
            </h2>
          </div>
          <span className="text-xs text-[#C7D6CE]">
            {hasUnsavedChanges
              ? 'Previewing unsaved draft — click Save Changes to publish'
              : 'Currently published order'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 items-end">
          {slots.map((slot) => {
            const fallbackDefault = DEFAULT_HERO_TRENDING_BOOKS[slot.position - 1];
            const selectedBook = slot.book ?? null;
            const customImg = selectedBook ? normalizeImageUrl(selectedBook.imageUrl) : null;
            const imgSrc =
              customImg && selectedBook && !brokenCoverIds[selectedBook.id]
                ? customImg
                : fallbackDefault.coverSrc;
            const title = selectedBook ? selectedBook.title : fallbackDefault.title;

            return (
              <div key={slot.position} className="flex flex-col items-center">
                <div className="relative w-full max-w-[130px] aspect-[2/3] rounded-[3px] overflow-hidden border border-[#C9A452]/50 shadow-lg bg-[#0C3628]">
                  <img
                    src={imgSrc}
                    alt={title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[#E3C16E] text-[10px] font-bold">
                    #{slot.position}
                  </span>
                </div>
                <p className="mt-2 text-xs font-medium text-[#F5EBD0] text-center line-clamp-2 min-h-[32px]">
                  {title}
                </p>
              </div>
            );
          })}
        </div>
        <div className="mt-2 h-2.5 w-full rounded bg-gradient-to-b from-[#7E4C27] to-[#3B1E0B] shadow-md" />
      </div>

      {/* Searchable Catalogue Book Selector Modal */}
      {replacingPosition !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Select book for Hero Position ${replacingPosition}`}
        >
          <div className="bg-white border border-[#E4DFD5] rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4DFD5] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#1C2420]">
                  Select Book for Position {replacingPosition}
                </h2>
                <p className="text-xs text-[#525E57]">
                  Choose an existing catalogue book from Supabase. Duplicate books across hero positions are disabled.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplacingPosition(null)}
                aria-label="Close book selector"
                className="p-2 rounded-lg text-[#525E57] hover:bg-[#F2EFE9] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 border-b border-[#E4DFD5] bg-[#FAF9F6]">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525E57]"
                />
                <input
                  type="text"
                  autoFocus
                  value={selectorSearch}
                  onChange={(e) => setSelectorSearch(e.target.value)}
                  placeholder="Search catalogue by book title, author, publisher, or category..."
                  className="w-full h-10 pl-10 pr-4 bg-white border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#E4DFD5]">
              {filteredCatalogueBooks.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#525E57]">
                  No catalogue books matched &ldquo;{selectorSearch}&rdquo;.
                </div>
              ) : (
                filteredCatalogueBooks.map((book) => {
                  const usedPos = assignedBookPositions.get(book.id);
                  const usedElsewhere = Boolean(usedPos && usedPos !== replacingPosition);
                  const isCurrentHere = usedPos === replacingPosition;
                  const img = normalizeImageUrl(book.imageUrl);

                  return (
                    <div
                      key={book.id}
                      className={`p-3.5 sm:px-5 flex items-center justify-between gap-3 ${
                        usedElsewhere ? 'bg-[#FAF9F6] opacity-65' : 'hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-14 rounded-lg border border-[#E4DFD5] bg-[#F2EFE9] overflow-hidden shrink-0 flex items-center justify-center">
                          {img ? (
                            <img
                              src={img}
                              alt={book.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <AlertTriangle size={16} className="text-amber-600" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-sm text-[#1C2420] truncate">
                              {book.title}
                            </p>
                            {!img && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                                No cover image
                              </span>
                            )}
                            {book.isActive === false && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-700">
                                Inactive
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#525E57] truncate">
                            {book.author} · ₹{book.price.toLocaleString('en-IN')} · Stock: {book.stock}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {usedElsewhere ? (
                          <span className="inline-block px-3 py-1.5 rounded-lg bg-[#F2EFE9] text-[#525E57] text-xs font-semibold">
                            In Position {usedPos}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSelectBookForPosition(book)}
                            className={`px-3.5 h-9 rounded-xl text-xs font-semibold cursor-pointer ${
                              isCurrentHere
                                ? 'bg-emerald-100 text-[#144536] border border-emerald-300'
                                : 'bg-[#144536] hover:bg-[#0E3328] text-white'
                            }`}
                          >
                            {isCurrentHere ? 'Selected' : 'Select Book'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Before Discarding Unsaved Changes */}
      {confirmDiscardOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Discard unsaved Hero Trending Books changes"
        >
          <div className="bg-white border border-[#E4DFD5] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="font-serif text-lg font-bold text-[#1C2420]">
              Discard unsaved changes?
            </h3>
            <p className="text-sm text-[#525E57]">
              You have unsaved changes to Hero Trending Books. Discarding will revert positions 1 to 4 to the last saved configuration.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDiscardOpen(false)}
                className="px-4 h-9 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#1C2420] cursor-pointer"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscardOpen(false);
                  onDiscard();
                }}
                className="px-4 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                Discard Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
