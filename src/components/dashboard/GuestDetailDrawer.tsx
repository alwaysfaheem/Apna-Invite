import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  ExternalLink,
  HelpCircle,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  QrCode,
  Share2,
  StickyNote,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import QRCode from 'qrcode';
import {
  CustomRsvpQuestion,
  Guest,
  Invitation,
  InvitationViewEvent,
  RsvpResponse,
} from '../../types/wedding';

export interface EnrichedGuestRow {
  guest: Guest;
  matchedRsvp?: RsvpResponse;
  effectiveStatus: 'pending' | 'accepted' | 'declined';
  effectiveAttendees: number;
  maxGuests: number;
  views: InvitationViewEvent[];
  viewCount: number;
  lastActivitySec: number;
}

interface GuestDetailDrawerProps {
  row: EnrichedGuestRow;
  invitation: Invitation;
  personalUrl: string;
  customQuestions: CustomRsvpQuestion[];
  onClose: () => void;
  onEdit: (guest: Guest) => void;
  onDelete: (guest: Guest) => void;
  onCopyLink: (guest: Guest) => void;
  onWhatsAppShare: (guest: Guest) => void;
  onQuickStatusChange: (guest: Guest, nextStatus: Guest['rsvpStatus']) => void;
}

function formatDateTime(ts: unknown): string {
  const sec = (ts as { seconds?: number } | undefined)?.seconds;
  if (!sec) return 'Just now';
  const d = new Date(sec * 1000);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatWeddingDate(dateStr: string): string {
  if (!dateStr) return 'Date TBA';
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function GuestDetailDrawer({
  row,
  invitation,
  personalUrl,
  customQuestions,
  onClose,
  onEdit,
  onDelete,
  onCopyLink,
  onWhatsAppShare,
  onQuickStatusChange,
}: GuestDetailDrawerProps) {
  const { guest, matchedRsvp, effectiveStatus, effectiveAttendees, maxGuests, views, viewCount } = row;
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!showQr) return;
    let active = true;
    QRCode.toDataURL(personalUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#111114', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showQr, personalUrl]);

  const assignedQuestions = customQuestions.filter((q) =>
    (guest.assignedQuestionIds || []).includes(q.id)
  );

  const answersMap = new Map<string, string>();
  (matchedRsvp?.customAnswers || []).forEach((a) => {
    answersMap.set(a.questionId, a.answer);
  });

  const handleCopy = () => {
    onCopyLink(guest);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${invitation.slug}-${guest.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-qr.png`;
    a.click();
  };

  const statusMeta =
    effectiveStatus === 'accepted'
      ? { label: 'Attending', dot: 'bg-emerald-500', text: 'text-emerald-700', badge: 'bg-emerald-50 border-emerald-200 text-emerald-700' }
      : effectiveStatus === 'declined'
        ? { label: 'Declined', dot: 'bg-rose-500', text: 'text-rose-700', badge: 'bg-rose-50 border-rose-200 text-rose-700' }
        : { label: 'Pending', dot: 'bg-amber-500', text: 'text-amber-700', badge: 'bg-amber-50 border-amber-200 text-amber-800' };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-xs flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Guest details for ${guest.name}`}
    >
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full bg-[#FAF6F0] border-l border-[#E6DED4] text-stone-900 flex flex-col shadow-xl"
      >
        {/* Top Drawer Header */}
        <div className="px-6 py-4 border-b border-[#E6DED4] flex items-start justify-between gap-3 bg-[#FFFDF9]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-semibold text-stone-900 truncate">{guest.name}</h2>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full border ${statusMeta.badge}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                {statusMeta.label}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-1 tabular-nums">
              {guest.group || 'General'} · Up to {maxGuests} guest{maxGuests > 1 ? 's' : ''} · {viewCount} view{viewCount === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(guest)}
              title="Edit guest"
              className="p-2 text-stone-500 hover:text-stone-900 hover:bg-[#F5EFE6] rounded-lg transition-colors cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(guest)}
              title="Delete guest"
              className="p-2 text-stone-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close guest details"
              className="p-2 text-stone-500 hover:text-stone-900 hover:bg-[#F5EFE6] rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* 1. Personal Invitation Link & Share */}
          <section className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Personal Invitation Link
              </h3>
              <button
                type="button"
                onClick={() => setShowQr((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#8C3D4B] hover:text-[#76303D] cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                {showQr ? 'Hide QR' : 'Guest QR'}
              </button>
            </div>

            <div className="px-3 py-2 rounded-lg bg-[#F7F3EC] border border-[#E6DED4] font-mono text-xs text-stone-700 truncate">
              {personalUrl}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#F7F3EC] hover:bg-[#EFE8DE] border border-[#E6DED4] text-stone-800 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>

              <button
                type="button"
                onClick={() => onWhatsAppShare(guest)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                WhatsApp
              </button>

              <a
                href={personalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#8C3D4B]/10 hover:bg-[#8C3D4B]/15 border border-[#8C3D4B]/25 text-[#8C3D4B] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Preview
              </a>
            </div>

            {showQr && qrDataUrl && (
              <div className="pt-3 border-t border-[#EAE2D7] flex items-center gap-4">
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${guest.name}`}
                  className="w-24 h-24 rounded-lg bg-white border border-[#E6DED4] p-1.5 shrink-0"
                />
                <div className="min-w-0 space-y-2">
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Scannable QR linking directly to <strong className="text-stone-900">{guest.name}</strong>&apos;s personalised invite.
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-white cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PNG
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 2. Personalised Invitation Mini Preview */}
          <section className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Invitation Greeting Preview
            </h3>
            <div
              className="rounded-xl p-5 text-center border relative overflow-hidden"
              style={{
                backgroundColor: invitation.design.backgroundColor,
                color: invitation.design.textColor,
                borderColor: `${invitation.design.accentColor}55`,
              }}
            >
              <p className="text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1">
                Wedding Invitation
              </p>
              <p
                className="text-2xl leading-tight mb-1"
                style={{ fontFamily: invitation.design.headingFont }}
              >
                {invitation.brideName.split(' ')[0]} &amp; {invitation.groomName.split(' ')[0]}
              </p>
              <p className="text-[11px] opacity-70 mb-3">
                {formatWeddingDate(invitation.weddingDate)}
              </p>
              <div
                className="rounded-lg px-3.5 py-2.5 border text-left"
                style={{
                  borderColor: `${invitation.design.accentColor}40`,
                  backgroundColor: 'rgba(128,128,128,0.08)',
                }}
              >
                <p className="text-[10px] uppercase tracking-wider opacity-65">Specially Invited</p>
                <p className="text-sm font-semibold mt-0.5">Dear {guest.name}</p>
                {guest.personalGreeting && (
                  <p className="text-xs opacity-85 mt-1 italic leading-relaxed">
                    &ldquo;{guest.personalGreeting}&rdquo;
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* 3. Contact & Guest Details */}
          <section className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Guest Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-stone-700">
                <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span className="truncate">{guest.phone || 'No phone number'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-stone-700">
                <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span className="truncate">{guest.email || 'No email address'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-stone-700">
                <Users className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span>Group: <strong className="text-stone-900">{guest.group || 'General'}</strong></span>
              </div>
              <div className="flex items-center gap-2.5 text-stone-700">
                <UserPlus className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span>Max Guests: <strong className="text-stone-900 tabular-nums">{maxGuests}</strong></span>
              </div>
            </div>
            {guest.notes && (
              <div className="pt-2.5 border-t border-[#EAE2D7] flex items-start gap-2 text-xs text-stone-700">
                <StickyNote className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{guest.notes}</p>
              </div>
            )}
          </section>

          {/* 4. RSVP Response Details */}
          <section className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                RSVP Response
              </h3>
              <select
                value={effectiveStatus}
                onChange={(e) =>
                  onQuickStatusChange(guest, e.target.value as Guest['rsvpStatus'])
                }
                className="bg-white border border-[#DED5C9] rounded-lg px-2.5 py-1 text-xs text-stone-800 focus:outline-none focus:border-[#8C3D4B]"
              >
                <option value="pending">Pending</option>
                <option value="accepted">Attending</option>
                <option value="declined">Declined</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3">
                <p className="text-[11px] text-stone-500">Confirmed Attendees</p>
                <p className="text-lg font-semibold text-stone-900 mt-0.5 tabular-nums">
                  {effectiveStatus === 'accepted' ? effectiveAttendees : 0}
                </p>
              </div>
              <div className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3">
                <p className="text-[11px] text-stone-500">Response Date</p>
                <p className="text-xs font-medium text-stone-800 mt-1">
                  {matchedRsvp ? formatDateTime(matchedRsvp.createdAt) : 'Not responded yet'}
                </p>
              </div>
            </div>

            {matchedRsvp && (
              <div className="space-y-2.5 text-xs">
                {matchedRsvp.additionalGuestNames && matchedRsvp.additionalGuestNames.length > 0 && (
                  <div className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3">
                    <p className="text-[11px] text-stone-500 mb-1">Accompanying Guests</p>
                    <p className="text-stone-800">{matchedRsvp.additionalGuestNames.join(', ')}</p>
                  </div>
                )}

                {matchedRsvp.attendingEvents && matchedRsvp.attendingEvents.length > 0 && (
                  <div className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3">
                    <p className="text-[11px] text-stone-500 mb-1">Selected Events</p>
                    <p className="text-stone-800 font-medium">
                      {matchedRsvp.attendingEvents.join(' · ')}
                    </p>
                  </div>
                )}

                {matchedRsvp.dietaryNotes && (
                  <div className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3">
                    <p className="text-[11px] text-stone-500 mb-1">Dietary Preferences / Notes</p>
                    <p className="text-stone-800">{matchedRsvp.dietaryNotes}</p>
                  </div>
                )}

                {matchedRsvp.privateMessage && (
                  <div className="rounded-lg bg-[#8C3D4B]/6 border border-[#8C3D4B]/25 p-3">
                    <p className="text-[11px] text-[#8C3D4B] font-medium inline-flex items-center gap-1 mb-1">
                      <Lock className="w-3 h-3" />
                      Private RSVP Message (Owner Only)
                    </p>
                    <p className="text-stone-800 leading-relaxed">{matchedRsvp.privateMessage}</p>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 5. Custom Question Answers */}
          <section className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 inline-flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" />
              Custom RSVP Questions ({assignedQuestions.length})
            </h3>

            {assignedQuestions.length === 0 && (!matchedRsvp?.customAnswers || matchedRsvp.customAnswers.length === 0) ? (
              <p className="text-xs text-stone-500">
                No custom RSVP questions assigned to this guest yet. Edit this guest or use Tools → Custom RSVP Questions to assign them.
              </p>
            ) : (
              <div className="space-y-2">
                {assignedQuestions.map((q) => {
                  const ans = answersMap.get(q.id);
                  return (
                    <div
                      key={q.id}
                      className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3 text-xs"
                    >
                      <p className="text-stone-500 mb-1">{q.label}</p>
                      <p className={ans ? 'text-stone-900 font-medium' : 'text-stone-400 italic'}>
                        {ans || 'No answer submitted yet'}
                      </p>
                    </div>
                  );
                })}
                {(matchedRsvp?.customAnswers || [])
                  .filter((a) => !assignedQuestions.some((q) => q.id === a.questionId))
                  .map((a) => (
                    <div
                      key={a.questionId}
                      className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3 text-xs"
                    >
                      <p className="text-stone-500 mb-1">{a.questionLabel}</p>
                      <p className="text-stone-900 font-medium">{a.answer}</p>
                    </div>
                  ))}
              </div>
            )}
          </section>

          {/* 6. Invitation Opening History */}
          <section className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                Invitation Opening History
              </h3>
              <span className="text-xs font-medium text-stone-600 tabular-nums">
                {viewCount} {viewCount === 1 ? 'open' : 'opens'}
              </span>
            </div>

            {views.length === 0 ? (
              <div className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3 text-xs text-stone-500 flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span>This guest hasn&apos;t opened their personal invitation link yet.</span>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {views.map((v, idx) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#F7F3EC] border border-[#E6DED4]"
                  >
                    <span className="inline-flex items-center gap-2 text-stone-700">
                      <Clock className="w-3 h-3 text-[#8C3D4B]" />
                      Visit #{views.length - idx}
                    </span>
                    <span className="text-stone-500 tabular-nums">{formatDateTime(v.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </motion.aside>
    </motion.div>
  );
}
