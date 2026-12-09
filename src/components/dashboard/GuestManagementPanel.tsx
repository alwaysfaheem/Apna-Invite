import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Copy,
  Download,
  Edit3,
  Eye,
  FolderPlus,
  Heart,
  HelpCircle,
  Lock,
  Pencil,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CustomQuestionType,
  CustomRsvpQuestion,
  DEFAULT_GUEST_GROUPS,
  Guest,
  GuestWish,
  Invitation,
  InvitationViewEvent,
  RsvpResponse,
} from '../../types/wedding';
import {
  addGuestToInvitation,
  bulkDeleteGuests,
  bulkUpdateGuests,
  deleteGuestRecord,
  deleteRsvpResponse,
  deleteWish,
  importGuestsBatch,
  togglePublishInvitation,
  updateGuestRecord,
  updateInvitationGuestSettings,
} from '../../services/firestoreService';
import { getTemplateById } from '../../data/templates';
import { EnrichedGuestRow, GuestDetailDrawer } from './GuestDetailDrawer';
import { GuestOverviewTab } from './GuestOverviewTab';

export type GuestInternalTab = 'list' | 'overview' | 'wishes';

interface GuestManagementPanelProps {
  userId: string;
  invitations: Invitation[];
  activeInvite: Invitation | null;
  onSelectInvite: (invitationId: string) => void;
  guests: Guest[];
  rsvps: RsvpResponse[];
  wishes: GuestWish[];
  views: InvitationViewEvent[];
  initialTab?: GuestInternalTab;
  onNotify: (msg: string) => void;
}

type SortKey = 'newest' | 'name_asc' | 'status' | 'views_desc' | 'attendees_desc';
type StatusFilter = 'all' | 'accepted' | 'pending' | 'declined';

interface MultiGuestDraftRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  group: string;
  maxGuests: number;
  personalGreeting: string;
}

const QUESTION_PRESETS: Array<{ label: string; type: CustomQuestionType; options: string[] }> = [
  { label: 'Meal preference?', type: 'multiple_choice', options: ['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Jain / No Onion-Garlic'] },
  { label: 'Transportation required?', type: 'yes_no', options: [] },
  { label: 'Accommodation required?', type: 'yes_no', options: [] },
  { label: 'Any song request for the reception?', type: 'text', options: [] },
];

function getTimestampSeconds(ts: unknown): number {
  return (ts as { seconds?: number } | undefined)?.seconds ?? 0;
}

function formatStackedTime(sec: number): { time: string; date: string } {
  if (!sec) return { time: '—', date: '' };
  const d = new Date(sec * 1000);
  return {
    time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
    date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  };
}

function formatWishDateTime(ts: unknown): string {
  const sec = getTimestampSeconds(ts);
  if (!sec) return 'Just now';
  return new Date(sec * 1000).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function slugPreview(name: string): string {
  const s = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 28);
  return `/${s || 'guest'}`;
}

