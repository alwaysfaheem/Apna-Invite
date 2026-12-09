import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Pencil } from 'lucide-react';
import { GuestPassInfo, GuestWish, Invitation } from '../types/wedding';
import { useAuth } from '../context/AuthContext';
import {
  getPublishedInvitationBySlug,
  recordInvitationView,
  resolveGuestPass,
  submitPublicRsvp,
  submitPublicWish,
  subscribePublicWishes,
} from '../services/firestoreService';
import { createInvitationFromTemplate, getTemplateById } from '../data/templates';
import { WeddingWebsiteView } from '../components/invitation/WeddingWebsiteView';
import { LiquidAmbientBackdrop } from '../components/common/LiquidAmbientBackdrop';

interface PublicInvitePageProps {
  mode?: 'published' | 'demo';
}

export function PublicInvitePage({ mode = 'published' }: PublicInvitePageProps) {
  const { slug, templateId } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const guestToken = searchParams.get('guest') || '';
  const queryGuestName = searchParams.get('name') || '';

  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [guestNameGreeting, setGuestNameGreeting] = useState<string | null>(queryGuestName || null);
  const [guestPass, setGuestPass] = useState<GuestPassInfo | null>(null);
  const [wishes, setWishes] = useState<GuestWish[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const loggedViewKeyRef = useRef<string>('');

  useEffect(() => {
    let active = true;
    let unsubWishes: (() => void) | null = null;

    const load = async () => {
      setLoading(true);
      setErrorMsg('');

      if (mode === 'demo') {
        const tpl = getTemplateById(templateId || 'udaipur-heritage');
        const demoInv = createInvitationFromTemplate(tpl, 'demo');
        if (active) {
          setInvitation(demoInv);
          setLoading(false);
        }
        return;
      }

      if (!slug) {
        if (active) {
          setErrorMsg('Invitation link is invalid.');
          setLoading(false);
        }
        return;
      }

      try {
        const found = await getPublishedInvitationBySlug(slug);
        if (!active) return;

        if (!found) {
          setInvitation(null);
          setErrorMsg('This wedding invitation was not found or has not been published yet.');
          setLoading(false);
          return;
        }

        setInvitation(found);
        document.title = `${found.brideName} & ${found.groomName} — Wedding Invitation`;

        let resolvedGuestName = queryGuestName || '';
        if (guestToken) {
          const passInfo = await resolveGuestPass(found.id, guestToken);
          if (active && passInfo) {
            setGuestPass(passInfo);
            setGuestNameGreeting(passInfo.displayName);
            resolvedGuestName = passInfo.displayName;
          }
        } else {
          setGuestPass(null);
        }

        // Record real invitation view once per tab session per invite/token
        const viewSessionKey = `duet_viewed_${found.id}_${guestToken || 'general'}`;
        const alreadyLogged =
          loggedViewKeyRef.current === viewSessionKey ||
          (typeof window !== 'undefined' && window.sessionStorage.getItem(viewSessionKey) === '1');
        if (!alreadyLogged) {
          loggedViewKeyRef.current = viewSessionKey;
          try {
            window.sessionStorage.setItem(viewSessionKey, '1');
          } catch {
            // ignore storage restrictions
          }
          recordInvitationView(found.id, found.ownerId, {
            guestToken,
            guestName: resolvedGuestName,
          }).catch(() => {});
        }

        unsubWishes = subscribePublicWishes(found.id, (list) => {
          if (active) setWishes(list);
        });
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load this wedding invitation.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
      unsubWishes?.();
    };
  }, [mode, slug, templateId, guestToken, queryGuestName]);

  const assignedQuestions = useMemo(() => {
    const all = invitation?.customQuestions || [];
    if (all.length === 0) return [];
    if (guestPass?.assignedQuestionIds) {
      return all.filter((q) => guestPass.assignedQuestionIds!.includes(q.id));
    }
    return all;
  }, [invitation?.customQuestions, guestPass]);

  if (loading) {
    return (
      <div className="min-h-screen liquid-canvas flex items-center justify-center p-6">
        <LiquidAmbientBackdrop subtle />
        <div className="relative z-10 liquid-glass-strong rounded-3xl px-10 py-8 text-center">
          <img
            src="/assets/aistudio/lolo_brand_cd63631e.png"
            alt="Apna Invite logo"
            className="w-12 h-12 mx-auto rounded-2xl object-cover shadow-xs ring-1 ring-[#8C3D4B]/15 mb-3"
          />
          <p className="font-editorial text-3xl text-stone-900 mb-1">Apna Invite</p>
          <p className="text-xs font-medium text-[#8C3D4B] mb-2">Har Khushi Ka Apna Invite.</p>
          <p className="text-sm text-stone-600">Opening wedding invitation...</p>
        </div>
      </div>
    );
  }

  if (!invitation) {
    return (
      <div className="min-h-screen liquid-canvas flex items-center justify-center p-6">
        <LiquidAmbientBackdrop subtle />
        <div className="relative z-10 max-w-md w-full liquid-glass-strong rounded-3xl p-8 text-center">
          <h1 className="font-editorial text-3xl text-stone-900 mb-3">Invitation Unavailable</h1>
          <p className="text-sm text-stone-600 mb-6 leading-relaxed">
            {errorMsg || 'We could not find a published wedding invitation at this link.'}
          </p>
          <Link
            to="/"
            className="liquid-btn-primary liquid-sheen inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl"
          >
            <ArrowLeft className="w-4 h-4" />
            Explore Apna Invite
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      {mode === 'demo' && (
        <div className="sticky top-0 z-40 h-11 liquid-glass-dark text-white px-4 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/templates" className="inline-flex items-center gap-1.5 text-stone-200 hover:text-white whitespace-nowrap">
              <ArrowLeft className="w-3.5 h-3.5" />
              All Templates
            </Link>
            <span className="text-white/30 hidden sm:inline">·</span>
            <span className="truncate text-white/85 hidden sm:inline">
              Live Demo: {getTemplateById(invitation.templateId).name}
            </span>
          </div>
          <Link
            to={`/editor?template=${invitation.templateId}`}
            className="liquid-btn-primary px-3.5 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap shrink-0"
          >
            Use This Template Free
          </Link>
        </div>
      )}

      <WeddingWebsiteView
        invitation={invitation}
        guestNameGreeting={guestNameGreeting}
        guestPersonalGreeting={guestPass?.personalGreeting || null}
        guestMaxGuests={guestPass?.maxGuests}
        customQuestions={assignedQuestions}
        guestToken={guestToken}
        isPreviewMode={mode === 'demo'}
        containerMode={mode === 'demo' ? 'demo-page' : 'full-page'}
        startOpened={false}
        wishes={wishes}
        onSubmitRsvp={
          mode === 'published'
            ? async (payload) => {
                await submitPublicRsvp(invitation.id, invitation.ownerId, payload);
              }
            : undefined
        }
        onSubmitWish={
          mode === 'published'
            ? async (payload) => {
                await submitPublicWish(invitation.id, invitation.ownerId, payload);
              }
            : undefined
        }
      />
      {mode === 'published' && user && invitation.ownerId === user.uid && (
        <Link
          to={`/editor/${invitation.id}`}
          className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-stone-900/90 hover:bg-[#8C3D4B] text-white text-xs font-semibold shadow-lg backdrop-blur-md border border-white/15 transition-colors"
        >
          <Pencil className="w-3.5 h-3.5" />
          Edit &amp; Republish
        </Link>
      )}
    </div>
  );
}
