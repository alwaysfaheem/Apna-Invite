import QRCode from 'qrcode';
import { Invitation, slugify } from '../types/wedding';
import { getTemplateById } from '../data/templates';
import { InvitationEditorConfig } from './editorConfigStore';

export type InstagramStoryLayout = 'template' | 'photo' | 'minimal';

export interface InstagramStoryOptions {
  invitation: Invitation;
  editorConfig?: InvitationEditorConfig;
  shareUrl: string;
  layout: InstagramStoryLayout;
  headline: string;
  includeQr: boolean;
  includeLinkBadge: boolean;
}

export interface GeneratedStoryResult {
  dataUrl: string;
  blob: Blob | null;
  fileName: string;
}

const STORY_W = 1080;
const STORY_H = 1920;

function isDarkHex(hex: string): boolean {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#8C3D4B').replace('#', '');
  if (clean.length !== 6) return `rgba(140, 61, 75, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatLongDate(dateStr: string): string {
  if (!dateStr) return 'DATE TO BE ANNOUNCED';
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr.toUpperCase();
  return d
    .toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
    .toUpperCase();
}

function formatDisplayLink(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const cleaned = `${u.host}${u.pathname}${u.search}`.replace(/\/$/, '');
    return cleaned.length > 44 ? `${cleaned.slice(0, 41)}...` : cleaned;
  } catch {
    const cleaned = rawUrl.replace(/^https?:\/\//, '');
    return cleaned.length > 44 ? `${cleaned.slice(0, 41)}...` : cleaned;
  }
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = window.setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let drawW = w;
  let drawH = h;
  let drawX = x;
  let drawY = y;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    drawX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    drawY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawArchPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function drawOrnamentalCorners(
  ctx: CanvasRenderingContext2D,
  inset: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  const corners = [
    { x: inset, y: inset, dx: 1, dy: 1 },
    { x: STORY_W - inset, y: inset, dx: -1, dy: 1 },
    { x: inset, y: STORY_H - inset, dx: 1, dy: -1 },
    { x: STORY_W - inset, y: STORY_H - inset, dx: -1, dy: -1 },
  ];
  for (const c of corners) {
    ctx.beginPath();
    ctx.moveTo(c.x, c.y + c.dy * size);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(c.x + c.dx * size, c.y);
    ctx.stroke();

    // Inner diamond pip
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(c.x + c.dx * 18, c.y + c.dy * 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  tracking: number
) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * tracking;
  let curX = cx - totalW / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], curX, y);
    curX += widths[i] + tracking;
  }
  ctx.textAlign = 'center';
}

function drawWrappedCenterText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return startY;
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) break;
    }
  }
  lines.push(current);

  const clamped = lines.slice(0, maxLines);
  ctx.textAlign = 'center';
  clamped.forEach((line, idx) => {
    ctx.fillText(line, cx, startY + idx * lineHeight);
  });
  return startY + clamped.length * lineHeight;
}

async function createQrCanvas(url: string, darkColor: string): Promise<HTMLCanvasElement> {
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, url, {
    width: 240,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: darkColor,
      light: '#FFFFFF',
    },
  });
  return qrCanvas;
}

export async function generateInstagramStoryCanvas(
  options: InstagramStoryOptions
): Promise<GeneratedStoryResult> {
  const { invitation, editorConfig, shareUrl, layout, headline, includeQr, includeLinkBadge } =
    options;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }
  }

  const template = getTemplateById(invitation.templateId);
  const { design } = invitation;
  const darkSurface = isDarkHex(design.backgroundColor);

  const brideShort =
    editorConfig?.brideShortName?.trim() || invitation.brideName.split(' ')[0] || 'Bride';
  const groomShort =
    editorConfig?.groomShortName?.trim() || invitation.groomName.split(' ')[0] || 'Groom';
  const isBrideFirst = editorConfig?.displayOrder === 'bride-first';
  const firstName = isBrideFirst ? brideShort : groomShort;
  const secondName = isBrideFirst ? groomShort : brideShort;
  const initials = `${(firstName[0] || 'A').toUpperCase()} · ${(secondName[0] || 'B').toUpperCase()}`;

  const headingFont = design.headingFont || "'Cormorant Garamond', Georgia, serif";
  const bodyFont = design.bodyFont || "'Plus Jakarta Sans', sans-serif";
  const accentColor = design.accentColor || '#8C3D4B';
  const bgColor = design.backgroundColor || '#FAF8F5';
  const textColor = design.textColor || '#1C1917';
  const dateLabel = formatLongDate(invitation.weddingDate);
  const venueLabel = invitation.venueName || 'Wedding Celebration';
  const safeHeadline = (headline || 'SAVE THE DATE').trim().toUpperCase();
  const displayLink = formatDisplayLink(shareUrl);

  const [coupleImg, templateBgImg, qrCanvas] = await Promise.all([
    loadImageSafe(invitation.couplePhoto || template.sampleCouple.couplePhoto),
    loadImageSafe(design.backgroundImage || ''),
    includeQr ? createQrCanvas(shareUrl, '#1C1917') : Promise.resolve(null),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = STORY_W;
  canvas.height = STORY_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize Story canvas');
  }

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  // ==================== LAYOUT 1: TEMPLATE CARD ====================
  if (layout === 'template') {
    // Rich template base surface
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, STORY_W, STORY_H);

    // Subtle template background artwork tint if present
    if (templateBgImg) {
      ctx.save();
      ctx.globalAlpha = darkSurface ? 0.24 : 0.16;
      drawCoverImage(ctx, templateBgImg, 0, 0, STORY_W, STORY_H);
      ctx.restore();
    }

    // Soft ambient radial glow behind focal arch
    const glow = ctx.createRadialGradient(STORY_W / 2, 740, 80, STORY_W / 2, 740, 740);
    glow.addColorStop(0, hexToRgba(accentColor, darkSurface ? 0.22 : 0.12));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, STORY_W, STORY_H);

    // Outer & inner hairline framing
    ctx.strokeStyle = hexToRgba(accentColor, 0.45);
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 72, STORY_W - 112, STORY_H - 144);
    ctx.strokeStyle = hexToRgba(accentColor, 0.22);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(74, 90, STORY_W - 148, STORY_H - 180);
    drawOrnamentalCorners(ctx, 56, 54, accentColor);

    // Top eyebrow headline
    ctx.fillStyle = accentColor;
    ctx.font = `600 26px ${bodyFont}`;
    drawTrackedText(ctx, safeHeadline, STORY_W / 2, 195, 9);

    // Ornamental divider line with center diamond
    ctx.strokeStyle = hexToRgba(accentColor, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(STORY_W / 2 - 150, 240);
    ctx.lineTo(STORY_W / 2 - 22, 240);
    ctx.moveTo(STORY_W / 2 + 22, 240);
    ctx.lineTo(STORY_W / 2 + 150, 240);
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.save();
    ctx.translate(STORY_W / 2, 240);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();

    // Arched Couple Photo Frame
    const archW = 540;
    const archH = 660;
    const archX = (STORY_W - archW) / 2;
    const archY = 290;

    // Outer halo border around arch
    ctx.save();
    drawArchPath(ctx, archX - 16, archY - 16, archW + 32, archH + 32);
    ctx.strokeStyle = hexToRgba(accentColor, 0.65);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    drawArchPath(ctx, archX, archY, archW, archH);
    ctx.clip();
    if (coupleImg) {
      drawCoverImage(ctx, coupleImg, archX, archY, archW, archH);
    } else {
      const fallbackGrad = ctx.createLinearGradient(archX, archY, archX, archY + archH);
      fallbackGrad.addColorStop(0, hexToRgba(accentColor, 0.28));
      fallbackGrad.addColorStop(1, hexToRgba(accentColor, 0.08));
      ctx.fillStyle = fallbackGrad;
      ctx.fillRect(archX, archY, archW, archH);
      ctx.fillStyle = accentColor;
      ctx.font = `500 84px ${headingFont}`;
      ctx.fillText(initials, STORY_W / 2, archY + archH / 2);
    }
    ctx.restore();

    // Couple Names Lockup
    ctx.fillStyle = textColor;
    ctx.font = `600 94px ${headingFont}`;
    ctx.fillText(firstName, STORY_W / 2, 1058);

    ctx.fillStyle = accentColor;
    ctx.font = `italic 66px 'Alex Brush', 'Great Vibes', Georgia, serif`;
    ctx.fillText('&', STORY_W / 2, 1138);

    ctx.fillStyle = textColor;
    ctx.font = `600 94px ${headingFont}`;
    ctx.fillText(secondName, STORY_W / 2, 1218);

    // Date & Venue
    ctx.fillStyle = accentColor;
    ctx.font = `600 25px ${bodyFont}`;
    drawTrackedText(ctx, dateLabel, STORY_W / 2, 1316, 4);

    ctx.fillStyle = darkSurface ? 'rgba(255,255,255,0.78)' : 'rgba(28,25,23,0.72)';
    ctx.font = `400 28px ${bodyFont}`;
    drawWrappedCenterText(ctx, venueLabel, STORY_W / 2, 1372, 820, 38, 2);

    // Lower Story Link & QR Card (above Instagram reply safe zone)
    drawBottomShareCard(ctx, {
      qrCanvas,
      includeQr,
      includeLinkBadge,
      displayLink,
      accentColor,
      darkCard: darkSurface,
      bodyFont,
      yTop: 1455,
    });

    // Subtle Apna Invite footer wordmark
    ctx.fillStyle = darkSurface ? 'rgba(255,255,255,0.48)' : 'rgba(28,25,23,0.45)';
    ctx.font = `500 21px ${bodyFont}`;
    drawTrackedText(ctx, 'APNA INVITE  ·  HAR KHUSHI KA APNA INVITE', STORY_W / 2, 1814, 3);
  }

  // ==================== LAYOUT 2: FULL-BLEED PHOTO ====================
  else if (layout === 'photo') {
    if (coupleImg) {
      drawCoverImage(ctx, coupleImg, 0, 0, STORY_W, STORY_H);
    } else {
      const grad = ctx.createLinearGradient(0, 0, STORY_W, STORY_H);
      grad.addColorStop(0, bgColor);
      grad.addColorStop(1, accentColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STORY_W, STORY_H);
    }

    // Measured top & bottom editorial scrims for 4.5:1+ contrast
    const topScrim = ctx.createLinearGradient(0, 0, 0, 560);
    topScrim.addColorStop(0, 'rgba(12, 10, 9, 0.72)');
    topScrim.addColorStop(0.65, 'rgba(12, 10, 9, 0.25)');
    topScrim.addColorStop(1, 'rgba(12, 10, 9, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, STORY_W, 560);

    const botScrim = ctx.createLinearGradient(0, 820, 0, STORY_H);
    botScrim.addColorStop(0, 'rgba(12, 10, 9, 0)');
    botScrim.addColorStop(0.45, 'rgba(12, 10, 9, 0.65)');
    botScrim.addColorStop(1, 'rgba(12, 10, 9, 0.92)');
    ctx.fillStyle = botScrim;
    ctx.fillRect(0, 820, STORY_W, STORY_H - 820);

    // Delicate luminous border inside photo
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 64, STORY_W - 96, STORY_H - 128);

    // Top headline
    ctx.fillStyle = 'rgba(255, 245, 230, 0.92)';
    ctx.font = `600 26px ${bodyFont}`;
    drawTrackedText(ctx, safeHeadline, STORY_W / 2, 195, 10);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.font = `500 30px ${headingFont}`;
    ctx.fillText(initials, STORY_W / 2, 252);

    // Bottom Typography Cluster
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 104px ${headingFont}`;
    ctx.fillText(`${firstName} & ${secondName}`, STORY_W / 2, 1185);

    ctx.fillStyle = '#F5DFC2';
    ctx.font = `600 26px ${bodyFont}`;
    drawTrackedText(ctx, dateLabel, STORY_W / 2, 1278, 5);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = `400 30px ${bodyFont}`;
    drawWrappedCenterText(ctx, venueLabel, STORY_W / 2, 1340, 840, 40, 2);

    drawBottomShareCard(ctx, {
      qrCanvas,
      includeQr,
      includeLinkBadge,
      displayLink,
      accentColor,
      darkCard: true,
      bodyFont,
      yTop: 1445,
    });

    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.font = `500 20px ${bodyFont}`;
    drawTrackedText(ctx, 'APNA INVITE  ·  HAR KHUSHI KA APNA INVITE', STORY_W / 2, 1820, 3);
  }

  // ==================== LAYOUT 3: MINIMAL LUXE ====================
  else {
    const surface = darkSurface ? bgColor : '#FAF8F5';
    const ink = darkSurface ? '#F8F5F0' : '#1C1917';
    const subInk = darkSurface ? 'rgba(248,245,240,0.72)' : 'rgba(28,25,23,0.65)';

    ctx.fillStyle = surface;
    ctx.fillRect(0, 0, STORY_W, STORY_H);

    // Refined architectural border
    ctx.strokeStyle = hexToRgba(accentColor, 0.35);
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 92, STORY_W - 144, STORY_H - 184);

    // Monogram Crest Circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(STORY_W / 2, 265, 72, 0, Math.PI * 2);
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = hexToRgba(accentColor, 0.08);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = accentColor;
    ctx.font = `600 36px ${headingFont}`;
    ctx.fillText(initials, STORY_W / 2, 268);

    // Headline
    ctx.fillStyle = subInk;
    ctx.font = `600 25px ${bodyFont}`;
    drawTrackedText(ctx, safeHeadline, STORY_W / 2, 415, 10);

    // Oversized Editorial Names
    ctx.fillStyle = ink;
    ctx.font = `500 116px ${headingFont}`;
    ctx.fillText(firstName, STORY_W / 2, 565);

    ctx.fillStyle = accentColor;
    ctx.font = `italic 84px 'Alex Brush', 'Great Vibes', Georgia, serif`;
    ctx.fillText('&', STORY_W / 2, 675);

    ctx.fillStyle = ink;
    ctx.font = `500 116px ${headingFont}`;
    ctx.fillText(secondName, STORY_W / 2, 785);

    // Hairline rule
    ctx.strokeStyle = hexToRgba(accentColor, 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(STORY_W / 2 - 120, 895);
    ctx.lineTo(STORY_W / 2 + 120, 895);
    ctx.stroke();

    // Date & Venue
    ctx.fillStyle = accentColor;
    ctx.font = `600 28px ${bodyFont}`;
    drawTrackedText(ctx, dateLabel, STORY_W / 2, 965, 5);

    ctx.fillStyle = subInk;
    ctx.font = `400 30px ${bodyFont}`;
    drawWrappedCenterText(ctx, venueLabel, STORY_W / 2, 1035, 780, 42, 2);

    // Centered Minimal Photo Accent Strip (circular vignette if available)
    if (coupleImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(STORY_W / 2, 1240, 118, 0, Math.PI * 2);
      ctx.clip();
      drawCoverImage(ctx, coupleImg, STORY_W / 2 - 118, 1240 - 118, 236, 236);
      ctx.restore();

      ctx.beginPath();
      ctx.arc(STORY_W / 2, 1240, 126, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(accentColor, 0.55);
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    drawBottomShareCard(ctx, {
      qrCanvas,
      includeQr,
      includeLinkBadge,
      displayLink,
      accentColor,
      darkCard: darkSurface,
      bodyFont,
      yTop: 1435,
    });

    ctx.fillStyle = subInk;
    ctx.font = `500 20px ${bodyFont}`;
    drawTrackedText(ctx, 'APNA INVITE  ·  HAR KHUSHI KA APNA INVITE', STORY_W / 2, 1805, 3);
  }

  const dataUrl = canvas.toDataURL('image/png', 0.96);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 0.96)
  );
  const fileName = `${slugify(invitation.slug || `${firstName}-${secondName}`)}-instagram-story.png`;

  return { dataUrl, blob, fileName };
}

