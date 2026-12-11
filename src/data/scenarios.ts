import type {
  DifficultyTier,
  InterviewConfig,
  InterviewerId,
  LabScenario,
} from '../types/interview';
import { BEGINNER_SCENARIOS } from './scenarios/beginner';
import { NETWORKING_SCENARIOS } from './scenarios/networking';
import { CLOUD_SCENARIOS } from './scenarios/cloud';
import { DEVOPS_SCENARIOS } from './scenarios/devops';

export const LAB_SCENARIOS: LabScenario[] = [
  ...BEGINNER_SCENARIOS,
  ...NETWORKING_SCENARIOS,
  ...CLOUD_SCENARIOS,
  ...DEVOPS_SCENARIOS,
];

export function getScenarioById(id: string): LabScenario | undefined {
  return LAB_SCENARIOS.find((s) => s.id === id);
}

export function getScenariosForConfig(config: InterviewConfig): LabScenario[] {
  let pool = LAB_SCENARIOS;

  if (config.domain === 'networking') {
    pool = LAB_SCENARIOS.filter((s) => s.domain === 'networking');
  } else if (config.domain === 'devops') {
    pool = LAB_SCENARIOS.filter((s) => s.domain === 'devops');
  } else if (config.domain === 'cloud') {
    const provider = config.cloudProvider ?? 'aws';
    const providerMatches = LAB_SCENARIOS.filter(
      (s) => s.domain === 'cloud' && s.cloudProvider === provider
    );
    pool =
      providerMatches.length > 0
        ? providerMatches
        : LAB_SCENARIOS.filter((s) => s.domain === 'cloud');
  } else {
    const provider = config.cloudProvider ?? 'aws';
    pool = LAB_SCENARIOS.filter(
      (s) =>
        s.domain !== 'cloud' ||
        s.cloudProvider === provider ||
        s.cloudProvider === 'general'
    );
  }

  return pool.length > 0 ? pool : LAB_SCENARIOS;
}

export function selectScenarioForConfig(config: InterviewConfig): LabScenario {
  if (config.preferredScenarioId) {
    const exact = getScenarioById(config.preferredScenarioId);
    if (exact) return exact;
  }

  const pool = getScenariosForConfig(config);
  const diffMatches = pool.filter((s) => s.difficulty === config.difficulty);
  const candidates = diffMatches.length > 0 ? diffMatches : pool;

  let hash = 0;
  for (let i = 0; i < config.id.length; i += 1) {
    hash = (hash * 31 + config.id.charCodeAt(i)) >>> 0;
  }
  return candidates[hash % candidates.length] ?? LAB_SCENARIOS[0];
}

export function getPersonaFollowUps(
  scenario: LabScenario,
  interviewerId: InterviewerId,
  difficulty?: DifficultyTier
): string[] {
  if (difficulty === 'beginner' && scenario.followUpQuestions.beginner?.length) {
    return scenario.followUpQuestions.beginner;
  }
  if (interviewerId === 'arjun' || interviewerId === 'tanya') {
    return scenario.followUpQuestions.easy;
  }
  if (interviewerId === 'samarth' || interviewerId === 'riddhi') {
    return scenario.followUpQuestions.medium;
  }
  return scenario.followUpQuestions.hard;
}
