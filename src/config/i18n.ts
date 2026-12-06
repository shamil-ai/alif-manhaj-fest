/**
 * Central UI Copy Dictionary (English-only)
 * ---------------------------------------------------------------------------
 * Keep all UI labels and copy here so text can be edited cleanly.
 */

export type SupportedLocale = "en";

export interface TranslationDictionary {
  common: {
    appName: string;
    loading: string;
    searchPlaceholder: string;
    viewAll: string;
    back: string;
    close: string;
    downloadImage: string;
    published: string;
    live: string;
    upcoming: string;
    completed: string;
  };
  nav: {
    home: string;
    programs: string;
    results: string;
    leaderboard: string;
    schedule: string;
    gallery: string;
    findMe: string;
    adminPortal: string;
    teamPortal: string;
    judgePortal: string;
  };
  hero: {
    eyebrow: string;
    checkResults: string;
    exploreSchedule: string;
    countdownTitle: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    festivalLiveNow: string;
  };
  about: {
    heading: string;
    subheading: string;
    statDays: string;
    statStages: string;
    statPrograms: string;
    statTeams: string;
  };
  offerings: {
    heading: string;
    subheading: string;
    creativeArtsTitle: string;
    creativeArtsDesc: string;
    stageEventsTitle: string;
    stageEventsDesc: string;
    exploreItems: string;
  };
  results: {
    heading: string;
    latestTickerLabel: string;
    selectCategory: string;
    selectItem: string;
    searchCandidate: string;
    firstPlace: string;
    secondPlace: string;
    thirdPlace: string;
    pointsLabel: string;
    gradeLabel: string;
    noPublishedResults: string;
  };
  leaderboard: {
    heading: string;
    liveBadge: string;
    podiumTitle: string;
    standingsTitle: string;
    rank: string;
    team: string;
    points: string;
    podiumCounts: string;
  };
  schedule: {
    heading: string;
    filterByDay: string;
    filterByStage: string;
    allDays: string;
    allStages: string;
  };
  gallery: {
    heading: string;
    allEvents: string;
  };
  footer: {
    contactHeading: string;
    quickPortals: string;
    viewOnMap: string;
    rightsReserved: string;
  };
}

const EN_TRANSLATIONS: TranslationDictionary = {
  common: {
    appName: "Festival Portal",
    loading: "Loading festival data...",
    searchPlaceholder: "Search...",
    viewAll: "View All",
    back: "Back",
    close: "Close",
    downloadImage: "Download Result Image",
    published: "Published",
    live: "Live",
    upcoming: "Scheduled",
    completed: "Completed",
  },
  nav: {
    home: "Home",
    programs: "Programs",
    results: "Results",
    leaderboard: "Leaderboard",
    schedule: "Schedule",
    gallery: "Gallery",
    findMe: "Search",
    adminPortal: "Admin",
    teamPortal: "Team Portal",
    judgePortal: "Judge Portal",
  },
  hero: {
    eyebrow: "Annual Arts & Literary Festival",
    checkResults: "Check Results",
    exploreSchedule: "View Schedule",
    countdownTitle: "Festival Begins In",
    days: "Days",
    hours: "Hours",
    minutes: "Mins",
    seconds: "Secs",
    festivalLiveNow: "Festival In Progress",
  },
  about: {
    heading: "About the Festival",
    subheading: "Celebrating scholarship, eloquence, and creative spirit",
    statDays: "Festival Days",
    statStages: "Active Stages",
    statPrograms: "Total Programs",
    statTeams: "Competing Teams",
  },
  offerings: {
    heading: "What Is Waiting For You",
    subheading: "Two vibrant arenas of intellectual and artistic expression",
    creativeArtsTitle: "Creative Arts & Off-Stage",
    creativeArtsDesc:
      "Essay writing, Arabic calligraphy, poetry composition, quiz, poster design, and literary craftsmanship.",
    stageEventsTitle: "Stage Performances",
    stageEventsDesc:
      "Qira'ath, multilingual oratory, Burda & Mappila songs, debate, panel symposiums, and group presentations.",
    exploreItems: "Browse Events",
  },
  results: {
    heading: "Official Results",
    latestTickerLabel: "Latest Published",
    selectCategory: "Select Category",
    selectItem: "Select Competition Item",
    searchCandidate: "Search by candidate name or chest no...",
    firstPlace: "1st Place",
    secondPlace: "2nd Place",
    thirdPlace: "3rd Place",
    pointsLabel: "pts",
    gradeLabel: "Grade",
    noPublishedResults: "No published results match your selection yet.",
  },
  leaderboard: {
    heading: "Team Leaderboard",
    liveBadge: "Live Updating",
    podiumTitle: "Championship Podium",
    standingsTitle: "Overall Team Standings",
    rank: "Rank",
    team: "Team",
    points: "Points",
    podiumCounts: "1st / 2nd / 3rd",
  },
  schedule: {
    heading: "Festival Schedule",
    filterByDay: "Filter by Day",
    filterByStage: "Filter by Stage",
    allDays: "All Days",
    allStages: "All Stages",
  },
  gallery: {
    heading: "Festival Gallery",
    allEvents: "All Moments",
  },
  footer: {
    contactHeading: "Contact & Venue",
    quickPortals: "Portals",
    viewOnMap: "Open in Google Maps",
    rightsReserved: "All rights reserved.",
  },
};

export const TRANSLATIONS: Record<SupportedLocale, TranslationDictionary> = {
  en: EN_TRANSLATIONS,
};

export function getTranslations(_locale?: SupportedLocale): TranslationDictionary {
  return EN_TRANSLATIONS;
}
