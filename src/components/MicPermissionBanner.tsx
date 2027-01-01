import React from 'react';
import { Mic, MicOff } from 'lucide-react';

interface MicPermissionBannerProps {
  micError: string | null;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  onRetryMic: () => void;
  compact?: boolean;
}

export const MicPermissionBanner: React.FC<MicPermissionBannerProps> = ({
  micError,
  micPermission,
  onRetryMic,
  compact = false,
}) => {
  const isUnsupported = micPermission === 'unsupported';
  const isDenied = micPermission === 'denied';

  if (!micError && !isDenied && !isUnsupported) {
    return null;
  }

  return (
    <div
      className={`rounded-xl border border-[var(--cn-danger)]/40 bg-[var(--cn-danger-soft)] text-[var(--cn-danger)] ${
        compact ? 'px-3 py-2.5 text-xs' : 'px-4 py-3 text-xs sm:text-sm'
      }`}
      role="alert"
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          <MicOff className="w-4 h-4 shrink-0 text-[var(--cn-danger)] mt-0.5" />
          <div className="space-y-1.5 min-w-0">
            <p className="font-semibold text-[var(--cn-danger)]">
              {isUnsupported
                ? 'Microphone is not available in this browser or context.'
                : isDenied
                ? 'Microphone access is blocked.'
                : micError}
            </p>

            {isUnsupported ? (
              <p className="text-[var(--cn-ink-2)] leading-relaxed">
                Open this app over <strong>HTTPS</strong> in a modern browser (Chrome, Edge, Safari, or Firefox) or outside restricted preview frames. You can still use{' '}
                <strong>Listen</strong> and tap the on-screen instrument to practice or record.
              </p>
            ) : (
              <>
                <ol className="list-decimal list-inside space-y-0.5 text-[var(--cn-ink-2)] leading-relaxed">
                  <li>
                    Click the <strong>lock / site settings icon</strong> next to the browser address bar.
                  </li>
                  <li>
                    Change <strong>Microphone</strong> to <strong>Allow</strong>.
                  </li>
                  <li>
                    Click <strong>Check &amp; Retry</strong> below (or refresh the page if it still stays blocked).
                  </li>
                </ol>
                <p className="text-[11px] text-[var(--cn-ink-muted)]">
                  On Windows, macOS, or Android, also check system Privacy settings to make sure your browser has microphone access. Live mic detection stays disabled until allowed — you can still use{' '}
                  <strong>Listen</strong> and click/tap the on-screen instrument anytime.
                </p>
              </>
            )}
          </div>
        </div>

        {!isUnsupported && (
          <button
            type="button"
            onClick={onRetryMic}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--cn-surface)] border border-[var(--cn-danger)]/40 text-xs font-semibold text-[var(--cn-danger)] hover:bg-[var(--cn-surface-muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            Check &amp; Retry
          </button>
        )}
      </div>
    </div>
  );
};
