import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, Cloud, FolderOpen, LogOut, Swords, Trophy } from 'lucide-react';
import type { User } from 'firebase/auth';
import { audioCoordinator, AudioPlaybackState } from './audio/audioCoordinator';
import { findSongById } from './data/beatlesCatalogData';
import { itunesMediaRepository } from './data/itunesMediaRepository';
import {
  deleteSessionFromStorage,
  loadSavedSessions,
  saveSessionToStorage,
} from './data/sessionStorage';
import {
  ALL_AUDIO_SLOTS,
  AudioSlotSpec,
  BADGE_SAMPLE_FADE_MS,
  BadgeDef,
  ERA_6_NOWHERE_LAND_KEY,
  LANDING_INTRO_KEY,
  pickNowhereLandVaultVariant,
} from './domain/badgeManager';
import { pickNextUnusedTriviaQuestion } from './domain/beatlesTriviaBank';
import {
  buildRankedList,
  createNewSession,
  markTriviaQuestionUsed,
  MAX_VAULT_SLOTS,
  NOWHERE_LAND_TOP_ROSTER_SIZE,
  openVaultIntoNextEra,
  recordVote,
  removeFromNowhereLandVault,
  saveToNowhereLandVaultWithBadge,
} from './domain/rankingEngine';
import {
  authorizeYouTubeExport,
  clearYouTubeAccessToken,
  signInWithGoogle,
  signOutGoogle,
  subscribeAuthState,
  subscribeYouTubeToken,
} from './firebase/firebaseApp';
import {
  createCloudSession,
  deleteCloudSession,
  listCloudSessions,
  updateCloudSession,
} from './firebase/firestoreSessionRepository';
import {
  BEATLES_ERAS,
  CatalogFilters,
  CatalogSong,
  getSessionActiveEra,
  RankingSession,
  SongMediaInfo,
} from './model/beatlesModels';
import { getEraPalette } from './theme/eraThemes';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallBanner';
import { ArenaScreen } from './screens/ArenaScreen';
import { CatalogSetupScreen } from './screens/CatalogSetupScreen';
import {
  BadgeCelebrationDialog,
  EraTransitionStageScreen,
  NowhereLandVaultDialog,
  OverlayItem,
} from './screens/EraGateAndOverlays';
import { LandingScreen } from './screens/LandingScreen';
import { RankingsAndExportScreen } from './screens/RankingsAndExportScreen';
import { VaultAndBadgesScreen } from './screens/VaultAndBadgesScreen';

type AppScreen = 'LANDING' | 'SETUP' | 'PLAYING';
type PlayingTab = 'DUEL' | 'RANKINGS' | 'VAULT_BADGES';

function mergeSessions(localList: RankingSession[], cloudList: RankingSession[]): RankingSession[] {
  const byId = new Map<string, RankingSession>();
  for (const s of localList) {
    byId.set(s.id, s);
  }
  for (const c of cloudList) {
    const existing = byId.get(c.id);
    if (!existing || (c.updatedAt ?? 0) >= (existing.updatedAt ?? 0)) {
      byId.set(c.id, c);
    }
  }
  return Array.from(byId.values()).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
}

