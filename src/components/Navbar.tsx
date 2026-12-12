import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Cloud,
  Cpu,
  Layers,
  Menu,
  Network,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import BrandMark from './BrandMark';

type OpenMenu = 'tracks' | 'panel' | null;

const TRACK_SUBMENU = [
  {
    label: 'All Tracks & 31 Labs',
    desc: 'Browse Beginner, Networking, Cloud & DevOps labs',
    to: '/tracks',
    icon: Layers,
  },
  {
    label: 'Beginner (Non-Tech Fresher)',
    desc: 'Plain-English analogies & ultra-easy 1-line labs',
    to: '/tracks?difficulty=beginner',
    icon: BookOpen,
  },
  {
    label: 'Networking',
    desc: 'CIDR, DNS, Routing, iptables, TLS, LBs',
    to: '/tracks?domain=networking',
    icon: Network,
  },
  {
    label: 'Cloud (AWS, Azure, GCP, General)',
    desc: 'IAM, VPC/VNet, NSGs, Cloud NAT & HA',
    to: '/tracks?domain=cloud',
    icon: Cloud,
  },
  {
    label: 'DevOps & Linux',
    desc: 'Nginx, Docker, Kubernetes, systemd, Terraform',
    to: '/tracks?domain=devops',
    icon: Cpu,
  },
];

const PANEL_SUBMENU = [
  {
    label: 'All 6 AI Interviewers',
    desc: 'Compare styles & preview local browser voices',
    to: '/panel',
    icon: Users,
  },
  {
    label: 'Beginner & Warm-up · Arjun & Tanya',
    desc: 'Friendly pacing, plain analogies & guided hints',
    to: '/panel?tier=easy',
    icon: Sparkles,
  },
  {
    label: 'Real Round · Samarth & Riddhi',
    desc: 'Concrete mechanics, trade-offs & live scrutiny',
    to: '/panel?tier=medium',
    icon: Layers,
  },
  {
    label: 'Bar-raiser · Vivan & Shreya',
    desc: 'Security-first framing & edge-case rigor',
    to: '/panel?tier=hard',
    icon: Shield,
  },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const navRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const isTracksActive = location.pathname === '/tracks';
  const isPanelActive = location.pathname === '/panel';
  const isDashboardActive = location.pathname === '/dashboard';
  const isHomeActive = location.pathname === '/';
  const isInLiveInterview = location.pathname === '/interview';

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#FAF9F6]/90 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2 focus:outline-none">
          <BrandMark className="h-11 w-12" />
          <div className="flex items-baseline gap-2">
            <span className="font-editorial text-xl font-bold tracking-tight text-slate-900">
              Mock<span className="italic text-[#7E1854]">Ops</span>
            </span>
            <span className="hidden rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#7E1854] sm:inline-block">
              Free · Zero-API
            </span>
          </div>
        </Link>

        {/* Desktop Pill Nav */}
        <nav
          className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-white/90 p-1 shadow-2xs md:flex"
          aria-label="Primary navigation"
        >
          <Link
            to="/"
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              isHomeActive
                ? 'bg-[#FDF2F8] text-[#7E1854]'
                : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
            }`}
          >
            Home
          </Link>

          {/* Tracks & Labs Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'tracks' ? null : 'tracks'))
              }
              aria-expanded={openMenu === 'tracks'}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                isTracksActive || openMenu === 'tracks'
                  ? 'bg-[#FDF2F8] text-[#7E1854]'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              Tracks &amp; Labs
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  openMenu === 'tracks' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openMenu === 'tracks' && (
              <div className="absolute left-0 top-full mt-2.5 w-80 rounded-2xl border border-[#FBCFE8]/80 bg-white p-2 shadow-xl shadow-slate-200/60">
                {TRACK_SUBMENU.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-[#FDF2F8]/60"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FDF2F8] text-[#7E1854]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {item.desc}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* AI Panel Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'panel' ? null : 'panel'))
              }
              aria-expanded={openMenu === 'panel'}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                isPanelActive || openMenu === 'panel'
                  ? 'bg-[#FDF2F8] text-[#7E1854]'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              AI Panel
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  openMenu === 'panel' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openMenu === 'panel' && (
              <div className="absolute left-0 top-full mt-2.5 w-80 rounded-2xl border border-[#DDD6FE]/80 bg-white p-2 shadow-xl shadow-slate-200/60">
                {PANEL_SUBMENU.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-[#F5F3FF]/70"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F3FF] text-[#7C3AED]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {item.desc}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            to="/dashboard"
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              isDashboardActive
                ? 'bg-[#FDF2F8] text-[#7E1854]'
                : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
            }`}
          >
            Dashboard
          </Link>
        </nav>

        {/* Primary Pill CTA — hidden when already inside an active interview */}
        <div className="hidden items-center md:flex">
          {isInLiveInterview ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-4 py-2 text-xs font-semibold text-[#7E1854]">
              <span className="h-2 w-2 rounded-full bg-[#7E1854] animate-pulse" />
              Live Session Active
            </span>
          ) : (
            <Link
              to="/setup"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7E1854] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#7E1854]/20 transition-all hover:bg-[#6B1246] active:scale-[0.99]"
            >
              Start Practice
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden">
          <div className="space-y-1.5">
            <Link
              to="/"
              className="block rounded-full px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-[#FDF2F8]"
            >
              Home
            </Link>
            <div className="rounded-2xl bg-[#FAF9F6] p-2">
              <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Tracks &amp; Labs
              </p>
              {TRACK_SUBMENU.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="block rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-white"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="rounded-2xl bg-[#FAF9F6] p-2">
              <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                AI Panel
              </p>
              {PANEL_SUBMENU.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="block rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-white"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <Link
              to="/dashboard"
              className="block rounded-full px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-[#FDF2F8]"
            >
              Dashboard
            </Link>
            {!isInLiveInterview && (
              <div className="pt-2">
                <Link
                  to="/setup"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#7E1854] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6B1246]"
                >
                  Start Practice
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
