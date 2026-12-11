import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Cloud,
  Cpu,
  FileCode2,
  Layers,
  Lightbulb,
  Network,
  Play,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { LAB_SCENARIOS } from '../data/scenarios';
import { CLOUD_PROVIDERS, DOMAIN_TRACKS } from '../data/tracks';
import type {
  CloudProvider,
  DifficultyTier,
  DomainTrack,
  LabScenario,
} from '../types/interview';
import {
  generateSessionId,
  loadActiveInterviewConfig,
  saveActiveInterviewConfig,
} from '../utils/storage';

type DomainFilter = 'all' | Exclude<DomainTrack, 'full_mix'>;
type ProviderFilter = 'all' | CloudProvider;
type DiffFilter = 'all' | DifficultyTier;

const VALID_DOMAINS: DomainFilter[] = ['all', 'networking', 'cloud', 'devops'];
const VALID_PROVIDERS: ProviderFilter[] = ['all', 'aws', 'azure', 'gcp', 'general'];
const VALID_DIFFS: DiffFilter[] = ['all', 'beginner', 'easy', 'medium', 'hard'];

function difficultyBadge(diff: DifficultyTier): {
  label: string;
  className: string;
} {
  if (diff === 'beginner') {
    return {
      label: 'Beginner Fresher',
      className: 'border-[#FBCFE8] bg-[#FDF2F8] text-[#7E1854]',
    };
  }
  if (diff === 'easy') {
    return {
      label: 'Warm-up',
      className: 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]',
    };
  }
  if (diff === 'medium') {
    return {
      label: 'Real Round',
      className: 'border-amber-200 bg-amber-50 text-amber-800',
    };
  }
  return {
    label: 'Bar-raiser',
    className: 'border-rose-200 bg-rose-50 text-rose-800',
  };
}

