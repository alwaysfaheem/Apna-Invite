import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  Copy,
  CopyPlus,
  Edit3,
  ExternalLink,
  Globe,
  Heart,
  Layers,
  LayoutGrid,
  LogOut,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import {
  deleteInvitation,
  duplicateInvitation,
  saveInvitation,
  subscribeInvitationGuests,
  subscribeInvitationRsvps,
  subscribeInvitationViews,
  subscribePublicWishes,
  subscribeUserInvitations,
  togglePublishInvitation,
} from '../services/firestoreService';
import { Guest, GuestWish, Invitation, InvitationViewEvent, RsvpResponse } from '../types/wedding';
import { WEDDING_TEMPLATES, getTemplateById } from '../data/templates';
import { TemplateCardPreview } from '../components/invitation/TemplateCardPreview';
import { LiquidAmbientBackdrop } from '../components/common/LiquidAmbientBackdrop';
import { Navbar } from '../components/common/Navbar';
import { GuestManagementPanel } from '../components/dashboard/GuestManagementPanel';

type DashSection = 'invitations' | 'guests' | 'wishes';

function parseTabParam(raw: string | null): DashSection {
  if (raw === 'guests') return 'guests';
  if (raw === 'wishes') return 'wishes';
  return 'invitations';
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loading, openAuthModal, logout, resendVerificationEmail, refreshUser } = useAuth();

  const [section, setSectionState] = useState<DashSection>(() =>
    parseTabParam(searchParams.get('tab'))
  );

  useEffect(() => {
    const paramSection = parseTabParam(searchParams.get('tab'));
    setSectionState(paramSection);
  }, [searchParams]);

  const setSection = (next: DashSection) => {
    setSectionState(next);
    setSearchParams({ tab: next }, { replace: true });
  };
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loadingInvites, setLoadingInvites] = useState(true);
  const [selectedInviteId, setSelectedInviteId] = useState<string>('');

  // Guest / RSVP / Wishes / Views state for selected invitation
  const [guests, setGuests] = useState<Guest[]>([]);
  const [rsvps, setRsvps] = useState<RsvpResponse[]>([]);
  const [wishes, setWishes] = useState<GuestWish[]>([]);
  const [views, setViews] = useState<InvitationViewEvent[]>([]);

  // Modals & UI feedback
  const [switchTplInvite, setSwitchTplInvite] = useState<Invitation | null>(null);
  const [busyAction, setBusyAction] = useState('');
  const [toast, setToast] = useState('');
  const [verifyNotice, setVerifyNotice] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  // Subscribe to user's invitations
  useEffect(() => {
    if (!user) {
      setInvitations([]);
      setLoadingInvites(false);
      return;
    }
    setLoadingInvites(true);
    const unsub = subscribeUserInvitations(
      user.uid,
      (list) => {
        setInvitations(list);
        setLoadingInvites(false);
        setSelectedInviteId((prev) => {
          if (prev && list.some((i) => i.id === prev)) return prev;
          return list[0]?.id || '';
        });
      },
      () => setLoadingInvites(false)
    );
    return () => unsub();
  }, [user]);

  const activeInvite = useMemo(
    () => invitations.find((i) => i.id === selectedInviteId) || invitations[0] || null,
    [invitations, selectedInviteId]
  );

  // Subscribe to guests, rsvps, wishes, and views of active invitation
  useEffect(() => {
    if (!user || !activeInvite) {
      setGuests([]);
      setRsvps([]);
      setWishes([]);
      setViews([]);
      return;
    }
    const unsubG = subscribeInvitationGuests(activeInvite.id, user.uid, setGuests);
    const unsubR = subscribeInvitationRsvps(activeInvite.id, user.uid, setRsvps);
    const unsubW = subscribePublicWishes(activeInvite.id, setWishes);
    const unsubV = subscribeInvitationViews(activeInvite.id, user.uid, setViews);
    return () => {
      unsubG();
      unsubR();
      unsubW();
      unsubV();
    };
  }, [user, activeInvite]);

  const getPublicUrl = (slug: string, guestToken?: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return guestToken ? `${origin}/invite/${slug}?guest=${guestToken}` : `${origin}/invite/${slug}`;
  };

  const handleCopy = (id: string, text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    showToast(label);
    setTimeout(() => setCopiedId(''), 2000);
  };

  const handleTogglePublish = async (inv: Invitation) => {
    if (!user) return;
    setBusyAction(inv.id);
    try {
      const next = await togglePublishInvitation(inv, user.uid);
      showToast(
        next === 'published'
          ? `Published live at /invite/${inv.slug}`
          : 'Invitation moved back to draft.'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update publishing status.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDuplicate = async (inv: Invitation) => {
    if (!user) return;
    setBusyAction(inv.id);
    try {
      await duplicateInvitation(inv, user.uid);
      showToast('Invitation duplicated as a new draft.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not duplicate invitation.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDeleteInvite = async (inv: Invitation) => {
    if (!user) return;
    setBusyAction(inv.id);
    try {
      await deleteInvitation(inv, user.uid);
      showToast('Invitation deleted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete invitation.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSwitchTemplateForInvite = async (inv: Invitation, templateId: string) => {
    if (!user) return;
    const tpl = getTemplateById(templateId);
    setBusyAction(inv.id);
    try {
      await saveInvitation(
        {
          ...inv,
          templateId: tpl.id,
          design: { ...tpl.design },
        },
        user.uid,
        inv.slug
      );
      setSwitchTplInvite(null);
      showToast(`Changed template to "${tpl.name}" while keeping all wedding details.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not change template.');
    } finally {
      setBusyAction('');
    }
  };



  if (loading) {
    return (
      <div className="min-h-screen liquid-canvas flex items-center justify-center p-6">
        <LiquidAmbientBackdrop subtle />
        <div className="relative z-10 liquid-glass-strong rounded-3xl px-8 py-6">
          <p className="text-sm text-stone-600">Loading your wedding workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen liquid-canvas flex flex-col">
        <LiquidAmbientBackdrop />
        <div className="relative z-10">
          <Navbar />
        </div>
        <div className="relative z-10 flex-1 flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="max-w-md w-full liquid-glass-strong rounded-3xl p-10 text-center"
          >
            <h1 className="font-editorial text-3xl text-stone-900 mb-2">
              {section === 'guests'
                ? 'Sign in to manage your guest list'
                : 'Sign in to your couple dashboard'}
            </h1>
            <p className="text-sm text-stone-600 mb-7 leading-relaxed">
              Manage your wedding invitations, publish unique URLs, create personalised guest links, and track live RSVPs — completely free forever.
            </p>
            <button
              type="button"
              onClick={() => openAuthModal('Sign in free to access your invitations and RSVP dashboard.')}
              className="liquid-btn-primary liquid-sheen w-full py-3 px-5 text-sm font-medium rounded-2xl cursor-pointer"
            >
              Sign In Free
            </button>
            <Link to="/templates" className="block mt-4 text-xs text-stone-600 hover:text-stone-900">
              Or browse all {WEDDING_TEMPLATES.length} free templates first
            </Link>
          </motion.div>
        </div>
      </div>
    );
  }

  const isGuestWorkspace = section === 'guests' || section === 'wishes';

  return (
    <div className="min-h-screen flex flex-col liquid-canvas text-stone-900">
      <LiquidAmbientBackdrop subtle />

      <div className="relative z-20">
        <Navbar />
      </div>

      {/* Email verification notice & Toast inside Guest Management workspace */}
      {isGuestWorkspace ? (
        <div className="relative z-10 flex-1 flex flex-col">
          {!user.emailVerified && (
            <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3">
              <span>
                Please verify your email address to enable adding guests and saving changes.{' '}
                {verifyNotice}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await resendVerificationEmail();
                    setVerifyNotice('Verification email sent!');
                  }}
                  className="px-3 py-1 bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/70 font-medium rounded-lg cursor-pointer transition-colors"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  onClick={refreshUser}
                  className="px-3 py-1 bg-[#8C3D4B] hover:bg-[#76303D] text-white font-semibold rounded-lg cursor-pointer transition-colors"
                >
                  I Verified — Refresh
                </button>
              </div>
            </div>
          )}

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="fixed bottom-5 right-5 z-50 bg-[#FFFDF9] border border-[#8C3D4B]/30 text-stone-900 px-4 py-2.5 text-xs rounded-xl shadow-lg flex items-center gap-3"
              >
                <span className="w-2 h-2 rounded-full bg-[#8C3D4B] shrink-0" />
                <span>{toast}</span>
                <button type="button" onClick={() => setToast('')} className="text-stone-400 hover:text-stone-700 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {loadingInvites ? (
            <div className="flex-1 flex items-center justify-center p-10 text-sm text-stone-600">
              Loading your guest management workspace...
            </div>
          ) : (
            <GuestManagementPanel
              userId={user.uid}
              invitations={invitations}
              activeInvite={activeInvite}
              onSelectInvite={(id) => setSelectedInviteId(id)}
              guests={guests}
              rsvps={rsvps}
              wishes={wishes}
              views={views}
              initialTab={section === 'wishes' ? 'wishes' : 'list'}
              onNotify={showToast}
            />
          )}
        </div>
      ) : (
      <div className="relative z-10 flex-1 max-w-[1320px] w-full mx-auto flex flex-col md:flex-row px-4 sm:px-6 py-4 gap-4">
      {/* ==================== FROSTED SIDEBAR NAVIGATION ==================== */}
      <aside className="relative z-10 w-full md:w-64 shrink-0 liquid-glass-strong rounded-3xl flex flex-col justify-between md:self-start md:sticky md:top-22">
        <div>
          <div className="h-14 px-5 flex items-center justify-between border-b border-white/75">
            <span className="text-xs font-semibold tracking-wider uppercase text-stone-500">
              Workspace
            </span>
            <span className="text-[11px] font-medium text-[#8C3D4B]">100% Free</span>
          </div>

          <nav className="p-3.5 space-y-1">
            {[
              { id: 'invitations' as const, label: 'My Invitations', icon: LayoutGrid },
              { id: 'guests' as const, label: 'Guests & RSVPs', icon: Users },
              { id: 'wishes' as const, label: 'Guest Wishes', icon: Heart },
            ].map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors cursor-pointer ${
                    active ? 'text-[#8C3D4B]' : 'text-stone-600 hover:bg-white/50 hover:text-stone-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="dash-nav-pill"
                      transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                      className="absolute inset-0 bg-white/90 rounded-xl shadow-xs border border-white -z-10"
                    />
                  )}
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <Link
              to="/templates"
              className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-stone-600 hover:bg-white/50 hover:text-stone-900 rounded-xl transition-colors"
            >
              <Layers className="w-4 h-4" />
              <span>Explore {WEDDING_TEMPLATES.length} Templates</span>
            </Link>
          </nav>
        </div>

        <div className="p-4 border-t border-white/75 space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-stone-900 truncate">
              {user.displayName || 'Couple Account'}
            </p>
            <p className="text-[11px] text-stone-500 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="liquid-btn-secondary w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-xl cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ==================== MAIN DASHBOARD CONTENT ==================== */}
      <main className="relative z-10 flex-1 min-w-0 flex flex-col gap-4">
        {/* Top Frosted Header */}
        <header className="h-16 liquid-glass-strong rounded-2xl px-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-editorial text-2xl sm:text-3xl text-stone-900 truncate">
              {section === 'invitations'
                ? 'My Wedding Invitations'
                : section === 'guests'
                  ? 'Guest List & RSVP Tracker'
                  : 'Guestbook Wishes'}
            </h1>
          </div>
          <Link
            to="/templates"
            className="liquid-btn-primary liquid-sheen inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Create New Invitation
          </Link>
        </header>

        {/* Email verification notice for email/password signups */}
        {!user.emailVerified && (
          <div className="p-4 bg-amber-50/85 backdrop-blur-md border border-amber-200/90 rounded-2xl text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3">
            <span>
              Please verify your email address to enable saving and publishing invitations.{' '}
              {verifyNotice}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await resendVerificationEmail();
                  setVerifyNotice('Verification email sent!');
                }}
                className="px-3 py-1.5 bg-white/90 border border-amber-300 font-medium rounded-xl cursor-pointer"
              >
                Resend Email
              </button>
              <button
                type="button"
                onClick={refreshUser}
                className="px-3 py-1.5 bg-amber-900 text-white font-medium rounded-xl cursor-pointer"
              >
                I Verified — Refresh
              </button>
            </div>
          </div>
        )}

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="liquid-glass-dark text-white px-4 py-2.5 text-xs rounded-2xl flex items-center justify-between"
            >
              <span>{toast}</span>
              <button type="button" onClick={() => setToast('')} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="max-w-6xl w-full space-y-6 pb-8">
          {/* ==================== SECTION 1: MY INVITATIONS ==================== */}
          {section === 'invitations' && (
            <>
              {loadingInvites ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[1, 2].map((n) => (
                    <div key={n} className="h-56 liquid-glass rounded-3xl animate-pulse" />
                  ))}
                </div>
              ) : invitations.length === 0 ? (
                <div className="liquid-glass-strong rounded-3xl p-12 text-center">
                  <h2 className="font-editorial text-3xl text-stone-900 mb-2">
                    You haven&apos;t created a wedding invitation yet
                  </h2>
                  <p className="text-sm text-stone-600 max-w-md mx-auto mb-6">
                    Pick any of our {WEDDING_TEMPLATES.length} free cultural, royal, floral, or minimalist templates and publish your wedding website in minutes.
                  </p>
                  <Link
                    to="/templates"
                    className="liquid-btn-primary liquid-sheen inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl"
                  >
                    <Plus className="w-4 h-4" />
                    Choose Your First Template
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {invitations.map((inv) => {
                    const tpl = getTemplateById(inv.templateId);
                    const url = getPublicUrl(inv.slug);
                    const isBusy = busyAction === inv.id;
                    return (
                      <motion.div
                        key={inv.id}
                        whileHover={{ y: -3 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="liquid-glass liquid-sheen rounded-3xl p-5 flex flex-col sm:flex-row gap-5"
                      >
                        <div className="w-full sm:w-32 shrink-0 rounded-2xl overflow-hidden shadow-xs">
                          <TemplateCardPreview template={tpl} compact />
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                              <span className="truncate">
                                {tpl.name} <span aria-hidden="true">·</span>{' '}
                                <span
                                  className={
                                    inv.status === 'published'
                                      ? 'text-emerald-700 font-medium'
                                      : 'text-amber-700 font-medium'
                                  }
                                >
                                  {inv.status === 'published' ? 'Published' : 'Draft'}
                                </span>
                              </span>
                            </div>

                            <h2 className="font-editorial text-2xl text-stone-900 mt-1 truncate">
                              {inv.brideName} &amp; {inv.groomName}
                            </h2>
                            <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                              {inv.weddingDate} · {inv.venueName}
                            </p>
                            <p className="text-xs font-mono text-stone-600 mt-2 truncate">
                              /invite/{inv.slug}
                            </p>
                          </div>

                          <div className="mt-4 pt-3 border-t border-white/75 flex flex-wrap gap-1.5">
                            <Link
                              to={`/editor/${inv.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-stone-900 text-white rounded-xl hover:bg-stone-800"
                            >
                              <Edit3 className="w-3 h-3" />
                              {inv.status === 'published' ? 'Edit & Republish' : 'Edit'}
                            </Link>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleTogglePublish(inv)}
                              className="liquid-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-xl cursor-pointer"
                            >
                              <Globe className="w-3 h-3" />
                              {inv.status === 'published' ? 'Unpublish' : 'Publish'}
                            </button>

                            <button
                              type="button"
                              onClick={() => setSwitchTplInvite(inv)}
                              className="liquid-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-xl cursor-pointer"
                            >
                              <Layers className="w-3 h-3" />
                              Template
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedInviteId(inv.id);
                                setSection('guests');
                              }}
                              className="liquid-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-xl cursor-pointer"
                            >
                              <Users className="w-3 h-3" />
                              Guests
                            </button>

                            {inv.status === 'published' && (
                              <>
                                <Link
                                  to={`/invite/${inv.slug}`}
                                  className="liquid-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-xl"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Open
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(inv.id, url, 'Invitation link copied!')}
                                  className="liquid-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-xl cursor-pointer"
                                >
                                  {copiedId === inv.id ? (
                                    <Check className="w-3 h-3" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  Copy Link
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDuplicate(inv)}
                              title="Duplicate invitation"
                              className="liquid-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-xl cursor-pointer"
                            >
                              <CopyPlus className="w-3 h-3" />
                              Duplicate
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteInvite(inv)}
                              title="Delete invitation"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-rose-200/90 bg-rose-50/70 text-rose-700 hover:bg-rose-100/80 rounded-xl cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </>
          )}

        </div>
      </main>
      </div>
      )}

      {/* ==================== DASHBOARD SWITCH TEMPLATE MODAL ==================== */}
      <AnimatePresence>
        {switchTplInvite && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-md flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setSwitchTplInvite(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-strong rounded-3xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-white/75 flex items-center justify-between bg-white/55">
                <div>
                  <h2 className="font-editorial text-2xl text-stone-900">
                    Change Template for {switchTplInvite.brideName} &amp; {switchTplInvite.groomName}
                  </h2>
                  <p className="text-xs text-stone-600">
                    All couple info, events, gallery photos, guests, and RSVPs remain preserved.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSwitchTplInvite(null)}
                  className="p-2 rounded-full text-stone-500 hover:text-stone-900 hover:bg-white/60 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {WEDDING_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSwitchTemplateForInvite(switchTplInvite, tpl.id)}
                    className={`text-left rounded-2xl p-2.5 transition-all cursor-pointer border ${
                      tpl.id === switchTplInvite.templateId
                        ? 'border-[#8C3D4B] bg-[#8C3D4B]/8 shadow-sm'
                        : 'liquid-glass hover:shadow-md'
                    }`}
                  >
                    <div className="rounded-xl overflow-hidden">
                      <TemplateCardPreview template={tpl} compact />
                    </div>
                    <p className="text-[11px] text-stone-500 mt-2 truncate">{tpl.category}</p>
                    <p className="font-editorial text-base text-stone-900 truncate">{tpl.name}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