function drawBottomShareCard(
  ctx: CanvasRenderingContext2D,
  opts: {
    qrCanvas: HTMLCanvasElement | null;
    includeQr: boolean;
    includeLinkBadge: boolean;
    displayLink: string;
    accentColor: string;
    darkCard: boolean;
    bodyFont: string;
    yTop: number;
  }
) {
  const { qrCanvas, includeQr, includeLinkBadge, displayLink, accentColor, darkCard, bodyFont, yTop } =
    opts;
  if (!includeQr && !includeLinkBadge) return;

  const cardW = 860;
  const cardH = includeQr ? 268 : 148;
  const cardX = (STORY_W - cardW) / 2;

  ctx.save();
  drawRoundedRect(ctx, cardX, yTop, cardW, cardH, 34);
  ctx.fillStyle = darkCard ? 'rgba(18, 16, 15, 0.72)' : 'rgba(255, 255, 255, 0.88)';
  ctx.fill();
  ctx.strokeStyle = darkCard ? 'rgba(255, 255, 255, 0.22)' : hexToRgba(accentColor, 0.32);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  if (includeQr && qrCanvas) {
    // Left side: Crisp white QR box
    const qrBoxSize = 204;
    const qrBoxX = cardX + 34;
    const qrBoxY = yTop + (cardH - qrBoxSize) / 2;

    ctx.save();
    drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.drawImage(qrCanvas, qrBoxX + 12, qrBoxY + 12, qrBoxSize - 24, qrBoxSize - 24);
    ctx.restore();

    // Right side: Callout + Visible Invitation Link Pill
    const textX = qrBoxX + qrBoxSize + 36;
    ctx.textAlign = 'left';

    ctx.fillStyle = darkCard ? '#F5DFC2' : accentColor;
    ctx.font = `700 22px ${bodyFont}`;
    ctx.fillText('SCAN OR TAP INVITATION LINK', textX, yTop + 76);

    ctx.fillStyle = darkCard ? 'rgba(255,255,255,0.88)' : '#292524';
    ctx.font = `400 24px ${bodyFont}`;
    ctx.fillText('Open RSVP, Venue Map & Schedule', textX, yTop + 116);

    if (includeLinkBadge) {
      const pillX = textX;
      const pillY = yTop + 150;
      const pillW = cardX + cardW - pillX - 34;
      const pillH = 64;

      ctx.save();
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 18);
      ctx.fillStyle = accentColor;
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 23px ${bodyFont}`;
      const truncated =
        displayLink.length > 34 ? `${displayLink.slice(0, 31)}...` : displayLink;
      ctx.fillText(`🔗  ${truncated}`, pillX + 22, pillY + pillH / 2 + 1);
    }
    ctx.textAlign = 'center';
  } else if (includeLinkBadge) {
    // Link-only centered sleek badge
    ctx.fillStyle = darkCard ? '#F5DFC2' : accentColor;
    ctx.font = `700 22px ${bodyFont}`;
    drawTrackedText(ctx, 'TAP LINK TO OPEN INVITATION', STORY_W / 2, yTop + 44, 5);

    const pillW = 740;
    const pillH = 60;
    const pillX = (STORY_W - pillW) / 2;
    const pillY = yTop + 72;

    ctx.save();
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 18);
    ctx.fillStyle = accentColor;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 25px ${bodyFont}`;
    ctx.fillText(`🔗  ${displayLink}`, STORY_W / 2, pillY + pillH / 2 + 1);
  }
}

export async function copyUrlToClipboard(url: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = url;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    return true;
  } catch {
    return false;
  }
}

export function triggerStoryDownload(dataUrl: string, fileName: string) {
  const link = document.createElement('a');
  link.download = fileName;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