export function App() {
  const [screen, setScreen] = useState<AppScreen>('LANDING');
  const [activeTab, setActiveTab] = useState<PlayingTab>('DUEL');
  const [savedSessions, setSavedSessions] = useState<RankingSession[]>(() => loadSavedSessions());
  const [session, setSession] = useState<RankingSession | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<RankingSession | null>(null);
  const [overlayQueue, setOverlayQueue] = useState<OverlayItem[]>([]);
  const [songMedia, setSongMedia] = useState<Record<string, SongMediaInfo>>({});
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [vaultLockedSongIdsForMatchup, setVaultLockedSongIdsForMatchup] = useState<Set<string>>(
    () => new Set()
  );
  const [audioState, setAudioState] = useState<AudioPlaybackState>(() =>
    audioCoordinator.getState()
  );

  // Firebase Auth + Firestore Cloud Sync state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [hasYouTubeToken, setHasYouTubeToken] = useState(false);

  // Track which sessions already exist in Firestore + debounce timer for quota-friendly writes
  const cloudSyncedIdsRef = useRef<Set<string>>(new Set());
  const cloudCompletedIdsRef = useRef<Set<string>>(new Set());
  const syncTimerRef = useRef<number | null>(null);

  // Subscribe to audio + Firebase Auth + YouTube OAuth token state
  useEffect(() => {
    const unsubAudio = audioCoordinator.subscribe(setAudioState);
    const unsubAuth = subscribeAuthState((u) => {
      setUser(u);
      setAuthError(null);
      setCloudError(null);
    });
    const unsubToken = subscribeYouTubeToken((t) => setHasYouTubeToken(Boolean(t)));

    return () => {
      unsubAudio();
      unsubAuth();
      unsubToken();
    };
  }, []);

  // Load & merge user's Firestore sessions when signed in
  useEffect(() => {
    if (!user) {
      cloudSyncedIdsRef.current.clear();
      cloudCompletedIdsRef.current.clear();
      return;
    }

    let cancelled = false;
    setCloudSyncing(true);
    setCloudError(null);

    listCloudSessions(user.uid)
      .then((cloudSessions) => {
        if (cancelled) return;
        cloudSyncedIdsRef.current = new Set(cloudSessions.map((s) => s.id));
        cloudCompletedIdsRef.current = new Set(
          cloudSessions.filter((s) => s.completed).map((s) => s.id)
        );
        const merged = mergeSessions(loadSavedSessions(), cloudSessions);
        for (const s of cloudSessions) {
          saveSessionToStorage(s);
        }
        setSavedSessions(merged);
      })
      .catch((err) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Unable to sync with cloud.';
        if (msg.includes('Quota exceeded')) {
          setCloudError('Cloud daily quota reached — your progress is safely saved locally.');
        } else {
          setCloudError('Offline or unable to reach cloud sync — using local storage.');
        }
      })
      .finally(() => {
        if (!cancelled) setCloudSyncing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const flushCloudWrite = useCallback(
    async (targetUser: User, nextSession: RankingSession, isNew = false) => {
      try {
        const existsInCloud = !isNew && cloudSyncedIdsRef.current.has(nextSession.id);
        if (!existsInCloud) {
          await createCloudSession(targetUser.uid, nextSession);
          cloudSyncedIdsRef.current.add(nextSession.id);
        } else {
          const wasCompleted = cloudCompletedIdsRef.current.has(nextSession.id);
          await updateCloudSession(targetUser.uid, nextSession, wasCompleted);
        }
        if (nextSession.completed) {
          cloudCompletedIdsRef.current.add(nextSession.id);
        }
        setCloudError(null);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('Quota exceeded')) {
          setCloudError('Cloud daily quota reached — progress continues saving locally.');
        }
      }
    },
    []
  );

  const persistSession = useCallback(
    (nextSession: RankingSession, immediateCloud = false, isNew = false) => {
      setSession(nextSession);
      setSavedSessions(saveSessionToStorage(nextSession));

      if (!user) return;
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }

      if (immediateCloud || isNew || nextSession.completed) {
        void flushCloudWrite(user, nextSession, isNew);
      } else {
        // Debounce rapid votes (>= 1.2s) for Firestore write-quota efficiency
        syncTimerRef.current = window.setTimeout(() => {
          syncTimerRef.current = null;
          void flushCloudWrite(user, nextSession, false);
        }, 1200);
      }
    },
    [user, flushCloudWrite]
  );

  const handleGoogleSignIn = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle(true);
      if (screen === 'LANDING') {
        setScreen('SETUP');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [screen]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutGoogle();
    } catch {
      // Ignore sign-out errors
    }
  }, []);

  const enqueueOverlays = useCallback((items: OverlayItem[]) => {
    if (items.length === 0) return;
    setOverlayQueue((prev) => [...prev, ...items]);
  }, []);

  const popOverlay = useCallback(() => {
    audioCoordinator.stopAll();
    setOverlayQueue((prev) => prev.slice(1));
  }, []);

  const currentOverlay = overlayQueue[0] ?? null;

  // Derived active era, Era 6 state, palette, and ranked standings
  const activeEra = useMemo(
    () => (session ? getSessionActiveEra(session) : BEATLES_ERAS[0]),
    [session]
  );

  const isNowhereLandEra6 = Boolean(session && session.inPlayoff && !session.completed);

  const nowhereLandMatchIndex = useMemo(() => {
    if (!session || !session.inPlayoff) return 0;
    const totalContenders = Math.min(NOWHERE_LAND_TOP_ROSTER_SIZE, Math.max(2, session.totalSongs));
    const maxQueueAfterFirstPair = Math.max(0, totalContenders - 2);
    return Math.max(0, Math.min(9, maxQueueAfterFirstPair - session.remainingQueueIds.length));
  }, [session]);

  const palette = useMemo(
    () => getEraPalette(activeEra, isNowhereLandEra6, nowhereLandMatchIndex),
    [activeEra, isNowhereLandEra6, nowhereLandMatchIndex]
  );

  const champion = useMemo(
    () => (session?.currentChampionId ? findSongById(session.currentChampionId) ?? null : null),
    [session?.currentChampionId]
  );

  const challenger = useMemo(
    () => (session?.currentChallengerId ? findSongById(session.currentChallengerId) ?? null : null),
    [session?.currentChallengerId]
  );

  const rankedEntries = useMemo(
    () => (session ? buildRankedList(session) : []),
    [session]
  );

  // Reset matchup vault locks whenever the active head-to-head pair changes
  const matchupKey = session ? `${session.currentChampionId}|${session.currentChallengerId}` : '';
  useEffect(() => {
    setVaultLockedSongIdsForMatchup(new Set());
  }, [matchupKey]);

  // Prefetch iTunes artwork + 30s previews for active duel, next queue songs, vault, and top entries
  const ensureMediaLoaded = useCallback((songIds: string[]) => {
    const uniqueIds = Array.from(new Set(songIds.filter(Boolean)));
    for (const id of uniqueIds) {
      const cached = itunesMediaRepository.getCached(id);
      if (cached) {
        setSongMedia((prev) => (prev[id]?.fetched ? prev : { ...prev, [id]: cached }));
        continue;
      }
      const song = findSongById(id);
      if (!song) continue;
      itunesMediaRepository.fetchMediaForSong(song).then((info) => {
        setSongMedia((prev) => ({ ...prev, [id]: info }));
      });
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    const toPrefetch: string[] = [
      session.currentChampionId,
      session.currentChallengerId,
      ...session.remainingQueueIds.slice(0, 4),
      ...session.nowhereLandVaultSongIds,
    ];
    if (activeTab === 'RANKINGS' || session.completed) {
      for (const entry of rankedEntries.slice(0, 20)) {
        toPrefetch.push(entry.song.id);
      }
    }
    ensureMediaLoaded(toPrefetch);
  }, [session, activeTab, rankedEntries, ensureMediaLoaded]);

  // Audio playback helpers
  const playIntroAudio = useCallback(() => {
    const introSlot = ALL_AUDIO_SLOTS.find((s) => s.slotKey === LANDING_INTRO_KEY);
    if (!introSlot) return;
    void audioCoordinator.playSlotClip({
      slotKey: introSlot.slotKey,
      officialSongTitle: introSlot.songTitle,
      label: introSlot.songHint,
      startMs: introSlot.startMs,
      maxDurationMs: introSlot.durationMs,
      fadeOutMs: BADGE_SAMPLE_FADE_MS,
    });
  }, []);

  const playAudioSlot = useCallback((slot: AudioSlotSpec) => {
    void audioCoordinator.playSlotClip({
      slotKey: slot.slotKey,
      officialSongTitle: slot.songTitle,
      label: slot.songHint,
      startMs: slot.startMs,
      maxDurationMs: slot.durationMs,
      fadeOutMs: BADGE_SAMPLE_FADE_MS,
      allowQuarrymen: slot.allowQuarrymen,
      preferredSearchQuery: slot.preferredSearchQuery,
    });
  }, []);

  const playBadgeAudio = useCallback((badge: BadgeDef) => {
    void audioCoordinator.playSlotClip({
      slotKey: badge.audioSlotKey,
      officialSongTitle: badge.previewSongTitle,
      label: `${badge.previewSongTitle} · ${badge.badgeName}`,
      startMs: badge.sampleStartMs,
      maxDurationMs: badge.sampleDurationMs,
      fadeOutMs: BADGE_SAMPLE_FADE_MS,
    });
  }, []);

  const playOverlayAudio = useCallback(
    (overlay: OverlayItem) => {
      if (overlay.type === 'BADGE_REVEAL') {
        playBadgeAudio(overlay.event.badge);
      } else if (overlay.type === 'ERA_GATE') {
        const era = overlay.era;
        void audioCoordinator.playSlotClip({
          slotKey: era.audioSlotKey,
          officialSongTitle: era.gateSongTitle,
          label: `${era.gateSongTitle} · Era ${era.number}`,
          startMs: era.gateStartMs,
          maxDurationMs: era.gateDurationMs,
          fadeOutMs: BADGE_SAMPLE_FADE_MS,
          allowQuarrymen: era.number === 1,
          preferredSearchQuery: era.preferredSearchQuery,
        });
      } else if (overlay.type === 'NOWHERE_LAND_GATE') {
        void audioCoordinator.playSlotClip({
          slotKey: ERA_6_NOWHERE_LAND_KEY,
          officialSongTitle: 'Nowhere Man',
          label: 'Nowhere Man · Surprise Era 6 Finale',
          startMs: 0,
          maxDurationMs: 10_000,
          fadeOutMs: BADGE_SAMPLE_FADE_MS,
        });
      } else if (overlay.type === 'VAULT_PROMPT' || overlay.type === 'ERA_COMPLETE') {
        audioCoordinator.stopAll();
      }
    },
    [playBadgeAudio]
  );

  // Automatically trigger audio once when a new overlay reaches the head of the queue
  const lastAudioOverlayRef = useRef<OverlayItem | null>(null);
  useEffect(() => {
    if (currentOverlay === lastAudioOverlayRef.current) return;
    lastAudioOverlayRef.current = currentOverlay;
    if (currentOverlay) {
      playOverlayAudio(currentOverlay);
    }
  }, [currentOverlay, playOverlayAudio]);

  // Toggle live 30s iTunes preview for any song
  const handleToggleSongPreview = useCallback(async (song: CatalogSong) => {
    const current = audioCoordinator.getState();
    if (current.activeSongId === song.id && (current.isPlaying || current.isLoading)) {
      audioCoordinator.stopAll();
      return;
    }

    let info = itunesMediaRepository.getCached(song.id);
    if (!info || !info.previewUrl) {
      info = await itunesMediaRepository.fetchMediaForSong(song, false);
      setSongMedia((prev) => ({ ...prev, [song.id]: info! }));
    }

    if (info.previewUrl) {
      audioCoordinator.toggleSongPreview(song.id, info.previewUrl, song.title);
    } else {
      setStatusBanner(`No 30s iTunes preview available for "${song.title}".`);
    }
  }, []);

  // Start a new ranking session
  const handleStartNewSession = useCallback(
    (sessionName: string, filters: CatalogFilters) => {
      audioCoordinator.stopAll();
      const id = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const created = createNewSession(id, sessionName, filters);
      const withEra1Gate: RankingSession = { ...created, highestEraGateShown: 1 };
      persistSession(withEra1Gate, true, true);
      setUndoSnapshot(null);
      setStatusBanner(null);
      setActiveTab('DUEL');
      setScreen('PLAYING');
      setOverlayQueue([{ type: 'ERA_GATE', era: BEATLES_ERAS[0] }]);
    },
    [persistSession]
  );

  // Resume an existing saved session
  const handleResumeSession = useCallback((existing: RankingSession) => {
    audioCoordinator.stopAll();
    setSession(existing);
    setUndoSnapshot(null);
    setStatusBanner(null);
    setOverlayQueue([]);
    setActiveTab(existing.completed ? 'RANKINGS' : 'DUEL');
    setScreen('PLAYING');
  }, []);

  // Delete a saved session locally & in Firestore
  const handleDeleteSession = useCallback(
    (sessionId: string) => {
      const remaining = deleteSessionFromStorage(sessionId);
      setSavedSessions(remaining);
      if (session?.id === sessionId) {
        setSession(null);
      }
      if (user && cloudSyncedIdsRef.current.has(sessionId)) {
        cloudSyncedIdsRef.current.delete(sessionId);
        cloudCompletedIdsRef.current.delete(sessionId);
        void deleteCloudSession(user.uid, sessionId).catch(() => {});
      }
    },
    [session?.id, user]
  );

  // Record a head-to-head vote
  const handleVote = useCallback(
    (winnerId: string) => {
      if (!session || session.completed) return;
      audioCoordinator.stopAll();
      setUndoSnapshot(session);

      const outcome = recordVote(session, winnerId);
      let nextSession = outcome.updatedSession;
      const queued: OverlayItem[] = [];

      if (outcome.streakOrBreakerBadge) {
        queued.push({
          type: 'BADGE_REVEAL',
          event: outcome.streakOrBreakerBadge,
        });
      }

      if (outcome.enteredNowhereLandEra6) {
        queued.push({
          type: 'ERA_COMPLETE',
          completedEra: BEATLES_ERAS[4],
          nextEra: null,
          vaultedSongIds: outcome.enteredNowhereLandEra6.releasedVaultSongIds,
          isEndOfEra5: true,
        });
        queued.push({
          type: 'NOWHERE_LAND_GATE',
          releasedVaultSongIds: outcome.enteredNowhereLandEra6.releasedVaultSongIds,
          totalTopContenders: outcome.enteredNowhereLandEra6.totalTopContenders,
        });
      } else if (outcome.nextEraGate) {
        nextSession = {
          ...nextSession,
          highestEraGateShown: Math.max(
            nextSession.highestEraGateShown,
            outcome.nextEraGate.number
          ),
        };
        if (outcome.completedEra) {
          queued.push({
            type: 'ERA_COMPLETE',
            completedEra: outcome.completedEra,
            nextEra: outcome.nextEraGate,
            vaultedSongIds: nextSession.nowhereLandVaultSongIds,
          });
        }
        queued.push({
          type: 'ERA_GATE',
          era: outcome.nextEraGate,
        });
      }

      persistSession(nextSession, Boolean(outcome.enteredNowhereLandEra6 || nextSession.completed));
      setStatusBanner(outcome.statusBanner ?? null);
      if (queued.length > 0) {
        enqueueOverlays(queued);
      }
    },
    [session, persistSession, enqueueOverlays]
  );

  // Undo last vote
  const handleUndo = useCallback(() => {
    if (!undoSnapshot) return;
    audioCoordinator.stopAll();
    persistSession(undoSnapshot, true);
    setUndoSnapshot(null);
    setOverlayQueue([]);
    setStatusBanner('Previous vote undone.');
  }, [undoSnapshot, persistSession]);

  // Set cosmetic Era override (0 = Auto)
  const handleSetPhaseOverride = useCallback(
    (eraNumber: number) => {
      if (!session || session.inPlayoff) return;
      persistSession({ ...session, phaseOverride: eraNumber, updatedAt: Date.now() });
    },
    [session, persistSession]
  );

  // Open Nowhere Land Vault prompt for a song
  const openVaultPromptForSong = useCallback(
    (songId: string, fromActiveMatchup: boolean) => {
      if (!session || session.inPlayoff || session.completed) return;
      if (session.nowhereLandVaultSongIds.includes(songId)) {
        setStatusBanner('That track is already safe inside the Nowhere Land Vault.');
        return;
      }

      audioCoordinator.stopAll();
      const songTitle = findSongById(songId)?.title ?? 'Selected Track';
      const variant = pickNowhereLandVaultVariant();
      const usedSet = new Set(session.usedTriviaQuestionIds);
      const nextQuestion = pickNextUnusedTriviaQuestion(usedSet);

      if (session.nowhereLandVaultSongIds.length >= MAX_VAULT_SLOTS) {
        enqueueOverlays([
          {
            type: 'VAULT_PROMPT',
            songId,
            songTitle,
            variant,
            stage: 'FULL_VAULT_PRECHECK',
            question: nextQuestion,
            fromActiveMatchup,
            allTriviaExhausted: !nextQuestion,
          },
        ]);
        return;
      }

      if (!nextQuestion) {
        enqueueOverlays([
          {
            type: 'VAULT_PROMPT',
            songId,
            songTitle,
            variant,
            stage: 'CHOOSE_SLOT_REPLACEMENT',
            question: null,
            fromActiveMatchup,
            allTriviaExhausted: true,
          },
        ]);
        return;
      }

      enqueueOverlays([
        {
          type: 'VAULT_PROMPT',
          songId,
          songTitle,
          variant,
          stage: 'TRIVIA_QUESTION',
          question: nextQuestion,
          fromActiveMatchup,
        },
      ]);
    },
    [session, enqueueOverlays]
  );

  // Remove a track from the Nowhere Land Vault
  const handleRemoveFromVault = useCallback(
    (songId: string) => {
      if (!session || session.inPlayoff) return;
      const updated = removeFromNowhereLandVault(session, songId);
      persistSession(updated);
      const title = findSongById(songId)?.title ?? 'Song';
      setStatusBanner(`"${title}" released back into the ranking queue.`);
    },
    [session, persistSession]
  );

  // Complete a vault save and show the paired Nowhere Land Vault badge
  const completeVaultSave = useCallback(
    (
      prompt: Extract<OverlayItem, { type: 'VAULT_PROMPT' }>,
      replaceSongId: string | null = null,
      baseSessionOverride?: RankingSession
    ) => {
      const base = baseSessionOverride ?? session;
      if (!base) return;

      const saveOutcome = saveToNowhereLandVaultWithBadge({
        session: base,
        songIdToSave: prompt.songId,
        streakCount: base.currentStreak,
        fromActiveMatchup: prompt.fromActiveMatchup,
        replaceSongId,
        preferredBadge: prompt.variant.pairedBadge,
      });

      persistSession(saveOutcome.updatedSession, true);

      const nextItems: OverlayItem[] = [
        {
          type: 'BADGE_REVEAL',
          event: saveOutcome.vaultBadge,
          isFromVault: true,
        },
      ];

      if (saveOutcome.enteredNowhereLandEra6) {
        nextItems.push(
          {
            type: 'ERA_COMPLETE',
            completedEra: BEATLES_ERAS[4],
            nextEra: null,
            vaultedSongIds: saveOutcome.enteredNowhereLandEra6.releasedVaultSongIds,
            isEndOfEra5: true,
          },
          {
            type: 'NOWHERE_LAND_GATE',
            releasedVaultSongIds: saveOutcome.enteredNowhereLandEra6.releasedVaultSongIds,
            totalTopContenders: saveOutcome.enteredNowhereLandEra6.totalTopContenders,
          }
        );
      }

      setOverlayQueue((prev) => [...nextItems, ...prev.slice(1)]);
    },
    [session, persistSession]
  );

  const handleVaultPrecheckRemove = useCallback(
    (songIdToRemove: string) => {
      if (!session || !currentOverlay || currentOverlay.type !== 'VAULT_PROMPT') return;
      const updated = removeFromNowhereLandVault(session, songIdToRemove);
      persistSession(updated);

      const nextStage = currentOverlay.question ? 'TRIVIA_QUESTION' : 'CHOOSE_SLOT_REPLACEMENT';
      setOverlayQueue((prev) => {
        const head = prev[0];
        if (!head || head.type !== 'VAULT_PROMPT') return prev;
        return [{ ...head, stage: nextStage }, ...prev.slice(1)];
      });
    },
    [session, currentOverlay, persistSession]
  );

  const handleAnswerVaultTrivia = useCallback(
    (selectedIndex: number) => {
      if (
        !session ||
        !currentOverlay ||
        currentOverlay.type !== 'VAULT_PROMPT' ||
        !currentOverlay.question
      ) {
        return;
      }
      const q = currentOverlay.question;
      const sessionWithUsed = markTriviaQuestionUsed(session, q.id);

      if (selectedIndex === q.correctIndex) {
        completeVaultSave(currentOverlay, null, sessionWithUsed);
      } else {
        persistSession(sessionWithUsed);
        setVaultLockedSongIdsForMatchup((prev) => {
          const next = new Set(prev);
          next.add(currentOverlay.songId);
          return next;
        });
        setOverlayQueue((prev) => {
          const head = prev[0];
          if (!head || head.type !== 'VAULT_PROMPT') return prev;
          return [
            { ...head, stage: 'TRIVIA_WRONG', selectedWrongIndex: selectedIndex },
            ...prev.slice(1),
          ];
        });
      }
    },
    [session, currentOverlay, completeVaultSave, persistSession]
  );

  const handleOpenVaultIntoNextEra = useCallback(() => {
    if (!session) return;
    const updated = openVaultIntoNextEra(session);
    persistSession(updated, true);
    setStatusBanner('Nowhere Land Vault opened! Sheltered tracks shuffled into the new Era.');
    popOverlay();
  }, [session, persistSession, popOverlay]);

  if (screen === 'LANDING') {
    return (
      <>
        <OfflineIndicator />
        <LandingScreen
          audioState={audioState}
          savedRunCount={savedSessions.length}
          user={user}
          authLoading={authLoading}
          authError={authError}
          onGoogleSignIn={() => {
            void handleGoogleSignIn();
          }}
          onSignOut={() => {
            void handleSignOut();
          }}
          onPlayIntro={playIntroAudio}
          onStopAudio={() => audioCoordinator.stopAll()}
          onProceed={() => setScreen('SETUP')}
        />
      </>
    );
  }

  if (screen === 'SETUP' || !session) {
    return (
      <>
        <OfflineIndicator />
        <CatalogSetupScreen
          savedSessions={savedSessions}
          user={user}
          authLoading={authLoading}
          cloudSyncing={cloudSyncing}
          cloudError={cloudError}
          onGoogleSignIn={() => {
            void handleGoogleSignIn();
          }}
          onSignOut={() => {
            void handleSignOut();
          }}
          onStartNewSession={handleStartNewSession}
          onResumeSession={handleResumeSession}
          onDeleteSession={handleDeleteSession}
          onBackToLanding={() => {
            audioCoordinator.stopAll();
            setScreen('LANDING');
          }}
        />
      </>
    );
  }

  return (
    <div className="relative min-h-dvh w-full lg:pl-64">
      <OfflineIndicator />

      {/* Desktop / Tablet Vintage Brass Side Rail (>= lg) */}
      <aside
        aria-label="Desktop navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r-2 border-[#CFA046] bg-[#16100A]/96 p-4 text-[#FFF6E4] backdrop-blur-md lg:flex"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 border-b border-[#CFA046]/35 pb-4">
            <img
              src="/pwa-192x192.png"
              alt="The Top of the Slide"
              className="h-11 w-11 rounded-xl border border-[#CFA046]"
            />
            <div className="min-w-0">
              <div
                className="truncate text-sm font-black tracking-wide text-[#F6DC92]"
                style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
              >
                THE TOP OF THE SLIDE
              </div>
              <div className="truncate text-[11px] text-[#FFF6E4]/70">
                {isNowhereLandEra6
                  ? 'Era 6 · Nowhere Land'
                  : `Era ${activeEra.number} · ${activeEra.title}`}
              </div>
            </div>
          </div>

          <nav className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('DUEL')}
              className={`flex min-h-[48px] items-center gap-3 rounded-xl border px-3.5 text-sm font-extrabold transition cursor-pointer ${
                activeTab === 'DUEL'
                  ? 'border-[#F6DC92] bg-[#8C5F1C] text-[#FFF6E4] shadow-md'
                  : 'border-transparent text-[#FFF6E4]/75 hover:bg-white/5 hover:text-[#FFF6E4]'
              }`}
            >
              <Swords className="h-5 w-5 shrink-0" />
              <span>Head-to-Head Duel</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('RANKINGS')}
              className={`flex min-h-[48px] items-center gap-3 rounded-xl border px-3.5 text-sm font-extrabold transition cursor-pointer ${
                activeTab === 'RANKINGS'
                  ? 'border-[#F6DC92] bg-[#8C5F1C] text-[#FFF6E4] shadow-md'
                  : 'border-transparent text-[#FFF6E4]/75 hover:bg-white/5 hover:text-[#FFF6E4]'
              }`}
            >
              <Trophy className="h-5 w-5 shrink-0" />
              <span>Top 10 / 25 / 50</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('VAULT_BADGES')}
              className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3.5 text-sm font-extrabold transition cursor-pointer ${
                activeTab === 'VAULT_BADGES'
                  ? 'border-[#F6DC92] bg-[#8C5F1C] text-[#FFF6E4] shadow-md'
                  : 'border-transparent text-[#FFF6E4]/75 hover:bg-white/5 hover:text-[#FFF6E4]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Award className="h-5 w-5 shrink-0" />
                <span>Vault &amp; Badges</span>
              </span>
              <span className="rounded-md bg-black/35 px-1.5 py-0.5 text-[11px] font-bold text-[#F6DC92]">
                {session.unlockedBadgeIds.length}/22
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioCoordinator.stopAll();
                setScreen('SETUP');
              }}
              className="mt-2 flex min-h-[48px] items-center gap-3 rounded-xl border border-[#CFA046]/45 px-3.5 text-sm font-bold text-[#F6DC92] hover:bg-white/5 cursor-pointer"
            >
              <FolderOpen className="h-5 w-5 shrink-0" />
              <span>All Ranking Runs</span>
            </button>
          </nav>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-[#CFA046]/35 pt-4">
          <PWAInstallButton />

          {user ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#CFA046]/45 bg-white/5 p-2.5 text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-1 font-bold text-[#F6DC92]">
                  <Cloud className="h-3.5 w-3.5 shrink-0" />
                  <span>Cloud Synced</span>
                </div>
                <div className="truncate text-[11px] text-[#FFF6E4]/75">
                  {user.displayName || user.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void handleSignOut();
                }}
                aria-label="Sign out"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#CFA046]/40 text-[#F6DC92] hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                void handleGoogleSignIn();
              }}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#CFA046]/60 bg-white/10 px-3 text-xs font-bold text-[#F6DC92] hover:bg-white/15 cursor-pointer"
            >
              <Cloud className="h-4 w-4" />
              <span>Sign in for Cloud Sync</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      {activeTab === 'DUEL' && (
        <ArenaScreen
          session={session}
          activeEra={activeEra}
          palette={palette}
          isNowhereLandEra6={isNowhereLandEra6}
          nowhereLandMatchIndex={nowhereLandMatchIndex}
          champion={champion}
          challenger={challenger}
          songMedia={songMedia}
          audioState={audioState}
          canUndo={Boolean(undoSnapshot)}
          statusBanner={statusBanner}
          vaultLockedSongIdsForMatchup={vaultLockedSongIdsForMatchup}
          topEntry={rankedEntries[0] ?? null}
          onVote={handleVote}
          onUndo={handleUndo}
          onTogglePreview={handleToggleSongPreview}
          onRequestVaultSave={(songId) => openVaultPromptForSong(songId, true)}
          onRemoveFromVault={handleRemoveFromVault}
          onSetPhaseOverride={handleSetPhaseOverride}
          onOpenSetup={() => {
            audioCoordinator.stopAll();
            setScreen('SETUP');
          }}
          onOpenRankings={() => setActiveTab('RANKINGS')}
        />
      )}

      {activeTab === 'RANKINGS' && (
        <RankingsAndExportScreen
          session={session}
          rankedEntries={rankedEntries}
          activeEra={activeEra}
          palette={palette}
          isNowhereLandEra6={isNowhereLandEra6}
          nowhereLandMatchIndex={nowhereLandMatchIndex}
          songMedia={songMedia}
          audioState={audioState}
          hasYouTubeToken={hasYouTubeToken}
          onAuthorizeYouTube={authorizeYouTubeExport}
          onClearYouTubeToken={clearYouTubeAccessToken}
          onTogglePreview={handleToggleSongPreview}
        />
      )}

      {activeTab === 'VAULT_BADGES' && (
        <VaultAndBadgesScreen
          session={session}
          activeEra={activeEra}
          palette={palette}
          isNowhereLandEra6={isNowhereLandEra6}
          nowhereLandMatchIndex={nowhereLandMatchIndex}
          songMedia={songMedia}
          audioState={audioState}
          onToggleSongPreview={handleToggleSongPreview}
          onRemoveFromVault={handleRemoveFromVault}
          onPlayAudioSlot={playAudioSlot}
          onPlayBadgeAudio={playBadgeAudio}
          onStopAudio={() => audioCoordinator.stopAll()}
        />
      )}

      {/* Mobile Vintage Brass Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-[#CFA046] bg-[#16100A]/96 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-2xl grid-cols-3 px-2">
          <button
            type="button"
            onClick={() => setActiveTab('DUEL')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition cursor-pointer ${
              activeTab === 'DUEL' ? 'text-[#F6DC92]' : 'text-[#FFF6E4]/65 hover:text-[#FFF6E4]'
            }`}
          >
            <Swords className="h-5 w-5" />
            <span>Duel</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('RANKINGS')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition cursor-pointer ${
              activeTab === 'RANKINGS' ? 'text-[#F6DC92]' : 'text-[#FFF6E4]/65 hover:text-[#FFF6E4]'
            }`}
          >
            <Trophy className="h-5 w-5" />
            <span>Top 10/25/50</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('VAULT_BADGES')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition cursor-pointer ${
              activeTab === 'VAULT_BADGES'
                ? 'text-[#F6DC92]'
                : 'text-[#FFF6E4]/65 hover:text-[#FFF6E4]'
            }`}
          >
            <Award className="h-5 w-5" />
            <span>Vault &amp; Badges ({session.unlockedBadgeIds.length})</span>
          </button>
        </div>
      </nav>

      {/* Sequential Overlay Queue */}
      {currentOverlay &&
        (currentOverlay.type === 'ERA_COMPLETE' ||
          currentOverlay.type === 'ERA_GATE' ||
          currentOverlay.type === 'NOWHERE_LAND_GATE') && (
          <EraTransitionStageScreen
            overlay={currentOverlay}
            audioState={audioState}
            onReplayAudio={() => playOverlayAudio(currentOverlay)}
            onSkipAudio={() => audioCoordinator.stopAll()}
            onOpenVaultIntoNextEra={handleOpenVaultIntoNextEra}
            onContinue={popOverlay}
          />
        )}

      {currentOverlay && currentOverlay.type === 'BADGE_REVEAL' && (
        <BadgeCelebrationDialog
          event={currentOverlay.event}
          audioState={audioState}
          canSaveDefeatedToVault={Boolean(
            !session.inPlayoff &&
              !session.completed &&
              currentOverlay.event.defeatedSongId &&
              !session.nowhereLandVaultSongIds.includes(currentOverlay.event.defeatedSongId)
          )}
          onReplayAudio={() => playBadgeAudio(currentOverlay.event.badge)}
          onSkipAudio={() => audioCoordinator.stopAll()}
          onSaveDefeatedToVault={() => {
            const defeatedId = currentOverlay.event.defeatedSongId;
            popOverlay();
            if (defeatedId) {
              openVaultPromptForSong(defeatedId, false);
            }
          }}
          onContinue={popOverlay}
        />
      )}

      {currentOverlay && currentOverlay.type === 'VAULT_PROMPT' && (
        <NowhereLandVaultDialog
          prompt={currentOverlay}
          vaultedSongIds={session.nowhereLandVaultSongIds}
          songMedia={songMedia}
          onDismiss={popOverlay}
          onRemoveExistingVaultSong={handleVaultPrecheckRemove}
          onAnswerTrivia={handleAnswerVaultTrivia}
          onConfirmDirectSave={() => completeVaultSave(currentOverlay, null)}
          onReplaceVaultSong={(replaceId) => completeVaultSave(currentOverlay, replaceId)}
        />
      )}
    </div>
  );
}

export default App;
