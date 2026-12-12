import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Lightbulb,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Settings2,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import InterviewerAvatar from '../components/InterviewerAvatar';
import LabWorkspace from '../components/LabWorkspace';
import { getInterviewerById } from '../data/panel';
import {
  getScenariosForConfig,
  selectScenarioForConfig,
} from '../data/scenarios';
import { CLOUD_PROVIDER_LABELS, TRACK_LABELS } from '../data/tracks';
import type {
  CommandRecord,
  InterviewConfig,
  InterviewRoundPhase,
  LabCheckResult,
  LabScenario,
  SimulatedEnvironmentState,
  TranscriptEntry,
} from '../types/interview';
import { evaluateInterviewSession } from '../utils/evaluator';
import {
  buildInterviewScript,
  craftInterviewerResponse,
  craftLabCheckReaction,
} from '../utils/interviewerEngine';
import { runScenarioLabChecks } from '../utils/labEngine';
import {
  createSpeechRecognition,
  getRankedVoices,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
  type RankedVoiceOption,
  type SpeechRecognitionInstance,
} from '../utils/speech';
import {
  loadActiveInterviewConfig,
  saveCompletedSession,
  upsertSessionSummary,
} from '../utils/storage';

function formatElapsed(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function InterviewPage() {
  const navigate = useNavigate();
  const initialConfig = useMemo(() => loadActiveInterviewConfig(), []);

  if (!initialConfig) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] py-16">
        <div className="mx-auto max-w-xl px-4 text-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h1 className="font-editorial text-2xl font-semibold text-slate-900">
              No active practice session found
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Choose your track, cloud provider, interviewer, and optional resume on the
              Setup page to start a live round.
            </p>
            <Link
              to="/setup"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#7E1854] px-6 py-3 text-sm font-semibold text-white hover:bg-[#6B1246]"
            >
              <Settings2 className="h-4 w-4" />
              Configure Practice Session
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <ActiveInterviewRoom config={initialConfig} onComplete={(id) => navigate(`/feedback/${id}`)} />;
}

