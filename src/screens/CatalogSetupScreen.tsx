import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  Cloud,
  Disc3,
  Loader2,
  Lock,
  LogOut,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ALL_BEATLES_SONGS, filterCatalogSongs } from '../data/beatlesCatalogData';
import {
  BEATLES_ERAS,
  CATALOG_GROUP_META,
  CatalogFilters,
  CatalogGroup,
  DEFAULT_CATALOG_FILTERS,
  getSessionActiveEra,
  getSessionProgressFraction,
  hasAnyCatalogSelected,
  RankingSession,
} from '../model/beatlesModels';
import { getEraPalette } from '../theme/eraThemes';
import { EraBackdropCanvas } from '../components/EraAtmosphereCanvas';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { PWAInstallButton } from '../components/PWAInstallBanner';
import {
  AntiqueBrassButton,
  AntiqueBrassSecondaryButton,
  BrassOrnamentDivider,
  BrassPlaqueCard,
} from '../components/VintageBrassComponents';

interface CatalogSetupScreenProps {
  savedSessions: RankingSession[];
  user: User | null;
  authLoading: boolean;
  cloudSyncing: boolean;
  cloudError: string | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onStartNewSession: (sessionName: string, filters: CatalogFilters) => void;
  onResumeSession: (session: RankingSession) => void;
  onDeleteSession: (sessionId: string) => void;
  onBackToLanding: () => void;
}

