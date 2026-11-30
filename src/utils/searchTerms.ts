const COMMON_TERMS = [
  'Chiavari chairs',
  'Balloons',
  'Inflatable castles',
  'DJ services',
  'chairs',
  'tents',
  'lighting',
  'suppliers',
  'tables',
  'money queens',
  'sound systems',
];

const FREQUENT_TERMS = [
  'chiavari chairs',
  'cross-back chairs',
  'clearspan tents',
  'sailcloth tents',
  'festoon lighting',
  'banquet tables',
  'cocktail tables',
  'table linens',
  'lounge seating',
  'stage hire',
  'dance floors',
  'photo booths',
  'LED screens',
  'wireless microphones',
  'balloon arches',
  'wedding decor',
  'corporate events',
  'birthday parties',
  'Nairobi suppliers',
  'Mombasa suppliers',
  'garden receptions',
  'cocktail bars',
  'red carpets',
  'candelabras',
  'uplighting',
  'event generators',
  'crowd control barriers',
  'bridal showers',
  'kids parties',
  'product launches',
];

const SPECIALTY_TERMS = [
  'bentwood chairs',
  'folding chairs',
  'bar stools',
  'oak banquet tables',
  'highboy tables',
  'travertine coffee tables',
  'velvet lounges',
  'boucle sofas',
  'pop-up canopies',
  'clear-roof pavilions',
  'marquees',
  'canopy tents',
  'string lights',
  'fairy lights',
  'uplights',
  'moving head lights',
  'spotlights',
  'laser lighting',
  'candlelight decor',
  'lanterns',
  'table runners',
  'charger plates',
  'glassware',
  'cutlery sets',
  'stoneware settings',
  'linen napkins',
  'PA systems',
  'subwoofers',
  'digital mixers',
  'headset microphones',
  'speaker stacks',
  'DJ booths',
  'CDJ decks',
  'karaoke systems',
  'live bands',
  'saxophonists',
  'MCs and hosts',
  'money queen performers',
  'dancers and entertainers',
  'bouncy castles',
  'inflatable slides',
  'inflatable obstacle courses',
  'balloon garlands',
  'balloon walls',
  'balloon columns',
  'helium balloons',
  'foam party setups',
  'popcorn machines',
  'cotton candy carts',
  'shaved ice machines',
  'coffee carts',
  'selfie stations',
  'photo backdrops',
  'step-and-repeat banners',
  'flower walls',
  'wedding arches',
  'aisle decor',
  'table centerpieces',
  'vintage rugs',
  'event signage',
  'stanchions and ropes',
  'queue barriers',
  'security fencing',
  'power distribution',
  'extension cables',
  'cable ramps',
  'industrial fans',
  'portable heaters',
  'marquee heaters',
  'wet weather marquees',
  'venue styling',
  'event furniture',
  'corporate seating',
  'conference setups',
  'award ceremony staging',
  'launch event staging',
  'garden party rentals',
  'Nakuru suppliers',
  'Eldoret suppliers',
  'Thika suppliers',
  'Nanyuki suppliers',
  'Kisumu suppliers',
];

interface WeightedTerm {
  term: string;
  weight: number;
}

const WEIGHTED_TERMS: WeightedTerm[] = [
  ...COMMON_TERMS.map((term) => ({ term, weight: 5 })),
  ...FREQUENT_TERMS.map((term) => ({ term, weight: 2 })),
  ...SPECIALTY_TERMS.map((term) => ({ term, weight: 1 })),
];

/**
 * 200 rotating search prompts. Common rentals repeat more often, while the
 * list still cycles through a broad set of event needs.
 */
export const ROTATING_SEARCH_TERMS: string[] = (() => {
  const result: string[] = [];
  let remaining = WEIGHTED_TERMS.map((entry) => entry.weight);
  let guard = 0;

  while (result.length < 200 && guard < 2000) {
    guard += 1;
    if (remaining.every((weight) => weight === 0)) {
      remaining = WEIGHTED_TERMS.map((entry) => entry.weight);
    }

    for (
      let index = 0;
      index < WEIGHTED_TERMS.length && result.length < 200;
      index += 1
    ) {
      if (remaining[index] === 0) continue;
      const term = WEIGHTED_TERMS[index].term;
      if (result[result.length - 1] === term) continue;
      result.push(term);
      remaining[index] -= 1;
    }
  }

  return result;
})();

function singularize(value: string): string {
  if (value.endsWith('ies') && value.length > 4) return `${value.slice(0, -3)}y`;
  if (value.endsWith('ses') && value.length > 4) return value.slice(0, -2);
  if (value.endsWith('s') && value.length > 2 && !value.endsWith('ss')) {
    return value.slice(0, -1);
  }
  return value;
}

/** Matches exact terms and simple singular/plural variants, e.g. chairs/chair. */
export function matchesSearchTerm(haystack: string, query: string): boolean {
  const hay = haystack.toLowerCase();
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (hay.includes(q)) return true;
  return hay.includes(singularize(q));
}
