import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  Cpu,
  Mic,
  Network,
  Sparkles,
  Target,
  Terminal,
  Users,
} from 'lucide-react';
import InterviewerAvatar from '../components/InterviewerAvatar';
import LivePreviewCard from '../components/LivePreviewCard';
import QuickStartGuide from '../components/QuickStartGuide';
import { INTERVIEWER_PANEL } from '../data/panel';

const DISCIPLINES = [
  {
    id: 'networking',
    title: 'Networking',
    subtitle: 'L2–L7 · Packet-Level Clarity',
    description:
      'From beginner IP & DNS analogies to CIDR math, static routing, stateful iptables firewalls, TLS handshakes, and L7 load balancers.',
    badges: ['TCP/IP', 'CIDR', 'DNS', 'Routing', 'TLS'],
    icon: Network,
    iconStyle: 'bg-[#F5F3FF] text-[#7C3AED]',
    to: '/tracks?domain=networking',
  },
  {
    id: 'cloud',
    title: 'Cloud Platforms',
    subtitle: 'AWS · Azure · GCP · Multi-Cloud',
    description:
      'VPC/VNet rooms & security guards, IAM least privilege, NAT gateways, NSG priorities, Cloud NAT, Multi-AZ HA, and zero-downtime rollouts.',
    badges: ['AWS', 'Azure', 'GCP', 'General'],
    icon: Cloud,
    iconStyle: 'bg-[#FDF2F8] text-[#7E1854]',
    to: '/tracks?domain=cloud',
  },
  {
    id: 'devops',
    title: 'DevOps & Linux',
    subtitle: 'Production Systems & IaC',
    description:
      'First-time Linux & Docker basics up to Nginx reverse proxies, hardened Dockerfiles, Kubernetes probes, systemd, and Terraform security.',
    badges: ['Linux', 'Docker', 'Kubernetes', 'Terraform', 'Nginx'],
    icon: Cpu,
    iconStyle: 'bg-[#F5F3FF] text-[#6D28D9]',
    to: '/tracks?domain=devops',
  },
];

const ROUND_STEPS = [
  {
    num: '01',
    title: 'Intro & Resume Defense',
    description:
      'Spoken aloud in your browser—start with plain-English fresher questions or defend the PDF resume and production projects you share.',
    icon: Mic,
    accent: 'text-[#7E1854] bg-[#FDF2F8]',
  },
  {
    num: '02',
    title: 'Live Hands-On Lab',
    description:
      'Inspect a safe simulated Linux, Network, and Cloud CLI alongside a live YAML/JSON/Terraform editor with progressive hints when you stall.',
    icon: Terminal,
    accent: 'text-[#7C3AED] bg-[#F5F3FF]',
  },
  {
    num: '03',
    title: 'Honest Scorecard',
    description:
      'Immediate spoken and written feedback covering concept depth, lab checks, think-aloud discipline, and the one thing to fix first.',
    icon: ClipboardCheck,
    accent: 'text-[#7E1854] bg-[#FDF2F8]',
  },
];

