// THE 3 A.M. HOTEL — room catalogue.
// Twelve rooms, seven things that moved in each: 84 differences in all.
// Every difference is a named object at a fixed spot in the room, so a
// find can be announced ("The brass key vanished") instead of just circled.
// kind says how the right-hand panel betrays itself:
//   color  - the object changed colour
//   gone   - the object is missing on the right
//   moved  - the object slid sideways
//   extra  - a twin appeared beside it
//   turned - the object flipped / rotated
//   count  - one more (or one fewer) of a small repeated detail
//   stripe - its pattern changed

export const DIFF_KINDS = ['color', 'gone', 'moved', 'extra', 'turned', 'count', 'stripe'];

// Seven anchor spots spread over the panel (fractions of panel w/h).
// Rooms jitter them a little so no two hunts share a map.
const SPOTS = [
  [0.16, 0.22], [0.50, 0.16], [0.84, 0.24],
  [0.30, 0.52], [0.70, 0.50],
  [0.18, 0.82], [0.78, 0.80],
];

function room(no, name, tag, theme, pal, items) {
  return {
    no, name, tag, theme, pal,
    diffs: items.map(([obj, kind, label], i) => ({
      obj, kind, label,
      x: SPOTS[i][0] + ((no * 7 + i * 13) % 5 - 2) * 0.012,
      y: SPOTS[i][1] + ((no * 11 + i * 7) % 5 - 2) * 0.014,
      r: 0.075,
    })),
  };
}

