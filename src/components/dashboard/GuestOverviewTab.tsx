import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Instagram,
  Link2,
  QrCode,
  Share2,
  TrendingUp,
  UserCheck,
  UserMinus,
  Users,
  Clock,
} from 'lucide-react';
import QRCode from 'qrcode';
import { Invitation, InvitationViewEvent, RsvpResponse } from '../../types/wedding';
import { EnrichedGuestRow } from './GuestDetailDrawer';
import { InstagramStoryModal } from '../invitation/InstagramStoryModal';

interface GuestOverviewTabProps {
  invitation: Invitation;
  enrichedGuests: EnrichedGuestRow[];
  walkInRsvps: RsvpResponse[];
  views: InvitationViewEvent[];
  generalInviteUrl: string;
  onCopyGeneralUrl: () => void;
  onTogglePublish: () => void;
  publishingBusy?: boolean;
}

type RangeDays = 7 | 14 | 30;

function toDateKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatDayMonth(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

export function GuestOverviewTab({
  invitation,
  enrichedGuests,
  walkInRsvps,
  views,
  generalInviteUrl,
  onCopyGeneralUrl,
  onTogglePublish,
  publishingBusy,
}: GuestOverviewTabProps) {
  const [rangeDays, setRangeDays] = useState<RangeDays>(7);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [instaStoryOpen, setInstaStoryOpen] = useState(false);

  // Generate genuine scannable QR code for the general invitation URL
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(generalInviteUrl, {
      width: 320,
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
  }, [generalInviteUrl]);

  // Dynamic Analytics Calculations from live database records
  const analytics = useMemo(() => {
    let attending = 0;
    let declined = 0;
    let pending = 0;
    let expectedAttendees = 0;

    const groupStats = new Map<
      string,
      { group: string; total: number; attending: number; declined: number; pending: number; attendees: number }
    >();

    enrichedGuests.forEach((row) => {
      const grp = row.guest.group || 'Unassigned';
      const entry = groupStats.get(grp) || {
        group: grp,
        total: 0,
        attending: 0,
        declined: 0,
        pending: 0,
        attendees: 0,
      };
      entry.total += 1;

      if (row.effectiveStatus === 'accepted') {
        attending += 1;
        expectedAttendees += row.effectiveAttendees;
        entry.attending += 1;
        entry.attendees += row.effectiveAttendees;
      } else if (row.effectiveStatus === 'declined') {
        declined += 1;
        entry.declined += 1;
      } else {
        pending += 1;
        entry.pending += 1;
      }
      groupStats.set(grp, entry);
    });

    walkInRsvps.forEach((r) => {
      const grp = 'Open Link RSVPs';
      const entry = groupStats.get(grp) || {
        group: grp,
        total: 0,
        attending: 0,
        declined: 0,
        pending: 0,
        attendees: 0,
      };
      entry.total += 1;
      if (r.attendance === 'accepted') {
        attending += 1;
        expectedAttendees += r.guestCount;
        entry.attending += 1;
        entry.attendees += r.guestCount;
      } else {
        declined += 1;
        entry.declined += 1;
      }
      groupStats.set(grp, entry);
    });

    const totalGuests = enrichedGuests.length + walkInRsvps.length;
    const responded = attending + declined;
    const responseRate = totalGuests > 0 ? Math.round((responded / totalGuests) * 100) : 0;
    const personalViews = views.filter((v) => Boolean(v.guestToken)).length;
    const generalViews = views.length - personalViews;

    const groupsList = Array.from(groupStats.values()).sort((a, b) => b.total - a.total);

    return {
      totalGuests,
      expectedAttendees,
      attending,
      declined,
      pending,
      responded,
      responseRate,
      totalViews: views.length,
      personalViews,
      generalViews,
      groupsList,
    };
  }, [enrichedGuests, walkInRsvps, views]);

  // Daily views series for ChungDoi-style 7D / 14D / 30D chart
  const chartSeries = useMemo(() => {
    const countsByDate = new Map<string, number>();
    views.forEach((v) => {
      let key = v.dateKey;
      if (!key) {
        const sec = (v.createdAt as { seconds?: number } | undefined)?.seconds;
        if (sec) key = toDateKey(new Date(sec * 1000));
      }
      if (key) countsByDate.set(key, (countsByDate.get(key) || 0) + 1);
    });

    const today = new Date();
    const pts: Array<{ dateKey: string; label: string; count: number }> = [];
    for (let i = rangeDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = toDateKey(d);
      pts.push({
        dateKey: key,
        label: formatDayMonth(d),
        count: countsByDate.get(key) || 0,
      });
    }
    return pts;
  }, [views, rangeDays]);

  const maxChartVal = Math.max(4, ...chartSeries.map((p) => p.count));
  const yTicks = useMemo(() => {
    const step = Math.ceil(maxChartVal / 4);
    return [step * 4, step * 3, step * 2, step, 0];
  }, [maxChartVal]);
  const yMax = yTicks[0];

  // SVG Coordinate helpers
  const chartW = 760;
  const chartH = 200;
  const padL = 34;
  const padR = 16;
  const padT = 14;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const points = chartSeries.map((p, idx) => {
    const x =
      chartSeries.length > 1
        ? padL + (idx / (chartSeries.length - 1)) * plotW
        : padL + plotW / 2;
    const y = padT + plotH - (p.count / Math.max(1, yMax)) * plotH;
    return { ...p, x, y };
  });

  const polylinePath = points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${polylinePath} L ${points[points.length - 1].x} ${padT + plotH} L ${points[0].x} ${padT + plotH} Z`
      : '';

  const handleCopyGeneral = () => {
    onCopyGeneralUrl();
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${invitation.slug}-wedding-qr.png`;
    a.click();
  };

  const whatsappGeneralHref = `https://wa.me/?text=${encodeURIComponent(
    `You are warmly invited to the wedding celebration of ${invitation.brideName} & ${invitation.groomName}! View our wedding invitation and RSVP here: ${generalInviteUrl}`
  )}`;

  const totalForBar = Math.max(1, analytics.totalGuests);
  const attendingPct = (analytics.attending / totalForBar) * 100;
  const pendingPct = (analytics.pending / totalForBar) * 100;
  const declinedPct = (analytics.declined / totalForBar) * 100;

  return (
    <div className="space-y-5">
      {/* 1. Dynamic 7-KPI Analytics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Total Guests', value: analytics.totalGuests, icon: Users, accent: 'text-stone-900' },
          { label: 'Expected Attendees', value: analytics.expectedAttendees, icon: UserCheck, accent: 'text-[#8C3D4B]' },
          { label: 'Attending', value: analytics.attending, icon: Check, accent: 'text-emerald-700' },
          { label: 'Declined', value: analytics.declined, icon: UserMinus, accent: 'text-rose-700' },
          { label: 'Pending', value: analytics.pending, icon: Clock, accent: 'text-amber-700' },
          { label: 'Invitation Views', value: analytics.totalViews, icon: Eye, accent: 'text-sky-700' },
          { label: 'Response Rate', value: `${analytics.responseRate}%`, icon: TrendingUp, accent: 'text-stone-900' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-1.5 text-stone-500">
                <span className="text-[11px] font-medium truncate">{kpi.label}</span>
                <Icon className="w-3.5 h-3.5 shrink-0 opacity-75" />
              </div>
              <p className={`text-2xl font-semibold mt-2 tabular-nums ${kpi.accent}`}>
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* 2. Views & RSVP Activity Chart Card */}
      <div className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-sm font-semibold text-stone-900 tabular-nums">
              {analytics.totalViews} total {analytics.totalViews === 1 ? 'view' : 'views'}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
              {analytics.personalViews} via personal guest links · {analytics.generalViews} via general link
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F7F3EC] border border-[#E6DED4]">
            {([7, 14, 30] as RangeDays[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setRangeDays(d)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  rangeDays === d
                    ? 'bg-[#8C3D4B] text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {d}D
              </button>
            ))}
          </div>
        </div>

        {/* Responsive SVG Line/Area Chart */}
        <div className="w-full overflow-x-auto">
          <div className="min-w-[540px] relative">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-52 overflow-visible"
              role="img"
              aria-label="Invitation views over time"
            >
              <defs>
                <linearGradient id="apnaViewsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8C3D4B" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#8C3D4B" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines + Y-axis labels */}
              {yTicks.map((tick) => {
                const y = padT + plotH - (tick / Math.max(1, yMax)) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#EAE2D7"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 10}
                      y={y + 4}
                      textAnchor="end"
                      fill="#78716C"
                      fontSize="10"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Shaded Area */}
              {areaPath && <path d={areaPath} fill="url(#apnaViewsGrad)" />}

              {/* Primary Burgundy Trend Line */}
              {polylinePath && (
                <path
                  d={polylinePath}
                  fill="none"
                  stroke="#8C3D4B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Interactive Data Points & X-axis labels */}
              {points.map((pt, idx) => {
                const showLabel =
                  rangeDays === 7 ||
                  idx === 0 ||
                  idx === points.length - 1 ||
                  idx % (rangeDays === 14 ? 2 : 5) === 0;
                const isHovered = hoveredIdx === idx;
                return (
                  <g key={pt.dateKey}>
                    {showLabel && (
                      <text
                        x={pt.x}
                        y={chartH - 6}
                        textAnchor="middle"
                        fill="#78716C"
                        fontSize="10"
                      >
                        {pt.label}
                      </text>
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 5 : pt.count > 0 ? 3.2 : 2}
                      fill={isHovered ? '#76303D' : '#8C3D4B'}
                      stroke="#FFFDF9"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={pt.x - 14}
                      y={padT}
                      width="28"
                      height={plotH}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                  </g>
                );
              })}
            </svg>

            {hoveredIdx !== null && points[hoveredIdx] && (
              <div className="absolute top-2 right-3 px-3 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#DED5C9] text-xs text-stone-700 shadow-md pointer-events-none">
                <span className="text-stone-500">{points[hoveredIdx].dateKey}: </span>
                <strong className="text-stone-900 tabular-nums">
                  {points[hoveredIdx].count} {points[hoveredIdx].count === 1 ? 'view' : 'views'}
                </strong>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Legend */}
        <div className="mt-4 pt-3 border-t border-[#EAE2D7] flex flex-wrap items-center justify-center gap-6 text-xs">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium tabular-nums">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Attending {analytics.attending}
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-700 font-medium tabular-nums">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            Not attending {analytics.declined}
          </span>
          <span className="inline-flex items-center gap-1.5 text-stone-600 font-medium tabular-nums">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Pending {analytics.pending}
          </span>
        </div>
      </div>

      {/* 3. Two-Column Breakdown: RSVP Summary + Guest Group Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* RSVP Statistics & Attendance Summary */}
        <div className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900">RSVP &amp; Attendance Summary</h3>
            <span className="text-xs text-stone-500 tabular-nums">
              {analytics.responded} / {analytics.totalGuests} responded
            </span>
          </div>

          {/* Stacked Progress Bar */}
          <div className="h-3 w-full rounded-full bg-[#EFE8DE] overflow-hidden flex">
            {attendingPct > 0 && (
              <div
                style={{ width: `${attendingPct}%` }}
                className="bg-emerald-500 transition-all duration-500"
                title={`Attending: ${analytics.attending}`}
              />
            )}
            {pendingPct > 0 && (
              <div
                style={{ width: `${pendingPct}%` }}
                className="bg-amber-400 transition-all duration-500"
                title={`Pending: ${analytics.pending}`}
              />
            )}
            {declinedPct > 0 && (
              <div
                style={{ width: `${declinedPct}%` }}
                className="bg-rose-500 transition-all duration-500"
                title={`Declined: ${analytics.declined}`}
              />
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3">
              <p className="text-[11px] text-emerald-700 font-medium">Attending</p>
              <p className="text-lg font-semibold text-stone-900 mt-0.5 tabular-nums">
                {analytics.attending}
              </p>
              <p className="text-[11px] text-stone-500 tabular-nums">
                {Math.round(attendingPct)}% of list
              </p>
            </div>
            <div className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3">
              <p className="text-[11px] text-amber-700 font-medium">Pending</p>
              <p className="text-lg font-semibold text-stone-900 mt-0.5 tabular-nums">
                {analytics.pending}
              </p>
              <p className="text-[11px] text-stone-500 tabular-nums">
                {Math.round(pendingPct)}% awaiting
              </p>
            </div>
            <div className="rounded-lg bg-[#F7F3EC] border border-[#E6DED4] p-3">
              <p className="text-[11px] text-rose-700 font-medium">Declined</p>
              <p className="text-lg font-semibold text-stone-900 mt-0.5 tabular-nums">
                {analytics.declined}
              </p>
              <p className="text-[11px] text-stone-500 tabular-nums">
                {Math.round(declinedPct)}% declined
              </p>
            </div>
          </div>

          <div className="pt-2.5 border-t border-[#EAE2D7] flex items-center justify-between text-xs text-stone-600">
            <span>Total Expected Headcount (including accompanying guests)</span>
            <strong className="text-base text-[#8C3D4B] tabular-nums">
              {analytics.expectedAttendees}
            </strong>
          </div>
        </div>

        {/* Guest Group Distribution */}
        <div className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900">Guest Group Distribution</h3>
            <span className="text-xs text-stone-500 tabular-nums">
              {analytics.groupsList.length} active {analytics.groupsList.length === 1 ? 'group' : 'groups'}
            </span>
          </div>

          {analytics.groupsList.length === 0 ? (
            <div className="py-8 text-center text-xs text-stone-500">
              Add guests to your list to view group breakdown and attendance per group.
            </div>
          ) : (
            <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
              {analytics.groupsList.map((g) => {
                const pct = Math.round((g.total / totalForBar) * 100);
                return (
                  <div key={g.group} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-stone-800 font-medium truncate">{g.group}</span>
                      <span className="text-stone-500 tabular-nums shrink-0 ml-2">
                        {g.total} guest{g.total === 1 ? '' : 's'} ·{' '}
                        <span className="text-emerald-700 font-medium">{g.attending} attending</span>
                        {g.attendees > 0 ? ` (${g.attendees} seats)` : ''}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EFE8DE] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#8C3D4B]"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 4. General Shared Link & QR Code Studio */}
      <div className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                <Link2 className="w-4 h-4 text-[#8C3D4B]" />
                General Wedding Invitation Link
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                  invitation.status === 'published'
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    invitation.status === 'published' ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {invitation.status === 'published' ? 'Published Live' : 'Draft — Publish to share'}
              </span>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed max-w-xl">
              Share this general link in family WhatsApp groups, social posts, or print the QR code on physical save-the-date cards. Guests who open it can RSVP and leave wishes directly.
            </p>

            <div className="flex items-center gap-2 bg-[#F7F3EC] border border-[#E6DED4] rounded-lg px-3 py-2.5">
              <span className="font-mono text-xs text-stone-800 truncate flex-1">
                {generalInviteUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyGeneral}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white hover:bg-[#F5EFE6] border border-[#DED5C9] text-xs font-medium text-stone-800 shrink-0 cursor-pointer transition-colors"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedUrl ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {invitation.status !== 'published' && (
                <button
                  type="button"
                  disabled={publishingBusy}
                  onClick={onTogglePublish}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-white cursor-pointer disabled:opacity-60 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" />
                  {publishingBusy ? 'Publishing...' : 'Publish Invitation Now'}
                </button>
              )}

              <a
                href={whatsappGeneralHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share on WhatsApp
              </a>

              <button
                type="button"
                onClick={() => setInstaStoryOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-gradient-to-r from-[#8C3D4B] via-[#C13584] to-[#E1306C] hover:opacity-95 text-white cursor-pointer transition-opacity"
              >
                <Instagram className="w-3.5 h-3.5" />
                Share on Instagram
              </button>

              <a
                href={generalInviteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#F7F3EC] hover:bg-[#EFE8DE] border border-[#E6DED4] text-stone-800 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Live Link
              </a>
            </div>
          </div>

          {/* Real Scannable QR Code Card */}
          <div className="shrink-0 rounded-xl bg-[#F7F3EC] border border-[#E6DED4] p-4 flex flex-col items-center gap-3 w-full md:w-56">
            <div className="flex items-center gap-1.5 text-xs font-medium text-stone-700">
              <QrCode className="w-3.5 h-3.5 text-[#8C3D4B]" />
              Invitation QR Code
            </div>
            {qrDataUrl ? (
              <div className="bg-white p-2.5 rounded-xl border border-[#E6DED4]">
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${invitation.brideName} and ${invitation.groomName}`}
                  className="w-36 h-36 block"
                />
              </div>
            ) : (
              <div className="w-40 h-40 rounded-xl bg-[#EFE8DE] animate-pulse" />
            )}
            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={!qrDataUrl}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              Download QR PNG
            </button>
          </div>
        </div>
      </div>

      <InstagramStoryModal
        open={instaStoryOpen}
        onClose={() => setInstaStoryOpen(false)}
        invitation={invitation}
        shareUrl={generalInviteUrl}
      />
    </div>
  );
}