export function GuestManagementPanel({
  userId,
  invitations,
  activeInvite,
  onSelectInvite,
  guests,
  rsvps,
  wishes,
  views,
  initialTab = 'list',
  onNotify,
}: GuestManagementPanelProps) {
  const [activeTab, setActiveTab] = useState<GuestInternalTab>(initialTab);
  const [invitePickerOpen, setInvitePickerOpen] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);

  // Sync if user navigated to ?tab=wishes vs ?tab=guests
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Search, Filter, Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const [wishSearch, setWishSearch] = useState('');

  // Selection & Side Drawer
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailGuestId, setDetailGuestId] = useState<string | null>(null);

  // Modals
  const [guestFormOpen, setGuestFormOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [multiAddOpen, setMultiAddOpen] = useState(false);
  const [importCsvOpen, setImportCsvOpen] = useState(false);
  const [groupsModalOpen, setGroupsModalOpen] = useState(false);
  const [questionsModalOpen, setQuestionsModalOpen] = useState(false);
  const [bulkQuestionsModalOpen, setBulkQuestionsModalOpen] = useState(false);

  // Busy / feedback states
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  // Guest Form state
  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    email: '',
    group: DEFAULT_GUEST_GROUPS[0],
    personalGreeting: '',
    maxGuests: 2,
    notes: '',
    assignedQuestionIds: [] as string[],
  });

  // Multi-add rows state
  const [multiRows, setMultiRows] = useState<MultiGuestDraftRow[]>([
    { id: 'r1', name: '', phone: '', email: '', group: DEFAULT_GUEST_GROUPS[0], maxGuests: 2, personalGreeting: '' },
    { id: 'r2', name: '', phone: '', email: '', group: DEFAULT_GUEST_GROUPS[2], maxGuests: 2, personalGreeting: '' },
    { id: 'r3', name: '', phone: '', email: '', group: DEFAULT_GUEST_GROUPS[2], maxGuests: 1, personalGreeting: '' },
  ]);

  // CSV Import state
  const [csvText, setCsvText] = useState('');

  // Group Manager state
  const [newGroupName, setNewGroupName] = useState('');
  const [editingGroupIdx, setEditingGroupIdx] = useState<number | null>(null);
  const [editingGroupValue, setEditingGroupValue] = useState('');

  // Custom Questions Manager state
  const [newQLabel, setNewQLabel] = useState('');
  const [newQType, setNewQType] = useState<CustomQuestionType>('yes_no');
  const [newQOptionsText, setNewQOptionsText] = useState('Vegetarian, Non-Vegetarian, Vegan');
  const [newQRequired, setNewQRequired] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);

  // Bulk assign questions selection
  const [bulkAssignQIds, setBulkAssignQIds] = useState<string[]>([]);

  // Dropdown close on outside click
  const headerRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (headerRef.current && !headerRef.current.contains(target)) setInvitePickerOpen(false);
      if (toolsRef.current && !toolsRef.current.contains(target)) setToolsMenuOpen(false);
      if (filterRef.current && !filterRef.current.contains(target)) setStatusMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Reset selection when switching invitations
  useEffect(() => {
    setSelectedIds([]);
    setDetailGuestId(null);
  }, [activeInvite?.id]);

  // Resolved groups & custom questions from the active invitation
  const guestGroups = useMemo(() => {
    const base =
      activeInvite?.guestGroups && activeInvite.guestGroups.length > 0
        ? activeInvite.guestGroups
        : DEFAULT_GUEST_GROUPS;
    const set = new Set<string>(base);
    guests.forEach((g) => {
      if (g.group) set.add(g.group);
    });
    return Array.from(set);
  }, [activeInvite?.guestGroups, guests]);

  const customQuestions = useMemo<CustomRsvpQuestion[]>(
    () => activeInvite?.customQuestions || [],
    [activeInvite?.customQuestions]
  );

  // Merge guests + live RSVPs + live views into enriched rows
  const { enrichedGuests, walkInRsvps, statusCounts } = useMemo(() => {
    const latestRsvpByToken = new Map<string, RsvpResponse>();
    // rsvps are already sorted newest-first in subscribeInvitationRsvps
    rsvps.forEach((r) => {
      if (r.guestToken && !latestRsvpByToken.has(r.guestToken)) {
        latestRsvpByToken.set(r.guestToken, r);
      }
    });

    const viewsByToken = new Map<string, InvitationViewEvent[]>();
    views.forEach((v) => {
      if (!v.guestToken) return;
      const arr = viewsByToken.get(v.guestToken) || [];
      arr.push(v);
      viewsByToken.set(v.guestToken, arr);
    });

    const counts = { all: 0, accepted: 0, pending: 0, declined: 0 };
    const guestTokens = new Set<string>();

    const rows: EnrichedGuestRow[] = guests.map((g) => {
      guestTokens.add(g.inviteToken);
      const matchedRsvp = latestRsvpByToken.get(g.inviteToken);
      const guestViews = viewsByToken.get(g.inviteToken) || [];

      const rsvpSec = matchedRsvp ? getTimestampSeconds(matchedRsvp.createdAt) : 0;
      const guestUpdatedSec = getTimestampSeconds(g.updatedAt);
      const guestCreatedSec = getTimestampSeconds(g.createdAt);

      // If guest submitted a public RSVP, reflect it immediately unless owner manually changed status afterward
      let effectiveStatus: 'pending' | 'accepted' | 'declined' = g.rsvpStatus;
      let effectiveAttendees = g.guestCount;
      if (matchedRsvp) {
        const ownerManuallyUpdatedAfterRsvp =
          guestUpdatedSec > rsvpSec + 2 && g.rsvpStatus !== matchedRsvp.attendance;
        effectiveStatus = ownerManuallyUpdatedAfterRsvp ? g.rsvpStatus : matchedRsvp.attendance;
        effectiveAttendees =
          effectiveStatus === 'declined'
            ? 0
            : matchedRsvp.guestCount > 0
              ? matchedRsvp.guestCount
              : g.guestCount;
      }

      counts.all += 1;
      counts[effectiveStatus] += 1;

      const latestViewSec = guestViews[0] ? getTimestampSeconds(guestViews[0].createdAt) : 0;
      const lastActivitySec = Math.max(rsvpSec, latestViewSec, guestUpdatedSec, guestCreatedSec);

      return {
        guest: g,
        matchedRsvp,
        effectiveStatus,
        effectiveAttendees,
        maxGuests: g.maxGuests ?? Math.max(1, g.guestCount || 2),
        views: guestViews,
        viewCount: guestViews.length,
        lastActivitySec,
      };
    });

    const walkIns = rsvps.filter((r) => !r.guestToken || !guestTokens.has(r.guestToken));
    return { enrichedGuests: rows, walkInRsvps: walkIns, statusCounts: counts };
  }, [guests, rsvps, views]);

  // Filtered & sorted guest rows
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedGuests.filter((row) => {
      if (statusFilter !== 'all' && row.effectiveStatus !== statusFilter) return false;
      if (groupFilter !== 'all' && row.guest.group !== groupFilter) return false;
      if (q) {
        const hay = `${row.guest.name} ${row.guest.email} ${row.guest.phone} ${row.guest.group} ${row.guest.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const statusRank: Record<string, number> = { accepted: 0, pending: 1, declined: 2 };
    return [...list].sort((a, b) => {
      if (sortBy === 'name_asc') return a.guest.name.localeCompare(b.guest.name);
      if (sortBy === 'status') {
        const diff = statusRank[a.effectiveStatus] - statusRank[b.effectiveStatus];
        return diff !== 0 ? diff : a.guest.name.localeCompare(b.guest.name);
      }
      if (sortBy === 'views_desc') return b.viewCount - a.viewCount;
      if (sortBy === 'attendees_desc') return b.effectiveAttendees - a.effectiveAttendees;
      return b.lastActivitySec - a.lastActivitySec;
    });
  }, [enrichedGuests, searchQuery, statusFilter, groupFilter, sortBy]);

  const activeDetailRow = useMemo(
    () => (detailGuestId ? enrichedGuests.find((r) => r.guest.id === detailGuestId) || null : null),
    [detailGuestId, enrichedGuests]
  );

  const filteredWishes = useMemo(() => {
    const q = wishSearch.trim().toLowerCase();
    if (!q) return wishes;
    return wishes.filter((w) =>
      `${w.authorName} ${w.relationship} ${w.message}`.toLowerCase().includes(q)
    );
  }, [wishes, wishSearch]);

  const getPublicUrl = (slug: string, guestToken?: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return guestToken ? `${origin}/invite/${slug}?guest=${guestToken}` : `${origin}/invite/${slug}`;
  };

  if (!activeInvite) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-[#FFFDF9] border border-[#E6DED4] p-10 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#8C3D4B]/10 border border-[#8C3D4B]/20 flex items-center justify-center mb-4">
            <Users className="w-5 h-5 text-[#8C3D4B]" />
          </div>
          <h2 className="text-xl font-semibold text-stone-900 mb-2">No wedding invitation yet</h2>
          <p className="text-sm text-stone-600 mb-6 leading-relaxed">
            Create and save an invitation first to add guests, generate personalised links, track RSVPs, and collect wedding wishes.
          </p>
          <Link
            to="/templates"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8C3D4B] hover:bg-[#76303D] text-white text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Your First Invitation
          </Link>
        </div>
      </div>
    );
  }

  const template = getTemplateById(activeInvite.templateId);
  const bannerImage = activeInvite.couplePhoto || template.sampleCouple.couplePhoto;
  const generalInviteUrl = getPublicUrl(activeInvite.slug);

  // ==================== ACTIONS ====================

  const handleCopyGuestLink = (guest: Guest) => {
    const url = getPublicUrl(activeInvite.slug, guest.inviteToken);
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(guest.id);
    onNotify(`Personal invitation link for ${guest.name} copied!`);
    setTimeout(() => setCopiedId(''), 1800);
    if (guest.inviteStatus === 'not_sent') {
      updateGuestRecord(activeInvite.id, guest.id, { inviteStatus: 'sent' }).catch(() => {});
    }
  };

  const handleWhatsAppGuest = (guest: Guest) => {
    const url = getPublicUrl(activeInvite.slug, guest.inviteToken);
    const greetingLine = guest.personalGreeting
      ? `${guest.personalGreeting}\n\n`
      : `Dear ${guest.name}, you are warmly invited to celebrate the wedding of ${activeInvite.brideName} & ${activeInvite.groomName}!\n\n`;
    const msg = `${greetingLine}Open your personal wedding invitation here: ${url}`;
    const digits = guest.phone.replace(/[^0-9]/g, '');
    const href = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    const a = document.createElement('a');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noreferrer';
    a.click();
    if (guest.inviteStatus === 'not_sent') {
      updateGuestRecord(activeInvite.id, guest.id, { inviteStatus: 'sent' }).catch(() => {});
    }
  };

  const openAddGuestModal = () => {
    setEditingGuest(null);
    setFormState({
      name: '',
      phone: '',
      email: '',
      group: guestGroups[0] || DEFAULT_GUEST_GROUPS[0],
      personalGreeting: '',
      maxGuests: 2,
      notes: '',
      assignedQuestionIds: customQuestions.map((q) => q.id),
    });
    setGuestFormOpen(true);
  };

  const openEditGuestModal = (guest: Guest) => {
    setEditingGuest(guest);
    setFormState({
      name: guest.name,
      phone: guest.phone || '',
      email: guest.email || '',
      group: guest.group || guestGroups[0] || DEFAULT_GUEST_GROUPS[0],
      personalGreeting: guest.personalGreeting || '',
      maxGuests: guest.maxGuests ?? Math.max(1, guest.guestCount || 2),
      notes: guest.notes || '',
      assignedQuestionIds: guest.assignedQuestionIds || [],
    });
    setGuestFormOpen(true);
  };

  const handleSaveGuestForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim()) return;
    setBusy(true);
    try {
      if (editingGuest) {
        await updateGuestRecord(
          activeInvite.id,
          editingGuest.id,
          {
            name: formState.name,
            phone: formState.phone,
            email: formState.email,
            group: formState.group,
            personalGreeting: formState.personalGreeting,
            maxGuests: formState.maxGuests,
            guestCount: Math.min(editingGuest.guestCount || formState.maxGuests, formState.maxGuests),
            notes: formState.notes,
            assignedQuestionIds: formState.assignedQuestionIds,
          },
          editingGuest.inviteToken
        );
        onNotify(`Updated ${formState.name.trim()}.`);
      } else {
        await addGuestToInvitation(activeInvite.id, userId, {
          name: formState.name,
          phone: formState.phone,
          email: formState.email,
          group: formState.group,
          personalGreeting: formState.personalGreeting,
          maxGuests: formState.maxGuests,
          guestCount: formState.maxGuests,
          notes: formState.notes,
          assignedQuestionIds: formState.assignedQuestionIds,
        });
        onNotify(`Added ${formState.name.trim()} with a personalised invitation link.`);
      }
      setGuestFormOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save guest.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGuest = async (guest: Guest) => {
    setBusy(true);
    try {
      await deleteGuestRecord(activeInvite.id, guest.id, guest.inviteToken);
      if (detailGuestId === guest.id) setDetailGuestId(null);
      setSelectedIds((prev) => prev.filter((id) => id !== guest.id));
      onNotify(`Removed ${guest.name} from guest list.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete guest.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickStatusChange = async (guest: Guest, nextStatus: Guest['rsvpStatus']) => {
    try {
      await updateGuestRecord(activeInvite.id, guest.id, {
        rsvpStatus: nextStatus,
        guestCount: nextStatus === 'declined' ? 0 : Math.max(1, guest.guestCount || 1),
      });
      onNotify(`Updated ${guest.name} to ${nextStatus === 'accepted' ? 'Attending' : nextStatus === 'declined' ? 'Declined' : 'Pending'}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update RSVP status.');
    }
  };

  // Multi-Add Guests submit
  const handleSaveMultiGuests = async () => {
    const valid = multiRows.filter((r) => r.name.trim().length > 0);
    if (valid.length === 0) {
      onNotify('Enter at least one guest name.');
      return;
    }
    setBusy(true);
    try {
      const count = await importGuestsBatch(
        activeInvite.id,
        userId,
        valid.map((r) => ({
          name: r.name,
          phone: r.phone,
          email: r.email,
          group: r.group,
          maxGuests: r.maxGuests,
          guestCount: r.maxGuests,
          personalGreeting: r.personalGreeting,
          assignedQuestionIds: customQuestions.map((q) => q.id),
        }))
      );
      setMultiAddOpen(false);
      setMultiRows([
        { id: `r_${Date.now()}_1`, name: '', phone: '', email: '', group: guestGroups[0] || 'Friends', maxGuests: 2, personalGreeting: '' },
        { id: `r_${Date.now()}_2`, name: '', phone: '', email: '', group: guestGroups[0] || 'Friends', maxGuests: 2, personalGreeting: '' },
      ]);
      onNotify(`Added ${count} guest${count === 1 ? '' : 's'} with personalised links.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not add multiple guests.');
    } finally {
      setBusy(false);
    }
  };

  // CSV Import
  const parseCsvPreviewRows = (raw: string) => {
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    return lines
      .filter((line, idx) => !(idx === 0 && line.toLowerCase().startsWith('name')))
      .map((line) => {
        const parts = line.split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
        return {
          name: parts[0] || '',
          phone: parts[1] || '',
          email: parts[2] || '',
          group: parts[3] || guestGroups[0] || 'Friends',
          maxGuests: Math.max(1, Math.min(20, Number(parts[4]) || 2)),
          personalGreeting: parts[5] || '',
          notes: parts[6] || '',
        };
      })
      .filter((r) => r.name.length > 0);
  };

  const parsedCsvRows = useMemo(() => parseCsvPreviewRows(csvText), [csvText]);

  const handleImportCsv = async () => {
    if (parsedCsvRows.length === 0) return;
    setBusy(true);
    try {
      const count = await importGuestsBatch(
        activeInvite.id,
        userId,
        parsedCsvRows.map((r) => ({
          ...r,
          guestCount: r.maxGuests,
          assignedQuestionIds: customQuestions.map((q) => q.id),
        }))
      );
      setCsvText('');
      setImportCsvOpen(false);
      onNotify(`Imported ${count} guest${count === 1 ? '' : 's'} from CSV.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not import CSV.');
    } finally {
      setBusy(false);
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file);
  };

  // Export CSV (full list or selected subset)
  const handleExportCsv = (rowsToExport: EnrichedGuestRow[], suffix = 'guests') => {
    const headers = [
      'Full Name',
      'Phone',
      'Email',
      'Group',
      'RSVP Status',
      'Attendees',
      'Max Guests',
      'Invitation Views',
      'Personal Link',
      'Personal Greeting',
      'Notes',
      'Additional Guests',
      'Private RSVP Message',
      'Custom Question Answers',
    ];
    const esc = (v: string | number | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvRows = rowsToExport.map((r) => {
      const answersStr = (r.matchedRsvp?.customAnswers || [])
        .map((a) => `${a.questionLabel}: ${a.answer}`)
        .join(' | ');
      return [
        esc(r.guest.name),
        esc(r.guest.phone),
        esc(r.guest.email),
        esc(r.guest.group),
        esc(r.effectiveStatus === 'accepted' ? 'Attending' : r.effectiveStatus === 'declined' ? 'Declined' : 'Pending'),
        r.effectiveStatus === 'accepted' ? r.effectiveAttendees : 0,
        r.maxGuests,
        r.viewCount,
        esc(getPublicUrl(activeInvite.slug, r.guest.inviteToken)),
        esc(r.guest.personalGreeting || ''),
        esc(r.guest.notes || ''),
        esc((r.matchedRsvp?.additionalGuestNames || []).join('; ')),
        esc(r.matchedRsvp?.privateMessage || ''),
        esc(answersStr),
      ].join(',');
    });

    const csv = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeInvite.slug}-${suffix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${rowsToExport.length} guest${rowsToExport.length === 1 ? '' : 's'} to CSV.`);
  };

  // Bulk Actions
  const selectedRows = useMemo(
    () => enrichedGuests.filter((r) => selectedIds.includes(r.guest.id)),
    [enrichedGuests, selectedIds]
  );

  const toggleSelectAllFiltered = () => {
    const filteredIds = filteredRows.map((r) => r.guest.id);
    const allSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const toggleRowSelection = (guestId: string) => {
    setSelectedIds((prev) =>
      prev.includes(guestId) ? prev.filter((id) => id !== guestId) : [...prev, guestId]
    );
  };

  const handleBulkAssignGroup = async (group: string) => {
    if (!group || selectedRows.length === 0) return;
    setBusy(true);
    try {
      await bulkUpdateGuests(
        activeInvite.id,
        selectedRows.map((r) => r.guest),
        { group }
      );
      onNotify(`Assigned ${selectedRows.length} guest${selectedRows.length === 1 ? '' : 's'} to "${group}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Bulk group update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkSetStatus = async (rsvpStatus: Guest['rsvpStatus']) => {
    if (selectedRows.length === 0) return;
    setBusy(true);
    try {
      await bulkUpdateGuests(
        activeInvite.id,
        selectedRows.map((r) => r.guest),
        { rsvpStatus }
      );
      onNotify(`Updated ${selectedRows.length} guest${selectedRows.length === 1 ? '' : 's'} status.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Bulk status update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkAssignQuestions = async () => {
    if (selectedRows.length === 0) return;
    setBusy(true);
    try {
      await bulkUpdateGuests(
        activeInvite.id,
        selectedRows.map((r) => r.guest),
        { assignedQuestionIds: bulkAssignQIds }
      );
      setBulkQuestionsModalOpen(false);
      onNotify(`Updated assigned RSVP questions for ${selectedRows.length} guest${selectedRows.length === 1 ? '' : 's'}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not assign questions.');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedRows.length === 0) return;
    setBusy(true);
    try {
      await bulkDeleteGuests(
        activeInvite.id,
        selectedRows.map((r) => r.guest)
      );
      setSelectedIds([]);
      setDetailGuestId(null);
      onNotify(`Deleted ${selectedRows.length} selected guest${selectedRows.length === 1 ? '' : 's'}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete selected guests.');
    } finally {
      setBusy(false);
    }
  };

  // ==================== GUEST GROUPS MANAGER ====================

  const persistGroups = async (nextGroups: string[]) => {
    setBusy(true);
    try {
      await updateInvitationGuestSettings(activeInvite.id, { guestGroups: nextGroups });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save guest groups.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newGroupName.trim();
    if (!cleaned) return;
    if (guestGroups.some((g) => g.toLowerCase() === cleaned.toLowerCase())) {
      onNotify('That group name already exists.');
      return;
    }
    const baseGroups =
      activeInvite.guestGroups && activeInvite.guestGroups.length > 0
        ? activeInvite.guestGroups
        : DEFAULT_GUEST_GROUPS;
    await persistGroups([...baseGroups, cleaned]);
    setNewGroupName('');
    onNotify(`Created guest group "${cleaned}".`);
  };

  const handleRenameGroup = async (oldName: string) => {
    const cleaned = editingGroupValue.trim();
    if (!cleaned || cleaned === oldName) {
      setEditingGroupIdx(null);
      return;
    }
    const baseGroups =
      activeInvite.guestGroups && activeInvite.guestGroups.length > 0
        ? [...activeInvite.guestGroups]
        : [...DEFAULT_GUEST_GROUPS];
    const nextGroups = baseGroups.map((g) => (g === oldName ? cleaned : g));
    if (!nextGroups.includes(cleaned)) nextGroups.push(cleaned);
    await persistGroups(nextGroups);

    // Also migrate guests in that group
    const affected = guests.filter((g) => g.group === oldName);
    if (affected.length > 0) {
      await bulkUpdateGuests(activeInvite.id, affected, { group: cleaned });
    }
    setEditingGroupIdx(null);
    onNotify(`Renamed group "${oldName}" to "${cleaned}".`);
  };

  const handleDeleteGroup = async (name: string) => {
    const baseGroups =
      activeInvite.guestGroups && activeInvite.guestGroups.length > 0
        ? activeInvite.guestGroups
        : DEFAULT_GUEST_GROUPS;
    const nextGroups = baseGroups.filter((g) => g !== name);
    await persistGroups(nextGroups.length > 0 ? nextGroups : ['General']);
    onNotify(`Removed group "${name}".`);
  };

  // ==================== CUSTOM RSVP QUESTIONS MANAGER ====================

  const persistQuestions = async (nextQuestions: CustomRsvpQuestion[]) => {
    setBusy(true);
    try {
      await updateInvitationGuestSettings(activeInvite.id, { customQuestions: nextQuestions });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save custom RSVP questions.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newQLabel.trim();
    if (!label) return;
    const parsedOptions =
      newQType === 'multiple_choice'
        ? newQOptionsText
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
            .slice(0, 10)
        : [];
    if (newQType === 'multiple_choice' && parsedOptions.length < 2) {
      onNotify('Provide at least 2 comma-separated choices for a multiple-choice question.');
      return;
    }

    if (editingQuestionId) {
      const next = customQuestions.map((q) =>
        q.id === editingQuestionId
          ? { ...q, label, type: newQType, options: parsedOptions, required: newQRequired }
          : q
      );
      await persistQuestions(next);
      setEditingQuestionId(null);
      onNotify('Updated custom RSVP question.');
    } else {
      const created: CustomRsvpQuestion = {
        id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        label,
        type: newQType,
        options: parsedOptions,
        required: newQRequired,
      };
      await persistQuestions([...customQuestions, created]);
      onNotify('Added custom RSVP question. Assign it to guests below!');
    }
    setNewQLabel('');
    setNewQRequired(false);
  };

  const handleDeleteQuestion = async (qId: string) => {
    const next = customQuestions.filter((q) => q.id !== qId);
    await persistQuestions(next);
    onNotify('Deleted custom RSVP question.');
  };

  const handleAssignQuestionToAllGuests = async (qId: string) => {
    if (guests.length === 0) {
      onNotify('Add guests first to assign questions.');
      return;
    }
    setBusy(true);
    try {
      // Update every guest to include this question ID
      await Promise.all(
        guests.map((g) => {
          const existing = g.assignedQuestionIds || [];
          if (existing.includes(qId)) return Promise.resolve();
          return updateGuestRecord(
            activeInvite.id,
            g.id,
            { assignedQuestionIds: [...existing, qId] },
            g.inviteToken
          );
        })
      );
      onNotify(`Assigned question to all ${guests.length} guests.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not assign question to guests.');
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePublish = async () => {
    setBusy(true);
    try {
      const next = await togglePublishInvitation(activeInvite, userId);
      onNotify(
        next === 'published'
          ? `Published live at /invite/${activeInvite.slug}`
          : 'Invitation moved back to draft.'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update publishing status.');
    } finally {
      setBusy(false);
    }
  };

  const allFilteredSelected =
    filteredRows.length > 0 && filteredRows.every((r) => selectedIds.includes(r.guest.id));

  const statusFilterLabel =
    statusFilter === 'all'
      ? `All ${statusCounts.all}`
      : statusFilter === 'accepted'
        ? `Attending ${statusCounts.accepted}`
        : statusFilter === 'pending'
          ? `Pending ${statusCounts.pending}`
          : `Declined ${statusCounts.declined}`;

  return (
    <div className="flex-1 text-stone-900 flex flex-col min-h-[calc(100vh-64px)]">
      {/* ==================== INVITATION HEADER BANNER ==================== */}
      <div className="relative bg-[#FFFDF9] border-b border-[#E6DED4]">
        {/* Atmospheric soft right-side invitation thumbnail */}
        {bannerImage && (
          <div className="absolute inset-y-0 right-0 w-1/2 sm:w-2/5 overflow-hidden pointer-events-none">
            <img
              src={bannerImage}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-22"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, #FFFDF9 0%, rgba(255,253,249,0.88) 44%, rgba(255,253,249,0.45) 100%)',
              }}
            />
          </div>
        )}

        <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 h-16 sm:h-[70px] flex items-center justify-between gap-4">
          {/* Left: Current Invitation Name + Live Status Indicator */}
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-lg sm:text-xl font-semibold text-stone-900 truncate">
              {activeInvite.brideName} &amp; {activeInvite.groomName}
            </h1>
            <span
              title={activeInvite.status === 'published' ? 'Published Live' : 'Draft'}
              className="inline-flex items-center gap-1.5 text-xs shrink-0"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  activeInvite.status === 'published'
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
                }`}
              />
              <span className="hidden sm:inline text-[11px] font-medium text-stone-500">
                {activeInvite.status === 'published' ? 'Published' : 'Draft'}
              </span>
            </span>
          </div>

          {/* Right: Edit Button + Select Invitation Dropdown */}
          <div className="flex items-center gap-2 shrink-0" ref={headerRef}>
            <div className="inline-flex items-center rounded-full bg-[#F7F3EC] border border-[#E6DED4] p-0.5 text-xs text-stone-800">
              <Link
                to={`/editor/${activeInvite.id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-[#EFE8DE] transition-colors font-medium"
              >
                <Pencil className="w-3.5 h-3.5 text-[#8C3D4B]" />
                <span>Edit</span>
              </Link>

              <span className="w-px h-4 bg-[#DED5C9]" aria-hidden="true" />

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setInvitePickerOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-[#EFE8DE] transition-colors font-medium cursor-pointer"
                >
                  <span>Select Invitation</span>
                  <ArrowUpDown className="w-3 h-3 text-stone-500" />
                </button>

                <AnimatePresence>
                  {invitePickerOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-72 rounded-xl bg-[#FFFDF9] border border-[#E6DED4] shadow-xl py-1.5 z-50"
                    >
                      <p className="px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                        Switch Wedding Invitation ({invitations.length})
                      </p>
                      <div className="max-h-64 overflow-y-auto">
                        {invitations.map((inv) => {
                          const selected = inv.id === activeInvite.id;
                          return (
                            <button
                              key={inv.id}
                              type="button"
                              onClick={() => {
                                onSelectInvite(inv.id);
                                setInvitePickerOpen(false);
                              }}
                              className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#8C3D4B]/10 text-stone-900'
                                  : 'text-stone-700 hover:bg-[#F5EFE6]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="font-medium truncate">
                                  {inv.brideName} &amp; {inv.groomName}
                                </p>
                                <p className="text-[11px] text-stone-500 truncate mt-0.5">
                                  /invite/{inv.slug} · {inv.status === 'published' ? 'Published' : 'Draft'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    inv.status === 'published' ? 'bg-emerald-500' : 'bg-amber-500'
                                  }`}
                                />
                                {selected && <Check className="w-3.5 h-3.5 text-[#8C3D4B]" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== THREE INTERNAL HORIZONTAL TABS (LIST | OVERVIEW | WISHES) ==================== */}
      <div className="bg-[#FFFDF9] border-b border-[#E6DED4]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 grid grid-cols-3">
          {(
            [
              { id: 'list' as const, label: 'List' },
              { id: 'overview' as const, label: 'Overview' },
              { id: 'wishes' as const, label: 'Wishes' },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative py-3.5 text-sm font-medium text-center transition-colors cursor-pointer ${
                  active ? 'text-[#8C3D4B] font-semibold' : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {t.label}
                  {t.id === 'wishes' && wishes.length > 0 && (
                    <span className="text-[11px] text-stone-500 tabular-nums">
                      ({wishes.length})
                    </span>
                  )}
                </span>
                {active && (
                  <motion.span
                    layoutId="guest-internal-tab-underline"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-[2.5px] rounded-full bg-[#8C3D4B]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================== SUBTITLE CAPTION + WORKSPACE CONTENT ==================== */}
      <div className="max-w-[1160px] w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        <p className="text-center text-xs text-stone-500 mb-5">
          {activeTab === 'list'
            ? "Personalized invites with each guest's name and link"
            : activeTab === 'overview'
              ? 'Views, the shared link, and tools'
              : 'Wishes guests left through your invitation'}
        </p>

        {/* ==================== TAB 1: LIST ==================== */}
        {activeTab === 'list' && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] overflow-visible">
              {/* Top Controls Area */}
              <div className="p-4 space-y-3 border-b border-[#EAE2D7]">
                {/* Row 1: Search Input + "+ Add Guest" Action */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by name, phone, email, or group..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-[#DED5C9] text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B] focus:ring-2 focus:ring-[#8C3D4B]/15 transition-colors"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={openAddGuestModal}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#8C3D4B] hover:bg-[#76303D] text-white transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Add Guest
                  </button>
                </div>

                {/* Row 2: Status Filter + Group Filter + Sort + Tools Button */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Status Filter Button */}
                    <div className="relative" ref={filterRef}>
                      <button
                        type="button"
                        onClick={() => setStatusMenuOpen((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <span>{statusFilterLabel}</span>
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>

                      <AnimatePresence>
                        {statusMenuOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 4 }}
                            className="absolute left-0 mt-1.5 w-44 rounded-xl bg-[#FFFDF9] border border-[#E6DED4] shadow-xl py-1 z-40"
                          >
                            {(
                              [
                                { id: 'all', label: 'All Guests', count: statusCounts.all, dot: 'bg-stone-400' },
                                { id: 'accepted', label: 'Attending', count: statusCounts.accepted, dot: 'bg-emerald-500' },
                                { id: 'pending', label: 'Pending', count: statusCounts.pending, dot: 'bg-amber-500' },
                                { id: 'declined', label: 'Declined', count: statusCounts.declined, dot: 'bg-rose-500' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  setStatusFilter(opt.id);
                                  setStatusMenuOpen(false);
                                }}
                                className={`w-full px-3 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer ${
                                  statusFilter === opt.id
                                    ? 'bg-[#8C3D4B]/10 text-[#8C3D4B] font-semibold'
                                    : 'text-stone-700 hover:bg-[#F5EFE6]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-2">
                                  <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                                  {opt.label}
                                </span>
                                <span className="tabular-nums text-stone-500">{opt.count}</span>
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Group Filter */}
                    <select
                      value={groupFilter}
                      onChange={(e) => setGroupFilter(e.target.value)}
                      aria-label="Filter by guest group"
                      className="px-3 py-1.5 rounded-lg bg-[#F7F3EC] border border-[#E6DED4] text-xs text-stone-800 focus:outline-none focus:border-[#8C3D4B] cursor-pointer"
                    >
                      <option value="all">All Groups</option>
                      {guestGroups.map((grp) => (
                        <option key={grp} value={grp}>
                          {grp}
                        </option>
                      ))}
                    </select>

                    {/* Sort Guests */}
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F7F3EC] border border-[#E6DED4] text-xs text-stone-700">
                      <SlidersHorizontal className="w-3 h-3 text-stone-500" />
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortKey)}
                        aria-label="Sort guests"
                        className="bg-transparent text-xs text-stone-800 focus:outline-none cursor-pointer"
                      >
                        <option value="newest" className="bg-white text-stone-900">Sort: Recent Activity</option>
                        <option value="name_asc" className="bg-white text-stone-900">Sort: Name A–Z</option>
                        <option value="status" className="bg-white text-stone-900">Sort: RSVP Status</option>
                        <option value="views_desc" className="bg-white text-stone-900">Sort: Most Views</option>
                        <option value="attendees_desc" className="bg-white text-stone-900">Sort: Most Attendees</option>
                      </select>
                    </div>
                  </div>

                  {/* Right: Tools Dropdown Button */}
                  <div className="relative" ref={toolsRef}>
                    <button
                      type="button"
                      onClick={() => setToolsMenuOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F7F3EC] hover:bg-[#EFE8DE] border border-[#E6DED4] text-xs font-medium text-stone-800 transition-colors cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5 text-stone-500" />
                      <span>Tools</span>
                      <ChevronDown className="w-3 h-3 text-stone-500" />
                    </button>

                    <AnimatePresence>
                      {toolsMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.97 }}
                          transition={{ duration: 0.14 }}
                          className="absolute right-0 mt-1.5 w-60 rounded-xl bg-[#FFFDF9] border border-[#E6DED4] shadow-xl py-1.5 z-40"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setToolsMenuOpen(false);
                              setMultiAddOpen(true);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs text-stone-800 hover:bg-[#F5EFE6] flex items-center gap-2.5 cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5 text-[#8C3D4B]" />
                            Add Multiple Guests
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setToolsMenuOpen(false);
                              setImportCsvOpen(true);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs text-stone-800 hover:bg-[#F5EFE6] flex items-center gap-2.5 cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5 text-sky-700" />
                            Import CSV File
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setToolsMenuOpen(false);
                              handleExportCsv(enrichedGuests, 'guest-list');
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs text-stone-800 hover:bg-[#F5EFE6] flex items-center gap-2.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-emerald-700" />
                            Export Guest List (CSV)
                          </button>
                          <div className="my-1 border-t border-[#EAE2D7]" />
                          <button
                            type="button"
                            onClick={() => {
                              setToolsMenuOpen(false);
                              setGroupsModalOpen(true);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs text-stone-800 hover:bg-[#F5EFE6] flex items-center gap-2.5 cursor-pointer"
                          >
                            <FolderPlus className="w-3.5 h-3.5 text-amber-700" />
                            Manage Guest Groups ({guestGroups.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setToolsMenuOpen(false);
                              setQuestionsModalOpen(true);
                            }}
                            className="w-full px-3.5 py-2.5 text-left text-xs text-stone-800 hover:bg-[#F5EFE6] flex items-center gap-2.5 cursor-pointer"
                          >
                            <HelpCircle className="w-3.5 h-3.5 text-[#8C3D4B]" />
                            Custom RSVP Questions ({customQuestions.length})
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* Bulk Management Toolbar */}
              <AnimatePresence>
                {selectedIds.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden border-b border-[#8C3D4B]/20 bg-[#8C3D4B]/6"
                  >
                    <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#8C3D4B] tabular-nums">
                          {selectedIds.length} selected
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedIds([])}
                          className="text-stone-600 hover:text-stone-900 underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              handleBulkAssignGroup(e.target.value);
                              e.target.value = '';
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-800 cursor-pointer"
                        >
                          <option value="" disabled>Assign Group...</option>
                          {guestGroups.map((g) => (
                            <option key={g} value={g}>{g}</option>
                          ))}
                        </select>

                        <select
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              handleBulkSetStatus(e.target.value as Guest['rsvpStatus']);
                              e.target.value = '';
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-800 cursor-pointer"
                        >
                          <option value="" disabled>Set RSVP...</option>
                          <option value="accepted">Mark Attending</option>
                          <option value="pending">Mark Pending</option>
                          <option value="declined">Mark Declined</option>
                        </select>

                        {customQuestions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setBulkAssignQIds(customQuestions.map((q) => q.id));
                              setBulkQuestionsModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F5EFE6] border border-[#DED5C9] text-stone-800 cursor-pointer"
                          >
                            <HelpCircle className="w-3.5 h-3.5 text-[#8C3D4B]" />
                            Assign Questions
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleExportCsv(selectedRows, 'selected-guests')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F5EFE6] border border-[#DED5C9] text-stone-800 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Export
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleBulkDelete}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Guest Table */}
              {filteredRows.length === 0 ? (
                <div className="py-16 px-6 text-center">
                  <div className="w-11 h-11 mx-auto rounded-full bg-[#F7F3EC] border border-[#E6DED4] flex items-center justify-center mb-3.5">
                    <Users className="w-5 h-5 text-stone-400" />
                  </div>
                  <p className="text-sm font-medium text-stone-900 mb-1">
                    {guests.length === 0 ? 'No guests added yet' : 'No guests match your filter'}
                  </p>
                  <p className="text-xs text-stone-500 max-w-sm mx-auto mb-5">
                    {guests.length === 0
                      ? 'Add guests individually, batch-add multiple guests, or import a CSV to generate personalised wedding invitation links.'
                      : 'Try clearing your search or switching the RSVP status or group filter.'}
                  </p>
                  {guests.length === 0 && (
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={openAddGuestModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-white text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add First Guest
                      </button>
                      <button
                        type="button"
                        onClick={() => setImportCsvOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F7F3EC] hover:bg-[#EFE8DE] border border-[#E6DED4] text-stone-800 text-xs font-medium cursor-pointer transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Import CSV
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F7F3EC] border-b border-[#EAE2D7] text-[11px] font-semibold text-stone-600 uppercase tracking-wider">
                        <th className="py-3 pl-4 pr-2 w-10">
                          <input
                            type="checkbox"
                            checked={allFilteredSelected}
                            onChange={toggleSelectAllFiltered}
                            aria-label="Select all guests"
                            className="w-4 h-4 rounded border-[#CFC4B5] bg-white accent-[#8C3D4B] cursor-pointer"
                          />
                        </th>
                        <th className="py-3 px-3">Guest</th>
                        <th className="py-3 px-3 hidden md:table-cell">Contact</th>
                        <th className="py-3 px-3 hidden sm:table-cell">Group</th>
                        <th className="py-3 px-3">RSVP</th>
                        <th className="py-3 px-3 text-center hidden lg:table-cell">Views</th>
                        <th className="py-3 px-3 text-right hidden sm:table-cell">Time</th>
                        <th className="py-3 pl-2 pr-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE8DE] text-xs">
                      {filteredRows.map((row, idx) => {
                        const { guest, effectiveStatus, effectiveAttendees, viewCount, lastActivitySec } = row;
                        const checked = selectedIds.includes(guest.id);
                        const timeObj = formatStackedTime(lastActivitySec);
                        return (
                          <tr
                            key={guest.id}
                            onClick={() => setDetailGuestId(guest.id)}
                            className={`transition-colors cursor-pointer ${
                              checked ? 'bg-[#8C3D4B]/7' : 'hover:bg-[#F7F3EC]/75'
                            }`}
                          >
                            <td
                              className="py-3.5 pl-4 pr-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleRowSelection(guest.id)}
                                aria-label={`Select ${guest.name}`}
                                className="w-4 h-4 rounded border-[#CFC4B5] bg-white accent-[#8C3D4B] cursor-pointer"
                              />
                            </td>

                            <td className="py-3.5 px-3">
                              <div className="flex items-baseline gap-2 flex-wrap">
                                <span className="text-[11px] text-stone-400 tabular-nums w-4">
                                  {idx + 1}
                                </span>
                                <span className="font-medium text-stone-900 text-sm">
                                  {guest.name}
                                </span>
                                <span className="text-[11px] font-mono text-stone-400 hidden sm:inline">
                                  {slugPreview(guest.name)}
                                </span>
                              </div>
                              {guest.personalGreeting && (
                                <p className="text-[11px] text-stone-500 truncate max-w-xs pl-6 mt-0.5 italic">
                                  &ldquo;{guest.personalGreeting}&rdquo;
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-3 hidden md:table-cell">
                              <p className="text-stone-700 truncate max-w-[170px]">
                                {guest.phone || '—'}
                              </p>
                              {guest.email && (
                                <p className="text-[11px] text-stone-500 truncate max-w-[170px]">
                                  {guest.email}
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-3 hidden sm:table-cell">
                              <span className="text-xs text-stone-600 whitespace-nowrap">
                                {guest.group || 'General'}
                              </span>
                            </td>

                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-1.5 font-medium">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    effectiveStatus === 'accepted'
                                      ? 'bg-emerald-500'
                                      : effectiveStatus === 'declined'
                                        ? 'bg-rose-500'
                                        : 'bg-amber-500'
                                  }`}
                                />
                                <span
                                  className={
                                    effectiveStatus === 'accepted'
                                      ? 'text-emerald-700'
                                      : effectiveStatus === 'declined'
                                        ? 'text-rose-700'
                                        : 'text-amber-700'
                                  }
                                >
                                  {effectiveStatus === 'accepted'
                                    ? 'Attending'
                                    : effectiveStatus === 'declined'
                                      ? 'Declined'
                                      : 'Pending'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-0.5 tabular-nums">
                                <Users className="w-3 h-3 text-stone-400" />
                                <span>
                                  {effectiveStatus === 'accepted' ? effectiveAttendees : 0}/{row.maxGuests}
                                </span>
                                {viewCount > 0 && (
                                  <span
                                    title={`Opened ${viewCount} time${viewCount === 1 ? '' : 's'}`}
                                    className="w-1.5 h-1.5 rounded-full bg-sky-500"
                                  />
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 text-center hidden lg:table-cell">
                              <span className="inline-flex items-center gap-1 text-stone-700 tabular-nums">
                                <Eye className="w-3.5 h-3.5 text-stone-400" />
                                {viewCount}
                              </span>
                            </td>

                            <td className="py-3.5 px-3 text-right hidden sm:table-cell tabular-nums">
                              <p className="text-stone-700">{timeObj.time}</p>
                              <p className="text-[11px] text-stone-400">{timeObj.date}</p>
                            </td>

                            <td
                              className="py-3.5 pl-2 pr-4 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleCopyGuestLink(guest)}
                                  title="Copy personal invitation link"
                                  className="p-2 rounded-lg bg-[#8C3D4B]/10 border border-[#8C3D4B]/25 text-[#8C3D4B] hover:bg-[#8C3D4B] hover:text-white transition-colors cursor-pointer"
                                >
                                  {copiedId === guest.id ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleWhatsAppGuest(guest)}
                                  title="Share via WhatsApp"
                                  className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-colors cursor-pointer"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditGuestModal(guest)}
                                  title="Edit guest"
                                  className="p-2 rounded-lg bg-[#F7F3EC] border border-[#E6DED4] text-stone-600 hover:text-stone-900 hover:bg-[#EFE8DE] transition-colors cursor-pointer hidden sm:inline-flex"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Walk-in / General Link RSVPs (responses without a personal guest token) */}
            {walkInRsvps.length > 0 && (
              <div className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#EAE2D7] flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold text-stone-900">
                      Open-Link RSVP Responses ({walkInRsvps.length})
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      Guests who RSVP&apos;d directly through your general invitation link
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#F7F3EC] border-b border-[#EAE2D7] text-[11px] font-semibold text-stone-600 uppercase tracking-wider">
                        <th className="py-2.5 px-4">Guest Name</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Attendees</th>
                        <th className="py-2.5 px-3">Details &amp; Private Message</th>
                        <th className="py-2.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE8DE]">
                      {walkInRsvps.map((r) => (
                        <tr key={r.id} className="hover:bg-[#F7F3EC]/75">
                          <td className="py-3 px-4">
                            <p className="font-medium text-stone-900">{r.guestName}</p>
                            {r.phone && <p className="text-[11px] text-stone-500">{r.phone}</p>}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${
                                r.attendance === 'accepted' ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  r.attendance === 'accepted' ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              {r.attendance === 'accepted' ? 'Attending' : 'Declined'}
                            </span>
                          </td>
                          <td className="py-3 px-3 tabular-nums text-stone-800">{r.guestCount}</td>
                          <td className="py-3 px-3 text-stone-600 max-w-md">
                            {r.additionalGuestNames && r.additionalGuestNames.length > 0 && (
                              <p className="text-[11px] text-stone-700">
                                + {r.additionalGuestNames.join(', ')}
                              </p>
                            )}
                            {r.dietaryNotes && <p className="text-[11px]">Dietary: {r.dietaryNotes}</p>}
                            {r.privateMessage && (
                              <p className="text-[11px] text-[#8C3D4B] inline-flex items-center gap-1 mt-0.5">
                                <Lock className="w-3 h-3 shrink-0" />
                                {r.privateMessage}
                              </p>
                            )}
                            {r.customAnswers && r.customAnswers.length > 0 && (
                              <p className="text-[11px] text-stone-500 mt-0.5">
                                {r.customAnswers.map((a) => `${a.questionLabel}: ${a.answer}`).join(' · ')}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => deleteRsvpResponse(activeInvite.id, r.id)}
                              title="Delete RSVP"
                              className="p-1.5 text-stone-400 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: OVERVIEW ==================== */}
        {activeTab === 'overview' && (
          <GuestOverviewTab
            invitation={activeInvite}
            enrichedGuests={enrichedGuests}
            walkInRsvps={walkInRsvps}
            views={views}
            generalInviteUrl={generalInviteUrl}
            onCopyGeneralUrl={() => {
              navigator.clipboard?.writeText(generalInviteUrl).catch(() => {});
              onNotify('General invitation URL copied!');
            }}
            onTogglePublish={handleTogglePublish}
            publishingBusy={busy}
          />
        )}

        {/* ==================== TAB 3: WISHES ==================== */}
        {activeTab === 'wishes' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <p className="text-sm font-semibold text-stone-900 tabular-nums">
                  {wishes.length} {wishes.length === 1 ? 'wish' : 'wishes'}
                </p>
                <span className="text-[11px] text-stone-500">
                  · Public wedding guestbook (private RSVP messages stay hidden inside guest details)
                </span>
              </div>

              {wishes.length > 0 && (
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={wishSearch}
                    onChange={(e) => setWishSearch(e.target.value)}
                    placeholder="Search wishes..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#DED5C9] text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                  />
                </div>
              )}
            </div>

            {wishes.length === 0 ? (
              <div className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] py-20 px-6 text-center">
                <div className="w-12 h-12 mx-auto rounded-full bg-[#8C3D4B]/10 border border-[#8C3D4B]/20 flex items-center justify-center mb-4">
                  <Heart className="w-5 h-5 text-[#8C3D4B]" />
                </div>
                <p className="text-base font-medium text-stone-900 mb-1.5">No wishes yet</p>
                <p className="text-xs text-stone-500 max-w-xs mx-auto">
                  Guests will leave wishes through your invitation
                </p>
              </div>
            ) : filteredWishes.length === 0 ? (
              <div className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] py-12 text-center text-xs text-stone-500">
                No wishes match &ldquo;{wishSearch}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredWishes.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-xl bg-[#FFFDF9] border border-[#E6DED4] p-5 flex flex-col justify-between gap-3 hover:border-[#D4C7B8] transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-stone-900 truncate">{w.authorName}</p>
                            {w.relationship && (
                              <span className="text-[11px] text-stone-500">
                                · {w.relationship}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                            {formatWishDateTime(w.createdAt)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={async () => {
                            await deleteWish(activeInvite.id, w.id);
                            onNotify('Wish removed from guestbook.');
                          }}
                          title="Delete wish"
                          aria-label={`Delete wish from ${w.authorName}`}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                        {w.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================== INDIVIDUAL GUEST DETAIL SIDE PANEL ==================== */}
      <AnimatePresence>
        {activeDetailRow && (
          <GuestDetailDrawer
            row={activeDetailRow}
            invitation={activeInvite}
            personalUrl={getPublicUrl(activeInvite.slug, activeDetailRow.guest.inviteToken)}
            customQuestions={customQuestions}
            onClose={() => setDetailGuestId(null)}
            onEdit={(g) => openEditGuestModal(g)}
            onDelete={(g) => handleDeleteGuest(g)}
            onCopyLink={handleCopyGuestLink}
            onWhatsAppShare={handleWhatsAppGuest}
            onQuickStatusChange={handleQuickStatusChange}
          />
        )}
      </AnimatePresence>

      {/* ==================== MODAL 1: ADD / EDIT GUEST ==================== */}
      <AnimatePresence>
        {guestFormOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setGuestFormOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-[#FFFDF9] border border-[#E6DED4] text-stone-900 shadow-xl max-h-[90vh] flex flex-col overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-[#EAE2D7] flex items-center justify-between">
                <h2 className="text-base font-semibold text-stone-900">
                  {editingGuest ? `Edit Guest — ${editingGuest.name}` : 'Add Wedding Guest'}
                </h2>
                <button
                  type="button"
                  onClick={() => setGuestFormOpen(false)}
                  className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-[#F5EFE6] rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveGuestForm} className="p-6 space-y-4 overflow-y-auto">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="Dr. Rajesh & Meera Kapoor"
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C9] text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1.5">Phone / WhatsApp</label>
                    <input
                      type="tel"
                      value={formState.phone}
                      onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C9] text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1.5">Email</label>
                    <input
                      type="email"
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      placeholder="guest@example.com"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C9] text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1.5">Guest Group</label>
                    <select
                      value={formState.group}
                      onChange={(e) => setFormState({ ...formState, group: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C9] text-sm text-stone-900 focus:outline-none focus:border-[#8C3D4B]"
                    >
                      {guestGroups.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1.5">
                      Maximum Accompanying Guests
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={formState.maxGuests}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          maxGuests: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C9] text-sm text-stone-900 tabular-nums focus:outline-none focus:border-[#8C3D4B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Personal Greeting (Shown on their invitation)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={formState.personalGreeting}
                    onChange={(e) => setFormState({ ...formState, personalGreeting: e.target.value })}
                    placeholder="We would be truly honored to celebrate our special day with your family!"
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C9] text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Private Notes (Visible only to you)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={formState.notes}
                    onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                    placeholder="Table preference, hotel info, airport pickup notes..."
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#DED5C9] text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B] resize-none"
                  />
                </div>

                {customQuestions.length > 0 && (
                  <div className="pt-1">
                    <label className="block text-xs font-medium text-stone-700 mb-2">
                      Assigned Custom RSVP Questions
                    </label>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {customQuestions.map((q) => {
                        const checked = formState.assignedQuestionIds.includes(q.id);
                        return (
                          <label
                            key={q.id}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F7F3EC] border border-[#E6DED4] text-xs text-stone-800 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setFormState((prev) => ({
                                  ...prev,
                                  assignedQuestionIds: checked
                                    ? prev.assignedQuestionIds.filter((id) => id !== q.id)
                                    : [...prev.assignedQuestionIds, q.id],
                                }))
                              }
                              className="accent-[#8C3D4B]"
                            />
                            <span className="truncate flex-1">{q.label}</span>
                            <span className="text-[10px] text-stone-500 uppercase">{q.type.replace('_', '/')}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setGuestFormOpen(false)}
                    className="px-4 py-2 rounded-lg bg-[#F7F3EC] hover:bg-[#EFE8DE] border border-[#E6DED4] text-xs font-medium text-stone-700 cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2 rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-xs font-semibold text-white cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {busy ? 'Saving...' : editingGuest ? 'Save Changes' : 'Save & Generate Personal Link'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== MODAL 2: ADD MULTIPLE GUESTS ==================== */}
      <AnimatePresence>
        {multiAddOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setMultiAddOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl rounded-2xl bg-[#FFFDF9] border border-[#E6DED4] text-stone-900 shadow-xl max-h-[88vh] flex flex-col overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-[#EAE2D7] flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-stone-900">Add Multiple Guests</h2>
                  <p className="text-xs text-stone-500">
                    Each guest automatically receives their own personalised wedding invitation link.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMultiAddOpen(false)}
                  className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-[#F5EFE6] rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-2.5 flex-1">
                <div className="hidden sm:grid grid-cols-12 gap-2 px-1 text-[11px] font-medium text-stone-500">
                  <span className="col-span-3">Full Name *</span>
                  <span className="col-span-2">Phone</span>
                  <span className="col-span-2">Email</span>
                  <span className="col-span-2">Group</span>
                  <span className="col-span-1">Max</span>
                  <span className="col-span-2">Greeting</span>
                </div>

                {multiRows.map((row, idx) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 sm:p-1 rounded-xl bg-[#F7F3EC] sm:bg-transparent border border-[#E6DED4] sm:border-0"
                  >
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        setMultiRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                        )
                      }
                      placeholder={`Guest ${idx + 1} name`}
                      className="sm:col-span-3 px-3 py-2 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                    />
                    <input
                      type="tel"
                      value={row.phone}
                      onChange={(e) =>
                        setMultiRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, phone: e.target.value } : r))
                        )
                      }
                      placeholder="Phone"
                      className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                    />
                    <input
                      type="email"
                      value={row.email}
                      onChange={(e) =>
                        setMultiRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, email: e.target.value } : r))
                        )
                      }
                      placeholder="Email"
                      className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                    />
                    <select
                      value={row.group}
                      onChange={(e) =>
                        setMultiRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, group: e.target.value } : r))
                        )
                      }
                      className="sm:col-span-2 px-2 py-2 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-900 focus:outline-none focus:border-[#8C3D4B]"
                    >
                      {guestGroups.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={row.maxGuests}
                      onChange={(e) =>
                        setMultiRows((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? { ...r, maxGuests: Math.max(1, Math.min(20, Number(e.target.value) || 1)) }
                              : r
                          )
                        )
                      }
                      className="sm:col-span-1 px-2 py-2 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-900 tabular-nums focus:outline-none focus:border-[#8C3D4B]"
                    />
                    <div className="sm:col-span-2 flex items-center gap-1">
                      <input
                        type="text"
                        value={row.personalGreeting}
                        onChange={(e) =>
                          setMultiRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, personalGreeting: e.target.value } : r
                            )
                          )
                        }
                        placeholder="Optional greeting"
                        className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                      />
                      {multiRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setMultiRows((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-stone-400 hover:text-rose-700 cursor-pointer"
                          aria-label="Remove row"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setMultiRows((prev) => [
                      ...prev,
                      {
                        id: `r_${Date.now()}_${prev.length}`,
                        name: '',
                        phone: '',
                        email: '',
                        group: guestGroups[0] || 'Friends',
                        maxGuests: 2,
                        personalGreeting: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C3D4B] hover:text-[#76303D] pt-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Another Row
                </button>
              </div>

              <div className="px-6 py-4 border-t border-[#EAE2D7] flex items-center justify-between gap-3">
                <span className="text-xs text-stone-500 tabular-nums">
                  {multiRows.filter((r) => r.name.trim()).length} ready to add
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMultiAddOpen(false)}
                    className="px-4 py-2 rounded-lg bg-[#F7F3EC] hover:bg-[#EFE8DE] border border-[#E6DED4] text-xs font-medium text-stone-700 cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveMultiGuests}
                    className="px-5 py-2 rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-xs font-semibold text-white cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {busy ? 'Adding Guests...' : 'Add All Guests'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== MODAL 3: IMPORT CSV ==================== */}
      <AnimatePresence>
        {importCsvOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setImportCsvOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-[#FFFDF9] border border-[#E6DED4] text-stone-900 shadow-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-stone-900">Import Guests from CSV</h2>
                <button
                  type="button"
                  onClick={() => setImportCsvOpen(false)}
                  className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-[#F5EFE6] rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Upload a <span className="font-mono text-stone-900">.csv</span> file or paste one guest per line:
                <br />
                <span className="font-mono text-stone-700">
                  Name, Phone, Email, Group, Max Guests, Personal Greeting, Notes
                </span>
                <br />
                Only the guest&apos;s name is required.
              </p>

              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleCsvFileUpload}
                className="block w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border file:border-[#DED5C9] file:bg-[#F7F3EC] file:text-stone-800 file:text-xs file:font-medium hover:file:bg-[#EFE8DE] cursor-pointer"
              />

              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={`Ananya Rao, +919876543210, ananya@example.com, Bride's Family, 3, Can't wait to celebrate with you!\nVikram Mehta, +919988776655, , Friends, 2\nSarah & James Collins`}
                className="w-full p-3 rounded-xl bg-white border border-[#DED5C9] text-xs font-mono text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
              />

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-stone-500 tabular-nums">
                  {parsedCsvRows.length} valid guest{parsedCsvRows.length === 1 ? '' : 's'} detected
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setImportCsvOpen(false)}
                    className="px-4 py-2 rounded-lg bg-[#F7F3EC] hover:bg-[#EFE8DE] border border-[#E6DED4] text-xs font-medium text-stone-700 cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy || parsedCsvRows.length === 0}
                    onClick={handleImportCsv}
                    className="px-5 py-2 rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-xs font-semibold text-white cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {busy ? 'Importing...' : `Import ${parsedCsvRows.length || ''} Guests`}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== MODAL 4: MANAGE GUEST GROUPS ==================== */}
      <AnimatePresence>
        {groupsModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setGroupsModalOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[#FFFDF9] border border-[#E6DED4] text-stone-900 shadow-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-stone-900">Manage Guest Groups</h2>
                  <p className="text-xs text-stone-500">Create, rename, or remove guest categories.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setGroupsModalOpen(false)}
                  className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-[#F5EFE6] rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddGroup} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="New group name (e.g. College Friends)"
                  className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                />
                <button
                  type="submit"
                  disabled={busy || !newGroupName.trim()}
                  className="px-3.5 py-2 rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-xs font-semibold text-white cursor-pointer disabled:opacity-50 transition-colors"
                >
                  Add
                </button>
              </form>

              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {guestGroups.map((grp, idx) => {
                  const countInGroup = guests.filter((g) => g.group === grp).length;
                  const isEditing = editingGroupIdx === idx;
                  return (
                    <div
                      key={grp}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F7F3EC] border border-[#E6DED4] text-xs"
                    >
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            type="text"
                            value={editingGroupValue}
                            onChange={(e) => setEditingGroupValue(e.target.value)}
                            className="flex-1 px-2 py-1 rounded bg-white border border-[#8C3D4B] text-xs text-stone-900 focus:outline-none"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameGroup(grp)}
                            className="px-2 py-1 rounded bg-[#8C3D4B] text-white text-[11px] font-medium cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-stone-800 font-medium truncate">{grp}</span>
                            <span className="text-[11px] text-stone-500 tabular-nums">
                              ({countInGroup})
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGroupIdx(idx);
                                setEditingGroupValue(grp);
                              }}
                              title="Rename group"
                              className="p-1.5 text-stone-500 hover:text-stone-900 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteGroup(grp)}
                              title="Delete group"
                              className="p-1.5 text-stone-500 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== MODAL 5: CUSTOM RSVP QUESTIONS ==================== */}
      <AnimatePresence>
        {questionsModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setQuestionsModalOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl bg-[#FFFDF9] border border-[#E6DED4] text-stone-900 shadow-xl max-h-[88vh] flex flex-col overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-[#EAE2D7] flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-stone-900">Custom RSVP Questions</h2>
                  <p className="text-xs text-stone-500">
                    Create custom yes/no, multiple-choice, or text questions and assign them to guests.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQuestionsModalOpen(false)}
                  className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-[#F5EFE6] rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-5 flex-1">
                {/* Quick Presets */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-stone-500">Quick-add templates:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUESTION_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setEditingQuestionId(null);
                          setNewQLabel(p.label);
                          setNewQType(p.type);
                          if (p.options.length > 0) setNewQOptionsText(p.options.join(', '));
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#F7F3EC] hover:bg-[#EFE8DE] border border-[#E6DED4] text-[11px] text-stone-700 cursor-pointer transition-colors"
                      >
                        + {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Add / Edit Question Form */}
                <form
                  onSubmit={handleSaveQuestion}
                  className="rounded-xl bg-[#F7F3EC] border border-[#E6DED4] p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-stone-600 mb-1">Question Prompt *</label>
                      <input
                        type="text"
                        required
                        value={newQLabel}
                        onChange={(e) => setNewQLabel(e.target.value)}
                        placeholder="e.g. Do you need airport shuttle transportation?"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-stone-600 mb-1">Answer Type</label>
                      <select
                        value={newQType}
                        onChange={(e) => setNewQType(e.target.value as CustomQuestionType)}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-900 focus:outline-none focus:border-[#8C3D4B]"
                      >
                        <option value="yes_no">Yes / No</option>
                        <option value="multiple_choice">Multiple Choice</option>
                        <option value="text">Free Text</option>
                      </select>
                    </div>
                  </div>

                  {newQType === 'multiple_choice' && (
                    <div>
                      <label className="block text-[11px] font-medium text-stone-600 mb-1">
                        Choices (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={newQOptionsText}
                        onChange={(e) => setNewQOptionsText(e.target.value)}
                        placeholder="Vegetarian, Non-Vegetarian, Vegan"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B]"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <label className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newQRequired}
                        onChange={(e) => setNewQRequired(e.target.checked)}
                        className="accent-[#8C3D4B]"
                      />
                      Required question
                    </label>
                    <div className="flex items-center gap-2">
                      {editingQuestionId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestionId(null);
                            setNewQLabel('');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white border border-[#DED5C9] text-xs text-stone-700 cursor-pointer"
                        >
                          Cancel Edit
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={busy || !newQLabel.trim()}
                        className="px-4 py-1.5 rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-xs font-semibold text-white cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        {editingQuestionId ? 'Update Question' : 'Add Question'}
                      </button>
                    </div>
                  </div>
                </form>

                {/* Saved Questions List */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-stone-700">
                    Active Questions ({customQuestions.length})
                  </p>
                  {customQuestions.length === 0 ? (
                    <p className="text-xs text-stone-500 py-4 text-center rounded-xl bg-[#F7F3EC] border border-[#E6DED4]">
                      No custom RSVP questions yet. Create one above to collect meal preferences, transport, or hotel needs.
                    </p>
                  ) : (
                    customQuestions.map((q) => {
                      const assignedCount = guests.filter((g) =>
                        (g.assignedQuestionIds || []).includes(q.id)
                      ).length;
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl bg-[#F7F3EC] border border-[#E6DED4] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-xs font-semibold text-stone-900">{q.label}</p>
                              <span className="text-[10px] text-stone-500 uppercase">
                                · {q.type.replace('_', ' / ')}
                              </span>
                              {q.required && (
                                <span className="text-[10px] text-[#8C3D4B] font-semibold">· Required</span>
                              )}
                            </div>
                            {q.type === 'multiple_choice' && q.options.length > 0 && (
                              <p className="text-[11px] text-stone-500 mt-1">
                                Options: {q.options.join(' · ')}
                              </p>
                            )}
                            <p className="text-[11px] text-stone-500 mt-1 tabular-nums">
                              Assigned to {assignedCount} of {guests.length} guests
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleAssignQuestionToAllGuests(q.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#EFE8DE] border border-[#DED5C9] text-[11px] font-medium text-stone-800 cursor-pointer transition-colors"
                            >
                              Assign to All
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQuestionId(q.id);
                                setNewQLabel(q.label);
                                setNewQType(q.type);
                                setNewQOptionsText((q.options || []).join(', '));
                                setNewQRequired(q.required);
                              }}
                              className="p-1.5 text-stone-500 hover:text-stone-900 cursor-pointer"
                              title="Edit question"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(q.id)}
                              className="p-1.5 text-stone-500 hover:text-rose-700 cursor-pointer"
                              title="Delete question"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== MODAL 6: BULK ASSIGN QUESTIONS ==================== */}
      <AnimatePresence>
        {bulkQuestionsModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setBulkQuestionsModalOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[#FFFDF9] border border-[#E6DED4] text-stone-900 shadow-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-stone-900">
                  Assign Questions to {selectedRows.length} Selected Guests
                </h2>
                <button
                  type="button"
                  onClick={() => setBulkQuestionsModalOpen(false)}
                  className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-[#F5EFE6] rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {customQuestions.map((q) => {
                  const checked = bulkAssignQIds.includes(q.id);
                  return (
                    <label
                      key={q.id}
                      className="flex items-center gap-2.5 p-3 rounded-lg bg-[#F7F3EC] border border-[#E6DED4] text-xs text-stone-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setBulkAssignQIds((prev) =>
                            checked ? prev.filter((id) => id !== q.id) : [...prev, q.id]
                          )
                        }
                        className="accent-[#8C3D4B]"
                      />
                      <span className="flex-1">{q.label}</span>
                    </label>
                  );
                })}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBulkQuestionsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#F7F3EC] hover:bg-[#EFE8DE] border border-[#E6DED4] text-xs font-medium text-stone-700 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleBulkAssignQuestions}
                  className="px-4 py-2 rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-xs font-semibold text-white cursor-pointer transition-colors"
                >
                  Apply to Selected
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