export default function TracksPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const qDomain = searchParams.get('domain') as DomainFilter | null;
  const activeDomain: DomainFilter =
    qDomain && VALID_DOMAINS.includes(qDomain) ? qDomain : 'all';

  const qProvider = searchParams.get('provider') as ProviderFilter | null;
  const activeProvider: ProviderFilter =
    qProvider && VALID_PROVIDERS.includes(qProvider) ? qProvider : 'all';

  const qDiff = searchParams.get('difficulty') as DiffFilter | null;
  const activeDifficulty: DiffFilter =
    qDiff && VALID_DIFFS.includes(qDiff) ? qDiff : 'all';

  const [searchQuery, setSearchQuery] = useState('');

  const setDomain = (next: DomainFilter) => {
    if (next === 'all') {
      searchParams.delete('domain');
    } else {
      searchParams.set('domain', next);
    }
    if (next !== 'cloud' && next !== 'all') {
      searchParams.delete('provider');
    }
    setSearchParams(searchParams, { replace: true });
  };

  const setProvider = (next: ProviderFilter) => {
    if (next === 'all') {
      searchParams.delete('provider');
    } else {
      searchParams.set('domain', 'cloud');
      searchParams.set('provider', next);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const setDifficultyFilter = (next: DiffFilter) => {
    if (next === 'all') {
      searchParams.delete('difficulty');
    } else {
      searchParams.set('difficulty', next);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filteredScenarios = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return LAB_SCENARIOS.filter((s) => {
      if (activeDomain !== 'all' && s.domain !== activeDomain) return false;
      if (
        (activeDomain === 'cloud' || activeDomain === 'all') &&
        activeProvider !== 'all' &&
        s.cloudProvider !== activeProvider
      ) {
        return false;
      }
      if (activeDifficulty !== 'all' && s.difficulty !== activeDifficulty) {
        return false;
      }
      if (query) {
        const haystack =
          `${s.title} ${s.topicTag} ${s.summary} ${s.configFilePath} ${s.keyConcepts.join(' ')}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [activeDomain, activeProvider, activeDifficulty, searchQuery]);

  const activeTrackOverview =
    activeDomain === 'all'
      ? null
      : DOMAIN_TRACKS.find((t) => t.id === activeDomain) ?? null;

  const activeCloudOverview =
    activeProvider === 'all'
      ? null
      : CLOUD_PROVIDERS.find((p) => p.id === activeProvider) ?? null;

  const handleLaunchLab = (scenario: LabScenario) => {
    const prev = loadActiveInterviewConfig();
    saveActiveInterviewConfig({
      id: generateSessionId(),
      createdAt: new Date().toISOString(),
      mode: 'study',
      domain: scenario.domain,
      cloudProvider:
        scenario.domain === 'cloud'
          ? scenario.cloudProvider === 'none'
            ? 'aws'
            : scenario.cloudProvider
          : null,
      difficulty: scenario.difficulty,
      interviewerId:
        scenario.difficulty === 'beginner'
          ? 'arjun'
          : scenario.difficulty === 'easy'
          ? 'tanya'
          : scenario.difficulty === 'medium'
          ? 'riddhi'
          : 'vivan',
      resume: prev?.resume ?? {
        source: 'none',
        rawText: '',
        detectedSkills: [],
      },
      voice: prev?.voice ?? {
        ttsEnabled: true,
        selectedVoiceURI: null,
        speechRate: 0.98,
        sttSupported: true,
        micVerified: false,
        inputMode: 'text',
      },
      preferredScenarioId: scenario.id,
    });
    navigate('/interview');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-24 pt-12 sm:pt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3.5 py-1 text-xs font-semibold text-[#7E1854]">
              <Layers className="h-3.5 w-3.5" />
              {LAB_SCENARIOS.length} Interactive Hands-On Scenarios (Includes 6 Beginner Fresher Labs)
            </span>
            <h1 className="font-editorial mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Tracks &amp;{' '}
              <span className="italic text-[#7E1854]">Hands-On Lab Catalog.</span>
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Start with our plain-English Beginner Fresher labs if you are brand-new,
              or drill real production scenarios across Networking, Cloud (AWS, Azure,
              GCP, General), and DevOps.
            </p>
          </div>

          <Link
            to="/setup"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#7E1854] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#6B1246]"
          >
            Custom Mock Setup
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Track Selector Pills */}
        <div className="mt-10 flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All Tracks (${LAB_SCENARIOS.length})`, icon: Layers },
              { id: 'networking', label: 'Networking (7)', icon: Network },
              { id: 'cloud', label: 'Cloud Platforms (18)', icon: Cloud },
              { id: 'devops', label: 'DevOps & Linux (6)', icon: Cpu },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const selected = activeDomain === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDomain(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all ${
                  selected
                    ? 'border-[#7E1854] bg-[#7E1854] text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-[#FBCFE8] hover:bg-[#FDF2F8]/50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Cloud Provider Sub-Bar */}
        {(activeDomain === 'cloud' || activeDomain === 'all') && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3.5">
            <span className="px-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Cloud Focus:
            </span>
            <button
              type="button"
              onClick={() => setProvider('all')}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeProvider === 'all'
                  ? 'bg-[#7E1854] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              All Providers
            </button>
            {CLOUD_PROVIDERS.map((provider) => {
              const selected = activeProvider === provider.id;
              return (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => setProvider(provider.id)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-[#DDD6FE] hover:text-[#6D28D9]'
                  }`}
                >
                  {provider.shortName === 'General'
                    ? 'General / Multi-Cloud'
                    : provider.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Track / Provider Editorial Summary */}
        {(activeTrackOverview || activeCloudOverview) && (
          <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                  {activeCloudOverview
                    ? activeCloudOverview.name
                    : activeTrackOverview?.eyebrow}
                </p>
                <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                  {activeCloudOverview
                    ? activeCloudOverview.tagline
                    : activeTrackOverview?.title}
                </h2>
                {activeTrackOverview && !activeCloudOverview && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {activeTrackOverview.summary}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {(activeCloudOverview
                    ? activeCloudOverview.services
                    : activeTrackOverview?.topics ?? []
                  ).map((topic) => (
                    <span
                      key={topic}
                      className="rounded-full border border-slate-200 bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-slate-700"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-5">
                <div className="rounded-xl bg-[#0F172A] p-4 font-mono text-xs leading-relaxed text-slate-200">
                  <pre className="whitespace-pre-wrap">
                    {activeCloudOverview
                      ? activeCloudOverview.cliSnippet
                      : activeTrackOverview?.sampleCommand}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Search & Difficulty Filter Bar */}
        <div className="mt-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scenarios (e.g., Beginner, CIDR, IAM, NSG, Docker)..."
              className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#7E1854] focus:outline-none focus:ring-2 focus:ring-[#7E1854]/15 sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            {(
              [
                { id: 'all', label: 'All Levels' },
                { id: 'beginner', label: 'Beginner Fresher' },
                { id: 'easy', label: 'Warm-up' },
                { id: 'medium', label: 'Real Round' },
                { id: 'hard', label: 'Bar-raiser' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficultyFilter(d.id)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  activeDifficulty === d.id
                    ? d.id === 'beginner'
                      ? 'bg-[#7E1854] text-white'
                      : 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-[#FBCFE8] hover:text-[#7E1854]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scenario Catalog Grid */}
        {filteredScenarios.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No scenarios match those filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setDomain('all');
                setDifficultyFilter('all');
                setSearchQuery('');
              }}
              className="mt-4 cursor-pointer rounded-full border border-slate-200 bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredScenarios.map((scenario) => {
              const diff = difficultyBadge(scenario.difficulty);
              const setupUrl = `/setup?domain=${scenario.domain}${
                scenario.cloudProvider !== 'none'
                  ? `&provider=${scenario.cloudProvider}`
                  : ''
              }&difficulty=${scenario.difficulty}&scenario=${scenario.id}`;

              return (
                <article
                  key={scenario.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-[#FBCFE8] hover:shadow-md hover:shadow-[#7E1854]/5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                          {scenario.topicTag}
                        </span>
                        {scenario.cloudProvider !== 'none' && (
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                            {scenario.cloudProvider}
                          </span>
                        )}
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${diff.className}`}
                      >
                        {diff.label}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-bold leading-snug text-slate-900">
                      {scenario.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {scenario.summary}
                    </p>

                    {scenario.simpleConceptNote && (
                      <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#FBCFE8] bg-[#FDF2F8]/70 px-3 py-2 text-[11px] text-[#7E1854]">
                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          <strong>Learn-First Note:</strong>{' '}
                          {scenario.simpleConceptNote.title}
                        </span>
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-[#FAF9F6] px-3 py-2 font-mono text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[#7E1854]" />
                        <span className="truncate">{scenario.configFilePath}</span>
                      </span>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {scenario.labChecks.length} checks
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLaunchLab(scenario)}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#7E1854] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6B1246]"
                    >
                      {scenario.difficulty === 'beginner' ? (
                        <BookOpen className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      {scenario.difficulty === 'beginner'
                        ? 'Learn & Try Lab'
                        : 'Launch Lab'}
                    </button>
                    <Link
                      to={setupUrl}
                      className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#FBCFE8] hover:text-[#7E1854]"
                    >
                      Setup
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
