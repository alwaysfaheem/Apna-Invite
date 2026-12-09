import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Eye,
  Monitor,
  Smartphone,
  X,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Navbar } from '../components/common/Navbar';
import { LiquidAmbientBackdrop } from '../components/common/LiquidAmbientBackdrop';
import { WEDDING_TEMPLATES, createInvitationFromTemplate, getTemplateById } from '../data/templates';
import { WEDDING_PHOTOS } from '../data/assets';
import { TemplateCardPreview } from '../components/invitation/TemplateCardPreview';
import { WeddingWebsiteView } from '../components/invitation/WeddingWebsiteView';
import { DevicePreviewFrame } from '../components/invitation/DevicePreviewFrame';
import { TemplateCategory, TemplateDefinition } from '../types/wedding';

const FEATURED_CATEGORIES: Array<'Featured' | TemplateCategory> = [
  'Featured',
  'Traditional Indian',
  'Royal Wedding',
  'Floral Wedding',
  'Minimalist',
  'Muslim Wedding',
  'Destination Wedding',
];

const FAQ_ITEMS = [
  {
    q: 'Is every template and feature really 100% free?',
    a: `Yes. All ${WEDDING_TEMPLATES.length} wedding templates, the live editor, custom unique URLs, background music, photo gallery, guest list manager, personalised guest links, and RSVP tracking are completely free with no subscriptions, paid tiers, or watermarks.`,
  },
  {
    q: 'Can I switch templates after I have already entered our wedding details?',
    a: 'Yes. Inside the editor or dashboard, click Switch Template at any time. Your couple names, family details, event schedule, venue, gallery photos, and custom URL stay intact while the visual theme updates immediately.',
  },
  {
    q: 'How do personalised guest invitation links work?',
    a: 'Add guests manually or import a CSV list in your dashboard. Each guest automatically receives a personalised link (for example, /invite/rahul-weds-priya?guest=ab34cd) that greets them by name on the opening screen and pre-fills their RSVP.',
  },
  {
    q: 'Will background music work on mobile browsers and WhatsApp links?',
    a: 'Yes. Because modern browsers block automatic audio before user interaction, our wedding music starts gracefully the moment your guest clicks Open Invitation on the animated opening screen, with a convenient play/pause button always visible.',
  },
  {
    q: 'Are there any hosting or storage limits on the free infrastructure?',
    a: 'We transparently run on Google Firebase free-tier Firestore infrastructure. To keep every invitation fast and well within free daily read/write quotas and the 1MB Firestore document limit, uploaded photos are automatically optimised in your browser (up to 12 gallery photos per invitation) and guest lists comfortably support hundreds of invitees.',
  },
];

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 320, damping: 28 };

