import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { signInAdminWithPassword } from '../services/supabaseAuthAndCustomerService';
import type { AdminUser } from '../types';

interface AdminLoginPageProps {
  onLoginSuccess: (admin: AdminUser) => void;
  onNavigateHome: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onLoginSuccess,
  onNavigateHome,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter your administrator email and password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const adminUser = await signInAdminWithPassword(email, password);
      onLoginSuccess(adminUser);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Please verify your administrator credentials.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-[#FAF9F6] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md bg-white border border-[#E4DFD5] rounded-2xl shadow-sm overflow-hidden">
        <div className="bg-[#144536] px-7 py-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
              <ShieldCheck size={20} className="text-[#D9BC7A]" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#D9BC7A] font-semibold">
                Ilm Book Store
              </p>
              <h1 className="font-serif text-xl font-bold text-white">
                Administrator Sign In
              </h1>
            </div>
          </div>
          <p className="text-xs text-[#E4EFEA] leading-relaxed">
            Authorised store staff only. Customer accounts cannot access the official admin dashboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-5">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-[#1C2420] mb-1.5"
            >
              Admin Email
            </label>
            <div className="relative">
              <Mail
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525E57]"
              />
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@ilmbookstore.in"
                className="w-full h-11 pl-10 pr-4 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm text-[#1C2420] focus:outline-none focus:border-[#144536] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-[#1C2420] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525E57]"
              />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 pl-10 pr-11 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm text-[#1C2420] focus:outline-none focus:border-[#144536] focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#525E57] hover:text-[#144536]"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#144536] hover:bg-[#0E3328] disabled:opacity-60 text-white font-semibold rounded-xl text-sm transition-colors cursor-pointer"
          >
            {loading ? 'Verifying Access...' : 'Sign In to Admin Dashboard'}
          </button>

          <div className="pt-2 border-t border-[#E4DFD5] flex items-center justify-between text-xs text-[#525E57]">
            <span>Protected by role-based access control</span>
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 font-semibold text-[#144536] hover:underline cursor-pointer"
            >
              <ArrowLeft size={13} />
              Back to Store
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
