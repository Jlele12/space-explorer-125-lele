// Procedural names for the survey chart: every star system, planet, anomaly and station
// gets an original name built from syllable banks, never copied from any existing game.

const HEADS = ['Ver', 'Ath', 'Ori', 'Nyx', 'Cal', 'Zeph', 'Eri', 'Thal', 'Vos', 'Lyr', 'Kan', 'Ume', 'Dra', 'Hal', 'Oph', 'Sera', 'Mira', 'Cor', 'Ael', 'Tess'];
const MIDS = ['a', 'e', 'i', 'o', 'u', 'ae', 'ia', 'ei', 'ou'];
const TAILS = ['n', 'r', 's', 'th', 'l', 'd', 'm', 'x', 'ra', 'ne', 'lis', 'dar', 'vex', 'ryn', 'sha', 'wen'];
const REGIONS = ['Reach', 'Expanse', 'Verge', 'Drift', 'Shoal', 'Expanse', 'Hollow', 'Span', 'Marches', 'Fringe'];
const GREEK = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa'];

const PLANET_KINDS = {
  rocky: 'Rocky',
  ocean: 'Ocean',
  ice: 'Ice',
  gas: 'Gas Giant',
  ember: 'Ember',
  garden: 'Garden',
};

const ANOMALY_KINDS = [
  'a signal repeating in prime intervals',
  'a ring of shattered ice in a wrong orbit',
  'a magnetic wound in the crust',
  'a grove of glass trees on the night side',
  'a beacon older than the chart itself',
  'a storm that never moves',
  'a moonlet trail that ends mid-orbit',
  'an echo of the survey ship’s own hull code',
];

export function systemName(rng) {
  return `${name(rng)} ${rng.pick(REGIONS)}`;
}

export function planetName(rng) {
  return `${name(rng)}-${rng.int(2, 9)}`;
}

export function planetKindLabel(kind) {
  return PLANET_KINDS[kind] ?? 'Unknown';
}

export function anomalyText(rng) {
  return rng.pick(ANOMALY_KINDS);
}

export function stationName(rng) {
  return `${rng.pick(GREEK)} Relay`;
}

export function gateName() {
  return 'The Lumen Gate';
}

function name(rng) {
  return rng.pick(HEADS) + rng.pick(MIDS) + rng.pick(TAILS);
}
