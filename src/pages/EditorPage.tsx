import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Crop,
  ExternalLink,
  Eye,
  Gift,
  Globe,
  GripVertical,
  Heart,
  Image as ImageIcon,
  Lightbulb,
  Link2,
  ListOrdered,
  Mail,
  MapPin,
  Megaphone,
  MessageSquareHeart,
  Monitor,
  Music,
  Palette,
  PartyPopper,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  Share2,
  Shirt,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import {
  CustomRsvpQuestion,
  GalleryLayout,
  GuestWish,
  Invitation,
  MAX_GALLERY_PHOTOS,
  WeddingEvent,
  slugify,
} from '../types/wedding';
import {
  createInvitationFromTemplate,
  getTemplateById,
} from '../data/templates';
import { CURATED_PHOTO_CHOICES, MUSIC_TRACKS } from '../data/assets';
import {
  checkSlugAvailability,
  deleteCustomAudioAssets,
  getInvitationById,
  loadCustomAudioUrl,
  saveCustomAudioAssets,
  saveInvitation,
  subscribePublicWishes,
  updateInvitationGuestSettings,
} from '../services/firestoreService';
import {
  compressWeddingPhoto,
  IMAGE_FILE_ACCEPT,
  isSupportedImageFile,
} from '../utils/imageUpload';
import {
  deleteLocalAudioDraft,
  loadLocalAudioDraft,
  ProcessedCustomAudio,
  saveLocalAudioDraft,
} from '../utils/audioUpload';
import { setStoredGalleryLayout } from '../utils/galleryPreference';
import {
  computeCountdownToDateTime,
  formatFamilyString,
  getEditorConfig,
  GiftMethodItem,
  InvitationEditorConfig,
  sanitizeEditorConfigForCloud,
  saveEditorConfig,
  StructuredFamily,
} from '../utils/editorConfigStore';
import { musicEngine } from '../utils/musicPlayer';
import { WeddingWebsiteView } from '../components/invitation/WeddingWebsiteView';
import {
  EditorAccordionCard,
  SegmentedToggle,
  ToggleSwitch,
} from '../components/editor/EditorPrimitives';
import {
  ChangeTemplateModal,
  CustomQuestionModal,
  DesignStyleModal,
  GiftMethodModal,
  MusicPickerModal,
  OPENING_OPTIONS,
  ShareInvitationModal,
} from '../components/editor/EditorModals';
import { ImageCropModal } from '../components/editor/ImageCropModal';
import {
  CustomMusicSection,
  YouTubeSongPayload,
} from '../components/editor/CustomMusicSection';

type WorkspaceMode = 'edit' | 'preview';

type SectionKey =
  | 'basic'
  | 'heroPhoto'
  | 'family'
  | 'announcement'
  | 'ceremony'
  | 'gallery'
  | 'reception'
  | 'rsvp'
  | 'dressCode'
  | 'schedule'
  | 'guestbook'
  | 'giftBox'
  | 'thankYou'
  | 'music'
  | 'envelope'
  | 'socialShare';

const DRESS_CODE_PRESETS = [
  '#8C3D4B',
  '#B8860B',
  '#D4AF37',
  '#E8DFD5',
  '#1F3A3D',
  '#2F2622',
  '#C97A8B',
  '#5D7052',
  '#1E293B',
  '#F5EFE6',
];

const SCHEDULE_SUGGESTIONS: Array<{ time: string; title: string; venueName?: string }> = [
  { time: '10:30 AM', title: 'Welcome & Tea Reception' },
  { time: '11:30 AM', title: 'Wedding Ceremony & Vows' },
  { time: '01:00 PM', title: 'Family Portraits & Blessings' },
  { time: '05:30 PM', title: 'Evening Arrival & Cocktails' },
  { time: '07:00 PM', title: 'Grand Reception Dinner' },
  { time: '08:30 PM', title: 'First Dance & Cake Cutting' },
  { time: '10:00 PM', title: 'Music, Dance & Send-Off' },
];

const INPUT_CLASS =
  'w-full px-3 py-2.5 text-sm bg-white border border-stone-200 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8C3D4B] focus:ring-2 focus:ring-[#8C3D4B]/12 transition-colors';

function LayoutIconGrid() {
  return (
    <svg viewBox="0 0 18 18" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="2" y="2" width="5.5" height="5.5" rx="1" />
      <rect x="10.5" y="2" width="5.5" height="5.5" rx="1" />
      <rect x="2" y="10.5" width="5.5" height="5.5" rx="1" />
      <rect x="10.5" y="10.5" width="5.5" height="5.5" rx="1" />
    </svg>
  );
}

function LayoutIconCollage() {
  return (
    <svg viewBox="0 0 18 18" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="2" y="2" width="6" height="9" rx="1" />
      <rect x="10" y="2" width="6" height="5" rx="1" />
      <rect x="2" y="13" width="6" height="3" rx="1" />
      <rect x="10" y="9" width="6" height="7" rx="1" />
    </svg>
  );
}

function LayoutIcon3D() {
  return (
    <svg viewBox="0 0 18 18" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="5" y="2.5" width="8" height="13" rx="1.4" />
      <path d="M2 5.2L5 4.2V13.8L2 12.8V5.2Z" />
      <path d="M16 5.2L13 4.2V13.8L16 12.8V5.2Z" />
    </svg>
  );
}