function ActiveInterviewRoom({
  config,
  onComplete,
}: {
  config: InterviewConfig;
  onComplete: (sessionId: string) => void;
}) {
  const persona = getInterviewerById(config.interviewerId);
  const availableScenarios = useMemo(
    () => getScenariosForConfig(config),
    [config]
  );

  const [scenario, setScenario] = useState<LabScenario>(() =>
    selectScenarioForConfig(config)
  );
  const [startedAt] = useState<string>(() => new Date().toISOString());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const questions = useMemo(
    () => buildInterviewScript(config, scenario),
    [config, scenario]
  );
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const currentQuestion = questions[currentQuestionIdx] ?? questions[0];
  const currentPhase: InterviewRoundPhase = currentQuestion?.phase ?? 'intro';

  // Transcript & voice state
  const [transcript, setTranscript] = useState<TranscriptEntry[]>(() => [
    {
      id: 'init-q0',
      sender: 'interviewer',
      phase: 'intro',
      text: buildInterviewScript(config, selectScenarioForConfig(config))[0].prompt,
      timestamp: new Date().toISOString(),
      questionId: 'q-intro',
    },
  ]);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsMuted, setTtsMuted] = useState(!config.voice.ttsEnabled);
  const [rankedVoices, setRankedVoices] = useState<RankedVoiceOption[]>([]);
  const [activeVoiceURI, setActiveVoiceURI] = useState<string>(
    config.voice.selectedVoiceURI ?? ''
  );
  const [micWarning, setMicWarning] = useState<string | null>(null);

  // Lab & behavioral telemetry state
  const [configContent, setConfigContent] = useState<string>(scenario.initialConfig);
  const [simulatedState, setSimulatedState] = useState<SimulatedEnvironmentState>(
    () => structuredClone(scenario.initialState)
  );
  const [commandHistory, setCommandHistory] = useState<CommandRecord[]>([]);
  const [labCheckResults, setLabCheckResults] = useState<LabCheckResult[]>([]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const lastCandidateActivityRef = useRef<number>(Date.now());

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const sttSupported = isSpeechRecognitionSupported();
  const ttsSupported = isSpeechSynthesisSupported();

  // Mark session in_progress in localStorage
  useEffect(() => {
    upsertSessionSummary({
      id: config.id,
      createdAt: config.createdAt,
      mode: config.mode,
      domain: config.domain,
      cloudProvider: config.cloudProvider,
      difficulty: config.difficulty,
      interviewerId: config.interviewerId,
      status: 'in_progress',
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      topicTag: scenario.topicTag,
    });
  }, [config, scenario.id, scenario.title, scenario.topicTag]);

  // Live timer
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  // Load browser voices for live switching
  useEffect(() => {
    if (!ttsSupported) return;
    const sync = () => setRankedVoices(getRankedVoices());
    sync();
    window.speechSynthesis.onvoiceschanged = sync;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [ttsSupported]);

  // Speak helper
  const speakPrompt = (text: string, overrideVoiceURI?: string) => {
    if (ttsMuted || !ttsSupported) return;
    setIsSpeaking(true);
    speakText(text, {
      voiceURI:
        overrideVoiceURI !== undefined
          ? overrideVoiceURI || null
          : activeVoiceURI || null,
      preference: persona.voicePreference,
      rateOverride: config.voice.speechRate,
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  // Speak opening question on mount & cleanup on unmount
  useEffect(() => {
    if (!ttsMuted && ttsSupported) {
      const opening = questions[0]?.prompt;
      if (opening) {
        const timer = setTimeout(() => speakPrompt(opening), 350);
        return () => {
          clearTimeout(timer);
          stopSpeaking();
          recognitionRef.current?.abort();
        };
      }
    }
    return () => {
      stopSpeaking();
      recognitionRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const appendMessage = (entry: Omit<TranscriptEntry, 'id' | 'timestamp'>) => {
    setTranscript((prev) => [
      ...prev,
      {
        ...entry,
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleSwitchScenario = (nextScenarioId: string) => {
    const found = availableScenarios.find((s) => s.id === nextScenarioId);
    if (!found) return;
    stopSpeaking();
    setScenario(found);
    setConfigContent(found.initialConfig);
    setSimulatedState(structuredClone(found.initialState));
    setCommandHistory([]);
    setLabCheckResults([]);
    setHintsUsed(0);
    setCurrentQuestionIdx(0);
    const nextScript = buildInterviewScript(config, found);
    setTranscript([
      {
        id: `switch_${Date.now()}`,
        sender: 'interviewer',
        phase: 'intro',
        text: nextScript[0].prompt,
        timestamp: new Date().toISOString(),
        questionId: nextScript[0].id,
      },
    ]);
    speakPrompt(nextScript[0].prompt);
  };

  const handleToggleListening = () => {
    if (!sttSupported) {
      setMicWarning(
        'SpeechRecognition is unavailable in this browser. Type your answer below.'
      );
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setInterimTranscript('');
      return;
    }

    stopSpeaking();
    setIsSpeaking(false);
    setMicWarning(null);
    const recognition = createSpeechRecognition();
    if (!recognition) {
      setMicWarning('Could not initialize browser microphone. Use text input below.');
      return;
    }

    recognitionRef.current = recognition;
    recognition.onstart = () => {
      setIsListening(true);
      lastCandidateActivityRef.current = Date.now();
    };
    recognition.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalChunk += `${chunk} `;
        } else {
          interimChunk += chunk;
        }
      }
      if (finalChunk.trim()) {
        setDraftAnswer((prev) =>
          `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${finalChunk.trim()}`
        );
        lastCandidateActivityRef.current = Date.now();
      }
      setInterimTranscript(interimChunk);
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      setInterimTranscript('');
      if (event.error === 'not-allowed') {
        setMicWarning('Microphone permission denied—type your answer cleanly below.');
      } else if (event.error !== 'no-speech') {
        setMicWarning(`Voice input paused (${event.error}). Keyboard input is ready.`);
      }
    };
    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setMicWarning('Unable to start microphone right now. Use text input below.');
    }
  };

  const handleSendAnswer = () => {
    const cleaned = `${draftAnswer} ${interimTranscript}`.trim();
    if (!cleaned) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }
    setInterimTranscript('');
    setDraftAnswer('');
    lastCandidateActivityRef.current = Date.now();

    const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
    appendMessage({
      sender: 'candidate',
      phase: currentPhase,
      text: cleaned,
      questionId: currentQuestion.id,
      inputMethod: isListening ? 'voice' : 'text',
      wordCount,
    });

    const hasNext = currentQuestionIdx < questions.length - 1;
    const reaction = craftInterviewerResponse(
      cleaned,
      currentQuestion,
      config,
      hasNext
    );

    appendMessage({
      sender: 'interviewer',
      phase: currentPhase,
      text: reaction,
      questionId: currentQuestion.id,
    });

    // In mock/study flow, advance automatically if answering the opening intro
    if (currentQuestionIdx === 0 && hasNext) {
      const nextStep = questions[1];
      setCurrentQuestionIdx(1);
      appendMessage({
        sender: 'interviewer',
        phase: nextStep.phase,
        text: nextStep.prompt,
        questionId: nextStep.id,
      });
      speakPrompt(`${reaction} ${nextStep.prompt}`);
    } else {
      speakPrompt(reaction);
    }
  };

  const handleAdvanceQuestion = () => {
    if (currentQuestionIdx >= questions.length - 1) return;
    const nextIdx = currentQuestionIdx + 1;
    const nextStep = questions[nextIdx];
    setCurrentQuestionIdx(nextIdx);
    appendMessage({
      sender: 'interviewer',
      phase: nextStep.phase,
      text: nextStep.prompt,
      questionId: nextStep.id,
    });
    speakPrompt(nextStep.prompt);
  };

  const handleRepeatQuestion = () => {
    if (!currentQuestion) return;
    speakPrompt(currentQuestion.prompt);
  };

  const handleAskHint = () => {
    const maxHints = scenario.hints.length;
    const nextHintIndex = Math.min(hintsUsed, maxHints - 1);
    const hintText = scenario.hints[nextHintIndex];

    if (hintsUsed < maxHints) {
      setHintsUsed((prev) => prev + 1);
    }

    const prefix =
      persona.id === 'vivan' || persona.id === 'shreya'
        ? `Hint ${nextHintIndex + 1}/${maxHints} (noted on your Bar-raiser signal): `
        : `Hint ${nextHintIndex + 1}/${maxHints}: `;

    const message = `${prefix}${hintText}`;
    appendMessage({
      sender: 'interviewer',
      phase: currentPhase,
      text: message,
      questionId: currentQuestion.id,
    });
    speakPrompt(message);
  };

  const handleCommandExecuted = (command: string, outputSummary: string) => {
    const narratedRecently =
      isListening ||
      draftAnswer.trim().length > 8 ||
      Date.now() - lastCandidateActivityRef.current < 45_000;

    setCommandHistory((prev) => [
      ...prev,
      {
        id: `cmd_${Date.now()}_${prev.length}`,
        command,
        outputSummary,
        timestamp: new Date().toISOString(),
        narratedAroundStep: narratedRecently,
      },
    ]);
  };

  const handleRunChecks = () => {
    const results = runScenarioLabChecks(scenario, {
      commandHistory,
      configContent,
      simulatedState,
      virtualFiles: {
        ...scenario.virtualFilesystem,
        [scenario.configFilePath]: configContent,
      },
    });
    setLabCheckResults(results);

    const reaction = craftLabCheckReaction(results, config);
    appendMessage({
      sender: 'interviewer',
      phase: 'lab',
      text: reaction,
      questionId: currentQuestion.id,
    });
    speakPrompt(reaction);
  };

  const handleFinishSession = () => {
    stopSpeaking();
    recognitionRef.current?.stop();

    // Always run a fresh verification pass before generating the scorecard
    const finalResults = runScenarioLabChecks(scenario, {
      commandHistory,
      configContent,
      simulatedState,
      virtualFiles: {
        ...scenario.virtualFilesystem,
        [scenario.configFilePath]: configContent,
      },
    });

    const record = evaluateInterviewSession({
      config: {
        ...config,
        voice: {
          ...config.voice,
          selectedVoiceURI: activeVoiceURI || null,
          ttsEnabled: !ttsMuted && ttsSupported,
        },
      },
      scenario,
      startedAt,
      elapsedSeconds,
      questions,
      transcript,
      commandHistory,
      labCheckResults: finalResults,
      finalConfig: configContent,
      hintsUsed,
    });

    saveCompletedSession(record);
    onComplete(record.id);
  };

  const phases: { id: InterviewRoundPhase; label: string }[] = [
    { id: 'intro', label: '01. Intro & Resume' },
    { id: 'lab', label: '02. Live Lab' },
    { id: 'feedback', label: '03. Wrap-up & Feedback' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-12">
      {/* Top Session Bar */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                config.difficulty === 'beginner'
                  ? 'border-[#FBCFE8] bg-[#FDF2F8] text-[#7E1854]'
                  : config.mode === 'mock'
                  ? 'border-[#FBCFE8] bg-[#FDF2F8] text-[#7E1854]'
                  : 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]'
              }`}
            >
              {config.difficulty === 'beginner'
                ? 'Beginner Fresher'
                : config.mode === 'mock'
                ? 'Mock Interview'
                : 'Study & Drill'}
            </span>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {TRACK_LABELS[config.domain]}
              {config.cloudProvider
                ? ` · ${CLOUD_PROVIDER_LABELS[config.cloudProvider]}`
                : ''}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${persona.badgeClass}`}
            >
              {persona.name} · {persona.tierLabel}
            </span>
          </div>

          {/* Phase progress pills */}
          <div className="hidden items-center gap-1.5 xl:flex">
            {phases.map((p, idx) => {
              const active = p.id === currentPhase;
              const completed =
                (currentPhase === 'lab' && idx === 0) ||
                (currentPhase === 'feedback' && idx < 2);
              return (
                <div key={p.id} className="flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      active
                        ? 'bg-[#7E1854] text-white'
                        : completed
                        ? 'bg-[#F5F3FF] text-[#6D28D9]'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                    {p.label}
                  </span>
                  {idx < phases.length - 1 && (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Elapsed Timer & End Button */}
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#FAF9F6] px-3.5 py-1.5 font-mono text-xs font-bold text-slate-700">
              <Clock className="h-3.5 w-3.5 text-[#7E1854]" />
              {formatElapsed(elapsedSeconds)}
            </span>
            <button
              type="button"
              onClick={handleFinishSession}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <Flag className="h-3.5 w-3.5 text-purple-300" />
              End &amp; Generate Scorecard
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mx-auto mt-5 grid max-w-[1440px] grid-cols-1 gap-5 px-4 sm:px-6 lg:grid-cols-12">
        {/* LEFT PANE (5 cols): Sakshaat-Style Live Call Frame, Voice Controls & Transcript */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-5">
          {/* Live Meeting Video Call Stage (16:9 Webcam Framing) */}
          <div className="border-b border-slate-100 bg-gradient-to-b from-[#FDF2F8]/50 to-white p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-stretch">
              {/* Prominent 16:9 Interviewer Video Call Tile */}
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-900 sm:col-span-8">
                <InterviewerAvatar
                  key={persona.id}
                  interviewerId={persona.id}
                  name={persona.name}
                  src={persona.callSrc}
                  size="call"
                  isSpeaking={isSpeaking}
                />

                {/* Subtle bottom gradient only at the very bottom edge for crisp corner label */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-950/65 to-transparent" />

                {/* Top-right Speaking Voice Wave / Calm Status Badge */}
                <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                  {isSpeaking ? (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/92 px-2.5 py-1 text-[10px] font-semibold text-[#7E1854] shadow-xs backdrop-blur-xs"
                      aria-label="Interviewer speaking"
                    >
                      <span className="flex h-3 items-center gap-0.5">
                        <span className="animate-wave-1 h-2.5 w-0.5 rounded-full bg-[#7E1854]" />
                        <span className="animate-wave-2 h-3 w-0.5 rounded-full bg-[#7C3AED]" />
                        <span className="animate-wave-3 h-2 w-0.5 rounded-full bg-[#7E1854]" />
                      </span>
                      Speaking
                    </span>
                  ) : (
                    <span className="rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-semibold text-slate-600 backdrop-blur-xs">
                      Listening
                    </span>
                  )}

                  {ttsSupported && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!ttsMuted) {
                          stopSpeaking();
                          setIsSpeaking(false);
                        }
                        setTtsMuted((prev) => !prev);
                      }}
                      title={
                        ttsMuted
                          ? 'Unmute interviewer voice'
                          : 'Mute interviewer voice'
                      }
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-xs backdrop-blur-xs hover:bg-white"
                    >
                      {ttsMuted ? (
                        <VolumeX className="h-3.5 w-3.5 text-rose-500" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 text-[#7E1854]" />
                      )}
                    </button>
                  )}
                </div>

                {/* Compact Google-Meet-style Bottom-Left Corner Tag (never blocks face/chin) */}
                <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5 rounded-full bg-slate-950/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  <span>{persona.name}</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-[10px] font-medium text-[#F9A8D4]">
                    {persona.tierLabel}
                  </span>
                </div>
              </div>

              {/* Candidate ("You") Tile */}
              <div
                className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-all sm:col-span-4 ${
                  isListening
                    ? 'border-[#7C3AED] bg-[#F5F3FF]/70 ring-2 ring-[#7C3AED]/20'
                    : 'border-slate-200/80 bg-[#FAF9F6]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DDD6FE] bg-white text-xs font-bold text-[#6D28D9]">
                    YOU
                  </span>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isListening ? 'bg-[#7C3AED] animate-pulse' : 'bg-slate-300'
                    }`}
                  />
                </div>
                <div className="mt-2">
                  <p className="text-xs font-bold text-slate-900">You</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {isListening
                      ? 'Speaking live...'
                      : sttSupported
                      ? 'Mic & Keyboard ready'
                      : 'Keyboard mode'}
                  </p>
                </div>
                <div className="mt-2 border-t border-slate-200/70 pt-2">
                  <p className="truncate text-[10px] font-semibold text-slate-700">
                    {persona.role}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-[#7E1854]">
                    {persona.tagline}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Live Browser Voice Picker Bar */}
          {ttsSupported && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#F8FAFC]/80 px-4 py-2 text-[11px]">
              <label
                htmlFor="live-voice-select"
                className="font-medium text-slate-500"
              >
                Local voice:
              </label>
              <select
                id="live-voice-select"
                value={activeVoiceURI}
                onChange={(e) => {
                  const nextUri = e.target.value;
                  setActiveVoiceURI(nextUri);
                  if (!ttsMuted) {
                    speakPrompt(
                      `Voice updated. I am ${persona.name}, ready when you are.`,
                      nextUri
                    );
                  }
                }}
                className="max-w-[240px] flex-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-700 focus:border-[#7E1854] focus:outline-none"
              >
                <option value="">Auto-select best natural voice</option>
                {rankedVoices.map((opt) => (
                  <option key={opt.voice.voiceURI} value={opt.voice.voiceURI}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Resume skill awareness pill bar */}
          {config.resume.detectedSkills.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-[#F8FAFC]/70 px-4 py-2 text-[11px]">
              <span className="font-semibold text-slate-500">Resume focus:</span>
              {config.resume.detectedSkills.slice(0, 5).map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-[#FBCFE8] bg-white px-2.5 py-0.5 font-medium text-[#7E1854]"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}

          {/* Transcript Feed */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4" style={{ maxHeight: '460px', minHeight: '320px' }}>
            {transcript.map((entry) => {
              const isCandidate = entry.sender === 'candidate';
              return (
                <div
                  key={entry.id}
                  className={`flex ${isCandidate ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px] ${
                      isCandidate
                        ? 'bg-[#7E1854] text-white'
                        : 'border border-slate-200 bg-[#FAF9F6] text-slate-800'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3 text-[10px] font-semibold opacity-75">
                      <span>{isCandidate ? 'You' : persona.name}</span>
                      <span>
                        {entry.phase === 'intro'
                          ? 'Intro'
                          : entry.phase === 'lab'
                          ? 'Lab'
                          : 'Wrap-up'}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap">{entry.text}</p>
                  </div>
                </div>
              );
            })}
            <div ref={transcriptEndRef} />
          </div>

          {/* Action Helpers Row */}
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-[#FAF9F6] px-4 py-2.5">
            <button
              type="button"
              onClick={handleAskHint}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              Ask Hint ({hintsUsed}/{scenario.hints.length})
            </button>
            <button
              type="button"
              onClick={handleRepeatQuestion}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Repeat Question
            </button>
            {currentQuestionIdx < questions.length - 1 && (
              <button
                type="button"
                onClick={handleAdvanceQuestion}
                className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-1.5 text-xs font-semibold text-[#6D28D9] hover:bg-[#EDE9FE]"
              >
                Next Question ({currentQuestionIdx + 1}/{questions.length})
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Voice + Text Composer */}
          <div className="border-t border-slate-200 p-4">
            {interimTranscript && (
              <div className="mb-2 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-1.5 text-xs italic text-[#6D28D9]">
                Listening: &ldquo;{interimTranscript}&rdquo;
              </div>
            )}

            {micWarning && (
              <p className="mb-2 text-[11px] font-medium text-amber-700">
                {micWarning}
              </p>
            )}

            <textarea
              value={draftAnswer}
              onChange={(e) => {
                setDraftAnswer(e.target.value);
                lastCandidateActivityRef.current = Date.now();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendAnswer();
                }
              }}
              rows={3}
              placeholder="Speak with your mic or type your answer (press Enter to send, Shift+Enter for new line)..."
              className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] p-3 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-[#7E1854] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7E1854]/15 sm:text-sm"
            />

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleToggleListening}
                disabled={!sttSupported}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  isListening
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : 'border-[#DDD6FE] bg-white text-[#6D28D9] hover:bg-[#F5F3FF]'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-3.5 w-3.5 animate-pulse" />
                    Stop Speaking
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5 text-[#7C3AED]" />
                    {sttSupported ? 'Start Speaking' : 'Mic Unavailable'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSendAnswer}
                disabled={!draftAnswer.trim() && !interimTranscript.trim()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#7E1854] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#6B1246] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Send Answer
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT PANE (7 cols): Hands-On Lab Workspace */}
        <section className="lg:col-span-7">
          <LabWorkspace
            scenario={scenario}
            mode={config.mode}
            configContent={configContent}
            onConfigChange={setConfigContent}
            simulatedState={simulatedState}
            onStateChange={setSimulatedState}
            onCommandExecuted={handleCommandExecuted}
            labCheckResults={labCheckResults}
            onRunChecks={handleRunChecks}
            availableScenarios={availableScenarios}
            onSwitchScenario={handleSwitchScenario}
          />
        </section>
      </div>
    </div>
  );
}
