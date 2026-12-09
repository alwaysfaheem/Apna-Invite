import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Gift, Heart, MailOpen, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import QRCode from 'qrcode';
import { GiftMethodItem } from '../../utils/editorConfigStore';

interface InteractiveGiftBoxProps {
  brideName: string;
  groomName: string;
  title?: string;
  mode?: 'box' | 'envelope';
  giftMethods?: GiftMethodItem[];
  headingFont: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  mutedText: string;
  subtleBorder: string;
  cardBg: string;
  darkSurface: boolean;
  reducedMotion: boolean;
}

interface NormalizedGiftCard {
  id: string;
  label: string;
  recipient: string;
  bankOrUpi: string;
  accountNumber: string;
  note: string;
  qrPayload: string;
  qrKind: 'upi' | 'url' | 'bank';
  copyValue: string;
  upiDeepLink?: string;
  registryLink?: string;
}

const CONFETTI_PIECES = [
  { x: -72, y: -76, rot: -140, color: '#F5D693', shape: 'rect' },
  { x: -46, y: -98, rot: 120, color: '#E88DA1', shape: 'circle' },
  { x: -18, y: -110, rot: -95, color: '#F6E2B3', shape: 'rect' },
  { x: 16, y: -112, rot: 155, color: '#C9973E', shape: 'circle' },
  { x: 48, y: -96, rot: -130, color: '#FFF0C2', shape: 'rect' },
  { x: 74, y: -74, rot: 110, color: '#E07A8E', shape: 'circle' },
  { x: -58, y: -48, rot: 85, color: '#F5D693', shape: 'circle' },
  { x: 60, y: -46, rot: -85, color: '#F6E2B3', shape: 'rect' },
];

const FLOATING_DECORS = [
  { x: -64, y: -62, symbol: '✦', delay: 0.02 },
  { x: 64, y: -66, symbol: '♥', delay: 0.05 },
  { x: -30, y: -92, symbol: '✿', delay: 0.08 },
  { x: 32, y: -90, symbol: '✦', delay: 0.1 },
  { x: 0, y: -102, symbol: '♥', delay: 0.04 },
];

function detectUpiId(rawA: string, rawB: string): string | null {
  const candidates = [rawB.trim(), rawA.trim()];
  const upiRegex = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/;
  for (const c of candidates) {
    if (upiRegex.test(c)) return c;
  }
  return null;
}

function detectRegistryUrl(rawA: string, rawB: string, rawNote: string): string | null {
  const candidates = [rawB.trim(), rawA.trim(), rawNote.trim()];
  for (const c of candidates) {
    if (/^https?:\/\/\S+$/i.test(c)) return c;
  }
  return null;
}

