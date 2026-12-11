import { getInterviewerById } from '../data/panel';
import { getPersonaFollowUps } from '../data/scenarios';
import { CLOUD_PROVIDER_LABELS, TRACK_LABELS } from '../data/tracks';
import type {
  InterviewConfig,
  InterviewRoundPhase,
  LabCheckResult,
  LabScenario,
} from '../types/interview';

export interface InterviewQuestionStep {
  id: string;
  phase: InterviewRoundPhase;
  prompt: string;
  expectedConcepts: string[];
}

function buildResumeDefenseQuestion(config: InterviewConfig): {
  prompt: string;
  concepts: string[];
} {
  const skills = config.resume.detectedSkills;
  const persona = getInterviewerById(config.interviewerId);
  const topSkills = skills.slice(0, 3);

  if (topSkills.length > 0) {
    const skillList = topSkills.join(', ');
    if (persona.tier === 'easy') {
      return {
        prompt: `I noticed ${skillList} in your background. Walk me through one recent infrastructure project or incident where you worked with ${topSkills[0]}—what was the setup, and what did you personally own?`,
        concepts: [
          ...topSkills.map((s) => s.toLowerCase()),
          'architecture',
          'production',
          'troubleshoot',
          'monitoring',
          'deployment',
        ],
      };
    }
    if (persona.tier === 'medium') {
      return {
        prompt: `Your resume highlights ${skillList}. Skip high-level summaries—pick one production system using ${topSkills[0]} and give me the exact architecture, traffic path, failure mode you hit, and concrete metrics or trade-offs.`,
        concepts: [
          ...topSkills.map((s) => s.toLowerCase()),
          'trade-off',
          'latency',
          'availability',
          'rollback',
          'subnet',
          'security',
        ],
      };
    }
    return {
      prompt: `Before we touch the lab, defend ${skillList} from your background under bar-raiser scrutiny: describe your hardest outage or security boundary involving ${topSkills[0]}, what your first hypothesis missed, and how you prevented recurrence.`,
      concepts: [
        ...topSkills.map((s) => s.toLowerCase()),
        'blast radius',
        'security',
        'least privilege',
        'root cause',
        'failover',
        'rollback',
      ],
    };
  }

  if (config.difficulty === 'beginner') {
    const trackName = TRACK_LABELS[config.domain];
    return {
      prompt: `No technical jargon required here—tell me in 2 or 3 everyday sentences what got you interested in learning ${trackName}, and how comfortable you feel using a computer terminal today.`,
      concepts: [
        'learn',
        'computer',
        'network',
        'cloud',
        'server',
        'website',
        'terminal',
        'beginner',
        'project',
      ],
    };
  }

  const trackName = TRACK_LABELS[config.domain];
  const cloudBit = config.cloudProvider
    ? ` with ${CLOUD_PROVIDER_LABELS[config.cloudProvider]}`
    : '';

  return {
    prompt: `Give me a concise 60-second introduction of your hands-on experience in ${trackName}${cloudBit}, focusing on one production troubleshooting or design decision you owned end to end.`,
    concepts: [
      'production',
      'architecture',
      'network',
      'cloud',
      'linux',
      'security',
      'troubleshoot',
      'availability',
    ],
  };
}

export function buildInterviewScript(
  config: InterviewConfig,
  scenario: LabScenario
): InterviewQuestionStep[] {
  const persona = getInterviewerById(config.interviewerId);
  const resumeQ = buildResumeDefenseQuestion(config);
  const followUps = getPersonaFollowUps(
    scenario,
    config.interviewerId,
    config.difficulty
  );

  const greetingLead =
    config.difficulty === 'beginner'
      ? `Welcome! I'm ${persona.name}. You chose Beginner Fresher mode—zero pressure and no trick questions. Read the Simple Concept Note on the right first, then answer in your own plain words.`
      : config.mode === 'study'
      ? `Hi, I'm ${persona.name} (${persona.role}). We're in untimed Study & Drill mode, so take your time and ask for hints anytime.`
      : persona.voiceGreeting;

  const steps: InterviewQuestionStep[] = [
    {
      id: 'q-intro',
      phase: 'intro',
      prompt: `${greetingLead} ${resumeQ.prompt}`,
      expectedConcepts: resumeQ.concepts,
    },
    {
      id: 'q-lab-brief',
      phase: 'lab',
      prompt: `Let's move into Stage 2 — Live Hands-On Lab: "${scenario.title}". ${scenario.promptQuestion} Think out loud as you inspect the terminal and edit ${scenario.configFilePath}.`,
      expectedConcepts: scenario.keyConcepts,
    },
  ];

  followUps.slice(0, 2).forEach((fq, idx) => {
    steps.push({
      id: `q-followup-${idx + 1}`,
      phase: idx === 0 ? 'lab' : 'feedback',
      prompt: fq,
      expectedConcepts: scenario.keyConcepts,
    });
  });

  return steps;
}

