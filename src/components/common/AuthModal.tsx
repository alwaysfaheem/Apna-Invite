import React, { useState } from 'react';
import { X, Mail, Lock, User as UserIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';

export function AuthModal() {
  const { authModalOpen, authModalReason, closeAuthModal, loginWithGoogle, loginWithEmail, registerWithEmail } =
    useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || password.length < 6) {
      setError('Please enter a valid email address and a password of at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signin') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(name, email, password);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Please use Continue with Google below for instant access.'
        );
      } else if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
        setError('Invalid email or password. Please check your credentials or create an account.');
      } else if (msg.includes('email-already-in-use')) {
        setError('An account with this email already exists. Try signing in instead.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          onClick={closeAuthModal}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-strong rounded-3xl max-w-md w-full p-8 relative"
          >
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close sign in modal"
              className="absolute top-4 right-4 p-2 rounded-full text-stone-500 hover:text-stone-900 hover:bg-white/60 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <div className="flex items-center gap-2.5 mb-3">
                <img
                  src="/assets/aistudio/lolo_brand_cd63631e.png"
                  alt="Apna Invite logo"
                  className="w-9 h-9 rounded-xl object-cover shadow-xs ring-1 ring-[#8C3D4B]/15"
                />
                <div>
                  <p className="font-editorial text-lg font-semibold leading-none text-stone-900">Apna Invite</p>
                  <p className="text-[11px] font-medium tracking-wide text-[#8C3D4B] mt-0.5">Har Khushi Ka Apna Invite.</p>
                </div>
              </div>
              <h2 id="auth-modal-title" className="font-editorial text-3xl text-stone-900">
                {mode === 'signin' ? 'Welcome back' : 'Create your free account'}
              </h2>
              {authModalReason && (
                <p className="text-sm text-stone-600 mt-2 leading-relaxed">{authModalReason}</p>
              )}
            </div>

            {/* Google One-Click Auth */}
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="liquid-btn-secondary w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-medium rounded-xl cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-stone-400">
              <div className="h-px flex-1 bg-stone-300/60" />
              <span>or with email</span>
              <div className="h-px flex-1 bg-stone-300/60" />
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Your name</label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Priya & Rahul"
                      className="liquid-input w-full pl-9 pr-3 py-2.5 text-sm rounded-xl"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Email address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="liquid-input w-full pl-9 pr-3 py-2.5 text-sm rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="liquid-input w-full pl-9 pr-3 py-2.5 text-sm rounded-xl"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-rose-50/85 border border-rose-200/80 text-xs text-rose-800 leading-relaxed rounded-xl backdrop-blur-xs">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="liquid-btn-primary liquid-sheen w-full py-2.5 px-4 text-sm font-medium rounded-xl cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Free Account'}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-white/70 text-center text-xs text-stone-600">
              {mode === 'signin' ? (
                <>
                  New to Apna Invite?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError('');
                    }}
                    className="text-[#8C3D4B] font-medium hover:underline cursor-pointer"
                  >
                    Create a free account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError('');
                    }}
                    className="text-[#8C3D4B] font-medium hover:underline cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
