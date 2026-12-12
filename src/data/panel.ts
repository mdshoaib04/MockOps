import type { DifficultyTier, InterviewerPersona } from '../types/interview';

export const DIFFICULTY_TIERS: {
  id: DifficultyTier;
  label: string;
  shortLabel: 'Beginner' | 'Warm-up' | 'Real Round' | 'Bar-raiser';
  description: string;
  badgeStyle: string;
  dotColor: string;
}[] = [
  {
    id: 'beginner',
    label: 'Beginner (Non-Tech Fresher)',
    shortLabel: 'Beginner',
    description:
      'Brand-new to Networking, Cloud, or DevOps? Read a plain-English analogy first, answer in simple words, and do an easy 1-line guided lab.',
    badgeStyle: 'bg-[#FDF2F8] text-[#7E1854] border-[#FBCFE8]',
    dotColor: 'bg-[#7E1854]',
  },
  {
    id: 'easy',
    label: 'Easy (Warm-up)',
    shortLabel: 'Warm-up',
    description:
      'Supportive pace, structured follow-ups, and timely nudges when you pause on a command or concept.',
    badgeStyle: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
    dotColor: 'bg-[#7C3AED]',
  },
  {
    id: 'medium',
    label: 'Medium (Real Round)',
    shortLabel: 'Real Round',
    description:
      'Production-grade screening. Expect probing on trade-offs, packet flows, IAM boundaries, and failure recovery.',
    badgeStyle: 'bg-amber-50 text-amber-800 border-amber-200',
    dotColor: 'bg-amber-500',
  },
  {
    id: 'hard',
    label: 'Hard (Bar-raiser)',
    shortLabel: 'Bar-raiser',
    description:
      'Senior SRE & Principal Cloud rigor. Security-first framing, multi-region failure edge cases, minimal hints.',
    badgeStyle: 'bg-rose-50 text-rose-800 border-rose-200',
    dotColor: 'bg-rose-600',
  },
];