function buildNormalizedGiftCards(
  giftMethods: GiftMethodItem[] | undefined,
  brideName: string,
  groomName: string,
  brideFirst: string,
  groomFirst: string
): NormalizedGiftCard[] {
  const source: GiftMethodItem[] =
    giftMethods && giftMethods.length > 0
      ? giftMethods
      : [
          {
            id: 'groom',
            recipientRole: 'groom',
            label: "Groom's Blessing Fund",
            accountName: groomName,
            bankOrUpi: 'UPI / Bank Transfer',
            accountNumber: `${groomFirst.toLowerCase().replace(/[^a-z0-9]/g, '') || 'groom'}@upi`,
            note: 'Honeymoon & Home Fund',
          },
          {
            id: 'bride',
            recipientRole: 'bride',
            label: "Bride's Blessing Fund",
            accountName: brideName,
            bankOrUpi: 'UPI / Bank Transfer',
            accountNumber: `${brideFirst.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bride'}@upi`,
            note: 'Wedding Keepsake Registry',
          },
        ];

  return source.map((m) => {
    const recipient = m.accountName?.trim() || `${brideFirst} & ${groomFirst}`;
    const bankOrUpi = m.bankOrUpi?.trim() || '';
    const accountNumber = m.accountNumber?.trim() || '';
    const note = m.note?.trim() || '';

    const upiId = detectUpiId(bankOrUpi, accountNumber);
    const registryUrl = !upiId ? detectRegistryUrl(bankOrUpi, accountNumber, note) : null;

    if (upiId) {
      const params = new URLSearchParams({
        pa: upiId,
        pn: recipient,
        tn: `Wedding Blessing for ${brideFirst} & ${groomFirst}`,
        cu: 'INR',
      });
      const upiUri = `upi://pay?${params.toString()}`;
      return {
        id: m.id,
        label: m.label || 'UPI Blessing',
        recipient,
        bankOrUpi: bankOrUpi && bankOrUpi !== upiId ? bankOrUpi : 'UPI Instant Transfer',
        accountNumber: upiId,
        note,
        qrPayload: upiUri,
        qrKind: 'upi',
        copyValue: upiId,
        upiDeepLink: upiUri,
      };
    }

    if (registryUrl) {
      return {
        id: m.id,
        label: m.label || 'Wedding Registry',
        recipient,
        bankOrUpi: bankOrUpi && bankOrUpi !== registryUrl ? bankOrUpi : 'Online Gift Registry',
        accountNumber: registryUrl,
        note: note === registryUrl ? '' : note,
        qrPayload: registryUrl,
        qrKind: 'url',
        copyValue: registryUrl,
        registryLink: registryUrl,
      };
    }

    const summary = [
      `Recipient: ${recipient}`,
      bankOrUpi ? `Bank: ${bankOrUpi}` : '',
      accountNumber ? `Account: ${accountNumber}` : '',
      note ? `Note: ${note}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      id: m.id,
      label: m.label || 'Bank Transfer',
      recipient,
      bankOrUpi: bankOrUpi || 'Bank Transfer',
      accountNumber,
      note,
      qrPayload: summary || `${recipient} — ${brideFirst} & ${groomFirst} Wedding`,
      qrKind: 'bank',
      copyValue: accountNumber || `${recipient}${bankOrUpi ? ` · ${bankOrUpi}` : ''}`,
    };
  });
}

function ScannableQrCode({
  payload,
  label,
  accentColor,
}: {
  payload: string;
  label: string;
  accentColor: string;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 260,
      color: {
        dark: '#1C1917',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [payload]);

  return (
    <div
      className="relative w-36 h-36 mx-auto rounded-xl bg-white p-2 shadow-sm border flex items-center justify-center"
      style={{ borderColor: `${accentColor}40` }}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`Scannable QR code for ${label}`}
          className="w-full h-full object-contain rounded-lg"
        />
      ) : (
        <div className="w-full h-full rounded-lg bg-stone-100 animate-pulse" />
      )}
    </div>
  );
}

export function InteractiveGiftBox({
  brideName,
  groomName,
  title = 'Gift Box',
  mode = 'box',
  giftMethods,
  headingFont,
  accentColor,
  backgroundColor,
  textColor,
  mutedText,
  subtleBorder,
  cardBg,
  darkSurface,
  reducedMotion,
}: InteractiveGiftBoxProps) {
  const [burstKey, setBurstKey] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const brideFirst = brideName.split(' ')[0] || 'Bride';
  const groomFirst = groomName.split(' ')[0] || 'Groom';

  const giftCards = buildNormalizedGiftCards(
    giftMethods,
    brideName,
    groomName,
    brideFirst,
    groomFirst
  );

  const triggerBurst = () => {
    if (!reducedMotion) {
      setBurstKey((k) => k + 1);
    }
  };

  const handleOpenBox = () => {
    triggerBurst();
    setModalOpen(true);
  };

  const handleCopyGiftDetails = (card: NormalizedGiftCard) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(card.copyValue).catch(() => {});
    }
    setCopiedId(card.id);
    window.setTimeout(() => setCopiedId(null), 2200);
  };

  const handleSaveQr = async (card: NormalizedGiftCard) => {
    try {
      const qrDataUrl = await QRCode.toDataURL(card.qrPayload, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 300,
        color: { dark: '#1C1917', light: '#FFFFFF' },
      });

      const canvas = document.createElement('canvas');
      canvas.width = 520;
      canvas.height = 640;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FAF8F5';
        ctx.fillRect(0, 0, 520, 640);
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 4;
        ctx.strokeRect(20, 20, 480, 600);
        ctx.strokeStyle = `${accentColor}55`;
        ctx.lineWidth = 1;
        ctx.strokeRect(28, 28, 464, 584);

        ctx.fillStyle = accentColor;
        ctx.font = '600 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(card.label.toUpperCase(), 260, 74);

        ctx.fillStyle = '#1C1917';
        ctx.font = '600 26px Georgia, serif';
        ctx.fillText(card.recipient, 260, 112);

        const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = qrDataUrl;
        });

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(120, 146, 280, 280);
        ctx.strokeStyle = '#E6DED4';
        ctx.lineWidth = 2;
        ctx.strokeRect(120, 146, 280, 280);
        ctx.drawImage(qrImg, 130, 156, 260, 260);

        ctx.fillStyle = '#1C1917';
        ctx.font = '600 16px monospace';
        ctx.fillText(card.accountNumber || card.bankOrUpi, 260, 468);

        if (card.bankOrUpi && card.bankOrUpi !== card.accountNumber) {
          ctx.fillStyle = '#57534E';
          ctx.font = '14px sans-serif';
          ctx.fillText(card.bankOrUpi, 260, 498);
        }

        ctx.fillStyle = '#78716C';
        ctx.font = 'italic 14px Georgia, serif';
        ctx.fillText(`${brideFirst} & ${groomFirst} · Thank you for your blessings`, 260, 560);

        const link = document.createElement('a');
        link.download = `wedding-gift-qr-${card.id}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
    } catch {
      // ignore download restriction in sandboxed frames
    }
    setSavedId(card.id);
    window.setTimeout(() => setSavedId(null), 2200);
  };

  return (
    <div className="text-center px-2">
      <p
        className="text-[10px] @2xl:text-xs tracking-[0.26em] uppercase mb-2"
        style={{ color: mutedText }}
      >
        Blessings &amp; Registry
      </p>
      <h2
        className="text-2xl @2xl:text-4xl tracking-[0.14em] uppercase mb-3"
        style={{ fontFamily: headingFont, color: accentColor }}
      >
        {title || (mode === 'envelope' ? 'Wedding Blessing Envelope' : 'Gift Box')}
      </h2>
      <p
        className="text-xs @2xl:text-sm max-w-md mx-auto leading-relaxed mb-8"
        style={{ color: mutedText }}
      >
        Your presence at our wedding is the greatest gift of all. Should you wish to honor us with a
        blessing, tap the {mode === 'envelope' ? 'envelope' : 'gift box'} below.
      </p>

      {/* Interactive Animated Trigger (3D Gift Box OR Wax-Sealed Blessing Envelope) */}
      <div className="relative inline-flex flex-col items-center justify-center py-4">
        {/* Burst Confetti & Floating Mini Icons on Hover/Tap */}
        {burstKey > 0 && !reducedMotion && (
          <div
            key={burstKey}
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
          >
            {CONFETTI_PIECES.map((piece, idx) => (
              <motion.span
                key={`c-${idx}`}
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                animate={{
                  opacity: 0,
                  x: piece.x,
                  y: piece.y,
                  scale: 1.15,
                  rotate: piece.rot,
                }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                className={`absolute ${
                  piece.shape === 'circle' ? 'w-2 h-2 rounded-full' : 'w-2.5 h-1.5 rounded-xs'
                }`}
                style={{ backgroundColor: piece.color }}
              />
            ))}
            {FLOATING_DECORS.map((decor, idx) => (
              <motion.span
                key={`d-${idx}`}
                initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.5 }}
                animate={{
                  opacity: 0,
                  x: decor.x,
                  y: decor.y,
                  scale: 1.25,
                }}
                transition={{ duration: 1.05, delay: decor.delay, ease: [0.16, 1, 0.3, 1] }}
                className="absolute text-sm font-semibold"
                style={{ color: accentColor }}
              >
                {decor.symbol}
              </motion.span>
            ))}
          </div>
        )}

        {/* Twinkling Sparkles Around Trigger */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1 -left-6 text-sm animate-igb-sparkle-1"
          style={{ color: accentColor }}
        >
          ✦
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 -right-7 text-xs animate-igb-sparkle-2"
          style={{ color: '#F5D693' }}
        >
          ✦
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 -left-8 text-xs animate-igb-sparkle-3"
          style={{ color: '#F5D693' }}
        >
          ✦
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 -right-6 text-sm animate-igb-sparkle-4"
          style={{ color: accentColor }}
        >
          ✦
        </span>

        {/* Bobbing Trigger Button */}
        <motion.button
          type="button"
          onClick={handleOpenBox}
          onMouseEnter={triggerBurst}
          whileHover={reducedMotion ? undefined : { scale: 1.08, rotate: -2.5 }}
          whileTap={reducedMotion ? undefined : { scale: 0.92, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
          aria-label={mode === 'envelope' ? 'Open wedding blessing envelope' : 'Open wedding gift box'}
          className="relative z-10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 rounded-2xl p-2"
        >
          <div className="animate-igb-bob">
            {mode === 'envelope' ? (
              /* Festive Wax-Sealed Blessing Envelope (Red & Gold Heritage / Theme-Tinted) */
              <svg
                viewBox="0 0 156 128"
                className="w-32 h-26 @2xl:w-36 @2xl:h-30 drop-shadow-xl"
                fill="none"
              >
                <defs>
                  <linearGradient id="blessingEnvBody" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={accentColor} />
                    <stop offset="100%" stopColor={darkSurface ? '#3B0810' : accentColor} stopOpacity={0.86} />
                  </linearGradient>
                  <linearGradient id="blessingEnvFlap" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
                  </linearGradient>
                  <linearGradient id="blessingGoldSeal" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFF2C7" />
                    <stop offset="50%" stopColor="#E6BC63" />
                    <stop offset="100%" stopColor="#A67422" />
                  </linearGradient>
                </defs>

                {/* Envelope Base Card */}
                <rect
                  x="10"
                  y="24"
                  width="136"
                  height="90"
                  rx="10"
                  fill="url(#blessingEnvBody)"
                  stroke="#F5D693"
                  strokeWidth="1.8"
                />
                {/* Inner Gold Filigree Hairline */}
                <rect
                  x="16"
                  y="30"
                  width="124"
                  height="78"
                  rx="6"
                  stroke="#F5D693"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
                {/* Envelope Side Fold Lines */}
                <path
                  d="M12 111 L78 66 L144 111"
                  stroke="#F5D693"
                  strokeOpacity="0.35"
                  strokeWidth="1.2"
                />
                {/* Top Triangular Flap */}
                <path
                  d="M12 28 L78 78 L144 28 Z"
                  fill="url(#blessingEnvBody)"
                  stroke="#F5D693"
                  strokeWidth="1.5"
                />
                <path d="M12 28 L78 78 L144 28 Z" fill="url(#blessingEnvFlap)" />
                {/* Embossed Gold Heart Wax Seal */}
                <circle
                  cx="78"
                  cy="74"
                  r="15"
                  fill="url(#blessingGoldSeal)"
                  stroke="#8A5D16"
                  strokeWidth="1.2"
                />
                <circle
                  cx="78"
                  cy="74"
                  r="11.5"
                  stroke="#FFF4D1"
                  strokeOpacity="0.7"
                  strokeWidth="0.9"
                />
                <path
                  d="M78 80.5 C78 80.5 70.5 75.7 70.5 71.3 C70.5 68.9 72.4 67.2 74.6 67.2 C76.1 67.2 77.3 68.1 78 69.2 C78.7 68.1 79.9 67.2 81.4 67.2 C83.6 67.2 85.5 68.9 85.5 71.3 C85.5 75.7 78 80.5 78 80.5 Z"
                  fill="#7A4F10"
                />
              </svg>
            ) : (
              /* Animated 3D Ribbon Gift Box */
              <svg
                viewBox="0 0 140 140"
                className="w-28 h-28 @2xl:w-32 @2xl:h-32 drop-shadow-xl"
                fill="none"
              >
                <defs>
                  <linearGradient id="giftBoxBody" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={accentColor} />
                    <stop
                      offset="100%"
                      stopColor={darkSurface ? '#3B0810' : accentColor}
                      stopOpacity={darkSurface ? 0.95 : 0.78}
                    />
                  </linearGradient>
                  <linearGradient id="giftGoldRibbon" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFF0C4" />
                    <stop offset="50%" stopColor="#E6BC63" />
                    <stop offset="100%" stopColor="#B8832E" />
                  </linearGradient>
                </defs>
                <path
                  d="M70 42 C54 14, 28 24, 42 42 C48 49, 62 46, 70 42 Z"
                  fill="url(#giftGoldRibbon)"
                  stroke="#8F631C"
                  strokeWidth="1.2"
                />
                <path
                  d="M70 42 C86 14, 112 24, 98 42 C92 49, 78 46, 70 42 Z"
                  fill="url(#giftGoldRibbon)"
                  stroke="#8F631C"
                  strokeWidth="1.2"
                />
                <circle cx="70" cy="41" r="6.5" fill="#FBE5A8" stroke="#8F631C" strokeWidth="1.2" />
                <rect
                  x="22"
                  y="42"
                  width="96"
                  height="22"
                  rx="6"
                  fill="url(#giftBoxBody)"
                  stroke="rgba(255,244,214,0.45)"
                  strokeWidth="1.5"
                />
                <rect
                  x="28"
                  y="64"
                  width="84"
                  height="58"
                  rx="7"
                  fill="url(#giftBoxBody)"
                  stroke="rgba(255,244,214,0.35)"
                  strokeWidth="1.5"
                />
                <rect x="28" y="64" width="84" height="6" fill="rgba(0,0,0,0.22)" />
                <rect x="61" y="42" width="18" height="80" fill="url(#giftGoldRibbon)" />
                <rect
                  x="28"
                  y="85"
                  width="84"
                  height="12"
                  fill="url(#giftGoldRibbon)"
                  fillOpacity="0.88"
                />
                <path
                  d="M35 47 H55"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </div>
        </motion.button>

        {/* Pulsing Ground Shadow */}
        <div
          aria-hidden="true"
          className="w-24 h-3 rounded-full blur-xs -mt-2 animate-igb-shadow"
          style={{ backgroundColor: darkSurface ? 'rgba(0,0,0,0.65)' : 'rgba(28,25,23,0.25)' }}
        />

        {/* Pulsing Tap Hint */}
        <span
          className="mt-3 text-[11px] @2xl:text-xs tracking-[0.2em] uppercase animate-igb-hint"
          style={{ color: accentColor }}
        >
          Tap to open
        </span>
      </div>

      {/* ==================== REAL SCANNABLE QR GIFT & REGISTRY MODAL ==================== */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[260] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-2xl border p-6 sm:p-8 shadow-2xl text-center preview-scroll"
              style={{
                backgroundColor,
                color: textColor,
                borderColor: subtleBorder,
              }}
            >
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close gift modal"
                className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center border cursor-pointer transition-opacity hover:opacity-80"
                style={{ borderColor: subtleBorder, color: textColor }}
              >
                <X className="w-4 h-4" />
              </button>

              <div
                className="w-11 h-11 mx-auto rounded-full flex items-center justify-center mb-3"
                style={{ backgroundColor: `${accentColor}1E`, color: accentColor }}
              >
                {mode === 'envelope' ? (
                  <MailOpen className="w-5 h-5" />
                ) : (
                  <Gift className="w-5 h-5" />
                )}
              </div>

              <h3 className="text-2xl sm:text-3xl mb-1.5" style={{ fontFamily: headingFont }}>
                Send a Wedding Blessing
              </h3>
              <p className="text-xs sm:text-sm mb-6 max-w-md mx-auto" style={{ color: mutedText }}>
                With heartfelt gratitude from {brideFirst} &amp; {groomFirst}. Scan any QR code with
                your UPI or camera app, or copy the account details below.
              </p>

              <div
                className={`grid grid-cols-1 ${
                  giftCards.length > 1 ? 'sm:grid-cols-2' : 'max-w-sm mx-auto'
                } gap-4`}
              >
                {giftCards.map((card) => (
                  <div
                    key={card.id}
                    className="p-4 sm:p-5 rounded-xl border flex flex-col items-center justify-between"
                    style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                  >
                    <div className="w-full">
                      <p
                        className="text-[10px] tracking-[0.2em] uppercase mb-1"
                        style={{ color: accentColor }}
                      >
                        {card.label}
                      </p>
                      <p className="text-base font-medium mb-3" style={{ fontFamily: headingFont }}>
                        {card.recipient}
                      </p>

                      <ScannableQrCode
                        payload={card.qrPayload}
                        label={card.recipient}
                        accentColor={accentColor}
                      />

                      <div className="mt-3 mb-4 space-y-1">
                        {card.accountNumber && (
                          <p
                            className="text-xs font-mono tabular-nums break-all font-medium"
                            style={{ color: textColor }}
                          >
                            {card.accountNumber}
                          </p>
                        )}
                        <p className="text-[11px]" style={{ color: mutedText }}>
                          {card.bankOrUpi}
                          {card.note ? ` · ${card.note}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="w-full space-y-2">
                      <div className="w-full flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveQr(card)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-white cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap"
                          style={{ backgroundColor: accentColor }}
                        >
                          {savedId === card.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Saved
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" /> Save QR
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyGiftDetails(card)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer transition-opacity hover:opacity-80 whitespace-nowrap"
                          style={{ borderColor: subtleBorder, color: textColor }}
                          aria-label={`Copy ${card.recipient} gift details`}
                        >
                          {copiedId === card.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Copy
                            </>
                          )}
                        </button>
                      </div>

                      {card.registryLink && (
                        <a
                          href={card.registryLink}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium border hover:opacity-85 transition-opacity"
                          style={{ borderColor: subtleBorder, color: accentColor }}
                        >
                          <ExternalLink className="w-3 h-3" />
                          Open Gift Registry
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <p
                className="mt-5 text-[11px] inline-flex items-center gap-1.5"
                style={{ color: mutedText }}
              >
                <Heart className="w-3 h-3" style={{ color: accentColor }} />
                Thank you for celebrating this milestone with us
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