// pal: [wall, wallDark, floor, trim, accent, glow]
export const ROOMS = [
  room(1, 'The Lobby', 'Room 101 · the desk bell rang itself', 'lobby',
    ['#3b2d4f', '#2a1f3a', '#241a30', '#c9a35c', '#e4572e', '#ffd98a'], [
    ['clock', 'turned', 'The lobby clock jumped an hour'],
    ['key', 'gone', 'The brass key vanished from its hook'],
    ['plant', 'count', 'The palm grew a seventh frond'],
    ['bell', 'color', 'The desk bell turned copper'],
    ['picture', 'stripe', 'The portrait gained a stripe'],
    ['cat', 'moved', 'The lobby cat slid along the rug'],
    ['lamp', 'extra', 'A second lamp lit itself'],
  ]),
  room(2, 'The Kitchen', 'Room 102 · soup for nobody', 'kitchen',
    ['#274156', '#1b2f40', '#16242f', '#d8c690', '#e4572e', '#ffe3a3'], [
    ['cup', 'color', 'The enamel cup turned red'],
    ['bottle', 'gone', 'The milk bottle is missing'],
    ['clock', 'count', 'The wall clock grew a tick mark'],
    ['fish', 'turned', 'The hanging fish flipped'],
    ['candle', 'extra', 'Another candle was lit'],
    ['book', 'stripe', 'The recipe book changed its spine'],
    ['hat', 'moved', 'The chef hat drifted left'],
  ]),
  room(3, 'The Library', 'Room 103 · page 84 reads itself', 'library',
    ['#402b23', '#2e1f19', '#221712', '#c9a35c', '#7fb069', '#ffdf9e'], [
    ['book', 'color', 'The green atlas turned blue'],
    ['globe', 'turned', 'The globe spun to another ocean'],
    ['candle', 'gone', 'The reading candle went out'],
    ['picture', 'extra', 'A second portrait appeared'],
    ['key', 'moved', 'The cabinet key crept sideways'],
    ['plant', 'stripe', 'The fern pot gained stripes'],
    ['cat', 'count', 'The cat grew a whisker and a white bib'],
  ]),
  room(4, 'The Pool', 'Room 104 · the water is warm', 'pool',
    ['#173f4d', '#102e39', '#0c222b', '#9fd8d2', '#f2c14e', '#bff3ec'], [
    ['umbrella', 'color', 'The parasol turned coral'],
    ['fish', 'extra', 'A second fish surfaced'],
    ['cup', 'gone', 'The poolside cup vanished'],
    ['lamp', 'turned', 'The pool lamp tilted'],
    ['plant', 'moved', 'The palm pot slid to the tiles'],
    ['bell', 'count', 'The lifeguard bell gained a ring'],
    ['star', 'stripe', 'The mosaic star changed pattern'],
  ]),
  room(5, 'The Observatory', 'Room 105 · something looked back', 'observatory',
    ['#232946', '#191d33', '#121527', '#b8c1ec', '#eebbc3', '#fff3b0'], [
    ['star', 'count', 'A new star joined the chart'],
    ['globe', 'color', 'The moon globe turned amber'],
    ['book', 'gone', 'The star atlas is missing'],
    ['candle', 'moved', 'The candle drifted across the desk'],
    ['picture', 'turned', 'The comet print flipped'],
    ['key', 'extra', 'A twin key appeared on the ring'],
    ['lamp', 'stripe', 'The lantern shade gained stripes'],
  ]),
  room(6, 'The Ballroom', 'Room 106 · the waltz never ended', 'ballroom',
    ['#4a2545', '#361a32', '#281226', '#e8c476', '#ef476f', '#ffe5a8'], [
    ['lamp', 'extra', 'Another sconce lit itself'],
    ['picture', 'color', 'The dancer portrait turned gold'],
    ['cup', 'moved', 'The punch cup slid along the table'],
    ['hat', 'gone', 'The top hat vanished'],
    ['plant', 'turned', 'The topiary leaned the other way'],
    ['bell', 'stripe', 'The hand bell gained a band'],
    ['clock', 'count', 'The ballroom clock grew a numeral'],
  ]),
  room(7, 'The Greenhouse', 'Room 107 · it grew overnight', 'greenhouse',
    ['#1f4033', '#163025', '#101f18', '#a7c957', '#f2c14e', '#e9ffb0'], [
    ['plant', 'count', 'The monstera grew a leaf'],
    ['bottle', 'color', 'The watering bottle turned violet'],
    ['cat', 'gone', 'The greenhouse cat slipped away'],
    ['umbrella', 'moved', 'The parasol drifted over the ferns'],
    ['fish', 'stripe', 'The pond fish changed its bands'],
    ['key', 'turned', 'The shed key flipped on its nail'],
    ['cup', 'extra', 'A second teacup appeared'],
  ]),
  room(8, 'The Cellar', 'Room 108 · barrels, breathing slowly', 'cellar',
    ['#33261e', '#251a14', '#1a120d', '#b08968', '#e4572e', '#ffc98a'], [
    ['bottle', 'extra', 'Another bottle joined the rack'],
    ['candle', 'color', 'The cellar candle turned green'],
    ['key', 'gone', 'The cellar key is missing'],
    ['book', 'moved', 'The ledger slid off its mark'],
    ['lamp', 'count', 'The lantern gained a rivet'],
    ['picture', 'stripe', 'The vineyard print gained stripes'],
    ['bell', 'turned', 'The servants bell flipped'],
  ]),
  room(9, 'Suite 13', 'Room 109 · do not knock twice', 'suite',
    ['#3d348b', '#2c2666', '#1f1a47', '#f7d154', '#e4572e', '#ffe9a8'], [
    ['clock', 'gone', 'The suite clock vanished'],
    ['cat', 'color', 'The black cat turned ginger'],
    ['hat', 'extra', 'A second hat appeared on the stand'],
    ['picture', 'moved', 'The portrait shifted on the wall'],
    ['cup', 'stripe', 'The teacup gained stripes'],
    ['plant', 'turned', 'The orchid leaned the other way'],
    ['key', 'count', 'The key ring gained a key'],
  ]),
  room(10, 'The Elevator Hall', 'Room 110 · it stops at no floor', 'elevator',
    ['#37474f', '#28353c', '#1c272c', '#d8c690', '#e4572e', '#ffe3a3'], [
    ['bell', 'color', 'The elevator bell turned red'],
    ['star', 'gone', 'The brass star is missing'],
    ['lamp', 'moved', 'The hall lamp drifted sideways'],
    ['book', 'extra', 'A second register appeared'],
    ['plant', 'stripe', 'The planter gained stripes'],
    ['clock', 'turned', 'The hall clock jumped backwards'],
    ['umbrella', 'count', 'The umbrella stand gained a rib'],
  ]),
  room(11, 'The Rooftop', 'Room 111 · pigeons, asleep standing', 'rooftop',
    ['#26355d', '#1a2745', '#121c33', '#9fd8d2', '#f2c14e', '#fff3b0'], [
    ['star', 'extra', 'A second star lamp lit up'],
    ['umbrella', 'turned', 'The rooftop parasol flipped'],
    ['cup', 'color', 'The night cup turned teal'],
    ['plant', 'gone', 'The rooftop herb pot vanished'],
    ['fish', 'moved', 'The weathervane fish swung round'],
    ['candle', 'stripe', 'The storm candle gained stripes'],
    ['cat', 'count', 'The roof cat grew a whisker and a white bib'],
  ]),
  room(12, 'The Boiler Room', 'Room 112 · the heart of the hotel', 'boiler',
    ['#45322a', '#33241d', '#241813', '#e0a458', '#e4572e', '#ffcf87'], [
    ['lamp', 'color', 'The work lamp turned blue'],
    ['key', 'extra', 'A twin wrench-key appeared'],
    ['bottle', 'moved', 'The oil bottle slid along the bench'],
    ['clock', 'stripe', 'The pressure clock gained stripes'],
    ['hat', 'count', 'The flat cap gained a button'],
    ['book', 'turned', 'The manual flipped over'],
    ['bell', 'gone', 'The alarm bell vanished'],
  ]),
];

export const TOTAL_DIFFS = ROOMS.reduce((n, r) => n + r.diffs.length, 0);
