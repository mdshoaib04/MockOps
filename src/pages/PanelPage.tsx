import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Info, Sparkles, Volume2, VolumeX } from 'lucide-react';
import InterviewerAvatar from '../components/InterviewerAvatar';
import { DIFFICULTY_TIERS, INTERVIEWER_PANEL } from '../data/panel';
import type { DifficultyTier } from '../types/interview';
import {
  getRankedVoices,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
  type RankedVoiceOption,
} from '../utils/speech';

const PANEL_TIERS = DIFFICULTY_TIERS.filter((t) => t.id !== 'beginner');
const VALID_TIERS: DifficultyTier[] = ['easy', 'medium', 'hard'];

export default function PanelPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTier = searchParams.get('tier') as DifficultyTier | null;
  const activeTier: 'all' | DifficultyTier =
    queryTier && VALID_TIERS.includes(queryTier) ? queryTier : 'all';

  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [rankedVoices, setRankedVoices] = useState<RankedVoiceOption[]>([]);
  const [previewVoiceURI, setPreviewVoiceURI] = useState<string>('');

  const ttsAvailable = isSpeechSynthesisSupported();

  useEffect(() => {
    if (!ttsAvailable) return;
    const syncVoices = () => setRankedVoices(getRankedVoices());
    syncVoices();
    window.speechSynthesis.onvoiceschanged = syncVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      stopSpeaking();
    };
  }, [ttsAvailable]);

  const handleTierChange = (tier: 'all' | DifficultyTier) => {
    if (tier === 'all') {
      searchParams.delete('tier');
    } else {
      searchParams.set('tier', tier);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const visibleInterviewers =
    activeTier === 'all'
      ? INTERVIEWER_PANEL
      : INTERVIEWER_PANEL.filter((p) => p.tier === activeTier);

  const handleVoicePreview = (id: string, greeting: string) => {
    const persona = INTERVIEWER_PANEL.find((p) => p.id === id);
    if (!persona) return;

    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }

    setSpeakingId(id);
    speakText(greeting, {
      voiceURI: previewVoiceURI || null,
      preference: persona.voicePreference,
      onEnd: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-24 pt-12 sm:pt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Page Header */}
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3.5 py-1 text-xs font-semibold text-[#7E1854]">
            <Sparkles className="h-3.5 w-3.5 text-[#7E1854]" />
            Beginner Friendly to Bar-Raiser · 6 Distinct Panelists
          </span>
          <h1 className="font-editorial mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Meet your{' '}
            <span className="italic text-[#7E1854]">AI Interview Panel.</span>
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Choose the tone and pressure level you want to train for—from patient
            beginner coaching with Arjun &amp; Tanya to principal-level bar-raiser
            scrutiny with Vivan &amp; Shreya.
          </p>
        </div>

        {/* Tier Overview Strip */}
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {PANEL_TIERS.map((tier) => {
            const selected = activeTier === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => handleTierChange(selected ? 'all' : tier.id)}
                className={`cursor-pointer rounded-2xl border p-5 text-left transition-all ${
                  selected
                    ? 'border-[#7E1854] bg-white ring-2 ring-[#7E1854]/20 shadow-sm'
                    : 'border-slate-200/80 bg-white/85 hover:border-[#FBCFE8] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                    <span className={`h-2.5 w-2.5 rounded-full ${tier.dotColor}`} />
                    {tier.id === 'easy' ? 'Beginner & Warm-up' : tier.shortLabel}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tier.badgeStyle}`}
                  >
                    2 Interviewers
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  {tier.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Filter & Browser Voice Bar */}
        <div className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleTierChange('all')}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                activeTier === 'all'
                  ? 'bg-[#7E1854] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              All 6 Interviewers
            </button>
            {PANEL_TIERS.map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => handleTierChange(tier.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  activeTier === tier.id
                    ? 'bg-[#FDF2F8] text-[#7E1854] ring-1 ring-[#FBCFE8]'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${tier.dotColor}`} />
                {tier.shortLabel}
              </button>
            ))}
          </div>

          {ttsAvailable && (
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="panel-voice-picker"
                className="text-xs font-medium text-slate-500"
              >
                Preview voice:
              </label>
              <select
                id="panel-voice-picker"
                value={previewVoiceURI}
                onChange={(e) => setPreviewVoiceURI(e.target.value)}
                className="max-w-[260px] rounded-full border border-slate-200 bg-[#FAF9F6] px-3.5 py-1.5 text-xs text-slate-700 focus:border-[#7E1854] focus:outline-none"
              >
                <option value="">Auto-select best natural voice</option>
                {rankedVoices.map((opt) => (
                  <option key={opt.voice.voiceURI} value={opt.voice.voiceURI}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Interviewer Cards */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleInterviewers.map((person) => {
            const isSpeaking = speakingId === person.id;
            return (
              <article
                key={person.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-all hover:border-[#FBCFE8] hover:shadow-md hover:shadow-[#7E1854]/5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <InterviewerAvatar
                        interviewerId={person.id}
                        name={person.name}
                        src={person.avatarSrc}
                        size="lg"
                        isSpeaking={isSpeaking}
                        className="shrink-0"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-bold text-slate-900">
                            {person.name}
                          </h2>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${person.badgeClass}`}
                          >
                            {person.tierLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs font-medium text-slate-500">
                          {person.role}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="mt-5 text-sm font-semibold text-slate-800">
                    {person.tagline}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {person.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {person.traits.map((trait) => (
                      <span
                        key={trait}
                        className="rounded-full border border-slate-200/80 bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {trait}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 rounded-xl border border-slate-100 bg-[#FAF9F6] p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Sample Cross-Question
                    </p>
                    <p className="mt-1.5 text-xs italic leading-relaxed text-slate-600">
                      &ldquo;{person.samplePrompt}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2.5">
                  <Link
                    to={`/setup?interviewer=${person.id}&difficulty=${person.tier}`}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#7E1854] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#6B1246]"
                  >
                    Practice with {person.name}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  {ttsAvailable && (
                    <button
                      type="button"
                      onClick={() =>
                        handleVoicePreview(person.id, person.voiceGreeting)
                      }
                      className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                        isSpeaking
                          ? 'border-[#7E1854] bg-[#FDF2F8] text-[#7E1854]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-[#7E1854] hover:text-[#7E1854]'
                      }`}
                      title={`Preview ${person.name}'s local browser voice`}
                      aria-label={`Preview ${person.name}'s voice`}
                    >
                      {isSpeaking ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Local Voice Transparency Note */}
        <div className="mt-10 flex items-start gap-3 rounded-2xl border border-[#DDD6FE]/80 bg-white p-5 text-xs leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
          <p>
            <strong className="font-semibold text-slate-800">
              100% Local Browser Voices:
            </strong>{' '}
            Voice playback uses your browser&apos;s native Speech Synthesis engine
            with zero paid API keys. Available voices vary by OS and browser—Microsoft
            Edge and Chrome/macOS include high-clarity <em>Natural</em> and{' '}
            <em>Enhanced</em> voices you can select anytime in Setup or inside a live
            interview.
          </p>
        </div>
      </div>
    </div>
  );
}
