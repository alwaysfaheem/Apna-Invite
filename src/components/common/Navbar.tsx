import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { useAmbient } from '../../context/AmbientContext';
import { WEDDING_TEMPLATES } from '../../data/templates';

export function Navbar() {
  const { user, openAuthModal } = useAuth();
  const { ambientEnabled, toggleAmbient } = useAmbient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const dashTab = searchParams.get('tab');

  const isTemplatesActive = location.pathname === '/templates';
  const isMyInvitationsActive =
    location.pathname === '/dashboard' && dashTab !== 'guests';
  const isGuestManagementActive =
    location.pathname === '/dashboard' && dashTab === 'guests';

  const userInitial = (
    user?.displayName?.trim()?.[0] ||
    user?.email?.trim()?.[0] ||
    'A'
  ).toUpperCase();

  const primaryTabs = [
    {
      label: 'Templates',
      to: '/templates',
      active: isTemplatesActive,
    },
    {
      label: 'My Invitations',
      to: '/dashboard?tab=invitations',
      active: isMyInvitationsActive,
    },
    {
      label: 'Guest Management',
      to: '/dashboard?tab=guests',
      active: isGuestManagementActive,
    },
  ];

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3 pb-1">
      <div className="max-w-[1320px] mx-auto liquid-glass-strong rounded-2xl px-4 sm:px-5 h-15 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Mark + Wordmark */}
        <Link
          to="/"
          className="font-editorial text-2xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 flex items-center gap-2.5 group"
        >
          <img
            src="/assets/aistudio/lolo_brand_cd63631e.png"
            alt="Apna Invite logo"
            className="w-9 h-9 rounded-xl object-cover shadow-xs ring-1 ring-[#8C3D4B]/15 group-hover:scale-105 transition-transform"
          />
          <span>Apna Invite</span>
        </Link>

        {/* Zone 2: Primary Tabs matching ChungDoi (Templates · My Invitations · Guest Management) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1.5 text-sm font-medium text-stone-600"
        >
          {primaryTabs.map((tab) => (
            <Link
              key={tab.label}
              to={tab.to}
              className={`relative px-4 py-1.5 rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                tab.active
                  ? 'text-[#D62865] font-semibold'
                  : 'text-stone-700 hover:text-stone-950 hover:bg-white/50'
              }`}
            >
              {tab.active && (
                <motion.span
                  layoutId="nav-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-white/88 shadow-xs border border-[#E13774]/40 -z-10"
                />
              )}
              {tab.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Ambient Sparkle Toggle + User Avatar / Free Account Button */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleAmbient}
            title={ambientEnabled ? 'Pause ambient petals & sparkles' : 'Enable ambient petals & sparkles'}
            aria-label={ambientEnabled ? 'Pause ambient petals and sparkles' : 'Enable ambient petals and sparkles'}
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              ambientEnabled
                ? 'liquid-glass-subtle text-[#8C3D4B]'
                : 'text-stone-400 hover:text-stone-700 hover:bg-white/45'
            }`}
          >
            <Sparkles className="w-4 h-4" />
          </button>

          {user ? (
            <Link
              to="/dashboard?tab=invitations"
              title={user.displayName || user.email || 'My Account'}
              aria-label="Open My Invitations Dashboard"
              className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F43F7E] to-[#B02655] text-white text-sm font-semibold flex items-center justify-center shadow-sm hover:scale-105 transition-transform ring-2 ring-white/80"
            >
              {userInitial}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('Sign in free to save, publish, and manage your wedding invitations.')}
              className="liquid-btn-primary liquid-sheen px-4 py-2 text-sm font-medium rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Free
            </button>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="md:hidden flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAmbient}
            aria-label={ambientEnabled ? 'Pause ambient effects' : 'Enable ambient effects'}
            className={`p-2 rounded-xl cursor-pointer ${
              ambientEnabled ? 'text-[#8C3D4B]' : 'text-stone-400'
            }`}
          >
            <Sparkles className="w-4 h-4" />
          </button>
          {user && (
            <Link
              to="/dashboard?tab=invitations"
              aria-label="Open Dashboard"
              className="w-8 h-8 rounded-full bg-gradient-to-br from-[#F43F7E] to-[#B02655] text-white text-xs font-semibold flex items-center justify-center shadow-xs ring-2 ring-white/80"
            >
              {userInitial}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="p-2 rounded-xl text-stone-700 hover:text-stone-900 hover:bg-white/50 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Animated Frosted Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="md:hidden max-w-[1320px] mx-auto mt-2 liquid-glass-strong rounded-2xl px-4 py-3.5 space-y-1"
          >
            <Link
              to="/templates"
              onClick={() => setMobileOpen(false)}
              className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                isTemplatesActive
                  ? 'bg-white/85 text-[#D62865] border border-[#E13774]/30'
                  : 'text-stone-800 hover:bg-white/60'
              }`}
            >
              Templates ({WEDDING_TEMPLATES.length} Free)
            </Link>
            <Link
              to="/dashboard?tab=invitations"
              onClick={() => setMobileOpen(false)}
              className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                isMyInvitationsActive
                  ? 'bg-white/85 text-[#D62865] border border-[#E13774]/30'
                  : 'text-stone-800 hover:bg-white/60'
              }`}
            >
              My Invitations
            </Link>
            <Link
              to="/dashboard?tab=guests"
              onClick={() => setMobileOpen(false)}
              className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                isGuestManagementActive
                  ? 'bg-white/85 text-[#D62865] border border-[#E13774]/30'
                  : 'text-stone-800 hover:bg-white/60'
              }`}
            >
              Guest Management
            </Link>
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-stone-600 hover:bg-white/60"
            >
              Home Overview
            </Link>

            {!user && (
              <div className="pt-2.5 mt-1 border-t border-white/70">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal('Sign in free to save, publish, and manage your wedding invitations.');
                  }}
                  className="liquid-btn-primary w-full px-4 py-2.5 text-sm font-medium rounded-xl cursor-pointer"
                >
                  Start Free
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