export function EditorPage() {
  const { invitationId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth();

  const initialTemplateId = searchParams.get('template') || 'udaipur-heritage';

  const [invitation, setInvitation] = useState<Invitation>(() =>
    createInvitationFromTemplate(getTemplateById(initialTemplateId), user?.uid || 'guest-draft')
  );
  const [editorConfig, setEditorConfig] = useState<InvitationEditorConfig>(() =>
    getEditorConfig(
      createInvitationFromTemplate(getTemplateById(initialTemplateId), user?.uid || 'guest-draft')
    )
  );
  const [previousSlug, setPreviousSlug] = useState<string>('');
  const [loadingDoc, setLoadingDoc] = useState(Boolean(invitationId));

  // Mode & Preview state
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('edit');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewStartOpened, setPreviewStartOpened] = useState(true);
  const [previewKey, setPreviewKey] = useState(0);

  // Accordion open states (Basic Information & Hero Photo open by default)
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    basic: true,
    heroPhoto: true,
    family: false,
    announcement: false,
    ceremony: false,
    gallery: false,
    reception: false,
    rsvp: false,
    dressCode: false,
    schedule: false,
    guestbook: false,
    giftBox: false,
    thankYou: false,
    music: false,
    envelope: false,
    socialShare: false,
  });

  // Modals & Popovers
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [musicModalOpen, setMusicModalOpen] = useState(false);
  const [designModalOpen, setDesignModalOpen] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [editingMapUrl, setEditingMapUrl] = useState(false);
  const [editingGiftTitle, setEditingGiftTitle] = useState(false);
  const [showCuratedGallery, setShowCuratedGallery] = useState(false);
  const [editingCaptionPhotoId, setEditingCaptionPhotoId] = useState<string | null>(null);

  // Crop modal state (shared by Hero Photo and Gallery Photos)
  const [cropTarget, setCropTarget] = useState<{
    mode: 'hero' | 'gallery';
    photoId?: string;
    imageSrc: string;
  } | null>(null);

  // Save / Publish / Slug states
  const [saving, setSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  // Wishes count for Guestbook card
  const [wishes, setWishes] = useState<GuestWish[]>([]);

  // Music test playback & custom uploaded audio state
  const [testingTrackId, setTestingTrackId] = useState<string | null>(null);
  const [customAudioUrl, setCustomAudioUrl] = useState<string | null>(null);
  const [loadingCustomAudio, setLoadingCustomAudio] = useState(false);
  const customAudioChunksRef = useRef<{
    audioId: string;
    fileName: string;
    mimeType: string;
    chunks: string[];
  } | null>(null);
  const customAudioRemovedRef = useRef(false);

  // Photo uploads & drag reordering
  const couplePhotoInputRef = useRef<HTMLInputElement>(null);
  const galleryPhotoInputRef = useRef<HTMLInputElement>(null);
  const replaceGalleryPhotoInputRef = useRef<HTMLInputElement>(null);
  const replacingPhotoIdRef = useRef<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [isDraggingHero, setIsDraggingHero] = useState(false);
  const [isDraggingGallery, setIsDraggingGallery] = useState(false);
  const [draggedGalleryIdx, setDraggedGalleryIdx] = useState<number | null>(null);
  const [dragOverGalleryIdx, setDragOverGalleryIdx] = useState<number | null>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  // Live real-time ticking countdown previews for Ceremony (Wedding) & Reception
  const primaryCeremonyEv = useMemo(
    () =>
      invitation.events.find((e) => /nikah|katb|ceremony|vows|matrimony/i.test(e.title)) ||
      invitation.events[0],
    [invitation.events]
  );
  const primaryReceptionEv = useMemo(
    () =>
      invitation.events.find((e) => /walima|reception|kosha|dinner|banquet/i.test(e.title)) ||
      invitation.events[invitation.events.length - 1] ||
      primaryCeremonyEv,
    [invitation.events, primaryCeremonyEv]
  );
  const [liveWeddingCountdown, setLiveWeddingCountdown] = useState(() =>
    computeCountdownToDateTime(
      primaryCeremonyEv?.date || invitation.weddingDate,
      primaryCeremonyEv?.time,
      '11:00'
    )
  );
  const [liveReceptionCountdown, setLiveReceptionCountdown] = useState(() =>
    computeCountdownToDateTime(
      invitation.receptionDate || primaryReceptionEv?.date || invitation.weddingDate,
      editorConfig.receptionTime || primaryReceptionEv?.time,
      '19:00'
    )
  );

  useEffect(() => {
    const tick = () => {
      setLiveWeddingCountdown(
        computeCountdownToDateTime(
          primaryCeremonyEv?.date || invitation.weddingDate,
          primaryCeremonyEv?.time,
          '11:00'
        )
      );
      setLiveReceptionCountdown(
        computeCountdownToDateTime(
          invitation.receptionDate || primaryReceptionEv?.date || invitation.weddingDate,
          editorConfig.receptionTime || primaryReceptionEv?.time,
          '19:00'
        )
      );
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [
    primaryCeremonyEv?.date,
    primaryCeremonyEv?.time,
    primaryReceptionEv?.date,
    primaryReceptionEv?.time,
    invitation.weddingDate,
    invitation.receptionDate,
    editorConfig.receptionTime,
  ]);

  // Close settings dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    return () => {
      musicEngine.stop();
    };
  }, []);

  // Load existing invitation if editing by ID (plus hydrate saved custom audio from Firestore or IndexedDB)
  useEffect(() => {
    let active = true;
    const loadExisting = async () => {
      if (!invitationId) {
        setLoadingDoc(false);
        // Check local IndexedDB draft audio for unsaved invitation
        const localDraft = await loadLocalAudioDraft(invitation.id);
        if (active && localDraft) {
          customAudioChunksRef.current = {
            audioId: localDraft.audioId,
            fileName: localDraft.fileName,
            mimeType: localDraft.mimeType,
            chunks: localDraft.chunks,
          };
          setCustomAudioUrl(localDraft.objectUrl);
        }
        return;
      }

      setLoadingDoc(true);
      try {
        const docData = await getInvitationById(invitationId);
        if (active && docData) {
          setInvitation(docData);
          setPreviousSlug(docData.slug);
          const hydratedCfg = getEditorConfig(docData);
          setEditorConfig(hydratedCfg);
          setHasUnsavedChanges(false);

          // Hydrate saved custom audio chunks from Firestore (falling back to IndexedDB draft)
          if (hydratedCfg.customAudioId) {
            setLoadingCustomAudio(true);
            try {
              const cloudAudio = await loadCustomAudioUrl(
                docData.id,
                hydratedCfg.customAudioId,
                hydratedCfg.customAudioMime || 'audio/mpeg'
              );
              if (active && cloudAudio) {
                customAudioChunksRef.current = {
                  audioId: hydratedCfg.customAudioId,
                  fileName: cloudAudio.fileName,
                  mimeType: cloudAudio.mimeType,
                  chunks: cloudAudio.chunks,
                };
                setCustomAudioUrl(cloudAudio.objectUrl);
              } else {
                const localAudio = await loadLocalAudioDraft(docData.id);
                if (active && localAudio && localAudio.audioId === hydratedCfg.customAudioId) {
                  customAudioChunksRef.current = {
                    audioId: localAudio.audioId,
                    fileName: localAudio.fileName,
                    mimeType: localAudio.mimeType,
                    chunks: localAudio.chunks,
                  };
                  setCustomAudioUrl(localAudio.objectUrl);
                }
              }
            } finally {
              if (active) setLoadingCustomAudio(false);
            }
          }
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : 'Could not load invitation.');
        }
      } finally {
        if (active) setLoadingDoc(false);
      }
    };
    loadExisting();
    return () => {
      active = false;
    };
  }, [invitationId]);

  // Subscribe to public wishes count when editing a saved invitation
  useEffect(() => {
    if (!invitationId) return;
    const unsub = subscribePublicWishes(invitationId, (list) => setWishes(list));
    return () => unsub();
  }, [invitationId]);

  // Update ownerId when signed in
  useEffect(() => {
    if (user && invitation.ownerId === 'guest-draft') {
      setInvitation((prev) => ({ ...prev, ownerId: user.uid }));
    }
  }, [user, invitation.ownerId]);

  // Persist editor UI config to localStorage immediately on every update
  useEffect(() => {
    if (invitation.id) {
      saveEditorConfig(invitation.id, editorConfig);
    }
  }, [invitation.id, editorConfig]);

  const activeTemplate = useMemo(
    () => getTemplateById(invitation.templateId),
    [invitation.templateId]
  );

  const activeTrack = useMemo(
    () => MUSIC_TRACKS.find((t) => t.id === invitation.musicTrackId) || MUSIC_TRACKS[0],
    [invitation.musicTrackId]
  );

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setAllSections = (open: boolean) => {
    setOpenSections({
      basic: open,
      heroPhoto: open,
      family: open,
      announcement: open,
      ceremony: open,
      gallery: open,
      reception: open,
      rsvp: open,
      dressCode: open,
      schedule: open,
      guestbook: open,
      giftBox: open,
      thankYou: open,
      music: open,
      envelope: open,
      socialShare: open,
    });
    setSettingsMenuOpen(false);
  };

  const updateField = <K extends keyof Invitation>(key: K, value: Invitation[K]) => {
    setInvitation((prev) => ({ ...prev, [key]: value }));
    setHasUnsavedChanges(true);
    setSaveMessage('');
  };

  const updateDesign = <K extends keyof Invitation['design']>(
    key: K,
    value: Invitation['design'][K]
  ) => {
    setInvitation((prev) => ({
      ...prev,
      design: { ...prev.design, [key]: value },
    }));
    setHasUnsavedChanges(true);
    setSaveMessage('');
  };

  const updateConfig = <K extends keyof InvitationEditorConfig>(
    key: K,
    value: InvitationEditorConfig[K]
  ) => {
    setEditorConfig((prev) => ({ ...prev, [key]: value }));
    setHasUnsavedChanges(true);
    setSaveMessage('');
    if (key === 'galleryLayout') {
      const nextLayout = value as GalleryLayout;
      setStoredGalleryLayout(invitation.id, nextLayout);
      setInvitation((prev) => ({
        ...prev,
        design: { ...prev.design, galleryLayout: nextLayout },
      }));
    }
  };

  const updateStructuredFamily = (
    side: 'groom' | 'bride',
    patch: Partial<StructuredFamily>
  ) => {
    const current =
      side === 'groom' ? editorConfig.groomFamilyStructured : editorConfig.brideFamilyStructured;
    const updated = { ...current, ...patch };
    const formatted = formatFamilyString(updated);
    setEditorConfig((prev) => ({
      ...prev,
      [side === 'groom' ? 'groomFamilyStructured' : 'brideFamilyStructured']: updated,
    }));
    setInvitation((inv) => ({
      ...inv,
      [side === 'groom' ? 'groomFamily' : 'brideFamily']: formatted,
    }));
    setHasUnsavedChanges(true);
    setSaveMessage('');
  };

  // Switch template without losing couple, family, event, or photo data
  const handleSwitchTemplate = (newTemplateId: string) => {
    const tpl = getTemplateById(newTemplateId);
    setInvitation((prev) => ({
      ...prev,
      templateId: tpl.id,
      design: {
        ...tpl.design,
        galleryLayout: editorConfig.galleryLayout,
      },
    }));
    setTemplateModalOpen(false);
    setHasUnsavedChanges(true);
    setSaveMessage(`Switched template to "${tpl.name}" — all your details were preserved.`);
  };

  // Hero Photo & Gallery Photo uploads
  const processHeroPhotoFile = async (file: File) => {
    setUploadingPhoto(true);
    setErrorMessage('');
    try {
      const dataUrl = await compressWeddingPhoto(file, 1080, 0.82);
      updateField('couplePhoto', dataUrl);
      updateConfig('showHeroPhoto', true);
      setSaveMessage('Hero photo updated. Use Crop & Reposition to fine-tune framing.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
      if (couplePhotoInputRef.current) couplePhotoInputRef.current.value = '';
    }
  };

  const handleCouplePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processHeroPhotoFile(file);
  };

  const handleHeroPhotoDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingHero(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processHeroPhotoFile(file);
  };

  const processMultipleGalleryFiles = async (rawFiles: File[]) => {
    const imageFiles = rawFiles.filter(isSupportedImageFile);
    if (imageFiles.length === 0) {
      setErrorMessage('Please select valid image files (JPG, JPEG, PNG, GIF, WebP, or HEIC).');
      return;
    }
    const remaining = MAX_GALLERY_PHOTOS - invitation.gallery.length;
    if (remaining <= 0) {
      setErrorMessage(
        `Maximum ${MAX_GALLERY_PHOTOS} gallery photographs per invitation. Remove a photo first to add more.`
      );
      return;
    }

    const batch = imageFiles.slice(0, Math.min(20, remaining));
    const skippedLimit = imageFiles.length - batch.length;
    setUploadingPhoto(true);
    setUploadProgress({ done: 0, total: batch.length });
    setErrorMessage('');

    let succeeded = 0;
    let failed = 0;

    try {
      for (let i = 0; i < batch.length; i++) {
        const file = batch[i];
        try {
          const dataUrl = await compressWeddingPhoto(file, 920, 0.78);
          const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
          const newItem = {
            id: `g-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            url: dataUrl,
            caption: cleanName || 'Our wedding memories',
          };
          setInvitation((prev) => {
            if (prev.gallery.length >= MAX_GALLERY_PHOTOS) return prev;
            return { ...prev, gallery: [...prev.gallery, newItem] };
          });
          setHasUnsavedChanges(true);
          succeeded++;
        } catch {
          failed++;
        } finally {
          setUploadProgress({ done: i + 1, total: batch.length });
        }
      }

      if (succeeded > 0) {
        setEditorConfig((prev) => (prev.showGallery ? prev : { ...prev, showGallery: true }));
      }

      if (failed > 0 && succeeded === 0) {
        setErrorMessage(
          'Selected image files could not be processed. Please try JPG, PNG, GIF, WebP, or HEIC under 15MB.'
        );
      } else if (failed > 0 || skippedLimit > 0) {
        const notes: string[] = [];
        if (succeeded > 0) notes.push(`Added ${succeeded} photo${succeeded > 1 ? 's' : ''} to your Photo Gallery`);
        if (failed > 0) notes.push(`${failed} could not be processed`);
        if (skippedLimit > 0)
          notes.push(`${skippedLimit} skipped (${MAX_GALLERY_PHOTOS}-photo limit)`);
        setSaveMessage(notes.join(' · '));
      } else if (succeeded > 0) {
        setSaveMessage(
          `Added ${succeeded} photo${succeeded > 1 ? 's' : ''} — now displayed in your invitation Photo Gallery.`
        );
      }
    } finally {
      setUploadingPhoto(false);
      setUploadProgress(null);
      if (galleryPhotoInputRef.current) galleryPhotoInputRef.current.value = '';
    }
  };

  const handleGalleryPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    await processMultipleGalleryFiles(files);
  };

  const handleReplaceGalleryPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replacingPhotoIdRef.current;
    replacingPhotoIdRef.current = null;
    if (!file || !targetId) return;

    setUploadingPhoto(true);
    setErrorMessage('');
    try {
      const dataUrl = await compressWeddingPhoto(file, 920, 0.78);
      setInvitation((prev) => ({
        ...prev,
        gallery: prev.gallery.map((item) =>
          item.id === targetId ? { ...item, url: dataUrl } : item
        ),
      }));
      setHasUnsavedChanges(true);
      setSaveMessage('Gallery photo replaced.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not replace photograph.');
    } finally {
      setUploadingPhoto(false);
      if (replaceGalleryPhotoInputRef.current) replaceGalleryPhotoInputRef.current.value = '';
    }
  };

  const handleGalleryDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingGallery(false);
    // Ignore internal drag-reorder drops
    if (draggedGalleryIdx !== null) return;
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length === 0) return;
    await processMultipleGalleryFiles(files);
  };

  const handleMoveGalleryPhoto = (idx: number, direction: -1 | 1) => {
    const nextIdx = idx + direction;
    if (nextIdx < 0 || nextIdx >= invitation.gallery.length) return;
    const next = [...invitation.gallery];
    const [moved] = next.splice(idx, 1);
    next.splice(nextIdx, 0, moved);
    updateField('gallery', next);
  };

  const handleGalleryTileDrop = (targetIdx: number) => {
    if (draggedGalleryIdx === null || draggedGalleryIdx === targetIdx) {
      setDraggedGalleryIdx(null);
      setDragOverGalleryIdx(null);
      return;
    }
    const next = [...invitation.gallery];
    const [moved] = next.splice(draggedGalleryIdx, 1);
    next.splice(targetIdx, 0, moved);
    updateField('gallery', next);
    setDraggedGalleryIdx(null);
    setDragOverGalleryIdx(null);
  };

  // Custom Background Music Handlers
  const handleUploadCustomAudio = async (processed: ProcessedCustomAudio) => {
    if (customAudioUrl && customAudioUrl.startsWith('blob:')) {
      URL.revokeObjectURL(customAudioUrl);
    }
    customAudioChunksRef.current = {
      audioId: processed.audioId,
      fileName: processed.fileName,
      mimeType: processed.mimeType,
      chunks: processed.chunks,
    };
    customAudioRemovedRef.current = false;
    setCustomAudioUrl(processed.objectUrl);

    setInvitation((prev) => ({ ...prev, musicEnabled: true }));
    setEditorConfig((prev) => ({
      ...prev,
      musicSource: 'custom',
      customAudioId: processed.audioId,
      customAudioName: processed.fileName,
      customAudioMime: processed.mimeType,
      customAudioSize: processed.size,
      customAudioDuration: processed.duration,
      customAudioChunkCount: processed.chunks.length,
      musicClipStart: 0,
      musicClipEnd: 0,
    }));
    setHasUnsavedChanges(true);
    setSaveMessage(
      `Uploaded "${processed.fileName}" — pick the best part on the timeline and click Save or Publish.`
    );

    // Cache immediately in IndexedDB so local drafts survive refreshes
    saveLocalAudioDraft(invitation.id, {
      audioId: processed.audioId,
      fileName: processed.fileName,
      mimeType: processed.mimeType,
      size: processed.size,
      duration: processed.duration,
      chunks: processed.chunks,
    }).catch(() => {});
  };

  const handleDeleteCustomAudio = () => {
    musicEngine.stop();
    if (customAudioUrl && customAudioUrl.startsWith('blob:')) {
      URL.revokeObjectURL(customAudioUrl);
    }
    customAudioChunksRef.current = null;
    customAudioRemovedRef.current = true;
    setCustomAudioUrl(null);
    setEditorConfig((prev) => ({
      ...prev,
      musicSource: prev.youtubeVideoId ? 'youtube' : 'builtin',
      customAudioId: '',
      customAudioName: '',
      customAudioMime: '',
      customAudioSize: 0,
      customAudioDuration: 0,
      customAudioChunkCount: 0,
      musicClipStart: 0,
      musicClipEnd: 0,
    }));
    setHasUnsavedChanges(true);
    setSaveMessage('Uploaded song removed.');
    deleteLocalAudioDraft(invitation.id).catch(() => {});
  };

  const handleImportYouTubeSong = (payload: YouTubeSongPayload) => {
    setInvitation((prev) => ({ ...prev, musicEnabled: true }));
    setEditorConfig((prev) => ({
      ...prev,
      musicSource: 'youtube',
      youtubeUrl: payload.youtubeUrl,
      youtubeVideoId: payload.youtubeVideoId,
      youtubeTitle: payload.youtubeTitle,
      youtubeThumbnail: payload.youtubeThumbnail,
      youtubeDuration: payload.youtubeDuration,
      musicClipStart: 0,
      musicClipEnd: 0,
    }));
    setHasUnsavedChanges(true);
    setSaveMessage(
      `Imported "${payload.youtubeTitle}" from YouTube — drag the timeline handles to pick the best part.`
    );
  };

  const handleUpdateYouTubeMeta = (patch: Partial<YouTubeSongPayload>) => {
    setEditorConfig((prev) => ({
      ...prev,
      ...(patch.youtubeTitle ? { youtubeTitle: patch.youtubeTitle } : {}),
      ...(typeof patch.youtubeDuration === 'number' && patch.youtubeDuration > 0
        ? { youtubeDuration: patch.youtubeDuration }
        : {}),
    }));
  };

  const handleDeleteYouTubeSong = () => {
    musicEngine.stop();
    setEditorConfig((prev) => ({
      ...prev,
      musicSource: prev.customAudioId ? 'custom' : 'builtin',
      youtubeUrl: '',
      youtubeVideoId: '',
      youtubeTitle: '',
      youtubeThumbnail: '',
      youtubeDuration: 0,
      musicClipStart: 0,
      musicClipEnd: 0,
    }));
    setHasUnsavedChanges(true);
    setSaveMessage('YouTube song removed.');
  };

  const handleChangeClipRange = (start: number, end: number) => {
    setEditorConfig((prev) => ({
      ...prev,
      musicClipStart: start,
      musicClipEnd: end,
    }));
    setHasUnsavedChanges(true);
  };

  // Ceremony / Schedule Events
  const handleAddEvent = (defaults?: Partial<WeddingEvent>) => {
    if (invitation.events.length >= 10) return;
    const newEv: WeddingEvent = {
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: defaults?.title || 'Wedding Ceremony',
      date: defaults?.date || invitation.weddingDate,
      time: defaults?.time || '11:00 AM',
      venueName: defaults?.venueName || invitation.venueName,
      address: invitation.venueAddress,
      mapsUrl: invitation.mapsUrl,
      dressCode: defaults?.dressCode || editorConfig.dressCodeSubtitle || 'Festive Formal',
    };
    updateField('events', [...invitation.events, newEv]);
  };

  const handleUpdateEvent = (id: string, patch: Partial<WeddingEvent>) => {
    updateField(
      'events',
      invitation.events.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev))
    );
  };

  const handleRemoveEvent = (id: string) => {
    updateField(
      'events',
      invitation.events.filter((ev) => ev.id !== id)
    );
  };

  const handleMoveEvent = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= invitation.events.length) return;
    const next = [...invitation.events];
    const [item] = next.splice(idx, 1);
    next.splice(nextIdx, 0, item);
    updateField('events', next);
  };

  const handleApplyScheduleSuggestions = () => {
    const generated: WeddingEvent[] = SCHEDULE_SUGGESTIONS.map((s, idx) => ({
      id: `ev-sug-${Date.now()}-${idx}`,
      title: s.title,
      date: invitation.weddingDate,
      time: s.time,
      venueName: invitation.venueName,
      address: invitation.venueAddress,
      mapsUrl: invitation.mapsUrl,
      dressCode: editorConfig.dressCodeSubtitle || 'Festive Formal',
    }));
    updateField('events', generated);
  };

  // Custom RSVP Questions (also persisted to Firestore if saved)
  const handleAddCustomQuestion = async (question: CustomRsvpQuestion) => {
    const next = [...(invitation.customQuestions || []), question].slice(0, 15);
    updateField('customQuestions', next);
    if (invitationId && user && user.emailVerified) {
      try {
        await updateInvitationGuestSettings(invitationId, { customQuestions: next });
      } catch {
        // Will also stay in local state
      }
    }
  };

  const handleRemoveCustomQuestion = async (qId: string) => {
    const next = (invitation.customQuestions || []).filter((q) => q.id !== qId);
    updateField('customQuestions', next);
    if (invitationId && user && user.emailVerified) {
      try {
        await updateInvitationGuestSettings(invitationId, { customQuestions: next });
      } catch {
        // Ignore
      }
    }
  };

  // Slug & Persistence
  const handleCheckSlug = async () => {
    setSlugStatus('checking');
    try {
      const res = await checkSlugAvailability(invitation.slug, invitation.id);
      updateField('slug', res.normalizedSlug);
      setSlugStatus(res.available ? 'available' : 'taken');
    } catch {
      setSlugStatus('idle');
    }
  };

  const persistInvitation = async (overrideStatus?: 'draft' | 'published') => {
    setErrorMessage('');
    setSaveMessage('');
    if (!user) {
      openAuthModal('Sign in free to save and publish your wedding invitation.');
      return;
    }
    if (!user.emailVerified) {
      setErrorMessage(
        'Please verify your email address (or sign in with Google) before saving to your account.'
      );
      return;
    }

    setSaving(true);
    const wasAlreadyPublished = invitation.status === 'published';
    try {
      const cloudConfig = sanitizeEditorConfigForCloud(editorConfig);
      const toSave: Invitation = {
        ...invitation,
        ownerId: user.uid,
        status: overrideStatus ?? invitation.status,
        slug: slugify(invitation.slug),
        design: {
          ...invitation.design,
          galleryLayout: editorConfig.galleryLayout,
        },
        editorConfig: cloudConfig,
      };
      const saved = await saveInvitation(toSave, user.uid, previousSlug || undefined);

      // Persist custom audio chunks (or remove deleted custom audio) in Firestore mediaAssets
      if (editorConfig.customAudioId && customAudioChunksRef.current) {
        await saveCustomAudioAssets(saved.id, user.uid, customAudioChunksRef.current);
      } else if (customAudioRemovedRef.current) {
        await deleteCustomAudioAssets(saved.id).catch(() => {});
        customAudioRemovedRef.current = false;
      }

      if (invitation.customQuestions && invitation.customQuestions.length > 0) {
        await updateInvitationGuestSettings(saved.id, {
          customQuestions: invitation.customQuestions,
        }).catch(() => {});
      }
      saveEditorConfig(saved.id, editorConfig);
      setInvitation({ ...saved, customQuestions: invitation.customQuestions });
      setPreviousSlug(saved.slug);
      setHasUnsavedChanges(false);
      setSaveMessage(
        saved.status === 'published'
          ? wasAlreadyPublished
            ? `Republished live updates to /invite/${saved.slug} — same link, updated photos, details & music.`
            : `Published live at /invite/${saved.slug}`
          : 'All changes, photos, and music settings saved as draft.'
      );
      if (!invitationId) {
        navigate(`/editor/${saved.id}`, { replace: true });
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save invitation.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTrackTest = (trackId: string) => {
    if (testingTrackId === trackId) {
      musicEngine.stop();
      setTestingTrackId(null);
    } else {
      musicEngine.play(trackId);
      setTestingTrackId(trackId);
    }
  };

  const publicUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/invite/${slugify(invitation.slug)}`
      : `/invite/${slugify(invitation.slug)}`;

  const mapsEmbedUrl = useMemo(() => {
    const q = encodeURIComponent(
      `${invitation.venueName || ''} ${invitation.venueAddress || ''}`.trim() || 'Jaipur India'
    );
    return `https://maps.google.com/maps?q=${q}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
  }, [invitation.venueName, invitation.venueAddress]);

  const formattedEventDate = useMemo(() => {
    if (!invitation.weddingDate) return 'Date to be announced';
    const d = new Date(`${invitation.weddingDate}T12:00:00`);
    if (Number.isNaN(d.getTime())) return invitation.weddingDate;
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [invitation.weddingDate]);

  const coupleDisplayNames =
    editorConfig.displayOrder === 'bride-first'
      ? `${editorConfig.brideShortName || invitation.brideName.split(' ')[0] || 'Bride'} & ${editorConfig.groomShortName || invitation.groomName.split(' ')[0] || 'Groom'}`
      : `${editorConfig.groomShortName || invitation.groomName.split(' ')[0] || 'Groom'} & ${editorConfig.brideShortName || invitation.brideName.split(' ')[0] || 'Bride'}`;

  if (loadingDoc) {
    return (
      <div className="min-h-screen bg-[#FAF8F6] flex items-center justify-center p-6">
        <div className="bg-white border border-stone-200 rounded-2xl px-8 py-6 shadow-xs">
          <p className="text-sm text-stone-700">Loading your invitation editor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5F3] text-stone-900 flex flex-col">
      {/* ==================== STICKY EDITOR HEADER (CHUNGDOI FORMAT) ==================== */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl border-b border-stone-200/85">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 h-15 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left Cluster: Back + Change Template Thumbnail Pill + Settings Gear */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 lg:flex-initial">
            <Link
              to={user ? '/dashboard' : '/templates'}
              title="Back to invitation list"
              aria-label="Back to invitation list"
              className="w-10 h-10 rounded-full border border-stone-200 bg-white hover:bg-stone-50 flex items-center justify-center text-stone-700 transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            {/* Visual Change Template Selector Button */}
            <button
              type="button"
              onClick={() => setTemplateModalOpen(true)}
              title="Change Template"
              className="relative h-10 flex-1 max-w-[220px] sm:w-52 rounded-xl overflow-hidden border border-stone-200/90 shadow-xs text-left cursor-pointer group shrink-0"
            >
              <img
                src={
                  activeTemplate.design.backgroundImage ||
                  activeTemplate.sampleCouple.couplePhoto
                }
                alt={activeTemplate.name}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(90deg, ${activeTemplate.design.backgroundColor}D9 0%, rgba(20,16,14,0.72) 100%)`,
                }}
              />
              <div className="relative z-10 h-full px-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] leading-none text-white/75">Template</p>
                  <p className="text-xs font-semibold text-white truncate mt-0.5">
                    {activeTemplate.name}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-white/85 shrink-0" />
              </div>
            </button>

            {/* Settings Gear Dropdown (Desktop) */}
            <div ref={settingsRef} className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => setSettingsMenuOpen((o) => !o)}
                aria-label="Invitation settings"
                title="Design & invitation settings"
                className="h-10 px-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>

              <AnimatePresence>
                {settingsMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 mt-2 w-56 bg-white rounded-xl border border-stone-200 shadow-xl py-1.5 z-50"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsMenuOpen(false);
                        setDesignModalOpen(true);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-stone-700 hover:bg-stone-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5 text-[#8C3D4B]" />
                      Theme Colors &amp; Fonts
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsMenuOpen(false);
                        setShareModalOpen(true);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-stone-700 hover:bg-stone-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5 text-[#8C3D4B]" />
                      Customize Invitation Link
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsMenuOpen(false);
                        setWorkspaceMode('preview');
                        setPreviewStartOpened(false);
                        setPreviewKey((k) => k + 1);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-stone-700 hover:bg-stone-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#8C3D4B]" />
                      Replay Opening Animation
                    </button>
                    <div className="my-1 border-t border-stone-100" />
                    <button
                      type="button"
                      onClick={() => setAllSections(true)}
                      className="w-full px-3.5 py-2 text-left text-xs text-stone-600 hover:bg-stone-50 cursor-pointer"
                    >
                      Expand all sections
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllSections(false)}
                      className="w-full px-3.5 py-2 text-left text-xs text-stone-600 hover:bg-stone-50 cursor-pointer"
                    >
                      Collapse all sections
                    </button>
                    <div className="my-1 border-t border-stone-100" />
                    <Link
                      to="/dashboard?tab=guests"
                      onClick={() => setSettingsMenuOpen(false)}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#8C3D4B] hover:bg-rose-50/60 flex items-center gap-2.5"
                    >
                      <Users className="w-3.5 h-3.5" />
                      Open Guest Management
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Center Cluster (Desktop): Smooth Sliding Edit | Preview Pill Toggle */}
          <div className="hidden lg:flex items-center justify-center w-60">
            <SegmentedToggle
              value={workspaceMode}
              onChange={(next) => {
                setWorkspaceMode(next);
                if (next === 'edit') musicEngine.stop();
              }}
              layoutId="desktop-edit-preview-pill"
              pill
              options={[
                {
                  value: 'edit',
                  label: 'Edit',
                  icon: <Pencil className="w-3.5 h-3.5" />,
                },
                {
                  value: 'preview',
                  label: 'Preview',
                  icon: <Eye className="w-3.5 h-3.5" />,
                },
              ]}
            />
          </div>

          {/* Right Cluster: Save + Publish + Share CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={() => persistInvitation()}
              className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-medium text-stone-700 cursor-pointer transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {saving ? (
                <span>Saving...</span>
              ) : hasUnsavedChanges ? (
                <>
                  <Save className="w-3.5 h-3.5 text-[#8C3D4B]" />
                  <span>Save</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Saved</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => persistInvitation('published')}
              title={
                invitation.status === 'published'
                  ? 'Push your latest edits, photos, and music live to the same invitation URL'
                  : 'Publish your invitation live'
              }
              className={`hidden sm:inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60 whitespace-nowrap ${
                invitation.status === 'published' && hasUnsavedChanges
                  ? 'border-[#8C3D4B] bg-[#8C3D4B] text-white hover:bg-[#76303D] shadow-xs'
                  : invitation.status === 'published'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/80'
                    : 'border-[#8C3D4B]/30 bg-[#8C3D4B]/8 text-[#8C3D4B] hover:bg-[#8C3D4B]/14'
              }`}
            >
              {invitation.status === 'published' ? (
                <RefreshCw className={`w-3.5 h-3.5 ${saving ? 'animate-spin' : ''}`} />
              ) : (
                <Globe className="w-3.5 h-3.5" />
              )}
              <span>
                {saving
                  ? invitation.status === 'published'
                    ? 'Republishing...'
                    : 'Publishing...'
                  : invitation.status === 'published'
                    ? hasUnsavedChanges
                      ? 'Republish Updates'
                      : 'Republish'
                    : 'Publish'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#8C3D4B] hover:bg-[#76303D] text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>
        </div>
      </header>

      {/* ==================== DISMISSIBLE SAVE / ERROR FEEDBACK BAR ==================== */}
      <AnimatePresence>
        {(saveMessage || errorMessage) && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="max-w-2xl w-full mx-auto px-3.5 sm:px-5 pt-3"
          >
            <div
              className={`px-4 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                errorMessage
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <span>{errorMessage || saveMessage}</span>
              <div className="flex items-center gap-3 shrink-0">
                {invitation.status === 'published' && !errorMessage && (
                  <Link
                    to={`/invite/${slugify(invitation.slug)}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 font-medium underline"
                  >
                    Open live <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSaveMessage('');
                    setErrorMessage('');
                  }}
                  className="cursor-pointer opacity-70 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== REPUBLISH LIVE UPDATES BANNER ==================== */}
      <AnimatePresence>
        {invitation.status === 'published' && hasUnsavedChanges && !errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="max-w-2xl w-full mx-auto px-3.5 sm:px-5 pt-3"
          >
            <div className="px-4 py-2.5 rounded-xl border border-[#8C3D4B]/25 bg-[#8C3D4B]/[0.05] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="font-semibold text-stone-900">
                  Changes ready to republish to your live invitation
                </p>
                <p className="text-[11px] text-stone-600 mt-0.5">
                  Updates your details, photos, and music on{' '}
                  <span className="font-mono text-stone-800">/invite/{slugify(invitation.slug)}</span>{' '}
                  without changing your link or losing RSVPs.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => persistInvitation('published')}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8C3D4B] hover:bg-[#76303D] text-white text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60 shrink-0 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${saving ? 'animate-spin' : ''}`} />
                <span>{saving ? 'Republishing...' : 'Republish Now'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== MAIN CONTENT: EDIT FORM OR LIVE PREVIEW ==================== */}
      {workspaceMode === 'edit' ? (
        <main className="w-full max-w-2xl mx-auto px-3.5 sm:px-5 pt-5 pb-28 lg:pb-16 space-y-3.5 flex-1">
          {/* Always-mounted multi-photo gallery file inputs so Display Framing & Photo Gallery both trigger cleanly */}
          <input
            ref={galleryPhotoInputRef}
            type="file"
            accept={IMAGE_FILE_ACCEPT}
            multiple
            onChange={handleGalleryPhotoUpload}
            className="hidden"
          />
          <input
            ref={replaceGalleryPhotoInputRef}
            type="file"
            accept={IMAGE_FILE_ACCEPT}
            onChange={handleReplaceGalleryPhotoChange}
            className="hidden"
          />

          {/* 1. BASIC INFORMATION */}
          <EditorAccordionCard
            title="Basic Information"
            icon={<Heart className="w-4 h-4" />}
            open={openSections.basic}
            onToggleOpen={() => toggleSection('basic')}
          >
            {/* Opening Words */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label className="text-xs font-medium text-stone-700">Opening words</label>
                <div className="w-44">
                  <SegmentedToggle
                    value={editorConfig.openingWordsMode}
                    onChange={(val) => updateConfig('openingWordsMode', val)}
                    layoutId="opening-words-mode"
                    size="sm"
                    options={[
                      { value: 'default', label: 'Default' },
                      { value: 'custom', label: 'Custom' },
                    ]}
                  />
                </div>
              </div>
              {editorConfig.openingWordsMode === 'default' ? (
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50/75 border border-amber-200/70 text-xs text-amber-900">
                  <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Using the template&apos;s wording: &ldquo;SAVE THE DATE&rdquo;
                  </span>
                </div>
              ) : (
                <input
                  type="text"
                  maxLength={60}
                  value={editorConfig.openingWordsCustom}
                  onChange={(e) => updateConfig('openingWordsCustom', e.target.value)}
                  placeholder="e.g. SAVE THE DATE, SHUBH VIVAH, NIKAH INVITATION"
                  className={INPUT_CLASS}
                />
              )}
            </div>

            {/* Full Names */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Groom&apos;s Full Name
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={invitation.groomName}
                  onChange={(e) => {
                    const next = e.target.value;
                    const prevFirst = invitation.groomName.trim().split(/\s+/)[0] || '';
                    updateField('groomName', next);
                    if (
                      !editorConfig.groomShortName.trim() ||
                      editorConfig.groomShortName.trim() === prevFirst
                    ) {
                      updateConfig('groomShortName', next.trim().split(/\s+/)[0] || '');
                    }
                  }}
                  placeholder="e.g. Aarav Kapoor"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Bride&apos;s Full Name
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={invitation.brideName}
                  onChange={(e) => {
                    const next = e.target.value;
                    const prevFirst = invitation.brideName.trim().split(/\s+/)[0] || '';
                    updateField('brideName', next);
                    if (
                      !editorConfig.brideShortName.trim() ||
                      editorConfig.brideShortName.trim() === prevFirst
                    ) {
                      updateConfig('brideShortName', next.trim().split(/\s+/)[0] || '');
                    }
                  }}
                  placeholder="e.g. Ananya Sharma"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Short Names with Reset Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Groom&apos;s Short Name
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={40}
                    value={editorConfig.groomShortName}
                    onChange={(e) => updateConfig('groomShortName', e.target.value)}
                    placeholder="Groom first name"
                    className={`${INPUT_CLASS} pr-9`}
                  />
                  <button
                    type="button"
                    title="Reset to first name"
                    onClick={() =>
                      updateConfig(
                        'groomShortName',
                        invitation.groomName.trim().split(/\s+/)[0] || ''
                      )
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Bride&apos;s Short Name
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={40}
                    value={editorConfig.brideShortName}
                    onChange={(e) => updateConfig('brideShortName', e.target.value)}
                    placeholder="Bride first name"
                    className={`${INPUT_CLASS} pr-9`}
                  />
                  <button
                    type="button"
                    title="Reset to first name"
                    onClick={() =>
                      updateConfig(
                        'brideShortName',
                        invitation.brideName.trim().split(/\s+/)[0] || ''
                      )
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Birth Order / Roles */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Groom Birth Order
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={editorConfig.groomBirthOrder}
                  onChange={(e) => updateConfig('groomBirthOrder', e.target.value)}
                  placeholder="Groom / Elder Son"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Bride Birth Order
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={editorConfig.brideBirthOrder}
                  onChange={(e) => updateConfig('brideBirthOrder', e.target.value)}
                  placeholder="Bride / Younger Daughter"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Display Order */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">Display Order</label>
              <SegmentedToggle
                value={editorConfig.displayOrder}
                onChange={(val) => updateConfig('displayOrder', val)}
                layoutId="display-order-toggle"
                options={[
                  { value: 'groom-first', label: "Groom's family first" },
                  { value: 'bride-first', label: "Bride's family first" },
                ]}
              />
              <p className="text-[11px] text-stone-500">
                Choose which family and name appear first on the cover and announcement section.
              </p>
            </div>

          </EditorAccordionCard>

          {/* 1b. HERO PHOTO */}
          <EditorAccordionCard
            title="Hero Photo"
            icon={<Camera className="w-4 h-4" />}
            open={openSections.heroPhoto}
            onToggleOpen={() => toggleSection('heroPhoto')}
            visible={editorConfig.showHeroPhoto}
            onToggleVisible={(v) => updateConfig('showHeroPhoto', v)}
            badgeText={
              editorConfig.showHeroPhoto
                ? invitation.couplePhoto
                  ? editorConfig.heroPhotoFit === 'contain'
                    ? 'Full-Body'
                    : 'Portrait'
                  : 'Default'
                : 'Hidden'
            }
          >
            <input
              ref={couplePhotoInputRef}
              type="file"
              accept={IMAGE_FILE_ACCEPT}
              onChange={handleCouplePhotoUpload}
              className="hidden"
            />

            {!editorConfig.showHeroPhoto ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50/75 border border-amber-200/70 text-xs text-amber-900">
                Hero photo is hidden on your invitation cover. Turn on Show to display your couple photograph.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Interactive Preview & Drag-Drop Upload Zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingHero(true);
                  }}
                  onDragLeave={() => setIsDraggingHero(false)}
                  onDrop={handleHeroPhotoDrop}
                  className={`rounded-2xl border p-3.5 transition-colors ${
                    isDraggingHero
                      ? 'border-2 border-dashed border-[#8C3D4B] bg-rose-50/40'
                      : 'border-stone-200 bg-stone-50/70'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    {/* Framed Live Thumbnail */}
                    <div className="relative w-32 h-42 sm:w-34 sm:h-44 rounded-xl overflow-hidden border border-stone-200 bg-stone-900/5 shrink-0 shadow-xs">
                      <img
                        src={invitation.couplePhoto || activeTemplate.sampleCouple.couplePhoto}
                        alt="Hero couple preview"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full ${
                          editorConfig.heroPhotoFit === 'contain' ? 'object-contain bg-stone-100' : 'object-cover'
                        }`}
                        style={{
                          objectPosition: `${editorConfig.heroPhotoPosition.x}% ${editorConfig.heroPhotoPosition.y}%`,
                        }}
                      />
                      {!invitation.couplePhoto && (
                        <span className="absolute bottom-1.5 inset-x-1.5 text-center px-1.5 py-0.5 rounded-md bg-black/60 text-[10px] text-white font-medium">
                          Template Sample
                        </span>
                      )}
                    </div>

                    {/* Action Controls */}
                    <div className="flex-1 w-full space-y-2.5 text-center sm:text-left">
                      <div>
                        <p className="text-xs font-semibold text-stone-900">
                          Couple Hero Photograph
                        </p>
                        <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
                          Drag &amp; drop or upload JPG, JPEG, PNG, GIF, WebP, or HEIC. Supports both portrait and full-body photos.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={() => couplePhotoInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8C3D4B] hover:bg-[#76303D] text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors disabled:opacity-60"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingPhoto
                            ? 'Optimizing...'
                            : invitation.couplePhoto
                              ? 'Replace Photo'
                              : 'Upload Photo'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setCropTarget({
                              mode: 'hero',
                              imageSrc:
                                invitation.couplePhoto || activeTemplate.sampleCouple.couplePhoto,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-medium text-stone-800 cursor-pointer"
                        >
                          <Crop className="w-3.5 h-3.5 text-[#8C3D4B]" />
                          Crop &amp; Reposition
                        </button>

                        {invitation.couplePhoto && (
                          <button
                            type="button"
                            onClick={() => {
                              updateField('couplePhoto', '');
                              setSaveMessage('Hero photo removed.');
                            }}
                            title="Delete uploaded hero photo"
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-xs font-medium text-stone-600 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Framing Style: Portrait vs Full-Body + Multi-Photo Add Photos into Invitation Gallery */}
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-stone-700">
                      Display Framing
                    </label>
                    <SegmentedToggle
                      value={editorConfig.heroPhotoFit}
                      onChange={(val) => updateConfig('heroPhotoFit', val)}
                      layoutId="hero-photo-fit-toggle"
                      options={[
                        { value: 'cover', label: 'Portrait Fill' },
                        { value: 'contain', label: 'Full-Body Fit' },
                      ]}
                    />
                    <p className="text-[11px] text-stone-500">
                      Choose &ldquo;Full-Body Fit&rdquo; so tall head-to-toe wedding portraits appear completely uncropped.
                    </p>
                  </div>

                  {/* Direct Multi-Photo Add Photos Control → Displays in Invitation Photo Gallery */}
                  <div className="p-3.5 rounded-2xl border border-stone-200 bg-stone-50/75 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-stone-900">
                          Invitation Photo Gallery ({invitation.gallery.length}/{MAX_GALLERY_PHOTOS})
                        </p>
                        <p className="text-[11px] text-stone-500">
                          Select multiple couple photos at once — they immediately appear in your invitation&apos;s Photo Gallery.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={uploadingPhoto || invitation.gallery.length >= MAX_GALLERY_PHOTOS}
                        onClick={() => galleryPhotoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8C3D4B] hover:bg-[#76303D] text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors disabled:opacity-55 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {uploadingPhoto && uploadProgress
                          ? `Adding ${uploadProgress.done}/${uploadProgress.total}...`
                          : 'Add Photos'}
                      </button>
                    </div>

                    {invitation.gallery.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {invitation.gallery.slice(0, 8).map((photo, idx) => (
                            <div
                              key={photo.id}
                              className="relative w-14 h-14 rounded-lg overflow-hidden border border-stone-200 bg-stone-100 shrink-0 group"
                            >
                              <img
                                src={photo.url}
                                alt={photo.caption || `Gallery photo ${idx + 1}`}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setInvitation((prev) => ({
                                    ...prev,
                                    gallery: prev.gallery.filter((g) => g.id !== photo.id),
                                  }));
                                  setHasUnsavedChanges(true);
                                }}
                                aria-label="Remove photo from gallery"
                                className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ))}
                          {invitation.gallery.length > 8 && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenSections((prev) => ({ ...prev, gallery: true }))
                              }
                              className="w-14 h-14 rounded-lg border border-stone-200 bg-white text-[11px] font-semibold text-[#8C3D4B] flex items-center justify-center shrink-0 cursor-pointer hover:bg-stone-50"
                            >
                              +{invitation.gallery.length - 8}
                            </button>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-stone-500">
                            Showing in invitation gallery ({editorConfig.galleryLayout === 'masonry' ? 'Collage' : editorConfig.galleryLayout === 'cards' ? '3D' : 'Grid'})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSections((prev) => ({ ...prev, gallery: true }))
                            }
                            className="font-semibold text-[#8C3D4B] hover:underline cursor-pointer"
                          >
                            Reorder &amp; crop in Gallery →
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Curated Couple Portraits */}
                <div className="space-y-2 pt-2 border-t border-stone-100">
                  <label className="block text-[11px] font-medium text-stone-600">
                    Or pick from curated couple portraits
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {CURATED_PHOTO_CHOICES.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          updateField('couplePhoto', p.url);
                          updateConfig('showHeroPhoto', true);
                        }}
                        title={p.label}
                        className={`aspect-square rounded-lg overflow-hidden border-2 transition-transform hover:scale-105 cursor-pointer ${
                          invitation.couplePhoto === p.url
                            ? 'border-[#8C3D4B]'
                            : 'border-stone-200'
                        }`}
                      >
                        <img
                          src={p.url}
                          alt={p.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </EditorAccordionCard>

          {/* 2. FAMILY INFORMATION */}
          <EditorAccordionCard
            title="Family Information"
            icon={<Users className="w-4 h-4" />}
            open={openSections.family}
            onToggleOpen={() => toggleSection('family')}
            visible={editorConfig.showFamily}
            onToggleVisible={(v) => updateConfig('showFamily', v)}
          >
            {!editorConfig.showFamily ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50/75 border border-amber-200/70 text-xs text-amber-900">
                Family information is currently hidden on your invitation. Turn on Show to display parents&apos; details.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Groom's Family */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-stone-800">Groom&apos;s Family</p>
                  <div>
                    <label className="block text-[11px] text-stone-500 mb-1">Parent Title</label>
                    <input
                      type="text"
                      value={editorConfig.groomFamilyStructured.parentTitle}
                      onChange={(e) =>
                        updateStructuredFamily('groom', { parentTitle: e.target.value })
                      }
                      placeholder="Mr. & Mrs. / Smt. & Shri"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-1">Father</label>
                      <input
                        type="text"
                        value={editorConfig.groomFamilyStructured.fatherName}
                        onChange={(e) =>
                          updateStructuredFamily('groom', { fatherName: e.target.value })
                        }
                        placeholder="Father's name"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-1">Mother</label>
                      <input
                        type="text"
                        value={editorConfig.groomFamilyStructured.motherName}
                        onChange={(e) =>
                          updateStructuredFamily('groom', { motherName: e.target.value })
                        }
                        placeholder="Mother's name"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-500 mb-1">
                      Groom&apos;s Family Address (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={editorConfig.groomFamilyStructured.address}
                      onChange={(e) =>
                        updateStructuredFamily('groom', { address: e.target.value })
                      }
                      placeholder="City or residence address"
                      className={`${INPUT_CLASS} resize-none`}
                    />
                  </div>
                </div>

                <hr className="border-stone-100" />

                {/* Bride's Family */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-stone-800">Bride&apos;s Family</p>
                  <div>
                    <label className="block text-[11px] text-stone-500 mb-1">Parent Title</label>
                    <input
                      type="text"
                      value={editorConfig.brideFamilyStructured.parentTitle}
                      onChange={(e) =>
                        updateStructuredFamily('bride', { parentTitle: e.target.value })
                      }
                      placeholder="Mr. & Mrs. / Smt. & Shri"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-1">Father</label>
                      <input
                        type="text"
                        value={editorConfig.brideFamilyStructured.fatherName}
                        onChange={(e) =>
                          updateStructuredFamily('bride', { fatherName: e.target.value })
                        }
                        placeholder="Father's name"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-1">Mother</label>
                      <input
                        type="text"
                        value={editorConfig.brideFamilyStructured.motherName}
                        onChange={(e) =>
                          updateStructuredFamily('bride', { motherName: e.target.value })
                        }
                        placeholder="Mother's name"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-500 mb-1">
                      Bride&apos;s Family Address (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={editorConfig.brideFamilyStructured.address}
                      onChange={(e) =>
                        updateStructuredFamily('bride', { address: e.target.value })
                      }
                      placeholder="City or residence address"
                      className={`${INPUT_CLASS} resize-none`}
                    />
                  </div>
                </div>
              </div>
            )}
          </EditorAccordionCard>

          {/* 3. ANNOUNCEMENT */}
          <EditorAccordionCard
            title="Announcement"
            icon={<Megaphone className="w-4 h-4" />}
            open={openSections.announcement}
            onToggleOpen={() => toggleSection('announcement')}
            visible={editorConfig.showAnnouncement}
            onToggleVisible={(v) => updateConfig('showAnnouncement', v)}
          >
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1.5">
                Custom message (leave empty to hide)
              </label>
              <textarea
                rows={4}
                maxLength={1500}
                value={invitation.introduction}
                onChange={(e) => updateField('introduction', e.target.value)}
                placeholder="With the blessings of our elders and loved ones, we joyfully invite you to celebrate our wedding..."
                className={`${INPUT_CLASS} resize-none`}
              />
            </div>
          </EditorAccordionCard>

          {/* 4. CEREMONY */}
          <EditorAccordionCard
            title="Ceremony"
            icon={<Clock className="w-4 h-4" />}
            open={openSections.ceremony}
            onToggleOpen={() => toggleSection('ceremony')}
            badgeText={invitation.events.length > 0 ? `${invitation.events.length} events` : undefined}
          >
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Section heading
              </label>
              <input
                type="text"
                maxLength={60}
                value={editorConfig.ceremonyHeading}
                onChange={(e) => updateConfig('ceremonyHeading', e.target.value)}
                placeholder="Ceremony Info / Nikah / Wedding Pheras"
                className={INPUT_CLASS}
              />
              <p className="text-[11px] text-stone-500 mt-1.5">
                E.g.: Engagement Ceremony, Haldi, Nikah, Wedding Procession, Family Dinner
              </p>
            </div>

            <div className="space-y-3">
              {invitation.events.map((ev, idx) => (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/60 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-700">
                      Ceremony {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveEvent(ev.id)}
                      aria-label={`Remove ceremony ${idx + 1}`}
                      className="p-1 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] text-stone-500 mb-1">
                      Ceremony Title
                    </label>
                    <input
                      type="text"
                      value={ev.title}
                      onChange={(e) => handleUpdateEvent(ev.id, { title: e.target.value })}
                      placeholder="e.g. Nikah Ceremony / Wedding Pheras"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-stone-500 mb-1">
                      Ceremony Venue
                    </label>
                    <input
                      type="text"
                      value={ev.venueName}
                      onChange={(e) => handleUpdateEvent(ev.id, { venueName: e.target.value })}
                      placeholder="Venue or hall name"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-1">Date</label>
                      <div className="relative">
                        <input
                          type="date"
                          value={ev.date}
                          onChange={(e) => handleUpdateEvent(ev.id, { date: e.target.value })}
                          className={`${INPUT_CLASS} tabular-nums pr-8`}
                        />
                        {ev.date && (
                          <button
                            type="button"
                            onClick={() => handleUpdateEvent(ev.id, { date: '' })}
                            aria-label="Clear date"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-1">Time</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={ev.time}
                          onChange={(e) => handleUpdateEvent(ev.id, { time: e.target.value })}
                          placeholder="11:00 AM"
                          className={`${INPUT_CLASS} tabular-nums pr-8`}
                        />
                        {ev.time && (
                          <button
                            type="button"
                            onClick={() => handleUpdateEvent(ev.id, { time: '' })}
                            aria-label="Clear time"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={invitation.events.length >= 10}
              onClick={() => handleAddEvent()}
              className="w-full py-2.5 rounded-xl border border-dashed border-stone-300 hover:border-[#8C3D4B] hover:bg-rose-50/30 text-xs font-semibold text-stone-700 hover:text-[#8C3D4B] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Ceremony
            </button>

            {/* Real-Time Wedding Countdown Toggle */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border border-stone-200 bg-stone-50/50">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-stone-800">Wedding Countdown</p>
                <p className="text-[11px] text-stone-500">
                  Real-time countdown timer displayed in your Ceremony / Wedding section
                </p>
                {editorConfig.showWeddingCountdown && (
                  <p className="text-[11px] font-semibold text-[#8C3D4B] tabular-nums mt-1">
                    {liveWeddingCountdown.past
                      ? 'Celebrating today!'
                      : `Live: ${liveWeddingCountdown.days}d · ${liveWeddingCountdown.hours}h · ${liveWeddingCountdown.minutes}m · ${liveWeddingCountdown.seconds}s`}
                  </p>
                )}
              </div>
              <ToggleSwitch
                checked={editorConfig.showWeddingCountdown}
                onChange={(v) => updateConfig('showWeddingCountdown', v)}
                ariaLabel="Toggle wedding ceremony countdown timer"
              />
            </div>
          </EditorAccordionCard>

          {/* 5. PHOTO GALLERY */}
          <EditorAccordionCard
            title="Photo Gallery"
            icon={<ImageIcon className="w-4 h-4" />}
            open={openSections.gallery}
            onToggleOpen={() => toggleSection('gallery')}
            visible={editorConfig.showGallery}
            onToggleVisible={(v) => updateConfig('showGallery', v)}
            badgeText={`${invitation.gallery.length} / ${MAX_GALLERY_PHOTOS}`}
          >
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">Gallery Style</label>
              <SegmentedToggle
                value={editorConfig.galleryLayout}
                onChange={(val) => updateConfig('galleryLayout', val)}
                layoutId="gallery-layout-toggle"
                options={[
                  { value: 'grid', label: 'Grid', icon: <LayoutIconGrid /> },
                  { value: 'masonry', label: 'Collage', icon: <LayoutIconCollage /> },
                  { value: 'cards', label: '3D', icon: <LayoutIcon3D /> },
                ]}
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (draggedGalleryIdx === null) setIsDraggingGallery(true);
              }}
              onDragLeave={() => setIsDraggingGallery(false)}
              onDrop={handleGalleryDrop}
              className={`rounded-2xl transition-colors ${
                isDraggingGallery
                  ? 'p-2.5 border-2 border-dashed border-[#8C3D4B] bg-rose-50/40'
                  : ''
              }`}
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {invitation.gallery.map((photo, idx) => {
                  const isBeingDragged = draggedGalleryIdx === idx;
                  const isDropTarget = dragOverGalleryIdx === idx && draggedGalleryIdx !== idx;
                  return (
                    <div
                      key={photo.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedGalleryIdx(idx);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragOver={(e) => {
                        if (draggedGalleryIdx !== null) {
                          e.preventDefault();
                          e.stopPropagation();
                          if (dragOverGalleryIdx !== idx) setDragOverGalleryIdx(idx);
                        }
                      }}
                      onDrop={(e) => {
                        if (draggedGalleryIdx !== null) {
                          e.preventDefault();
                          e.stopPropagation();
                          handleGalleryTileDrop(idx);
                        }
                      }}
                      onDragEnd={() => {
                        setDraggedGalleryIdx(null);
                        setDragOverGalleryIdx(null);
                      }}
                      className={`relative aspect-square rounded-xl overflow-hidden border bg-stone-100 group transition-all cursor-grab active:cursor-grabbing ${
                        isDropTarget
                          ? 'border-[#8C3D4B] ring-2 ring-[#8C3D4B]/50 scale-[1.03]'
                          : isBeingDragged
                            ? 'opacity-45 border-stone-300 scale-95'
                            : 'border-stone-200'
                      }`}
                    >
                      <img
                        src={photo.url}
                        alt={photo.caption || `Gallery photo ${idx + 1}`}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />

                      {/* Top bar: Drag Grip + Order Number + Crop & Replace */}
                      <div className="absolute inset-x-0 top-0 p-1.5 bg-gradient-to-b from-black/65 via-black/30 to-transparent flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-black/55 text-white text-[10px] font-semibold tabular-nums">
                          <GripVertical className="w-2.5 h-2.5 opacity-80" />
                          {idx + 1}
                        </span>
                        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCropTarget({
                                mode: 'gallery',
                                photoId: photo.id,
                                imageSrc: photo.url,
                              });
                            }}
                            title="Crop & reposition photo"
                            className="w-6 h-6 rounded-md bg-white/95 hover:bg-white text-stone-800 flex items-center justify-center cursor-pointer shadow-xs"
                          >
                            <Crop className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              replacingPhotoIdRef.current = photo.id;
                              replaceGalleryPhotoInputRef.current?.click();
                            }}
                            title="Replace photo"
                            className="w-6 h-6 rounded-md bg-white/95 hover:bg-white text-stone-800 flex items-center justify-center cursor-pointer shadow-xs"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Bottom bar: Reorder arrows, caption edit & Delete */}
                      <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 via-black/45 to-transparent flex items-center justify-between opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        <div className="flex items-center gap-1">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveGalleryPhoto(idx, -1);
                              }}
                              title="Move left"
                              className="w-6 h-6 rounded-md bg-white/90 text-stone-800 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                          )}
                          {idx < invitation.gallery.length - 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveGalleryPhoto(idx, 1);
                              }}
                              title="Move right"
                              className="w-6 h-6 rounded-md bg-white/90 text-stone-800 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingCaptionPhotoId((cur) => (cur === photo.id ? null : photo.id));
                            }}
                            title="Edit caption"
                            className="w-6 h-6 rounded-md bg-white/90 text-stone-800 flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInvitation((prev) => ({
                              ...prev,
                              gallery: prev.gallery.filter((g) => g.id !== photo.id),
                            }));
                            if (editingCaptionPhotoId === photo.id) setEditingCaptionPhotoId(null);
                            setHasUnsavedChanges(true);
                            setSaveMessage('');
                          }}
                          title="Delete photo"
                          className="w-6 h-6 rounded-md bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {invitation.gallery.length < MAX_GALLERY_PHOTOS && (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => galleryPhotoInputRef.current?.click()}
                    className="aspect-square rounded-xl border-2 border-dashed border-stone-300 hover:border-[#8C3D4B] hover:bg-rose-50/30 flex flex-col items-center justify-center gap-1 text-stone-500 hover:text-[#8C3D4B] cursor-pointer transition-colors px-1 text-center"
                  >
                    <Upload className="w-4 h-4" />
                    <span className="text-[11px] font-medium leading-tight">
                      {uploadingPhoto && uploadProgress
                        ? `${uploadProgress.done}/${uploadProgress.total}...`
                        : 'Add Photos'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Inline Caption Editor for Selected Photo */}
            {editingCaptionPhotoId && (() => {
              const targetPhoto = invitation.gallery.find((p) => p.id === editingCaptionPhotoId);
              if (!targetPhoto) return null;
              return (
                <div className="flex items-center gap-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50/80">
                  <img
                    src={targetPhoto.url}
                    alt=""
                    className="w-9 h-9 rounded-lg object-cover shrink-0 border border-stone-200"
                  />
                  <input
                    type="text"
                    maxLength={140}
                    value={targetPhoto.caption}
                    onChange={(e) =>
                      updateField(
                        'gallery',
                        invitation.gallery.map((g) =>
                          g.id === targetPhoto.id ? { ...g, caption: e.target.value } : g
                        )
                      )
                    }
                    placeholder="Write a photo caption..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#8C3D4B]"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingCaptionPhotoId(null)}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-medium cursor-pointer shrink-0"
                  >
                    Done
                  </button>
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                {invitation.gallery.length < MAX_GALLERY_PHOTOS && (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => galleryPhotoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-xs font-medium text-stone-800 cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#8C3D4B]" />
                    {uploadingPhoto && uploadProgress
                      ? `Uploading ${uploadProgress.done}/${uploadProgress.total}...`
                      : 'Upload Multiple Photos'}
                  </button>
                )}
                {invitation.gallery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => updateField('gallery', [])}
                    className="text-xs text-stone-500 hover:text-rose-600 cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowCuratedGallery((s) => !s)}
                className="text-xs font-medium text-[#8C3D4B] hover:underline cursor-pointer shrink-0"
              >
                {showCuratedGallery ? 'Hide curated' : '+ Curated photos'}
              </button>
            </div>
            <p className="text-[11px] text-stone-500">
              Drag photos to reorder, crop or replace any shot, or drop up to {MAX_GALLERY_PHOTOS} JPG, PNG, GIF, WebP, or HEIC images ({invitation.gallery.length}/{MAX_GALLERY_PHOTOS}).
            </p>

            {showCuratedGallery && (
              <div className="grid grid-cols-6 gap-2 pt-2 border-t border-stone-100">
                {CURATED_PHOTO_CHOICES.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      if (invitation.gallery.length >= MAX_GALLERY_PHOTOS) return;
                      updateField('gallery', [
                        ...invitation.gallery,
                        {
                          id: `g-cur-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                          url: p.url,
                          caption: p.label,
                        },
                      ]);
                    }}
                    title={`Add ${p.label}`}
                    className="aspect-square rounded-lg overflow-hidden border border-stone-200 hover:border-[#8C3D4B] cursor-pointer"
                  >
                    <img
                      src={p.url}
                      alt={p.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </EditorAccordionCard>

          {/* 6. WEDDING RECEPTION */}
          <EditorAccordionCard
            title="Wedding Reception"
            icon={<PartyPopper className="w-4 h-4" />}
            open={openSections.reception}
            onToggleOpen={() => toggleSection('reception')}
            visible={editorConfig.showReception}
            onToggleVisible={(v) => updateConfig('showReception', v)}
          >
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">Event Type</label>
              <SegmentedToggle
                value={editorConfig.partyType}
                onChange={(val) => updateConfig('partyType', val)}
                layoutId="party-type-toggle"
                options={[
                  { value: 'wedding', label: 'Wedding Reception' },
                  { value: 'celebration', label: 'Celebration Party' },
                  { value: 'engagement', label: 'Engagement Party' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Section heading
              </label>
              <input
                type="text"
                maxLength={60}
                value={editorConfig.receptionHeading}
                onChange={(e) => updateConfig('receptionHeading', e.target.value)}
                placeholder="Reception Info / Walima"
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Event Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={invitation.weddingDate}
                    onChange={(e) => {
                      updateField('weddingDate', e.target.value);
                      updateField('receptionDate', e.target.value);
                    }}
                    className={`${INPUT_CLASS} tabular-nums pr-8`}
                  />
                  {invitation.weddingDate && (
                    <button
                      type="button"
                      onClick={() => updateField('weddingDate', '')}
                      aria-label="Clear event date"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Event time
                </label>
                <div className="relative">
                  <input
                    type="time"
                    value={editorConfig.receptionTime}
                    onChange={(e) => updateConfig('receptionTime', e.target.value)}
                    className={`${INPUT_CLASS} tabular-nums pr-8`}
                  />
                  {editorConfig.receptionTime && (
                    <button
                      type="button"
                      onClick={() => updateConfig('receptionTime', '')}
                      aria-label="Clear event time"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Time Format */}
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-medium text-stone-700">Time format</label>
              <div className="w-44">
                <SegmentedToggle
                  value={editorConfig.timeFormat}
                  onChange={(val) => updateConfig('timeFormat', val)}
                  layoutId="time-format-toggle"
                  size="sm"
                  options={[
                    { value: '24h', label: '24-hour' },
                    { value: '12h', label: 'AM/PM' },
                  ]}
                />
              </div>
            </div>

            {/* Welcome & Reception Times Card */}
            <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/50 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-stone-800">
                    Welcome &amp; reception times
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Show side-by-side arrival and banquet start times
                  </p>
                </div>
                <ToggleSwitch
                  checked={editorConfig.showWelcomeReceptionTimes}
                  onChange={(v) => updateConfig('showWelcomeReceptionTimes', v)}
                  ariaLabel="Toggle welcome and reception times"
                />
              </div>
              {editorConfig.showWelcomeReceptionTimes && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div>
                    <label className="block text-[11px] text-stone-500 mb-1">Welcome Time</label>
                    <input
                      type="time"
                      value={editorConfig.welcomeTime}
                      onChange={(e) => updateConfig('welcomeTime', e.target.value)}
                      className={`${INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-500 mb-1">Reception Time</label>
                    <input
                      type="time"
                      value={editorConfig.receptionStartTime}
                      onChange={(e) => updateConfig('receptionStartTime', e.target.value)}
                      className={`${INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Reception Countdown Toggle */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border border-stone-200 bg-stone-50/50">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-stone-800">Reception Countdown</p>
                <p className="text-[11px] text-stone-500">
                  Real-time days, hours, minutes &amp; seconds timer in Reception Info
                </p>
                {editorConfig.showCountdown && (
                  <p className="text-[11px] font-semibold text-[#8C3D4B] tabular-nums mt-1">
                    {liveReceptionCountdown.past
                      ? 'Celebrating today!'
                      : `Live: ${liveReceptionCountdown.days}d · ${liveReceptionCountdown.hours}h · ${liveReceptionCountdown.minutes}m · ${liveReceptionCountdown.seconds}s`}
                  </p>
                )}
              </div>
              <ToggleSwitch
                checked={editorConfig.showCountdown}
                onChange={(v) => updateConfig('showCountdown', v)}
                ariaLabel="Toggle reception countdown timer"
              />
            </div>

            <hr className="border-stone-100" />

            {/* Venue & Map */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Venue heading
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={invitation.venueName}
                  onChange={(e) => updateField('venueName', e.target.value)}
                  placeholder="e.g. The Oberoi Udaivilas Palace"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Address</label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={invitation.venueAddress}
                  onChange={(e) => updateField('venueAddress', e.target.value)}
                  placeholder="Full street address, city, state"
                  className={`${INPUT_CLASS} resize-none`}
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#8C3D4B]" />
                  <span className="text-xs font-semibold text-stone-800">Map</span>
                </div>
                <ToggleSwitch
                  checked={editorConfig.showMap}
                  onChange={(v) => updateConfig('showMap', v)}
                  ariaLabel="Toggle embedded Google map"
                />
              </div>

              {editorConfig.showMap && (
                <div className="space-y-2.5">
                  <div className="h-40 rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                    <iframe
                      title="Venue map preview"
                      src={mapsEmbedUrl}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="w-full h-full border-0"
                    />
                  </div>

                  <div className="flex items-start justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80">
                    <div className="flex items-start gap-2 text-xs text-amber-900">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        Map pin not accurate? Paste your exact Google Maps share link for directions.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingMapUrl((v) => !v)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/60 shrink-0 cursor-pointer"
                    >
                      {editingMapUrl ? 'Close' : 'Change'}
                    </button>
                  </div>

                  {editingMapUrl && (
                    <input
                      type="url"
                      maxLength={500}
                      value={invitation.mapsUrl}
                      onChange={(e) => updateField('mapsUrl', e.target.value)}
                      placeholder="https://maps.google.com/..."
                      className={INPUT_CLASS}
                    />
                  )}
                </div>
              )}
            </div>
          </EditorAccordionCard>

          {/* 7. RSVP */}
          <EditorAccordionCard
            title="RSVP"
            icon={<ClipboardCheck className="w-4 h-4" />}
            open={openSections.rsvp}
            onToggleOpen={() => toggleSection('rsvp')}
            visible={editorConfig.showRsvp}
            onToggleVisible={(v) => updateConfig('showRsvp', v)}
          >
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200/80 text-xs text-stone-600">
              <span>
                Guests can confirm attendance directly on the invitation.
              </span>
              <Link
                to="/dashboard?tab=guests"
                className="font-semibold text-[#8C3D4B] hover:underline whitespace-nowrap shrink-0"
              >
                Guest Management →
              </Link>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">Display style</label>
              <SegmentedToggle
                value={editorConfig.rsvpDisplayMode}
                onChange={(val) => updateConfig('rsvpDisplayMode', val)}
                layoutId="rsvp-display-style"
                options={[
                  { value: 'button', label: 'Button (Popup Modal)' },
                  { value: 'inline', label: 'Inline Form' },
                ]}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-stone-700">
                People per invitation
              </label>
              <SegmentedToggle
                value={editorConfig.rsvpGuestLimitMode}
                onChange={(val) => updateConfig('rsvpGuestLimitMode', val)}
                layoutId="rsvp-limit-mode"
                options={[
                  { value: 'unlimited', label: 'Guest chooses' },
                  { value: 'limited', label: 'Set a limit' },
                ]}
              />
              {editorConfig.rsvpGuestLimitMode === 'limited' && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200">
                  <span className="text-xs text-stone-700">Maximum guests per RSVP</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={editorConfig.rsvpMaxGuests}
                    onChange={(e) =>
                      updateConfig(
                        'rsvpMaxGuests',
                        Math.max(1, Math.min(20, Number(e.target.value) || 1))
                      )
                    }
                    className="w-20 px-2.5 py-1.5 text-sm text-center bg-white border border-stone-200 rounded-lg tabular-nums"
                  />
                </div>
              )}
            </div>

            {/* Additional Guest Questions */}
            <div className="pt-2 border-t border-stone-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-stone-800">
                  Additional Guest Questions
                </p>
                <span className="text-[11px] text-stone-400">
                  {(invitation.customQuestions || []).length} added
                </span>
              </div>

              {(invitation.customQuestions || []).length > 0 && (
                <div className="space-y-2">
                  {(invitation.customQuestions || []).map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50/70"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-stone-900 truncate">{q.label}</p>
                        <p className="text-[11px] text-stone-500">
                          {q.type === 'yes_no'
                            ? 'Yes / No'
                            : q.type === 'multiple_choice'
                              ? `Choices: ${q.options.join(', ')}`
                              : 'Short text'}
                          {q.required ? ' · Required' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomQuestion(q.id)}
                        aria-label={`Remove question ${q.label}`}
                        className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setQuestionModalOpen(true)}
                className="w-full py-2.5 rounded-xl border border-dashed border-stone-300 hover:border-[#8C3D4B] hover:bg-rose-50/30 text-xs font-semibold text-stone-700 hover:text-[#8C3D4B] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Question
              </button>
            </div>
          </EditorAccordionCard>

          {/* 8. DRESS CODE */}
          <EditorAccordionCard
            title="Dress Code"
            icon={<Shirt className="w-4 h-4" />}
            open={openSections.dressCode}
            onToggleOpen={() => toggleSection('dressCode')}
            visible={editorConfig.showDressCode}
            onToggleVisible={(v) => updateConfig('showDressCode', v)}
          >
            {!editorConfig.showDressCode ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50/75 border border-amber-200/70 text-xs text-amber-900">
                Enable to suggest attire colors to guests based on your wedding color palette.
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Section heading
                    </label>
                    <input
                      type="text"
                      value={editorConfig.dressCodeHeading}
                      onChange={(e) => updateConfig('dressCodeHeading', e.target.value)}
                      placeholder="Dress Code"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Attire description
                    </label>
                    <input
                      type="text"
                      value={editorConfig.dressCodeSubtitle}
                      onChange={(e) => updateConfig('dressCodeSubtitle', e.target.value)}
                      placeholder="e.g. Indian Festive & Pastels"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-2">
                    Selected Color Palette ({editorConfig.dressCodeColors.length}/6)
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {editorConfig.dressCodeColors.map((hex, i) => (
                      <div key={`${hex}-${i}`} className="relative group">
                        <span
                          className="block w-9 h-9 rounded-full border border-stone-300 shadow-xs"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateConfig(
                              'dressCodeColors',
                              editorConfig.dressCodeColors.filter((_, idx) => idx !== i)
                            )
                          }
                          aria-label={`Remove color ${hex}`}
                          className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-stone-900 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}

                    {editorConfig.dressCodeColors.length < 6 && (
                      <label
                        title="Pick custom color"
                        className="w-9 h-9 rounded-full border-2 border-dashed border-stone-300 hover:border-[#8C3D4B] flex items-center justify-center text-stone-500 hover:text-[#8C3D4B] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <input
                          type="color"
                          className="sr-only"
                          onChange={(e) => {
                            const nextHex = e.target.value;
                            if (!editorConfig.dressCodeColors.includes(nextHex)) {
                              updateConfig('dressCodeColors', [
                                ...editorConfig.dressCodeColors,
                                nextHex,
                              ]);
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] text-stone-500 mb-1.5">Suggested swatches</p>
                  <div className="flex flex-wrap gap-2">
                    {DRESS_CODE_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          if (
                            editorConfig.dressCodeColors.length < 6 &&
                            !editorConfig.dressCodeColors.includes(hex)
                          ) {
                            updateConfig('dressCodeColors', [
                              ...editorConfig.dressCodeColors,
                              hex,
                            ]);
                          }
                        }}
                        className="w-7 h-7 rounded-full border border-stone-200 hover:scale-110 transition-transform cursor-pointer"
                        style={{ backgroundColor: hex }}
                        title={`Add ${hex}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </EditorAccordionCard>

          {/* 9. WEDDING DAY SCHEDULE */}
          <EditorAccordionCard
            title="Wedding Day Schedule"
            icon={<ListOrdered className="w-4 h-4" />}
            open={openSections.schedule}
            onToggleOpen={() => toggleSection('schedule')}
            visible={editorConfig.showSchedule}
            onToggleVisible={(v) => updateConfig('showSchedule', v)}
          >
            {!editorConfig.showSchedule ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50/75 border border-amber-200/70 text-xs text-amber-900">
                Enable to display a chronological timeline of the wedding day for your guests.
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Section title
                  </label>
                  <input
                    type="text"
                    value={editorConfig.scheduleHeading}
                    onChange={(e) => updateConfig('scheduleHeading', e.target.value)}
                    placeholder="Wedding Day Schedule"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-2">
                  {invitation.events.map((ev, idx) => (
                    <div
                      key={ev.id}
                      className="flex items-center gap-2 p-2 rounded-xl border border-stone-200 bg-stone-50/60"
                    >
                      <input
                        type="text"
                        value={ev.time}
                        onChange={(e) => handleUpdateEvent(ev.id, { time: e.target.value })}
                        placeholder="11:00 AM"
                        className="w-24 sm:w-28 px-2.5 py-2 text-xs bg-white border border-stone-200 rounded-lg tabular-nums focus:outline-none focus:border-[#8C3D4B]"
                      />
                      <input
                        type="text"
                        value={ev.title}
                        onChange={(e) => handleUpdateEvent(ev.id, { title: e.target.value })}
                        placeholder="Milestone title"
                        className="flex-1 min-w-0 px-2.5 py-2 text-xs bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#8C3D4B]"
                      />
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveEvent(idx, -1)}
                          aria-label="Move up"
                          className="p-1.5 text-stone-400 hover:text-stone-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === invitation.events.length - 1}
                          onClick={() => handleMoveEvent(idx, 1)}
                          aria-label="Move down"
                          className="p-1.5 text-stone-400 hover:text-stone-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveEvent(ev.id)}
                          aria-label="Remove entry"
                          className="p-1.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleApplyScheduleSuggestions}
                    className="py-2.5 px-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-medium text-stone-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#8C3D4B]" />
                    Use suggestions
                  </button>
                  <button
                    type="button"
                    disabled={invitation.events.length >= 10}
                    onClick={() => handleAddEvent({ title: 'New Milestone', time: '06:00 PM' })}
                    className="py-2.5 px-3 rounded-xl border border-dashed border-stone-300 hover:border-[#8C3D4B] text-xs font-semibold text-stone-700 hover:text-[#8C3D4B] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add entry
                  </button>
                </div>
              </div>
            )}
          </EditorAccordionCard>

          {/* 10. GUESTBOOK */}
          <EditorAccordionCard
            title="Guestbook"
            icon={<BookOpen className="w-4 h-4" />}
            open={openSections.guestbook}
            onToggleOpen={() => toggleSection('guestbook')}
            visible={editorConfig.showGuestbook}
            onToggleVisible={(v) => updateConfig('showGuestbook', v)}
          >
            <Link
              to="/dashboard?tab=guests"
              className="flex items-center justify-between gap-3 p-4 rounded-xl border border-stone-200 bg-stone-50/70 hover:bg-stone-100/70 transition-colors"
            >
              <div>
                <p className="text-sm font-semibold text-stone-900 tabular-nums">
                  {wishes.length} {wishes.length === 1 ? 'wish' : 'wishes'} received
                </p>
                <p className="text-xs text-stone-500 mt-0.5">
                  View, moderate, and read blessings left by your guests
                </p>
              </div>
              <span className="text-xs font-semibold text-[#8C3D4B] whitespace-nowrap">
                Manage →
              </span>
            </Link>
          </EditorAccordionCard>

          {/* 11. GIFT BOX */}
          <EditorAccordionCard
            title={editorConfig.giftBoxTitle || 'Gift Box'}
            icon={<Gift className="w-4 h-4" />}
            open={openSections.giftBox}
            onToggleOpen={() => toggleSection('giftBox')}
            visible={editorConfig.showGiftBox}
            onToggleVisible={(v) => updateConfig('showGiftBox', v)}
            editableTitle
            onEditTitle={() => {
              setOpenSections((prev) => ({ ...prev, giftBox: true }));
              setEditingGiftTitle((v) => !v);
            }}
          >
            {editingGiftTitle && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editorConfig.giftBoxTitle}
                  onChange={(e) => updateConfig('giftBoxTitle', e.target.value)}
                  placeholder="Gift Box / Wedding Blessings / Shagun"
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() => setEditingGiftTitle(false)}
                  className="px-3 py-2.5 text-xs font-semibold rounded-xl bg-stone-900 text-white cursor-pointer"
                >
                  Save
                </button>
              </div>
            )}

            {!editorConfig.showGiftBox ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50/75 border border-amber-200/70 text-xs text-amber-900">
                This section shows gift details or QR cards for guests who wish to send wedding blessings.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-stone-700">Display style</label>
                  <SegmentedToggle
                    value={editorConfig.giftBoxMode}
                    onChange={(val) => updateConfig('giftBoxMode', val)}
                    layoutId="gift-box-mode"
                    options={[
                      { value: 'box', label: 'Interactive Gift Box' },
                      { value: 'envelope', label: 'Blessing Registry' },
                    ]}
                  />
                </div>

                {editorConfig.giftMethods.length > 0 && (
                  <div className="space-y-2">
                    {editorConfig.giftMethods.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-stone-200 bg-stone-50/70"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-stone-900 truncate">
                            {m.label} · {m.accountName}
                          </p>
                          <p className="text-[11px] text-stone-500 truncate">
                            {[m.bankOrUpi, m.accountNumber, m.note].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateConfig(
                              'giftMethods',
                              editorConfig.giftMethods.filter((item) => item.id !== m.id)
                            )
                          }
                          aria-label={`Remove ${m.label}`}
                          className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setGiftModalOpen(true)}
                  className="w-full py-2.5 rounded-xl border border-dashed border-stone-300 hover:border-[#8C3D4B] hover:bg-rose-50/30 text-xs font-semibold text-stone-700 hover:text-[#8C3D4B] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add gift method (UPI / Bank / Registry)
                </button>
              </div>
            )}
          </EditorAccordionCard>

          {/* 12. THANK YOU NOTE */}
          <EditorAccordionCard
            title="Thank You Note"
            icon={<MessageSquareHeart className="w-4 h-4" />}
            open={openSections.thankYou}
            onToggleOpen={() => toggleSection('thankYou')}
            visible={editorConfig.showThankYou}
            onToggleVisible={(v) => updateConfig('showThankYou', v)}
          >
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1.5">
                Thank You Message
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={editorConfig.thankYouMessage}
                onChange={(e) => updateConfig('thankYouMessage', e.target.value)}
                placeholder="Your presence would be the greatest gift we could receive!"
                className={`${INPUT_CLASS} resize-none`}
              />
            </div>
          </EditorAccordionCard>

          {/* 13. BACKGROUND MUSIC */}
          <EditorAccordionCard
            title="Background Music"
            icon={<Music className="w-4 h-4" />}
            open={openSections.music}
            onToggleOpen={() => toggleSection('music')}
            visible={invitation.musicEnabled}
            onToggleVisible={(enabled) => {
              if (!enabled) musicEngine.stop();
              updateField('musicEnabled', enabled);
            }}
            badgeText={
              !invitation.musicEnabled
                ? 'Off'
                : editorConfig.musicSource === 'youtube' && editorConfig.youtubeTitle
                  ? editorConfig.youtubeTitle.slice(0, 18)
                  : editorConfig.musicSource === 'custom' && editorConfig.customAudioName
                    ? editorConfig.customAudioName.slice(0, 18)
                    : activeTrack.title.split('—')[0].trim()
            }
          >
            <CustomMusicSection
              musicEnabled={invitation.musicEnabled}
              musicSource={editorConfig.musicSource}
              selectedTrackId={invitation.musicTrackId}
              customAudioName={editorConfig.customAudioName}
              customAudioSize={editorConfig.customAudioSize}
              customAudioDuration={editorConfig.customAudioDuration}
              customAudioUrl={customAudioUrl}
              loadingCustomAudio={loadingCustomAudio}
              youtubeUrl={editorConfig.youtubeUrl}
              youtubeVideoId={editorConfig.youtubeVideoId}
              youtubeTitle={editorConfig.youtubeTitle}
              youtubeThumbnail={editorConfig.youtubeThumbnail}
              youtubeDuration={editorConfig.youtubeDuration}
              clipStart={editorConfig.musicClipStart}
              clipEnd={editorConfig.musicClipEnd}
              volume={editorConfig.musicVolume}
              loop={editorConfig.musicLoop}
              onToggleEnabled={(enabled) => {
                if (!enabled) musicEngine.stop();
                updateField('musicEnabled', enabled);
              }}
              onChangeSource={(src) => updateConfig('musicSource', src)}
              onSelectBuiltinTrack={(trackId) => {
                updateField('musicTrackId', trackId);
                updateConfig('musicSource', 'builtin');
              }}
              onUploadCustomAudio={handleUploadCustomAudio}
              onDeleteCustomAudio={handleDeleteCustomAudio}
              onImportYouTubeSong={handleImportYouTubeSong}
              onUpdateYouTubeMeta={handleUpdateYouTubeMeta}
              onDeleteYouTubeSong={handleDeleteYouTubeSong}
              onChangeClipRange={handleChangeClipRange}
              onChangeVolume={(vol) => updateConfig('musicVolume', vol)}
              onChangeLoop={(lp) => updateConfig('musicLoop', lp)}
            />
          </EditorAccordionCard>

          {/* 14. ENVELOPE */}
          <EditorAccordionCard
            title="Envelope"
            icon={<Mail className="w-4 h-4" />}
            open={openSections.envelope}
            onToggleOpen={() => toggleSection('envelope')}
          >
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Greeting</label>
              <input
                type="text"
                maxLength={80}
                value={editorConfig.envelopeGreeting}
                onChange={(e) => updateConfig('envelopeGreeting', e.target.value)}
                placeholder="Cordially Invites"
                className={INPUT_CLASS}
              />
              <p className="text-[11px] text-stone-500 mt-1.5">
                Applies to all guests. To customize a greeting per guest, edit in{' '}
                <Link to="/dashboard?tab=guests" className="text-[#8C3D4B] font-medium hover:underline">
                  Guest Management
                </Link>
                .
              </p>
            </div>

            <div className="pt-2 space-y-2">
              <label className="block text-xs font-medium text-stone-700">
                Opening Animation Style
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {OPENING_OPTIONS.map((opt) => {
                  const active = invitation.design.openingStyle === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateDesign('openingStyle', opt.value)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#8C3D4B] bg-[#8C3D4B]/6'
                          : 'border-stone-200 bg-white hover:bg-stone-50'
                      }`}
                    >
                      <p className="text-xs font-semibold text-stone-900">{opt.label}</p>
                      <p className="text-[11px] text-stone-500 mt-0.5">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </EditorAccordionCard>

          {/* 15. SOCIAL SHARE PREVIEW */}
          <EditorAccordionCard
            title="Social Share Preview"
            icon={<Share2 className="w-4 h-4" />}
            open={openSections.socialShare}
            onToggleOpen={() => toggleSection('socialShare')}
          >
            <SegmentedToggle
              value={editorConfig.ogPreviewMode}
              onChange={(val) => updateConfig('ogPreviewMode', val)}
              layoutId="og-preview-mode"
              options={[
                { value: 'envelope', label: 'Envelope' },
                { value: 'photo', label: 'Your photo' },
              ]}
            />

            {/* Live Scaled 1200x630 OpenGraph Card Preview */}
            <div className="rounded-xl overflow-hidden border border-stone-200 bg-white shadow-xs">
              <div
                className="relative aspect-[1200/630] w-full overflow-hidden flex items-center justify-center text-center p-6"
                style={{ backgroundColor: invitation.design.backgroundColor }}
              >
                <img
                  src={
                    editorConfig.ogPreviewMode === 'photo'
                      ? invitation.couplePhoto || activeTemplate.sampleCouple.couplePhoto
                      : activeTemplate.design.backgroundImage ||
                        invitation.couplePhoto ||
                        activeTemplate.sampleCouple.couplePhoto
                  }
                  alt="Social share preview"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/30" />
                <div className="relative z-10 text-white max-w-md">
                  <p className="text-[10px] tracking-[0.28em] uppercase text-white/80 mb-2">
                    {editorConfig.envelopeGreeting || 'Cordially Invites'}
                  </p>
                  <p
                    className="text-3xl sm:text-4xl leading-tight"
                    style={{ fontFamily: invitation.design.headingFont }}
                  >
                    {coupleDisplayNames}
                  </p>
                  <p className="text-xs tracking-[0.18em] uppercase text-amber-100/90 mt-2.5 tabular-nums">
                    {formattedEventDate}
                  </p>
                </div>
              </div>
              <div className="px-4 py-3 bg-stone-50 border-t border-stone-200/80">
                <p className="text-[11px] uppercase tracking-wider text-stone-400">
                  apnainvite.app
                </p>
                <p className="text-sm font-semibold text-stone-900 mt-0.5 truncate">
                  {coupleDisplayNames} — Wedding Invitation
                </p>
                <p className="text-xs text-stone-500 mt-0.5 truncate">
                  {formattedEventDate} · {invitation.venueName || 'Wedding Venue'}
                </p>
              </div>
            </div>
          </EditorAccordionCard>
        </main>
      ) : (
        /* ==================== DIRECT AUTO-ADAPTABLE LIVE PREVIEW ==================== */
        <main className="flex-1 w-full pb-20 lg:pb-8">
          {/* Responsive Viewport & Replay Toolbar */}
          <div className="sticky top-15 sm:top-16 z-20 bg-[#F6F5F3]/95 backdrop-blur-md border-b border-stone-200/75 px-4 py-2 flex items-center justify-between gap-3">
            <div className="hidden md:flex items-center gap-1.5 bg-white p-1 rounded-xl border border-stone-200">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  previewViewport === 'desktop'
                    ? 'bg-[#8C3D4B] text-white'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  previewViewport === 'mobile'
                    ? 'bg-[#8C3D4B] text-white'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Mobile
              </button>
            </div>

            <p className="text-xs text-stone-500 truncate">
              Live Preview · Changes reflect instantaneously
            </p>

            <button
              type="button"
              onClick={() => {
                musicEngine.stop();
                setPreviewStartOpened(false);
                setPreviewKey((k) => k + 1);
              }}
              className="px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-medium text-stone-700 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#8C3D4B]" />
              Replay Opening
            </button>
          </div>

          <div
            className={
              previewViewport === 'mobile'
                ? 'max-w-[430px] mx-auto my-5 rounded-[34px] border-[8px] border-stone-900 shadow-2xl overflow-hidden bg-white'
                : 'w-full'
            }
          >
            <WeddingWebsiteView
              key={`preview-${previewKey}-${invitation.templateId}-${previewViewport}`}
              invitation={invitation}
              editorConfig={editorConfig}
              customAudioUrl={customAudioUrl}
              customQuestions={invitation.customQuestions || []}
              wishes={wishes}
              isPreviewMode
              containerMode={previewViewport === 'mobile' ? 'modal' : 'demo-page'}
              viewportMode={previewViewport}
              startOpened={previewStartOpened}
            />
          </div>
        </main>
      )}

      {/* ==================== MOBILE STICKY BOTTOM BAR (CHUNGDOI FORMAT) ==================== */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xl border-t border-stone-200 px-3 py-2 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() =>
            invitation.status === 'published'
              ? persistInvitation('published')
              : persistInvitation()
          }
          className={`h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60 transition-colors ${
            invitation.status === 'published' && hasUnsavedChanges
              ? 'border-[#8C3D4B] bg-[#8C3D4B] text-white'
              : invitation.status === 'published'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-stone-200 bg-white text-stone-700'
          }`}
        >
          {saving ? (
            <span>...</span>
          ) : invitation.status === 'published' ? (
            <>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Republish</span>
            </>
          ) : hasUnsavedChanges ? (
            <>
              <Save className="w-3.5 h-3.5 text-[#8C3D4B]" />
              <span>Save</span>
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Saved</span>
            </>
          )}
        </button>

        <div className="flex-1 max-w-[230px]">
          <SegmentedToggle
            value={workspaceMode}
            onChange={(next) => {
              setWorkspaceMode(next);
              if (next === 'edit') musicEngine.stop();
            }}
            layoutId="mobile-edit-preview-pill"
            pill
            size="sm"
            options={[
              { value: 'edit', label: 'Edit', icon: <Pencil className="w-3.5 h-3.5" /> },
              { value: 'preview', label: 'Preview', icon: <Eye className="w-3.5 h-3.5" /> },
            ]}
          />
        </div>

        <button
          type="button"
          onClick={() => setDesignModalOpen(true)}
          aria-label="Design settings"
          className="w-10 h-10 rounded-xl border border-stone-200 bg-white text-stone-700 flex items-center justify-center cursor-pointer shrink-0"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* ==================== MODALS ==================== */}
      <ImageCropModal
        open={Boolean(cropTarget)}
        title={
          cropTarget?.mode === 'hero'
            ? 'Crop & Reposition Hero Photo'
            : 'Crop & Reposition Gallery Photo'
        }
        imageSrc={cropTarget?.imageSrc || ''}
        initialAspect={cropTarget?.mode === 'hero' ? 'portrait' : 'square'}
        initialFocalX={cropTarget?.mode === 'hero' ? editorConfig.heroPhotoPosition.x : 50}
        initialFocalY={cropTarget?.mode === 'hero' ? editorConfig.heroPhotoPosition.y : 50}
        showFitToggle={cropTarget?.mode === 'hero'}
        initialFit={editorConfig.heroPhotoFit}
        onClose={() => setCropTarget(null)}
        onApply={(result) => {
          if (!cropTarget) return;
          if (cropTarget.mode === 'hero') {
            updateField('couplePhoto', result.croppedDataUrl);
            updateConfig('heroPhotoPosition', { x: result.focalX, y: result.focalY });
            if (result.fit) updateConfig('heroPhotoFit', result.fit);
            setSaveMessage('Hero photo framing updated.');
          } else if (cropTarget.photoId) {
            setInvitation((prev) => ({
              ...prev,
              gallery: prev.gallery.map((g) =>
                g.id === cropTarget.photoId ? { ...g, url: result.croppedDataUrl } : g
              ),
            }));
            setHasUnsavedChanges(true);
            setSaveMessage('Gallery photo cropped.');
          }
          setCropTarget(null);
        }}
      />

      <ChangeTemplateModal
        open={templateModalOpen}
        currentTemplateId={invitation.templateId}
        onClose={() => setTemplateModalOpen(false)}
        onSelectTemplate={handleSwitchTemplate}
      />

      <ShareInvitationModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        invitation={invitation}
        editorConfig={editorConfig}
        publicUrl={publicUrl}
        saving={saving}
        hasUnsavedChanges={hasUnsavedChanges}
        slugStatus={slugStatus}
        onSlugChange={(nextSlug) => {
          updateField('slug', nextSlug);
          setSlugStatus('idle');
        }}
        onCheckSlug={handleCheckSlug}
        onSave={() => persistInvitation()}
        onRepublish={() => persistInvitation('published')}
        onTogglePublish={() =>
          persistInvitation(invitation.status === 'published' ? 'draft' : 'published')
        }
      />

      <MusicPickerModal
        open={musicModalOpen}
        onClose={() => {
          setMusicModalOpen(false);
          musicEngine.stop();
          setTestingTrackId(null);
        }}
        selectedTrackId={invitation.musicTrackId}
        musicEnabled={invitation.musicEnabled}
        testingTrackId={testingTrackId}
        onSelectTrack={(trackId) => {
          updateField('musicTrackId', trackId);
          updateConfig('musicSource', 'builtin');
        }}
        onToggleEnabled={(enabled) => updateField('musicEnabled', enabled)}
        onToggleTest={handleToggleTrackTest}
      />

      <DesignStyleModal
        open={designModalOpen}
        onClose={() => setDesignModalOpen(false)}
        invitation={invitation}
        onUpdateDesign={updateDesign}
        onUpdateField={updateField}
      />

      <GiftMethodModal
        open={giftModalOpen}
        onClose={() => setGiftModalOpen(false)}
        onAdd={(item: GiftMethodItem) =>
          updateConfig('giftMethods', [...editorConfig.giftMethods, item])
        }
      />

      <CustomQuestionModal
        open={questionModalOpen}
        onClose={() => setQuestionModalOpen(false)}
        onAdd={handleAddCustomQuestion}
      />
    </div>
  );
}
