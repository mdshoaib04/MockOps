import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cloud,
  Cpu,
  FileText,
  Keyboard,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Network,
  Sparkles,
  Timer,
  Upload,
  Volume2,
  VolumeX,
  AlertCircle,
  X,
} from 'lucide-react';
import InterviewerAvatar from '../components/InterviewerAvatar';
import QuickStartGuide from '../components/QuickStartGuide';
import { DIFFICULTY_TIERS, INTERVIEWER_PANEL, getInterviewerById } from '../data/panel';
import { CLOUD_PROVIDERS, CLOUD_PROVIDER_LABELS, TRACK_LABELS } from '../data/tracks';
import type {
  CloudProvider,
  DifficultyTier,
  DomainTrack,
  InterviewConfig,
  InterviewerId,
  PracticeMode,
} from '../types/interview';
import { extractInfraSkills, parseResumePdf } from '../utils/pdfParser';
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
  generateSessionId,
  loadActiveInterviewConfig,
  saveActiveInterviewConfig,
} from '../utils/storage';

const VALID_DOMAINS: DomainTrack[] = ['networking', 'cloud', 'devops', 'full_mix'];
const VALID_PROVIDERS: CloudProvider[] = ['aws', 'azure', 'gcp', 'general'];
const VALID_DIFFICULTIES: DifficultyTier[] = ['beginner', 'easy', 'medium', 'hard'];
const VALID_INTERVIEWERS: InterviewerId[] = [
  'arjun',
  'tanya',
  'samarth',
  'riddhi',
  'vivan',
  'shreya',
];

const QUICK_BACKGROUND_PRESETS = [
  {
    label: 'AWS + Terraform + K8s',
    text: '3 years managing production AWS VPCs, EKS clusters, ALB/Route 53, Terraform modules, GitHub Actions CI/CD, and Prometheus alerting.',
  },
  {
    label: 'Network & Linux Engineer',
    text: 'Network & Systems Engineer working with TCP/IP, BGP peering, subnetting/CIDR planning, iptables, Nginx reverse proxies, DNS, and Linux systemd troubleshooting.',
  },
  {
    label: 'Multi-Cloud DevOps',
    text: 'DevOps engineer across Azure AKS, GCP GKE, Docker multi-stage builds, IAM least-privilege policies, and zero-downtime deployment pipelines.',
  },
];

