// Everything you would tweak to rebalance the game: hats, fighters, strikes, rounds, the night.

// ---- Hats -------------------------------------------------------------------------------------------------------
export const HATS = [
  { id: 'diesel', name: 'Diesels', word: 'DIESEL', who: 'night truckers', front: '#f2ead8', mesh: '#d4541c', brim: '#d4541c', ink: '#1d1a18', shirt: '#b8481d', css: '#f07030' },
  { id: 'haring', name: 'Herrings', word: 'HARING', who: 'fish auction', front: '#dfe6e6', mesh: '#1f4e79', brim: '#1f4e79', ink: '#16324c', shirt: '#2c5f8c', css: '#5aa2dc' },
  { id: 'tulp', name: 'Tulips', word: 'TULP', who: 'bulb growers', front: '#f4e4e0', mesh: '#2f6b3a', brim: '#c4325a', ink: '#a01f45', shirt: '#3a7a45', css: '#6dbb6f' },
  { id: 'kroket', name: 'Krokets', word: 'KROKET', who: 'snack bar', front: '#f3c93b', mesh: '#8c1f1f', brim: '#8c1f1f', ink: '#7a1515', shirt: '#d9a520', css: '#f3c93b' }
];

// ---- Strikes ----------------------------------------------------------------------------------------------------
// Written for the right side; `flip` mirrors one. Hands are measured from the chest, feet from the ground between
// the feet: [right, up, forward] in metres. tw turns the chest (+ to the left), ht the hips, bf bends forward,
// bs to the right, ph raises the pelvis, pz pushes it forward. spin is a full turn of the body.
// at: what it aims for. push: how hard it tips the other over. reach: from middle to middle.
export const STRIKES = {
  cross:     { limb: 'hr', at: 'head', reach: 1.0, wind: { hr: [.24, .04, .06], tw: -.45 }, hit: { hr: [0, .16, .62], hl: [-.16, .1, .2], tw: .65, bf: .16, pz: .06 } },
  hook:      { limb: 'hr', at: 'head', reach: .95, wind: { hr: [.5, .06, .02], tw: -.75, bs: .12 }, hit: { hr: [-.14, .16, .46], tw: .85, bf: .1 } },
  liver:     { limb: 'hr', at: 'body', reach: .9, wind: { hr: [.42, -.2, .05], tw: -.6, ph: -.1, bs: .25 }, hit: { hr: [-.08, -.16, .5], tw: .7, ph: -.12, bf: .2 } },
  uppercut:  { limb: 'hr', at: 'head', reach: .85, wind: { hr: [.22, -.3, .14], tw: -.45, ph: -.2, bs: .2, bf: .2 }, hit: { hr: [-.02, .4, .42], tw: .5, ph: .05, bf: -.12 } },
  overhand:  { limb: 'hr', at: 'head', reach: 1.05, wind: { hr: [.3, .5, -.18], tw: -.5, bf: -.2 }, hit: { hr: [-.05, .1, .62], tw: .6, bf: .42, pz: .1 } },
  elbow:     { limb: 'er', at: 'head', reach: .75, wind: { hr: [.3, .18, .02], tw: -.6 }, hit: { hr: [-.2, .2, .14], tw: 1.0, bf: .15 } },
  palm:      { limb: 'hr', at: 'body', reach: .95, wind: { hr: [.2, 0, .1], tw: -.25, ph: -.12 }, hit: { hr: [.05, .1, .66], hl: [-.1, .02, .3], tw: .4, bf: .3, ph: -.1 } },
  slap:      { limb: 'hr', at: 'head', reach: .95, wind: { hr: [.6, .25, -.1], tw: -.6 }, hit: { hr: [-.2, .22, .5], tw: .75, bf: .1 } },
  forearm:   { limb: 'er', at: 'head', reach: .8, wind: { hr: [.35, .3, -.05], tw: -.6, bf: -.1 }, hit: { hr: [-.25, .18, .2], tw: .8, bf: .35, pz: .08 } },
  cup:       { limb: 'hr', at: 'head', reach: 1.0, wind: { hr: [.35, .3, -.1], hl: [-.4, .3, .1], bs: .45, ph: -.12, tw: -.4 }, hit: { hr: [-.02, .22, .6], hl: [-.45, .35, -.1], bs: -.3, tw: .6, bf: .15 } },
  lowkick:   { limb: 'fr', at: 'leg', reach: 1.05, wind: { fr: [.3, .22, -.4], tw: -.3, ht: -.5 }, hit: { fr: [-.1, .42, .85], hr: [.35, 0, -.15], tw: .3, ht: 1.0, bs: -.18 } },
  midkick:   { limb: 'fr', at: 'body', reach: 1.1, wind: { fr: [.35, .3, -.45], tw: -.4, ht: -.6 }, hit: { fr: [-.1, 1.05, .85], hr: [.42, -.05, -.2], tw: .3, ht: 1.15, bs: -.42, bf: -.1 } },
  highkick:  { limb: 'fr', at: 'head', reach: 1.15, wind: { fr: [.35, .35, -.45], tw: -.45, ht: -.6, bs: -.1 }, hit: { fr: [-.05, 1.6, .75], hr: [.45, -.1, -.25], tw: .35, ht: 1.3, bs: -.72, bf: -.25 } },
  teep:      { limb: 'fr', at: 'body', reach: 1.25, wind: { fr: [.08, .62, .18], bf: -.1, tw: -.1 }, hit: { fr: [0, 1.02, 1.0], bf: -.42, tw: -.15, hl: [-.25, .05, .2], hr: [.3, 0, .05] } },
  sidekick:  { limb: 'fr', at: 'body', reach: 1.35, wind: { fr: [.05, .72, .1], ht: -.9, tw: -.8, bs: -.1 }, hit: { fr: [.05, 1.08, 1.05], ht: -1.35, tw: -1.0, bs: -.1, bf: -.45, hl: [-.3, .1, .2] } },
  knee:      { limb: 'kr', at: 'body', reach: .75, wind: { fr: [.15, .1, -.35], hl: [-.12, .2, .45], hr: [.12, .2, .45], bf: .15 }, hit: { fr: [.02, .62, .12], hl: [-.12, .05, .3], hr: [.12, .05, .3], bf: -.12, pz: .22, ph: .03 } },
  meialua:   { limb: 'fr', at: 'head', reach: 1.3, spin: 1, wind: { bf: .9, ph: -.25, hl: [-.1, -.5, .3], hr: [.2, -.5, .3], tw: .3 }, hit: { fr: [0, 1.55, .85], bf: 1.05, ph: -.12, hl: [-.15, -.6, .2], hr: [.2, -.6, .2] } },
  armada:    { limb: 'fr', at: 'head', reach: 1.2, spin: 1, wind: { tw: .8, ph: -.12, hl: [-.4, 0, .2], hr: [.1, .1, .35] }, hit: { fr: [0, 1.5, .85], ht: .6, bf: -.25, hl: [-.5, 0, 0], hr: [.5, 0, 0] } },
  backfist:  { limb: 'hr', at: 'head', reach: 1.05, spin: 1, wind: { hr: [-.2, .1, .2], tw: .7 }, hit: { hr: [.1, .2, .62], tw: -.4 } },
  headbutt:  { limb: 'hd', at: 'head', reach: .62, wind: { bf: -.4, nod: -.1, hl: [-.2, .1, .4], hr: [.2, .1, .4] }, hit: { bf: .7, nod: .12, pz: .2, hl: [-.2, 0, .3], hr: [.2, 0, .3] } },
  sweep:     { limb: 'fr', at: 'leg', reach: 1.25, wind: { ph: -.45, bf: .5, fr: [.4, .05, -.2], hl: [-.3, -.4, .2] }, hit: { ph: -.52, bf: .3, fr: [-.2, .1, .95], ht: .9, hl: [-.4, -.45, -.1], hr: [.3, -.3, 0] } },
  stool:     { limb: 'hr', at: 'head', reach: 1.25, wind: { hr: [.25, .55, -.25], hl: [0, .5, -.15], tw: -.5, bf: -.25 }, hit: { hr: [0, .1, .6], hl: [-.12, .05, .5], tw: .5, bf: .5 } },
  throwit:   { limb: 'hr', at: 'none', reach: 9, wind: { hr: [.35, .4, -.3], tw: -.7, bf: -.15 }, hit: { hr: [0, .25, .6], tw: .7, bf: .3 } }
};

