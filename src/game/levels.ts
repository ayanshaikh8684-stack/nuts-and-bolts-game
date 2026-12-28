import { HoleDef, LevelDef, PlankDef, PlankShape, WoodStyle } from './types';

function h(id: string, x: number, y: number): HoleDef {
  return { id, x, y };
}

/**
 * Builds a perfectly aligned plank spanning from the first hole to the last hole
 * in `holeIds`, extending past both endpoints by `overhang`.
 */
function beam(
  id: string,
  holes: HoleDef[],
  holeIds: string[],
  layer: number,
  wood: WoodStyle,
  thickness = 38,
  overhang = 27,
  shape: PlankShape = 'rounded',
): PlankDef {
  const byId = new Map(holes.map((hole) => [hole.id, hole]));
  const first = byId.get(holeIds[0]);
  const last = byId.get(holeIds[holeIds.length - 1]);
  if (!first || !last) {
    throw new Error(`Invalid holeIds for plank ${id}: ${holeIds.join(', ')}`);
  }
  const dx = last.x - first.x;
  const dy = last.y - first.y;
  const dist = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return {
    id,
    cx: (first.x + last.x) / 2,
    cy: (first.y + last.y) / 2,
    width: dist + overhang * 2,
    height: thickness,
    angle,
    layer,
    wood,
    holeIds,
    shape,
  };
}

function makeLevel(def: LevelDef): LevelDef {
  return def;
}

// ---------------------------------------------------------------------------
// 24 Handcrafted Levels — verified solvable via src/game/solver.ts
// ---------------------------------------------------------------------------

// L1: First Plank (1 horizontal oak plank, 2 screws, 2 empty holes)
const level1Holes = [
  h('a', 96, 186),
  h('b', 264, 186),
  h('e1', 124, 304),
  h('e2', 236, 304),
];

// L2: Twin Rails (2 parallel planks, 4 screws, 2 empty holes)
const level2Holes = [
  h('a', 96, 138),
  h('b', 264, 138),
  h('c', 96, 236),
  h('d', 264, 236),
  h('e1', 122, 340),
  h('e2', 238, 340),
];

// L3: Overpass (2 crossing planks — top plank cleanly hides a lower screw hole if angled,
// here the top oak beam crosses right over the middle of the walnut beam)
const level3Holes = [
  h('t', 180, 96),
  h('m', 180, 212),
  h('b', 180, 328),
  h('l', 78, 212),
  h('r', 282, 212),
  h('e1', 84, 108),
  h('e2', 276, 326),
];

// L4: Timber Peak (3-plank triangle sharing corners)
const level4Holes = [
  h('top', 180, 98),
  h('bl', 88, 280),
  h('br', 272, 280),
  h('e1', 180, 360),
  h('e2', 88, 136),
  h('e3', 272, 136),
];

// L5: Corner Brace (3 planks: top, bottom, diagonal brace)
const level5Holes = [
  h('a', 92, 114),
  h('b', 268, 114),
  h('c', 92, 282),
  h('d', 268, 282),
  h('e1', 180, 362),
  h('e2', 92, 198),
  h('e3', 268, 198),
];

// L6: Triple Deck (3 horizontal slats + center walnut vertical strut behind middle bar)
const level6Holes = [
  h('l1', 86, 124),
  h('r1', 274, 124),
  h('l2', 86, 222),
  h('r2', 274, 222),
  h('l3', 86, 320),
  h('r3', 274, 320),
  h('e1', 180, 68),
  h('e2', 180, 382),
];

// L7: Workshop Cross (central vertical post under two horizontal bars)
const level7Holes = [
  h('p1', 180, 92),
  h('p2', 180, 214),
  h('p3', 180, 336),
  h('l1', 78, 154),
  h('r1', 282, 154),
  h('l2', 78, 274),
  h('r2', 282, 274),
  h('e1', 78, 84),
  h('e2', 282, 84),
  h('e3', 78, 356),
];

