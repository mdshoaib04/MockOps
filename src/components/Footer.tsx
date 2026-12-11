import { Link } from 'react-router-dom';
import BrandMark from './BrandMark';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-sm">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark className="h-8 w-8" />
              <span className="font-editorial text-lg font-bold tracking-tight text-slate-900">
                Mock<span className="italic text-[#7E1854]">Ops</span>
              </span>
            </Link>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
              Calm, structured interview and hands-on lab studio for Freshers and
              Engineers across Networking, Cloud (AWS, Azure, GCP, General), and
              DevOps. 100% browser-local with zero paid API keys.
            </p>
          </div>

          <nav
            className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-600"
            aria-label="Footer navigation"
          >
            <Link to="/" className="transition-colors hover:text-[#7E1854]">
              Home
            </Link>
            <Link to="/tracks" className="transition-colors hover:text-[#7E1854]">
              Tracks &amp; Labs
            </Link>
            <Link to="/panel" className="transition-colors hover:text-[#7E1854]">
              AI Interviewers
            </Link>
            <Link to="/setup" className="transition-colors hover:text-[#7E1854]">
              Practice Setup
            </Link>
            <Link to="/dashboard" className="transition-colors hover:text-[#7E1854]">
              Dashboard
            </Link>
          </nav>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-6 text-[11px] text-slate-400 sm:flex-row">
          <p>MockOps · Local Web Speech API, xterm, CodeMirror &amp; pdfjs-dist</p>
          <p>Static SPA · Free to host on Render &amp; Vercel</p>
        </div>
      </div>
    </footer>
  );
}
