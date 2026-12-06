import React, { useEffect } from 'react';
import { Cloud, Disc3, LogOut, Play } from 'lucide-react';
import type { User } from 'firebase/auth';
import { AudioPlaybackState } from '../audio/audioCoordinator';
import { LANDING_INTRO_KEY } from '../domain/badgeManager';
import { HelterSkelterSlideHeroPoster } from '../components/EraAtmosphereCanvas';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { PWAInstallButton } from '../components/PWAInstallBanner';
import {
  AntiqueBrassButton,
  BrassOrnamentDivider,
  EngravedBrassTitle,
  VintageAudioStatusBar,
} from '../components/VintageBrassComponents';

interface LandingScreenProps {
  audioState: AudioPlaybackState;
  savedRunCount: number;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onPlayIntro: () => void;
  onStopAudio: () => void;
  onProceed: () => void;
}

export function LandingScreen({
  audioState,
  savedRunCount,
  user,
  authLoading,
  authError,
  onGoogleSignIn,
  onSignOut,
  onPlayIntro,
  onStopAudio,
  onProceed,
}: LandingScreenProps) {
  const isIntroActive = audioState.activeSlotKey === LANDING_INTRO_KEY;
  const isIntroPlaying = isIntroActive && audioState.isPlaying;
  const isIntroLoading = isIntroActive && audioState.isLoading;
  const isAutoplayBlocked = isIntroActive && audioState.autoplayBlocked;

  useEffect(() => {
    onPlayIntro();
    return () => {
      onStopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden text-[#FFF6E4] pt-safe pb-safe">
      <HelterSkelterSlideHeroPoster isIntroPlaying={isIntroPlaying} />

      {/* Top engraved brass header + PWA install action */}
      <header className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center px-5 pt-6 sm:pt-12 text-center">
        <div className="mb-3 flex w-full items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#CFA046]/70 bg-[#1A130D]/80 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#F6DC92] shadow-md">
            <Disc3 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">The Beatles Catalog Ranker</span>
          </div>
          <PWAInstallButton compact />
        </div>

        <div className="mt-2">
          <EngravedBrassTitle text={'THE TOP OF THE\nSLIDE'} size="xl" />
        </div>

        <div className="mt-3 w-48">
          <BrassOrnamentDivider />
        </div>

        <p
          className="mt-3 max-w-md text-sm sm:text-base font-medium text-[#FFF6E4]/92 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
          style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
        >
          Rank the entire Beatles catalog across five iconic eras
        </p>
      </header>

      {/* Bottom brass controls anchored over the nocturnal fairground tower */}
      <main className="relative z-10 mx-auto flex w-full max-w-md flex-col items-center gap-3 px-5 pb-8 sm:pb-12">
        <VintageAudioStatusBar
          label={
            isAutoplayBlocked
              ? 'Helter Skelter · 0:00–0:10 Intro Ready'
              : 'Helter Skelter · 0:00–0:10 Official Intro'
          }
          isPlaying={isIntroPlaying}
          isLoading={isIntroLoading}
          progress={isIntroActive ? audioState.progress : 0}
          autoplayBlocked={isAutoplayBlocked}
          onSkip={onStopAudio}
          skipText="Skip"
          onReplay={onPlayIntro}
        />

        {user ? (
          <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#CFA046]/70 bg-[#1A130D]/90 px-3.5 py-2.5 text-xs shadow-md">
            <div className="flex min-w-0 items-center gap-2.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Signed in user'}
                  className="h-8 w-8 rounded-full border border-[#CFA046]"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8C5F1C] text-xs font-black text-[#FFF6E4]">
                  {(user.displayName ?? user.email ?? 'B')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1 font-extrabold text-[#F6DC92]">
                  <Cloud className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Cloud Synced</span>
                </div>
                <div className="truncate text-[11px] text-[#FFF6E4]/80">
                  {user.displayName || user.email}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-[#CFA046]/50 px-2.5 text-[11px] font-bold text-[#F6DC92] hover:bg-white/10 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <GoogleSignInButton
            label="Sign in with Google · Cloud Sync & YT Music"
            loading={authLoading}
            onClick={() => {
              onStopAudio();
              onGoogleSignIn();
            }}
            className="w-full"
          />
        )}

        {authError && (
          <p className="w-full rounded-lg border border-[#FF8F8F]/60 bg-[#3B1018]/90 px-3 py-2 text-center text-xs font-semibold text-[#FFD0D0]">
            {authError}
          </p>
        )}

        <AntiqueBrassButton
          text={
            savedRunCount > 0
              ? 'Ready to Play · Resume or Start'
              : user
                ? 'Ready to Play'
                : 'Continue Without Sign-In'
          }
          icon={<Play className="h-4 w-4 fill-current" />}
          onClick={() => {
            onStopAudio();
            onProceed();
          }}
          className="w-full"
        />

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[11px] font-semibold tracking-wide text-[#F6DC92]/80">
          <span>370+ Official Tracks</span>
          <span>•</span>
          <span>Live 30s Previews</span>
          <span>•</span>
          <span>22 Brass Badges</span>
          <span>•</span>
          <span>YouTube Music Export</span>
        </div>
      </main>
    </div>
  );
}
