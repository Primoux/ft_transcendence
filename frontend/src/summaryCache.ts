import type { SummaryEntity } from './types/game';

export const defaultSummary: SummaryEntity = {
  legStatus: false,
  comp: {
    manaValue: 'incorrect',
    colorIdentity: 'incorrect',
    types: 'incorrect',
    subtypes: 'incorrect',
    power: 'incorrect',
    toughness: 'incorrect',
    legStatus: 'incorrect',
    rarity: 'incorrect',
    releaseSet: 'incorrect',
    releaseYear: 'incorrect',
  },
  show: true,
};

type SummaryCache = {
  version: string;
  summary: SummaryEntity;
};

function checkDate(dateString: string): boolean {
  const cachedDate = new Date(dateString);
  const today = new Date();

  return (
    cachedDate.getFullYear() === today.getFullYear() &&
    cachedDate.getMonth() === today.getMonth() &&
    cachedDate.getDate() === today.getDate()
  );
}

export function getSummaryEntity(userId: string): SummaryEntity {
  const summary = localStorage.getItem(`summary_${userId}`);
  if (!summary) {
    return defaultSummary;
  }

  try {
    const cache = JSON.parse(summary) as SummaryCache;
    if (!checkDate(cache.version)) {
      return defaultSummary;
    }
    return cache.summary;
  } catch {
    console.error('Error while parsing cached summary');
    return defaultSummary;
  }
}

export function setSummaryEntity(summary: SummaryEntity, userId: string) {
  const cache: SummaryCache = {
    version: new Date().toISOString(),
    summary,
  };
  localStorage.setItem(`summary_${userId}`, JSON.stringify(cache));
}