export default function LandingPage() {
  return (
    <div className="bg-[#FAF9F6]">
      {/* CALM EDITORIAL HERO */}
      <section className="relative overflow-hidden border-b border-slate-200/75 bg-gradient-to-b from-white via-[#FAF9F6] to-[#FAF9F6] pb-20 pt-14 sm:pb-24 sm:pt-20">
        <div
          className="pointer-events-none absolute -top-28 right-0 h-96 w-96 rounded-full bg-[#FDF2F8] blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-[#F5F3FF] blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3.5 py-1.5 text-xs font-semibold text-[#7E1854]">
              <Sparkles className="h-3.5 w-3.5 text-[#7E1854]" />
              Spoken interviews · Live CLI &amp; config labs · Beginner to Bar-raiser
            </span>

            <h1 className="font-editorial mt-6 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
              Face your Cloud, Network &amp; DevOps interview{' '}
              <span className="italic text-[#7E1854]">before it&apos;s real.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              A calm, structured browser studio for both{' '}
              <span className="font-semibold text-slate-800">
                non-tech freshers
              </span>{' '}
              and experienced engineers across{' '}
              <span className="font-semibold text-slate-800">
                Networking, AWS, Azure, Google Cloud (GCP), Multi-Cloud, and DevOps
              </span>
              —100% free with zero paid API keys.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/setup"
                className="inline-flex items-center gap-2 rounded-full bg-[#7E1854] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#7E1854]/20 transition-all hover:bg-[#6B1246] active:scale-[0.99] sm:text-base"
              >
                Start Free Practice
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/tracks?difficulty=beginner"
                className="inline-flex items-center gap-2 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-5 py-3.5 text-sm font-semibold text-[#6D28D9] transition-colors hover:bg-[#EDE9FE] sm:text-base"
              >
                <BookOpen className="h-4 w-4" />
                Beginner Fresher Track
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#7E1854]" />
                100% Free Forever
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#7C3AED]" />
                Zero Paid API Keys
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#7E1854]" />
                Private Local Browser Storage
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <LivePreviewCard />
          </div>
        </div>
      </section>

      {/* QUICK START GUIDE FOR FIRST-TIME USERS */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <QuickStartGuide />
        </div>
      </section>

      {/* CORE DISCIPLINES — CLEAN 3-COLUMN OVERVIEW */}
      <section className="pb-20 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                Focused Infrastructure Tracks
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                Built around real{' '}
                <span className="italic text-[#7E1854]">production mechanics.</span>
              </h2>
            </div>
            <Link
              to="/tracks"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7E1854] hover:text-[#6B1246]"
            >
              Browse all 31 hands-on labs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {DISCIPLINES.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-7 shadow-xs transition-all hover:border-[#FBCFE8] hover:shadow-md hover:shadow-[#7E1854]/5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-full ${item.iconStyle}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-[#7E1854]" />
                    </div>
                    <p className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {item.subtitle}
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-1.5 pt-2">
                    {item.badges.map((badge) => (
                      <span
                        key={badge}
                        className="rounded-full border border-[#DDD6FE]/70 bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW A 3-STEP ROUND WORKS */}
      <section className="border-y border-slate-200/75 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-[#7E1854]">
              How a Round Works
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              Three calm,{' '}
              <span className="italic text-[#7E1854]">realistic stages.</span>
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Practice timed mock interviews, untimed Study &amp; Drill mode, or our
              learn-first Beginner Fresher track.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {ROUND_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-7"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#7E1854]">
                      {step.num}
                    </span>
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${step.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PANEL & SCORECARD GATEWAY */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Left: AI Panel Preview Gateway */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-7 shadow-xs lg:col-span-5 sm:p-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3 py-1 text-xs font-semibold text-[#7E1854]">
                <Users className="h-3.5 w-3.5" />
                6 AI Interviewers · Beginner to Bar-raiser
              </span>
              <h2 className="font-editorial mt-4 text-2xl font-semibold tracking-tight text-slate-900">
                Choose the interviewer rigor{' '}
                <span className="italic text-[#7E1854]">you need today.</span>
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Start gently with Arjun or Tanya, face real-world cross-questions with
                Samarth or Riddhi, or test your security and edge-case instincts with
                bar-raisers Vivan and Shreya.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-2.5">
                {INTERVIEWER_PANEL.map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-[#FAF9F6] p-2.5"
                  >
                    <InterviewerAvatar
                      interviewerId={person.id}
                      name={person.name}
                      src={person.avatarSrc}
                      size="xs"
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {person.name}
                      </p>
                      <p className="truncate text-[10px] font-medium text-slate-500">
                        {person.tierLabel}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7">
              <Link
                to="/panel"
                className="inline-flex items-center gap-2 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-5 py-2.5 text-sm font-semibold text-[#7E1854] transition-colors hover:bg-[#FCE7F3]"
              >
                Meet the Panel &amp; Preview Voices
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right: Calm Sample Scorecard */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-xs lg:col-span-7 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Honest Post-Round Feedback
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  AWS Routing &amp; ALB · Riddhi (Real Round)
                </h2>
              </div>
              <div className="flex items-baseline gap-1 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-5 py-2">
                <span className="text-3xl font-extrabold text-[#7E1854]">72</span>
                <span className="text-xs font-semibold text-slate-400">/100</span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/60 p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D28D9]">
                  <CheckCircle2 className="h-4 w-4" />
                  What went well
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Verified VPC route tables before editing configs and passed 3/3
                  automated NAT &amp; ALB target group assertions.
                </p>
              </div>
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
                  <AlertTriangle className="h-4 w-4" />
                  What held you back
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Went silent during the second half of editing instead of narrating
                  cross-AZ failover trade-offs aloud.
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#FBCFE8] bg-[#FDF2F8]/80 p-4">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7E1854]">
                <Target className="h-4 w-4" />
                Fix this first
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-800">
                State your security boundary, AZ blast radius, and rollback check out
                loud before finalizing any route, IAM, or firewall change.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/feedback/sample-cloud-round"
                className="text-xs font-semibold text-[#7C3AED] hover:underline"
              >
                Inspect full sample scorecard →
              </Link>
              <Link
                to="/setup"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#7E1854] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6B1246]"
              >
                Run Your Own Round
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* QUIET CLOSING CTA */}
      <section className="pb-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#FBCFE8] bg-white px-6 py-12 text-center shadow-xs sm:px-12">
            <h2 className="font-editorial text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Ready for a calm,{' '}
              <span className="italic text-[#7E1854]">honest practice round?</span>
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
              Pick Beginner Fresher or Real Round, test your local browser voice, and
              start learning in under a minute.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to="/setup"
                className="inline-flex items-center gap-2 rounded-full bg-[#7E1854] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#6B1246]"
              >
                Start Free Practice
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-[#FAF9F6]"
              >
                View Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
