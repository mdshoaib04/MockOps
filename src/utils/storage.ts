import type {
  CompletedSessionRecord,
  InterviewConfig,
  StoredSessionSummary,
} from '../types/interview';

const ACTIVE_CONFIG_KEY = 'mockops_active_config_v1';
const SESSION_HISTORY_KEY = 'mockops_session_history_v1';
const COMPLETED_SESSIONS_KEY = 'mockops_completed_sessions_v1';

const FALLBACK_ACTIVE_KEYS = [
  'opsforge_active_config_v1',
  'sakshaatinfra_active_config_v1',
];
const FALLBACK_HISTORY_KEYS = [
  'opsforge_session_history_v1',
  'sakshaatinfra_session_history_v1',
];
const FALLBACK_COMPLETED_KEYS = [
  'opsforge_completed_sessions_v1',
  'sakshaatinfra_completed_sessions_v1',
];

function readWithFallback(primary: string, fallbacks: string[]): string | null {
  const direct = localStorage.getItem(primary);
  if (direct !== null) return direct;
  for (const key of fallbacks) {
    const val = localStorage.getItem(key);
    if (val !== null) return val;
  }
  return null;
}

export function saveActiveInterviewConfig(config: InterviewConfig): void {
  try {
    localStorage.setItem(ACTIVE_CONFIG_KEY, JSON.stringify(config));
    upsertSessionSummary({
      id: config.id,
      createdAt: config.createdAt,
      mode: config.mode,
      domain: config.domain,
      cloudProvider: config.cloudProvider,
      difficulty: config.difficulty,
      interviewerId: config.interviewerId,
      status: 'configured',
    });
  } catch {
    // Ignore storage quota errors gracefully in restricted browsing modes
  }
}

export function loadActiveInterviewConfig(): InterviewConfig | null {
  try {
    const raw = readWithFallback(ACTIVE_CONFIG_KEY, FALLBACK_ACTIVE_KEYS);
    if (!raw) return null;
    return JSON.parse(raw) as InterviewConfig;
  } catch {
    return null;
  }
}

export function clearActiveInterviewConfig(): void {
  try {
    localStorage.removeItem(ACTIVE_CONFIG_KEY);
  } catch {
    // No-op
  }
}

export function loadSessionHistory(): StoredSessionSummary[] {
  try {
    const raw = readWithFallback(SESSION_HISTORY_KEY, FALLBACK_HISTORY_KEYS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredSessionSummary[]) : [];
  } catch {
    return [];
  }
}

export function upsertSessionSummary(summary: StoredSessionSummary): void {
  try {
    const existing = loadSessionHistory();
    const filtered = existing.filter((item) => item.id !== summary.id);
    const updated = [summary, ...filtered].slice(0, 40);
    localStorage.setItem(SESSION_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // No-op
  }
}

export function loadAllCompletedSessions(): CompletedSessionRecord[] {
  try {
    const raw = readWithFallback(
      COMPLETED_SESSIONS_KEY,
      FALLBACK_COMPLETED_KEYS
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CompletedSessionRecord[]) : [];
  } catch {
    return [];
  }
}

export function loadCompletedSessionById(
  sessionId: string
): CompletedSessionRecord | null {
  const all = loadAllCompletedSessions();
  return all.find((item) => item.id === sessionId) ?? null;
}

export function saveCompletedSession(record: CompletedSessionRecord): void {
  try {
    const existing = loadAllCompletedSessions();
    const filtered = existing.filter((item) => item.id !== record.id);
    const updated = [record, ...filtered].slice(0, 30);
    localStorage.setItem(COMPLETED_SESSIONS_KEY, JSON.stringify(updated));

    upsertSessionSummary({
      id: record.id,
      createdAt: record.completedAt,
      mode: record.config.mode,
      domain: record.config.domain,
      cloudProvider: record.config.cloudProvider,
      difficulty: record.config.difficulty,
      interviewerId: record.config.interviewerId,
      status: 'completed',
      overallScore: record.overallScore,
      verdict: record.verdict,
      scenarioId: record.scenarioId,
      scenarioTitle: record.scenarioTitle,
      topicTag: record.topicTag,
      passedChecks: record.telemetry.passedChecks,
      totalChecks: record.telemetry.totalChecks,
    });
  } catch {
    // Handle storage quota gracefully
  }
}

export function generateSessionId(): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `sess_${Date.now().toString(36)}_${randomPart}`;
}
