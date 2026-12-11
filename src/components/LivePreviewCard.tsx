import { useState } from 'react';
import { Mic, Terminal, FileCode2, Eye, ShieldCheck } from 'lucide-react';
import InterviewerAvatar from './InterviewerAvatar';

type PreviewTab = 'terminal' | 'terraform' | 'k8s';

const PREVIEW_TABS: {
  id: PreviewTab;
  label: string;
  fileName: string;
  interviewerNote: string;
  lines: { num: string; content: string; highlight?: 'cmd' | 'warn' | 'ok' | 'comment' }[];
}[] = [
  {
    id: 'terminal',
    label: 'Terminal',
    fileName: 'bash · vpc-debug-node',
    interviewerNote:
      '"I noticed the private route table points 0.0.0.0/0 to a blackhole NAT. How do you verify egress without opening inbound ports?"',
    lines: [
      { num: '01', content: '$ ip route show table main', highlight: 'cmd' },
      { num: '02', content: 'default via 10.20.1.1 dev eth0 proto dhcp' },
      { num: '03', content: '10.20.0.0/16 dev eth0 scope link' },
      { num: '04', content: '$ dig +short api.internal.cloud @10.20.0.2', highlight: 'cmd' },
      { num: '05', content: '10.20.4.18  # Private hosted zone OK', highlight: 'ok' },
      { num: '06', content: '$ curl -I --connect-timeout 3 https://registry.npmjs.org', highlight: 'cmd' },
      { num: '07', content: 'curl: (28) Connection timed out  # NAT GW missing in AZ-b', highlight: 'warn' },
    ],
  },
  {
    id: 'terraform',
    label: 'vpc.tf',
    fileName: 'infra/network/vpc.tf',
    interviewerNote:
      '"Good catch scoping the CIDR to /24. What happens to cross-AZ failover if both private subnets share one NAT Gateway?"',
    lines: [
      { num: '14', content: 'resource "aws_route" "private_egress_az_b" {' },
      { num: '15', content: '  route_table_id         = aws_route_table.private_b.id' },
      { num: '16', content: '  destination_cidr_block = "0.0.0.0/0"' },
      { num: '17', content: '  nat_gateway_id         = aws_nat_gateway.az_b.id', highlight: 'ok' },
      { num: '18', content: '}' },
      { num: '19', content: '# Reviewer check: zero 0.0.0.0/0 ingress rules verified', highlight: 'comment' },
    ],
  },
  {
    id: 'k8s',
    label: 'ingress.yaml',
    fileName: 'k8s/prod/ingress.yaml',
    interviewerNote:
      '"Walk me through why you switched the target port to 8080 and added a readinessProbe before rolling out."',
    lines: [
      { num: '08', content: 'spec:' },
      { num: '09', content: '  ingressClassName: nginx' },
      { num: '10', content: '  tls:' },
      { num: '11', content: '    - hosts: [payments.example.internal]' },
      { num: '12', content: '      secretName: payments-tls-cert', highlight: 'ok' },
      { num: '13', content: '  rules: # Backend service port 80 -> targetPort 8080', highlight: 'comment' },
    ],
  },
];

export default function LivePreviewCard() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('terminal');
  const current =
    PREVIEW_TABS.find((t) => t.id === activeTab) ?? PREVIEW_TABS[0];

  return (
    <div className="rounded-2xl border border-[#FBCFE8]/80 bg-white p-4 shadow-xl shadow-[#7E1854]/5 sm:p-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-2.5 py-0.5 text-xs font-semibold text-[#7E1854]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7E1854] animate-pulse" />
            Live · 07:47
          </span>
          <span className="text-xs font-medium text-slate-500">
            Cloud &amp; Networking Round
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#7C3AED]">
          <ShieldCheck className="h-3 w-3" />
          Real Round · Medium
        </span>
      </div>

      {/* Sakshaat-style Live Call Tiles */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
        {/* AI Interviewer Prominent Portrait Call Frame */}
        <div className="rounded-2xl border border-[#FBCFE8] bg-gradient-to-br from-[#FDF2F8]/80 to-white p-3 sm:col-span-7">
          <div className="relative h-40 w-full overflow-hidden rounded-xl">
            <InterviewerAvatar
              interviewerId="riddhi"
              name="Riddhi"
              src="/avatars/riddhi.jpg"
              size="call"
              isSpeaking
            />
            <div className="absolute right-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#7E1854] shadow-xs backdrop-blur-xs">
              <span className="flex h-3 items-center gap-0.5">
                <span className="animate-wave-1 h-2.5 w-0.5 rounded-full bg-[#7E1854]" />
                <span className="animate-wave-2 h-3 w-0.5 rounded-full bg-[#7C3AED]" />
                <span className="animate-wave-3 h-2 w-0.5 rounded-full bg-[#7E1854]" />
              </span>
              Speaking
            </div>
            <div className="absolute inset-x-2 bottom-2 flex items-center justify-between rounded-xl bg-slate-900/70 px-2.5 py-1.5 text-white backdrop-blur-xs">
              <div>
                <p className="text-xs font-bold leading-none">Riddhi</p>
                <p className="mt-0.5 text-[10px] text-slate-200">
                  Cloud &amp; Network Architect
                </p>
              </div>
              <span className="rounded-full bg-[#7E1854]/90 px-2 py-0.5 text-[9px] font-semibold">
                AI Panel
              </span>
            </div>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
            {current.interviewerNote}
          </p>
        </div>

        {/* Candidate Tile */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#FAF9F6] p-3.5 sm:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DDD6FE] bg-white text-xs font-bold text-[#6D28D9]">
                YOU
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">You</p>
                <p className="text-[11px] text-slate-500">Candidate · Lab Active</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#DDD6FE] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#7C3AED]">
              <Mic className="h-3 w-3" />
              Mic On
            </span>
          </div>

          <div className="mt-3 rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 text-[11px] leading-relaxed text-slate-600">
            <span className="font-semibold text-slate-800">Live transcript:</span>{' '}
            &ldquo;DNS resolves inside the VPC, so next I&apos;ll inspect the NAT Gateway route for AZ-b...&rdquo;
          </div>
        </div>
      </div>

      {/* Interactive Live CLI / Config Preview */}
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A] shadow-inner">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3 py-2">
          <div className="flex items-center gap-1.5">
            {PREVIEW_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#7C3AED]/25 text-purple-200 ring-1 ring-purple-400/40'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                {tab.id === 'terminal' ? (
                  <Terminal className="h-3 w-3" />
                ) : (
                  <FileCode2 className="h-3 w-3" />
                )}
                {tab.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            {current.fileName}
          </span>
        </div>

        <div className="space-y-1 px-3.5 py-3 font-mono text-[12px] leading-relaxed">
          {current.lines.map((line) => (
            <div key={line.num} className="flex gap-3">
              <span className="select-none text-slate-600">{line.num}</span>
              <span
                className={
                  line.highlight === 'cmd'
                    ? 'text-purple-300'
                    : line.highlight === 'ok'
                    ? 'text-fuchsia-300'
                    : line.highlight === 'warn'
                    ? 'text-amber-300'
                    : line.highlight === 'comment'
                    ? 'text-slate-400'
                    : 'text-slate-200'
                }
              >
                {line.content}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-900/70 px-3.5 py-2 text-[11px] text-purple-200">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Eye className="h-3.5 w-3.5 text-purple-300" />
            Your interviewer sees your terminal &amp; configs as you type.
          </span>
          <span className="hidden font-mono text-[10px] text-slate-400 sm:inline">
            local sandbox · 0ms API
          </span>
        </div>
      </div>
    </div>
  );
}