function ToggleRow({
  title,
  subtitle,
  countLabel,
  checked,
  onChange,
}: {
  title: string;
  subtitle: string;
  countLabel?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition cursor-pointer ${
        checked
          ? 'border-[#CFA046] bg-[#EAE6DC]/95 shadow-sm'
          : 'border-[#2B2B2B]/20 bg-[#F8F6F1]/80 hover:border-[#CFA046]/60'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-[#141414]">{title}</span>
          {countLabel && (
            <span className="rounded-md bg-[#141414]/10 px-1.5 py-0.5 text-[11px] font-bold text-[#3A240E]">
              {countLabel}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-[#525252]">{subtitle}</p>
      </div>

      <div
        className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
          checked ? 'bg-[#8C5F1C]' : 'bg-[#2B2B2B]/25'
        }`}
      >
        <div
          className={`flex h-6 w-6 items-center justify-center rounded-full bg-[#FFF6E4] shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        >
          {checked && <Check className="h-3.5 w-3.5 text-[#8C5F1C]" />}
        </div>
      </div>
    </button>
  );
}

export function CatalogSetupScreen({
  savedSessions,
  user,
  authLoading,
  cloudSyncing,
  cloudError,
  onGoogleSignIn,
  onSignOut,
  onStartNewSession,
  onResumeSession,
  onDeleteSession,
  onBackToLanding,
}: CatalogSetupScreenProps) {
  const era1 = BEATLES_ERAS[0];
  const palette = getEraPalette(era1);

  const [sessionName, setSessionName] = useState('My Beatles Slide');
  const [filters, setFilters] = useState<CatalogFilters>(DEFAULT_CATALOG_FILTERS);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const groupCounts = useMemo(() => {
    const counts: Record<CatalogGroup, number> = {
      [CatalogGroup.OFFICIAL_STUDIO]: 0,
      [CatalogGroup.LIVE_BBC]: 0,
      [CatalogGroup.ANTHOLOGY]: 0,
      [CatalogGroup.LOVE]: 0,
    };
    for (const s of ALL_BEATLES_SONGS) {
      counts[s.catalogGroup]++;
    }
    return counts;
  }, []);

  const selectedSongs = useMemo(() => filterCatalogSongs(filters), [filters]);
  const canStart = hasAnyCatalogSelected(filters) && selectedSongs.length >= 2;

  const formatDate = (ts: number) => {
    try {
      return new Date(ts).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div
      className="relative min-h-dvh w-full pb-12 pt-safe pb-safe"
      style={{ color: palette.onBackground, fontFamily: palette.bodyFont }}
    >
      <EraBackdropCanvas era={era1} palette={palette} />

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-5 sm:px-6 sm:pt-7">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#CFA046] bg-[#1A130D]/90 text-[#F6DC92] shadow-sm hover:brightness-110 cursor-pointer"
              aria-label="Back to cover"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1
                className="truncate text-2xl sm:text-3xl font-black tracking-tight text-[#141414]"
                style={{ fontFamily: palette.displayFont }}
              >
                The Top of the Slide
              </h1>
              <p className="text-xs font-semibold text-[#525252]">
                Choose your Beatles catalog or resume a synced run
              </p>
            </div>
          </div>

          <PWAInstallButton compact />
        </div>

        {/* Cloud Sync / Google Account Bar */}
        <BrassPlaqueCard palette={palette} className="p-3.5">
          {user ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? 'User'}
                    className="h-9 w-9 rounded-full border border-[#CFA046]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#8C5F1C] text-xs font-black text-[#FFF6E4]">
                    {(user.displayName ?? user.email ?? 'B')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#141414]">
                    {cloudSyncing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8C5F1C]" />
                    ) : (
                      <Cloud className="h-3.5 w-3.5 text-[#1D4E2B]" />
                    )}
                    <span>
                      {cloudSyncing
                        ? 'Syncing runs with cloud...'
                        : 'Cloud Sync Active (Web & Android)'}
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-[#525252]">
                    {user.displayName || user.email}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#2B2B2B]/25 bg-[#F8F6F1] px-3 text-xs font-bold text-[#141414] hover:bg-[#EAE6DC] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#141414]">
                  <Cloud className="h-4 w-4 text-[#8C5F1C]" />
                  <span>Sync across Android &amp; Web</span>
                </div>
                <p className="text-[11px] text-[#525252]">
                  Sign in with Google to save runs to the cloud and export YouTube Music playlists.
                </p>
              </div>
              <GoogleSignInButton
                label="Sign in with Google"
                loading={authLoading}
                onClick={onGoogleSignIn}
                className="shrink-0"
              />
            </div>
          )}

          {cloudError && (
            <p className="mt-2 rounded-lg bg-[#FDECEC] px-3 py-1.5 text-xs font-semibold text-[#9E1C22]">
              {cloudError}
            </p>
          )}
        </BrassPlaqueCard>

        <BrassOrnamentDivider />

        {/* Saved Runs Section */}
        {savedSessions.length > 0 && (
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2
                className="text-lg font-black uppercase tracking-[0.06em] text-[#141414]"
                style={{ fontFamily: palette.displayFont }}
              >
                Saved Ranking Runs ({savedSessions.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {savedSessions.map((session) => {
                const progress = getSessionProgressFraction(session);
                const pct = session.completed ? 100 : Math.round(progress * 100);
                const activeEra = getSessionActiveEra(session);
                const isConfirming = confirmDeleteId === session.id;

                return (
                  <BrassPlaqueCard
                    key={session.id}
                    palette={palette}
                    emphasized={!session.completed}
                    className="p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3
                            className="truncate text-base font-black text-[#141414]"
                            style={{ fontFamily: palette.displayFont }}
                          >
                            {session.sessionName}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                              session.completed
                                ? 'bg-[#1D4E2B] text-[#FFF6E4]'
                                : session.inPlayoff
                                  ? 'bg-[#FFE600] text-[#141414]'
                                  : 'bg-[#1A130D] text-[#F6DC92]'
                            }`}
                          >
                            {session.completed ? (
                              <>
                                <Trophy className="h-3 w-3" />
                                Completed
                              </>
                            ) : session.inPlayoff ? (
                              <>
                                <Sparkles className="h-3 w-3" />
                                Era 6 · Nowhere Land
                              </>
                            ) : (
                              `Era ${activeEra.number} · ${activeEra.title}`
                            )}
                          </span>
                        </div>

                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#141414]/15">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#8C5F1C] via-[#CFA046] to-[#F6DC92]"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#525252]">
                          <span>{pct}% complete</span>
                          <span>•</span>
                          <span>{session.completedComparisons} votes</span>
                          <span>•</span>
                          <span>{session.totalSongs} tracks</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Lock className="h-3 w-3 text-[#8C5F1C]" />
                            Vault {session.nowhereLandVaultSongIds.length}/4
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Award className="h-3 w-3 text-[#8C5F1C]" />
                            Badges {session.unlockedBadgeIds.length}/22
                          </span>
                          {session.updatedAt > 0 && (
                            <>
                              <span>•</span>
                              <span>{formatDate(session.updatedAt)}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <AntiqueBrassButton
                          text={session.completed ? 'Rankings' : 'Resume'}
                          icon={
                            session.completed ? (
                              <Trophy className="h-3.5 w-3.5" />
                            ) : (
                              <Play className="h-3.5 w-3.5 fill-current" />
                            )
                          }
                          shimmer={false}
                          onClick={() => onResumeSession(session)}
                          className="flex-1 sm:flex-none"
                        />

                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteSession(session.id);
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[48px] rounded-lg bg-[#9E1C22] px-3 text-xs font-bold text-white hover:bg-[#B8252C] cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[48px] rounded-lg border border-[#2B2B2B]/30 px-2.5 text-xs font-bold text-[#141414] hover:bg-[#141414]/10 cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(session.id)}
                            aria-label={`Delete ${session.sessionName}`}
                            className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#2B2B2B]/25 bg-[#F8F6F1] text-[#6E1A1A] hover:bg-[#FDECEC] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </BrassPlaqueCard>
                );
              })}
            </div>
          </section>
        )}

        {/* New Beatles Ranking Card */}
        <BrassPlaqueCard palette={palette} emphasized className="p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-[#8C5F1C]" />
            <h2
              className="text-xl font-black text-[#141414]"
              style={{ fontFamily: palette.displayFont }}
            >
              Start a New Beatles Ranking
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#525252]">
            Head-to-head matchups evolve visually and musically through all 5 Beatles Eras — plus a surprise hidden finale.
          </p>

          <div className="mt-4">
            <label
              htmlFor="run-name-input"
              className="block text-xs font-bold uppercase tracking-wider text-[#3A240E]"
            >
              Run Name
            </label>
            <input
              id="run-name-input"
              type="text"
              maxLength={80}
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder="My Beatles Slide"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#CFA046]/80 bg-white px-3.5 py-2.5 text-sm font-bold text-[#141414] outline-none focus:border-[#8C5F1C] focus:ring-2 focus:ring-[#CFA046]/35"
            />
          </div>

          <div className="mt-4 flex flex-col gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#3A240E]">
              Include Beatles Catalogs
            </span>

            <ToggleRow
              title={CATALOG_GROUP_META[CatalogGroup.OFFICIAL_STUDIO].displayName}
              subtitle={CATALOG_GROUP_META[CatalogGroup.OFFICIAL_STUDIO].subtitle}
              countLabel={`${groupCounts[CatalogGroup.OFFICIAL_STUDIO]} tracks`}
              checked={filters.includeOfficial}
              onChange={(v) => setFilters((f) => ({ ...f, includeOfficial: v }))}
            />
            <ToggleRow
              title={CATALOG_GROUP_META[CatalogGroup.LIVE_BBC].displayName}
              subtitle={CATALOG_GROUP_META[CatalogGroup.LIVE_BBC].subtitle}
              countLabel={`${groupCounts[CatalogGroup.LIVE_BBC]} tracks`}
              checked={filters.includeBbc}
              onChange={(v) => setFilters((f) => ({ ...f, includeBbc: v }))}
            />
            <ToggleRow
              title={CATALOG_GROUP_META[CatalogGroup.ANTHOLOGY].displayName}
              subtitle={CATALOG_GROUP_META[CatalogGroup.ANTHOLOGY].subtitle}
              countLabel={`${groupCounts[CatalogGroup.ANTHOLOGY]} tracks`}
              checked={filters.includeAnthology}
              onChange={(v) => setFilters((f) => ({ ...f, includeAnthology: v }))}
            />
            <ToggleRow
              title={CATALOG_GROUP_META[CatalogGroup.LOVE].displayName}
              subtitle={CATALOG_GROUP_META[CatalogGroup.LOVE].subtitle}
              countLabel={`${groupCounts[CatalogGroup.LOVE]} tracks`}
              checked={filters.includeLove}
              onChange={(v) => setFilters((f) => ({ ...f, includeLove: v }))}
            />
          </div>

          <div className="mt-4">
            <ToggleRow
              title="Include Duplicate Titles & Alternate Takes"
              subtitle="Keep different recordings of the same song across Official, BBC, Anthology & Love"
              checked={filters.includeDuplicates}
              onChange={(v) => setFilters((f) => ({ ...f, includeDuplicates: v }))}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CFA046]/60 bg-[#1A130D]/92 px-3.5 py-3 text-[#FFF6E4]">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Disc3 className="h-4 w-4 text-[#F6DC92]" />
              <span>{selectedSongs.length} Beatles Songs Ready to Duel</span>
            </div>
            <span className="text-[11px] font-semibold text-[#F6DC92]">
              5 Iconic Eras + Hidden Finale
            </span>
          </div>

          <div className="mt-4">
            <AntiqueBrassButton
              text="ENTER ERA I · START RANKING"
              icon={<Play className="h-4 w-4 fill-current" />}
              disabled={!canStart}
              onClick={() => onStartNewSession(sessionName, filters)}
              className="w-full"
            />
          </div>

          {!canStart && (
            <p className="mt-2 text-center text-xs font-bold text-[#9E1C22]">
              Select at least one Beatles catalog above to begin.
            </p>
          )}
        </BrassPlaqueCard>

        {/* Quick Era Preview Strip */}
        <BrassPlaqueCard palette={palette} className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#3A240E]">
              The Five Beatles Eras
            </span>
            <AntiqueBrassSecondaryButton
              text="Select All Catalogs"
              darkPlate={false}
              palette={palette}
              onClick={() =>
                setFilters({
                  includeOfficial: true,
                  includeBbc: true,
                  includeAnthology: true,
                  includeLove: true,
                  includeDuplicates: filters.includeDuplicates,
                })
              }
              className="!min-h-[42px] !py-1.5 !px-3 !text-[11px]"
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {BEATLES_ERAS.map((era) => (
              <div
                key={era.id}
                className="overflow-hidden rounded-lg border border-[#CFA046]/50 bg-[#1A130D] text-[#FFF6E4]"
              >
                <img
                  src={era.posterImage}
                  alt={era.title}
                  className="h-16 w-full object-cover opacity-90"
                />
                <div className="p-2">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#F6DC92]">
                    Era {era.number}
                  </div>
                  <div className="truncate text-xs font-bold">{era.title}</div>
                  <div className="text-[10px] text-[#FFF6E4]/70">{era.years}</div>
                </div>
              </div>
            ))}
          </div>
        </BrassPlaqueCard>
      </div>
    </div>
  );
}