export default function SetupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Initialize from URL params or previously saved config
  const existingConfig = useMemo(() => loadActiveInterviewConfig(), []);

  const initialDomain = (() => {
    const q = searchParams.get('domain') as DomainTrack | null;
    if (q && VALID_DOMAINS.includes(q)) return q;
    return existingConfig?.domain ?? 'cloud';
  })();

  const initialProvider = (() => {
    const q = searchParams.get('provider') as CloudProvider | null;
    if (q && VALID_PROVIDERS.includes(q)) return q;
    return existingConfig?.cloudProvider ?? 'aws';
  })();

  const initialInterviewer = (() => {
    const q = searchParams.get('interviewer') as InterviewerId | null;
    if (q && VALID_INTERVIEWERS.includes(q)) return q;
    return existingConfig?.interviewerId ?? 'riddhi';
  })();

  const initialDifficulty = (() => {
    const q = searchParams.get('difficulty') as DifficultyTier | null;
    if (q && VALID_DIFFICULTIES.includes(q)) return q;
    const matchedInterviewer = getInterviewerById(initialInterviewer);
    return matchedInterviewer.tier;
  })();

  // Step 1: Mode
  const initialMode = (() => {
    const q = searchParams.get('mode');
    if (q === 'mock' || q === 'study') return q;
    return existingConfig?.mode ?? 'mock';
  })();
  const preferredScenarioId = searchParams.get('scenario') || undefined;
  const [mode, setMode] = useState<PracticeMode>(initialMode);

  // Step 2: Domain & Cloud Provider
  const [domain, setDomain] = useState<DomainTrack>(initialDomain);
  const [cloudProvider, setCloudProvider] = useState<CloudProvider>(initialProvider);

  // Step 3: Difficulty & Interviewer
  const [difficulty, setDifficulty] = useState<DifficultyTier>(initialDifficulty);
  const [interviewerId, setInterviewerId] = useState<InterviewerId>(initialInterviewer);

  // Step 4A: Resume / Background
  const [resumeSource, setResumeSource] = useState<'pdf' | 'manual' | 'none'>(
    existingConfig?.resume.source ?? 'none'
  );
  const [pdfFileName, setPdfFileName] = useState<string | undefined>(
    existingConfig?.resume.fileName
  );
  const [pdfPageCount, setPdfPageCount] = useState<number | null>(null);
  const [resumeText, setResumeText] = useState<string>(
    existingConfig?.resume.rawText ?? ''
  );
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 4B: Voice & Mic Check
  const ttsSupported = isSpeechSynthesisSupported();
  const sttSupported = isSpeechRecognitionSupported();
  const [rankedVoices, setRankedVoices] = useState<RankedVoiceOption[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>(
    existingConfig?.voice.selectedVoiceURI ?? ''
  );
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(
    existingConfig?.voice.ttsEnabled ?? ttsSupported
  );
  const [speechRate, setSpeechRate] = useState<number>(
    existingConfig?.voice.speechRate ?? 0.98
  );
  const [isSpeakingTest, setIsSpeakingTest] = useState(false);

  const [inputMode, setInputMode] = useState<'voice' | 'text'>(
    sttSupported ? existingConfig?.voice.inputMode ?? 'voice' : 'text'
  );
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [micVerified, setMicVerified] = useState<boolean>(
    existingConfig?.voice.micVerified ?? false
  );
  const [micTranscript, setMicTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const selectedInterviewer = getInterviewerById(interviewerId);
  const showCloudProviderSelector = domain === 'cloud' || domain === 'full_mix';
  const detectedSkills = useMemo(() => extractInfraSkills(resumeText), [resumeText]);

  // Load browser SpeechSynthesis voices
  useEffect(() => {
    if (!ttsSupported) return;

    const refreshVoices = () => {
      setRankedVoices(getRankedVoices());
    };

    refreshVoices();
    window.speechSynthesis.onvoiceschanged = refreshVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      stopSpeaking();
      recognitionRef.current?.abort();
    };
  }, [ttsSupported]);

  const handleSelectDifficulty = (tier: DifficultyTier) => {
    setDifficulty(tier);
    if (tier === 'beginner') {
      // Pair beginners automatically with patient warm-up interviewers
      const current = getInterviewerById(interviewerId);
      if (current.tier !== 'easy') {
        setInterviewerId('arjun');
      }
      return;
    }
    const current = getInterviewerById(interviewerId);
    if (current.tier !== tier) {
      const firstInTier = INTERVIEWER_PANEL.find((p) => p.tier === tier);
      if (firstInTier) {
        setInterviewerId(firstInTier.id);
      }
    }
  };

  const handleSelectInterviewer = (id: InterviewerId) => {
    setInterviewerId(id);
    const persona = getInterviewerById(id);
    if (!(difficulty === 'beginner' && persona.tier === 'easy')) {
      setDifficulty(persona.tier);
    }
  };

  const handlePdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setPdfError(null);
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setPdfError('Please choose a valid .pdf file, or paste your skills below.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setPdfError('PDF exceeds 10 MB. Try a smaller resume PDF or paste text directly.');
      return;
    }

    setPdfLoading(true);
    try {
      const result = await parseResumePdf(file);
      if (!result.text) {
        setPdfError(
          'No selectable text found in this PDF (it may be a scanned image). Please paste your skills & projects below.'
        );
      } else {
        setResumeText(result.text.slice(0, 8000));
        setPdfFileName(file.name);
        setPdfPageCount(result.pageCount);
        setResumeSource('pdf');
      }
    } catch {
      setPdfError(
        'Could not parse this PDF locally. You can still paste your resume text or key projects below.'
      );
    } finally {
      setPdfLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleClearResume = () => {
    setResumeText('');
    setPdfFileName(undefined);
    setPdfPageCount(null);
    setResumeSource('none');
    setPdfError(null);
  };

  const handleTestVoice = () => {
    if (!ttsSupported) return;

    if (isSpeakingTest) {
      stopSpeaking();
      setIsSpeakingTest(false);
      return;
    }

    setIsSpeakingTest(true);
    speakText(selectedInterviewer.voiceGreeting, {
      voiceURI: selectedVoiceURI || null,
      preference: selectedInterviewer.voicePreference,
      rateOverride: speechRate,
      onEnd: () => setIsSpeakingTest(false),
      onError: () => setIsSpeakingTest(false),
    });
  };

  const handleToggleMicCheck = () => {
    if (!sttSupported) {
      setInputMode('text');
      return;
    }

    if (isListeningMic) {
      recognitionRef.current?.stop();
      setIsListeningMic(false);
      return;
    }

    setMicError(null);
    setMicTranscript('');
    const recognition = createSpeechRecognition();
    if (!recognition) {
      setMicError('Speech recognition is unavailable in this browser. Switched to typing mode.');
      setInputMode('text');
      return;
    }

    recognitionRef.current = recognition;
    recognition.onstart = () => {
      setIsListeningMic(true);
    };
    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i += 1) {
        combined += event.results[i][0].transcript;
      }
      setMicTranscript(combined.trim());
      if (combined.trim().length > 2) {
        setMicVerified(true);
      }
    };
    recognition.onerror = (event) => {
      setIsListeningMic(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicError(
          'Microphone permission was denied. You can allow mic access in browser settings or continue in Text-only fallback mode.'
        );
        setInputMode('text');
      } else if (event.error === 'no-speech') {
        setMicError('No speech detected yet—click Test Microphone again and speak clearly.');
      } else {
        setMicError(`Mic check paused (${event.error}). Text-only fallback is always ready.`);
      }
    };
    recognition.onend = () => {
      setIsListeningMic(false);
    };

    try {
      recognition.start();
    } catch {
      setIsListeningMic(false);
      setMicError('Unable to start microphone right now. Use Text-only fallback mode.');
      setInputMode('text');
    }
  };

  const handleLaunchInterview = () => {
    stopSpeaking();
    recognitionRef.current?.stop();

    const config: InterviewConfig = {
      id: generateSessionId(),
      createdAt: new Date().toISOString(),
      mode,
      domain,
      cloudProvider: showCloudProviderSelector ? cloudProvider : null,
      difficulty,
      interviewerId,
      resume: {
        source: resumeText.trim()
          ? resumeSource === 'pdf'
            ? 'pdf'
            : 'manual'
          : 'none',
        fileName: resumeSource === 'pdf' ? pdfFileName : undefined,
        rawText: resumeText.trim(),
        detectedSkills,
      },
      voice: {
        ttsEnabled: ttsSupported && ttsEnabled,
        selectedVoiceURI: selectedVoiceURI || null,
        speechRate,
        sttSupported,
        micVerified,
        inputMode: sttSupported ? inputMode : 'text',
      },
      preferredScenarioId,
    };

    saveActiveInterviewConfig(config);
    navigate('/interview');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-20 pt-8 sm:pt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3.5 py-1 text-xs font-semibold text-[#7E1854]">
            <Sparkles className="h-3.5 w-3.5 text-[#7E1854]" />
            Session Configuration · Saved Locally in Browser
          </span>
          <h1 className="font-editorial mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Configure your{' '}
            <span className="italic text-[#7E1854]">practice round.</span>
          </h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Pick Beginner (Non-Tech Fresher) or Easy / Medium / Hard, select your
            track and AI interviewer, and run completely free in your browser.
          </p>
        </div>

        {/* Quick Start Guide for First-Time Users */}
        <div className="mt-6">
          <QuickStartGuide compact />
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT 8 COLS: 4-Step Config Form */}
          <div className="space-y-6 lg:col-span-8">
            {/* STEP 1 — MODE */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FDF2F8] font-mono text-xs font-bold text-[#7E1854]">
                  01
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Choose Practice Mode
                  </h2>
                  <p className="text-xs text-slate-500">
                    Timed interview pressure or untimed guided drilling
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode('mock')}
                  className={`cursor-pointer rounded-xl border p-4 text-left transition-all ${
                    mode === 'mock'
                      ? 'border-[#7E1854] bg-[#FDF2F8]/60 ring-2 ring-[#7E1854]/20'
                      : 'border-slate-200 bg-white hover:border-[#FBCFE8] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FDF2F8] text-[#7E1854]">
                      <Timer className="h-4.5 w-4.5" />
                    </span>
                    <span className="rounded-full border border-[#FBCFE8] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#7E1854]">
                      3-Part Timed
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-900">
                    Mock Interview
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Realistic 3-stage round: Intro &amp; Resume Defense → Live Hands-On
                    Lab → Honest Spoken &amp; Written Scorecard.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('study')}
                  className={`cursor-pointer rounded-xl border p-4 text-left transition-all ${
                    mode === 'study'
                      ? 'border-[#7C3AED] bg-[#F5F3FF]/70 ring-2 ring-[#7C3AED]/20'
                      : 'border-slate-200 bg-white hover:border-[#DDD6FE] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F3FF] text-[#7C3AED]">
                      <BookOpen className="h-4.5 w-4.5" />
                    </span>
                    <span className="rounded-full border border-[#DDD6FE] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                      Untimed · Guided
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-900">
                    Study &amp; Drill Mode
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Untimed concept and lab practice with instant guidance, step-by-step
                    references, and retryable checks.
                  </p>
                </button>
              </div>
            </section>

            {/* STEP 2 — DOMAIN & CLOUD PROVIDER */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5F3FF] font-mono text-xs font-bold text-[#7C3AED]">
                  02
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Domain &amp; Cloud Provider
                  </h2>
                  <p className="text-xs text-slate-500">
                    Select one core track or Full Mix across all infrastructure layers
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      id: 'networking',
                      title: 'Networking',
                      subtitle: 'TCP/IP, CIDR, DNS, Routing, Firewalls, LBs',
                      icon: Network,
                    },
                    {
                      id: 'cloud',
                      title: 'Cloud',
                      subtitle: 'VPC/VNet, IAM, Load Balancers, HA & Failover',
                      icon: Cloud,
                    },
                    {
                      id: 'devops',
                      title: 'DevOps',
                      subtitle: 'Linux, Docker, Kubernetes, CI/CD, Terraform, Nginx',
                      icon: Cpu,
                    },
                    {
                      id: 'full_mix',
                      title: 'Full Mix',
                      subtitle: 'End-to-end Networking + Cloud + DevOps scenarios',
                      icon: Layers,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = domain === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDomain(item.id)}
                      className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-left transition-all ${
                        active
                          ? 'border-[#7E1854] bg-[#FDF2F8]/50 ring-2 ring-[#7E1854]/20'
                          : 'border-slate-200 bg-white hover:border-[#FBCFE8] hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          active
                            ? 'bg-[#7E1854] text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                          {item.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Cloud Provider Radio/Pills */}
              {showCloudProviderSelector && (
                <div className="mt-5 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#6D28D9]">
                      Choose Cloud Provider
                    </p>
                    <span className="text-xs text-slate-500">
                      Tailors CLI commands, IAM terms &amp; VPC labs
                    </span>
                  </div>

                  <div
                    className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                    role="radiogroup"
                    aria-label="Cloud provider selection"
                  >
                    {CLOUD_PROVIDERS.map((provider) => {
                      const selected = cloudProvider === provider.id;
                      const label =
                        provider.id === 'aws'
                          ? 'AWS'
                          : provider.id === 'azure'
                          ? 'Azure'
                          : provider.id === 'gcp'
                          ? 'Google Cloud (GCP)'
                          : 'General (Multi-Cloud)';
                      return (
                        <button
                          key={provider.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setCloudProvider(provider.id)}
                          className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-all ${
                            selected
                              ? 'border-[#7C3AED] bg-white ring-2 ring-[#7C3AED]/20'
                              : 'border-slate-200 bg-white/80 hover:border-[#DDD6FE]'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {label}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">
                              {provider.tagline}
                            </p>
                          </div>
                          <span
                            className={`ml-2 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border ${
                              selected
                                ? 'border-[#7C3AED] bg-[#7C3AED]'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {selected && (
                              <span className="h-1.5 w-1.5 rounded-full bg-white" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* STEP 3 — DIFFICULTY & INTERVIEWER */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FDF2F8] font-mono text-xs font-bold text-[#7E1854]">
                  03
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Difficulty &amp; AI Interviewer
                  </h2>
                  <p className="text-xs text-slate-500">
                    Choose Beginner (Non-Tech Fresher) or Easy / Medium / Hard, plus your panelist
                  </p>
                </div>
              </div>

              {/* Difficulty Tier Selector (4 levels including Beginner) */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {DIFFICULTY_TIERS.map((tier) => {
                  const active = difficulty === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => handleSelectDifficulty(tier.id)}
                      className={`cursor-pointer rounded-xl border p-3.5 text-left transition-all ${
                        active
                          ? 'border-[#7E1854] bg-[#FDF2F8]/55 ring-2 ring-[#7E1854]/20'
                          : 'border-slate-200 bg-white hover:border-[#FBCFE8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                          <span className={`h-2.5 w-2.5 rounded-full ${tier.dotColor}`} />
                          {tier.label}
                        </span>
                        {tier.id === 'beginner' && (
                          <span className="rounded-full border border-[#FBCFE8] bg-white px-2 py-0.5 text-[10px] font-bold text-[#7E1854]">
                            Learn First
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                        {tier.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* 6-Interviewer Grid */}
              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Select Your Interviewer (6 Panelists)
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {INTERVIEWER_PANEL.map((person) => {
                    const selected = interviewerId === person.id;
                    const matchesTier =
                      person.tier === difficulty ||
                      (difficulty === 'beginner' && person.tier === 'easy');
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => handleSelectInterviewer(person.id)}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                          selected
                            ? 'border-[#7E1854] bg-[#FDF2F8]/50 ring-2 ring-[#7E1854]/20'
                            : matchesTier
                            ? 'border-slate-200 bg-white hover:border-[#FBCFE8]'
                            : 'border-slate-200/70 bg-slate-50/50 opacity-85 hover:opacity-100'
                        }`}
                      >
                        <InterviewerAvatar
                          interviewerId={person.id}
                          name={person.name}
                          src={person.avatarSrc}
                          size="sm"
                          className="shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-slate-900">
                              {person.name}
                            </p>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${person.badgeClass}`}
                            >
                              {person.tierLabel}
                            </span>
                          </div>
                          <p className="text-[11px] font-medium text-slate-500">
                            {person.role}
                          </p>
                          <p className="mt-1 text-xs leading-snug text-slate-600">
                            {person.tagline}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* STEP 4 — RESUME / BACKGROUND & MIC / VOICE CHECK */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5F3FF] font-mono text-xs font-bold text-[#7C3AED]">
                  04
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Resume Context &amp; Voice / Mic Check
                  </h2>
                  <p className="text-xs text-slate-500">
                    Parsed 100% locally via pdfjs-dist &amp; tested with native Web Speech
                    APIs
                  </p>
                </div>
              </div>

              {/* 4A: Resume Upload / Paste */}
              <div className="mt-5 rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Resume or Background (Optional)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Used to personalize Stage 1 questions—never uploaded to any server.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handlePdfUpload}
                      className="hidden"
                      id="resume-pdf-upload"
                    />
                    <label
                      htmlFor="resume-pdf-upload"
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-[#7E1854] hover:text-[#7E1854]"
                    >
                      {pdfLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {pdfLoading ? 'Parsing PDF...' : 'Upload PDF Resume'}
                    </label>
                    {resumeText && (
                      <button
                        type="button"
                        onClick={handleClearResume}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 hover:text-rose-600"
                        title="Clear resume text"
                      >
                        <X className="h-3.5 w-3.5" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {pdfFileName && resumeSource === 'pdf' && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-2 text-xs font-medium text-[#6D28D9]">
                    <FileText className="h-4 w-4 shrink-0 text-[#7C3AED]" />
                    <span>
                      Parsed locally: <strong>{pdfFileName}</strong>
                      {pdfPageCount ? ` (${pdfPageCount} page${pdfPageCount > 1 ? 's' : ''})` : ''}
                    </span>
                  </div>
                )}

                {pdfError && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{pdfError}</span>
                  </div>
                )}

                <textarea
                  value={resumeText}
                  onChange={(e) => {
                    setResumeText(e.target.value);
                    setResumeSource(e.target.value.trim() ? 'manual' : 'none');
                  }}
                  rows={4}
                  placeholder="Paste your key projects, infrastructure stack, cloud migrations, or target role (optional for Beginner Freshers)..."
                  className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-[#7E1854] focus:outline-none focus:ring-2 focus:ring-[#7E1854]/15 sm:text-sm"
                />

                {/* Quick Presets */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-slate-400">
                    Quick fill:
                  </span>
                  {QUICK_BACKGROUND_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setResumeText(preset.text);
                        setResumeSource('manual');
                        setPdfFileName(undefined);
                        setPdfError(null);
                      }}
                      className="cursor-pointer rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-[#FBCFE8] hover:text-[#7E1854]"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                {/* Auto-detected Skills */}
                {detectedSkills.length > 0 && (
                  <div className="mt-3.5 border-t border-slate-200/80 pt-3">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Detected Infrastructure Skills ({detectedSkills.length}):
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {detectedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#7E1854]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 4B: Voice & Mic Check */}
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Speaker / TTS Check */}
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Volume2 className="h-4 w-4 text-[#7E1854]" />
                      <h3 className="text-sm font-bold text-slate-900">
                        Interviewer Voice (TTS)
                      </h3>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                      <input
                        type="checkbox"
                        checked={ttsEnabled && ttsSupported}
                        disabled={!ttsSupported}
                        onChange={(e) => setTtsEnabled(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 accent-[#7E1854]"
                      />
                      Enabled
                    </label>
                  </div>

                  {ttsSupported ? (
                    <>
                      <div className="mt-3 space-y-2.5">
                        <div>
                          <label
                            htmlFor="voice-select"
                            className="block text-[11px] font-semibold text-slate-500"
                          >
                            Browser Voice
                          </label>
                          <select
                            id="voice-select"
                            value={selectedVoiceURI}
                            onChange={(e) => setSelectedVoiceURI(e.target.value)}
                            disabled={!ttsEnabled}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#7E1854] focus:outline-none disabled:opacity-50"
                          >
                            <option value="">
                              Auto-match best natural voice for {selectedInterviewer.name}
                            </option>
                            {rankedVoices.map((opt) => (
                              <option key={opt.voice.voiceURI} value={opt.voice.voiceURI}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                            Voices come from your OS/browser locally (zero paid APIs). Pick any{' '}
                            <span className="font-semibold text-slate-700">Natural</span> or{' '}
                            <span className="font-semibold text-slate-700">Enhanced</span> voice for the clearest tone.
                          </p>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-slate-500">
                              Speaking Speed
                            </span>
                            <span className="font-mono font-semibold text-slate-700">
                              {speechRate.toFixed(2)}x
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.85}
                            max={1.2}
                            step={0.05}
                            value={speechRate}
                            disabled={!ttsEnabled}
                            onChange={(e) => setSpeechRate(Number(e.target.value))}
                            className="mt-1 w-full accent-[#7E1854]"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!ttsEnabled}
                        onClick={handleTestVoice}
                        className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#FBCFE8] bg-white px-3 py-2 text-xs font-semibold text-[#7E1854] transition-colors hover:bg-[#FDF2F8] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSpeakingTest ? (
                          <>
                            <VolumeX className="h-3.5 w-3.5 text-rose-500" />
                            Stop Preview
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5 text-[#7E1854]" />
                            Test {selectedInterviewer.name}&apos;s Voice
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
                      Browser speech synthesis is unavailable here. Questions will render
                      clearly as on-screen text transcripts.
                    </p>
                  )}
                </div>

                {/* Mic / SpeechRecognition Check */}
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Mic className="h-4 w-4 text-[#7C3AED]" />
                      <h3 className="text-sm font-bold text-slate-900">
                        Your Microphone (STT)
                      </h3>
                    </div>
                    {micVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified
                      </span>
                    ) : !sttSupported ? (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                        Text Fallback
                      </span>
                    ) : null}
                  </div>

                  {/* Input Mode Toggle */}
                  <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-full border border-slate-200 bg-white p-1">
                    <button
                      type="button"
                      disabled={!sttSupported}
                      onClick={() => setInputMode('voice')}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        inputMode === 'voice' && sttSupported
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Mic className="h-3.5 w-3.5" />
                      Voice + Text
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        recognitionRef.current?.stop();
                        setIsListeningMic(false);
                        setInputMode('text');
                      }}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold transition-colors ${
                        inputMode === 'text' || !sttSupported
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Keyboard className="h-3.5 w-3.5" />
                      Typing Only
                    </button>
                  </div>

                  {sttSupported && inputMode === 'voice' ? (
                    <>
                      <button
                        type="button"
                        onClick={handleToggleMicCheck}
                        className={`mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${
                          isListeningMic
                            ? 'border-rose-300 bg-rose-50 text-rose-700'
                            : 'border-[#DDD6FE] bg-white text-[#6D28D9] hover:bg-[#F5F3FF]'
                        }`}
                      >
                        {isListeningMic ? (
                          <>
                            <MicOff className="h-3.5 w-3.5 animate-pulse" />
                            Listening... Click to Stop
                          </>
                        ) : (
                          <>
                            <Mic className="h-3.5 w-3.5 text-[#7C3AED]" />
                            Test Microphone Live
                          </>
                        )}
                      </button>

                      <div className="mt-2.5 min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
                        {micTranscript ? (
                          <span>
                            <strong className="text-[#7E1854]">Heard:</strong>{' '}
                            &ldquo;{micTranscript}&rdquo;
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Say: &ldquo;Checking VPC route table and DNS resolution.&rdquo;
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600">
                      <p className="font-semibold text-slate-800">
                        Keyboard fallback active
                      </p>
                      <p className="mt-1">
                        {!sttSupported
                          ? 'Your current browser does not expose SpeechRecognition (Chrome & Edge support it best). You can answer every spoken question seamlessly by typing.'
                          : 'No mic needed—answer every round prompt and lab check using your keyboard.'}
                      </p>
                    </div>
                  )}

                  {micError && (
                    <p className="mt-2 text-[11px] leading-snug text-amber-700">
                      {micError}
                    </p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT 4 COLS: Sticky Session Summary */}
          <aside className="lg:sticky lg:top-24 lg:col-span-4">
            <div className="rounded-2xl border border-[#FBCFE8] bg-white p-6 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Ready-to-Launch Summary
              </p>
              <h3 className="font-editorial mt-1.5 text-xl font-semibold text-slate-900">
                {difficulty === 'beginner'
                  ? 'Beginner Fresher Session'
                  : mode === 'mock'
                  ? 'Mock Interview Round'
                  : 'Study & Drill Session'}
              </h3>

              <dl className="mt-5 space-y-3 border-y border-slate-100 py-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Track</dt>
                  <dd className="font-semibold text-slate-900">
                    {TRACK_LABELS[domain]}
                  </dd>
                </div>

                {showCloudProviderSelector && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Cloud Provider</dt>
                    <dd className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 font-semibold text-[#6D28D9]">
                      {CLOUD_PROVIDER_LABELS[cloudProvider]}
                    </dd>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Difficulty</dt>
                  <dd className="font-semibold text-slate-900">
                    {DIFFICULTY_TIERS.find((t) => t.id === difficulty)?.label}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Interviewer</dt>
                  <dd className="font-semibold text-slate-900">
                    {selectedInterviewer.name} ({selectedInterviewer.tierLabel})
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Resume Context</dt>
                  <dd className="font-semibold text-slate-900">
                    {resumeText.trim()
                      ? `${detectedSkills.length || 1} skills/notes loaded`
                      : 'General baseline'}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Input / Voice</dt>
                  <dd className="font-semibold text-slate-900">
                    {inputMode === 'voice' && sttSupported
                      ? 'Voice + Keyboard'
                      : 'Keyboard Fallback'}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#FBCFE8]/70 bg-[#FDF2F8]/50 p-3.5 text-xs text-slate-600">
                <InterviewerAvatar
                  interviewerId={selectedInterviewer.id}
                  name={selectedInterviewer.name}
                  src={selectedInterviewer.avatarSrc}
                  size="sm"
                  isSpeaking={isSpeakingTest}
                  className="shrink-0"
                />
                <div>
                  <p className="font-semibold text-[#7E1854]">
                    {selectedInterviewer.name}&apos;s Opening Style:
                  </p>
                  <p className="mt-1 italic leading-relaxed">
                    &ldquo;{selectedInterviewer.voiceGreeting}&rdquo;
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLaunchInterview}
                className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#7E1854] px-5 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#7E1854]/20 transition-all hover:bg-[#6B1246] active:scale-[0.99]"
              >
                Save &amp; Enter Interview Room
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="mt-3 text-center text-[11px] text-slate-400">
                Saved to localStorage · Zero external API calls
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