// A light and a heavy for each side. The name picks the strike; '-' in front mirrors it to the left side.
// h = over the top, l = from your left, r = from your right.
const L = (s, dmg = 7, w = .46, push = .8) => ({ s, dmg, w, a: .1, r: .3, push, light: true });
const H = (s, dmg = 19, w = .82, push = 2.1) => ({ s, dmg, w, a: .13, r: .55, push });

export const STYLES = {
  boxing: {
    name: 'Boxing', from: 'London, 1867', line: 'Fast hands, short combinations, no idea what legs are for.',
    guard: { hl: [-.13, .2, .34], hr: [.13, .18, .24], bf: .1, ph: -.05 }, wide: 1, speed: 1.12, steady: 1, combo: 4,
    light: { h: L('-cross', 6, .38), l: L('-hook', 7, .42), r: L('cross', 8, .44) }, heavy: { h: H('overhand', 20), l: H('-liver', 18, .74), r: H('uppercut', 23, .85) },
    sig: { name: 'Bolo punch', kind: 'strike', s: 'uppercut', dmg: 26, w: .95, push: 3.2, dir: 'r', note: 'Winds up like a fan, cannot be blocked' }, throw: 'shove'
  },
  catch: {
    name: 'Catch wrestling', from: 'Lancashire, 1870s', line: 'Wants to hold you. Then wants to drop you.',
    guard: { hl: [-.2, .02, .48], hr: [.22, 0, .42], bf: .32, ph: -.14 }, wide: 1.3, speed: 1.02, steady: 1.55, combo: 2, grip: 1.5,
    light: { h: L('forearm', 9, .48), l: L('-slap', 8, .46), r: L('slap', 8, .46) }, heavy: { h: H('overhand', 20, .88), l: H('-forearm', 19), r: H('forearm', 19) },
    sig: { name: 'Suplex', kind: 'grab', toss: 'suplex', w: .62, note: 'Over the shoulder and onto whatever is there' }, throw: 'suplex'
  },
  savate: {
    name: 'Savate', from: 'Marseille, 1820s', line: 'Sailors kicked with one hand on the rigging. The shoe does the talking.',
    guard: { hl: [-.18, .08, .42], hr: [.2, .16, .2], bf: -.02, ph: 0 }, wide: .9, speed: 1.12, steady: 1.18, combo: 3,
    light: { h: L('teep', 8, .48, 1.3), l: L('-lowkick', 7, .44), r: L('lowkick', 7, .44) }, heavy: { h: H('highkick', 23, .88), l: H('-midkick', 18, .78), r: H('sidekick', 20, .82, 3) },
    sig: { name: 'Chassé', kind: 'strike', s: 'sidekick', dmg: 12, w: .7, push: 6.5, dir: 'h', note: 'One kick, three metres of travel' }, throw: 'trip'
  },
  sumo: {
    name: 'Sumo', from: 'Edo, 1680s', line: 'Hard to tip, harder to stop. Pushes people out of rooms.',
    guard: { hl: [-.24, -.05, .42], hr: [.24, -.05, .42], bf: .3, ph: -.26 }, wide: 1.65, speed: .86, steady: 1.52, combo: 3, grip: 1.12,
    light: { h: L('palm', 6, .46, 2.1), l: L('-palm', 6, .46, 2.1), r: L('palm', 6, .46, 2.1) }, heavy: { h: H('palm', 14, .8, 4), l: H('-slap', 18, .84, 3), r: H('slap', 18, .84, 3) },
    sig: { name: 'Tachi-ai', kind: 'charge', dmg: 10, w: .6, push: 5.5, note: 'A charge that flattens everyone in the way' }, throw: 'shove'
  },
  judo: {
    name: 'Judo', from: 'Tokyo, 1882', line: 'Uses your own weight, and tonight you have plenty. Knows how to fall.',
    guard: { hl: [-.16, .1, .46], hr: [.2, .02, .4], bf: .14, ph: -.08 }, wide: 1.2, speed: 1.08, steady: 1.36, combo: 2, grip: 1.4, ukemi: .5,
    light: { h: L('palm', 9), l: L('-lowkick', 9, .46, 2.2), r: L('lowkick', 9, .46, 2.2) }, heavy: { h: H('overhand', 17, .85), l: H('-slap', 17), r: H('elbow', 19) },
    sig: { name: 'Kaeshi-waza', kind: 'counter', toss: 'hip', w: .75, note: 'Wait for a punch, then return the owner' }, throw: 'hip'
  },
  capoeira: {
    name: 'Capoeira', from: 'Salvador, 1700s', line: 'Took two lessons in Bahia and will tell you about it. Never stands still.',
    guard: { hl: [-.4, .1, .25], hr: [.18, .18, .32], bf: .22, ph: -.2 }, wide: 1.5, speed: 1.14, steady: 1.12, combo: 3, ginga: 1, slip: 1.25,
    light: { h: L('teep', 8, .48, 1.2), l: L('-lowkick', 8), r: L('slap', 8, .42) }, heavy: { h: H('-armada', 21, .86), l: H('-meialua', 25, .92, 2.8), r: H('meialua', 25, .92, 2.8) },
    sig: { name: 'Rasteira', kind: 'strike', s: 'sweep', dmg: 4, w: .55, push: 1, trip: 1, dir: 'h', note: 'Takes the legs away. Dodge it or sit down' }, throw: 'trip'
  },
  kickbox: {
    name: 'Dutch kickboxing', from: 'Amsterdam, 1978', line: 'Three punches so you forget your leg. Then your leg.',
    guard: { hl: [-.14, .2, .32], hr: [.15, .2, .26], bf: .05, ph: -.02 }, wide: 1.1, speed: 1.1, steady: 1.22, combo: 4,
    light: { h: L('-cross', 7, .4), l: L('-hook', 8, .43), r: L('lowkick', 10, .46, 1.4) }, heavy: { h: H('knee', 20, .78), l: H('-highkick', 22, .88), r: H('midkick', 20, .8) },
    sig: { name: 'Question mark kick', kind: 'strike', s: 'highkick', dmg: 24, w: .9, push: 2.6, dir: 'r', note: 'Starts low, ends at your ear. Cannot be blocked' }, throw: 'trip'
  },
  zuiquan: {
    name: 'Drunken fist', from: 'A DVD, 1998', line: 'The only one here who trained for this. Gets better with every glass.',
    guard: { hl: [-.3, .22, .4], hr: [.2, .06, .3], bf: -.08, ph: -.1 }, wide: 1.2, speed: .95, steady: .95, combo: 3, drunk: 1, sway: 1, slip: 1.15,
    light: { h: L('cup', 6), l: L('-cup', 6), r: L('cup', 6) }, heavy: { h: H('overhand', 20), l: H('-backfist', 21, .86), r: H('uppercut', 21) },
    sig: { name: 'Falling immortal', kind: 'fall', dmg: 11, w: .6, push: 4.2, note: 'Falls on you, on purpose. The floor is a friend' }, throw: 'trip'
  },
  bouncer: {
    name: 'Forty years behind a bar', from: 'Here', line: 'Has not had a drop since 2009.',
    guard: { hl: [-.16, .12, .42], hr: [.18, .1, .34], bf: .06, ph: -.03 }, wide: 1.2, speed: 1.02, steady: 1.5, combo: 3, grip: 1.3,
    light: { h: L('palm', 8), l: L('-slap', 8), r: L('slap', 8) }, heavy: { h: H('forearm', 21), l: H('-hook', 21), r: H('hook', 21) },
    sig: { name: 'You are leaving', kind: 'grab', toss: 'shove', w: .55, note: 'By the collar, towards the door' }, throw: 'shove'
  }
};

