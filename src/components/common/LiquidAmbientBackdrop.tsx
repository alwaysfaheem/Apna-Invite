import { useAmbient } from '../../context/AmbientContext';

interface PetalConfig {
  id: number;
  left: string;
  size: number;
  delay: string;
  duration: string;
  swayDuration: string;
  fill: string;
  opacity: number;
}

interface SparkleConfig {
  id: number;
  top: string;
  left: string;
  size: number;
  delay: string;
  duration: string;
  color: string;
}

const PETALS: PetalConfig[] = [
  { id: 1, left: '6%', size: 18, delay: '0s', duration: '18s', swayDuration: '6s', fill: '#F3D1DA', opacity: 0.7 },
  { id: 2, left: '16%', size: 14, delay: '-5s', duration: '21s', swayDuration: '7.5s', fill: '#F8E3D5', opacity: 0.62 },
  { id: 3, left: '28%', size: 20, delay: '-11s', duration: '24s', swayDuration: '6.8s', fill: '#EAD5E8', opacity: 0.56 },
  { id: 4, left: '42%', size: 13, delay: '-3s', duration: '19s', swayDuration: '5.6s', fill: '#F7D8DF', opacity: 0.65 },
  { id: 5, left: '56%', size: 17, delay: '-9s', duration: '22s', swayDuration: '7.2s', fill: '#F9E7D2', opacity: 0.58 },
  { id: 6, left: '69%', size: 15, delay: '-14s', duration: '20s', swayDuration: '6.3s', fill: '#F2CAD6', opacity: 0.68 },
  { id: 7, left: '81%', size: 19, delay: '-2s', duration: '23s', swayDuration: '7.8s', fill: '#EFE0F2', opacity: 0.58 },
  { id: 8, left: '92%', size: 15, delay: '-7s', duration: '17s', swayDuration: '5.9s', fill: '#F8DCE2', opacity: 0.66 },
  { id: 9, left: '22%', size: 12, delay: '-16s', duration: '25s', swayDuration: '8s', fill: '#FBEBD8', opacity: 0.52 },
  { id: 10, left: '75%', size: 13, delay: '-12s', duration: '21s', swayDuration: '6.5s', fill: '#F5D2DC', opacity: 0.6 },
];

const SPARKLES: SparkleConfig[] = [
  { id: 1, top: '11%', left: '9%', size: 16, delay: '0s', duration: '3.8s', color: '#D4A857' },
  { id: 2, top: '19%', left: '24%', size: 11, delay: '1.1s', duration: '4.4s', color: '#E2BE74' },
  { id: 3, top: '13%', left: '78%', size: 18, delay: '0.6s', duration: '3.5s', color: '#CFA052' },
  { id: 4, top: '26%', left: '91%', size: 13, delay: '2.1s', duration: '4.2s', color: '#DFB96D' },
  { id: 5, top: '38%', left: '5%', size: 14, delay: '1.7s', duration: '3.9s', color: '#D8AD5C' },
  { id: 6, top: '46%', left: '94%', size: 16, delay: '0.4s', duration: '4.6s', color: '#E5C37E' },
  { id: 7, top: '59%', left: '12%', size: 11, delay: '2.6s', duration: '3.6s', color: '#D1A24F' },
  { id: 8, top: '66%', left: '86%', size: 15, delay: '1.3s', duration: '4.1s', color: '#DFB768' },
  { id: 9, top: '79%', left: '7%', size: 17, delay: '0.9s', duration: '4.5s', color: '#D6AA59' },
  { id: 10, top: '84%', left: '74%', size: 12, delay: '2.3s', duration: '3.7s', color: '#E2BE74' },
  { id: 11, top: '31%', left: '48%', size: 10, delay: '1.9s', duration: '4.8s', color: '#D9AE5E' },
  { id: 12, top: '72%', left: '34%', size: 12, delay: '0.2s', duration: '4.3s', color: '#D4A653' },
  { id: 13, top: '8%', left: '54%', size: 13, delay: '2.9s', duration: '3.9s', color: '#DFB96D' },
  { id: 14, top: '91%', left: '90%', size: 15, delay: '1.5s', duration: '4.0s', color: '#CFA052' },
];

function FourPointSparkle({ size, color }: { size: number; color: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="drop-shadow-[0_0_6px_rgba(218,175,92,0.55)]"
    >
      <path
        d="M12 1.5C12.7 7.6 16.4 11.3 22.5 12C16.4 12.7 12.7 16.4 12 22.5C11.3 16.4 7.6 12.7 1.5 12C7.6 11.3 11.3 7.6 12 1.5Z"
        fill={color}
      />
      <circle cx="12" cy="12" r="1.6" fill="#FFFDF7" />
    </svg>
  );
}

