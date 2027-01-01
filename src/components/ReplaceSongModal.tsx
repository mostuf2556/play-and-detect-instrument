import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  ScrollText,
  Trash2,
  X,
} from 'lucide-react';
import {
  AI_PROVIDERS,
  AiProviderPrefs,
  AiRequestError,
  ModelAttemptRecord,
  ProviderModelOption,
  SongGenerationReport,
  fetchOpenRouterAllModels,
  generateSongWithProvider,
} from '../services/aiProviders';
import {
  copyTextToClipboard,
  formatDiagnosticReportMarkdown,
} from '../services/diagnosticLog';
import { BUILT_IN_SONG_IDS } from '../data/library';
import { Song } from '../types/music';
import { SongSearchReportPanel } from './SongSearchReportPanel';

interface ReplaceSongModalProps {
  isOpen: boolean;
  songs: Song[];
  activeSongId: string;
  prefs: AiProviderPrefs;
  onPrefsChange: (updater: (prev: AiProviderPrefs) => AiProviderPrefs) => void;
  onClose: () => void;
  onOpenFullLogs?: () => void;
  onReplaceSong: (
    targetSongId: string,
    newSong: Song,
    report: SongGenerationReport
  ) => void;
}

const QUICK_SONGS = [
  'Ode to Joy (Beethoven)',
  'Twinkle Twinkle Little Star',
  'Greensleeves',
  'Happy Birthday',
  'Frère Jacques',
  'Canon in D (Melody)',
];

