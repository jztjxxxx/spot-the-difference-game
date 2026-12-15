// scenes.js — level catalogue for Twinlight Atelier.
// Each level names its painter (in paint.js), its time budget, and the
// differences hidden in the right-hand panel. A difference is pure data:
// an id the painter checks, the spot a player must click (panel-local
// coordinates, panels are 596x492), a forgiving click radius, and a label
// revealed on the win card so a finished hunt teaches what was hiding.

export const PANEL_W = 596;
export const PANEL_H = 492;

export const LEVELS = [
  {
    id: 'harbor',
    name: 'Harbor at Dusk',
    subtitle: 'First light, last boats',
    seconds: 130,
    accent: '#ffb35c',
    differences: [
      { id: 'gull',    x: 148, y: 92,  r: 40, label: 'a gull slipped away' },
      { id: 'flag',    x: 274, y: 132, r: 36, label: 'the mast flag changed colour' },
      { id: 'sail',    x: 290, y: 237, r: 44, label: 'the sail stripe turned magenta' },
      { id: 'lamp',    x: 508, y: 128, r: 40, label: 'the lighthouse lamp went dark' },
      { id: 'barrel',  x: 92,  y: 428, r: 42, label: 'a barrel rolled off the dock' },
    ],
  },
  {
    id: 'glasshouse',
    name: 'The Glasshouse',
    subtitle: 'Orchids, ferns and one snail',
    seconds: 150,
    accent: '#7fe0a8',
    differences: [
      { id: 'pot',       x: 118, y: 128, r: 42, label: 'the hanging pot changed colour' },
      { id: 'butterfly', x: 438, y: 138, r: 40, label: 'the butterfly repainted its wings' },
      { id: 'snail',     x: 206, y: 262, r: 38, label: 'the snail left its leaf' },
      { id: 'orchid',    x: 486, y: 322, r: 42, label: 'an orchid bloom vanished' },
      { id: 'lily',      x: 312, y: 404, r: 42, label: 'a lily opened in the fountain' },
      { id: 'can',       x: 142, y: 418, r: 42, label: 'the watering can turned orange' },
    ],
  },
  {
    id: 'market',
    name: 'Night Market Lane',
    subtitle: 'Lanterns, noodles and a cat',
    seconds: 170,
    accent: '#ff7d9c',
    differences: [
      { id: 'lantern', x: 146, y: 130, r: 40, label: 'one lantern burns green now' },
      { id: 'star',    x: 518, y: 84,  r: 38, label: 'a paper star joined the sky' },
      { id: 'awning',  x: 112, y: 214, r: 46, label: 'the awning stripes turned blue' },
      { id: 'sign',    x: 474, y: 196, r: 42, label: 'the noodle sign became a star' },
      { id: 'banner',  x: 438, y: 306, r: 42, label: 'the banner traded dots for stripes' },
      { id: 'cat',     x: 128, y: 384, r: 42, label: 'the market cat wandered off' },
      { id: 'fruit',   x: 326, y: 332, r: 44, label: 'the oranges became apples' },
    ],
  },
  {
    id: 'cabin',
    name: 'Alpine Cabin',
    subtitle: 'Snow, smoke and a patient deer',
    seconds: 190,
    accent: '#9fd8ff',
    differences: [
      { id: 'moon',    x: 84,  y: 74,  r: 38, label: 'the moon thinned to a crescent' },
      { id: 'smoke',   x: 392, y: 128, r: 42, label: 'a smoke puff drifted away' },
      { id: 'pine',    x: 66,  y: 262, r: 42, label: 'the tall pine lost its snow cap' },
      { id: 'window',  x: 369, y: 312, r: 40, label: 'one cabin window went dark' },
      { id: 'deer',    x: 542, y: 322, r: 44, label: 'the deer grew a second antler' },
      { id: 'scarf',   x: 122, y: 386, r: 40, label: 'the snowman swapped its scarf' },
      { id: 'logs',    x: 214, y: 428, r: 42, label: 'a log left the woodpile' },
      { id: 'sled',    x: 448, y: 436, r: 44, label: 'the sled was repainted teal' },
    ],
  },
  {
    id: 'reef',
    name: 'The Coral Observatory',
    subtitle: 'Nine secrets under the glass sea',
    seconds: 215,
    accent: '#6fe3e0',
    differences: [
      { id: 'fish',     x: 152, y: 148, r: 42, label: 'one fish in the school turned gold' },
      { id: 'jelly',    x: 484, y: 128, r: 44, label: 'the jellyfish blushed violet' },
      { id: 'turtle',   x: 306, y: 196, r: 46, label: 'the turtle lost a shell spot' },
      { id: 'bubbles',  x: 226, y: 318, r: 40, label: 'a bubble column rose from the sand' },
      { id: 'seahorse', x: 364, y: 336, r: 40, label: 'the seahorse turned to face away' },
      { id: 'coral',    x: 524, y: 344, r: 42, label: 'the stag coral turned turquoise' },
      { id: 'anemone',  x: 182, y: 390, r: 42, label: 'an anemone bloom closed' },
      { id: 'starfish', x: 104, y: 442, r: 40, label: 'the starfish crept away' },
      { id: 'gem',      x: 436, y: 430, r: 42, label: 'the chest gem turned emerald' },
    ],
  },
];

export const TOTAL_DIFFERENCES = LEVELS.reduce((n, l) => n + l.differences.length, 0);
