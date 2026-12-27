import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { BrandLogoMark, ShieldIcon, UserIcon, AlertTriangleIcon } from '../common/Icons.jsx';

export default function AuthCard({ onSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const { login, register, authError, setAuthError } = useAuth();

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const res =
      mode === 'login'
        ? await login(email, password)
        : await register(name, email, password, confirmPassword);

    setSubmitting(false);
    if (res?.success && onSuccess) {
      onSuccess();
    }
  };

  const handleQuickFill = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password123!');
    setMode('login');
    setAuthError(null);
  };

  return (
    <div className="max-w-md w-full mx-auto bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
      {/* Brand Header */}
      <div className="flex flex-col items-center text-center space-y-2.5">
        <BrandLogoMark className="w-11 h-11" />
        <div>
          <h2 className="font-display text-2xl font-bold text-[#172033]">
            {mode === 'login' ? 'Welcome back' : 'Create seller account'}
          </h2>
          <p className="text-sm text-[#64748B] mt-1">
            {mode === 'login'
              ? 'Sign in to access your product research and profit estimates.'
              : 'Get started with isolated product discovery and margin analytics.'}
          </p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => { setMode('login'); setAuthError(null); }}
          className={`py-2 text-sm font-semibold rounded-lg transition ${
            mode === 'login'
              ? 'bg-white text-[#172033] shadow-sm'
              : 'text-[#64748B] hover:text-[#172033]'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => { setMode('register'); setAuthError(null); }}
          className={`py-2 text-sm font-semibold rounded-lg transition ${
            mode === 'register'
              ? 'bg-white text-[#172033] shadow-sm'
              : 'text-[#64748B] hover:text-[#172033]'
          }`}
        >
          Register
        </button>
      </div>

      {authError && (
        <div
          role="alert"
          className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs font-medium text-[#DC2626] flex items-start gap-2"
        >
          <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'register' && (
          <div>
            <label htmlFor="auth-name" className="block text-xs font-semibold text-[#172033] mb-1.5">
              Full Name
            </label>
            <input
              id="auth-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ahmad Khan"
              className="w-full bg-white border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm text-[#172033] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-xs font-semibold text-[#172033] mb-1.5">
            Email Address
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seller@droptrend.ai"
            className="w-full bg-white border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm text-[#172033] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="block text-xs font-semibold text-[#172033] mb-1.5">
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full bg-white border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm text-[#172033] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
          />
          {mode === 'register' && (
            <p className="text-[11px] text-[#64748B] mt-1.5">
              Minimum 8 characters containing both letters and numbers.
            </p>
          )}
        </div>

        {mode === 'register' && (
          <div>
            <label htmlFor="auth-confirm-password" className="block text-xs font-semibold text-[#172033] mb-1.5">
              Confirm Password
            </label>
            <input
              id="auth-confirm-password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-white border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm text-[#172033] placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl font-semibold text-sm transition shadow-sm disabled:opacity-50"
        >
          {submitting
            ? 'Processing...'
            : mode === 'login'
            ? 'Sign In to Dashboard'
            : 'Create Seller Account'}
        </button>
      </form>

      {/* Demo Credentials Helper */}
      <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
        <span className="text-[11px] text-[#64748B] font-semibold uppercase tracking-wider block">
          Quick Demo Fill
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleQuickFill('seller@droptrend.ai')}
            className="flex items-center gap-2.5 p-2.5 bg-[#F8FAFC] hover:bg-[#EAF2FF] border border-[#E2E8F0] hover:border-[#BFDBFE] rounded-xl text-left transition"
          >
            <div className="w-8 h-8 rounded-lg bg-[#EAF2FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <UserIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-[#172033]">Seller Demo</span>
              <span className="block text-[11px] text-[#64748B] truncate">seller@droptrend.ai</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleQuickFill('admin@droptrend.ai')}
            className="flex items-center gap-2.5 p-2.5 bg-[#F8FAFC] hover:bg-[#ECFDF5] border border-[#E2E8F0] hover:border-[#A7F3D0] rounded-xl text-left transition"
          >
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#0F9F79] flex items-center justify-center shrink-0">
              <ShieldIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-[#172033]">Admin Demo</span>
              <span className="block text-[11px] text-[#64748B] truncate">admin@droptrend.ai</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