function FloralPetal({ size, fill }: { size: number; fill: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M14 2C19.5 4.2 24 10.2 22.4 16.8C21 22.4 16.2 25.5 13.5 26C10.8 25.2 6.2 21.8 5.4 16.2C4.5 10.1 8.8 4.4 14 2Z"
        fill={fill}
      />
      <path
        d="M14 4.5C16.4 9.2 16.2 17.5 13.7 23.6"
        stroke="rgba(255,255,255,0.65)"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface LiquidAmbientBackdropProps {
  subtle?: boolean;
}

export function LiquidAmbientBackdrop({ subtle = false }: LiquidAmbientBackdropProps) {
  const { ambientEnabled } = useAmbient();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Layer 0: Luminous Pastel Pearl Aurora Mesh */}
      <div
        className={`absolute -top-32 -left-24 w-[42rem] h-[42rem] rounded-full blur-[96px] ${
          ambientEnabled ? 'animate-aurora-1' : ''
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(246, 206, 218, 0.58) 0%, rgba(252, 232, 238, 0.25) 48%, transparent 72%)',
          opacity: subtle ? 0.55 : 0.85,
        }}
      />
      <div
        className={`absolute top-[22%] -right-28 w-[38rem] h-[38rem] rounded-full blur-[100px] ${
          ambientEnabled ? 'animate-aurora-2' : ''
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(226, 214, 248, 0.56) 0%, rgba(238, 232, 252, 0.22) 50%, transparent 72%)',
          opacity: subtle ? 0.5 : 0.8,
        }}
      />
      <div
        className={`absolute -bottom-36 left-[28%] w-[44rem] h-[44rem] rounded-full blur-[104px] ${
          ambientEnabled ? 'animate-aurora-3' : ''
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(248, 224, 189, 0.54) 0%, rgba(252, 240, 220, 0.22) 48%, transparent 72%)',
          opacity: subtle ? 0.45 : 0.78,
        }}
      />

      {/* Subtle Iridescent Refraction Arc */}
      <div
        className="absolute inset-x-0 top-0 h-[520px] opacity-40"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% -10%, rgba(255,255,255,0.95) 0%, rgba(255,244,248,0.35) 55%, transparent 100%)',
        }}
      />

      {/* Layer 1: Drifting Botanical Petals & Twinkling Gold Sparkles */}
      {ambientEnabled && (
        <>
          {(subtle ? PETALS.slice(0, 5) : PETALS).map((p) => (
            <div
              key={`petal-${p.id}`}
              className="absolute -top-10 animate-petal-fall"
              style={{
                left: p.left,
                opacity: subtle ? p.opacity * 0.65 : p.opacity,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            >
              <div
                className="animate-petal-sway"
                style={{
                  animationDuration: p.swayDuration,
                  animationDelay: p.delay,
                }}
              >
                <FloralPetal size={p.size} fill={p.fill} />
              </div>
            </div>
          ))}

          {(subtle ? SPARKLES.slice(0, 7) : SPARKLES).map((s) => (
            <div
              key={`sparkle-${s.id}`}
              className="absolute animate-sparkle-twinkle"
              style={{
                top: s.top,
                left: s.left,
                animationDelay: s.delay,
                animationDuration: s.duration,
              }}
            >
              <FourPointSparkle size={s.size} color={s.color} />
            </div>
          ))}
        </>
      )}
    </div>
  );
}

/**
 * Lightweight celebratory sparkles & drifting petals overlay for live wedding invitations
 * when toggled on by the visitor (or gently shown on the opening screen).
 */
export function InvitationAmbientOverlay({
  accentColor = '#D4A857',
  density = 'normal',
  fixedViewport = false,
}: {
  accentColor?: string;
  density?: 'opening' | 'normal';
  fixedViewport?: boolean;
}) {
  const petalSubset = density === 'opening' ? PETALS.slice(0, 6) : PETALS.slice(0, 8);
  const sparkleSubset = density === 'opening' ? SPARKLES.slice(0, 8) : SPARKLES.slice(0, 10);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${
        fixedViewport ? 'fixed inset-0' : 'absolute inset-0'
      } z-20 overflow-hidden select-none`}
    >
      {petalSubset.map((p) => (
        <div
          key={`inv-petal-${p.id}`}
          className="absolute -top-10 animate-petal-fall"
          style={{
            left: p.left,
            opacity: p.opacity * 0.72,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        >
          <div
            className="animate-petal-sway"
            style={{
              animationDuration: p.swayDuration,
              animationDelay: p.delay,
            }}
          >
            <FloralPetal size={p.size} fill={p.fill} />
          </div>
        </div>
      ))}

      {sparkleSubset.map((s) => (
        <div
          key={`inv-sparkle-${s.id}`}
          className="absolute animate-sparkle-twinkle"
          style={{
            top: s.top,
            left: s.left,
            animationDelay: s.delay,
            animationDuration: s.duration,
          }}
        >
          <FourPointSparkle size={s.size} color={accentColor} />
        </div>
      ))}
    </div>
  );
}