export const HEADBUTT = { s: 'headbutt', dmg: 17, w: .42, a: .1, r: .5, push: 2.4, unblock: true, self: 7, name: 'Kopstoot' };
export const STOOLHIT = { s: 'stool', dmg: 24, w: .85, a: .13, r: .55, push: 4, unblock: true, stool: true };
export const TOSS = { s: 'throwit', dmg: 0, w: .32, a: .1, r: .3, push: 0, toss: true };

// ---- Fighters ---------------------------------------------------------------------------------------------------
export const FIGHTERS = [
  { id: 'ria', name: 'Rooie Ria', hat: 0, style: 'boxing', look: { h: 1.0, w: 1.0, belly: .25, skin: '#e2a688', hair: '#b8401c', cut: 'long', top: '#2b2b30', leg: '#3d4a63', shoe: '#e9e2d2' } },
  { id: 'gert', name: 'Lange Gert', hat: 0, style: 'catch', look: { h: 1.08, w: 1.18, belly: .7, skin: '#d99a78', hair: '#6b4a2c', cut: 'short', beard: 'full', top: '#8f2f22', plaid: '#2a1c18', leg: '#2c3a55', shoe: '#5b3a22' } },
  { id: 'loes', name: 'Loes', hat: 1, style: 'savate', look: { h: 1.02, w: .9, belly: 0, skin: '#e8b598', hair: '#d8b56a', cut: 'tail', top: '#e6e0d0', stripe: '#24466b', leg: '#26272e', shoe: '#7a2020' } },
  { id: 'wim', name: 'Kleine Wim', hat: 1, style: 'sumo', look: { h: 1.0, w: 1.36, belly: 1, skin: '#dda07f', hair: '#8f8a80', cut: 'bald', beard: 'tash', top: '#d3a62c', leg: '#3a3f3a', shoe: '#22251f' } },
  { id: 'sjaan', name: 'Tante Sjaan', hat: 2, style: 'judo', look: { h: .93, w: 1.1, belly: .45, skin: '#dba184', hair: '#c9c4bb', cut: 'bun', glasses: 1, top: '#6b3f7a', leg: '#4a3a2c', shoe: '#c9b38a' } },
  { id: 'joost', name: 'Joost', hat: 2, style: 'capoeira', look: { h: 1.05, w: .88, belly: .05, skin: '#d8a27e', hair: '#4a3020', cut: 'long', beard: 'goat', top: '#4d8f8a', leg: '#d8d0bd', shoe: '#6b4a2c' } },
  { id: 'samir', name: 'Samir', hat: 3, style: 'kickbox', look: { h: 1.03, w: 1.02, belly: .1, skin: '#b87f58', hair: '#17130f', cut: 'short', beard: 'stub', top: '#e8e4da', apron: '#a02020', leg: '#1f2126', shoe: '#ececec' } },
  { id: 'henk', name: 'Henk', hat: 3, style: 'zuiquan', look: { h: .98, w: .98, belly: .55, skin: '#e09a80', hair: '#a99c88', cut: 'ring', beard: 'tash', top: '#5f6e3c', leg: '#5a4632', shoe: '#3a2a1c' } }
];
export const COR = { id: 'cor', name: 'Ome Cor', hat: -1, style: 'bouncer', look: { h: 1.1, w: 1.28, belly: .6, skin: '#d4967a', hair: '#d9d4c8', cut: 'ring', beard: 'tash', top: '#ece6d8', apron: '#28303a', leg: '#1d1d22', shoe: '#1a1512' } };
export const byId = id => id === 'cor' ? COR : FIGHTERS.find(f => f.id === id);