export function craftInterviewerResponse(
  answer: string,
  step: InterviewQuestionStep,
  config: InterviewConfig,
  hasNextStep: boolean
): string {
  const persona = getInterviewerById(config.interviewerId);
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const lower = answer.toLowerCase();
  const matched = step.expectedConcepts.filter((c) => lower.includes(c.toLowerCase()));

  const isTerse = words < 12;

  if (
    config.difficulty === 'beginner' ||
    persona.id === 'arjun' ||
    persona.id === 'tanya'
  ) {
    if (isTerse) {
      return `Great start! Try adding one more sentence in your own everyday words${
        config.difficulty === 'beginner'
          ? ' using the Simple Concept Note on the right'
          : config.mode === 'study'
          ? '—remember you can also open the Reference drawer or click Ask Hint'
          : ''
      }.${hasNextStep ? ' Let us move to the next step.' : ' Whenever you are ready, run your Lab Checks or click End & Generate Scorecard.'}`;
    }
    return matched.length >= 2
      ? `Nice clear reasoning—good mention of ${matched.slice(0, 2).join(' and ')}.${
          hasNextStep ? ' Ready for the next step.' : ' Great work—run your final Lab Checks and generate your scorecard when ready.'
        }`
      : `Good start. Keep connecting your explanation to exact commands, config lines, or failure checks.${
          hasNextStep ? ' Let us continue.' : ' Run your Lab Checks and click End & Generate Scorecard when done.'
        }`;
  }

  if (persona.id === 'samarth' || persona.id === 'riddhi') {
    if (isTerse) {
      return `That was too high-level (${words} words). In a Real Round I need concrete specifics—exact ports, CIDRs, commands, or trade-offs, not one-liners.`;
    }
    return matched.length >= 2
      ? `Solid—you grounded that in ${matched.slice(0, 2).join(' and ')}. Make sure your live config in the lab reflects that exact precision.`
      : `You stayed fairly abstract there. Pin it down with exact mechanics—which route, port, probe, or IAM scope changes the outcome?`;
  }

  // Vivan / Shreya (Bar-raiser)
  if (isTerse) {
    return `Too brief for a Bar-raiser round (${words} words). State your trust boundary, blast radius, and rollback plan before skipping ahead.`;
  }
  return matched.length >= 2
    ? `Acknowledged on ${matched.slice(0, 2).join(' and ')}. Now think about the edge case—what breaks under partial AZ failure or concurrent rollout?`
    : `You missed key security or failure-mode specifics. Don't gloss over least-privilege scope, health checks, or rollback safety.`;
}

export function craftLabCheckReaction(
  results: LabCheckResult[],
  config: InterviewConfig
): string {
  const persona = getInterviewerById(config.interviewerId);
  const passed = results.filter((r) => r.passed).length;
  const total = results.length;
  const firstFailed = results.find((r) => !r.passed);

  if (passed === total && total > 0) {
    if (persona.tier === 'hard') {
      return `All ${total}/${total} lab checks passed. Good execution—now make sure you can defend the security and rollback trade-offs before ending the round.`;
    }
    return `All ${total}/${total} lab checks passed! Great debugging—feel free to answer any remaining follow-up question or click "End & Generate Scorecard" for your full debrief.`;
  }

  if (firstFailed) {
    if (
      config.difficulty === 'beginner' ||
      persona.tier === 'easy' ||
      config.mode === 'study'
    ) {
      return `Lab check result: ${passed}/${total} passed. Look closely at "${firstFailed.label}" — ${firstFailed.message}`;
    }
    return `Lab check result: ${passed}/${total} passed. "${firstFailed.label}" is still failing—inspect your config and terminal output before re-running checks.`;
  }

  return `Lab checks completed (${passed}/${total} passed).`;
}
