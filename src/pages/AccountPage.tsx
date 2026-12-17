import React, { useState } from 'react';
import { LogOut, Package, ShieldCheck, User as UserIcon } from 'lucide-react';
import type {
  AppPage,
  Order,
  SourcingRequest,
  UserProfile,
} from '../types';

interface AccountPageProps {
  isSignedIn: boolean;
  isAdmin: boolean;
  userProfile: UserProfile | null;
  orders: Order[];
  sourcingRequests: SourcingRequest[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (updates: {
    displayName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
  }) => Promise<void>;
  onNavigate: (page: AppPage) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  isSignedIn,
  isAdmin,
  userProfile,
  orders,
  sourcingRequests,
  onSignIn,
  onSignOut,
  onSaveProfile,
  onNavigate,
}) => {
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [address, setAddress] = useState(userProfile?.address || '');
  const [city, setCity] = useState(userProfile?.city || '');
  const [stateName, setStateName] = useState(userProfile?.state || '');
  const [pincode, setPincode] = useState(userProfile?.pincode || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim() || userProfile?.displayName || 'Reader',
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
      });
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  if (!isSignedIn) {
    return (
      <main className="mx-auto max-w-[720px] px-4 py-14">
        <div className="bg-white border border-[#E4DFD5] rounded-md p-8 text-center space-y-4">
          <UserIcon className="h-10 w-10 text-[#144536] mx-auto" />
          <h1 className="font-heading text-3xl font-bold text-[#1C2420]">
            Your Ilm Book Store Account
          </h1>
          <p className="text-sm text-[#525E57] max-w-md mx-auto">
            Sign in with Google to sync your saved wishlist across devices, manage Indian delivery
            addresses, and track your book orders.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="h-11 px-6 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
            >
              Sign In with Google
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="h-11 px-5 bg-white border border-[#CFC8BA] text-sm font-semibold text-[#1C2420] rounded-sm hover:border-[#144536] cursor-pointer"
            >
              Preview Demo Admin Dashboard
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="pb-6 border-b border-[#E4DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
            Reader Account
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-[#1C2420]">
            Assalamu Alaikum, {userProfile?.displayName || 'Reader'}
          </h1>
          <p className="text-sm text-[#525E57] mt-0.5">{userProfile?.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="h-10 px-4 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Open Admin Dashboard</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="h-10 px-4 bg-white border border-[#CFC8BA] text-xs font-semibold text-[#1C2420] rounded-sm hover:border-[#8C2D2D] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Saved Profile & Address */}
        <section className="lg:col-span-5 bg-white border border-[#E4DFD5] rounded-md p-6">
          <h2 className="font-heading text-xl font-bold text-[#1C2420] mb-4">
            Saved Delivery Details
          </h2>
          {savedMsg && (
            <p className="mb-3 p-2.5 bg-[#EDF5F1] text-xs font-medium text-[#144536] rounded-sm">
              Delivery profile saved to your account.
            </p>
          )}
          <form onSubmit={handleSave} className="space-y-3">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Full Name"
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (+91...)"
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
            />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street Address"
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              />
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="State"
                className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              />
            </div>
            <input
              type="text"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="PIN Code"
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm tabular-nums"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Delivery Details'}
            </button>
          </form>
        </section>

        {/* Order History & Sourcing Requests */}
        <section className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E4DFD5] rounded-md p-6">
            <div className="flex items-center gap-2 mb-4">
              <Package className="h-5 w-5 text-[#144536]" />
              <h2 className="font-heading text-xl font-bold text-[#1C2420]">
                Order History ({orders.length})
              </h2>
            </div>

            {orders.length === 0 ? (
              <p className="text-sm text-[#525E57]">
                You haven&apos;t placed any orders yet. Explore our books to begin your library.
              </p>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 bg-[#FAF9F6] border border-[#E4DFD5] rounded-sm space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#1C2420] tabular-nums">
                          Order #{order.orderNumber}
                        </p>
                        <p className="text-xs text-[#525E57]">
                          {new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}{' '}
                          · {order.paymentMethod}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-[#144536]">
                          Status: {order.status}
                        </span>
                        <p className="text-sm font-bold text-[#1C2420] tabular-nums">
                          ₹{order.total.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-[#45504A]">
                      {order.items.map((i) => `${i.title} (×${i.quantity})`).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E4DFD5] rounded-md p-6">
            <h2 className="font-heading text-xl font-bold text-[#1C2420] mb-3">
              Book Sourcing Requests ({sourcingRequests.length})
            </h2>
            {sourcingRequests.length === 0 ? (
              <p className="text-sm text-[#525E57]">
                No custom book sourcing requests yet.
              </p>
            ) : (
              <div className="space-y-3">
                {sourcingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 bg-[#FAF9F6] border border-[#E4DFD5] rounded-sm flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#1C2420]">{req.bookTitle}</p>
                      <p className="text-xs text-[#525E57]">
                        {req.language || 'English'}
                        {req.authorOrPublisher ? ` · ${req.authorOrPublisher}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#144536]">{req.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};