// The rest of the regulars, for bigger brawls.
export const REGULARS = ['Kees', 'Truus', 'Appie', 'Bea', 'Dirk', 'Mo', 'Nel', 'Piet', 'Yvonne', 'Sjors', 'Coby', 'Arie', 'Fatima', 'Bertus', 'Ineke', 'Ruud'];

// ---- Ground -----------------------------------------------------------------------------------------------------
// Head speed in m/s times this is the blow to the skull. Above SKULL nobody gets up again.
export const HARD = { rug: .3, grass: .3, boards: .58, felt: .5, wood: .85, glass: .45, tarmac: 1, pavement: 1, brick: .98, kerb: 1.4, steel: 1.2, iron: 1.45, water: 0 };
export const SKULL = 6.2;
export const GROUND = { rug: 'the rug', grass: 'the grass', boards: 'the floorboards', felt: 'the pool table', wood: 'the furniture', glass: 'the window', tarmac: 'the tarmac', pavement: 'the pavement', brick: 'the street', kerb: 'the kerb', steel: 'a truck', iron: 'an iron post', water: 'the canal' };

// ---- Rounds between fights --------------------------------------------------------------------------------------
export const ROUNDS = [
  { id: 'pint', name: 'Pint', icon: 'pint', text: 'Hurts less, sways more.', add: { dr: .5, lights: 20 } },
  { id: 'kopstoot', name: 'Kopstoot', icon: 'shot', text: 'Beer and a jenever. Your headbutt hits half as hard again and no longer hurts you.', add: { dr: .7 }, perk: 'butt' },
  { id: 'kroket', name: 'Kroket', icon: 'kroket', text: 'Something in your stomach. Sober up a glass and a half.', add: { dr: -.7, lights: 10 } },
  { id: 'water', name: 'Tap water', icon: 'water', text: 'Everybody laughs. You see straight.', add: { dr: -1 } },
  { id: 'coffee', name: 'Coffee, black', icon: 'coffee', text: 'Your guard stops wandering.', perk: 'alert' },
  { id: 'eggs', name: 'Pickled egg', icon: 'egg', text: 'You get your breath back a third faster.', perk: 'wind' },
  { id: 'boots', name: 'Beer mats in your shoes', icon: 'mat', text: 'Harder to tip over.', perk: 'steady' },
  { id: 'hat', name: 'Newspaper in your hat', icon: 'paper', text: 'Your skull takes a third less from any floor.', perk: 'padded' },
  { id: 'nuts', name: 'Bowl of nuts', icon: 'nuts', text: 'Heavy blows do a fifth more.', perk: 'heavy' },
  { id: 'song', name: 'Sing-along', icon: 'note', text: 'Yelling makes everyone nearby lose their footing.', perk: 'loud' },
  { id: 'arm', name: 'Arm wrestling', icon: 'arm', text: 'Throws go further and nobody breaks your grip.', perk: 'grip' },
  { id: 'toilet', name: 'A quiet five minutes', icon: 'door', text: 'Start the next fight fully awake, with half a glass less.', add: { dr: -.25, lights: 60 } }
];

