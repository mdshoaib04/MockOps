export type PracticeMode = 'mock' | 'study';

export type DomainTrack = 'networking' | 'cloud' | 'devops' | 'full_mix';

export type CloudProvider = 'aws' | 'azure' | 'gcp' | 'general';

export type ScenarioCloudProvider = CloudProvider | 'none';

export type DifficultyTier = 'beginner' | 'easy' | 'medium' | 'hard';

export type InterviewerId =
  | 'arjun'
  | 'tanya'
  | 'samarth'
  | 'riddhi'
  | 'vivan'
  | 'shreya';

export interface InterviewerVoicePreference {
  pitch: number;
  rate: number;
  genderHint: 'male' | 'female';
}

export interface InterviewerPersona {
  id: InterviewerId;
  name: string;
  role: string;
  tier: DifficultyTier;
  tierLabel: 'Warm-up' | 'Real Round' | 'Bar-raiser';
  tagline: string;
  description: string;
  traits: string[];
  samplePrompt: string;
  voiceGreeting: string;
  voicePreference: InterviewerVoicePreference;
  avatarInitials: string;
  avatarSrc: string;
  callSrc: string;
  badgeClass: string;
  avatarBgClass: string;
}

export interface ResumeContext {
  source: 'pdf' | 'manual' | 'none';
  fileName?: string;
  rawText: string;
  detectedSkills: string[];
  targetRole?: string;
}

export interface VoiceCheckConfig {
  ttsEnabled: boolean;
  selectedVoiceURI: string | null;
  speechRate: number;
  sttSupported: boolean;
  micVerified: boolean;
  inputMode: 'voice' | 'text';
}

export interface InterviewConfig {
  id: string;
  createdAt: string;
  mode: PracticeMode;
  domain: DomainTrack;
  cloudProvider: CloudProvider | null;
  difficulty: DifficultyTier;
  interviewerId: InterviewerId;
  resume: ResumeContext;
  voice: VoiceCheckConfig;
  preferredScenarioId?: string;
}

export type InterviewRoundPhase = 'intro' | 'lab' | 'feedback';

export type ConfigLanguage =
  | 'yaml'
  | 'json'
  | 'hcl'
  | 'nginx'
  | 'dockerfile'
  | 'ini'
  | 'conf';

export interface SimulatedNetworkInterface {
  name: string;
  ip: string;
  cidr: string;
  state: 'UP' | 'DOWN';
  mac: string;
}

export interface SimulatedRoute {
  destination: string;
  gateway: string;
  dev: string;
  scope?: string;
  status?: 'active' | 'blackhole';
}

export interface SimulatedFirewallRule {
  chain: string;
  protocol: string;
  port: string;
  source: string;
  target: 'ACCEPT' | 'DROP' | 'REJECT';
  comment?: string;
}

export interface SimulatedContainer {
  id: string;
  name: string;
  image: string;
  status: string;
  ports: string;
  logs: string[];
}

export interface SimulatedPod {
  name: string;
  namespace: string;
  ready: string;
  status: string;
  restarts: number;
  age: string;
  events: string[];
  logs: string[];
}

export interface SimulatedK8sService {
  name: string;
  type: string;
  clusterIp: string;
  ports: string;
  selector: string;
}

export interface SimulatedCloudState {
  awsSecurityGroups?: string;
  awsRouteTables?: string;
  awsIamPolicies?: string;
  awsBucketPolicy?: string;
  azureNsgList?: string;
  azureVnetPeerings?: string;
  azureRbacAssignments?: string;
  gcpFirewallRules?: string;
  gcpSubnets?: string;
  gcpIamBindings?: string;
}

export interface SimulatedEnvironmentState {
  hostname: string;
  cwd: string;
  interfaces: SimulatedNetworkInterface[];
  routes: SimulatedRoute[];
  dnsServers: string[];
  dnsRecords: Record<string, string>;
  listeningPorts: string[];
  firewallRules: SimulatedFirewallRule[];
  containers: SimulatedContainer[];
  pods: SimulatedPod[];
  k8sServices: SimulatedK8sService[];
  systemdServices: Record<
    string,
    { active: string; mainPid: string; summary: string }
  >;
  curlResponses: Record<string, string>;
  pingResponses: Record<string, string>;
  cloud?: SimulatedCloudState;
  customFlags: Record<string, boolean | string>;
}

