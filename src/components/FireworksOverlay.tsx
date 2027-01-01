import React, { useEffect, useRef } from 'react';
import { Library, Play, Radio, RotateCcw, Sparkles, X } from 'lucide-react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
}

interface Rocket {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  color: string;
}

const BURST_COLORS = [
  '#10B981', // emerald
  '#F59E0B', // gold
  '#3B82F6', // cobalt
  '#F43F5E', // rose
  '#8B5CF6', // violet
  '#FB923C', // amber
  '#FACC15', // warm starlight
];

interface FireworksOverlayProps {
  visible: boolean;
  songTitle: string;
  completedMode?: 'practice' | 'listen';
  onDismiss: () => void;
  onPractice?: () => void;
  onReplay: () => void;
  onBrowseSongs: () => void;
}

export const FireworksOverlay: React.FC<FireworksOverlayProps> = ({
  visible,
  songTitle,
  completedMode = 'listen',
  onDismiss,
  onPractice,
  onReplay,
  onBrowseSongs,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (!visible) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onDismissRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const autoHideTimer = window.setTimeout(() => {
      onDismissRef.current();
    }, 6200);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const canvas = canvasRef.current;
    if (!canvas || prefersReduced) {
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.clearTimeout(autoHideTimer);
      };
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.clearTimeout(autoHideTimer);
      };
    }

    let rafId = 0;
    const updateSize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    updateSize();

    const handleResize = () => {
      updateSize();
    };
    window.addEventListener('resize', handleResize);

    const particles: Particle[] = [];
    const rockets: Rocket[] = [];

    const spawnBurst = (cx: number, cy: number, baseColor: string) => {
      const count = 48 + Math.floor(Math.random() * 24);
      const secondaryColor = BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = 2.0 + Math.random() * 5.0;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.01 + Math.random() * 0.01,
          size: 2.2 + Math.random() * 2.8,
          color: i % 3 === 0 ? secondaryColor : baseColor,
        });
      }
    };

    const launchRocket = (xFrac?: number) => {
      const color = BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)];
      rockets.push({
        x: (width || window.innerWidth) * (xFrac ?? 0.14 + Math.random() * 0.72),
        y: (height || window.innerHeight) + 10,
        vy: -(9.0 + Math.random() * 4.0),
        targetY: (height || window.innerHeight) * (0.15 + Math.random() * 0.35),
        color,
      });
    };

    // Immediate opening salvo across multiple screen positions
    const w = width || window.innerWidth;
    const h = height || window.innerHeight;
    spawnBurst(w * 0.25, h * 0.3, '#10B981');
    spawnBurst(w * 0.75, h * 0.28, '#F59E0B');
    spawnBurst(w * 0.5, h * 0.22, '#3B82F6');
    launchRocket(0.35);
    launchRocket(0.65);

    const launchTimer1 = window.setTimeout(() => launchRocket(0.2), 320);
    const launchTimer2 = window.setTimeout(() => launchRocket(0.8), 580);
    const interval = window.setInterval(() => {
      if (rockets.length < 4 && particles.length < 450) {
        launchRocket();
      }
    }, 600);

    const stopLaunchingTimer = window.setTimeout(() => {
      window.clearInterval(interval);
    }, 4600);

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      // Update & draw ascending rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy;
        r.vy += 0.06;

        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = r.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = r.color;
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY || r.vy >= -0.4) {
          spawnBurst(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      // Update & draw burst sparks
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.982;
        p.vy = p.vy * 0.982 + 0.065;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(autoHideTimer);
      window.clearTimeout(launchTimer1);
      window.clearTimeout(launchTimer2);
      window.clearTimeout(stopLaunchingTimer);
      window.clearInterval(interval);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Finished ${songTitle}`}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      />
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-sm bg-[var(--cn-surface)]/95 backdrop-blur-md border border-[var(--cn-border)] rounded-2xl p-6 shadow-2xl text-center space-y-4"
      >
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          aria-label="Close celebration"
          className="absolute top-3 right-3 p-1.5 rounded-lg text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto w-11 h-11 rounded-full bg-[var(--cn-accent-soft)] text-[var(--cn-accent)] flex items-center justify-center">
          <Sparkles className="w-5 h-5" />
        </div>

        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cn-accent)]">
            {completedMode === 'practice' ? 'Practice complete' : 'Playback complete'}
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[var(--cn-ink)] tracking-tight">
            Bravo!
          </h2>
          <p className="text-sm text-[var(--cn-ink-2)] truncate">{songTitle}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {onPractice && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onPractice();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] transition-colors cursor-pointer"
            >
              {completedMode === 'practice' ? (
                <RotateCcw className="w-3.5 h-3.5" />
              ) : (
                <Radio className="w-3.5 h-3.5" />
              )}
              {completedMode === 'practice' ? 'Practice again' : 'Start Practice'}
            </button>
          )}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onReplay();
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              onPractice
                ? 'border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)]'
                : 'bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)]'
            }`}
          >
            {completedMode === 'practice' ? (
              <Play className="w-3.5 h-3.5 fill-current" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" />
            )}
            {completedMode === 'practice' ? 'Listen' : 'Listen again'}
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onBrowseSongs();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] hover:bg-[var(--cn-surface-well)] transition-colors cursor-pointer"
          >
            <Library className="w-3.5 h-3.5" />
            Songs
          </button>
        </div>
      </div>
    </div>
  );
};
