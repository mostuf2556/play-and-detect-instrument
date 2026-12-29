import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  DiagnosticLogEntry,
  NetworkExchange,
  NetworkRecord,
  buildDiagnosticBundle,
  clearDiagnosticLogs,
  copyTextToClipboard,
  downloadJsonFile,
  formatDiagnosticReportMarkdown,
  formatNetworkExchangeText,
  formatNetworkRecordText,
  getDiagnosticLogs,
  getNetworkExchanges,
  getNetworkRecords,
  subscribeDiagnosticLogs,
} from '../services/diagnosticLog';

type LogTab = 'all' | 'client' | 'server' | 'network' | 'errors';

interface DiagnosticLogPanelProps {
  initialTab?: LogTab;
  onClose?: () => void;
  onPopOut?: () => void;
  compact?: boolean;
}

interface DiagnosticLogModalProps {
  isOpen: boolean;
  initialTab?: LogTab;
  onClose: () => void;
}

function formatJsonPretty(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export const DiagnosticLogPanel: React.FC<DiagnosticLogPanelProps> = ({
  initialTab = 'all',
  onClose,
  onPopOut,
  compact = false,
}) => {
  const [tab, setTab] = useState<LogTab>(initialTab);
  const [netFilter, setNetFilter] = useState<'all' | 'request' | 'response'>('all');
  const [search, setSearch] = useState('');
  const [logs, setLogs] = useState<DiagnosticLogEntry[]>(() => getDiagnosticLogs());
  const [netRecords, setNetRecords] = useState<NetworkRecord[]>(() => getNetworkRecords());
  const [exchanges, setExchanges] = useState<NetworkExchange[]>(() => getNetworkExchanges());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const sync = () => {
      setLogs(getDiagnosticLogs());
      setNetRecords(getNetworkRecords());
      setExchanges(getNetworkExchanges());
    };
    sync();
    return subscribeDiagnosticLogs(sync);
  }, []);

  const counts = useMemo(() => {
    let client = 0;
    let server = 0;
    let errors = 0;
    for (const l of logs) {
      if (l.source === 'client') client += 1;
      else if (l.source === 'server') server += 1;
      if (l.level === 'error') errors += 1;
    }
    return {
      all: logs.length,
      client,
      server,
      network: netRecords.length,
      requests: netRecords.filter((r) => r.phase === 'request').length,
      responses: netRecords.filter((r) => r.phase === 'response').length,
      errors,
    };
  }, [logs, netRecords]);

  const query = search.trim().toLowerCase();

  const filteredLogs = useMemo(() => {
    return logs
      .filter((l) => {
        if (tab === 'client' && l.source !== 'client') return false;
        if (tab === 'server' && l.source !== 'server') return false;
        if (tab === 'errors' && l.level !== 'error') return false;
        if (!query) return true;
        return (
          l.message.toLowerCase().includes(query) ||
          l.category.toLowerCase().includes(query) ||
          (l.correlationId && l.correlationId.toLowerCase().includes(query)) ||
          (l.stack && l.stack.toLowerCase().includes(query)) ||
          (l.details !== undefined && formatJsonPretty(l.details).toLowerCase().includes(query))
        );
      })
      .slice()
      .reverse();
  }, [logs, tab, query]);

  const filteredRecords = useMemo(() => {
    return netRecords
      .filter((rec) => {
        if (netFilter !== 'all' && rec.phase !== netFilter) return false;
        if (!query) return true;
        const url = rec.request?.url || rec.response?.url || rec.error?.url || '';
        return (
          rec.id.toLowerCase().includes(query) ||
          rec.correlationId.toLowerCase().includes(query) ||
          url.toLowerCase().includes(query) ||
          (rec.provider && rec.provider.toLowerCase().includes(query)) ||
          (rec.model && rec.model.toLowerCase().includes(query)) ||
          (rec.response?.bodyRaw && rec.response.bodyRaw.toLowerCase().includes(query)) ||
          (rec.error?.message && rec.error.message.toLowerCase().includes(query))
        );
      })
      .slice()
      .reverse();
  }, [netRecords, netFilter, query]);

  const markCopied = (key: string) => {
    setCopiedId(key);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) markCopied(key);
  };

  const handleDownloadJson = () => {
    const bundle = buildDiagnosticBundle();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    downloadJsonFile(`corda-note-diagnostics-${stamp}.json`, bundle);
  };

  const exchangeMap = new Map(exchanges.map((ex) => [ex.id, ex]));

  return (
    <div
      className={`w-full flex flex-col bg-white border border-[#E5E2DC] rounded-2xl overflow-hidden ${
        compact ? 'shadow-[0_1px_2px_rgba(28,25,23,0.04)]' : 'max-w-5xl max-h-[92vh] shadow-2xl'
      }`}
    >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 border-b border-[#EFECE6] bg-[#FBFAF7]">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              Full Diagnostic Log
            </h2>
            <p className="text-xs text-[#78716C] mt-0.5">
              Client events, server/upstream metadata, full network requests &amp; responses, and stack traces. API keys are automatically redacted before logging or copying.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {onPopOut && (
              <button
                type="button"
                onClick={onPopOut}
                className="px-2.5 py-1 text-xs font-medium rounded-lg border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] cursor-pointer whitespace-nowrap shrink-0"
              >
                Open popup
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close diagnostic log"
                className="p-1.5 rounded-lg text-[#57534E] hover:bg-[#ECEAE4] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Actions Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-[#EFECE6] bg-white">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECEAE4] rounded-lg">
            {(
              [
                ['all', `All (${counts.all})`],
                ['client', `Client (${counts.client})`],
                ['server', `Server / Upstream (${counts.server})`],
                ['network', `Network (${counts.network})`],
                ['errors', `Errors (${counts.errors})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === key
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : key === 'errors' && counts.errors > 0
                    ? 'text-[#B91C1C] hover:text-[#991B1B]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy('md', formatDiagnosticReportMarkdown())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#0F6B4E] text-white hover:bg-[#0B543D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === 'md' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId === 'md' ? 'Copied report' : 'Copy full report'}
            </button>
            <button
              type="button"
              onClick={() => handleCopy('json', JSON.stringify(buildDiagnosticBundle(), null, 2))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === 'json' ? <Check className="w-3.5 h-3.5 text-[#0F6B4E]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId === 'json' ? 'Copied JSON' : 'Copy JSON'}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F3F1EC] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </button>
            <button
              type="button"
              onClick={clearDiagnosticLogs}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#E5E2DC] text-[#57534E] hover:bg-[#FEF2F2] hover:text-[#B91C1C] hover:border-[#FECACA] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        {/* Search & Server Mode Notice */}
        <div className="px-5 py-2.5 border-b border-[#EFECE6] bg-[#FBFAF7] flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter logs, URLs, model names, status codes, or response text..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#D6D3CD] bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 focus:border-[#0F6B4E]"
            />
          </div>
          {tab === 'network' && (
            <div className="flex items-center gap-1 p-0.5 bg-[#ECEAE4] rounded-md">
              {(
                [
                  ['all', `All (${counts.network})`],
                  ['request', `Requests (${counts.requests})`],
                  ['response', `Responses (${counts.responses})`],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setNetFilter(mode)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    netFilter === mode
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {tab === 'server' && (
            <span className="text-[11px] text-[#57534E]">
              Client-only app (no backend server) — showing upstream AI API server headers &amp; responses.
            </span>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F8F7F4]">
          {tab === 'network' ? (
            filteredRecords.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#78716C]">
                No network records recorded yet. Trigger a song search or model refresh to inspect separate linked request and response records.
              </div>
            ) : (
              filteredRecords.map((rec) => {
                const isReq = rec.phase === 'request';
                const linkedEx = exchangeMap.get(rec.correlationId);
                const isError = Boolean(rec.error || (rec.response && !rec.response.ok));
                const method = rec.request?.method || rec.response?.method || rec.error?.method || 'HTTP';
                const url = rec.request?.url || rec.response?.url || rec.error?.url || '';

                return (
                  <div
                    key={rec.id}
                    className={`rounded-xl border bg-white p-3.5 space-y-2.5 text-xs ${
                      isReq
                        ? 'border-[#BFDBFE]'
                        : isError
                        ? 'border-[#FECACA]'
                        : 'border-[#BBF7D0]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          <span
                            className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                              isReq
                                ? 'bg-[#DBEAFE] text-[#1E40AF]'
                                : isError
                                ? 'bg-[#FEE2E2] text-[#991B1B]'
                                : 'bg-[#D1FAE5] text-[#065F46]'
                            }`}
                          >
                            {isReq ? 'REQ →' : 'RES ←'}
                          </span>
                          <span className="font-semibold text-[#1C1917] break-all">
                            <span className="text-[#57534E] mr-1">{method}</span>
                            {url}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#78716C] font-mono flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>id: {rec.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>pair: {rec.correlationId}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rec.timestamp}</span>
                          {rec.durationMs !== undefined && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{rec.durationMs}ms</span>
                            </>
                          )}
                          {rec.provider && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{rec.provider}</span>
                            </>
                          )}
                          {rec.model && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#1C1917]">{rec.model}</span>
                            </>
                          )}
                          {isReq && !rec.pairedRecordId && (
                            <span className="text-[#1D4ED8] font-semibold">· awaiting response…</span>
                          )}
                          {rec.response && (
                            <span
                              className={`font-semibold ${
                                rec.response.ok ? 'text-[#0F6B4E]' : 'text-[#B91C1C]'
                              }`}
                            >
                              · HTTP {rec.response.status} {rec.response.statusText} ({rec.response.bodyByteLength} B)
                            </span>
                          )}
                          {rec.error && (
                            <span className="font-semibold text-[#B91C1C]">
                              · {rec.error.name}: {rec.error.message}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(rec.id, formatNetworkRecordText(rec))}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] whitespace-nowrap cursor-pointer"
                        >
                          {copiedId === rec.id ? (
                            <Check className="w-3 h-3 text-[#0F6B4E]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          {copiedId === rec.id
                            ? 'Copied'
                            : isReq
                            ? 'Copy req'
                            : isError
                            ? 'Copy error'
                            : 'Copy res'}
                        </button>
                        {linkedEx && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(`pair-${rec.id}`, formatNetworkExchangeText(linkedEx))
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] whitespace-nowrap cursor-pointer"
                          >
                            {copiedId === `pair-${rec.id}` ? (
                              <Check className="w-3 h-3 text-[#0F6B4E]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            {copiedId === `pair-${rec.id}` ? 'Copied' : 'Copy pair'}
                          </button>
                        )}
                      </div>
                    </div>

                    {isReq && rec.request && (
                      <details className="text-[11px]">
                        <summary className="cursor-pointer font-medium text-[#1E40AF] hover:underline">
                          Request headers &amp; body
                        </summary>
                        <div className="mt-2 space-y-2">
                          <pre className="p-2.5 rounded-lg bg-[#F8F7F4] border border-[#E5E2DC] font-mono text-[10px] text-[#1C1917] overflow-x-auto whitespace-pre-wrap break-all max-h-40 overflow-y-auto">
                            {formatJsonPretty(rec.request.headers)}
                          </pre>
                          {rec.request.body !== null && rec.request.body !== undefined && (
                            <pre className="p-2.5 rounded-lg bg-[#F8F7F4] border border-[#E5E2DC] font-mono text-[10px] text-[#1C1917] overflow-x-auto whitespace-pre-wrap break-all max-h-60 overflow-y-auto">
                              {formatJsonPretty(rec.request.body)}
                            </pre>
                          )}
                        </div>
                      </details>
                    )}

                    {rec.response && (
                      <details open={!rec.response.ok} className="text-[11px]">
                        <summary className="cursor-pointer font-medium text-[#44403C] hover:text-[#1C1917]">
                          Response headers &amp; full body ({rec.response.bodyByteLength} bytes
                          {rec.response.truncated ? ', truncated' : ''})
                        </summary>
                        <div className="mt-2 space-y-2">
                          <pre className="p-2.5 rounded-lg bg-[#F8F7F4] border border-[#E5E2DC] font-mono text-[10px] text-[#44403C] overflow-x-auto whitespace-pre-wrap break-all max-h-36 overflow-y-auto">
                            {formatJsonPretty(rec.response.headers)}
                          </pre>
                          <pre className="p-2.5 rounded-lg bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-72 overflow-y-auto select-all">
                            {rec.response.bodyRaw || '(empty body)'}
                          </pre>
                        </div>
                      </details>
                    )}

                    {rec.error && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-[#991B1B]">
                          {rec.error.name}: {rec.error.message}
                          {rec.error.isCorsOrNetwork
                            ? ' (possible CORS / offline / DNS failure)'
                            : rec.error.isAbort
                            ? ' (aborted / timed out)'
                            : ''}
                        </div>
                        {rec.error.stack && (
                          <pre className="p-2.5 rounded-lg bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-48 overflow-y-auto select-all">
                            {rec.error.stack}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )
          ) : filteredLogs.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#78716C]">
              No matching log entries.
            </div>
          ) : (
            filteredLogs.map((entry) => {
              const linkedEx = entry.networkId ? exchangeMap.get(entry.networkId) : undefined;
              const copyPayload = [
                `[${entry.timestamp}] [${entry.source.toUpperCase()}] [${entry.level.toUpperCase()}] [${entry.category}]`,
                entry.message,
                entry.details !== undefined
                  ? `\nDetails:\n${formatJsonPretty(entry.details)}`
                  : '',
                entry.stack ? `\nStack trace:\n${entry.stack}` : '',
                linkedEx ? `\n${formatNetworkExchangeText(linkedEx)}` : '',
              ]
                .filter(Boolean)
                .join('\n');

              return (
                <div
                  key={entry.id}
                  className={`rounded-xl border bg-white p-3 space-y-2 text-xs ${
                    entry.level === 'error'
                      ? 'border-[#FECACA]'
                      : entry.level === 'warn'
                      ? 'border-[#FDE68A]'
                      : 'border-[#E5E2DC]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] uppercase tracking-wide">
                        <span
                          className={`font-semibold ${
                            entry.source === 'server'
                              ? 'text-[#1D4ED8]'
                              : entry.source === 'network'
                              ? 'text-[#0F6B4E]'
                              : 'text-[#57534E]'
                          }`}
                        >
                          {entry.source}
                        </span>
                        <span aria-hidden="true" className="text-[#D6D3CD]">·</span>
                        <span
                          className={`font-semibold ${
                            entry.level === 'error'
                              ? 'text-[#B91C1C]'
                              : entry.level === 'warn'
                              ? 'text-[#B45309]'
                              : 'text-[#78716C]'
                          }`}
                        >
                          {entry.level}
                        </span>
                        <span aria-hidden="true" className="text-[#D6D3CD]">·</span>
                        <span className="text-[#78716C] normal-case">{entry.category}</span>
                        <span aria-hidden="true" className="text-[#D6D3CD]">·</span>
                        <span className="text-[#78716C] normal-case">{entry.timestamp}</span>
                      </div>
                      <div className="text-xs text-[#1C1917] break-words font-medium">
                        {entry.message}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopy(entry.id, copyPayload)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-[#D6D3CD] bg-white text-[#44403C] hover:bg-[#F3F1EC] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedId === entry.id ? (
                        <Check className="w-3 h-3 text-[#0F6B4E]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {copiedId === entry.id
                        ? 'Copied'
                        : entry.level === 'error'
                        ? 'Copy error'
                        : 'Copy'}
                    </button>
                  </div>

                  {entry.details !== undefined && (
                    <pre className="p-2 rounded-lg bg-[#F8F7F4] border border-[#E5E2DC] font-mono text-[10px] text-[#44403C] overflow-x-auto whitespace-pre-wrap break-all max-h-36 overflow-y-auto">
                      {formatJsonPretty(entry.details)}
                    </pre>
                  )}

                  {entry.stack && (
                    <details open={entry.level === 'error'} className="text-[10px]">
                      <summary className="cursor-pointer font-medium text-[#B91C1C]">
                        Stack trace
                      </summary>
                      <pre className="mt-1 p-2.5 rounded-lg bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-48 overflow-y-auto select-all">
                        {entry.stack}
                      </pre>
                    </details>
                  )}

                  {linkedEx && (
                    <details className="text-[10px]">
                      <summary className="cursor-pointer font-medium text-[#0F6B4E]">
                        Linked network request &amp; full response ({linkedEx.durationMs}ms)
                      </summary>
                      <pre className="mt-1 p-2.5 rounded-lg bg-[#1C1917] text-[#F8FAFC] font-mono text-[10px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all max-h-72 overflow-y-auto select-all">
                        {formatNetworkExchangeText(linkedEx)}
                      </pre>
                    </details>
                  )}
                </div>
              );
            })
          )}
        </div>
    </div>
  );
};

export const DiagnosticLogModal: React.FC<DiagnosticLogModalProps> = ({
  isOpen,
  initialTab = 'all',
  onClose,
}) => {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-[#1C1917]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Full diagnostic log viewer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <DiagnosticLogPanel initialTab={initialTab} onClose={onClose} />
    </div>
  );
};
