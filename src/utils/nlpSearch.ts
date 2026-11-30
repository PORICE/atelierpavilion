/**
 * Natural language intent mapping utility for event rental search.
 * Maps conversational phrasing (e.g. 'white thing on the top of the table', 'red chair')
 * to normalized product keywords or categories.
 */

const INTENT_MAPPINGS: { pattern: RegExp; resolvedQuery: string }[] = [
  {
    pattern: /white thing.*table|table cloth|table runner|top of the table|linings|linen/i,
    resolvedQuery: 'table linens',
  },
  {
    pattern: /red chair|red seating|red seat/i,
    resolvedQuery: 'chiavari chairs',
  },
  {
    pattern: /white tent|big tent|canopy for wedding|wedding tent/i,
    resolvedQuery: 'clearspan tents',
  },
  {
    pattern: /party light|string light|bulbs|lighting|glow/i,
    resolvedQuery: 'festoon lighting',
  },
  {
    pattern: /sound|speaker|dj|music|audio|mic/i,
    resolvedQuery: 'DJ services',
  },
  {
    pattern: /kids|castle|bounce|jump|inflatable/i,
    resolvedQuery: 'inflatable castles',
  },
  {
    pattern: /balloon|decor|garland|arch/i,
    resolvedQuery: 'balloons',
  },
  {
    pattern: /money|queen|spraying|cash/i,
    resolvedQuery: 'money queens',
  },
  {
    pattern: /generator|power|electricity/i,
    resolvedQuery: 'event generators',
  },
  {
    pattern: /stage|platform|podium/i,
    resolvedQuery: 'stage hire',
  },
  {
    pattern: /dance floor|flooring/i,
    resolvedQuery: 'dance floors',
  },
  {
    pattern: /photo|selfie|camera|booth/i,
    resolvedQuery: 'photo booths',
  },
];

export function resolveNaturalLanguageQuery(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return '';

  for (const mapping of INTENT_MAPPINGS) {
    if (mapping.pattern.test(trimmed)) {
      return mapping.resolvedQuery;
    }
  }

  return trimmed;
}
