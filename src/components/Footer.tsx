import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Github,
  Globe,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import BrandMark from './BrandMark';

const QUICK_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Tracks & 31 Labs', to: '/tracks' },
  { label: 'Beginner Fresher Track', to: '/tracks?difficulty=beginner' },
  { label: 'AI Interview Panel', to: '/panel' },
  { label: 'Practice Setup', to: '/setup' },
  { label: 'Progress Dashboard', to: '/dashboard' },
];

export default function Footer() {
  return (
    <footer className="border-t border-[#2A1D25] bg-[#120D11] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 lg:px-8">
        {/* 4-Column Tarangini-Inspired Grid */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: Brand + Tagline + Bio + Badge */}
          <div className="lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-3 focus:outline-none">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1.5 shadow-sm">
                <BrandMark className="h-8 w-8" />
              </div>
              <div>
                <span className="font-editorial block text-xl font-bold leading-tight tracking-tight text-white">
                  Mock<span className="italic text-[#F472B6]">Ops</span>
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E8B4D0]">
                  PRACTICE · DEBUG · SUCCEED
                </span>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-400">
              Free, zero-API interview &amp; hands-on lab studio for Networking,
              Cloud (AWS, Azure, GCP, Multi-Cloud), and DevOps—designed for both
              first-time freshers and production engineers.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C084FC]" />
              <span>100% Free · Browser-Local · Zero Paid APIs</span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs">
              {QUICK_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-slate-300 transition-colors hover:text-[#F472B6]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Contact & Socials (From Mohd Shoaib Soudagar's Resume) */}
          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Contact &amp; Connect
            </h3>
            <ul className="mt-4 space-y-3 text-xs">
              <li>
                <a
                  href="tel:+918139906820"
                  className="inline-flex items-start gap-2.5 text-slate-300 transition-colors hover:text-white"
                >
                  <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C084FC]" />
                  <span>+91-8139906820 (Mohd Shoaib)</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:mohdshoaibsoudagar@gmail.com"
                  className="inline-flex items-start gap-2.5 break-all text-slate-300 transition-colors hover:text-white"
                >
                  <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C084FC]" />
                  <span>mohdshoaibsoudagar@gmail.com</span>
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/mdshoaib04"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-start gap-2.5 text-slate-300 transition-colors hover:text-white"
                >
                  <Github className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C084FC]" />
                  <span>github.com/mdshoaib04</span>
                </a>
              </li>
              <li>
                <a
                  href="https://linkedin.com/in/shoaib-soudagar"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-start gap-2.5 text-slate-300 transition-colors hover:text-white"
                >
                  <Linkedin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C084FC]" />
                  <span>linkedin.com/in/shoaib-soudagar</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Creator & Location + Plum Pill CTA */}
          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Built By
            </h3>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F472B6]" />
                <div>
                  <p className="font-semibold text-white">
                    Mohd Shoaib Soudagar
                  </p>
                  <p className="mt-0.5 leading-relaxed text-slate-400">
                    Cloud &amp; Network Engineer · DevOps &amp; Infrastructure
                    Trainee (NMC), Belagavi, Karnataka
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C084FC]" />
                <div>
                  <p className="font-semibold text-white">Core Focus</p>
                  <p className="mt-0.5 leading-relaxed text-slate-400">
                    AWS · Linux · Networking (TCP/IP, Subnetting, DNS, OSPF) ·
                    Docker · Kubernetes · Terraform · CI/CD
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5">
              <a
                href="https://my-portfolio-ochre-seven-26.vercel.app"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#7E1854] px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-[#7E1854]/30 transition-all hover:bg-[#9D1E69]"
              >
                Visit Portfolio
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Divider & Copyright Bar */}
        <div className="mt-12 border-t border-white/10 pt-6">
          <p className="text-[11px] leading-relaxed text-slate-500">
            MockOps runs entirely client-side with native Web Speech APIs,
            xterm.js, CodeMirror, pdfjs-dist, and browser localStorage—no user
            resumes or transcripts are ever sent to third-party servers.
          </p>

          <div className="mt-3 flex flex-col items-start justify-between gap-3 text-[11px] text-slate-400 sm:flex-row sm:items-center">
            <p>
              © {new Date().getFullYear()} MockOps · Crafted by{' '}
              <span className="font-semibold text-slate-200">
                Mohd Shoaib Soudagar
              </span>
              . All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <a
                href="https://github.com/mdshoaib04/MockOps"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-white"
              >
                GitHub Repo
              </a>
              <a
                href="https://my-portfolio-ochre-seven-26.vercel.app"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-white"
              >
                Portfolio
              </a>
              <a
                href="https://linkedin.com/in/shoaib-soudagar"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-white"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