export function HomePage() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState<'Featured' | TemplateCategory>('Featured');
  const [previewTemplate, setPreviewTemplate] = useState<TemplateDefinition | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewKey, setPreviewKey] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const previewInvitation = useMemo(
    () => (previewTemplate ? createInvitationFromTemplate(previewTemplate, 'preview') : null),
    [previewTemplate]
  );

  const displayedTemplates =
    activeCategory === 'Featured'
      ? [
          'sacred-crimson-mandapam',
          'burgundy-wax-envelope',
          'udaipur-lake-bougainvillea',
          'auspicious-kalash-toran',
          'mughal-peacock-courtyard',
          'botanical-gold-wreath',
          'song-hy-imperial-red',
          'obsidian-satin-noir',
        ].map((id) => getTemplateById(id))
      : WEDDING_TEMPLATES.filter((t) => t.category === activeCategory).slice(0, 8);

  const exampleTemplates = [
    getTemplateById('sacred-crimson-mandapam'),
    getTemplateById('burgundy-wax-envelope'),
    getTemplateById('udaipur-lake-bougainvillea'),
  ];

  const handleUseTemplate = (templateId: string) => {
    setPreviewTemplate(null);
    navigate(`/editor?template=${templateId}`);
  };

  return (
    <div className="min-h-screen liquid-canvas text-[#1C1917] overflow-x-clip">
      <LiquidAmbientBackdrop />

      <div className="relative z-10">
        <Navbar />

        {/* ==================== CENTERED CALLIGRAPHY TAGLINE ==================== */}
        <section className="max-w-[1280px] mx-auto px-6 py-16 sm:py-24 lg:py-28 flex items-center justify-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center justify-center"
          >
            <h1
              className="text-[clamp(2.85rem,6.8vw,5.5rem)] leading-[1.2] font-normal tracking-normal px-2 py-2 bg-gradient-to-r from-[#6E1C2F] via-[#9E2A4B] to-[#C2873E] bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(140,61,75,0.14)]"
              style={{ fontFamily: "'Great Vibes', 'Alex Brush', cursive" }}
            >
              Har Khushi Ka Apna Invite.
            </h1>
            <div className="mt-3 flex items-center justify-center gap-3" aria-hidden="true">
              <span className="h-px w-14 sm:w-24 bg-gradient-to-r from-transparent to-[#C2873E]/70" />
              <span className="w-1.5 h-1.5 rotate-45 bg-[#9E2A4B]/80" />
              <span className="h-px w-14 sm:w-24 bg-gradient-to-l from-transparent to-[#C2873E]/70" />
            </div>
          </motion.div>
        </section>

        {/* ==================== EXPLORE TEMPLATES SECTION ==================== */}
        <section className="py-20 lg:py-24">
          <div className="max-w-[1280px] mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={SPRING_TRANSITION}
              className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-9"
            >
              <div>
                <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#8C3D4B] mb-2">
                  Template Collection
                </p>
                <h2 className="font-editorial text-4xl sm:text-5xl text-stone-900">
                  Designs crafted for every tradition
                </h2>
              </div>
              <Link
                to="/templates"
                className="liquid-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-[#8C3D4B] whitespace-nowrap shrink-0"
              >
                <span>View all {WEDDING_TEMPLATES.length} free templates</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>

            {/* Interactive Liquid Glass Category Ribbon */}
            <div className="liquid-glass rounded-2xl p-2 flex items-center gap-1.5 overflow-x-auto mb-9">
              {FEATURED_CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`relative px-4 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'text-white' : 'text-stone-700 hover:text-stone-900 hover:bg-white/50'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="home-cat-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-stone-900 shadow-sm -z-10"
                      />
                    )}
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Templates Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {displayedTemplates.map((tpl, idx) => (
                <motion.div
                  key={tpl.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ delay: (idx % 4) * 0.05, ...SPRING_TRANSITION }}
                  whileHover={{ y: -5 }}
                  className="group liquid-glass liquid-sheen rounded-3xl flex flex-col justify-between transition-shadow hover:shadow-xl"
                >
                  <div
                    onClick={() => {
                      setPreviewTemplate(tpl);
                      setPreviewDevice('desktop');
                      setPreviewKey((k) => k + 1);
                    }}
                    className="p-3.5 cursor-pointer"
                  >
                    <div className="rounded-2xl overflow-hidden shadow-xs">
                      <TemplateCardPreview template={tpl} showBadges />
                    </div>
                    <div className="mt-4 px-0.5">
                      <p className="text-xs text-stone-500">
                        {tpl.category} <span aria-hidden="true">·</span> Free
                      </p>
                      <h3 className="font-editorial text-2xl text-stone-900 mt-0.5 leading-snug">
                        {tpl.name}
                      </h3>
                      <p className="text-xs text-stone-600 mt-1 line-clamp-2 leading-relaxed">
                        {tpl.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="px-3.5 pb-3.5 pt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewTemplate(tpl);
                        setPreviewDevice('desktop');
                        setPreviewKey((k) => k + 1);
                      }}
                      className="liquid-btn-secondary flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-xl cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUseTemplate(tpl.id)}
                      className="liquid-btn-primary flex-1 py-2 px-3 text-xs font-medium rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      Use Template
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== HOW IT WORKS ==================== */}
        <section id="how-it-works" className="py-20 lg:py-24 max-w-[1280px] mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={SPRING_TRANSITION}
            className="max-w-2xl mb-12"
          >
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#8C3D4B] mb-2">
              How It Works
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl text-stone-900">
              From template to published wedding website in minutes
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                num: '01',
                step: 'Choose a Design',
                desc: 'Browse 54 cultural, floral, royal, minimalist, and destination templates. Preview desktop and mobile views before choosing.',
              },
              {
                num: '02',
                step: 'Personalise Live',
                desc: 'Add couple portraits, family introductions, multi-day ceremonies, Google Maps locations, photo galleries, and chamber music.',
              },
              {
                num: '03',
                step: 'Publish Your Link',
                desc: 'Claim a memorable free link like /invite/rahul-weds-priya and share it effortlessly over WhatsApp, SMS, or email.',
              },
              {
                num: '04',
                step: 'Manage Guests & RSVPs',
                desc: 'Send personalised greeting links to every guest, monitor real-time attendance counts, and read guestbook blessings.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.num}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: idx * 0.06, ...SPRING_TRANSITION }}
                whileHover={{ y: -4 }}
                className="liquid-glass liquid-sheen rounded-3xl p-6 space-y-3"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl liquid-glass-subtle font-editorial text-lg font-semibold text-[#8C3D4B] tabular-nums">
                  {item.num}
                </span>
                <h3 className="font-editorial text-2xl text-stone-900">{item.step}</h3>
                <p className="text-sm text-stone-600 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ==================== FEATURES & BENEFITS BENTO ==================== */}
        <section className="py-20 lg:py-24">
          <div className="max-w-[1280px] mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={SPRING_TRANSITION}
              className="max-w-2xl mb-12"
            >
              <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#8C3D4B] mb-2">
                Everything Included
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl text-stone-900">
                Built for real weddings, never locked behind a paywall
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={SPRING_TRANSITION}
                className="md:col-span-7 liquid-glass liquid-sheen rounded-3xl p-8 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-[#8C3D4B] mb-2">Zero Paywalls · Zero Watermarks</p>
                  <h3 className="font-editorial text-3xl text-stone-900 mb-3">
                    Switch templates anytime without losing your wedding details
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed max-w-xl">
                    Start with a Traditional Indian palace arch and preview how your exact couple details, family names, events, and photo gallery look in a Minimalist Editorial or Floral Conservatory layout with one click.
                  </p>
                </div>
                <div className="mt-8 pt-6 border-t border-white/75 grid grid-cols-3 gap-4 text-xs font-medium text-stone-700">
                  <div className="liquid-glass-subtle rounded-xl p-3 text-center">12 Hero Layouts</div>
                  <div className="liquid-glass-subtle rounded-xl p-3 text-center">14 SVG Ornaments</div>
                  <div className="liquid-glass-subtle rounded-xl p-3 text-center">10 Editorial Fonts</div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: 0.06, ...SPRING_TRANSITION }}
                className="md:col-span-5 liquid-glass liquid-sheen rounded-3xl p-8"
              >
                <p className="text-xs font-medium text-[#8C3D4B] mb-2">Opening Experience</p>
                <h3 className="font-editorial text-3xl text-stone-900 mb-3">
                  Envelope reveal &amp; gentle background music
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Every published website welcomes guests with a wax-sealed envelope, velvet curtains, or botanical reveal. Clicking Open Invitation plays your chosen chamber melody while respecting browser autoplay rules.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: 0.1, ...SPRING_TRANSITION }}
                className="md:col-span-5 liquid-glass liquid-sheen rounded-3xl p-8"
              >
                <p className="text-xs font-medium text-[#8C3D4B] mb-2">Guest Management</p>
                <h3 className="font-editorial text-3xl text-stone-900 mb-3">
                  Personalised links &amp; live RSVP headcount
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Add guests individually or import a CSV file. Share personalised WhatsApp links that address each guest by name, track accepted and declined responses, and export your confirmed guest count anytime.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: 0.14, ...SPRING_TRANSITION }}
                className="md:col-span-7 liquid-glass liquid-sheen rounded-3xl p-8 flex flex-col sm:flex-row gap-6 items-center"
              >
                <div className="flex-1">
                  <p className="text-xs font-medium text-[#8C3D4B] mb-2">Mobile &amp; WhatsApp Ready</p>
                  <h3 className="font-editorial text-3xl text-stone-900 mb-3">
                    Interactive maps, countdowns &amp; guestbook wishes
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Guests can navigate straight to each ceremony venue via Google Maps, watch the live wedding countdown, browse your couple gallery, and post warm blessings directly onto your wedding page.
                  </p>
                </div>
                <div className="w-full sm:w-44 aspect-[4/3] rounded-2xl overflow-hidden shrink-0 border border-white/80 shadow-sm">
                  <img
                    src={WEDDING_PHOTOS.stationeryFlatlay}
                    alt="Handmade cotton wedding stationery suite"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ==================== LIVE WEDDING EXAMPLES ==================== */}
        <section id="examples" className="py-20 lg:py-24 max-w-[1280px] mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={SPRING_TRANSITION}
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
          >
            <div>
              <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#8C3D4B] mb-2">
                Live Demonstrations
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl text-stone-900">
                Explore live wedding websites
              </h2>
            </div>
            <p className="text-sm text-stone-600 max-w-md">
              Open any live example below to experience the animated opening screen, background music, countdown, maps, RSVP form, and guestbook.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {exampleTemplates.map((tpl, idx) => (
              <motion.div
                key={tpl.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: idx * 0.08, ...SPRING_TRANSITION }}
                whileHover={{ y: -5 }}
                className="liquid-glass liquid-sheen rounded-3xl flex flex-col justify-between"
              >
                <div className="p-4">
                  <div className="rounded-2xl overflow-hidden shadow-xs">
                    <TemplateCardPreview template={tpl} />
                  </div>
                  <div className="mt-4 px-0.5">
                    <p className="text-xs text-stone-500">
                      {tpl.category} <span aria-hidden="true">·</span> {tpl.sampleCouple.venueName}
                    </p>
                    <h3 className="font-editorial text-2xl text-stone-900 mt-1">
                      {tpl.sampleCouple.brideName.split(' ')[0]} &amp; {tpl.sampleCouple.groomName.split(' ')[0]}
                    </h3>
                    <p className="text-xs text-stone-600 mt-1 leading-relaxed">{tpl.tagline}</p>
                  </div>
                </div>
                <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                  <Link
                    to={`/preview/demo/${tpl.id}`}
                    className="liquid-btn-secondary flex-1 text-center py-2.5 px-3 text-xs font-medium rounded-xl"
                  >
                    Open Live Website
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleUseTemplate(tpl.id)}
                    className="liquid-btn-primary flex-1 py-2.5 px-3 text-xs font-medium rounded-xl cursor-pointer"
                  >
                    Customise Free
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ==================== PHOTO GALLERY PREVIEWS ==================== */}
        <section className="py-20 lg:py-24">
          <div className="max-w-[1280px] mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={SPRING_TRANSITION}
              className="max-w-2xl mb-12"
            >
              <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#8C3D4B] mb-2">
                Visual Storytelling
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl text-stone-900">
                Designed to showcase your photography beautifully
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-5 liquid-glass rounded-3xl p-2.5">
                <div className="aspect-[3/4] rounded-[20px] overflow-hidden bg-stone-100 h-full">
                  <img
                    src={WEDDING_PHOTOS.coupleRoyal}
                    alt="Royal heritage couple wedding portrait"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </div>
              </div>
              <div className="md:col-span-7 grid grid-cols-2 gap-4">
                {[
                  { src: WEDDING_PHOTOS.venueTwilight, alt: 'Candlelit twilight wedding banquet courtyard' },
                  { src: WEDDING_PHOTOS.coupleDestination, alt: 'Coastal destination sunset couple portrait' },
                  { src: WEDDING_PHOTOS.stationeryFlatlay, alt: 'Wedding rings and deckle-edge cotton invitation stationery' },
                  { src: WEDDING_PHOTOS.coupleGarden, alt: 'Botanical glasshouse couple portrait' },
                ].map((photo) => (
                  <div key={photo.alt} className="liquid-glass rounded-3xl p-2">
                    <div className="aspect-[4/3] rounded-[18px] overflow-hidden bg-stone-100">
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ==================== FAQ SECTION ==================== */}
        <section id="faq" className="py-20 lg:py-24 max-w-[900px] mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={SPRING_TRANSITION}
            className="mb-10"
          >
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#8C3D4B] mb-2">
              Questions &amp; Answers
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl text-stone-900">
              Frequently asked questions
            </h2>
          </motion.div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="liquid-glass rounded-2xl px-6 py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-editorial text-2xl text-stone-900">{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-stone-500 shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-[#8C3D4B]' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="mt-3 pt-3 border-t border-white/70 text-sm text-stone-600 leading-relaxed pr-8">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Final Call to Action */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={SPRING_TRANSITION}
            className="mt-16 p-10 liquid-glass-strong liquid-sheen rounded-3xl text-center"
          >
            <h2 className="font-editorial text-3xl sm:text-4xl text-stone-900 mb-3">
              Ready to craft your wedding invitation?
            </h2>
            <p className="text-sm text-stone-600 max-w-md mx-auto mb-7">
              Every design, editor tool, custom URL, and guest RSVP tracker is free forever.
            </p>
            <Link
              to="/templates"
              className="liquid-btn-primary liquid-sheen inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium rounded-2xl"
            >
              <span>Browse All 54 Free Templates</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </section>

        {/* ==================== LIQUID GLASS FOOTER ==================== */}
        <footer className="px-4 sm:px-6 pb-8 pt-6">
          <div className="max-w-[1280px] mx-auto liquid-glass-strong rounded-3xl px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5">
              <Link to="/" className="inline-flex items-center gap-3 group">
                <img
                  src="/assets/aistudio/lolo_brand_cd63631e.png"
                  alt="Apna Invite logo"
                  className="w-10 h-10 rounded-xl object-cover shadow-xs ring-1 ring-[#8C3D4B]/15 group-hover:scale-105 transition-transform"
                />
                <div>
                  <span className="block font-editorial text-2xl font-semibold text-stone-900 leading-none">
                    Apna Invite
                  </span>
                  <span className="block text-xs font-medium text-[#8C3D4B] mt-1">
                    Har Khushi Ka Apna Invite.
                  </span>
                </div>
              </Link>
              <p className="text-sm text-stone-600 mt-3.5 max-w-sm leading-relaxed">
                Modern, elegant, and welcoming digital invitations crafted for Indian weddings and celebrations — with 54+ free templates, live editing, guest management, and RSVP tracking.
              </p>
            </div>
            <div className="md:col-span-3 space-y-2.5 text-sm">
              <p className="text-xs font-medium uppercase tracking-widest text-stone-400 mb-3">Platform</p>
              <Link to="/templates" className="block text-stone-600 hover:text-stone-900 transition-colors">
                All 54 Free Templates
              </Link>
              <Link to="/editor?template=udaipur-heritage" className="block text-stone-600 hover:text-stone-900 transition-colors">
                Live Invitation Editor
              </Link>
              <Link to="/dashboard" className="block text-stone-600 hover:text-stone-900 transition-colors">
                Couple Dashboard &amp; RSVPs
              </Link>
            </div>
            <div className="md:col-span-4 space-y-2.5 text-sm text-stone-600">
              <p className="text-xs font-medium uppercase tracking-widest text-stone-400 mb-3">
                Free-Tier Transparency &amp; Contact
              </p>
              <p className="text-xs leading-relaxed">
                Hosted on Firebase free-tier Firestore infrastructure. No subscriptions, no paid tiers, and no watermarks. Questions? Reach us at hello@apnainvite.example.
              </p>
              <p className="text-xs text-stone-400 pt-2">
                © {new Date().getFullYear()} Apna Invite. Har Khushi Ka Apna Invite.
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* ==================== LIVE TEMPLATE PREVIEW MODAL ==================== */}
      <AnimatePresence>
        {previewTemplate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            onClick={() => setPreviewTemplate(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-strong rounded-3xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-white/75 flex items-center justify-between gap-4 bg-white/55">
                <div className="min-w-0">
                  <p className="text-xs text-stone-500 truncate">
                    {previewTemplate.category} <span aria-hidden="true">·</span> Free Template
                  </p>
                  <h3 className="font-editorial text-2xl text-stone-900 leading-tight truncate">
                    {previewTemplate.name}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center p-1 liquid-glass-subtle rounded-xl">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('desktop')}
                      aria-label="Desktop preview"
                      className={`relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                        previewDevice === 'desktop' ? 'text-stone-900' : 'text-stone-600'
                      }`}
                    >
                      {previewDevice === 'desktop' && (
                        <motion.span
                          layoutId="home-preview-device-pill"
                          transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                          className="absolute inset-0 bg-white rounded-lg shadow-xs -z-10"
                        />
                      )}
                      <Monitor className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      aria-label="Mobile preview"
                      className={`relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                        previewDevice === 'mobile' ? 'text-stone-900' : 'text-stone-600'
                      }`}
                    >
                      {previewDevice === 'mobile' && (
                        <motion.span
                          layoutId="home-preview-device-pill"
                          transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                          className="absolute inset-0 bg-white rounded-lg shadow-xs -z-10"
                        />
                      )}
                      <Smartphone className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Mobile</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewKey((k) => k + 1)}
                    title="Replay opening screen"
                    className="liquid-btn-secondary p-2 rounded-xl cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleUseTemplate(previewTemplate.id)}
                    className="liquid-btn-primary px-3.5 sm:px-4 py-2 text-xs font-medium rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    Use This Template
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(null)}
                    aria-label="Close preview"
                    className="p-2 rounded-full text-stone-500 hover:text-stone-900 hover:bg-white/60 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-hidden bg-gradient-to-b from-stone-900/5 via-rose-950/5 to-stone-900/10 flex items-center justify-center p-2 sm:p-5">
                <DevicePreviewFrame device={previewDevice} slug={previewInvitation?.slug}>
                  {previewInvitation && (
                    <WeddingWebsiteView
                      key={`${previewTemplate.id}-${previewKey}`}
                      invitation={previewInvitation}
                      isPreviewMode
                      containerMode="modal"
                      viewportMode={previewDevice}
                      startOpened={false}
                    />
                  )}
                </DevicePreviewFrame>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
