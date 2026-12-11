import { BookOpen, Compass, Mic, ClipboardCheck } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Pick your comfort level',
    body: 'Choose Beginner (Non-Tech Fresher) if you are new to IT or Cloud, or select Easy, Medium, or Hard.',
    icon: BookOpen,
  },
  {
    step: '02',
    title: 'Choose track & interviewer',
    body: 'Select Networking, AWS / Azure / GCP / General Cloud, or DevOps and pick one of our 6 AI panelists.',
    icon: Compass,
  },
  {
    step: '03',
    title: 'Speak or type & run guided labs',
    body: 'Answer by voice or keyboard and run simple guided commands inside the safe browser terminal.',
    icon: Mic,
  },
  {
    step: '04',
    title: 'Review honest feedback',
    body: 'Inspect What went well, What held you back, and Fix this first—then drill weak areas in one click.',
    icon: ClipboardCheck,
  },
];

export default function QuickStartGuide({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`rounded-2xl border border-[#FBCFE8] bg-gradient-to-br from-[#FDF2F8]/80 via-white to-[#F5F3FF]/70 ${
        compact ? 'p-5' : 'p-6 sm:p-8'
      } shadow-xs`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center rounded-full border border-[#FBCFE8] bg-white px-3 py-0.5 text-[11px] font-semibold text-[#7E1854]">
            Quick Guide for First-Time Users
          </span>
          <h2
            className={`font-editorial mt-2 font-semibold tracking-tight text-slate-900 ${
              compact ? 'text-xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            New here? Start in{' '}
            <span className="italic text-[#7E1854]">four simple steps.</span>
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-500">
          Zero setup · 100% browser-local
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.step}
              className="rounded-xl border border-[#DDD6FE]/70 bg-white/95 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#7E1854]">
                  {item.step}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F3FF] text-[#7C3AED]">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-sm font-bold text-slate-900">
                {item.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {item.body}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
