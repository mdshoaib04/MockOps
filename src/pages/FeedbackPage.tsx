import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Lightbulb,
  MessageSquare,
  Target,
  Terminal,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import InterviewerAvatar from '../components/InterviewerAvatar';
import { getInterviewerById } from '../data/panel';
import { CLOUD_PROVIDER_LABELS, TRACK_LABELS } from '../data/tracks';
import type { HiringVerdict } from '../types/interview';
import { SAMPLE_COMPLETED_SESSION } from '../utils/evaluator';
import { isSpeechSynthesisSupported, speakText, stopSpeaking } from '../utils/speech';
import {
  generateSessionId,
  loadCompletedSessionById,
  saveActiveInterviewConfig,
} from '../utils/storage';

function verdictBadgeStyle(verdict: HiringVerdict): string {
  switch (verdict) {
    case 'Strong Hire':
      return 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]';
    case 'Hire':
      return 'border-[#FBCFE8] bg-[#FDF2F8] text-[#7E1854]';
    case 'Lean Hire':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'Needs Practice':
      return 'border-rose-200 bg-rose-50 text-rose-700';
  }
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export default function FeedbackPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const record =
    id === 'sample-cloud-round'
      ? SAMPLE_COMPLETED_SESSION
      : id
      ? loadCompletedSessionById(id)
      : null;

  const [openQuestions, setOpenQuestions] = useState<Record<string, boolean>>({});
  const [showLabDetails, setShowLabDetails] = useState(true);
  const [speakingDebrief, setSpeakingDebrief] = useState(false);

  const ttsSupported = isSpeechSynthesisSupported();

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  if (!record) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] py-16">
        <div className="mx-auto max-w-xl px-4 text-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h1 className="font-editorial text-2xl font-semibold text-slate-900">
              Scorecard not found
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              No completed session with ID{' '}
              <span className="font-mono text-slate-800">{id}</span> exists in this
              browser&apos;s localStorage.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/dashboard"
                className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Open Dashboard
              </Link>
              <Link
                to="/setup"
                className="rounded-full bg-[#7E1854] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6B1246]"
              >
                Start Free Practice
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const persona = getInterviewerById(record.config.interviewerId);

  const handleToggleDebriefSpeech = () => {
    if (!ttsSupported) return;
    if (speakingDebrief) {
      stopSpeaking();
      setSpeakingDebrief(false);
      return;
    }

    const summaryText = `Here is your debrief for ${record.scenarioTitle}. You scored ${record.overallScore} out of 100, with a verdict of ${record.verdict}. What went well: ${record.whatWentWell[0] ?? ''} What held you back: ${record.whatHeldYouBack[0] ?? ''} Your number one priority to fix first: ${record.fixThisFirst.title}. ${record.fixThisFirst.detail}`;

    setSpeakingDebrief(true);
    speakText(summaryText, {
      voiceURI: record.config.voice.selectedVoiceURI,
      preference: persona.voicePreference,
      rateOverride: record.config.voice.speechRate,
      onEnd: () => setSpeakingDebrief(false),
      onError: () => setSpeakingDebrief(false),
    });
  };

  const handlePracticeWeakArea = () => {
    stopSpeaking();
    saveActiveInterviewConfig({
      ...record.config,
      id: generateSessionId(),
      createdAt: new Date().toISOString(),
      mode: 'study',
      preferredScenarioId: record.scenarioId,
    });
    navigate('/interview');
  };

  const toggleQuestion = (qId: string) => {
    setOpenQuestions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-20 pt-8 sm:pt-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#7E1854]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          {record.id === 'sample-cloud-round' && (
            <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
              Sample Demo Scorecard
            </span>
          )}
        </div>

        {/* Main Scorecard Header Card */}
        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5 border-b border-slate-100 pb-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full border px-3 py-0.5 text-xs font-bold ${verdictBadgeStyle(
                    record.verdict
                  )}`}
                >
                  {record.verdict}
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {TRACK_LABELS[record.config.domain]}
                  {record.config.cloudProvider
                    ? ` · ${CLOUD_PROVIDER_LABELS[record.config.cloudProvider]}`
                    : ''}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${persona.badgeClass}`}
                >
                  {persona.name} ({persona.tierLabel})
                </span>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <InterviewerAvatar
                  interviewerId={persona.id}
                  name={persona.name}
                  src={persona.avatarSrc}
                  size="sm"
                  isSpeaking={speakingDebrief}
                  className="shrink-0"
                />
                <div>
                  <h1 className="font-editorial text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                    {record.scenarioTitle}
                  </h1>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {record.config.mode === 'mock' ? 'Mock Interview' : 'Study & Drill'} ·{' '}
                    Completed {new Date(record.completedAt).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {ttsSupported && (
                <button
                  type="button"
                  onClick={handleToggleDebriefSpeech}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#FBCFE8] bg-[#FDF2F8]/60 px-4 py-2.5 text-xs font-semibold text-[#7E1854] hover:bg-[#FDF2F8]"
                >
                  {speakingDebrief ? (
                    <>
                      <VolumeX className="h-4 w-4 text-rose-500" />
                      Stop Debrief
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-4 w-4 text-[#7E1854]" />
                      Hear Spoken Debrief
                    </>
                  )}
                </button>
              )}

              <div className="flex items-baseline gap-1 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-5 py-3">
                <span className="text-4xl font-extrabold tracking-tight text-[#7E1854]">
                  {record.overallScore}
                </span>
                <span className="text-sm font-semibold text-slate-400">/100</span>
              </div>
            </div>
          </div>

          {/* 4 Dimension Sub-scores */}
          <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {record.dimensions.map((dim) => {
              const barColor =
                dim.score >= 75
                  ? 'bg-[#7E1854]'
                  : dim.score >= 55
                  ? 'bg-[#7C3AED]'
                  : 'bg-amber-500';
              return (
                <div
                  key={dim.label}
                  className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-700">
                      {dim.label}
                    </p>
                    <span className="font-mono text-sm font-extrabold text-slate-900">
                      {dim.score}
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${dim.score}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] leading-snug text-slate-500">
                    {dim.note}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Behavioral Telemetry Strip */}
          <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Clock className="h-3 w-3" /> Duration
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                {formatDuration(record.telemetry.elapsedSeconds)}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <MessageSquare className="h-3 w-3" /> Avg Words
              </p>
              <p
                className={`mt-1 font-mono text-sm font-bold ${
                  record.telemetry.averageWordsPerAnswer < 12
                    ? 'text-rose-600'
                    : 'text-slate-900'
                }`}
              >
                {record.telemetry.averageWordsPerAnswer} w/ans
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Activity className="h-3 w-3" /> Think Aloud
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                {record.telemetry.thinkAloudRate}%
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <CheckCircle2 className="h-3 w-3" /> Lab Checks
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                {record.telemetry.passedChecks}/{record.telemetry.totalChecks}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Terminal className="h-3 w-3" /> Commands
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                {record.telemetry.commandsExecuted}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Lightbulb className="h-3 w-3" /> Hints Used
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                {record.telemetry.hintsUsed}
              </p>
            </div>
          </div>

          {/* Signature 3-Block Feedback */}
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/50 p-5">
              <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6D28D9]">
                <CheckCircle2 className="h-4.5 w-4.5 text-[#7C3AED]" />
                What went well
              </h2>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700 sm:text-sm">
                {record.whatWentWell.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7C3AED]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-5">
              <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-800">
                <AlertTriangle className="h-4.5 w-4.5 text-amber-600" />
                What held you back
              </h2>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700 sm:text-sm">
                {record.whatHeldYouBack.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Fix This First */}
          <div className="mt-4 rounded-xl border border-[#FBCFE8] bg-[#FDF2F8]/80 p-5">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7E1854]">
              <Target className="h-4 w-4" />
              Fix this first
            </p>
            <h3 className="mt-1.5 text-base font-bold text-slate-900">
              {record.fixThisFirst.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-sm">
              {record.fixThisFirst.detail}
            </p>
            <p className="mt-2 text-xs font-semibold text-[#6D28D9]">
              Next drill: {record.fixThisFirst.actionDrill}
            </p>
          </div>

          {/* Primary Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePracticeWeakArea}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#7E1854] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#6B1246]"
            >
              Practice Weak Area ({record.topicTag})
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              to="/setup"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Start Another Mock
            </Link>
          </div>
        </section>

        {/* Per-Lab-Check & Command Review Accordion */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <button
            type="button"
            onClick={() => setShowLabDetails((prev) => !prev)}
            className="flex w-full cursor-pointer items-center justify-between px-6 py-4 text-left"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Lab Check Verification &amp; CLI Trace
              </h2>
              <p className="text-xs text-slate-500">
                {record.telemetry.passedChecks}/{record.telemetry.totalChecks} checks
                passed · {record.commandHistory.length} commands executed
              </p>
            </div>
            {showLabDetails ? (
              <ChevronUp className="h-5 w-5 text-slate-400" />
            ) : (
              <ChevronDown className="h-5 w-5 text-slate-400" />
            )}
          </button>

          {showLabDetails && (
            <div className="border-t border-slate-100 px-6 py-5 space-y-5">
              <div className="space-y-2">
                {record.labCheckResults.map((check) => (
                  <div
                    key={check.id}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                      check.passed
                        ? 'border-[#DDD6FE] bg-[#F5F3FF]/40'
                        : 'border-rose-200/80 bg-rose-50/40'
                    }`}
                  >
                    {check.passed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <div>
                      <p className="font-semibold text-slate-900">{check.label}</p>
                      <p className="mt-0.5 text-slate-600">{check.message}</p>
                    </div>
                  </div>
                ))}
              </div>

              {record.commandHistory.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Recorded Terminal Commands
                  </p>
                  <div className="mt-2 overflow-hidden rounded-xl bg-[#0F172A] p-3.5 font-mono text-xs text-slate-200">
                    {record.commandHistory.map((cmd) => (
                      <div
                        key={cmd.id}
                        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 py-1.5 last:border-none"
                      >
                        <span className="text-purple-300">$ {cmd.command}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] ${
                            cmd.narratedAroundStep
                              ? 'bg-[#7C3AED]/30 text-purple-200'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {cmd.narratedAroundStep ? 'narrated' : 'silent step'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Per-Question Review Accordion */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Per-Question Spoken &amp; Written Breakdown
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Expand any prompt to review concept coverage and coaching notes.
          </p>

          <div className="mt-4 space-y-2.5">
            {record.questionReviews.map((item, idx) => {
              const isOpen = openQuestions[item.id] ?? idx === 0;
              return (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >
                  <button
                    type="button"
                    onClick={() => toggleQuestion(item.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 bg-[#F8FAFC] px-4 py-3 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C3AED]">
                        Q{idx + 1} · {item.phase}
                      </span>
                      <p className="mt-0.5 truncate text-xs font-semibold text-slate-900 sm:text-sm">
                        {item.prompt}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
                        {item.score}/100
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="space-y-3 border-t border-slate-200 bg-white p-4 text-xs">
                      <div>
                        <p className="font-semibold text-slate-500">Prompt</p>
                        <p className="mt-1 leading-relaxed text-slate-800">
                          {item.prompt}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500">
                          Your Response ({item.wordCount} words)
                        </p>
                        <p className="mt-1 rounded-lg border border-slate-100 bg-[#F8FAFC] p-3 leading-relaxed text-slate-700">
                          {item.candidateAnswer}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-500">
                          Matched concepts:
                        </span>
                        {item.matchedConcepts.length > 0 ? (
                          item.matchedConcepts.map((kw) => (
                            <span
                              key={kw}
                              className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 font-mono text-[11px] text-[#6D28D9]"
                            >
                              {kw}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-400">None detected</span>
                        )}
                      </div>
                      <p className="rounded-lg border border-[#FBCFE8] bg-[#FDF2F8]/60 px-3 py-2 font-medium text-[#7E1854]">
                        {item.feedbackNote}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
