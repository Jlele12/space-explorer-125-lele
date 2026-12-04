// A small seeded PRNG (mulberry32) so a survey seed always lays down the same galaxy,
// and helpers the generator and the renderers share.

export function createRandom(seed) {
  let a = seed >>> 0;
  function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) {
      return lo + next() * (hi - lo);
    },
    int(lo, hi) {
      return Math.floor(range0(hi - lo + 1) + lo);
    },
    pick(list) {
      return list[Math.floor(range0(list.length))];
    },
    chance(p) {
      return next() < p;
    },
  };
  function range0(n) {
    return next() * n;
  }
}
