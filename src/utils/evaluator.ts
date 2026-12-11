import type {
  BehavioralTelemetry,
  CommandRecord,
  CompletedSessionRecord,
  HiringVerdict,
  InterviewConfig,
  LabCheckResult,
  LabScenario,
  QuestionEvaluationItem,
  ScorecardDimension,
  TranscriptEntry,
} from '../types/interview';
import type { InterviewQuestionStep } from './interviewerEngine';

export interface EvaluationInput {
  config: InterviewConfig;
  scenario: LabScenario;
  startedAt: string;
  elapsedSeconds: number;
  questions: InterviewQuestionStep[];
  transcript: TranscriptEntry[];
  commandHistory: CommandRecord[];
  labCheckResults: LabCheckResult[];
  finalConfig: string;
  hintsUsed: number;
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function determineVerdict(score: number): HiringVerdict {
  if (score >= 82) return 'Strong Hire';
  if (score >= 70) return 'Hire';
  if (score >= 55) return 'Lean Hire';
  return 'Needs Practice';
}

export function evaluateInterviewSession(
  input: EvaluationInput
): CompletedSessionRecord {
  const {
    config,
    scenario,
    startedAt,
    elapsedSeconds,
    questions,
    transcript,
    commandHistory,
    labCheckResults,
    finalConfig,
    hintsUsed,
  } = input;

  const candidateEntries = transcript.filter((e) => e.sender === 'candidate');

  // Map answers to question steps
  const questionReviews: QuestionEvaluationItem[] = questions.map((q) => {
    const matchingAnswers = candidateEntries.filter((e) => e.questionId === q.id);
    const combinedAnswer = matchingAnswers.map((m) => m.text).join(' ').trim();
    const wordCount = combinedAnswer
      ? combinedAnswer.split(/\s+/).filter(Boolean).length
      : 0;
    const lower = combinedAnswer.toLowerCase();
    const matchedConcepts = q.expectedConcepts.filter((kw) =>
      lower.includes(kw.toLowerCase())
    );

    const hasConcreteDetail =
      /\b(\d{2,5}|\/\d{1,2}|0\.0\.0\.0|10\.|172\.|192\.168|kubectl|iptables|dig|curl|terraform|aws|az|gcloud|systemctl)\b/i.test(
        combinedAnswer
      );
    const hasReasoning =
      /\b(because|trade-?off|rollback|least privilege|blast radius|failover|verify|isolate|first|then)\b/i.test(
        combinedAnswer
      );

    let qScore = 0;
    if (wordCount > 0) {
      const conceptRatio =
        q.expectedConcepts.length > 0
          ? matchedConcepts.length / Math.min(4, q.expectedConcepts.length)
          : 0.5;
      const depthScore =
        wordCount < 12 ? 25 : wordCount < 25 ? 60 : wordCount <= 160 ? 95 : 82;
      qScore = clamp(
        conceptRatio * 55 +
          depthScore * 0.3 +
          (hasConcreteDetail ? 10 : 0) +
          (hasReasoning ? 8 : 0)
      );
    }

    let feedbackNote = 'No spoken or typed answer recorded for this prompt.';
    if (wordCount > 0 && wordCount < 12) {
      feedbackNote = `Answer was very terse (${wordCount} words). Expand with concrete commands, ports, or failure reasoning.`;
    } else if (wordCount >= 12 && matchedConcepts.length >= 2) {
      feedbackNote = `Strong technical grounding—covered ${matchedConcepts
        .slice(0, 3)
        .join(', ')}.`;
    } else if (wordCount >= 12) {
      feedbackNote = `Reasonable explanation length (${wordCount} words), but missed core terminology like ${q.expectedConcepts
        .filter((c) => !matchedConcepts.includes(c))
        .slice(0, 3)
        .join(', ')}.`;
    }

    return {
      id: q.id,
      phase: q.phase,
      prompt: q.prompt,
      candidateAnswer: combinedAnswer || '(No response recorded)',
      wordCount,
      matchedConcepts,
      expectedConcepts: q.expectedConcepts,
      score: qScore,
      feedbackNote,
    };
  });

  // Behavioral telemetry
  const totalAnswers = candidateEntries.length;
  const totalWords = candidateEntries.reduce(
    (sum, item) => sum + (item.wordCount ?? item.text.split(/\s+/).filter(Boolean).length),
    0
  );
  const averageWordsPerAnswer =
    totalAnswers > 0 ? Math.round(totalWords / totalAnswers) : 0;
  const terseAnswerCount = candidateEntries.filter(
    (item) => (item.wordCount ?? item.text.split(/\s+/).filter(Boolean).length) < 12
  ).length;

  const commandsExecuted = commandHistory.length;
  const narratedCommands = commandHistory.filter((c) => c.narratedAroundStep).length;
  const thinkAloudRate =
    commandsExecuted > 0
      ? Math.round((narratedCommands / commandsExecuted) * 100)
      : totalAnswers > 0
      ? 60
      : 0;

  const totalChecks = scenario.labChecks.length;
  const passedChecks = labCheckResults.filter((r) => r.passed).length;

  // Sub-scores
  const answeredQuestions = questionReviews.filter((q) => q.wordCount > 0);
  const conceptScore =
    answeredQuestions.length > 0
      ? clamp(
          questionReviews.reduce((acc, q) => acc + q.score, 0) /
            Math.max(1, questionReviews.length)
        )
      : 20;

  const labRatio = totalChecks > 0 ? passedChecks / totalChecks : 0;
  const inspectionBonus = commandsExecuted >= 2 ? 12 : commandsExecuted === 1 ? 6 : 0;
  const hintPenalty =
    config.mode === 'study' || config.difficulty === 'beginner'
      ? Math.min(4, hintsUsed * 1)
      : config.difficulty === 'hard'
      ? Math.min(20, hintsUsed * 7)
      : Math.min(12, hintsUsed * 4);
  const labScore = clamp(labRatio * 88 + inspectionBonus - hintPenalty);

  const lengthQuality =
    totalAnswers === 0
      ? 20
      : averageWordsPerAnswer < 12
      ? 42
      : averageWordsPerAnswer <= 130
      ? 90
      : 78;
  const tersePenalty = terseAnswerCount * 8;
  const behavioralScore = clamp(
    lengthQuality * 0.55 + thinkAloudRate * 0.45 - tersePenalty
  );

  // Security / Architecture Hygiene score
  const hasDangerousWildcard =
    /"Action":\s*"\*"|"Resource":\s*"\*"|0\.0\.0\.0\/0.*22|encrypt\s*=\s*false|:latest\b/i.test(
      finalConfig
    );
  const architectureScore = clamp(
    conceptScore * 0.5 + labScore * 0.5 - (hasDangerousWildcard ? 15 : 0)
  );

  const overallScore = clamp(
    conceptScore * 0.35 +
      labScore * 0.4 +
      behavioralScore * 0.15 +
      architectureScore * 0.1
  );

  const verdict = determineVerdict(overallScore);

  const dimensions: ScorecardDimension[] = [
    {
      label: 'Spoken Clarity & Concept Depth',
      score: conceptScore,
      maxScore: 100,
      note:
        answeredQuestions.length > 0
          ? `${answeredQuestions.length}/${questionReviews.length} prompts answered (avg ${averageWordsPerAnswer} words).`
          : 'No spoken or typed explanations were captured.',
    },
    {
      label: 'Hands-On Lab & CLI Execution',
      score: labScore,
      maxScore: 100,
      note: `${passedChecks}/${totalChecks} automated lab checks passed across ${commandsExecuted} terminal commands.`,
    },
    {
      label: 'Think-Aloud & Behavioral Signal',
      score: behavioralScore,
      maxScore: 100,
      note: `${thinkAloudRate}% command narration rate · ${hintsUsed} hint${hintsUsed === 1 ? '' : 's'} used.`,
    },
    {
      label: 'Security & Production Hygiene',
      score: architectureScore,
      maxScore: 100,
      note: hasDangerousWildcard
        ? 'Residual insecure wildcard or unpinned setting remains in final config.'
        : 'Clean production posture with zero obvious wildcard regressions.',
    },
  ];

  // Sakshaat-style 3-block honest feedback
  const whatWentWell: string[] = [];
  if (passedChecks === totalChecks && totalChecks > 0) {
    whatWentWell.push(
      `Passed all ${totalChecks}/${totalChecks} automated checks on "${scenario.title}" with verified config and CLI execution.`
    );
  } else if (passedChecks > 0) {
    whatWentWell.push(
      `Verified ${passedChecks}/${totalChecks} acceptance checks in the live sandbox rather than relying on theory alone.`
    );
  }
  if (commandsExecuted >= 2) {
    whatWentWell.push(
      `Used ${commandsExecuted} hands-on diagnostic CLI commands to inspect live state before editing ${scenario.configFilePath}.`
    );
  }
  if (averageWordsPerAnswer >= 18 && terseAnswerCount === 0) {
    whatWentWell.push(
      `Delivered structured explanations averaging ${averageWordsPerAnswer} words per response with solid clarity.`
    );
  }
  if (hintsUsed === 0 && passedChecks > 0) {
    whatWentWell.push(
      'Progressed through debugging independently without relying on hints.'
    );
  }
  if (whatWentWell.length === 0) {
    whatWentWell.push(
      `Completed an end-to-end walkthrough of "${scenario.topicTag}" and established a baseline score to improve from.`
    );
  }

  const whatHeldYouBack: string[] = [];
  const failedChecks = labCheckResults.filter((r) => !r.passed);
  if (failedChecks.length > 0) {
    whatHeldYouBack.push(
      `${failedChecks.length} lab check${failedChecks.length > 1 ? 's' : ''} did not pass—starting with "${failedChecks[0].label}".`
    );
  } else if (labCheckResults.length === 0) {
    whatHeldYouBack.push(
      'Never ran "Run Lab Checks" to verify your config and terminal remediation before ending the round.'
    );
  }
  if (terseAnswerCount > 0 || averageWordsPerAnswer < 12) {
    whatHeldYouBack.push(
      `Detected ${Math.max(terseAnswerCount, 1)} overly terse answer (< 12 words). Real interviewers expect explicit mechanics, ports, CIDRs, and trade-offs.`
    );
  }
  if (commandsExecuted > 0 && thinkAloudRate < 50) {
    whatHeldYouBack.push(
      `Only ${thinkAloudRate}% of your terminal commands were narrated—long silent stretches make it hard for panelists to follow your debugging hypothesis.`
    );
  }
  if (hintsUsed >= 2) {
    whatHeldYouBack.push(
      `Used ${hintsUsed} hints during the lab, which reduced independence signal for ${config.difficulty === 'hard' ? 'Bar-raiser' : 'Real Round'} expectations.`
    );
  }
  if (whatHeldYouBack.length === 0) {
    whatHeldYouBack.push(
      'Push even deeper on multi-AZ edge cases, blast radius, and rollback plans to move cleanly into Strong Hire territory.'
    );
  }

  // Pick single concrete "Fix this first"
  let fixThisFirst: CompletedSessionRecord['fixThisFirst'];
  if (failedChecks.length > 0) {
    fixThisFirst = {
      title: `Close the remaining lab gap on ${scenario.topicTag}`,
      detail: `Re-run "${scenario.title}" and resolve "${failedChecks[0].label}": ${failedChecks[0].message}`,
      actionDrill: `Drill ${scenario.topicTag} in Study Mode until you hit ${totalChecks}/${totalChecks} checks with zero hints.`,
    };
  } else if (totalAnswers === 0 || averageWordsPerAnswer < 14) {
    fixThisFirst = {
      title: 'Eliminate one-line answers by structuring explanations',
      detail:
        'Follow a 3-sentence pattern on every question: (1) root cause / mechanic, (2) exact port, CIDR, or command to verify, and (3) security or rollback trade-off.',
      actionDrill: `Retry ${scenario.topicTag} speaking out loud and target 25–60 words per answer.`,
    };
  } else if (commandsExecuted > 0 && thinkAloudRate < 50) {
    fixThisFirst = {
      title: 'Narrate your hypothesis before running CLI commands',
      detail:
        'State what you expect to see before executing ip/dig/ss/kubectl/aws commands so your interviewer sees deliberate root-cause isolation instead of trial-and-error.',
      actionDrill: `Run one timed Real Round with Riddhi and speak a 1-sentence hypothesis before each command.`,
    };
  } else {
    fixThisFirst = {
      title: 'Lead with security boundaries & failure edge cases',
      detail:
        'Before editing any firewall, IAM policy, or rollout manifest, state least-privilege scope, blast radius, and how you would roll back safely under load.',
      actionDrill: `Step up to a Bar-raiser round with Vivan or Shreya on ${scenario.topicTag}.`,
    };
  }

  const telemetry: BehavioralTelemetry = {
    elapsedSeconds,
    totalAnswers,
    averageWordsPerAnswer,
    terseAnswerCount,
    commandsExecuted,
    thinkAloudRate,
    hintsUsed,
    passedChecks,
    totalChecks,
  };

  return {
    id: config.id,
    config,
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    topicTag: scenario.topicTag,
    startedAt,
    completedAt: new Date().toISOString(),
    verdict,
    overallScore,
    dimensions,
    telemetry,
    whatWentWell,
    whatHeldYouBack,
    fixThisFirst,
    questionReviews,
    labCheckResults,
    commandHistory,
    finalConfig,
    transcript,
  };
}

export const SAMPLE_COMPLETED_SESSION: CompletedSessionRecord = {
  id: 'sample-cloud-round',
  config: {
    id: 'sample-cloud-round',
    createdAt: '2026-12-11T09:15:00.000Z',
    mode: 'mock',
    domain: 'cloud',
    cloudProvider: 'aws',
    difficulty: 'medium',
    interviewerId: 'riddhi',
    resume: {
      source: 'manual',
      rawText: 'AWS VPC, EKS, ALB, Route 53, Terraform, Linux networking.',
      detectedSkills: ['AWS', 'VPC & Subnetting', 'Kubernetes', 'Terraform / IaC'],
    },
    voice: {
      ttsEnabled: true,
      selectedVoiceURI: null,
      speechRate: 1.0,
      sttSupported: true,
      micVerified: true,
      inputMode: 'voice',
    },
  },
  scenarioId: 'aws-alb-nat-route',
  scenarioTitle: 'AWS Private Subnet NAT Gateway Blackhole & ALB Health',
  topicTag: 'AWS VPC Routing & ALB',
  startedAt: '2026-12-11T09:15:00.000Z',
  completedAt: '2026-12-11T09:27:40.000Z',
  verdict: 'Hire',
  overallScore: 72,
  dimensions: [
    {
      label: 'Spoken Clarity & Concept Depth',
      score: 78,
      maxScore: 100,
      note: '4/4 prompts answered (avg 42 words).',
    },
    {
      label: 'Hands-On Lab & CLI Execution',
      score: 74,
      maxScore: 100,
      note: '3/3 automated lab checks passed across 5 terminal commands.',
    },
    {
      label: 'Think-Aloud & Behavioral Signal',
      score: 68,
      maxScore: 100,
      note: '60% command narration rate · 1 hint used.',
    },
    {
      label: 'Security & Production Hygiene',
      score: 66,
      maxScore: 100,
      note: 'Good route isolation; could expand on cross-AZ NAT resilience.',
    },
  ],
  telemetry: {
    elapsedSeconds: 760,
    totalAnswers: 4,
    averageWordsPerAnswer: 42,
    terseAnswerCount: 0,
    commandsExecuted: 5,
    thinkAloudRate: 60,
    hintsUsed: 1,
    passedChecks: 3,
    totalChecks: 3,
  },
  whatWentWell: [
    'Verified private route table state with `aws ec2 describe-route-tables` before editing the JSON manifest.',
    'Narrated NAT Gateway vs Internet Gateway mechanics clearly for private subnets without public IPs.',
    'Passed all 3/3 automated checks including ALB target port 8080 and /healthz path alignment.',
  ],
  whatHeldYouBack: [
    'Did not initially mention single-AZ NAT Gateway failover risk or cross-AZ data transfer costs until prompted.',
    'Went quiet during the second half of editing `/infra/aws-vpc-alb.json` (60% think-aloud rate).',
  ],
  fixThisFirst: {
    title: 'State blast radius & cross-AZ trade-offs before finalizing changes',
    detail:
      'Always state your security boundary, AZ failure impact, and rollback plan out loud before applying firewall, IAM, or route changes—especially on Real Round & Bar-raiser panels.',
    actionDrill:
      'Practice one Bar-raiser round with Vivan or Shreya on AWS VPC & IAM least privilege.',
  },
  questionReviews: [
    {
      id: 'q-intro',
      phase: 'intro',
      prompt:
        'Your resume highlights AWS, VPC & Subnetting, Kubernetes. Walk through one production system and a concrete failure mode you resolved.',
      candidateAnswer:
        'On our EKS platform in AWS, private worker nodes failed image pulls after a route table change pointed 0.0.0.0/0 to an IGW instead of the AZ NAT Gateway. We isolated it using VPC Flow Logs and restored per-AZ NAT routing.',
      wordCount: 39,
      matchedConcepts: ['aws', 'vpc & subnetting', 'availability'],
      expectedConcepts: ['aws', 'vpc & subnetting', 'trade-off', 'rollback'],
      score: 80,
      feedbackNote: 'Strong concrete incident narrative with clear tooling.',
    },
    {
      id: 'q-lab-brief',
      phase: 'lab',
      prompt:
        'Explain how public vs private subnets route through IGW vs NAT Gateway, and fix /infra/aws-vpc-alb.json.',
      candidateAnswer:
        'Private instances lack public IPs, so an Internet Gateway drops their outbound traffic. They must route 0.0.0.0/0 to a NAT Gateway deployed in a public subnet, and the ALB target group must probe /healthz on port 8080.',
      wordCount: 38,
      matchedConcepts: ['nat gateway', 'internet gateway', 'private subnet', 'alb', 'target group'],
      expectedConcepts: ['nat gateway', 'internet gateway', 'private subnet', 'alb', 'target group'],
      score: 88,
      feedbackNote: 'Clear, accurate explanation matching the live config fix.',
    },
  ],
  labCheckResults: [
    {
      id: 'describe-routes',
      label: 'Inspected VPC route tables with AWS CLI',
      passed: true,
      message: 'Verified',
    },
    {
      id: 'fix-nat-target',
      label: 'Pointed private 0.0.0.0/0 route to NAT Gateway nat-08b4c1',
      passed: true,
      message: 'Verified',
    },
    {
      id: 'fix-alb-tg',
      label: 'Configured ALB target group port 8080 and /healthz check',
      passed: true,
      message: 'Verified',
    },
  ],
  commandHistory: [
    {
      id: 'c1',
      command: 'aws ec2 describe-route-tables',
      outputSummary: 'RouteTable: rtb-private-b (0.0.0.0/0 -> igw-01a2b ERROR)',
      timestamp: '2026-12-11T09:18:10.000Z',
      narratedAroundStep: true,
    },
    {
      id: 'c2',
      command: 'cat /infra/aws-vpc-alb.json',
      outputSummary: '{"routeTableId":"rtb-private-b","targetId":"igw-01a2b","port":80}',
      timestamp: '2026-12-11T09:19:02.000Z',
      narratedAroundStep: true,
    },
  ],
  finalConfig: `{
  "privateRouteTable": {
    "routeTableId": "rtb-private-b",
    "destinationCidrBlock": "0.0.0.0/0",
    "targetId": "nat-08b4c1"
  },
  "albTargetGroup": {
    "protocol": "HTTP",
    "port": 8080,
    "healthCheckPath": "/healthz"
  }
}`,
  transcript: [],
};
