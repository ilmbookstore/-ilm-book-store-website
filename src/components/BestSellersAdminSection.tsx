import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { BestSellerRecord, Book } from '../types';

interface BestSellersAdminSectionProps {
  books: Book[];
  bestSellers: BestSellerRecord[];
  tableMissing: boolean;
  busyAction: string | null;
  onAddBestSeller: (input: {
    bookId: string;
    displayOrder: number;
    isActive: boolean;
  }) => Promise<void>;
  onUpdateBestSeller: (
    id: string,
    updates: Partial<{ is_active: boolean; display_order: number }>,
  ) => Promise<void>;
  onReorderBestSeller: (index: number, delta: -1 | 1) => Promise<void>;
  onRemoveBestSeller: (id: string) => Promise<void>;
  onEditUnderlyingBook: (book: Book) => void;
  onCreateNewBook: () => void;
}

export const BestSellersAdminSection: React.FC<BestSellersAdminSectionProps> = ({
  books,
  bestSellers,
  tableMissing,
  busyAction,
  onAddBestSeller,
  onUpdateBestSeller,
  onReorderBestSeller,
  onRemoveBestSeller,
  onEditUnderlyingBook,
  onCreateNewBook,
}) => {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [newOrderInput, setNewOrderInput] = useState('1');
  const [newActiveInput, setNewActiveInput] = useState(true);

  const [editingEntry, setEditingEntry] = useState<BestSellerRecord | null>(null);
  const [editOrderInput, setEditOrderInput] = useState('0');
  const [editActiveInput, setEditActiveInput] = useState(true);

  const existingBookIds = useMemo(
    () => new Set(bestSellers.map((item) => item.bookId)),
    [bestSellers],
  );

  const availableCatalogueBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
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
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [books, searchQuery]);

  const openAddModal = () => {
    const maxOrder = bestSellers.reduce(
      (max, item) => Math.max(max, item.displayOrder),
      0,
    );
    setSearchQuery('');
    setSelectedBookId('');
    setNewOrderInput(String(maxOrder + 1));
    setNewActiveInput(true);
    setAddModalOpen(true);
  };

  const handleConfirmAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookId) return;
    await onAddBestSeller({
      bookId: selectedBookId,
      displayOrder: Math.max(0, Number(newOrderInput) || 0),
      isActive: newActiveInput,
    });
    setAddModalOpen(false);
  };

  const openEditModal = (entry: BestSellerRecord) => {
    setEditingEntry(entry);
    setEditOrderInput(String(entry.displayOrder));
    setEditActiveInput(entry.isActive);
  };

  const handleConfirmEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    await onUpdateBestSeller(editingEntry.id, {
      display_order: Math.max(0, Number(editOrderInput) || 0),
      is_active: editActiveInput,
    });
    setEditingEntry(null);
  };

  return (
    <section className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
            Best Sellers
          </h1>
          <p className="text-sm text-[#525E57]">
            Curate books shown on the public Best Sellers page, control display order, and toggle visibility without deleting catalogue records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onCreateNewBook}
            className="inline-flex items-center gap-1.5 px-4 h-10 bg-white border border-[#E4DFD5] hover:border-[#144536] text-[#1C2420] text-sm font-semibold rounded-xl cursor-pointer"
          >
            <BookOpen size={15} />
            New Catalogue Book
          </button>
          <button
            type="button"
            onClick={openAddModal}
            disabled={tableMissing}
            className="inline-flex items-center gap-1.5 px-4 h-10 bg-[#144536] hover:bg-[#0E3328] disabled:opacity-50 text-white text-sm font-semibold rounded-xl cursor-pointer"
          >
            <Plus size={16} />
            Add Best Seller
          </button>
        </div>
      </div>

      {/* Migration Needed Banner */}
      {tableMissing && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl flex items-start gap-3 text-sm text-amber-950">
          <AlertTriangle size={18} className="text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Supabase migration required to manage Best Sellers
            </p>
            <p className="text-xs text-amber-900 mt-1">
              Run <code className="px-1.5 py-0.5 bg-amber-100 rounded">supabase/migrations/008_best_sellers_table.sql</code> in Supabase Dashboard → SQL Editor to enable Best Sellers persistence and admin RLS policies.
            </p>
          </div>
        </div>
      )}

      {/* Summary Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E4DFD5] rounded-2xl p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57]">
            Total Best Sellers
          </p>
          <p className="mt-1 text-2xl font-bold text-[#1C2420]">{bestSellers.length}</p>
        </div>
        <div className="bg-white border border-[#E4DFD5] rounded-2xl p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57]">
            Active on Storefront
          </p>
          <p className="mt-1 text-2xl font-bold text-[#144536]">
            {bestSellers.filter((b) => b.isActive && b.book.isActive !== false).length}
          </p>
        </div>
        <div className="bg-white border border-[#E4DFD5] rounded-2xl p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57]">
            Disabled / Hidden
          </p>
          <p className="mt-1 text-2xl font-bold text-[#525E57]">
            {bestSellers.filter((b) => !b.isActive || b.book.isActive === false).length}
          </p>
        </div>
      </div>

      {/* Best Sellers Table */}
      <div className="bg-white border border-[#E4DFD5] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF9F6] border-b border-[#E4DFD5] text-[11px] font-bold uppercase tracking-wider text-[#525E57]">
                <th className="py-3.5 px-4">Book</th>
                <th className="py-3.5 px-4">Author</th>
                <th className="py-3.5 px-4">Price</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Display Order</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DFD5] text-sm">
              {bestSellers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center text-[#525E57]">
                    <Award size={28} className="mx-auto mb-2 text-[#144536]/40" />
                    <p className="font-medium text-[#1C2420]">No Best Sellers added yet.</p>
                    <p className="text-xs mt-1">
                      Click &ldquo;+ Add Best Seller&rdquo; to select books from your catalogue.
                    </p>
                  </td>
                </tr>
              ) : (
                bestSellers.map((entry, idx) => {
                  const underlyingInactive = entry.book.isActive === false;
                  return (
                    <tr key={entry.id} className="hover:bg-[#FAF9F6]/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div className="w-10 h-14 rounded-lg border border-[#E4DFD5] bg-[#F2EFE9] overflow-hidden shrink-0 flex items-center justify-center">
                            {entry.book.imageUrl ? (
                              <img
                                src={entry.book.imageUrl}
                                alt={entry.book.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <BookOpen size={15} className="text-[#525E57]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1C2420] line-clamp-1">
                              {entry.book.title}
                            </p>
                            <p className="text-xs text-[#525E57] line-clamp-1">
                              {entry.book.category}
                              {underlyingInactive ? ' · Book Inactive in Catalog' : ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-[#525E57] whitespace-nowrap">
                        {entry.book.author}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-[#1C2420] tabular-nums">
                        ₹{entry.book.price.toLocaleString('en-IN')}
                        {entry.book.originalPrice > entry.book.price && (
                          <span className="ml-1.5 text-xs font-normal text-[#6E7872] line-through">
                            ₹{entry.book.originalPrice.toLocaleString('en-IN')}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                            entry.isActive && !underlyingInactive
                              ? 'bg-emerald-50 text-[#144536] border border-emerald-200'
                              : 'bg-gray-100 text-[#525E57] border border-gray-200'
                          }`}
                        >
                          {entry.isActive && !underlyingInactive
                            ? 'Active'
                            : underlyingInactive
                              ? 'Book Hidden'
                              : 'Disabled'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="w-7 h-7 rounded-lg bg-[#F2EFE9] text-[#144536] text-xs font-bold flex items-center justify-center tabular-nums">
                            {entry.displayOrder}
                          </span>
                          <button
                            type="button"
                            onClick={() => void onReorderBestSeller(idx, -1)}
                            disabled={idx === 0 || busyAction === `bs-reorder-${entry.id}`}
                            aria-label={`Move ${entry.book.title} up`}
                            className="p-1.5 rounded-lg border border-[#E4DFD5] bg-white hover:border-[#144536] disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onReorderBestSeller(idx, 1)}
                            disabled={
                              idx === bestSellers.length - 1 ||
                              busyAction === `bs-reorder-${entry.id}`
                            }
                            aria-label={`Move ${entry.book.title} down`}
                            className="p-1.5 rounded-lg border border-[#E4DFD5] bg-white hover:border-[#144536] disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown size={13} />
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(entry)}
                            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-[#E4DFD5] hover:border-[#144536] text-xs font-semibold text-[#1C2420] cursor-pointer"
                          >
                            <Edit3 size={12} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateBestSeller(entry.id, {
                                is_active: !entry.isActive,
                              })
                            }
                            disabled={busyAction === `bs-toggle-${entry.id}`}
                            className="px-2.5 h-8 rounded-lg border border-[#E4DFD5] hover:border-[#144536] text-xs font-semibold text-[#144536] disabled:opacity-50 cursor-pointer"
                          >
                            {entry.isActive ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onRemoveBestSeller(entry.id)}
                            disabled={busyAction === `bs-remove-${entry.id}`}
                            aria-label={`Remove ${entry.book.title} from Best Sellers`}
                            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 size={12} />
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Best Seller Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Best Seller"
        >
          <form
            onSubmit={handleConfirmAdd}
            className="bg-white border border-[#E4DFD5] rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#E4DFD5] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#1C2420]">
                  Add Best Seller
                </h2>
                <p className="text-xs text-[#525E57]">
                  Select a book from your existing Supabase catalogue or create a new book first.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-lg text-[#525E57] hover:bg-[#F2EFE9] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 border-b border-[#E4DFD5] bg-[#FAF9F6] space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[220px]">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525E57]"
                  />
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search existing books by title, author, category..."
                    className="w-full h-10 pl-10 pr-4 bg-white border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAddModalOpen(false);
                    onCreateNewBook();
                  }}
                  className="h-10 px-3.5 bg-white border border-[#E4DFD5] hover:border-[#144536] text-xs font-semibold text-[#144536] rounded-xl cursor-pointer whitespace-nowrap"
                >
                  + Create New Book Instead
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2 font-semibold text-[#1C2420]">
                  <span>Display Order:</span>
                  <input
                    type="number"
                    min={0}
                    value={newOrderInput}
                    onChange={(e) => setNewOrderInput(e.target.value)}
                    className="w-20 h-8 px-2.5 bg-white border border-[#E4DFD5] rounded-lg text-sm"
                  />
                </label>

                <label className="inline-flex items-center gap-2 font-semibold text-[#1C2420] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newActiveInput}
                    onChange={(e) => setNewActiveInput(e.target.checked)}
                    className="accent-[#144536] w-4 h-4"
                  />
                  <span>Active immediately on Best Sellers page</span>
                </label>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#E4DFD5]">
              {availableCatalogueBooks.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#525E57]">
                  No books matched your search.
                </div>
              ) : (
                availableCatalogueBooks.map((book) => {
                  const alreadyAdded = existingBookIds.has(book.id);
                  const isSelected = selectedBookId === book.id;
                  return (
                    <button
                      key={book.id}
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => setSelectedBookId(book.id)}
                      className={`w-full p-3.5 sm:px-5 flex items-center justify-between gap-3 text-left transition-colors ${
                        alreadyAdded
                          ? 'bg-[#FAF9F6] opacity-55 cursor-not-allowed'
                          : isSelected
                            ? 'bg-[#EAF2EE]'
                            : 'hover:bg-[#FAF9F6] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-14 rounded-lg border border-[#E4DFD5] bg-[#F2EFE9] overflow-hidden shrink-0 flex items-center justify-center">
                          {book.imageUrl ? (
                            <img
                              src={book.imageUrl}
                              alt={book.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <BookOpen size={14} className="text-[#525E57]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#1C2420] truncate">
                            {book.title}
                          </p>
                          <p className="text-xs text-[#525E57] truncate">
                            {book.author} · ₹{book.price.toLocaleString('en-IN')} · Stock: {book.stock}
                            {book.isActive === false ? ' · Inactive' : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold shrink-0 text-[#144536]">
                        {alreadyAdded
                          ? 'Already Added'
                          : isSelected
                            ? 'Selected'
                            : 'Choose'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-[#E4DFD5] bg-[#FAF9F6] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-4 h-9 rounded-xl border border-[#E4DFD5] bg-white text-sm font-semibold text-[#1C2420] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedBookId || busyAction === 'bs-add'}
                className="inline-flex items-center gap-1.5 px-5 h-9 rounded-xl bg-[#144536] hover:bg-[#0E3328] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {busyAction === 'bs-add' ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <Plus size={14} />
                )}
                Add to Best Sellers
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Best Seller Entry Modal */}
      {editingEntry && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Best Seller"
        >
          <form
            onSubmit={handleConfirmEdit}
            className="bg-white border border-[#E4DFD5] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#1C2420]">
                  Edit Best Seller
                </h3>
                <p className="text-xs text-[#525E57] mt-0.5">{editingEntry.book.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                aria-label="Close"
                className="p-1.5 text-[#525E57] hover:text-[#1C2420] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  min={0}
                  value={editOrderInput}
                  onChange={(e) => setEditOrderInput(e.target.value)}
                  className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#1C2420] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editActiveInput}
                  onChange={(e) => setEditActiveInput(e.target.checked)}
                  className="accent-[#144536] w-4 h-4"
                />
                <span>Active on Best Sellers page</span>
              </label>

              <div className="pt-2 border-t border-[#F0ECE3]">
                <button
                  type="button"
                  onClick={() => {
                    const targetBook = editingEntry.book;
                    setEditingEntry(null);
                    onEditUnderlyingBook(targetBook);
                  }}
                  className="text-xs font-semibold text-[#144536] hover:underline cursor-pointer"
                >
                  Edit Book Title, Cover, Price or Stock in Manage Books →
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="px-4 h-9 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#1C2420] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyAction === `bs-update-${editingEntry.id}`}
                className="px-5 h-9 rounded-xl bg-[#144536] hover:bg-[#0E3328] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
