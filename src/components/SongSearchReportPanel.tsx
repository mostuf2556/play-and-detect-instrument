import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ScrollText,
  X,
  XCircle,
} from 'lucide-react';
import { SongGenerationReport } from '../services/aiProviders';
import {
  copyTextToClipboard,
  downloadJsonFile,
  formatDiagnosticReportMarkdown,
  formatNetworkExchangeText,
  formatNetworkRecordText,
} from '../services/diagnosticLog';

type ReportTab = 'overview' | 'network' | 'client' | 'server' | 'errors';

interface SongSearchReportPanelProps {
  report: SongGenerationReport;
  onDismiss?: () => void;
  onOpenFullLogs?: () => void;
  defaultExpanded?: boolean;
}

function formatJson(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export const SongSearchReportPanel: React.FC<SongSearchReportPanelProps> = ({
  report,
  onDismiss,
  onOpenFullLogs,
  defaultExpanded = false,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [tab, setTab] = useState<ReportTab>(report.success ? 'overview' : 'errors');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const clientLogs = report.clientLogs ?? [];
  const serverLogs = report.serverLogs ?? [];
  const networkRecords = report.networkRecords ?? [];
  const networkExchanges = report.networkExchanges ?? [];
  const failedAttempts = report.attempts.filter((a) => a.status === 'failed');

  const markCopied = (key: string) => {
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) markCopied(key);
  };

  const buildMarkdownReport = () =>
    formatDiagnosticReportMarkdown({
      title: `Song Search Report: "${report.query}" (${report.providerLabel})`,
      overrideLogs: [...clientLogs, ...serverLogs],
      overrideNetworkRecords: networkRecords,
      overrideExchanges: networkExchanges,
      extraContext: {
        id: report.id,
        runId: report.runId,
        query: report.query,
        provider: report.provider,
        winningModel: report.winningModel,
        success: report.success,
        totalDurationMs: report.totalDurationMs,
        totalCandidates: report.totalCandidates,
        succeededCount: report.succeededCount,
        failedCount: report.failedCount,
        cancelledCount: report.cancelledCount,
        summary: report.summary,
        errorMessage: report.errorMessage,
        errorStack: report.errorStack,
        attempts: report.attempts.map(({ networkExchange: _ignored, ...rest }) => rest),
      },
    });

  const handleDownloadJson = () => {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    downloadJsonFile(`corda-note-song-report-${stamp}.json`, report);
  };

  return (
    <div
      className={`rounded-xl border text-xs ${
        report.success
          ? 'bg-[var(--cn-surface-soft)] border-[var(--cn-border-strong)] text-[var(--cn-ink)]'
          : 'bg-[var(--cn-danger-soft)] border-[var(--cn-danger)]/40 text-[var(--cn-danger)]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {report.success ? (
            <CheckCircle2 className="w-4 h-4 text-[var(--cn-accent)] shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-[var(--cn-danger)] shrink-0" />
          )}
          <span className="font-semibold">
            {report.success ? 'Song search report' : 'Song search failed'}
          </span>
          <span aria-hidden="true" className="text-[var(--cn-ink-subtle)]">·</span>
          <span className="font-mono">{report.providerLabel}</span>
          {report.winningModel && (
            <>
              <span aria-hidden="true" className="text-[var(--cn-ink-subtle)]">·</span>
              <span className="font-mono text-[var(--cn-accent)] font-medium">
                {report.winningModel}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-[var(--cn-ink-subtle)]">·</span>
          <span className="font-mono tabular-nums">
            {(report.totalDurationMs / 1000).toFixed(2)}s
          </span>
          <span aria-hidden="true" className="text-[var(--cn-ink-subtle)]">·</span>
          <span className="tabular-nums">
            {report.attempts.length}/{report.totalCandidates} tried ({report.succeededCount} ok,{' '}
            {report.failedCount} failed, {report.cancelledCount} cancelled)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleCopy('md', buildMarkdownReport())}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--cn-accent)]/40 bg-[var(--cn-surface)] text-[var(--cn-accent)] font-medium hover:bg-[var(--cn-accent-soft)] cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === 'md' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copiedKey === 'md' ? 'Copied' : 'Copy full report'}
          </button>
          <button
            type="button"
            onClick={() => handleCopy('json', JSON.stringify(report, null, 2))}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === 'json' ? <Check className="w-3 h-3 text-[var(--cn-accent)]" /> : <Copy className="w-3 h-3" />}
            {copiedKey === 'json' ? 'Copied' : 'Copy JSON'}
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            aria-label="Download full report JSON"
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3 h-3" />
            Save
          </button>
          {onOpenFullLogs && (
            <button
              type="button"
              onClick={onOpenFullLogs}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ScrollText className="w-3 h-3" />
              All logs
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer whitespace-nowrap shrink-0"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3 h-3" />
                Hide
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3" />
                Inspect
              </>
            )}
          </button>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss report"
              className="p-1 rounded hover:bg-[var(--cn-surface-well)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-[var(--cn-border)] space-y-3">
          {/* Sub-navigation tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--cn-surface-muted)] rounded-lg w-fit">
            {(
              [
                ['overview', `Overview (${report.attempts.length})`],
                ['network', `Network Req/Res (${networkRecords.length || networkExchanges.length})`],
                ['client', `Client (${clientLogs.length})`],
                ['server', `Server / Upstream (${serverLogs.length})`],
                ['errors', `Errors (${failedAttempts.length + (report.errorMessage ? 1 : 0)})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === key
                    ? 'bg-[var(--cn-surface)] text-[var(--cn-ink)] shadow-sm'
                    : key === 'errors' && (failedAttempts.length > 0 || report.errorMessage)
                    ? 'text-[var(--cn-danger)]'
                    : 'text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="space-y-3">
              {report.summary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-2 px-3 rounded-lg bg-[var(--cn-surface)] border border-[var(--cn-border)]">
                  <div>
                    <div className="text-[11px] text-[var(--cn-ink-muted)]">Arrangement</div>
                    <div className="font-semibold text-[var(--cn-ink)] truncate">
                      {report.summary.title}
                    </div>
                    <div className="text-[11px] text-[var(--cn-ink-2)] truncate">
                      {report.summary.composer}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--cn-ink-muted)]">Structure</div>
                    <div className="font-mono tabular-nums text-[var(--cn-ink)]">
                      {report.summary.measures} bars · {report.summary.bpm} BPM
                    </div>
                    <div className="text-[11px] text-[var(--cn-ink-2)]">
                      {report.summary.keySignature}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--cn-ink-muted)]">Notes</div>
                    <div className="font-mono tabular-nums text-[var(--cn-ink)]">
                      {report.summary.playableNotes} playable · {report.summary.rests} rests
                    </div>
                    <div className="text-[11px] text-[var(--cn-ink-2)]">
                      {report.summary.fretsUsed}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--cn-ink-muted)]">Pitch range</div>
                    <div className="font-mono text-[var(--cn-ink)]">
                      {report.summary.lowestNote} → {report.summary.highestNote}
                    </div>
                    <div className="text-[11px] text-[var(--cn-ink-2)]">
                      {report.timestamp}
                    </div>
                  </div>
                </div>
              )}

              {report.summary && report.summary.normalizationNotes.length > 0 && (
                <div className="space-y-1 text-[11px] text-[var(--cn-ink-2)]">
                  <div className="font-semibold text-[var(--cn-ink)]">Normalization adjustments</div>
                  {report.summary.normalizationNotes.map((note, idx) => (
                    <div key={idx}>• {note}</div>
                  ))}
                </div>
              )}

              {report.attempts.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-[var(--cn-ink)]">
                    Attempt log ({report.attempts.length} models)
                  </div>
                  <div className="max-h-72 overflow-y-auto rounded-lg border border-[var(--cn-border)] bg-[var(--cn-surface)] divide-y divide-[var(--cn-border-subtle)]">
                    {report.attempts.map((a) => {
                      const errCopyText = [
                        `Model: ${a.model} (${a.provider})`,
                        `Status: ${a.status}${a.httpStatus ? ` · HTTP ${a.httpStatus}` : ''}`,
                        a.detail ? `Error: ${a.detail}` : '',
                        a.stack ? `\nStack Trace:\n${a.stack}` : '',
                        a.networkExchange ? `\n${formatNetworkExchangeText(a.networkExchange)}` : '',
                      ]
                        .filter(Boolean)
                        .join('\n');

                      return (
                        <div key={`${a.provider}-${a.model}`} className="p-2.5 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                            <span className="font-semibold text-[var(--cn-ink)] break-all">
                              {a.model}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`whitespace-nowrap ${
                                  a.status === 'succeeded'
                                    ? 'text-[var(--cn-accent)] font-semibold'
                                    : a.status === 'failed'
                                    ? 'text-[var(--cn-danger)]'
                                    : 'text-[var(--cn-ink-muted)]'
                                }`}
                              >
                                W{a.wave} · {a.status}
                                {a.httpStatus ? ` · HTTP ${a.httpStatus}` : ''}
                                {a.durationMs !== undefined ? ` · ${a.durationMs}ms` : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(`att-${a.model}`, errCopyText)}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[10px] font-sans text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer"
                              >
                                {copiedKey === `att-${a.model}` ? (
                                  <Check className="w-2.5 h-2.5 text-[var(--cn-accent)]" />
                                ) : (
                                  <Copy className="w-2.5 h-2.5" />
                                )}
                                {copiedKey === `att-${a.model}`
                                  ? 'Copied'
                                  : a.status === 'failed'
                                  ? 'Copy error'
                                  : 'Copy'}
                              </button>
                            </div>
                          </div>
                          {a.detail && (
                            <div className="text-[11px] text-[var(--cn-ink-2)] break-words">{a.detail}</div>
                          )}
                          {a.networkExchange && (
                            <details className="text-[10px]">
                              <summary className="cursor-pointer text-[var(--cn-accent)] hover:underline">
                                Full network request &amp; response (
                                {a.networkExchange.response?.bodyByteLength ?? 0} B)
                              </summary>
                              <pre className="mt-1 p-2.5 rounded bg-[#0F1117] border border-[var(--cn-border)] text-[#E2E8F0] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-60 overflow-y-auto select-all">
                                {formatNetworkExchangeText(a.networkExchange)}
                              </pre>
                            </details>
                          )}
                          {a.stack && a.status === 'failed' && (
                            <details className="text-[10px]">
                              <summary className="cursor-pointer text-[var(--cn-danger)] hover:underline">
                                Show stack trace
                              </summary>
                              <pre className="mt-1 p-2 rounded bg-[#0F1117] border border-[var(--cn-border)] text-[#E2E8F0] font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-all select-all">
                                {a.stack}
                              </pre>
                            </details>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'network' && (
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {networkRecords.length > 0 ? (
                networkRecords.map((rec) => {
                  const isReq = rec.phase === 'request';
                  const isErr = Boolean(rec.error || (rec.response && !rec.response.ok));
                  const method =
                    rec.request?.method || rec.response?.method || rec.error?.method || 'HTTP';
                  const url = rec.request?.url || rec.response?.url || rec.error?.url || '';
                  const linkedEx = networkExchanges.find((e) => e.id === rec.correlationId);

                  return (
                    <div
                      key={rec.id}
                      className={`rounded-lg border bg-[var(--cn-surface)] p-3 space-y-2 ${
                        isReq
                          ? 'border-[var(--cn-accent-2)]/40'
                          : isErr
                          ? 'border-[var(--cn-danger)]/45'
                          : 'border-[var(--cn-accent)]/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-mono text-[11px] text-[var(--cn-ink)] break-all flex flex-wrap items-center gap-1.5">
                          <span
                            className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                              isReq
                                ? 'bg-[var(--cn-accent-2-soft)] text-[var(--cn-accent-2)]'
                                : isErr
                                ? 'bg-[var(--cn-danger-soft)] text-[var(--cn-danger)]'
                                : 'bg-[var(--cn-accent-soft)] text-[var(--cn-accent)]'
                            }`}
                          >
                            {isReq ? 'REQ →' : 'RES ←'}
                          </span>
                          <span className="font-semibold text-[var(--cn-ink-2)]">{method}</span>
                          <span>{url}</span>
                          <span className="text-[10px] text-[var(--cn-ink-muted)]">pair:{rec.correlationId}</span>
                          {rec.response && (
                            <span
                              className={`font-semibold ${
                                rec.response.ok ? 'text-[var(--cn-accent)]' : 'text-[var(--cn-danger)]'
                              }`}
                            >
                              HTTP {rec.response.status} · {rec.durationMs}ms
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopy(`rec-${rec.id}`, formatNetworkRecordText(rec))}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer"
                          >
                            {copiedKey === `rec-${rec.id}` ? (
                              <Check className="w-2.5 h-2.5 text-[var(--cn-accent)]" />
                            ) : (
                              <Copy className="w-2.5 h-2.5" />
                            )}
                            {copiedKey === `rec-${rec.id}`
                              ? 'Copied'
                              : isReq
                              ? 'Copy req'
                              : 'Copy res'}
                          </button>
                          {linkedEx && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(`pair-${rec.id}`, formatNetworkExchangeText(linkedEx))
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer"
                            >
                              {copiedKey === `pair-${rec.id}` ? (
                                <Check className="w-2.5 h-2.5 text-[var(--cn-accent)]" />
                              ) : (
                                <Copy className="w-2.5 h-2.5" />
                              )}
                              {copiedKey === `pair-${rec.id}` ? 'Copied' : 'Copy pair'}
                            </button>
                          )}
                        </div>
                      </div>
                      <pre className="p-2.5 rounded bg-[#0F1117] border border-[var(--cn-border)] text-[#E2E8F0] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-60 overflow-y-auto select-all">
                        {formatNetworkRecordText(rec)}
                      </pre>
                    </div>
                  );
                })
              ) : networkExchanges.length === 0 ? (
                <div className="text-[11px] text-[var(--cn-ink-muted)]">
                  No network records recorded for this run.
                </div>
              ) : (
                networkExchanges.map((ex) => (
                  <div
                    key={ex.id}
                    className={`rounded-lg border bg-[var(--cn-surface)] p-3 space-y-2 ${
                      ex.error || (ex.response && !ex.response.ok)
                        ? 'border-[var(--cn-danger)]/45'
                        : 'border-[var(--cn-border)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-mono text-[11px] text-[var(--cn-ink)] break-all">
                        <span className="font-semibold text-[var(--cn-accent-2)] mr-1">{ex.request.method}</span>
                        {ex.request.url}
                        {ex.response && (
                          <span
                            className={`ml-2 font-semibold ${
                              ex.response.ok ? 'text-[var(--cn-accent)]' : 'text-[var(--cn-danger)]'
                            }`}
                          >
                            HTTP {ex.response.status} · {ex.durationMs}ms
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(`net-${ex.id}`, formatNetworkExchangeText(ex))}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded border border-[var(--cn-border-strong)] bg-[var(--cn-surface)] text-[var(--cn-ink-2)] hover:bg-[var(--cn-surface-well)] cursor-pointer shrink-0"
                      >
                        {copiedKey === `net-${ex.id}` ? (
                          <Check className="w-2.5 h-2.5 text-[var(--cn-accent)]" />
                        ) : (
                          <Copy className="w-2.5 h-2.5" />
                        )}
                        {copiedKey === `net-${ex.id}` ? 'Copied' : 'Copy pair'}
                      </button>
                    </div>
                    <pre className="p-2.5 rounded bg-[#0F1117] border border-[var(--cn-border)] text-[#E2E8F0] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-60 overflow-y-auto select-all">
                      {formatNetworkExchangeText(ex)}
                    </pre>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'client' && (
            <div className="space-y-1.5 max-h-72 overflow-y-auto">
              {clientLogs.length === 0 ? (
                <div className="text-[11px] text-[var(--cn-ink-muted)]">No client log entries for this run.</div>
              ) : (
                clientLogs.map((l) => (
                  <div
                    key={l.id}
                    className={`rounded-lg border bg-[var(--cn-surface)] p-2.5 space-y-1 ${
                      l.level === 'error' ? 'border-[var(--cn-danger)]/45' : 'border-[var(--cn-border)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--cn-ink-muted)]">
                      <span>
                        [{l.level.toUpperCase()}] {l.category} · {l.timestamp}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            l.id,
                            `${l.timestamp} [${l.level}] ${l.category}: ${l.message}${
                              l.details !== undefined ? `\n${formatJson(l.details)}` : ''
                            }${l.stack ? `\n${l.stack}` : ''}`
                          )
                        }
                        className="inline-flex items-center gap-1 text-[var(--cn-ink-2)] hover:text-[var(--cn-ink)] cursor-pointer"
                      >
                        <Copy className="w-2.5 h-2.5" />
                        {copiedKey === l.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="text-[11px] text-[var(--cn-ink)] break-words">{l.message}</div>
                    {l.details !== undefined && (
                      <pre className="p-2 rounded bg-[var(--cn-canvas)] border border-[var(--cn-border)] font-mono text-[10px] text-[var(--cn-ink-2)] overflow-x-auto whitespace-pre-wrap break-all">
                        {formatJson(l.details)}
                      </pre>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'server' && (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              <div className="text-[11px] text-[var(--cn-ink-2)] bg-[var(--cn-surface)] border border-[var(--cn-border)] rounded-lg px-3 py-2">
                Corda Note runs in <span className="font-semibold text-[var(--cn-ink)]">client-only mode</span> (no backend app server). Entries below reflect upstream AI provider server responses, request IDs, and HTTP headers.
              </div>
              {serverLogs.length === 0 ? (
                <div className="text-[11px] text-[var(--cn-ink-muted)]">No server/upstream log entries for this run.</div>
              ) : (
                serverLogs.map((l) => (
                  <div
                    key={l.id}
                    className={`rounded-lg border bg-[var(--cn-surface)] p-2.5 space-y-1 ${
                      l.level === 'error' ? 'border-[var(--cn-danger)]/45' : 'border-[var(--cn-border)]'
                    }`}
                  >
                    <div className="font-mono text-[10px] text-[var(--cn-ink-muted)]">
                      [{l.level.toUpperCase()}] {l.category} · {l.timestamp}
                    </div>
                    <div className="text-[11px] text-[var(--cn-ink)] break-words">{l.message}</div>
                    {l.details !== undefined && (
                      <pre className="p-2 rounded bg-[var(--cn-canvas)] border border-[var(--cn-border)] font-mono text-[10px] text-[var(--cn-ink-2)] overflow-x-auto whitespace-pre-wrap break-all">
                        {formatJson(l.details)}
                      </pre>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'errors' && (
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {(report.errorMessage || report.errorStack) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-[var(--cn-danger)]">Full error &amp; stack trace</div>
                    <button
                      type="button"
                      onClick={() => handleCopy('top-err', buildMarkdownReport())}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--cn-danger)]/40 bg-[var(--cn-surface)] text-[10px] text-[var(--cn-danger)] hover:bg-[var(--cn-danger-soft)] cursor-pointer"
                    >
                      {copiedKey === 'top-err' ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                      {copiedKey === 'top-err' ? 'Copied' : 'Copy full error report'}
                    </button>
                  </div>
                  <pre className="p-3 rounded-lg bg-[#0F1117] border border-[var(--cn-border)] text-[#E2E8F0] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all select-all max-h-56 overflow-y-auto">
                    {report.errorMessage && `${report.errorMessage}\n\n`}
                    {report.errorStack || '(No stack trace available)'}
                  </pre>
                </div>
              )}

              {failedAttempts.length === 0 && !report.errorMessage ? (
                <div className="text-[11px] text-[var(--cn-accent)]">No errors recorded in this search run.</div>
              ) : (
                failedAttempts.map((a) => {
                  const fullAttemptErr = [
                    `Model: ${a.model} (${a.provider})`,
                    `HTTP Status: ${a.httpStatus ?? 'none'}`,
                    `Error: ${a.detail ?? 'Unknown error'}`,
                    a.stack ? `\nStack Trace:\n${a.stack}` : '',
                    a.networkExchange ? `\n${formatNetworkExchangeText(a.networkExchange)}` : '',
                  ]
                    .filter(Boolean)
                    .join('\n');

                  return (
                    <div
                      key={`err-${a.provider}-${a.model}`}
                      className="rounded-lg border border-[var(--cn-danger)]/40 bg-[var(--cn-surface)] p-2.5 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[var(--cn-danger)] break-all">
                          {a.model} {a.httpStatus ? `(HTTP ${a.httpStatus})` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(`err-${a.model}`, fullAttemptErr)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--cn-danger)]/40 bg-[var(--cn-surface)] text-[10px] text-[var(--cn-danger)] hover:bg-[var(--cn-danger-soft)] cursor-pointer shrink-0"
                        >
                          {copiedKey === `err-${a.model}` ? (
                            <Check className="w-2.5 h-2.5" />
                          ) : (
                            <Copy className="w-2.5 h-2.5" />
                          )}
                          {copiedKey === `err-${a.model}` ? 'Copied' : 'Copy error + req/res'}
                        </button>
                      </div>
                      <div className="text-[11px] text-[var(--cn-danger)] break-words">{a.detail}</div>
                      {a.networkExchange && (
                        <details className="text-[10px]">
                          <summary className="cursor-pointer text-[var(--cn-ink)] font-medium">
                            Full request &amp; response
                          </summary>
                          <pre className="mt-1 p-2 rounded bg-[#0F1117] border border-[var(--cn-border)] text-[#E2E8F0] font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-all max-h-56 overflow-y-auto select-all">
                            {formatNetworkExchangeText(a.networkExchange)}
                          </pre>
                        </details>
                      )}
                      {a.stack && (
                        <details className="text-[10px]">
                          <summary className="cursor-pointer text-[var(--cn-danger)]">
                            Stack trace
                          </summary>
                          <pre className="mt-1 p-2 rounded bg-[#0F1117] border border-[var(--cn-border)] text-[#E2E8F0] font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-all select-all">
                            {a.stack}
                          </pre>
                        </details>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
