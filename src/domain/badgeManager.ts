import { BEATLES_ERAS, BeatlesEraId } from '../model/beatlesModels';

export enum BadgeCategory {
  FOUR_WIN_POOL = 'FOUR_WIN_POOL',
  TEN_WIN_POOL = 'TEN_WIN_POOL',
  FIFTEEN_WIN_POOL = 'FIFTEEN_WIN_POOL',
  TWENTY_WIN_PEAK = 'TWENTY_WIN_PEAK',
  STREAK_BREAKER_POOL = 'STREAK_BREAKER_POOL',
  NOWHERE_LAND_VAULT_POOL = 'NOWHERE_LAND_VAULT_POOL',
}

export const BADGE_CATEGORY_TITLES: Record<BadgeCategory, string> = {
  [BadgeCategory.FOUR_WIN_POOL]: '4-Win Streak Pool',
  [BadgeCategory.TEN_WIN_POOL]: '10-Win Streak Pool',
  [BadgeCategory.FIFTEEN_WIN_POOL]: '15-Win Streak Pool',
  [BadgeCategory.TWENTY_WIN_PEAK]: '20-Win Peak',
  [BadgeCategory.STREAK_BREAKER_POOL]: 'Streak Breaker Pool',
  [BadgeCategory.NOWHERE_LAND_VAULT_POOL]: 'Nowhere Land Vault Pool',
};

export interface BadgeDef {
  id: string;
  eventType: string;
  badgeName: string;
  visualDescription: string;
  phrase: string;
  category: BadgeCategory;
  audioSlotKey: string;
  previewSongTitle: string;
  triggerSummary: string;
  imagePath: string;
  sampleStartMs: number;
  sampleDurationMs: number;
}

export const BADGE_SAMPLE_DURATION_MS = 10_000;
export const BADGE_SAMPLE_FADE_MS = 1_800;

export function formatAudioWindow(startMs: number, durationMs: number): string {
  const startSec = Math.max(0, Math.floor(startMs / 1000));
  const endSec = Math.max(startSec, Math.floor((startMs + durationMs) / 1000));
  const durSec = Math.max(1, Math.floor(durationMs / 1000));
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return `${fmt(startSec)}–${fmt(endSec)} (${durSec}s)`;
}