export const ReplaceSongModal: React.FC<ReplaceSongModalProps> = ({
  isOpen,
  songs,
  activeSongId,
  prefs,
  onPrefsChange,
  onClose,
  onOpenFullLogs,
  onReplaceSong,
}) => {
  const [targetSongId, setTargetSongId] = useState('add-new');
  const [prompt, setPrompt] = useState('');
  const [measures, setMeasures] = useState(8);
  const [openRouterModels, setOpenRouterModels] = useState<ProviderModelOption[]>(
    AI_PROVIDERS[0].presetModels
  );
  const [modelsAreLive, setModelsAreLive] = useState(false);
  const [modelSearch, setModelSearch] = useState('');
  const [raceMode, setRaceMode] = useState<'all-free' | 'all-models' | 'single'>('all-free');
  const [concurrency, setConcurrency] = useState(4);
  const [showKey, setShowKey] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorDetail, setErrorDetail] = useState<{
    message: string;
    stack?: string;
    report?: SongGenerationReport;
  } | null>(null);
  const [copiedError, setCopiedError] = useState(false);
  const [waveInfo, setWaveInfo] = useState<{
    wave: number;
    totalWaves: number;
    totalModels: number;
  } | null>(null);
  const [attempts, setAttempts] = useState<Record<string, ModelAttemptRecord>>({});
  const abortControllerRef = useRef<AbortController | null>(null);

  const activeProvider =
    AI_PROVIDERS.find((p) => p.id === prefs.activeProvider) ?? AI_PROVIDERS[0];
  const currentApiKey = prefs.keys[activeProvider.id] ?? '';
  const currentModel = prefs.models[activeProvider.id] ?? activeProvider.defaultModel;

  const loadOpenRouterModels = async (forceRefresh = false) => {
    setLoadingModels(true);
    try {
      const list = await fetchOpenRouterAllModels(forceRefresh);
      setOpenRouterModels(list);
      setModelsAreLive(list.length > AI_PROVIDERS[0].presetModels.length);
    } finally {
      setLoadingModels(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setTargetSongId(
        BUILT_IN_SONG_IDS.has(activeSongId) ? 'add-new' : activeSongId
      );
      setErrorDetail(null);
      setAttempts({});
      setWaveInfo(null);
      if (activeProvider.id === 'openrouter') {
        loadOpenRouterModels(false);
      }
    } else {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    }
  }, [isOpen, activeSongId, activeProvider.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (submitting) handleCancelGeneration();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const displayedModels =
    activeProvider.id === 'openrouter'
      ? openRouterModels.filter((m) => {
          if (prefs.freeOnlyOnOpenRouter && !m.isFree) return false;
          if (!modelSearch.trim()) return true;
          const q = modelSearch.toLowerCase();
          return m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q);
        })
      : activeProvider.presetModels;

  const handleCancelGeneration = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  };

  const handleCopyError = async () => {
    if (!errorDetail) return;
    const report = errorDetail.report;
    const text = report
      ? formatDiagnosticReportMarkdown({
          title: `Error Report: Song Search "${report.query}"`,
          overrideLogs: [...(report.clientLogs ?? []), ...(report.serverLogs ?? [])],
          overrideNetworkRecords: report.networkRecords ?? [],
          overrideExchanges: report.networkExchanges ?? [],
          extraContext: {
            errorMessage: errorDetail.message,
            errorStack: errorDetail.stack,
            provider: report.provider,
            totalCandidates: report.totalCandidates,
            failedCount: report.failedCount,
            attempts: report.attempts.map(({ networkExchange: _ignored, ...rest }) => rest),
          },
        })
      : formatDiagnosticReportMarkdown({
          title: 'Error Report: Song Replacement',
          extraContext: {
            errorMessage: errorDetail.message,
            errorStack: errorDetail.stack,
          },
        });
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedError(true);
      window.setTimeout(() => setCopiedError(false), 1800);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentApiKey.trim() && activeProvider.id !== 'custom') {
      setErrorDetail({
        message: `Enter your ${activeProvider.label} API key to generate a song.`,
      });
      return;
    }
    const trimmed = prompt.trim();
    if (!trimmed) {
      setErrorDetail({ message: 'Enter a song title or melody request.' });
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setSubmitting(true);
    setErrorDetail(null);
    setAttempts({});
    setWaveInfo(null);

    try {
      const { song, report } = await generateSongWithProvider({
        provider: activeProvider.id,
        apiKey: currentApiKey,
        model: currentModel,
        customBaseUrl: prefs.customBaseUrl,
        prompt: trimmed,
        measures,
        modelsList: activeProvider.id === 'openrouter' ? openRouterModels : undefined,
        raceAllModels: activeProvider.id === 'openrouter' && raceMode !== 'single',
        freeOnlyOnRace: raceMode === 'all-free',
        concurrency,
        signal: controller.signal,
        onAttemptUpdate: (update) => {
          setWaveInfo({
            wave: update.wave,
            totalWaves: update.totalWaves,
            totalModels: update.totalModels,
          });
          setAttempts((prev) => ({
            ...prev,
            [update.model]: update,
          }));
        },
      });
      onReplaceSong(targetSongId, song, report);
      setPrompt('');
      onClose();
    } catch (err) {
      const isAiErr = err instanceof AiRequestError;
      setErrorDetail({
        message: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
        report: isAiErr ? err.report : undefined,
      });
    } finally {
      abortControllerRef.current = null;
      setSubmitting(false);
    }
  };

  const attemptList = Object.values(attempts);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Replace song using AI provider"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--cn-border-subtle)]">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[var(--cn-ink)]">
              Replace a song
            </h2>
            <p className="text-xs text-[var(--cn-ink-muted)] mt-0.5">
              Unrestricted client-side search across OpenRouter, Gemini, OpenAI, Claude, DeepSeek, Groq, Mistral, or custom endpoints.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenFullLogs && (
              <button
                type="button"
                onClick={onOpenFullLogs}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer whitespace-nowrap shrink-0"
              >
                <ScrollText className="w-3.5 h-3.5" />
                Full log
              </button>
            )}
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (submitting) handleCancelGeneration();
                onClose();
              }}
              aria-label="Close modal"
              className="p-1.5 rounded-lg text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] hover:text-[var(--cn-ink)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Provider selector */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[var(--cn-ink)]">AI Provider</span>
            <div className="flex flex-wrap gap-1.5">
              {AI_PROVIDERS.map((provider) => {
                const hasKey = Boolean(prefs.keys[provider.id]?.trim());
                const isSelected = provider.id === activeProvider.id;
                return (
                  <button
                    key={provider.id}
                    type="button"
                    onClick={() => {
                      onPrefsChange((prev) => ({ ...prev, activeProvider: provider.id }));
                      setErrorDetail(null);
                    }}
                    disabled={submitting}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[var(--cn-ink)] text-[var(--cn-canvas)] border-[var(--cn-ink)]'
                        : 'bg-[var(--cn-surface)] text-[var(--cn-ink-2)] border-[var(--cn-border-strong)] hover:bg-[var(--cn-surface-well)]'
                    }`}
                  >
                    {provider.label}
                    {hasKey ? ' ✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Per-provider API key + optional Custom Base URL */}
          <div className="space-y-3 p-3.5 rounded-xl bg-[var(--cn-surface-soft)] border border-[var(--cn-border)]">
            {activeProvider.id === 'custom' && (
              <div className="space-y-1">
                <label
                  htmlFor="custom-base-url"
                  className="text-xs font-semibold text-[var(--cn-ink)]"
                >
                  OpenAI-Compatible Base URL
                </label>
                <input
                  id="custom-base-url"
                  type="url"
                  value={prefs.customBaseUrl}
                  onChange={(e) =>
                    onPrefsChange((prev) => ({ ...prev, customBaseUrl: e.target.value }))
                  }
                  placeholder="https://api.x.ai/v1 or http://localhost:11434/v1"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 focus:border-[var(--cn-accent)]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="provider-api-key"
                  className="text-xs font-semibold text-[var(--cn-ink)]"
                >
                  {activeProvider.label} API key
                </label>
                {currentApiKey && (
                  <button
                    type="button"
                    onClick={() =>
                      onPrefsChange((prev) => ({
                        ...prev,
                        keys: { ...prev.keys, [activeProvider.id]: '' },
                      }))
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--cn-danger)] hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear key
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="provider-api-key"
                  type={showKey ? 'text' : 'password'}
                  value={currentApiKey}
                  onChange={(e) =>
                    onPrefsChange((prev) => ({
                      ...prev,
                      keys: { ...prev.keys, [activeProvider.id]: e.target.value },
                    }))
                  }
                  placeholder={activeProvider.keyPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full pr-10 pl-3 py-2 text-xs font-mono rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] placeholder:text-[var(--cn-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 focus:border-[var(--cn-accent)]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--cn-ink-muted)] hover:text-[var(--cn-ink)] cursor-pointer"
                >
                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cn-ink-muted)]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={prefs.rememberKeys}
                    onChange={(e) =>
                      onPrefsChange((prev) => ({ ...prev, rememberKeys: e.target.checked }))
                    }
                    className="accent-[var(--cn-accent)] w-3.5 h-3.5 cursor-pointer"
                  />
                  <span>Remember all provider keys in browser preferences</span>
                </label>
                {activeProvider.keyHelpUrl && (
                  <a
                    href={activeProvider.keyHelpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--cn-accent)] hover:underline"
                  >
                    Get API key
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Song slot & query */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-2">
              <label
                htmlFor="song-prompt-input"
                className="block text-xs font-medium text-[var(--cn-ink-2)]"
              >
                New song title or melody request
              </label>
              <input
                id="song-prompt-input"
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Any song, composer, scale, or custom melody..."
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] placeholder:text-[var(--cn-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 focus:border-[var(--cn-accent)]"
              />
            </div>
            <div className="space-y-2">
              <label
                htmlFor="measures-select"
                className="block text-xs font-medium text-[var(--cn-ink-2)]"
              >
                Target length
              </label>
              <select
                id="measures-select"
                value={measures}
                onChange={(e) => setMeasures(Number(e.target.value))}
                disabled={submitting}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)]"
              >
                <option value={4}>4 bars</option>
                <option value={8}>8 bars</option>
                <option value={12}>12 bars</option>
                <option value={16}>16 bars</option>
                <option value={24}>24 bars</option>
                <option value={32}>32 bars</option>
                <option value={48}>48 bars</option>
                <option value={64}>64 bars</option>
                <option value={96}>96 bars</option>
                <option value={128}>128 bars</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--cn-ink-muted)] -mt-2">
            <span>Suggestions:</span>
            {QUICK_SONGS.map((sample, idx) => (
              <React.Fragment key={sample}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <button
                  type="button"
                  onClick={() => setPrompt(sample)}
                  className="hover:text-[var(--cn-accent)] hover:underline transition-colors cursor-pointer"
                >
                  {sample.split(' (')[0]}
                </button>
              </React.Fragment>
            ))}
          </div>

          {/* Save destination (built-in songs are always preserved) */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--cn-ink-2)]">
              Save destination (built-in songs stay safe)
            </span>
            <select
              value={targetSongId}
              onChange={(e) => setTargetSongId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)]"
            >
              <option value="add-new">Add as new custom song (keep all built-ins)</option>
              {songs
                .filter((s) => !BUILT_IN_SONG_IDS.has(s.id))
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    Replace custom song: {s.title}
                  </option>
                ))}
            </select>
          </div>

          {/* Unrestricted model picker + custom model ID */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="provider-model-select"
                className="text-xs font-medium text-[var(--cn-ink-2)]"
              >
                Model{' '}
                {activeProvider.id === 'openrouter'
                  ? `(${displayedModels.length} shown · ${
                      openRouterModels.filter((m) => m.isFree).length
                    } free · ${openRouterModels.length} total${
                      loadingModels
                        ? ' · loading…'
                        : modelsAreLive
                        ? ' · live'
                        : ' · presets only'
                    })`
                  : '(pick preset or enter any ID)'}
              </label>
              {activeProvider.id === 'openrouter' && (
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--cn-ink-2)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prefs.freeOnlyOnOpenRouter}
                      onChange={(e) =>
                        onPrefsChange((prev) => ({
                          ...prev,
                          freeOnlyOnOpenRouter: e.target.checked,
                        }))
                      }
                      className="accent-[var(--cn-accent)] w-3.5 h-3.5 cursor-pointer"
                    />
                    <span>Filter list to free</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => loadOpenRouterModels(true)}
                    disabled={loadingModels || submitting}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)] cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingModels ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>
              )}
            </div>

            {activeProvider.id === 'openrouter' && (
              <input
                type="text"
                value={modelSearch}
                onChange={(e) => setModelSearch(e.target.value)}
                placeholder="Filter models by name or ID..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] text-[var(--cn-ink)] placeholder:text-[var(--cn-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 focus:border-[var(--cn-accent)]"
              />
            )}

            {displayedModels.length > 0 && (
              <select
                id="provider-model-select"
                value={displayedModels.some((m) => m.id === currentModel) ? currentModel : ''}
                onChange={(e) => {
                  if (e.target.value) {
                    onPrefsChange((prev) => ({
                      ...prev,
                      models: { ...prev.models, [activeProvider.id]: e.target.value },
                    }));
                  }
                }}
                disabled={submitting}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] disabled:opacity-60"
              >
                <option value="">— Select preset or type custom ID below —</option>
                {displayedModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.isFree ? '[FREE] ' : ''}
                    {m.name} ({m.id})
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              value={currentModel}
              onChange={(e) =>
                onPrefsChange((prev) => ({
                  ...prev,
                  models: { ...prev.models, [activeProvider.id]: e.target.value },
                }))
              }
              placeholder="Or type any model ID..."
              disabled={submitting}
              className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--cn-accent)]/30 focus:border-[var(--cn-accent)]"
            />

            {activeProvider.id === 'openrouter' && (
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--cn-ink-2)]">
                    Search strategy (parallel waves + sequential fallback)
                  </span>
                  {raceMode !== 'single' && (
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--cn-ink-2)]">
                      <span>Parallel</span>
                      <select
                        value={concurrency}
                        onChange={(e) => setConcurrency(Number(e.target.value))}
                        disabled={submitting}
                        className="px-1.5 py-0.5 text-xs font-mono rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink)]"
                      >
                        <option value={2}>2</option>
                        <option value={4}>4</option>
                        <option value={6}>6</option>
                        <option value={8}>8</option>
                      </select>
                    </label>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[var(--cn-surface-muted)] rounded-lg">
                  {(
                    [
                      [
                        'all-free',
                        `All free (${openRouterModels.filter((m) => m.isFree).length})`,
                      ],
                      ['all-models', `All models (${openRouterModels.length})`],
                      ['single', 'Selected only'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={submitting}
                      onClick={() => setRaceMode(mode)}
                      className={`px-2 py-1.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                        raceMode === mode
                          ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                          : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[var(--cn-ink-muted)]">
                  {raceMode === 'all-free'
                    ? 'Tries every live free OpenRouter model (skips 403/429/empty/invalid responses without stopping early).'
                    : raceMode === 'all-models'
                    ? 'Tries every free model first, then continues through all paid models without restriction.'
                    : 'Sends a single request only to the selected/typed model ID above.'}
                </p>
              </div>
            )}
          </div>

          {/* Live wave attempt progress */}
          {submitting && attemptList.length > 0 && (
            <div className="rounded-xl border border-[var(--cn-border)] bg-[var(--cn-surface-soft)] p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-medium text-[var(--cn-ink-2)]">
                <span>
                  {waveInfo
                    ? `Wave ${waveInfo.wave} of ${waveInfo.totalWaves} · ${attemptList.length}/${waveInfo.totalModels} tried`
                    : 'Model attempts'}
                </span>
                <span className="font-mono tabular-nums text-[var(--cn-accent)]">
                  {activeProvider.id === 'openrouter' && raceMode !== 'single'
                    ? `Racing ${concurrency} in parallel`
                    : 'Requesting…'}
                </span>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {attemptList.map((item) => (
                  <div
                    key={item.model}
                    className="flex items-center justify-between gap-2 text-[11px] font-mono"
                  >
                    <span className="truncate text-[var(--cn-ink)]">{item.model}</span>
                    <span
                      className={`whitespace-nowrap shrink-0 flex items-center gap-1 ${
                        item.status === 'succeeded'
                          ? 'text-[var(--cn-accent)] font-semibold'
                          : item.status === 'running'
                          ? 'text-[var(--cn-accent-2)]'
                          : item.status === 'failed'
                          ? 'text-[var(--cn-danger)]'
                          : 'text-[var(--cn-ink-muted)]'
                      }`}
                    >
                      {item.status === 'running' && <Loader2 className="w-3 h-3 animate-spin" />}
                      {item.status === 'succeeded' && <Check className="w-3 h-3" />}
                      {item.detail || item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Full error + stack trace + failure report */}
          {errorDetail && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[var(--cn-danger-soft)] border border-[var(--cn-danger)]/35 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-semibold text-[var(--cn-danger)] break-words">
                    {errorDetail.message}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onOpenFullLogs && (
                      <button
                        type="button"
                        onClick={onOpenFullLogs}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ScrollText className="w-3 h-3" />
                        Full log
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyError}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-[var(--cn-danger)]/40 bg-[var(--cn-surface)] text-[var(--cn-danger)] hover:bg-[var(--cn-danger-soft)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedError ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedError ? 'Copied report' : 'Copy full error'}
                    </button>
                  </div>
                </div>
                {errorDetail.stack && (
                  <pre className="p-2.5 rounded-lg bg-[#0F1117] border border-[var(--cn-border)] text-[#E2E8F0] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-48 overflow-y-auto select-all">
                    {errorDetail.stack}
                  </pre>
                )}
              </div>

              {errorDetail.report && (
                <SongSearchReportPanel
                  report={errorDetail.report}
                  onOpenFullLogs={onOpenFullLogs}
                  defaultExpanded
                />
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--cn-border-subtle)]">
            <button
              type="button"
              onClick={() => {
                if (submitting) {
                  handleCancelGeneration();
                } else {
                  onClose();
                }
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] transition-colors cursor-pointer"
            >
              {submitting ? 'Stop trying' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cn-accent)] text-white hover:bg-[var(--cn-accent-hover)] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {submitting ? 'Searching models…' : 'Replace song'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