export const INTERVIEWER_PANEL: InterviewerPersona[] = [
  {
    id: 'arjun',
    name: 'Arjun',
    role: 'Cloud Support Lead',
    tier: 'easy',
    tierLabel: 'Warm-up',
    tagline: 'Friendly, patient, builds clarity step by step',
    description:
      'Creates a calm room for beginners and warm-ups. Encourages plain-English explanations before jumping into terminal commands.',
    traits: ['Beginner-friendly', 'Patient pacing', 'Foundations first'],
    samplePrompt:
      'Walk me through what happens from the moment you type a website name to seeing the page load.',
    voiceGreeting:
      'Hi, I am Arjun. Take a breath, think out loud in simple words, and we will walk through your infrastructure round together.',
    voicePreference: { pitch: 0.98, rate: 0.96, genderHint: 'male' },
    avatarInitials: 'AR',
    avatarSrc: '/avatars/arjun.jpg',
    callSrc: '/avatars/call-arjun.jpg',
    badgeClass: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
    avatarBgClass: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
  },
  {
    id: 'tanya',
    name: 'Tanya',
    role: 'Site Reliability Engineer',
    tier: 'easy',
    tierLabel: 'Warm-up',
    tagline: 'Structured hints right when you stall',
    description:
      'Lets you drive the terminal, and offers a crisp directional clue if you ever hesitate on a file, command, or concept.',
    traits: ['Guided hints', 'Debugging checklists', 'Supportive tone'],
    samplePrompt:
      'Your pod is pending in a private subnet. Which two kubectl commands would you run first to narrow it down?',
    voiceGreeting:
      'Hey, I am Tanya. If you ever get stuck during the lab, say what you are thinking and I will guide you step by step.',
    voicePreference: { pitch: 1.03, rate: 0.97, genderHint: 'female' },
    avatarInitials: 'TN',
    avatarSrc: '/avatars/tanya.jpg',
    callSrc: '/avatars/call-tanya.jpg',
    badgeClass: 'bg-[#FDF2F8] text-[#7E1854] border-[#FBCFE8]',
    avatarBgClass: 'bg-[#FDF2F8] text-[#7E1854] border-[#FBCFE8]',
  },
  {
    id: 'samarth',
    name: 'Samarth',
    role: 'Staff Infrastructure Engineer',
    tier: 'medium',
    tierLabel: 'Real Round',
    tagline: 'Wants concrete specifics, never vague claims',
    description:
      'If your resume says "managed Kubernetes and VPC peering", Samarth asks for exact CIDR math, blast radius, and rollback steps.',
    traits: ['Resume deep-dives', 'No buzzwords', 'Real production cases'],
    samplePrompt:
      'You mentioned zero-downtime deployments. Show me the exact readiness probe and surge settings that prevented dropped packets.',
    voiceGreeting:
      'Hello, I am Samarth. Let us keep this grounded in real production details—skip the buzzwords and walk me through the mechanics.',
    voicePreference: { pitch: 0.96, rate: 0.98, genderHint: 'male' },
    avatarInitials: 'SM',
    avatarSrc: '/avatars/samarth.jpg',
    callSrc: '/avatars/call-samarth.jpg',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    avatarBgClass: 'bg-purple-100 text-[#6B1246] border-purple-200',
  },
  {
    id: 'riddhi',
    name: 'Riddhi',
    role: 'Cloud & Network Architect',
    tier: 'medium',
    tierLabel: 'Real Round',
    tagline: 'Cross-questions every architectural choice',
    description:
      'Watches your terminal and config edits closely, asking "why this subnet mask?", "what if AZ-2 drops?", and "where does TLS terminate?"',
    traits: ['Trade-off probing', 'Live config scrutiny', 'Sharp follow-ups'],
    samplePrompt:
      'You attached a NAT Gateway in a single zone. What happens to egress traffic and cost when cross-AZ load spikes?',
    voiceGreeting:
      'Hi, I am Riddhi. I will be following your terminal and configs live, and I will challenge each design choice you make.',
    voicePreference: { pitch: 1.02, rate: 0.99, genderHint: 'female' },
    avatarInitials: 'RD',
    avatarSrc: '/avatars/riddhi.jpg',
    callSrc: '/avatars/call-riddhi.jpg',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    avatarBgClass: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  {
    id: 'vivan',
    name: 'Vivan',
    role: 'Principal Platform & Security Lead',
    tier: 'hard',
    tierLabel: 'Bar-raiser',
    tagline: 'High bar — expects approach and security first',
    description:
      'Demands least-privilege IAM, threat modeling, and clean architecture before you touch a single Terraform resource or iptables rule.',
    traits: ['Security-first', 'Approach before typing', 'Zero shortcuts'],
    samplePrompt:
      'Before writing that IAM policy or Ingress rule, state your trust boundary, blast radius, and how you audit drift.',
    voiceGreeting:
      'I am Vivan. This is a bar-raiser round. State your architecture and security boundaries clearly before making changes.',
    voicePreference: { pitch: 0.95, rate: 1.0, genderHint: 'male' },
    avatarInitials: 'VV',
    avatarSrc: '/avatars/vivan.jpg',
    callSrc: '/avatars/call-vivan.jpg',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    avatarBgClass: 'bg-rose-100 text-rose-900 border-rose-200',
  },
  {
    id: 'shreya',
    name: 'Shreya',
    role: 'Distinguished SRE Bar-Raiser',
    tier: 'hard',
    tierLabel: 'Bar-raiser',
    tagline: 'Hunts missed edge cases and rarely hints',
    description:
      'Tests composure under ambiguity: asymmetric routing, split-brain DNS, Terraform state locks, and cascading retry storms.',
    traits: ['Edge-case pressure', 'Minimal hints', 'Incident composure'],
    samplePrompt:
      'Health checks are green on the load balancer, yet 18% of requests time out at the edge. What did your first hypothesis miss?',
    voiceGreeting:
      'I am Shreya. Expect edge cases and tight constraints—I rarely give hints, so make your reasoning visible at every step.',
    voicePreference: { pitch: 1.01, rate: 1.01, genderHint: 'female' },
    avatarInitials: 'SH',
    avatarSrc: '/avatars/shreya.jpg',
    callSrc: '/avatars/call-shreya.jpg',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    avatarBgClass: 'bg-slate-200 text-slate-800 border-slate-300',
  },
];

export function getInterviewerById(id: string): InterviewerPersona {
  return (
    INTERVIEWER_PANEL.find((person) => person.id === id) ?? INTERVIEWER_PANEL[3]
  );
}
