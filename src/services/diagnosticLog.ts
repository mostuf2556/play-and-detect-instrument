/**
 * Client-side diagnostic logger capturing client events, server/upstream metadata,
 * separate linked network request/response record couples, and error stack traces.
 *
 * All API keys, authorization tokens, and ?key= query parameters are redacted
 * automatically so reports are safe to copy and share for bug reproduction.
 */

export type LogSource = 'client' | 'server' | 'network';
export type LogLevel = 'info' | 'warn' | 'error';
export type NetworkRecordPhase = 'request' | 'response';

export interface NetworkRecord {
  id: string;
  correlationId: string;
  pairedRecordId?: string;
  phase: NetworkRecordPhase;
  runId?: string;
  timestamp: string;
  durationMs?: number;
  provider?: string;
  model?: string;
  label?: string;
  request?: {
    method: string;
    url: string;
    headers: Record<string, string>;
    body: unknown;
  };
  response?: {
    method: string;
    url: string;
    status: number;
    statusText: string;
    ok: boolean;
    headers: Record<string, string>;
    bodyRaw: string;
    bodyByteLength: number;
    truncated: boolean;
  };
  error?: {
    method: string;
    url: string;
    name: string;
    message: string;
    stack?: string;
    isCorsOrNetwork?: boolean;
    isAbort?: boolean;
  };
}

export interface NetworkExchange {
  id: string;
  runId?: string;
  startedAt: string;
  durationMs: number;
  provider?: string;
  model?: string;
  label?: string;
  requestRecordId?: string;
  responseRecordId?: string;
  request: {
    method: string;
    url: string;
    headers: Record<string, string>;
    body: unknown;
  };
  response?: {
    status: number;
    statusText: string;
    ok: boolean;
    headers: Record<string, string>;
    bodyRaw: string;
    bodyByteLength: number;
    truncated: boolean;
  };
  error?: {
    name: string;
    message: string;
    stack?: string;
    isCorsOrNetwork?: boolean;
    isAbort?: boolean;
  };
}

export interface DiagnosticLogEntry {
  id: string;
  runId?: string;
  timestamp: string;
  source: LogSource;
  level: LogLevel;
  category: string;
  message: string;
  details?: unknown;
  errorName?: string;
  stack?: string;
  networkId?: string;
  networkRecordId?: string;
  networkPhase?: NetworkRecordPhase;
  correlationId?: string;
}

export interface DiagnosticEnvironment {
  appName: string;
  architecture: string;
  timestamp: string;
  origin: string;
  url: string;
  userAgent: string;
  language: string;
  online: boolean;
  viewport: string;
  timezone: string;
  redactionNotice: string;
}

export interface DiagnosticBundle {
  schemaVersion: '2.0';
  environment: DiagnosticEnvironment;
  counts: {
    totalLogs: number;
    clientLogs: number;
    serverLogs: number;
    networkRecords: number;
    networkRequests: number;
    networkResponses: number;
    networkPairs: number;
    errors: number;
    warnings: number;
  };
  errors: Array<{
    timestamp: string;
    source: LogSource;
    category: string;
    message: string;
    errorName?: string;
    stack?: string;
    networkId?: string;
    correlationId?: string;
  }>;
  clientLogs: DiagnosticLogEntry[];
  serverLogs: DiagnosticLogEntry[];
  networkRecords: NetworkRecord[];
  networkExchanges: NetworkExchange[];
  timeline: DiagnosticLogEntry[];
  extraContext?: Record<string, unknown>;
}

const MAX_LOG_ENTRIES = 800;
const MAX_NETWORK_RECORDS = 300;
const MAX_NETWORK_EXCHANGES = 150;
const MAX_BODY_CHARS = 120_000;

const SENSITIVE_HEADER_KEYS = new Set([
  'authorization',
  'x-api-key',
  'api-key',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-goog-api-key',
]);

let seqCounter = 0;
let listenersInstalled = false;
let entries: DiagnosticLogEntry[] = [];
let networkRecords: NetworkRecord[] = [];
let exchanges: NetworkExchange[] = [];
const subscribers = new Set<() => void>();

