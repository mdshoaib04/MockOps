import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { getInterviewerById } from '../data/panel';
import { LAB_SCENARIOS } from '../data/scenarios';
import { CLOUD_PROVIDER_LABELS, TRACK_LABELS } from '../data/tracks';
import type {
  CloudProvider,
  DomainTrack,
  HiringVerdict,
} from '../types/interview';
import {
  generateSessionId,
  loadActiveInterviewConfig,
  loadAllCompletedSessions,
  loadSessionHistory,
  saveActiveInterviewConfig,
} from '../utils/storage';

interface WeakTopicRecommendation {
  topicTag: string;
  scenarioId: string;
  scenarioTitle: string;
  domain: Exclude<DomainTrack, 'full_mix'>;
  cloudProvider: CloudProvider | null;
  avgScore: number | null;
  attempts: number;
  reason: string;
}

function verdictPillClass(verdict?: HiringVerdict): string {
  switch (verdict) {
    case 'Strong Hire':
      return 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]';
    case 'Hire':
      return 'border-[#FBCFE8] bg-[#FDF2F8] text-[#7E1854]';
    case 'Lean Hire':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'Needs Practice':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const completedSessions = useMemo(() => loadAllCompletedSessions(), []);
  const sessionSummaries = useMemo(() => loadSessionHistory(), []);

  const averageScore = useMemo(() => {
    if (completedSessions.length === 0) return null;
    const sum = completedSessions.reduce((acc, s) => acc + s.overallScore, 0);
    return Math.round(sum / completedSessions.length);
  }, [completedSessions]);

  const totalChecksRatio = useMemo(() => {
    const passed = completedSessions.reduce(
      (acc, s) => acc + s.telemetry.passedChecks,
      0
    );
    const total = completedSessions.reduce(
      (acc, s) => acc + s.telemetry.totalChecks,
      0
    );
    return { passed, total };
  }, [completedSessions]);

  // Aggregate topic performance into Weak Topics & Drill Recommendations
  const recommendations = useMemo<WeakTopicRecommendation[]>(() => {
    if (completedSessions.length === 0) {
      // Curated starter drills including Beginner Fresher labs
      return [
        LAB_SCENARIOS.find((s) => s.id === 'beg-net-ip-dns')!,
        LAB_SCENARIOS.find((s) => s.id === 'beg-aws-sg-guard')!,
        LAB_SCENARIOS.find((s) => s.id === 'beg-devops-docker-lunchbox')!,
        LAB_SCENARIOS.find((s) => s.id === 'aws-iam-least-priv')!,
      ]
        .filter(Boolean)
        .map((s) => ({
          topicTag: s.topicTag,
          scenarioId: s.id,
          scenarioTitle: s.title,
          domain: s.domain,
          cloudProvider: s.cloudProvider === 'none' ? null : s.cloudProvider,
          avgScore: null,
          attempts: 0,
          reason:
            s.difficulty === 'beginner'
              ? 'Beginner Fresher friendly — includes a plain-English analogy & easy 1-line lab.'
              : 'Recommended foundational hands-on drill to calibrate your baseline.',
        }));
    }

    const grouped = new Map<
      string,
      {
        topicTag: string;
        scenarioId: string;
        scenarioTitle: string;
        domain: Exclude<DomainTrack, 'full_mix'>;
        cloudProvider: CloudProvider | null;
        scores: number[];
        failedChecks: number;
      }
    >();

    for (const session of completedSessions) {
      const scenarioMeta = LAB_SCENARIOS.find((s) => s.id === session.scenarioId);
      const key = session.topicTag;
      const existing = grouped.get(key);
      const failed = Math.max(
        0,
        session.telemetry.totalChecks - session.telemetry.passedChecks
      );
      if (existing) {
        existing.scores.push(session.overallScore);
        existing.failedChecks += failed;
      } else {
        grouped.set(key, {
          topicTag: session.topicTag,
          scenarioId: session.scenarioId,
          scenarioTitle: session.scenarioTitle,
          domain: scenarioMeta?.domain ?? 'cloud',
          cloudProvider:
            scenarioMeta && scenarioMeta.cloudProvider !== 'none'
              ? scenarioMeta.cloudProvider
              : session.config.cloudProvider,
          scores: [session.overallScore],
          failedChecks: failed,
        });
      }
    }

    const weakList: WeakTopicRecommendation[] = Array.from(grouped.values())
      .map((entry) => {
        const avg = Math.round(
          entry.scores.reduce((a, b) => a + b, 0) / entry.scores.length
        );
        return {
          topicTag: entry.topicTag,
          scenarioId: entry.scenarioId,
          scenarioTitle: entry.scenarioTitle,
          domain: entry.domain,
          cloudProvider: entry.cloudProvider,
          avgScore: avg,
          attempts: entry.scores.length,
          reason:
            entry.failedChecks > 0
              ? `${entry.failedChecks} unpassed lab check${entry.failedChecks > 1 ? 's' : ''} across ${entry.scores.length} attempt${entry.scores.length > 1 ? 's' : ''}.`
              : avg < 75
              ? `Average score ${avg}/100 — drill concepts and narration depth.`
              : `Strong (${avg}/100) — retry on Bar-raiser difficulty to lock in mastery.`,
        };
      })
      .sort((a, b) => (a.avgScore ?? 0) - (b.avgScore ?? 0));

    return weakList.slice(0, 4);
  }, [completedSessions]);

  const handleInstantDrill = (rec: WeakTopicRecommendation) => {
    const prev = loadActiveInterviewConfig();
    const scenarioMeta = LAB_SCENARIOS.find((s) => s.id === rec.scenarioId);
    const isBeg = scenarioMeta?.difficulty === 'beginner';
    saveActiveInterviewConfig({
      id: generateSessionId(),
      createdAt: new Date().toISOString(),
      mode: 'study',
      domain: rec.domain,
      cloudProvider: rec.domain === 'cloud' ? rec.cloudProvider ?? 'aws' : null,
      difficulty: isBeg
        ? 'beginner'
        : rec.avgScore !== null && rec.avgScore >= 75
        ? 'hard'
        : 'medium',
      interviewerId: isBeg
        ? 'arjun'
        : rec.avgScore !== null && rec.avgScore >= 75
        ? 'vivan'
        : 'tanya',
      resume: prev?.resume ?? {
        source: 'none',
        rawText: '',
        detectedSkills: [],
      },
      voice: prev?.voice ?? {
        ttsEnabled: true,
        selectedVoiceURI: null,
        speechRate: 0.98,
        sttSupported: true,
        micVerified: false,
        inputMode: 'text',
      },
      preferredScenarioId: rec.scenarioId,
    });
    navigate('/interview');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-20 pt-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3.5 py-1 text-xs font-semibold text-[#7E1854]">
              <Sparkles className="h-3.5 w-3.5" />
              Local Progress &amp; Drill Dashboard
            </span>
            <h1 className="font-editorial mt-3 text-3xl font-semibold tracking-tight text-slate-900">
              Your{' '}
              <span className="italic text-[#7E1854]">Practice History.</span>
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Every session, lab check, and weak-topic recommendation is computed and
              stored privately in your browser&apos;s localStorage.
            </p>
          </div>
          <Link
            to="/setup"
            className="inline-flex items-center gap-2 rounded-full bg-[#7E1854] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#6B1246]"
          >
            <Plus className="h-4 w-4" />
            New Practice Round
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Completed Rounds</p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {completedSessions.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {sessionSummaries.length} total configured locally
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Average Score</p>
            <p className="mt-2 text-3xl font-extrabold text-[#7E1854]">
              {averageScore !== null ? `${averageScore}/100` : '—'}
            </p>
            <Link
              to="/feedback/sample-cloud-round"
              className="mt-1 inline-block text-xs font-semibold text-[#7C3AED] hover:underline"
            >
              View 72/100 sample scorecard →
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">
              Lab Checks Passed
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {totalChecksRatio.total > 0
                ? `${Math.round(
                    (totalChecksRatio.passed / totalChecksRatio.total) * 100
                  )}%`
                : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {totalChecksRatio.passed}/{totalChecksRatio.total} automated assertions
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Scenario Bank</p>
            <p className="mt-2 text-3xl font-extrabold text-[#7C3AED]">
              {LAB_SCENARIOS.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Beginner · Networking · Cloud · DevOps
            </p>
          </div>
        </div>

        {/* Weak Topics & Drill Recommendations */}
        <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
                <Target className="h-4.5 w-4.5 text-[#7E1854]" />
                {completedSessions.length > 0
                  ? 'Weak Topics & Drill Recommendations'
                  : 'Recommended Starter Drills'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {completedSessions.length > 0
                  ? 'Ranked from lowest average score and unpassed lab checks so you focus on what moves the needle first.'
                  : 'Launch any beginner or foundational lab in one click to build your personal progress profile.'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3 py-0.5 text-[11px] font-semibold text-[#7E1854]">
              <TrendingUp className="h-3 w-3" />
              Adaptive Local Drills
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {recommendations.map((rec) => {
              const needsWork = rec.avgScore !== null && rec.avgScore < 75;
              const setupUrl = `/setup?domain=${rec.domain}${
                rec.cloudProvider ? `&provider=${rec.cloudProvider}` : ''
              }&mode=study&scenario=${rec.scenarioId}`;
              return (
                <div
                  key={rec.scenarioId}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-[#FAF9F6] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                          {rec.topicTag}
                        </span>
                        {rec.cloudProvider && (
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                            {rec.cloudProvider}
                          </span>
                        )}
                      </div>
                      {rec.avgScore !== null ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                            needsWork
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]'
                          }`}
                        >
                          {needsWork ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          {rec.avgScore}/100
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-400">
                          Not attempted
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-slate-900">
                      {rec.scenarioTitle}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {rec.reason}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleInstantDrill(rec)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#7E1854] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#6B1246]"
                    >
                      Drill Now
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <Link
                      to={setupUrl}
                      className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#FBCFE8] hover:text-[#7E1854]"
                    >
                      Configure in Setup
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Saved Sessions List */}
        <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
              <ClipboardList className="h-4.5 w-4.5 text-[#7E1854]" />
              Saved Interview &amp; Study Sessions
            </h2>
            <span className="text-xs text-slate-400">
              {sessionSummaries.length} saved
            </span>
          </div>

          {sessionSummaries.length === 0 ? (
            <div className="py-12 text-center">
              <CalendarClock className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-800">
                No sessions completed yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Start your first Beginner, Networking, Cloud, or DevOps round to generate
                a full scorecard and track progress here.
              </p>
              <Link
                to="/setup"
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#7E1854] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#6B1246]"
              >
                Start Free Practice
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {sessionSummaries.map((item) => {
                const panelist = getInterviewerById(item.interviewerId);
                const isCompleted = item.status === 'completed';
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {item.scenarioTitle ?? TRACK_LABELS[item.domain]}
                        </span>
                        {item.cloudProvider && (
                          <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                            {CLOUD_PROVIDER_LABELS[item.cloudProvider]}
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${panelist.badgeClass}`}
                        >
                          {panelist.name} · {panelist.tierLabel}
                        </span>
                        {item.verdict && (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${verdictPillClass(
                              item.verdict
                            )}`}
                          >
                            {item.verdict}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.mode === 'mock' ? 'Mock Interview' : 'Study & Drill'} ·{' '}
                        {new Date(item.createdAt).toLocaleString()}
                        {item.totalChecks !== undefined &&
                          item.passedChecks !== undefined && (
                            <span>
                              {' '}
                              · Lab checks {item.passedChecks}/{item.totalChecks}
                            </span>
                          )}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {item.overallScore !== undefined && (
                        <span className="rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3.5 py-1 font-mono text-sm font-extrabold text-[#7E1854]">
                          {item.overallScore}/100
                        </span>
                      )}

                      {isCompleted ? (
                        <Link
                          to={`/feedback/${item.id}`}
                          className="rounded-full bg-[#7E1854] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#6B1246]"
                        >
                          View Scorecard
                        </Link>
                      ) : (
                        <Link
                          to="/interview"
                          className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#7E1854] hover:text-[#7E1854]"
                        >
                          Resume Round
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