// L8: Sawhorse (X-frame with horizontal crossbar)
const level8Holes = [
  h('tl', 84, 102),
  h('tr', 276, 102),
  h('ml', 84, 220),
  h('c', 180, 220),
  h('mr', 276, 220),
  h('bl', 84, 338),
  h('br', 276, 338),
  h('e1', 180, 66),
  h('e2', 180, 376),
  h('e3', 180, 142),
];

// L9: Lattice Gate (5 planks woven across 3 layers)
const level9Holes = [
  h('tl', 98, 118),
  h('tr', 262, 118),
  h('ml', 98, 220),
  h('mr', 262, 220),
  h('bl', 98, 322),
  h('br', 262, 322),
  h('e1', 180, 70),
  h('e2', 180, 372),
];

// L10: Diamond Lock (5 planks: diamond ring over diagonal brace)
const level10Holes = [
  h('n', 180, 92),
  h('w', 76, 220),
  h('e', 284, 220),
  h('s', 180, 348),
  h('nw', 106, 128),
  h('se', 254, 312),
  h('e1', 268, 118),
  h('e2', 92, 322),
];

// L11: Stepped Shutters (4 staggered overlapping slats)
const level11Holes = [
  h('a1', 74, 108),
  h('a2', 238, 108),
  h('b1', 122, 182),
  h('b2', 286, 182),
  h('c1', 74, 256),
  h('c2', 238, 256),
  h('d1', 122, 330),
  h('d2', 286, 330),
  h('e1', 286, 92),
  h('e2', 74, 348),
];

// L12: Z-Bracket (4 interlocking planks across 3 layers)
const level12Holes = [
  h('tl', 84, 108),
  h('tr', 276, 108),
  h('ml', 84, 220),
  h('c', 180, 220),
  h('mr', 276, 220),
  h('bl', 84, 332),
  h('br', 276, 332),
  h('e1', 180, 66),
  h('e2', 180, 376),
  h('e3', 180, 152),
];

// L13: Bowtie Truss (5 planks, 4 layers)
const level13Holes = [
  h('tl', 84, 108),
  h('tc', 180, 108),
  h('tr', 276, 108),
  h('mc', 180, 220),
  h('bl', 84, 332),
  h('bc', 180, 332),
  h('br', 276, 332),
  h('e1', 72, 220),
  h('e2', 288, 220),
  h('e3', 180, 62),
];

// L14: Twin Towers (6 planks, 3 layers)
const level14Holes = [
  h('lt', 92, 98),
  h('lm', 92, 220),
  h('lb', 92, 342),
  h('rt', 268, 98),
  h('rm', 268, 220),
  h('rb', 268, 342),
  h('mt', 180, 158),
  h('mb', 180, 282),
  h('e1', 180, 64),
  h('e2', 180, 378),
  h('e3', 180, 220),
];

// L15: Pinwheel (5 radial planks locking a central axle)
const level15Holes = [
  h('c', 180, 220),
  h('n', 180, 96),
  h('ne', 276, 148),
  h('se', 276, 292),
  h('s', 180, 344),
  h('sw', 84, 292),
  h('nw', 84, 148),
  h('e1', 74, 76),
  h('e2', 286, 366),
  h('e3', 286, 76),
];

// L16: Bridge Span (5 planks forming a crisp truss bridge)
const level16Holes = [
  h('a', 76, 128),
  h('b', 180, 128),
  h('c', 284, 128),
  h('d', 76, 296),
  h('e', 180, 296),
  h('f', 284, 296),
  h('m', 180, 212),
  h('e1', 112, 368),
  h('e2', 248, 368),
  h('e3', 180, 68),
];

// L17: Hourglass (6 planks, 4 layers — clean solvable truss)
const level17Holes = [
  h('t1', 84, 98),
  h('t2', 276, 98),
  h('u1', 132, 161),
  h('u2', 228, 161),
  h('m', 180, 224),
  h('d1', 132, 287),
  h('d2', 228, 287),
  h('b1', 84, 350),
  h('b2', 276, 350),
  h('e1', 56, 224),
  h('e2', 304, 224),
  h('e3', 180, 56),
  h('e4', 180, 392),
];