function nextId(prefix: string): string {
  seqCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${seqCounter}`;
}

function notifySubscribers(): void {
  subscribers.forEach((cb) => {
    try {
      cb();
    } catch {
      // avoid listener loops
    }
  });
}

export function subscribeDiagnosticLogs(callback: () => void): () => void {
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}

function maskSecretValue(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase().startsWith('bearer ')) {
    const token = trimmed.slice(7).trim();
    if (!token) return 'Bearer [REDACTED]';
    const prefix = token.length > 10 ? token.slice(0, 6) : '';
    return prefix
      ? `Bearer ${prefix}…[REDACTED len=${token.length}]`
      : `Bearer [REDACTED len=${token.length}]`;
  }
  const prefix = trimmed.length > 10 ? trimmed.slice(0, 4) : '';
  return prefix ? `${prefix}…[REDACTED len=${trimmed.length}]` : `[REDACTED len=${trimmed.length}]`;
}

export function redactUrl(rawUrl: string): string {
  try {
    const parsed = new URL(
      rawUrl,
      typeof window !== 'undefined' ? window.location.origin : 'https://localhost'
    );
    const sensitiveParams = ['key', 'api_key', 'apikey', 'token', 'access_token', 'secret'];
    for (const p of sensitiveParams) {
      if (parsed.searchParams.has(p)) {
        parsed.searchParams.set(p, '[REDACTED]');
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl.replace(
      /([?&](?:key|api_key|apikey|token|access_token|secret)=)[^&]+/gi,
      '$1[REDACTED]'
    );
  }
}

export function redactHeaders(headers: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    if (SENSITIVE_HEADER_KEYS.has(k.toLowerCase())) {
      out[k] = maskSecretValue(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function redactKnownSecrets(text: string, secrets?: string[]): string {
  let out = text;
  if (secrets) {
    for (const raw of secrets) {
      const secret = raw?.trim();
      if (secret && secret.length >= 8 && out.includes(secret)) {
        out = out.split(secret).join('[REDACTED_API_KEY]');
      }
    }
  }
  return out;
}

export function truncateBody(raw: string): {
  bodyRaw: string;
  bodyByteLength: number;
  truncated: boolean;
} {
  const byteLength =
    typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(raw).length : raw.length;
  if (raw.length <= MAX_BODY_CHARS) {
    return { bodyRaw: raw, bodyByteLength: byteLength, truncated: false };
  }
  return {
    bodyRaw: `${raw.slice(0, MAX_BODY_CHARS)}\n\n...[truncated ${raw.length - MAX_BODY_CHARS} chars]`,
    bodyByteLength: byteLength,
    truncated: true,
  };
}

function safeSerialize(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[Max depth]';
  if (value === null || value === undefined) return value;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack,
    };
  }
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => safeSerialize(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>).slice(0, 60)) {
      if (SENSITIVE_HEADER_KEYS.has(k.toLowerCase()) && typeof v === 'string') {
        out[k] = maskSecretValue(v);
      } else {
        out[k] = safeSerialize(v, depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

export function addDiagnosticLog(params: {
  source: LogSource;
  level: LogLevel;
  category: string;
  message: string;
  runId?: string;
  details?: unknown;
  error?: unknown;
  networkId?: string;
  networkRecordId?: string;
  networkPhase?: NetworkRecordPhase;
  correlationId?: string;
}): DiagnosticLogEntry {
  const errObj = params.error instanceof Error ? params.error : undefined;
  const entry: DiagnosticLogEntry = {
    id: nextId(params.source),
    runId: params.runId,
    timestamp: new Date().toISOString(),
    source: params.source,
    level: params.level,
    category: params.category,
    message: params.message,
    details: params.details !== undefined ? safeSerialize(params.details) : undefined,
    errorName: errObj?.name,
    stack: errObj?.stack,
    networkId: params.networkId,
    networkRecordId: params.networkRecordId,
    networkPhase: params.networkPhase,
    correlationId: params.correlationId,
  };
  entries.push(entry);
  if (entries.length > MAX_LOG_ENTRIES) {
    entries = entries.slice(entries.length - MAX_LOG_ENTRIES);
  }
  notifySubscribers();
  return entry;
}

export function logClient(
  level: LogLevel,
  category: string,
  message: string,
  details?: unknown,
  opts?: { runId?: string; error?: unknown; networkId?: string; correlationId?: string }
): DiagnosticLogEntry {
  return addDiagnosticLog({
    source: 'client',
    level,
    category,
    message,
    details,
    runId: opts?.runId,
    error: opts?.error,
    networkId: opts?.networkId,
    correlationId: opts?.correlationId,
  });
}

export function logServer(
  level: LogLevel,
  category: string,
  message: string,
  details?: unknown,
  opts?: { runId?: string; error?: unknown; networkId?: string; correlationId?: string }
): DiagnosticLogEntry {
  return addDiagnosticLog({
    source: 'server',
    level,
    category,
    message,
    details,
    runId: opts?.runId,
    error: opts?.error,
    networkId: opts?.networkId,
    correlationId: opts?.correlationId,
  });
}

/**
 * Records the outgoing HTTP REQUEST immediately before fetch() is dispatched.
 * Returns the correlationId & requestRecord so the matching response/error can pair with it.
 */
export function recordNetworkRequest(params: {
  runId?: string;
  provider?: string;
  model?: string;
  label?: string;
  method: string;
  url: string;
  headers: Record<string, string>;
  body: unknown;
}): { correlationId: string; requestRecord: NetworkRecord } {
  const correlationId = nextId('net');
  const timestamp = new Date().toISOString();
  const requestRecord: NetworkRecord = {
    id: nextId('req'),
    correlationId,
    phase: 'request',
    runId: params.runId,
    timestamp,
    provider: params.provider,
    model: params.model,
    label: params.label,
    request: {
      method: params.method,
      url: params.url,
      headers: params.headers,
      body: params.body,
    },
  };

  networkRecords.push(requestRecord);
  if (networkRecords.length > MAX_NETWORK_RECORDS) {
    networkRecords = networkRecords.slice(networkRecords.length - MAX_NETWORK_RECORDS);
  }

  addDiagnosticLog({
    source: 'network',
    level: 'info',
    category: params.provider || 'http',
    message: `REQ → ${params.method} ${params.url}${params.model ? ` [${params.model}]` : ''}`,
    runId: params.runId,
    networkId: correlationId,
    networkRecordId: requestRecord.id,
    networkPhase: 'request',
    correlationId,
    details: {
      phase: 'request',
      correlationId,
      model: params.model,
      method: params.method,
      url: params.url,
      label: params.label,
    },
  });

  return { correlationId, requestRecord };
}

/**
 * Records the incoming HTTP RESPONSE or fetch error as a separate record
 * linked to its outgoing request via correlationId & pairedRecordId.
 */
export function recordNetworkResponse(params: {
  correlationId: string;
  requestRecord: NetworkRecord;
  startedAt: string;
  durationMs: number;
  response?: {
    status: number;
    statusText: string;
    ok: boolean;
    headers: Record<string, string>;
    bodyRaw: string;
    bodyByteLength: number;
    truncated: boolean;
  };
  error?: {
    name: string;
    message: string;
    stack?: string;
    isCorsOrNetwork?: boolean;
    isAbort?: boolean;
  };
}): { responseRecord: NetworkRecord; exchange: NetworkExchange } {
  const reqInfo = params.requestRecord.request!;
  const responseRecord: NetworkRecord = {
    id: nextId('res'),
    correlationId: params.correlationId,
    pairedRecordId: params.requestRecord.id,
    phase: 'response',
    runId: params.requestRecord.runId,
    timestamp: new Date().toISOString(),
    durationMs: params.durationMs,
    provider: params.requestRecord.provider,
    model: params.requestRecord.model,
    label: params.requestRecord.label,
    response: params.response
      ? {
          method: reqInfo.method,
          url: reqInfo.url,
          ...params.response,
        }
      : undefined,
    error: params.error
      ? {
          method: reqInfo.method,
          url: reqInfo.url,
          ...params.error,
        }
      : undefined,
  };

  // Back-link the request record to its response record
  params.requestRecord.pairedRecordId = responseRecord.id;

  networkRecords.push(responseRecord);
  if (networkRecords.length > MAX_NETWORK_RECORDS) {
    networkRecords = networkRecords.slice(networkRecords.length - MAX_NETWORK_RECORDS);
  }

  const exchange: NetworkExchange = {
    id: params.correlationId,
    runId: params.requestRecord.runId,
    startedAt: params.startedAt,
    durationMs: params.durationMs,
    provider: params.requestRecord.provider,
    model: params.requestRecord.model,
    label: params.requestRecord.label,
    requestRecordId: params.requestRecord.id,
    responseRecordId: responseRecord.id,
    request: reqInfo,
    response: params.response,
    error: params.error,
  };

  exchanges.push(exchange);
  if (exchanges.length > MAX_NETWORK_EXCHANGES) {
    exchanges = exchanges.slice(exchanges.length - MAX_NETWORK_EXCHANGES);
  }

  const level: LogLevel =
    params.error || (params.response && !params.response.ok) ? 'error' : 'info';
  const statusPart = params.response
    ? `HTTP ${params.response.status}${params.response.statusText ? ` ${params.response.statusText}` : ''} (${params.response.bodyByteLength} B)`
    : params.error
    ? `${params.error.name}: ${params.error.message}`
    : 'completed';

  addDiagnosticLog({
    source: 'network',
    level,
    category: params.requestRecord.provider || 'http',
    message: `RES ← ${statusPart} · ${reqInfo.method} ${reqInfo.url} (${params.durationMs}ms)${
      params.requestRecord.model ? ` [${params.requestRecord.model}]` : ''
    }`,
    runId: params.requestRecord.runId,
    networkId: params.correlationId,
    networkRecordId: responseRecord.id,
    networkPhase: 'response',
    correlationId: params.correlationId,
    details: {
      phase: 'response',
      correlationId: params.correlationId,
      pairedRequestId: params.requestRecord.id,
      model: params.requestRecord.model,
      status: params.response?.status,
      durationMs: params.durationMs,
      bodyByteLength: params.response?.bodyByteLength,
      isCorsOrNetwork: params.error?.isCorsOrNetwork,
      isAbort: params.error?.isAbort,
    },
    error: params.error
      ? Object.assign(new Error(params.error.message), {
          name: params.error.name,
          stack: params.error.stack,
        })
      : undefined,
  });

  return { responseRecord, exchange };
}

export function getDiagnosticLogs(): DiagnosticLogEntry[] {
  return [...entries];
}

export function getNetworkRecords(): NetworkRecord[] {
  return [...networkRecords];
}

export function getNetworkExchanges(): NetworkExchange[] {
  return [...exchanges];
}

export function getDiagnosticCounts(): {
  total: number;
  client: number;
  server: number;
  network: number;
  networkRequests: number;
  networkResponses: number;
  errors: number;
  warnings: number;
} {
  let client = 0;
  let server = 0;
  let network = 0;
  let networkRequests = 0;
  let networkResponses = 0;
  let errors = 0;
  let warnings = 0;
  for (const e of entries) {
    if (e.source === 'client') client += 1;
    else if (e.source === 'server') server += 1;
    else if (e.source === 'network') network += 1;
    if (e.level === 'error') errors += 1;
    else if (e.level === 'warn') warnings += 1;
  }
  for (const r of networkRecords) {
    if (r.phase === 'request') networkRequests += 1;
    else networkResponses += 1;
  }
  return {
    total: entries.length,
    client,
    server,
    network,
    networkRequests,
    networkResponses,
    errors,
    warnings,
  };
}

export function clearDiagnosticLogs(): void {
  entries = [];
  networkRecords = [];
  exchanges = [];
  logServer(
    'info',
    'architecture',
    'Logs cleared. Corda Note runs in client-only mode (no backend app server); Server/Upstream logs show direct upstream API responses and headers.'
  );
  notifySubscribers();
}

export function getEnvironmentInfo(): DiagnosticEnvironment {
  const hasWin = typeof window !== 'undefined';
  const hasNav = typeof navigator !== 'undefined';
  return {
    appName: 'Corda Note',
    architecture: 'client-only (no backend server; browser calls upstream AI APIs directly)',
    timestamp: new Date().toISOString(),
    origin: hasWin ? window.location.origin : 'unknown',
    url: hasWin ? redactUrl(window.location.href) : 'unknown',
    userAgent: hasNav ? navigator.userAgent : 'unknown',
    language: hasNav ? navigator.language : 'unknown',
    online: hasNav ? navigator.onLine : true,
    viewport: hasWin ? `${window.innerWidth}x${window.innerHeight}` : 'unknown',
    timezone:
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : 'unknown',
    redactionNotice:
      'All API keys, Authorization headers, x-api-key headers, and ?key= query parameters are redacted automatically.',
  };
}

export function buildDiagnosticBundle(options?: {
  runId?: string;
  extraContext?: Record<string, unknown>;
  overrideLogs?: DiagnosticLogEntry[];
  overrideNetworkRecords?: NetworkRecord[];
  overrideExchanges?: NetworkExchange[];
}): DiagnosticBundle {
  const sourceLogs =
    options?.overrideLogs ??
    (options?.runId ? entries.filter((e) => e.runId === options.runId) : entries);
  const sourceRecords =
    options?.overrideNetworkRecords ??
    (options?.runId ? networkRecords.filter((r) => r.runId === options.runId) : networkRecords);
  const sourceExchanges =
    options?.overrideExchanges ??
    (options?.runId ? exchanges.filter((e) => e.runId === options.runId) : exchanges);

  const clientLogs = sourceLogs.filter((e) => e.source === 'client');
  const serverLogs = sourceLogs.filter((e) => e.source === 'server');
  const errLogs = sourceLogs.filter((e) => e.level === 'error');
  const warnLogs = sourceLogs.filter((e) => e.level === 'warn');

  return {
    schemaVersion: '2.0',
    environment: getEnvironmentInfo(),
    counts: {
      totalLogs: sourceLogs.length,
      clientLogs: clientLogs.length,
      serverLogs: serverLogs.length,
      networkRecords: sourceRecords.length,
      networkRequests: sourceRecords.filter((r) => r.phase === 'request').length,
      networkResponses: sourceRecords.filter((r) => r.phase === 'response').length,
      networkPairs: sourceExchanges.length,
      errors: errLogs.length,
      warnings: warnLogs.length,
    },
    errors: errLogs.map((e) => ({
      timestamp: e.timestamp,
      source: e.source,
      category: e.category,
      message: e.message,
      errorName: e.errorName,
      stack: e.stack,
      networkId: e.networkId,
      correlationId: e.correlationId,
    })),
    clientLogs,
    serverLogs,
    networkRecords: sourceRecords,
    networkExchanges: sourceExchanges,
    timeline: sourceLogs,
    extraContext: options?.extraContext,
  };
}

export function formatNetworkRecordText(rec: NetworkRecord): string {
  if (rec.phase === 'request' && rec.request) {
    return [
      `=== REQUEST Record ${rec.id} (pair: ${rec.correlationId}) ===`,
      `Time: ${rec.timestamp}`,
      rec.provider ? `Provider: ${rec.provider}${rec.model ? ` | Model: ${rec.model}` : ''}` : '',
      rec.label ? `Label: ${rec.label}` : '',
      `Method & URL: ${rec.request.method} ${rec.request.url}`,
      `Request Headers:\n${JSON.stringify(rec.request.headers, null, 2)}`,
      rec.request.body !== null && rec.request.body !== undefined
        ? `Request Body:\n${
            typeof rec.request.body === 'string'
              ? rec.request.body
              : JSON.stringify(rec.request.body, null, 2)
          }`
        : 'Request Body: (none)',
    ]
      .filter(Boolean)
      .join('\n');
  }

  const lines: string[] = [
    `=== RESPONSE Record ${rec.id} (pair: ${rec.correlationId}${
      rec.pairedRecordId ? `, req: ${rec.pairedRecordId}` : ''
    }) ===`,
    `Time: ${rec.timestamp}${rec.durationMs !== undefined ? ` (${rec.durationMs}ms)` : ''}`,
    rec.provider ? `Provider: ${rec.provider}${rec.model ? ` | Model: ${rec.model}` : ''}` : '',
  ].filter(Boolean);

  if (rec.response) {
    lines.push(
      `Target: ${rec.response.method} ${rec.response.url}`,
      `Response Status: ${rec.response.status} ${rec.response.statusText} (ok=${rec.response.ok})`,
      `Response Headers:\n${JSON.stringify(rec.response.headers, null, 2)}`,
      `Response Size: ${rec.response.bodyByteLength} bytes${rec.response.truncated ? ' (truncated)' : ''}`,
      `Response Body:\n${rec.response.bodyRaw || '(empty body)'}`
    );
  }
  if (rec.error) {
    lines.push(
      `Target: ${rec.error.method} ${rec.error.url}`,
      `Network/Fetch Error: ${rec.error.name}: ${rec.error.message}`,
      rec.error.isCorsOrNetwork
        ? 'Hint: Request failed before receiving HTTP status (possible CORS restriction, offline state, DNS error, or blocked extension).'
        : '',
      rec.error.isAbort ? 'Hint: Request was aborted (cancelled or timed out).' : '',
      rec.error.stack ? `Stack Trace:\n${rec.error.stack}` : ''
    );
  }
  return lines.filter(Boolean).join('\n');
}

export function formatNetworkExchangeText(ex: NetworkExchange): string {
  const reqText = formatNetworkRecordText({
    id: ex.requestRecordId || `req-${ex.id}`,
    correlationId: ex.id,
    pairedRecordId: ex.responseRecordId,
    phase: 'request',
    runId: ex.runId,
    timestamp: ex.startedAt,
    provider: ex.provider,
    model: ex.model,
    label: ex.label,
    request: ex.request,
  });

  const resText = formatNetworkRecordText({
    id: ex.responseRecordId || `res-${ex.id}`,
    correlationId: ex.id,
    pairedRecordId: ex.requestRecordId,
    phase: 'response',
    runId: ex.runId,
    timestamp: ex.startedAt,
    durationMs: ex.durationMs,
    provider: ex.provider,
    model: ex.model,
    label: ex.label,
    response: ex.response
      ? { method: ex.request.method, url: ex.request.url, ...ex.response }
      : undefined,
    error: ex.error
      ? { method: ex.request.method, url: ex.request.url, ...ex.error }
      : undefined,
  });

  return `${reqText}\n\n${resText}`;
}

export function formatDiagnosticReportMarkdown(options?: {
  title?: string;
  runId?: string;
  extraContext?: Record<string, unknown>;
  overrideLogs?: DiagnosticLogEntry[];
  overrideNetworkRecords?: NetworkRecord[];
  overrideExchanges?: NetworkExchange[];
}): string {
  const bundle = buildDiagnosticBundle(options);
  const title = options?.title || 'Corda Note Diagnostic Bug Report';

  const sections: string[] = [
    `# ${title}`,
    '',
    '## Environment',
    `- Timestamp: ${bundle.environment.timestamp}`,
    `- Architecture: ${bundle.environment.architecture}`,
    `- Origin: ${bundle.environment.origin}`,
    `- Online: ${bundle.environment.online}`,
    `- Viewport: ${bundle.environment.viewport}`,
    `- Timezone: ${bundle.environment.timezone}`,
    `- User-Agent: ${bundle.environment.userAgent}`,
    `- Security: ${bundle.environment.redactionNotice}`,
    '',
    '## Counts',
    `- Client logs: ${bundle.counts.clientLogs}`,
    `- Server / upstream logs: ${bundle.counts.serverLogs}`,
    `- Network records: ${bundle.counts.networkRecords} (${bundle.counts.networkRequests} requests, ${bundle.counts.networkResponses} responses, ${bundle.counts.networkPairs} pairs)`,
    `- Errors: ${bundle.counts.errors}`,
    `- Warnings: ${bundle.counts.warnings}`,
  ];

  if (bundle.errors.length > 0) {
    sections.push('', '## Errors & Stack Traces');
    for (const err of bundle.errors) {
      sections.push(
        `### [${err.source.toUpperCase()}] ${err.category} — ${err.timestamp}`,
        `Message: ${err.errorName ? `${err.errorName}: ` : ''}${err.message}`,
        err.correlationId ? `Network Pair ID: ${err.correlationId}` : '',
        err.stack ? `\`\`\`\n${err.stack}\n\`\`\`` : ''
      );
    }
  }

  sections.push('', '## Server / Upstream Logs');
  if (bundle.serverLogs.length === 0) {
    sections.push('(No server/upstream log entries recorded)');
  } else {
    for (const entry of bundle.serverLogs) {
      sections.push(
        `- [${entry.timestamp}] [${entry.level.toUpperCase()}] [${entry.category}] ${entry.message}${
          entry.details !== undefined ? ` | ${JSON.stringify(entry.details)}` : ''
        }`
      );
    }
  }

  sections.push('', '## Client Logs');
  if (bundle.clientLogs.length === 0) {
    sections.push('(No client log entries recorded)');
  } else {
    for (const entry of bundle.clientLogs) {
      sections.push(
        `- [${entry.timestamp}] [${entry.level.toUpperCase()}] [${entry.category}] ${entry.message}${
          entry.details !== undefined ? ` | ${JSON.stringify(entry.details)}` : ''
        }`
      );
    }
  }

  sections.push('', '## Network Request / Response Records (Paired by ID)');
  if (bundle.networkRecords.length > 0) {
    for (const rec of bundle.networkRecords) {
      sections.push('```text', formatNetworkRecordText(rec), '```', '');
    }
  } else if (bundle.networkExchanges.length > 0) {
    for (const ex of bundle.networkExchanges) {
      sections.push('```text', formatNetworkExchangeText(ex), '```', '');
    }
  } else {
    sections.push('(No network records captured)');
  }

  if (bundle.extraContext) {
    sections.push(
      '',
      '## Extra Context (Report Snapshot)',
      '```json',
      JSON.stringify(bundle.extraContext, null, 2),
      '```'
    );
  }

  return sections.filter((line) => line !== undefined).join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted iframes or permissions policies
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function downloadJsonFile(filename: string, data: unknown): void {
  if (typeof document === 'undefined') return;
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // ignore download failure
  }
}