// ---- The night --------------------------------------------------------------------------------------------------
// vs: number of opponents, mates: how many of your own come along.
export const NIGHT = [
  { at: '22:15', name: 'The wrong stool', map: 'cafe', zone: 'bar', dr: .9, vs: 1, mates: 0, skill: .25, text: 'Somebody sat on your stool. Somebody with a different hat.' },
  { at: '23:40', name: 'Who put this song on', map: 'cafe', zone: 'bar', dr: 1.4, vs: 2, mates: 1, skill: .38, text: 'It has played four times. One of them keeps feeding the jukebox.' },
  { at: '00:55', name: 'Say that outside', map: 'cafe', zone: 'terrace', dr: 1.8, vs: 1, mates: 0, skill: .52, text: 'The pavement does not forgive like the floor in there. Mind his head. Mind yours.' },
  { at: '02:10', name: 'Which way is home', map: 'cafe', zone: 'quay', dr: 2.2, vs: 3, mates: 2, skill: .55, text: 'The canal is cold but soft. The posts are neither.' },
  { at: '03:30', name: 'Last kroket', map: 'truck', zone: 'lot', dr: 2.5, vs: 4, mates: 3, skill: .62, text: 'One kroket left at the truck stop, eight people in the queue.' },
  { at: '05:00', name: 'Closing time', map: 'cafe', zone: 'bar', dr: 2.7, vs: 1, mates: 0, skill: .92, boss: true, text: 'Ome Cor wants to go to bed. Ome Cor has not had a drink since 2009.' }
];