// L18: Box Kite (6 planks, 3 layers)
const level18Holes = [
  h('n', 180, 88),
  h('w', 76, 220),
  h('e', 284, 220),
  h('s', 180, 352),
  h('nw', 128, 154),
  h('ne', 232, 154),
  h('sw', 128, 286),
  h('se', 232, 286),
  h('e1', 66, 86),
  h('e2', 294, 86),
  h('e3', 294, 354),
];

// L19: Windmill (6 planks, 4 layers)
const level19Holes = [
  h('tl', 82, 108),
  h('tm', 180, 108),
  h('tr', 278, 108),
  h('ml', 82, 220),
  h('mc', 180, 220),
  h('mr', 278, 220),
  h('bl', 82, 332),
  h('bm', 180, 332),
  h('br', 278, 332),
  h('e1', 126, 62),
  h('e2', 234, 62),
  h('e3', 234, 378),
];

// L20: Crate Lid (6 planks, 4 layers)
const level20Holes = [
  h('a', 80, 108),
  h('b', 180, 108),
  h('c', 280, 108),
  h('d', 80, 220),
  h('e', 280, 220),
  h('f', 80, 332),
  h('g', 180, 332),
  h('h', 280, 332),
  h('e1', 180, 62),
  h('e2', 180, 378),
  h('e3', 180, 168),
];

// L21: Woven Frame (6 planks, 3 layers — split vertical rails for crisp play)
const level21Holes = [
  h('l1', 82, 108),
  h('r1', 278, 108),
  h('l2', 82, 182),
  h('r2', 278, 182),
  h('l3', 82, 256),
  h('r3', 278, 256),
  h('l4', 82, 330),
  h('r4', 278, 330),
  h('e1', 132, 62),
  h('e2', 228, 62),
  h('e3', 180, 378),
  h('e4', 180, 220),
];

// L22: Lantern (7 planks, 4 layers)
const level22Holes = [
  h('n', 180, 82),
  h('nw', 94, 140),
  h('ne', 266, 140),
  h('mw', 94, 222),
  h('mc', 180, 222),
  h('me', 266, 222),
  h('sw', 94, 304),
  h('se', 266, 304),
  h('s', 180, 362),
  h('e1', 64, 78),
  h('e2', 296, 78),
  h('e3', 296, 366),
];

// L23: Vault Door (7 planks, 4 layers — well-spaced center & perimeter holes)
const level23Holes = [
  h('tl', 82, 108),
  h('tc', 180, 108),
  h('tr', 278, 108),
  h('ul', 82, 178),
  h('ur', 278, 178),
  h('dl', 82, 262),
  h('dr', 278, 262),
  h('bl', 82, 332),
  h('bc', 180, 332),
  h('br', 278, 332),
  h('e1', 180, 220),
  h('e2', 124, 56),
  h('e3', 236, 56),
  h('e4', 180, 384),
];

// L24: Masterpiece (8 planks, 5 layers)
const level24Holes = [
  h('tl', 82, 96),
  h('tc', 180, 96),
  h('tr', 278, 96),
  h('ml', 82, 218),
  h('mc', 180, 218),
  h('mr', 278, 218),
  h('bl', 82, 340),
  h('bc', 180, 340),
  h('br', 278, 340),
  h('e1', 126, 56),
  h('e2', 234, 56),
  h('e3', 180, 384),
];