export const ALL_BADGES: BadgeDef[] = [
  // 1. 4-Win Pool
  {
    id: 'badge_three_faw',
    eventType: '4_win_streak',
    badgeName: 'The "Three, FAW!" Badge',
    visualDescription: 'Four classic black Beatle boots lined up side-by-side tapping the floor to count in a song.',
    phrase: 'One, Two, Three, Faw! Four wins in a row, and this track is just getting started!',
    category: BadgeCategory.FOUR_WIN_POOL,
    audioSlotKey: 'badge_three_faw',
    previewSongTitle: 'I Saw Her Standing There',
    triggerSummary: '4-Win Streak (Rotating)',
    imagePath: '/assets/images/img_badge_three_faw.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_ticket_to_ride',
    eventType: '4_win_streak',
    badgeName: 'The Ticket to Ride Badge',
    visualDescription: 'A vintage rectangular railway ticket with a classic punch hole and retro typography.',
    phrase: "You've got a ticket to ride! The streak is officially leaving the station.",
    category: BadgeCategory.FOUR_WIN_POOL,
    audioSlotKey: 'badge_ticket_to_ride',
    previewSongTitle: 'Ticket to Ride',
    triggerSummary: '4-Win Streak (Rotating)',
    imagePath: '/assets/images/img_badge_ticket_to_ride.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_fab_four',
    eventType: '4_win_streak',
    badgeName: 'The Fab Four Badge',
    visualDescription: 'The iconic Abbey Road crossing—four silhouettes walking in stride across a striped zebra crossing.',
    phrase: 'Meet the Fab Four! Four straight victories and the crowd is going wild.',
    category: BadgeCategory.FOUR_WIN_POOL,
    audioSlotKey: 'badge_fab_four',
    previewSongTitle: 'Come Together',
    triggerSummary: '4-Win Streak (Rotating)',
    imagePath: '/assets/images/img_badge_fab_four.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_dont_let_me_down',
    eventType: '4_win_streak',
    badgeName: "The Don't Let Me Down Badge",
    visualDescription: 'A minimalist silhouette of a vintage microphone standing alone on the edge of a brick rooftop.',
    phrase: "Four wins! Don't let me down now!",
    category: BadgeCategory.FOUR_WIN_POOL,
    audioSlotKey: 'badge_dont_let_me_down',
    previewSongTitle: "Don't Let Me Down",
    triggerSummary: '4-Win Streak (Rotating)',
    imagePath: '/assets/images/img_badge_dont_let_me_down.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },

  // 2. 10-Win Pool
  {
    id: 'badge_getting_better',
    eventType: '10_win_streak',
    badgeName: 'The Getting Better Badge',
    visualDescription: "Engraved antique brass medallion celebrating a Beatles History Test victory: I'm doing the best that I can!",
    phrase: "It's getting better all the time! 10 straight wins.",
    category: BadgeCategory.TEN_WIN_POOL,
    audioSlotKey: 'badge_getting_better',
    previewSongTitle: 'Getting Better',
    triggerSummary: '10-Win Streak (Rotating)',
    imagePath: '/assets/images/img_badge_getting_better.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_paperback_writer',
    eventType: '10_win_streak',
    badgeName: 'The Paperback Writer Badge',
    visualDescription: 'Engraved antique brass medallion with a vintage typewriter and musical parchment scrolling past the rim.',
    phrase: 'Dear Sir or Madam... this track is officially writing the history books with 10 straight wins!',
    category: BadgeCategory.TEN_WIN_POOL,
    audioSlotKey: 'badge_paperback_writer',
    previewSongTitle: 'Paperback Writer',
    triggerSummary: '10-Win Streak (Rotating)',
    imagePath: '/assets/images/img_badge_paperback_writer.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_walrus',
    eventType: '10_win_streak',
    badgeName: 'The Walrus Badge',
    visualDescription: 'Engraved antique brass medallion featuring a walrus in round spectacles wearing a Hello My Name Is Paul tag.',
    phrase: "Goo goo g'joob! 10 wins down, this track is the Walrus and nobody can stop it!",
    category: BadgeCategory.TEN_WIN_POOL,
    audioSlotKey: 'badge_walrus',
    previewSongTitle: 'I Am the Walrus',
    triggerSummary: '10-Win Streak (Rotating)',
    imagePath: '/assets/images/img_badge_walrus.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_yes_it_is',
    eventType: '10_win_streak',
    badgeName: 'The Yes It Is Badge',
    visualDescription: 'Engraved antique brass medallion with a golden sunburst thumbs-up reading Yes It Is, Yes It Is — Oh, Yes It Is, Yeah!',
    phrase: 'Yes it is, yes it is — oh, yes it is, yeah! 10 straight wins and nobody can argue!',
    category: BadgeCategory.TEN_WIN_POOL,
    audioSlotKey: 'badge_yes_it_is',
    previewSongTitle: 'Yes It Is',
    triggerSummary: '10-Win Streak (Rotating)',
    imagePath: '/assets/images/img_badge_yes_it_is.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },

  // 3. 15-Win Pool
  {
    id: 'badge_long_long_long',
    eventType: '15_win_streak',
    badgeName: 'The Long, Long, Long Badge',
    visualDescription: 'A minimalist vintage hourglass with the sand nearly run out, casting an exaggerated shadow across the floor.',
    phrase: "It's been a long, long, long time since anybody beat this track! 15 massive wins.",
    category: BadgeCategory.FIFTEEN_WIN_POOL,
    audioSlotKey: 'badge_long_long_long',
    previewSongTitle: 'Long, Long, Long',
    triggerSummary: '15-Win Streak (Rotating)',
    imagePath: '/assets/images/img_badge_long_long_long.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_long_and_winding_road',
    eventType: '15_win_streak',
    badgeName: 'The Long and Winding Road Badge',
    visualDescription: 'A minimalist winding road stretching backward into a rolling horizon framed by simple line-art hills.',
    phrase: '15 wins! This track has traveled a long and winding road to completely dominate the board.',
    category: BadgeCategory.FIFTEEN_WIN_POOL,
    audioSlotKey: 'badge_long_and_winding_road',
    previewSongTitle: 'The Long and Winding Road',
    triggerSummary: '15-Win Streak (Rotating)',
    imagePath: '/assets/images/img_badge_long_and_winding_road.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },

  // 4. 20-Win Peak
  {
    id: 'badge_helter_skelter',
    eventType: '20_win_streak',
    badgeName: 'The Helter Skelter Badge',
    visualDescription: 'A tall, twisting, vintage carnival slide spiraling downward.',
    phrase: '20 Wins! You are officially at the top of the slide, Helter! Absolute board dominance.',
    category: BadgeCategory.TWENTY_WIN_PEAK,
    audioSlotKey: 'badge_helter_skelter',
    previewSongTitle: 'Helter Skelter',
    triggerSummary: '20-Win Peak (Fixed)',
    imagePath: '/assets/images/img_badge_helter_skelter.png',
    sampleStartMs: 262_000,
    sampleDurationMs: 8_000,
  },

  // 5. Streak Breaker Pool
  {
    id: 'badge_maxwells_silver_hammer',
    eventType: 'streak_broken',
    badgeName: "The Maxwell's Silver Hammer Badge",
    visualDescription: 'A gleaming stylized silver hammer caught in mid-swing with a comic-book impact burst behind it.',
    phrase: "You've been knocked out by Maxwell's Silver Hammer!",
    category: BadgeCategory.STREAK_BREAKER_POOL,
    audioSlotKey: 'badge_maxwells_silver_hammer',
    previewSongTitle: "Maxwell's Silver Hammer",
    triggerSummary: 'Streak Breaker (Rotating)',
    imagePath: '/assets/images/img_badge_maxwells_silver_hammer.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_taxman',
    eventType: 'streak_broken',
    badgeName: 'The Taxman Badge',
    visualDescription: 'A vintage canvas bank bag with a pound sterling symbol and a shiny gold coin.',
    phrase: 'Let me tell you how it will be... the Taxman just claimed your winning streak!',
    category: BadgeCategory.STREAK_BREAKER_POOL,
    audioSlotKey: 'badge_taxman',
    previewSongTitle: 'Taxman',
    triggerSummary: 'Streak Breaker (Rotating)',
    imagePath: '/assets/images/img_badge_taxman.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_get_back',
    eventType: 'streak_broken',
    badgeName: 'The Get Back Badge',
    visualDescription: 'A bold pop-art hand pointing firmly off-screen from a brick rooftop.',
    phrase: 'Get back to where you once belonged! This streak is officially over.',
    category: BadgeCategory.STREAK_BREAKER_POOL,
    audioSlotKey: 'badge_get_back',
    previewSongTitle: 'Get Back',
    triggerSummary: 'Streak Breaker (Rotating)',
    imagePath: '/assets/images/img_badge_get_back.png',
    sampleStartMs: 131_000,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_warm_gun',
    eventType: 'streak_broken',
    badgeName: 'The Warm Gun Badge',
    visualDescription: 'A vintage 1960s pop-art tin toy pistol with a comic-book BANG! flag popping out of the barrel.',
    phrase: 'Bang bang, shoot shoot! Your winning streak just got shot down.',
    category: BadgeCategory.STREAK_BREAKER_POOL,
    audioSlotKey: 'badge_warm_gun',
    previewSongTitle: 'Happiness Is a Warm Gun',
    triggerSummary: 'Streak Breaker (Rotating)',
    imagePath: '/assets/images/img_badge_warm_gun.png',
    sampleStartMs: 121_000,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_hello_goodbye',
    eventType: 'streak_broken',
    badgeName: 'The Hello, Goodbye Badge',
    visualDescription: 'Engraved antique brass medallion of a British bobby blowing a whistle with hand raised.',
    phrase: "You say yes, the voters say no! It's time to say Hello to a new track, and Goodbye to that streak.",
    category: BadgeCategory.STREAK_BREAKER_POOL,
    audioSlotKey: 'badge_hello_goodbye',
    previewSongTitle: 'Hello, Goodbye',
    triggerSummary: 'Streak Breaker (Rotating)',
    imagePath: '/assets/images/img_badge_hello_goodbye.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_besame_mucho',
    eventType: 'streak_broken',
    badgeName: 'The Bésame Mucho Badge',
    visualDescription: 'Engraved antique brass medallion reading Cha-Cha Boom! with a 1960s figure blowing a kiss goodbye.',
    phrase: 'Cha-cha boom! Kiss that winning streak goodbye!',
    category: BadgeCategory.STREAK_BREAKER_POOL,
    audioSlotKey: 'badge_besame_mucho',
    previewSongTitle: 'Bésame Mucho',
    triggerSummary: 'Streak Breaker (Rotating)',
    imagePath: '/assets/images/img_badge_besame_mucho.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },

  // 6. Nowhere Land Vault Pool
  {
    id: 'badge_help',
    eventType: 'vault_save',
    badgeName: 'The Help! Badge',
    visualDescription: "Engraved antique brass medallion shouting Won't You Help Me? Please Please.",
    phrase: "Won't you please, please help me! Track rescued to the Nowhere Land Vault.",
    category: BadgeCategory.NOWHERE_LAND_VAULT_POOL,
    audioSlotKey: 'badge_help',
    previewSongTitle: 'Help!',
    triggerSummary: 'Nowhere Land Vault (Rotating)',
    imagePath: '/assets/images/img_badge_help.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_hide_your_love_away',
    eventType: 'vault_save',
    badgeName: 'The Hide Your Love Away Badge',
    visualDescription: 'Engraved antique brass medallion showing an iron safe guarding a locked heart and golden key.',
    phrase: "Hey! You've got to hide your love away. Safely locked in the Nowhere Land Vault.",
    category: BadgeCategory.NOWHERE_LAND_VAULT_POOL,
    audioSlotKey: 'badge_hide_your_love_away',
    previewSongTitle: "You've Got to Hide Your Love Away",
    triggerSummary: 'Nowhere Land Vault (Rotating)',
    imagePath: '/assets/images/img_badge_hide_your_love_away.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_got_to_get_you_into_my_life',
    eventType: 'vault_save',
    badgeName: 'The Got To Get You Into My Life Badge',
    visualDescription: 'Engraved antique brass medallion of a cowboy swinging a lasso beyond the rim.',
    phrase: 'Ooh, you were meant to be near me! Saved forever in the Nowhere Land Vault.',
    category: BadgeCategory.NOWHERE_LAND_VAULT_POOL,
    audioSlotKey: 'badge_got_to_get_you_into_my_life',
    previewSongTitle: 'Got to Get You Into My Life',
    triggerSummary: 'Nowhere Land Vault (Rotating)',
    imagePath: '/assets/images/img_badge_got_to_get_you_into_my_life.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_hold_me_tight',
    eventType: 'vault_save',
    badgeName: 'The Hold Me Tight Badge',
    visualDescription: 'Engraved antique brass medallion of a vintage 1960s dance couple.',
    phrase: 'Hold me tight! You never let this track go. Safe inside the Nowhere Land Vault.',
    category: BadgeCategory.NOWHERE_LAND_VAULT_POOL,
    audioSlotKey: 'badge_hold_me_tight',
    previewSongTitle: 'Hold Me Tight',
    triggerSummary: 'Nowhere Land Vault (Rotating)',
    imagePath: '/assets/images/img_badge_hold_me_tight.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
  {
    id: 'badge_honey_pie',
    eventType: 'vault_save',
    badgeName: 'The Honey Pie Badge',
    visualDescription: 'Engraved antique brass medallion featuring a warm golden berry pie and honeybees.',
    phrase: 'Come back to me, Honey Pie! Safely tucked away in the Nowhere Land Vault.',
    category: BadgeCategory.NOWHERE_LAND_VAULT_POOL,
    audioSlotKey: 'badge_honey_pie',
    previewSongTitle: 'Honey Pie',
    triggerSummary: 'Nowhere Land Vault (Rotating)',
    imagePath: '/assets/images/img_badge_honey_pie.png',
    sampleStartMs: 0,
    sampleDurationMs: 10_000,
  },
];

const BADGE_BY_ID = new Map<string, BadgeDef>(ALL_BADGES.map((b) => [b.id, b]));

export function findBadgeById(id: string): BadgeDef | undefined {
  return BADGE_BY_ID.get(id);
}

export interface NowhereLandVaultVariant {
  id: string;
  promptTitle: string;
  songTitle: string;
  phrase: string;
  pairedBadge: BadgeDef;
  audioSlotKey: string;
}

export const NOWHERE_LAND_VAULT_VARIANTS: NowhereLandVaultVariant[] = [
  {
    id: 'vault_help',
    promptTitle: "Won't You Please, Please Help Me",
    songTitle: 'Help!',
    phrase: 'Answer a Beatles trivia question correctly to open the Nowhere Land Vault and save this song to reconsider later.',
    pairedBadge: BADGE_BY_ID.get('badge_help')!,
    audioSlotKey: 'badge_help',
  },
  {
    id: 'vault_hide_love',
    promptTitle: "Hey, You've Got to Hide Your Love Away",
    songTitle: "You've Got to Hide Your Love Away",
    phrase: 'Too good to lose right now? Pass a Beatles trivia question to unlock the Vault and hide this favorite away for a later era.',
    pairedBadge: BADGE_BY_ID.get('badge_hide_your_love_away')!,
    audioSlotKey: 'badge_hide_your_love_away',
  },
  {
    id: 'vault_near_me',
    promptTitle: 'You Were Meant to Be Near Me',
    songTitle: 'Got to Get You Into My Life',
    phrase: 'Want to keep this classic in contention? Answer one Beatles trivia question to unlock the Nowhere Land Vault.',
    pairedBadge: BADGE_BY_ID.get('badge_got_to_get_you_into_my_life')!,
    audioSlotKey: 'badge_got_to_get_you_into_my_life',
  },
  {
    id: 'vault_hold_me_tight',
    promptTitle: 'Hold Me Tight',
    songTitle: 'Hold Me Tight',
    phrase: 'Hold tight to this track! Nail a Beatles trivia question to open the Vault and bring it back in a future era.',
    pairedBadge: BADGE_BY_ID.get('badge_hold_me_tight')!,
    audioSlotKey: 'badge_hold_me_tight',
  },
  {
    id: 'vault_honey_pie',
    promptTitle: 'Come Back to Me, Honey Pie',
    songTitle: 'Honey Pie',
    phrase: 'Sweet as Honey Pie! Answer a Beatles trivia question correctly to unlock the Vault and shelter this song for later.',
    pairedBadge: BADGE_BY_ID.get('badge_honey_pie')!,
    audioSlotKey: 'badge_honey_pie',
  },
];

export interface AudioSlotSpec {
  slotKey: string;
  group: string;
  label: string;
  songTitle: string;
  songHint: string;
  allowQuarrymen?: boolean;
  startMs: number;
  durationMs: number;
  preferredSearchQuery?: string;
}

export const LANDING_INTRO_KEY = 'intro_helter_skelter';
export const ERA_6_NOWHERE_LAND_KEY = 'era_6_nowhere_land_nowhere_man';

export const ALL_AUDIO_SLOTS: AudioSlotSpec[] = [
  {
    slotKey: LANDING_INTRO_KEY,
    group: 'Title Screen',
    label: 'Title Screen Intro',
    songTitle: 'Helter Skelter',
    songHint: 'Helter Skelter · 0:00–0:10 (10s)',
    startMs: 0,
    durationMs: 10_000,
  },
  ...BEATLES_ERAS.map((era) => ({
    slotKey: era.audioSlotKey,
    group: 'Era Transition Gates',
    label: `Era ${era.number} Gate · ${era.title}`,
    songTitle: era.gateSongTitle,
    songHint: `${era.gateSongTitle} · ${formatAudioWindow(era.gateStartMs, era.gateDurationMs)}`,
    allowQuarrymen: era.id === BeatlesEraId.ERA_1_EARLY_YEARS,
    startMs: era.gateStartMs,
    durationMs: era.gateDurationMs,
    preferredSearchQuery: era.preferredSearchQuery,
  })),
  ...ALL_BADGES.map((badge) => ({
    slotKey: badge.audioSlotKey,
    group: BADGE_CATEGORY_TITLES[badge.category],
    label: badge.badgeName,
    songTitle: badge.previewSongTitle,
    songHint: `${badge.previewSongTitle} · ${formatAudioWindow(badge.sampleStartMs, badge.sampleDurationMs)} (${badge.triggerSummary})`,
    startMs: badge.sampleStartMs,
    durationMs: badge.sampleDurationMs,
  })),
];

export interface BadgeEvent {
  badge: BadgeDef;
  songTitle?: string;
  defeatedSongTitle?: string;
  defeatedSongId?: string;
  streakCount: number;
}

const fourWinPool = ALL_BADGES.filter((b) => b.category === BadgeCategory.FOUR_WIN_POOL);
const tenWinPool = ALL_BADGES.filter((b) => b.category === BadgeCategory.TEN_WIN_POOL);
const fifteenWinPool = ALL_BADGES.filter((b) => b.category === BadgeCategory.FIFTEEN_WIN_POOL);
const streakBreakerPool = ALL_BADGES.filter((b) => b.category === BadgeCategory.STREAK_BREAKER_POOL);
const vaultSavePool = ALL_BADGES.filter((b) => b.category === BadgeCategory.NOWHERE_LAND_VAULT_POOL);

const lastIndices = {
  four: -1,
  ten: -1,
  fifteen: -1,
  breaker: -1,
  vaultVariant: -1,
  vaultBadge: -1,
};

function pickRotating<T>(pool: T[], key: keyof typeof lastIndices): T {
  if (pool.length <= 1) return pool[0];
  let idx = Math.floor(Math.random() * pool.length);
  if (idx === lastIndices[key]) {
    idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
  }
  lastIndices[key] = idx;
  return pool[idx];
}

export function evaluateStreakMilestone(newStreak: number, championSongTitle: string): BadgeEvent | null {
  switch (newStreak) {
    case 4:
      return { badge: pickRotating(fourWinPool, 'four'), songTitle: championSongTitle, streakCount: 4 };
    case 10:
      return { badge: pickRotating(tenWinPool, 'ten'), songTitle: championSongTitle, streakCount: 10 };
    case 15:
      return { badge: pickRotating(fifteenWinPool, 'fifteen'), songTitle: championSongTitle, streakCount: 15 };
    case 20:
      return { badge: BADGE_BY_ID.get('badge_helter_skelter')!, songTitle: championSongTitle, streakCount: 20 };
    default:
      return null;
  }
}

export function evaluateStreakBreaker(
  previousStreak: number,
  previousChampionBadgeTier: number,
  defeatedChampionTitle: string,
  newWinnerTitle: string,
  defeatedChampionId?: string
): BadgeEvent | null {
  if (previousChampionBadgeTier < 4 && previousStreak < 4) return null;
  return {
    badge: pickRotating(streakBreakerPool, 'breaker'),
    songTitle: newWinnerTitle,
    defeatedSongTitle: defeatedChampionTitle,
    defeatedSongId: defeatedChampionId,
    streakCount: previousStreak,
  };
}

export function pickNowhereLandVaultVariant(): NowhereLandVaultVariant {
  return pickRotating(NOWHERE_LAND_VAULT_VARIANTS, 'vaultVariant');
}

export function evaluateVaultSaveBadge(
  savedSongTitle: string,
  streakCount: number,
  preferredBadge?: BadgeDef
): BadgeEvent {
  const badge =
    preferredBadge && preferredBadge.category === BadgeCategory.NOWHERE_LAND_VAULT_POOL
      ? preferredBadge
      : pickRotating(vaultSavePool, 'vaultBadge');
  return {
    badge,
    songTitle: savedSongTitle,
    streakCount,
  };
}