export const MODES = {
  duel: { name: 'Duel', text: 'One against one, first to three.' },
  brawl: { name: 'Brawl', text: 'Two hats, up to four a side. Last hat standing.' },
  four: { name: 'Four hats', text: 'All four hats at once, two of each.' },
  hats: { name: 'Hat thieves', text: 'Knock hats off and carry them away. First side to seven.' }
};

// ---- Talk -------------------------------------------------------------------------------------------------------
export const TALK = {
  yell: ['COME ON THEN!', 'HOLD MY BEER!', 'I LOVE YOU BUT NO!', 'DO YOU KNOW WHO I THINK I AM?', 'THAT WAS MY STOOL!', 'WHO WANTS SOME? NOT YOU, BEA!', 'I AM COMPLETELY FINE!', 'SAY IT TO MY HAT!'],
  hurt: ['Ow. Fair.', 'My good ear!', 'That one counted.', 'I felt that tomorrow.', 'Was that a kick?', 'Not the face!', 'Rude.'],
  miss: ['Stand still, both of you.', 'I hit the other one.', 'Meant to do that.', 'Wind.'],
  block: ['Nope.', 'Saw that.', 'Too slow, love.'],
  parry: ['Ha!', 'Old school!', 'And back.'],
  fall: ['The floor moved.', 'I am resting.', 'Who put that there?', 'Down is fine.'],
  hug: ['I love you, man.', 'You are my best mate.', 'Sorry about your nose.', 'Never change.', 'You smell of herring. I missed you.'],
  hat: ['Not the hat!', 'My hat!', 'Give that back!'],
  caught: ['Got you.', 'Easy, easy.', 'I have your head.'],
  drink: ['Medicinal.', 'Cheers.', 'Better.'],
  dead: ['...', 'Is he...', 'Oh no.', 'Call someone.', 'He was fine a minute ago.'],
  win: ['Another round!', 'Same time next week?', 'Who is buying?']
};