export const LEVELS: LevelDef[] = [
  makeLevel({
    id: 1,
    name: 'First Plank',
    difficulty: 'Easy',
    parMoves: 2,
    holes: level1Holes,
    planks: [beam('p1', level1Holes, ['a', 'b'], 0, 'oak', 46, 34, 'bevel')],
    initialScrews: ['a', 'b'],
    screwFinish: 'brass',
  }),
  makeLevel({
    id: 2,
    name: 'Twin Rails',
    difficulty: 'Easy',
    parMoves: 4,
    holes: level2Holes,
    planks: [
      beam('p1', level2Holes, ['a', 'b'], 0, 'cherry', 42, 30),
      beam('p2', level2Holes, ['c', 'd'], 0, 'maple', 42, 30, 'bevel'),
    ],
    initialScrews: ['a', 'b', 'c', 'd'],
    screwFinish: 'steel',
  }),
  makeLevel({
    id: 3,
    name: 'Overpass',
    difficulty: 'Easy',
    parMoves: 4,
    holes: level3Holes,
    planks: [
      beam('p1', level3Holes, ['t', 'b'], 0, 'walnut', 40, 28),
      beam('p2', level3Holes, ['l', 'r'], 1, 'oak', 40, 28, 'bevel'),
    ],
    initialScrews: ['t', 'm', 'b', 'l', 'r'],
    screwFinish: 'steel',
  }),
  makeLevel({
    id: 4,
    name: 'Timber Peak',
    difficulty: 'Easy',
    parMoves: 3,
    holes: level4Holes,
    planks: [
      beam('p1', level4Holes, ['bl', 'br'], 0, 'teak', 38, 28),
      beam('p2', level4Holes, ['top', 'bl'], 1, 'maple', 36, 26, 'bevel'),
      beam('p3', level4Holes, ['top', 'br'], 2, 'cherry', 36, 26),
    ],
    initialScrews: ['top', 'bl', 'br'],
    screwFinish: 'brass',
  }),
  makeLevel({
    id: 5,
    name: 'Corner Brace',
    difficulty: 'Easy',
    parMoves: 4,
    holes: level5Holes,
    planks: [
      beam('p1', level5Holes, ['a', 'b'], 0, 'pine', 38, 28),
      beam('p2', level5Holes, ['c', 'd'], 0, 'oak', 38, 28),
      beam('p3', level5Holes, ['a', 'd'], 1, 'rosewood', 36, 26, 'bevel'),
    ],
    initialScrews: ['a', 'b', 'c', 'd'],
    screwFinish: 'copper',
  }),
  makeLevel({
    id: 6,
    name: 'Triple Deck',
    difficulty: 'Easy',
    parMoves: 6,
    holes: level6Holes,
    planks: [
      beam('p0', level6Holes, ['l1', 'l3'], 0, 'walnut', 34, 24),
      beam('p1', level6Holes, ['l1', 'r1'], 1, 'cedar', 36, 26),
      beam('p2', level6Holes, ['l2', 'r2'], 2, 'maple', 36, 26, 'bevel'),
      beam('p3', level6Holes, ['l3', 'r3'], 1, 'olive', 36, 26),
    ],
    initialScrews: ['l1', 'r1', 'l2', 'r2', 'l3', 'r3'],
    screwFinish: 'steel',
  }),
  makeLevel({
    id: 7,
    name: 'Workshop Cross',
    difficulty: 'Medium',
    parMoves: 7,
    holes: level7Holes,
    planks: [
      beam('p1', level7Holes, ['p1', 'p2', 'p3'], 0, 'walnut', 38, 26),
      beam('p2', level7Holes, ['l1', 'r1'], 1, 'oak', 36, 26, 'bevel'),
      beam('p3', level7Holes, ['l2', 'r2'], 1, 'cherry', 36, 26),
    ],
    initialScrews: ['p1', 'p2', 'p3', 'l1', 'r1', 'l2', 'r2'],
    screwFinish: 'brass',
  }),
  makeLevel({
    id: 8,
    name: 'Sawhorse',
    difficulty: 'Medium',
    parMoves: 7,
    holes: level8Holes,
    planks: [
      beam('p1', level8Holes, ['tl', 'br'], 0, 'teak', 36, 26),
      beam('p2', level8Holes, ['tr', 'bl'], 1, 'oak', 36, 26, 'bevel'),
      beam('p3', level8Holes, ['ml', 'c', 'mr'], 2, 'cherry', 34, 24),
    ],
    initialScrews: ['tl', 'tr', 'ml', 'c', 'mr', 'bl', 'br'],
    screwFinish: 'steel',
  }),
  makeLevel({
    id: 9,
    name: 'Lattice Gate',
    difficulty: 'Medium',
    parMoves: 7,
    holes: level9Holes,
    planks: [
      beam('p1', level9Holes, ['tl', 'bl'], 0, 'walnut', 36, 24),
      beam('p2', level9Holes, ['tr', 'br'], 0, 'slatewood', 36, 24),
      beam('p3', level9Holes, ['tl', 'tr'], 1, 'maple', 34, 24, 'bevel'),
      beam('p4', level9Holes, ['ml', 'mr'], 2, 'cedar', 34, 24),
      beam('p5', level9Holes, ['bl', 'br'], 1, 'olive', 34, 24, 'bevel'),
    ],
    initialScrews: ['tl', 'tr', 'ml', 'mr', 'bl', 'br'],
    screwFinish: 'copper',
  }),
  makeLevel({
    id: 10,
    name: 'Diamond Lock',
    difficulty: 'Medium',
    parMoves: 7,
    holes: level10Holes,
    planks: [
      beam('p0', level10Holes, ['nw', 'se'], 0, 'walnut', 36, 26),
      beam('p1', level10Holes, ['n', 'w'], 1, 'oak', 34, 24, 'bevel'),
      beam('p2', level10Holes, ['n', 'e'], 1, 'maple', 34, 24),
      beam('p3', level10Holes, ['w', 's'], 2, 'cherry', 34, 24),
      beam('p4', level10Holes, ['e', 's'], 2, 'teak', 34, 24, 'bevel'),
    ],
    initialScrews: ['n', 'w', 'e', 's', 'nw', 'se'],
    screwFinish: 'brass',
  }),
  makeLevel({
    id: 11,
    name: 'Stepped Shutters',
    difficulty: 'Medium',
    parMoves: 8,
    holes: level11Holes,
    planks: [
      beam('p1', level11Holes, ['a1', 'a2'], 0, 'slatewood', 36, 24),
      beam('p2', level11Holes, ['b1', 'b2'], 1, 'oak', 36, 24, 'bevel'),
      beam('p3', level11Holes, ['c1', 'c2'], 2, 'cherry', 36, 24),
      beam('p4', level11Holes, ['d1', 'd2'], 1, 'maple', 36, 24, 'bevel'),
    ],
    initialScrews: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'd1', 'd2'],
    screwFinish: 'steel',
  }),
  makeLevel({
    id: 12,
    name: 'Z-Bracket',
    difficulty: 'Medium',
    parMoves: 7,
    holes: level12Holes,
    planks: [
      beam('p1', level12Holes, ['tl', 'tr'], 0, 'walnut', 36, 24),
      beam('p2', level12Holes, ['bl', 'br'], 0, 'walnut', 36, 24),
      beam('p3', level12Holes, ['ml', 'c', 'mr'], 1, 'pine', 34, 24, 'bevel'),
      beam('p4', level12Holes, ['tr', 'c', 'bl'], 2, 'rosewood', 36, 24),
    ],
    initialScrews: ['tl', 'tr', 'ml', 'c', 'mr', 'bl', 'br'],
    screwFinish: 'titanium',
  }),
  makeLevel({
    id: 13,
    name: 'Bowtie Truss',
    difficulty: 'Hard',
    parMoves: 7,
    holes: level13Holes,
    planks: [
      beam('p1', level13Holes, ['tl', 'tc', 'tr'], 0, 'teak', 34, 24),
      beam('p2', level13Holes, ['bl', 'bc', 'br'], 0, 'teak', 34, 24),
      beam('p3', level13Holes, ['tl', 'mc', 'br'], 1, 'maple', 34, 24, 'bevel'),
      beam('p4', level13Holes, ['tr', 'mc', 'bl'], 2, 'cherry', 34, 24),
      beam('p5', level13Holes, ['tc', 'mc', 'bc'], 3, 'olive', 30, 22),
    ],
    initialScrews: ['tl', 'tc', 'tr', 'mc', 'bl', 'bc', 'br'],
    screwFinish: 'brass',
  }),
  makeLevel({
    id: 14,
    name: 'Twin Towers',
    difficulty: 'Hard',
    parMoves: 8,
    holes: level14Holes,
    planks: [
      beam('p1', level14Holes, ['lt', 'lm', 'lb'], 0, 'slatewood', 34, 24),
      beam('p2', level14Holes, ['rt', 'rm', 'rb'], 0, 'slatewood', 34, 24),
      beam('p3', level14Holes, ['lt', 'mt', 'rm'], 1, 'oak', 32, 22, 'bevel'),
      beam('p4', level14Holes, ['rt', 'mt', 'lm'], 2, 'cedar', 32, 22),
      beam('p5', level14Holes, ['lm', 'mb', 'rb'], 1, 'cherry', 32, 22, 'bevel'),
      beam('p6', level14Holes, ['rm', 'mb', 'lb'], 2, 'maple', 32, 22),
    ],
    initialScrews: ['lt', 'lm', 'lb', 'rt', 'rm', 'rb', 'mt', 'mb'],
    screwFinish: 'steel',
  }),
  makeLevel({
    id: 15,
    name: 'Pinwheel',
    difficulty: 'Hard',
    parMoves: 7,
    holes: level15Holes,
    planks: [
      beam('p1', level15Holes, ['n', 'c', 's'], 0, 'walnut', 32, 22),
      beam('p2', level15Holes, ['nw', 'c'], 1, 'maple', 32, 24, 'bevel'),
      beam('p3', level15Holes, ['ne', 'c'], 1, 'cherry', 32, 24),
      beam('p4', level15Holes, ['se', 'c'], 2, 'oak', 32, 24, 'bevel'),
      beam('p5', level15Holes, ['sw', 'c'], 2, 'olive', 32, 24),
    ],
    initialScrews: ['c', 'n', 'ne', 'se', 's', 'sw', 'nw'],
    screwFinish: 'copper',
  }),
  makeLevel({
    id: 16,
    name: 'Bridge Span',
    difficulty: 'Hard',
    parMoves: 7,
    holes: level16Holes,
    planks: [
      beam('p1', level16Holes, ['a', 'b', 'c'], 0, 'walnut', 34, 24),
      beam('p2', level16Holes, ['d', 'e', 'f'], 0, 'walnut', 34, 24),
      beam('p3', level16Holes, ['a', 'e'], 1, 'pine', 32, 22),
      beam('p4', level16Holes, ['c', 'e'], 1, 'pine', 32, 22),
      beam('p5', level16Holes, ['b', 'm', 'e'], 2, 'rosewood', 32, 22, 'bevel'),
    ],
    initialScrews: ['a', 'b', 'c', 'd', 'e', 'f', 'm'],
    screwFinish: 'brass',
  }),
  makeLevel({
    id: 17,
    name: 'Hourglass',
    difficulty: 'Hard',
    parMoves: 10,
    holes: level17Holes,
    planks: [
      beam('p1', level17Holes, ['t1', 't2'], 0, 'slatewood', 34, 24),
      beam('p2', level17Holes, ['b1', 'b2'], 0, 'slatewood', 34, 24),
      beam('p3', level17Holes, ['t1', 'u1', 'm'], 1, 'oak', 32, 22, 'bevel'),
      beam('p4', level17Holes, ['t2', 'u2', 'm'], 2, 'cherry', 32, 22),
      beam('p5', level17Holes, ['m', 'd1', 'b1'], 1, 'maple', 32, 22),
      beam('p6', level17Holes, ['m', 'd2', 'b2'], 2, 'cedar', 32, 22, 'bevel'),
    ],
    initialScrews: ['t1', 't2', 'u1', 'u2', 'm', 'd1', 'd2', 'b1', 'b2'],
    screwFinish: 'titanium',
  }),
  makeLevel({
    id: 18,
    name: 'Box Kite',
    difficulty: 'Hard',
    parMoves: 9,
    holes: level18Holes,
    planks: [
      beam('p1', level18Holes, ['n', 's'], 0, 'walnut', 32, 22),
      beam('p2', level18Holes, ['w', 'e'], 0, 'walnut', 32, 22),
      beam('p3', level18Holes, ['nw', 'ne'], 1, 'maple', 32, 22, 'bevel'),
      beam('p4', level18Holes, ['sw', 'se'], 1, 'maple', 32, 22, 'bevel'),
      beam('p5', level18Holes, ['n', 'nw', 'w'], 2, 'cherry', 32, 22),
      beam('p6', level18Holes, ['e', 'se', 's'], 2, 'olive', 32, 22),
    ],
    initialScrews: ['n', 'w', 'e', 's', 'nw', 'ne', 'sw', 'se'],
    screwFinish: 'copper',
  }),
  makeLevel({
    id: 19,
    name: 'Windmill',
    difficulty: 'Expert',
    parMoves: 12,
    holes: level19Holes,
    planks: [
      beam('p1', level19Holes, ['tl', 'tm', 'tr'], 0, 'teak', 32, 22),
      beam('p2', level19Holes, ['bl', 'bm', 'br'], 0, 'teak', 32, 22),
      beam('p3', level19Holes, ['tl', 'mc', 'br'], 1, 'oak', 32, 22, 'bevel'),
      beam('p4', level19Holes, ['tr', 'mc', 'bl'], 2, 'cherry', 32, 22),
      beam('p5', level19Holes, ['ml', 'mc', 'mr'], 3, 'maple', 30, 22),
      beam('p6', level19Holes, ['tm', 'mc', 'bm'], 3, 'slatewood', 30, 22),
    ],
    initialScrews: ['tl', 'tm', 'tr', 'ml', 'mc', 'mr', 'bl', 'bm', 'br'],
    screwFinish: 'brass',
  }),
  makeLevel({
    id: 20,
    name: 'Crate Lid',
    difficulty: 'Expert',
    parMoves: 10,
    holes: level20Holes,
    planks: [
      beam('p1', level20Holes, ['a', 'b', 'c'], 0, 'walnut', 34, 22),
      beam('p2', level20Holes, ['f', 'g', 'h'], 0, 'walnut', 34, 22),
      beam('p3', level20Holes, ['a', 'd', 'f'], 1, 'pine', 32, 22),
      beam('p4', level20Holes, ['c', 'e', 'h'], 1, 'pine', 32, 22),
      beam('p5', level20Holes, ['a', 'h'], 2, 'cedar', 32, 22, 'bevel'),
      beam('p6', level20Holes, ['c', 'f'], 3, 'rosewood', 32, 22),
    ],
    initialScrews: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
    screwFinish: 'steel',
  }),
  makeLevel({
    id: 21,
    name: 'Woven Frame',
    difficulty: 'Expert',
    parMoves: 10,
    holes: level21Holes,
    planks: [
      beam('p1', level21Holes, ['l1', 'l2'], 0, 'walnut', 34, 22),
      beam('p2', level21Holes, ['l3', 'l4'], 0, 'walnut', 34, 22),
      beam('p3', level21Holes, ['r1', 'r2'], 0, 'slatewood', 34, 22),
      beam('p4', level21Holes, ['r3', 'r4'], 0, 'slatewood', 34, 22),
      beam('p5', level21Holes, ['l1', 'r1'], 1, 'oak', 32, 22, 'bevel'),
      beam('p6', level21Holes, ['l2', 'r2'], 2, 'cherry', 32, 22),
      beam('p7', level21Holes, ['l3', 'r3'], 1, 'olive', 32, 22, 'bevel'),
      beam('p8', level21Holes, ['l4', 'r4'], 2, 'maple', 32, 22),
    ],
    initialScrews: ['l1', 'r1', 'l2', 'r2', 'l3', 'r3', 'l4', 'r4'],
    screwFinish: 'copper',
  }),
  makeLevel({
    id: 22,
    name: 'Lantern',
    difficulty: 'Expert',
    parMoves: 13,
    holes: level22Holes,
    planks: [
      beam('p1', level22Holes, ['n', 'mc', 's'], 0, 'slatewood', 32, 22),
      beam('p2', level22Holes, ['nw', 'mw', 'sw'], 1, 'oak', 30, 22),
      beam('p3', level22Holes, ['ne', 'me', 'se'], 1, 'oak', 30, 22),
      beam('p4', level22Holes, ['nw', 'n'], 2, 'cherry', 30, 20, 'bevel'),
      beam('p5', level22Holes, ['n', 'ne'], 2, 'cherry', 30, 20, 'bevel'),
      beam('p6', level22Holes, ['mw', 'mc', 'me'], 3, 'maple', 32, 22),
      beam('p7', level22Holes, ['sw', 'se'], 2, 'teak', 32, 22),
    ],
    initialScrews: ['n', 'nw', 'ne', 'mw', 'mc', 'me', 'sw', 'se', 's'],
    screwFinish: 'brass',
  }),
  makeLevel({
    id: 23,
    name: 'Vault Door',
    difficulty: 'Expert',
    parMoves: 12,
    holes: level23Holes,
    planks: [
      beam('p1', level23Holes, ['tl', 'tc', 'tr'], 0, 'slatewood', 32, 22),
      beam('p2', level23Holes, ['bl', 'bc', 'br'], 0, 'slatewood', 32, 22),
      beam('p3', level23Holes, ['tl', 'ul', 'dl', 'bl'], 1, 'cedar', 30, 22),
      beam('p4', level23Holes, ['tr', 'ur', 'dr', 'br'], 2, 'oak', 30, 22),
      beam('p5', level23Holes, ['ul', 'ur'], 3, 'cherry', 30, 22, 'bevel'),
      beam('p6', level23Holes, ['dl', 'dr'], 3, 'maple', 30, 22, 'bevel'),
      beam('p7', level23Holes, ['tc', 'bc'], 1, 'walnut', 28, 22),
    ],
    initialScrews: ['tl', 'tc', 'tr', 'ul', 'ur', 'dl', 'dr', 'bl', 'bc', 'br'],
    screwFinish: 'titanium',
  }),
  makeLevel({
    id: 24,
    name: 'Masterpiece',
    difficulty: 'Expert',
    parMoves: 14,
    holes: level24Holes,
    planks: [
      beam('p1', level24Holes, ['tl', 'ml', 'bl'], 0, 'walnut', 32, 22),
      beam('p2', level24Holes, ['tr', 'mr', 'br'], 0, 'walnut', 32, 22),
      beam('p3', level24Holes, ['tl', 'tc', 'tr'], 1, 'oak', 30, 22),
      beam('p4', level24Holes, ['bl', 'bc', 'br'], 1, 'oak', 30, 22),
      beam('p5', level24Holes, ['tl', 'mc', 'br'], 2, 'rosewood', 30, 22, 'bevel'),
      beam('p6', level24Holes, ['tr', 'mc', 'bl'], 3, 'maple', 30, 22, 'bevel'),
      beam('p7', level24Holes, ['ml', 'mc', 'mr'], 2, 'olive', 28, 22),
      beam('p8', level24Holes, ['tc', 'mc', 'bc'], 4, 'cedar', 28, 22),
    ],
    initialScrews: ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'],
    screwFinish: 'brass',
  }),
];