function formatConsoleArgs(args: unknown[]): string {
  return args
    .map((a) => {
      if (typeof a === 'string') return a;
      if (a instanceof Error) return `${a.name}: ${a.message}`;
      try {
        return JSON.stringify(safeSerialize(a));
      } catch {
        return String(a);
      }
    })
    .join(' ');
}

export function installGlobalDiagnosticListeners(): void {
  if (listenersInstalled || typeof window === 'undefined') return;
  listenersInstalled = true;

  logServer(
    'info',
    'architecture',
    'Corda Note is running client-only (no backend app server). Browser sends API requests directly to configured AI providers; upstream server headers and responses appear here.'
  );

  logClient('info', 'app', 'Diagnostic listeners initialized', {
    origin: window.location.origin,
    online: navigator.onLine,
    userAgent: navigator.userAgent,
  });

  window.addEventListener('error', (event) => {
    logClient(
      'error',
      'runtime-error',
      event.message || 'Uncaught window error',
      {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      },
      { error: event.error }
    );
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
        ? reason
        : 'Unhandled promise rejection';
    logClient('error', 'unhandled-rejection', msg, safeSerialize(reason), {
      error: reason instanceof Error ? reason : undefined,
    });
  });

  const origConsoleError = console.error.bind(console);
  const origConsoleWarn = console.warn.bind(console);
  let insideConsoleHook = false;

  console.error = (...args: unknown[]) => {
    origConsoleError(...args);
    if (insideConsoleHook) return;
    insideConsoleHook = true;
    try {
      const errObj = args.find((a) => a instanceof Error);
      logClient('error', 'console.error', formatConsoleArgs(args), undefined, {
        error: errObj,
      });
    } finally {
      insideConsoleHook = false;
    }
  };

  console.warn = (...args: unknown[]) => {
    origConsoleWarn(...args);
    if (insideConsoleHook) return;
    insideConsoleHook = true;
    try {
      logClient('warn', 'console.warn', formatConsoleArgs(args));
    } finally {
      insideConsoleHook = false;
    }
  };
}