export interface CommandRecord {
  id: string;
  command: string;
  outputSummary: string;
  timestamp: string;
  narratedAroundStep: boolean;
}

export interface LabVerificationContext {
  commandHistory: CommandRecord[];
  configContent: string;
  simulatedState: SimulatedEnvironmentState;
  virtualFiles: Record<string, string>;
}

export interface LabCheckDefinition {
  id: string;
  label: string;
  failureHint: string;
  verify: (ctx: LabVerificationContext) => boolean;
}

export interface LabCheckResult {
  id: string;
  label: string;
  passed: boolean;
  message: string;
}

export interface SimpleConceptNote {
  title: string;
  analogy: string;
  keyTakeaway: string;
}

export interface LabScenario {
  id: string;
  title: string;
  topicTag: string;
  domain: Exclude<DomainTrack, 'full_mix'>;
  cloudProvider: ScenarioCloudProvider;
  difficulty: DifficultyTier;
  summary: string;
  simpleConceptNote?: SimpleConceptNote;
  acceptanceCriteria: string[];
  promptQuestion: string;
  followUpQuestions: Record<'easy' | 'medium' | 'hard', string[]> & {
    beginner?: string[];
  };
  keyConcepts: string[];
  hints: [string, string, string];
  referenceApproach: string[];
  configFilePath: string;
  configLanguage: ConfigLanguage;
  initialConfig: string;
  virtualFilesystem: Record<string, string>;
  initialState: SimulatedEnvironmentState;
  labChecks: LabCheckDefinition[];
}

export interface TranscriptEntry {
  id: string;
  sender: 'interviewer' | 'candidate' | 'system';
  phase: InterviewRoundPhase;
  text: string;
  timestamp: string;
  questionId?: string;
  inputMethod?: 'voice' | 'text';
  wordCount?: number;
}

export type HiringVerdict =
  | 'Strong Hire'
  | 'Hire'
  | 'Lean Hire'
  | 'Needs Practice';

export interface BehavioralTelemetry {
  elapsedSeconds: number;
  totalAnswers: number;
  averageWordsPerAnswer: number;
  terseAnswerCount: number;
  commandsExecuted: number;
  thinkAloudRate: number;
  hintsUsed: number;
  passedChecks: number;
  totalChecks: number;
}

export interface QuestionEvaluationItem {
  id: string;
  phase: InterviewRoundPhase;
  prompt: string;
  candidateAnswer: string;
  wordCount: number;
  matchedConcepts: string[];
  expectedConcepts: string[];
  score: number;
  feedbackNote: string;
}

export interface ScorecardDimension {
  label: string;
  score: number;
  maxScore: number;
  note: string;
}

export interface SessionScorecard {
  sessionId: string;
  completedAt: string;
  overallScore: number;
  mode: PracticeMode;
  domain: DomainTrack;
  cloudProvider: CloudProvider | null;
  difficulty: DifficultyTier;
  interviewerId: InterviewerId;
  dimensions: ScorecardDimension[];
  whatWentWell: string[];
  whatHeldYouBack: string[];
  fixThisFirst: {
    title: string;
    detail: string;
    actionDrill: string;
  };
}

export interface CompletedSessionRecord {
  id: string;
  config: InterviewConfig;
  scenarioId: string;
  scenarioTitle: string;
  topicTag: string;
  startedAt: string;
  completedAt: string;
  verdict: HiringVerdict;
  overallScore: number;
  dimensions: ScorecardDimension[];
  telemetry: BehavioralTelemetry;
  whatWentWell: string[];
  whatHeldYouBack: string[];
  fixThisFirst: {
    title: string;
    detail: string;
    actionDrill: string;
  };
  questionReviews: QuestionEvaluationItem[];
  labCheckResults: LabCheckResult[];
  commandHistory: CommandRecord[];
  finalConfig: string;
  transcript: TranscriptEntry[];
}

export interface StoredSessionSummary {
  id: string;
  createdAt: string;
  mode: PracticeMode;
  domain: DomainTrack;
  cloudProvider: CloudProvider | null;
  difficulty: DifficultyTier;
  interviewerId: InterviewerId;
  status: 'configured' | 'in_progress' | 'completed';
  overallScore?: number;
  verdict?: HiringVerdict;
  scenarioId?: string;
  scenarioTitle?: string;
  topicTag?: string;
  passedChecks?: number;
  totalChecks?: number;
}
