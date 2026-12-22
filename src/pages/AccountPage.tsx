import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, LogOut, Mail, Package, ShieldCheck, User as UserIcon } from 'lucide-react';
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
  onSignInCustomer: (email: string, password: string) => Promise<void>;
  onSignUpCustomer: (params: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
  }) => Promise<{ needsEmailConfirmation: boolean }>;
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
  onSignInCustomer,
  onSignUpCustomer,
  onSignOut,
  onSaveProfile,
  onNavigate,
}) => {
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [address, setAddress] = useState(userProfile?.address || '');
  const [city, setCity] = useState(userProfile?.city || '');
  const [stateName, setStateName] = useState(userProfile?.state || '');
  const [pincode, setPincode] = useState(userProfile?.pincode || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    setDisplayName(userProfile?.displayName || '');
    setPhone(userProfile?.phone || '');
    setAddress(userProfile?.address || '');
    setCity(userProfile?.city || '');
    setStateName(userProfile?.state || '');
    setPincode(userProfile?.pincode || '');
  }, [userProfile]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);

    try {
      if (authTab === 'signin') {
        await onSignInCustomer(email.trim(), password);
      } else {
        if (!regName.trim()) {
          setAuthError('Please enter your full name.');
          setAuthBusy(false);
          return;
        }
        const res = await onSignUpCustomer({
          email: email.trim(),
          password,
          fullName: regName.trim(),
          phone: regPhone.trim(),
        });
        if (res.needsEmailConfirmation) {
          setAuthNotice(
            'Account created! Please check your email inbox to confirm your address before signing in.',
          );
          setAuthTab('signin');
          setPassword('');
        }
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to complete authentication.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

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
      <main className="mx-auto max-w-[540px] px-4 py-14">
        <div className="bg-white border border-[#E4DFD5] rounded-2xl overflow-hidden shadow-xs">
          <div className="bg-[#FAF9F6] border-b border-[#E4DFD5] px-7 py-6 text-center">
            <UserIcon className="h-9 w-9 text-[#144536] mx-auto mb-2" />
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
              Ilm Book Store Reader Account
            </h1>
            <p className="text-xs sm:text-sm text-[#525E57] mt-1">
              Sign in or create a customer account to save books to your wishlist, sync your cart, and track orders.
            </p>
          </div>

          <div className="flex border-b border-[#E4DFD5]">
            <button
              type="button"
              onClick={() => {
                setAuthTab('signin');
                setAuthError(null);
              }}
              className={`flex-1 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                authTab === 'signin'
                  ? 'bg-white text-[#144536] border-b-2 border-[#144536]'
                  : 'bg-[#FAF9F6] text-[#525E57]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setAuthError(null);
              }}
              className={`flex-1 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                authTab === 'signup'
                  ? 'bg-white text-[#144536] border-b-2 border-[#144536]'
                  : 'bg-[#FAF9F6] text-[#525E57]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="p-7 space-y-4">
            {authError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800"
              >
                {authError}
              </div>
            )}
            {authNotice && (
              <div className="p-3 rounded-xl bg-[#EEF5F1] border border-[#144536]/25 text-xs text-[#144536]">
                {authNotice}
              </div>
            )}

            {authTab === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+91..."
                    className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                Email Address *
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525E57]"
                />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="reader@example.com"
                  className="w-full h-11 pl-10 pr-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                Password *
              </label>
              <div className="relative">
                <Lock
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525E57]"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={
                    authTab === 'signin' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    authTab === 'signin'
                      ? 'Enter your password'
                      : 'Minimum 6 characters'
                  }
                  className="w-full h-11 pl-10 pr-10 bg-[#FAF9F6] border border-[#D8D1C4] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#525E57]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-11 bg-[#144536] hover:bg-[#0E3328] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              {authBusy
                ? 'Please wait...'
                : authTab === 'signin'
                ? 'Sign In'
                : 'Create Customer Account'}
            </button>
          </form>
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
              Delivery details saved to your account.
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
              <div className="py-8 text-center text-sm text-[#525E57]">
                No orders yet. Explore our catalogue to place your first order.
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 border border-[#E4DFD5] rounded-sm bg-[#FAF9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#144536] tabular-nums">
                        {order.orderNumber}
                      </p>
                      <p className="text-sm font-semibold text-[#1C2420]">
                        {order.items.map((i) => `${i.title} ×${i.quantity}`).join(', ')}
                      </p>
                      <p className="text-xs text-[#525E57] mt-0.5">
                        {order.paymentMethod} ·{' '}
                        {new Date(order.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="inline-block px-2.5 py-0.5 text-[11px] font-bold bg-[#EDF5F1] text-[#144536] rounded-sm">
                        {order.status}
                      </span>
                      <p className="mt-1 font-bold text-sm text-[#1C2420] tabular-nums">
                        ₹{order.total.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {sourcingRequests.length > 0 && (
            <div className="bg-white border border-[#E4DFD5] rounded-md p-6">
              <h2 className="font-heading text-xl font-bold text-[#1C2420] mb-4">
                Your Book Sourcing Inquiries
              </h2>
              <div className="space-y-3">
                {sourcingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 border border-[#E4DFD5] rounded-sm flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1C2420]">
                        {req.bookTitle}
                      </p>
                      <p className="text-xs text-[#525E57]">
                        {req.authorOrPublisher || 'General inquiry'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 text-[11px] font-bold bg-[#F2EFE9] text-[#144536] rounded-sm">
                      {req.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
