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
          ? 'bg-[#FBFAF7] border-[#D6D3CD] text-[#1C1917]'
          : 'bg-[#FEF2F2] border-[#FECACA] text-[#7F1D1D]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {report.success ? (
            <CheckCircle2 className="w-4 h-4 text-[#0F6B4E] shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />
          )}
          <span className="font-semibold">
            {report.success ? 'Song search report' : 'Song search failed'}
          </span>
          <span aria-hidden="true" className="text-[#A8A29E]">·</span>
          <span className="font-mono">{report.providerLabel}</span>
          {report.winningModel && (
            <>
              <span aria-hidden="true" className="text-[#A8A29E]">·</span>
              <span className="font-mono text-[#0F6B4E] font-medium">
                {report.winningModel}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-[#A8A29E]">·</span>
          <span className="font-mono tabular-nums">
            {(report.totalDurationMs / 1000).toFixed(2)}s
          </span>
          <span aria-hidden="true" className="text-[#A8A29E]">·</span>
          <span className="tabular-nums">
            {report.attempts.length}/{report.totalCandidates} tried ({report.succeededCount} ok,{' '}
            {report.failedCount} failed, {report.cancelledCount} cancelled)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleCopy('md', buildMarkdownReport())}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#0F6B4E]/40 bg-white text-[#0F6B4E] font-medium hover:bg-[#0F6B4E]/5 cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === 'md' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copiedKey === 'md' ? 'Copied' : 'Copy full report'}
          </button>
          <button
            type="button"
            onClick={() => handleCopy('json', JSON.stringify(report, null, 2))}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === 'json' ? <Check className="w-3 h-3 text-[#0F6B4E]" /> : <Copy className="w-3 h-3" />}
            {copiedKey === 'json' ? 'Copied' : 'Copy JSON'}
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            aria-label="Download full report JSON"
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3 h-3" />
            Save
          </button>
          {onOpenFullLogs && (
            <button
              type="button"
              onClick={onOpenFullLogs}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ScrollText className="w-3 h-3" />
              All logs
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer whitespace-nowrap shrink-0"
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
              className="p-1 rounded hover:bg-black/5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-[#E5E2DC] space-y-3">
          {/* Sub-navigation tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECEAE4] rounded-lg w-fit">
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
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : key === 'errors' && (failedAttempts.length > 0 || report.errorMessage)
                    ? 'text-[#B91C1C]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="space-y-3">
              {report.summary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-2 px-3 rounded-lg bg-white border border-[#E5E2DC]">
                  <div>
                    <div className="text-[11px] text-[#78716C]">Arrangement</div>
                    <div className="font-semibold text-[#1C1917] truncate">
                      {report.summary.title}
                    </div>
                    <div className="text-[11px] text-[#57534E] truncate">
                      {report.summary.composer}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#78716C]">Structure</div>
                    <div className="font-mono tabular-nums text-[#1C1917]">
                      {report.summary.measures} bars · {report.summary.bpm} BPM
                    </div>
                    <div className="text-[11px] text-[#57534E]">
                      {report.summary.keySignature}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#78716C]">Notes</div>
                    <div className="font-mono tabular-nums text-[#1C1917]">
                      {report.summary.playableNotes} playable · {report.summary.rests} rests
                    </div>
                    <div className="text-[11px] text-[#57534E]">
                      {report.summary.fretsUsed}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#78716C]">Pitch range</div>
                    <div className="font-mono text-[#1C1917]">
                      {report.summary.lowestNote} → {report.summary.highestNote}
                    </div>
                    <div className="text-[11px] text-[#57534E]">
                      {report.timestamp}
                    </div>
                  </div>
                </div>
              )}

              {report.summary && report.summary.normalizationNotes.length > 0 && (
                <div className="space-y-1 text-[11px] text-[#57534E]">
                  <div className="font-semibold text-[#1C1917]">Normalization adjustments</div>
                  {report.summary.normalizationNotes.map((note, idx) => (
                    <div key={idx}>• {note}</div>
                  ))}
                </div>
              )}

              {report.attempts.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-[#1C1917]">
                    Attempt log ({report.attempts.length} models)
                  </div>
                  <div className="max-h-72 overflow-y-auto rounded-lg border border-[#E5E2DC] bg-white divide-y divide-[#EFECE6]">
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
                            <span className="font-semibold text-[#1C1917] break-all">
                              {a.model}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`whitespace-nowrap ${
                                  a.status === 'succeeded'
                                    ? 'text-[#0F6B4E] font-semibold'
                                    : a.status === 'failed'
                                    ? 'text-[#B91C1C]'
                                    : 'text-[#78716C]'
                                }`}
                              >
                                W{a.wave} · {a.status}
                                {a.httpStatus ? ` · HTTP ${a.httpStatus}` : ''}
                                {a.durationMs !== undefined ? ` · ${a.durationMs}ms` : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(`att-${a.model}`, errCopyText)}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#D6D3CD] bg-white text-[10px] font-sans text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer"
                              >
                                {copiedKey === `att-${a.model}` ? (
                                  <Check className="w-2.5 h-2.5 text-[#0F6B4E]" />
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
                            <div className="text-[11px] text-[#57534E] break-words">{a.detail}</div>
                          )}
                          {a.networkExchange && (
                            <details className="text-[10px]">
                              <summary className="cursor-pointer text-[#0F6B4E] hover:underline">
                                Full network request &amp; response (
                                {a.networkExchange.response?.bodyByteLength ?? 0} B)
                              </summary>
                              <pre className="mt-1 p-2.5 rounded bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-60 overflow-y-auto select-all">
                                {formatNetworkExchangeText(a.networkExchange)}
                              </pre>
                            </details>
                          )}
                          {a.stack && a.status === 'failed' && (
                            <details className="text-[10px]">
                              <summary className="cursor-pointer text-[#B91C1C] hover:underline">
                                Show stack trace
                              </summary>
                              <pre className="mt-1 p-2 rounded bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-all select-all">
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
                      className={`rounded-lg border bg-white p-3 space-y-2 ${
                        isReq
                          ? 'border-[#BFDBFE]'
                          : isErr
                          ? 'border-[#FECACA]'
                          : 'border-[#BBF7D0]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-mono text-[11px] text-[#1C1917] break-all flex flex-wrap items-center gap-1.5">
                          <span
                            className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                              isReq
                                ? 'bg-[#DBEAFE] text-[#1E40AF]'
                                : isErr
                                ? 'bg-[#FEE2E2] text-[#991B1B]'
                                : 'bg-[#D1FAE5] text-[#065F46]'
                            }`}
                          >
                            {isReq ? 'REQ →' : 'RES ←'}
                          </span>
                          <span className="font-semibold text-[#57534E]">{method}</span>
                          <span>{url}</span>
                          <span className="text-[10px] text-[#78716C]">pair:{rec.correlationId}</span>
                          {rec.response && (
                            <span
                              className={`font-semibold ${
                                rec.response.ok ? 'text-[#0F6B4E]' : 'text-[#B91C1C]'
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
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer"
                          >
                            {copiedKey === `rec-${rec.id}` ? (
                              <Check className="w-2.5 h-2.5 text-[#0F6B4E]" />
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
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer"
                            >
                              {copiedKey === `pair-${rec.id}` ? (
                                <Check className="w-2.5 h-2.5 text-[#0F6B4E]" />
                              ) : (
                                <Copy className="w-2.5 h-2.5" />
                              )}
                              {copiedKey === `pair-${rec.id}` ? 'Copied' : 'Copy pair'}
                            </button>
                          )}
                        </div>
                      </div>
                      <pre className="p-2.5 rounded bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-60 overflow-y-auto select-all">
                        {formatNetworkRecordText(rec)}
                      </pre>
                    </div>
                  );
                })
              ) : networkExchanges.length === 0 ? (
                <div className="text-[11px] text-[#78716C]">
                  No network records recorded for this run.
                </div>
              ) : (
                networkExchanges.map((ex) => (
                  <div
                    key={ex.id}
                    className={`rounded-lg border bg-white p-3 space-y-2 ${
                      ex.error || (ex.response && !ex.response.ok)
                        ? 'border-[#FECACA]'
                        : 'border-[#E5E2DC]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-mono text-[11px] text-[#1C1917] break-all">
                        <span className="font-semibold text-[#1D4ED8] mr-1">{ex.request.method}</span>
                        {ex.request.url}
                        {ex.response && (
                          <span
                            className={`ml-2 font-semibold ${
                              ex.response.ok ? 'text-[#0F6B4E]' : 'text-[#B91C1C]'
                            }`}
                          >
                            HTTP {ex.response.status} · {ex.durationMs}ms
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(`net-${ex.id}`, formatNetworkExchangeText(ex))}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer shrink-0"
                      >
                        {copiedKey === `net-${ex.id}` ? (
                          <Check className="w-2.5 h-2.5 text-[#0F6B4E]" />
                        ) : (
                          <Copy className="w-2.5 h-2.5" />
                        )}
                        {copiedKey === `net-${ex.id}` ? 'Copied' : 'Copy pair'}
                      </button>
                    </div>
                    <pre className="p-2.5 rounded bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-60 overflow-y-auto select-all">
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
                <div className="text-[11px] text-[#78716C]">No client log entries for this run.</div>
              ) : (
                clientLogs.map((l) => (
                  <div
                    key={l.id}
                    className={`rounded-lg border bg-white p-2.5 space-y-1 ${
                      l.level === 'error' ? 'border-[#FECACA]' : 'border-[#E5E2DC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#78716C]">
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
                        className="inline-flex items-center gap-1 text-[#44403C] hover:text-[#1C1917] cursor-pointer"
                      >
                        <Copy className="w-2.5 h-2.5" />
                        {copiedKey === l.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="text-[11px] text-[#1C1917] break-words">{l.message}</div>
                    {l.details !== undefined && (
                      <pre className="p-2 rounded bg-[#F8F7F4] font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-all">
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
              <div className="text-[11px] text-[#57534E] bg-white border border-[#E5E2DC] rounded-lg px-3 py-2">
                Corda Note runs in <span className="font-semibold text-[#1C1917]">client-only mode</span> (no backend app server). Entries below reflect upstream AI provider server responses, request IDs, and HTTP headers.
              </div>
              {serverLogs.length === 0 ? (
                <div className="text-[11px] text-[#78716C]">No server/upstream log entries for this run.</div>
              ) : (
                serverLogs.map((l) => (
                  <div
                    key={l.id}
                    className={`rounded-lg border bg-white p-2.5 space-y-1 ${
                      l.level === 'error' ? 'border-[#FECACA]' : 'border-[#E5E2DC]'
                    }`}
                  >
                    <div className="font-mono text-[10px] text-[#78716C]">
                      [{l.level.toUpperCase()}] {l.category} · {l.timestamp}
                    </div>
                    <div className="text-[11px] text-[#1C1917] break-words">{l.message}</div>
                    {l.details !== undefined && (
                      <pre className="p-2 rounded bg-[#F8F7F4] font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-all">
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
                    <div className="font-semibold text-[#991B1B]">Full error &amp; stack trace</div>
                    <button
                      type="button"
                      onClick={() => handleCopy('top-err', buildMarkdownReport())}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#FCA5A5] bg-white text-[10px] text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      {copiedKey === 'top-err' ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                      {copiedKey === 'top-err' ? 'Copied' : 'Copy full error report'}
                    </button>
                  </div>
                  <pre className="p-3 rounded-lg bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all select-all max-h-56 overflow-y-auto">
                    {report.errorMessage && `${report.errorMessage}\n\n`}
                    {report.errorStack || '(No stack trace available)'}
                  </pre>
                </div>
              )}

              {failedAttempts.length === 0 && !report.errorMessage ? (
                <div className="text-[11px] text-[#0F6B4E]">No errors recorded in this search run.</div>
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
                      className="rounded-lg border border-[#FECACA] bg-white p-2.5 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#991B1B] break-all">
                          {a.model} {a.httpStatus ? `(HTTP ${a.httpStatus})` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(`err-${a.model}`, fullAttemptErr)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#FCA5A5] bg-white text-[10px] text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer shrink-0"
                        >
                          {copiedKey === `err-${a.model}` ? (
                            <Check className="w-2.5 h-2.5" />
                          ) : (
                            <Copy className="w-2.5 h-2.5" />
                          )}
                          {copiedKey === `err-${a.model}` ? 'Copied' : 'Copy error + req/res'}
                        </button>
                      </div>
                      <div className="text-[11px] text-[#7F1D1D] break-words">{a.detail}</div>
                      {a.networkExchange && (
                        <details className="text-[10px]">
                          <summary className="cursor-pointer text-[#1C1917] font-medium">
                            Full request &amp; response
                          </summary>
                          <pre className="mt-1 p-2 rounded bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-all max-h-56 overflow-y-auto select-all">
                            {formatNetworkExchangeText(a.networkExchange)}
                          </pre>
                        </details>
                      )}
                      {a.stack && (
                        <details className="text-[10px]">
                          <summary className="cursor-pointer text-[#B91C1C]">
                            Stack trace
                          </summary>
                          <pre className="mt-1 p-2 rounded bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-all select-all">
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
