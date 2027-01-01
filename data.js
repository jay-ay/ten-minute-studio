/* ---------- YOUR KIT: edit this when something changes ----------
   dumbbells are pairs. rings are the 2 kg donut weights, also a pair. loop is the red loop band, flat the medium flat band.
   Set anything to false and its exercises disappear. */
const KIT = { kettlebell: [5], dumbbells: [1, 4], rings: [2], chair: true, towel: true, mat: true, bar: true, loop: true, flat: true, blocks: true, bolster: true };

/* The week. 'press/raise' means press in round one, raise in round two.
   Strength repeats the same lifts for a four-week block; core rotates. */
const WEEK = [
  { id: 'A', name: 'Strength A', sub: 'Squat, push, brace', slots: ['squat', 'push', 'bridge/calf', 'press/raise', 'brace'] },
  { id: 'C', name: 'Core', sub: 'Six moves, twice round', slots: ['front', 'rotate', 'side', 'lower', 'back', 'pace'] },
  { id: 'B', name: 'Strength B', sub: 'Hinge, pull, single leg', slots: ['hinge', 'pull', 'lunge/sidelunge', 'row', 'arms/rear'] },
  { id: 'M', name: 'Mobility', sub: 'Sun salutation' }
];
/* seconds: every plan is 2 rounds and must total 600 */
const TIMING = { A: { prep: 20, work: 40 }, B: { prep: 20, work: 40 }, C: { prep: 10, work: 40 } };
const BLOCK_WEEKS = 4, DONE_AT = 0.8;

/* Poses. h hip [x,y], t torso lean in degrees (0 upright, 90 facing forward and flat),
   a/A near and far hand relative to the shoulder (third value 1 = absolute),
   f/F near and far ankle, n neck angle offset, g foot direction, e elbow side */
const ST = [122, 146], SF = [114, 146], DOWN = [2, 37];
const lie = (o) => ({ h: [118, 143], t: -90, a: [36, 3], A: [36, 3], f: [150, 146], F: [146, 146], g: [9, 3], ...o });
const plankTop = (o) => ({ h: [107, 122], t: 68, a: [144, 147, 1], A: [140, 147, 1], f: [55, 142], F: [52, 142], g: [2, 8], ...o });
const elbows = (o) => ({ h: [107, 131], t: 83, a: [160, 148, 1], A: [156, 148, 1], f: [52, 142], F: [49, 142], g: [2, 8], ...o });
const quad = (o) => ({ h: [95, 118], t: 81, a: [133, 147, 1], A: [129, 147, 1], f: [67, 147], F: [64, 147], g: [-9, 2], ...o });
const hang = (o) => ({ h: [118, 79], t: 0, a: [121, 4, 1], A: [117, 4, 1], f: [104, 128], F: [100, 127], g: [2, 9], ...o });
const stand = (o) => ({ h: [118, 91], t: 3, a: DOWN, A: DOWN, f: ST, F: SF, ...o });
const hinge = (o) => ({ h: [98, 97], t: 72, a: [0, 36], A: [-2, 36], f: ST, F: SF, n: -14, ...o });

const front = (o) => ({ h: [115, 91], t: 0, A: [0, 0], f: [125, 147], F: [105, 147], sy: 0, hy: 0, ...o });

const EX = [
/* ---- strength A ---- */
{ id: 'chairsquat', n: 'Single-leg squat to chair', slot: 'squat', eq: ['chair'], prop: 'chair', mus: 'Thighs, glutes, balance', sp: 5, uni: 1,
  tip: ['One foot down, the other held out', 'Three slow seconds down', 'Touch the seat, then drive up'], care: 'Put the chair against a wall. Do not drop the last few inches, and stop if your knee hurts.',
  start: 1, steps: ['Chair, fingertips on a wall', 'Chair, 3 seconds down', 'Chair, 3 down, 4 kg at your chest', 'Chair, 3 down, 5 kg at your chest', 'Lower seat, 3 seconds down', 'Lower seat, 5 kg at your chest'],
  p: [stand({ a: [33, 8], A: [33, 8], F: [142, 136], G: [9, -3] }), stand({ h: [90, 115], t: 30, a: [36, 4], A: [36, 4], F: [146, 132], G: [9, -4], n: -14 })] },
{ id: 'dbsquat', n: 'Dumbbell squat', slot: 'squat', eq: ['dumbbells'], prop: 'db', mus: 'Thighs, glutes', sp: 4,
  tip: ['Arms long by your sides', 'Chest tall as you sit', 'Drive up through the whole foot'], care: 'Go only as deep as your heels stay down.',
  alt: 1, start: 1, steps: ['2 × 4 kg', '2 × 4 kg, 3 seconds down', '2 × 4 kg, 3 down and 2 hold', '2 × 4 kg, one and a half reps', '2 × 4 kg, one and a half, 3 down'],
  p: [stand({}), stand({ h: [96, 124], t: 32, a: [2, 36], A: [2, 36], n: -16 })] },
{ id: 'goblet', n: 'Goblet squat', slot: 'squat', eq: ['kettlebell'], prop: 'kb', mus: 'Thighs, glutes, core', sp: 4,
  tip: ['Hold the bell close to your chest', 'Sit down between your hips', 'Push the floor away to stand'], care: 'Go only as deep as your heels stay down.',
  alt: 1, start: 1, steps: ['5 kg kettlebell', '5 kg, 3 seconds down', '5 kg, 3 down and 2 hold', '5 kg, one and a half reps', '5 kg, one and a half, 3 down'],
  p: [stand({ a: [13, 13], A: [13, 13] }), stand({ h: [97, 126], t: 26, a: [14, 12], A: [14, 12], n: -14 })] },
{ id: 'hugsquat', n: 'Bolster hug squat', slot: 'squat', eq: ['bolster'], prop: 'bol', mus: 'Thighs, glutes, upper back, core', sp: 4,
  tip: ['Hug the bolster tight to your chest', 'Do not let it pull you forward', 'Sit down between your hips'], care: 'Go only as deep as your heels stay down.',
  alt: 1, start: 1, steps: ['Bolster', 'Bolster, 3 seconds down', 'Bolster, 3 down and 2 hold', 'Bolster, one and a half reps', 'Bolster, one and a half, 3 down'],
  p: [stand({ a: [15, 9], A: [15, 9] }), stand({ h: [97, 126], t: 24, a: [16, 8], A: [16, 8], n: -14 })] },
{ id: 'pushup', n: 'Push-up', slot: 'push', eq: ['mat'], mus: 'Chest, shoulders, triceps', sp: 3,
  tip: ['One straight line, head to heels', 'Elbows angled back, not wide', 'Press the floor away'], care: 'If your lower back sags, drop to your knees.',
  start: 1, steps: ['From your knees', 'Full push-up', 'Full, 3 seconds down', 'Full, 3 down and 2 hold', 'Feet raised on a sofa edge', 'Feet raised, 3 seconds down'],
  p: [plankTop({}), plankTop({ h: [109, 135], t: 83 })] },
{ id: 'closepush', n: 'Close-grip push-up', slot: 'push', eq: ['mat'], mus: 'Triceps, chest', sp: 3,
  tip: ['Hands under your shoulders', 'Elbows brush your ribs', 'Keep your hips level'], care: 'Ease off if your wrists complain.',
  start: 1, steps: ['From your knees', 'Full close-grip', 'Full, 3 seconds down', 'Full, 3 down and 2 hold', 'Hands touching, diamond shape', 'Diamond, 3 seconds down'],
  p: [plankTop({}), plankTop({ h: [109, 135], t: 83 })] },
{ id: 'bridge', n: 'Weighted glute bridge', slot: 'bridge', eq: ['kettlebell', 'mat'], prop: 'hip', mus: 'Glutes, hamstrings', sp: 3, uni: [2, 3, 4],
  tip: ['Rest the bell on your hips', 'Squeeze your glutes to lift', 'Ribs down at the top'], care: 'Lift with your glutes, not your lower back.',
  start: 1, steps: ['5 kg kettlebell', '5 kg, 3 second hold', 'Single leg, no weight', 'Single leg, 5 kg', 'Single leg, 5 kg, 3 second hold'],
  p: [lie({ a: [36, -5], A: [36, -5] }), lie({ h: [113, 122], t: -123.5, n: 33, a: [31, -26], A: [31, -26] })] },
{ id: 'hamslide', n: 'Hamstring slide', slot: 'bridge', eq: ['towel'], prop: 'towel', mus: 'Hamstrings, glutes', sp: 5, uni: [4],
  tip: ['Heels on a towel, hips up', 'Slide your heels away slowly', 'Drag them back with hips high'], care: 'Needs a smooth floor. Stop and reset if your hamstring cramps.',
  steps: ['Slide out, drop your hips, reset', 'Out and back', 'Out and back, 3 seconds out', 'Both out, one leg back', 'Single leg'],
  p: [lie({ h: [113, 122], t: -123.5, n: 33 }), lie({ h: [116, 131], t: -108.4, n: 18, f: [171, 146], F: [168, 146] })] },
{ id: 'slbridge', n: 'Single-leg glute bridge', slot: 'bridge', eq: ['mat'], mus: 'Glutes, hamstrings', sp: 4, uni: [1, 2, 3, 4],
  tip: ['One foot planted, one knee up', 'Drive through the planted heel', 'Keep your hips level'], care: 'Go back to two feet if your hamstring cramps.',
  start: 1, steps: ['Both feet, 3 second hold', 'Single leg', 'Single leg, 3 seconds down', 'Single leg, 3 down and 2 hold', 'Single leg, heel on a sofa edge'],
  p: [lie({ F: [126, 98] }), lie({ h: [113, 122], t: -123.5, n: 33, F: [122, 78] })] },
{ id: 'calf', n: 'Single-leg calf raise', slot: 'calf', eq: ['dumbbells'], prop: 'db1', wt: 1, mus: 'Calves, ankles', sp: 3.5, uni: [1, 2, 3, 4, 5],
  tip: ['Fingertips on a wall', 'Push through your big toe', 'Pause at the very top'], care: 'Lower all the way each time. Skip the step version if your Achilles is sore.',
  start: 1, steps: ['Both feet, 3 seconds down', 'Single leg', 'Single leg, 3 seconds down', 'Single leg, 4 kg', 'Single leg, 4 kg, 3 seconds down', 'On a stair edge, 3 seconds down'],
  p: [stand({ F: [104, 130], G: [-4, 8] }), stand({ h: [121, 82], f: [124, 137], g: [7, 10], F: [107, 121], G: [-4, 8] })] },
{ id: 'press', n: 'Overhead press', slot: 'press', eq: ['dumbbells'], prop: 'db', mus: 'Shoulders, triceps', sp: 3,
  tip: ['Start at shoulder height', 'Ribs down, glutes tight', 'Finish with arms by your ears'], care: 'Stop short if your lower back arches.',
  start: 1, steps: ['2 × 2 kg rings', '2 × 4 kg', '2 × 4 kg, 3 seconds down', '2 × 4 kg, 3 down and 2 hold', '2 × 4 kg, one and a half reps', '2 × 4 kg, one and a half, 3 down'],
  p: [stand({ a: [11, -3], A: [9, -3] }), stand({ a: [2, -37], A: [0, -37] })] },
{ id: 'kbpress', n: 'One-arm kettlebell press', slot: 'press', eq: ['kettlebell'], prop: 'kb', mus: 'Shoulders, core', sp: 3, uni: 1,
  tip: ['Bell rests on your forearm', 'Press straight up', 'Do not lean away'], care: 'Keep your wrist straight under the bell.',
  steps: ['5 kg kettlebell', '5 kg, 3 seconds down', '5 kg, 3 down and 2 hold', '5 kg, slow both ways'],
  p: [stand({ a: [11, -3] }), stand({ a: [2, -37] })] },
{ id: 'deficit', n: 'Push-up on blocks', slot: 'push', eq: ['blocks', 'mat'], prop: 'blk', mus: 'Chest, shoulders, triceps', sp: 3.5,
  tip: ['One hand on each block', 'Chest sinks below your hands', 'One straight line, head to heels'], care: 'Lay the blocks flat on the mat, and test that they do not slide.',
  start: 1, steps: ['From your knees', 'Full push-up', 'Full, 3 seconds down', 'Full, 3 down and 2 hold', 'Feet raised on a sofa edge'], start: 1,
  p: [plankTop({ h: [107, 119], t: 65, a: [144, 141, 1], A: [140, 141, 1] }), plankTop({ h: [109, 137], t: 86, a: [144, 141, 1], A: [140, 141, 1] })] },
{ id: 'bolbridge', n: 'Bolster glute bridge', slot: 'bridge', eq: ['bolster', 'mat'], prop: 'bolhip', mus: 'Glutes, hamstrings', sp: 3,
  tip: ['Bolster across your hips', 'Hold it steady with both hands', 'Squeeze your glutes to lift'], care: 'Lift with your glutes, not your lower back.', uni: [2, 3],
  steps: ['Bolster', 'Bolster, 3 second hold', 'Single leg, bolster', 'Single leg, 3 seconds down'],
  p: [lie({ a: [35, -7], A: [35, -7] }), lie({ h: [113, 122], t: -123.5, n: 33, a: [29, -28], A: [29, -28] })] },
{ id: 'loopbridge', n: 'Loop band glute bridge', slot: 'bridge', eq: ['loop', 'mat'], prop: 'loop', mus: 'Glutes, outer hips', sp: 3,
  tip: ['Loop just above your knees', 'Press your knees out all the way', 'Squeeze your glutes to lift'], care: 'Do not let the band pull your knees in.',
  steps: ['Red loop', 'Red loop, 3 second hold', 'Hold high, press knees out', 'Single leg, other knee held out'], uni: [3],
  p: [lie({}), lie({ h: [113, 122], t: -123.5, n: 33 })] },
{ id: 'bandpress', n: 'Banded overhead press', slot: 'press', eq: ['flat'], prop: 'band', mus: 'Shoulders, triceps', sp: 3,
  tip: ['Stand on the middle of the band', 'Start at shoulder height', 'Ribs down as you press'], care: 'Check the band for nicks, and keep it flat under your whole foot.',
  steps: ['Medium band, one foot on it', 'One foot, 3 seconds down', 'Both feet on it', 'Both feet, 3 seconds down'],
  p: [stand({ a: [11, -3], A: [9, -3] }), stand({ a: [2, -37], A: [0, -37] })] },
{ id: 'lateral', n: 'Lateral raise', slot: 'raise', eq: ['rings', 'dumbbells'], prop: 'ring', view: 'front', mus: 'Sides of your shoulders', sp: 3.5,
  tip: ['Arms out to a crucifix', 'Lead with your elbows', 'Lower slower than you lift'], care: 'Stop at shoulder height, and go lighter if you have to shrug.',
  start: 1, steps: ['2 × 1 kg', '2 × 2 kg rings', '2 × 2 kg rings, 3 seconds down', '2 × 2 kg rings, 2 second hold', '2 × 4 kg'],
  p: [front({ a: [3, 37] }), front({ a: [38, 0] })] },
{ id: 'yraise', n: 'Y raise', slot: 'raise', eq: ['rings', 'dumbbells'], prop: 'ring', view: 'front', mus: 'Shoulders, upper back', sp: 3.5,
  tip: ['Arms up and out at 45 degrees', 'Thumbs point to the ceiling', 'Ribs stay down'], care: 'Keep it light. Stop lower if your shoulder pinches.',
  steps: ['2 × 1 kg', '2 × 1 kg, 3 seconds down', '2 × 1 kg, 2 second hold', '2 × 2 kg rings'],
  p: [front({ a: [3, 37] }), front({ a: [27, -27] })] },
{ id: 'plank', n: 'Forearm plank', slot: 'brace front', eq: ['mat'], mus: 'Deep core, shoulders', sp: 5,
  tip: ['Elbows under your shoulders', 'Squeeze your glutes', 'Breathe behind the brace'], care: 'Stop if you feel it in your lower back.',
  start: 1, steps: ['From your knees', 'Full plank', 'Full, lift alternate feet', 'Full, elbows further forward', 'Elbows forward, lift alternate feet'],
  p: [elbows({}), elbows({ h: [107, 128], t: 85 })] },
{ id: 'bear', n: 'Bear hold', slot: 'brace pace', eq: ['mat'], mus: 'Deep core, thighs', sp: 5,
  tip: ['Knees hover just off the mat', 'Back flat as a table', 'Push the floor away'], care: 'Rest your knees down between efforts if you need to.',
  steps: ['Hold, resting as needed', 'Unbroken hold', 'Hold, tap alternate shoulders', 'Slow crawl, forward and back'],
  p: [quad({ h: [95, 112], t: 87, f: [68, 143], F: [65, 143], g: [2, 7] }), quad({ h: [95, 110], t: 89, f: [68, 143], F: [65, 143], g: [2, 7] })] },
/* ---- strength B ---- */
{ id: 'rdl', n: 'Romanian deadlift', slot: 'hinge', eq: ['dumbbells'], prop: 'db', mus: 'Hamstrings, glutes, back', sp: 4, uni: [2, 3, 4],
  tip: ['Push your hips back', 'Weights slide down your thighs', 'Stand tall, squeeze your glutes'], care: 'Keep your back flat. Stop where your hamstrings stop you.',
  start: 1, steps: ['2 × 4 kg', '2 × 4 kg, 3 seconds down', 'Single leg, 4 kg', 'Single leg, 2 × 4 kg', 'Single leg, 2 × 4 kg, 3 seconds down'],
  p: [stand({}), hinge({})] },
{ id: 'swing', n: 'Kettlebell swing', slot: 'hinge', eq: ['kettlebell'], prop: 'kb', mus: 'Glutes, hamstrings', sp: 1.7, uni: [2],
  tip: ['Snap your hips forward', 'Arms are just ropes', 'Let the bell float, then hinge'], care: 'Clear the space in front of you. The power comes from your hips, not your arms.',
  steps: ['5 kg, steady', '5 kg, fast hips', '5 kg, one hand, swap halfway', '5 kg, swap hands every swing'],
  p: [hinge({ a: [-22, 29], A: [-22, 29] }), stand({ a: [37, 4], A: [37, 4] })] },
{ id: 'bandrdl', n: 'Banded deadlift', slot: 'hinge', eq: ['flat'], prop: 'band', mus: 'Hamstrings, glutes, back', sp: 4,
  tip: ['Stand on the band, hold both ends', 'Push your hips back', 'Drive up against the stretch'], care: 'Check the band for nicks, and keep your back flat.',
  steps: ['Medium band', 'Medium band, 3 seconds down', 'Medium band, shorter grip', 'Shorter grip, 3 seconds down'],
  p: [hinge({}), stand({})] },
{ id: 'pullup', n: 'Pull-up builder', slot: 'pull', eq: ['bar'], prop: 'bar', mus: 'Back, biceps, grip', sp: 4,
  tip: ['Shoulders down before you pull', 'Drive elbows to your ribs', 'Lower with control'], care: 'Check the bar is secure first. Step down, never drop.',
  start: 1, steps: ['Slow lowers, step up to start', '2 pull-ups, then slow lowers', '3 pull-ups, then slow lowers', '4 pull-ups, then slow lowers', '5 pull-ups, then slow lowers', '6 pull-ups, then slow lowers'],
  p: [hang({}), hang({ h: [114, 55], t: 4, f: [100, 104], F: [96, 103] })] },
{ id: 'chinup', n: 'Chin-up builder', slot: 'pull', eq: ['bar'], prop: 'bar', mus: 'Biceps, back, grip', sp: 4,
  tip: ['Palms facing you', 'Chest up towards the bar', 'Lower all the way'], care: 'Check the bar is secure first. Step down, never drop.',
  start: 1, steps: ['Slow lowers, step up to start', '2 chin-ups, then slow lowers', '3 chin-ups, then slow lowers', '4 chin-ups, then slow lowers', '5 chin-ups, then slow lowers', '6 chin-ups, then slow lowers'],
  p: [hang({}), hang({ h: [114, 55], t: 4, f: [100, 104], F: [96, 103] })] },
{ id: 'revlunge', n: 'Reverse lunge', slot: 'lunge', eq: ['dumbbells'], prop: 'db', mus: 'Thighs, glutes, balance', sp: 3.5, uni: 1,
  tip: ['Step straight back', 'Back knee towards the mat', 'Push up through the front heel'], care: 'Shorten the step if your front knee aches.',
  start: 1, steps: ['2 × 2 kg rings', '2 × 4 kg', '2 × 4 kg, 3 seconds down', '2 × 4 kg, 3 down and 2 hold', '2 × 4 kg, one and a half reps'],
  p: [stand({}), stand({ h: [108, 119], t: 6, f: [131, 146], F: [70, 141], g: [9, 1], G: [2, 8] })] },
{ id: 'split', n: 'Split squat', slot: 'lunge', eq: ['kettlebell'], prop: 'kb', mus: 'Thighs, glutes', sp: 3.5, uni: 1,
  tip: ['Feet stay planted, long stance', 'Drop straight down', 'Front heel stays heavy'], care: 'Hold a wall if your balance goes.',
  start: 1, steps: ['No weight', '5 kg kettlebell', '5 kg, 3 seconds down', '5 kg, 3 down and 2 hold', 'Back foot on a sofa edge, no weight', 'Back foot raised, 5 kg'],
  p: [stand({ h: [104, 97], a: [13, 13], A: [13, 13], f: [128, 146], F: [76, 141], G: [2, 8] }), stand({ h: [104, 119], a: [13, 13], A: [13, 13], f: [128, 146], F: [68, 141], G: [2, 8] })] },
{ id: 'sidelunge', n: 'Side lunge', slot: 'sidelunge', eq: ['kettlebell'], prop: 'kbc', wt: 1, view: 'front', mus: 'Inner thighs, glutes, outer hips', sp: 4,
  tip: ['Step wide, sit into one hip', 'Keep the other leg straight', 'Push back to the middle, swap sides'], care: 'Start shallow. Go only as wide as your inner thigh allows.',
  steps: ['No weight', '5 kg at your chest', '5 kg, 3 seconds down', '5 kg, 3 down and 2 hold', '5 kg, stay low between sides'],
  p: [front({ a: [-10, 16] }), front({ h: [124, 111], a: [-10, 16], sy: 4, hy: 2, f: [138, 147], F: [76.1, 147] })] },
{ id: 'row', n: 'Bent-over row', slot: 'row', eq: ['dumbbells'], prop: 'db', mus: 'Upper back, biceps', sp: 3,
  tip: ['Hinge and stay there', 'Pull your elbows to your hips', 'Pause at the top'], care: 'Keep your back flat and your knees soft.',
  steps: ['2 × 4 kg', '2 × 4 kg, 2 second pause', '2 × 4 kg, pause and 3 down', '2 × 4 kg, one and a half reps'],
  p: [hinge({}), hinge({ a: [-14, 13], A: [-16, 13] })] },
{ id: 'kbrow', n: 'One-arm kettlebell row', slot: 'row', eq: ['kettlebell'], prop: 'kb', mus: 'Upper back, biceps', sp: 3, uni: 1,
  tip: ['Hinge, free hand on your thigh', 'Pull the bell to your hip', 'Do not twist open'], care: 'Keep your back flat and your knees soft.',
  steps: ['5 kg kettlebell', '5 kg, 2 second pause', '5 kg, pause and 3 down', '5 kg, one and a half reps'],
  p: [hinge({ A: [-16, 28] }), hinge({ a: [-14, 13], A: [-16, 28] })] },
{ id: 'bandrow', n: 'Banded row', slot: 'row', eq: ['flat'], prop: 'band', mus: 'Upper back, biceps', sp: 3,
  tip: ['Stand on the middle of the band', 'Hinge and stay there', 'Squeeze at the top'], care: 'Check the band for nicks before you start.',
  steps: ['Medium band', 'Medium band, 2 second pause', 'Medium band, wider stance', 'Wider stance, 3 seconds down'],
  p: [hinge({}), hinge({ a: [-14, 13], A: [-16, 13] })] },
{ id: 'curl', n: 'Biceps curl', slot: 'arms', eq: ['dumbbells'], prop: 'db', mus: 'Biceps', sp: 3,
  tip: ['Elbows pinned to your sides', 'Curl without swinging', 'Lower slowly'], care: 'If you have to lean back, go lighter.',
  start: 1, steps: ['2 × 2 kg rings', '2 × 4 kg', '2 × 4 kg, 3 seconds down', '2 × 4 kg, one and a half reps', '2 × 4 kg, one and a half, 3 down'],
  p: [stand({}), stand({ a: [13, 4], A: [11, 4] })] },
{ id: 'tricep', n: 'Overhead triceps extension', slot: 'arms', eq: ['dumbbells'], prop: 'db1', mus: 'Triceps', sp: 3,
  tip: ['One weight, both hands', 'Elbows point forward', 'Lower behind your head'], care: 'Keep your ribs down so your back stays long.',
  steps: ['2 kg ring', '4 kg dumbbell', '4 kg, 3 seconds down', '4 kg, 3 down and 2 hold'],
  p: [stand({ a: [1, -37], A: [1, -37] }), stand({ a: [-15, -13], A: [-15, -13] })] },
{ id: 'bandcurl', n: 'Banded curl', slot: 'arms', eq: ['flat'], prop: 'band', mus: 'Biceps', sp: 3,
  tip: ['Stand on the middle of the band', 'Elbows pinned to your sides', 'Fight it on the way down'], care: 'Check the band for nicks before you start.',
  steps: ['Medium band, one foot on it', 'One foot, 3 seconds down', 'Both feet on it', 'Both feet, 3 seconds down'],
  p: [stand({}), stand({ a: [13, 4], A: [11, 4] })] },
{ id: 'revfly', n: 'Reverse fly', slot: 'rear', eq: ['rings', 'dumbbells'], prop: 'ring', view: 'front', mus: 'Backs of your shoulders, upper back', sp: 3.5,
  tip: ['Hinge forward and stay there', 'Open your arms out wide', 'Squeeze your shoulder blades'], care: 'Keep your back flat and your knees soft.',
  start: 1, steps: ['2 × 1 kg', '2 × 2 kg rings', '2 × 2 kg rings, 2 second hold', '2 × 2 kg rings, 3 seconds down', '2 × 4 kg'],
  p: [front({ a: [-2, 36], sy: 20, hy: 22 }), front({ a: [37, -4], sy: 20, hy: 22 })] },
{ id: 'extrot', n: 'Band outward turn', slot: 'rear', eq: ['flat'], prop: 'span', view: 'front', el: [3, 19], mus: 'Rotator cuff', sp: 3.5,
  tip: ['Elbows tucked to your sides', 'Bend them to 90 degrees', 'Turn your hands out slowly'], care: 'This should feel light. Loosen your grip on the band if your elbows drift.',
  steps: ['Loose grip on the band', 'Loose grip, 2 second hold', 'Tighter grip', 'Tighter grip, 3 seconds back'],
  p: [front({ a: [-5, 20] }), front({ a: [24, 17] })] },
{ id: 'apart', n: 'Band pull-apart', slot: 'rear', eq: ['flat'], prop: 'span', view: 'front', mus: 'Backs of your shoulders, upper back', sp: 3,
  tip: ['Arms straight out in front', 'Pull the band to your chest', 'Shoulders stay low'], care: 'Check the band for nicks, and keep it below your face.',
  steps: ['Medium band, wide grip', 'Wide grip, 2 second hold', 'Medium band, narrower grip', 'Narrower grip, 3 seconds down'],
  p: [front({ a: [-3, 9] }), front({ a: [37, 4] })] },
/* ---- core ---- */
{ id: 'deadbug', n: 'Dead bug', slot: 'front', eq: ['mat'], mus: 'Deep core', sp: 4,
  tip: ['Lower back pressed to the mat', 'Opposite arm and leg reach', 'Breathe out as you reach'], care: 'Shorten the reach if your back lifts.',
  steps: ['Heels tap the mat', 'Full reach', 'Full reach, 3 seconds each', 'Full reach, 1 kg in each hand'],
  p: [lie({ a: [2, -37], A: [0, -37], f: [146, 114], F: [143, 116] }), lie({ a: [2, -37], A: [-35, -8], f: [173, 137], F: [143, 116] })] },
{ id: 'hollow', n: 'Hollow hold', slot: 'front', eq: ['mat'], mus: 'Front of core', sp: 5, uni: [1],
  tip: ['Lower back stays down', 'Shoulders and legs float', 'Reach long both ways'], care: 'Bend your knees if your back arches.',
  steps: ['Knees tucked', 'One leg long, swap halfway', 'Both legs long', 'Both long, arms overhead'],
  p: [lie({ t: -76, a: [36, -4], A: [36, -4], f: [170, 126], F: [168, 128], g: [8, -4] }), lie({ t: -72, a: [36, -6], A: [36, -6], f: [170, 121], F: [168, 123], g: [8, -4] })] },
{ id: 'twist', n: 'Russian twist', slot: 'rotate', eq: ['kettlebell', 'mat'], prop: 'kb', mus: 'Obliques', sp: 2.6,
  tip: ['Lean back, chest open', 'Turn your ribs, not just arms', 'Heels light on the mat'], care: 'Go without weight if your back rounds.',
  steps: ['No weight', '2 kg ring', '5 kg kettlebell', '5 kg, feet lifted'],
  p: [lie({ h: [104, 141], t: -32, a: [27, 8], A: [27, 8], f: [148, 143], F: [144, 143] }), lie({ h: [104, 141], t: -32, a: [6, 22], A: [9, 21], f: [148, 143], F: [144, 143] })] },
{ id: 'taps', n: 'Plank shoulder tap', slot: 'rotate', eq: ['mat'], mus: 'Core, shoulders', sp: 2.4,
  tip: ['Feet wide for balance', 'Tap without rocking', 'Slow beats fast'], care: 'Drop to your knees if your hips swing.',
  start: 1, steps: ['From your knees', 'Full plank', 'Full, 2 second taps', 'Full, feet together', 'Feet together, 2 second taps'],
  p: [plankTop({}), plankTop({ a: [-3, 14] })] },
{ id: 'bicycle', n: 'Bicycle crunch', slot: 'rotate', eq: ['mat'], mus: 'Obliques, front of core', sp: 2.6,
  tip: ['Shoulder towards opposite knee', 'Long leg stays low', 'Elbows wide'], care: 'Do not pull on your neck.',
  steps: ['Heels tap the mat', 'Full, steady', 'Full, 2 second pause', 'Full, legs lower'],
  p: [lie({ t: -66, a: [-9, -14], A: [-9, -14], f: [142, 118], F: [173, 134], g: [8, 2] }), lie({ t: -66, a: [-9, -14], A: [-9, -14], f: [173, 134], F: [142, 118], g: [8, 2] })] },
{ id: 'sideplank', n: 'Side plank', slot: 'side', eq: ['mat'], mus: 'Obliques, hips', sp: 5, uni: 1,
  tip: ['Elbow under your shoulder', 'Lift your hips high', 'One long line'], care: 'Bend your lower knee for more support.',
  steps: ['From your knees', 'Full side plank', 'Full, top leg lifted', 'Full, 2 kg ring overhead'],
  p: [elbows({ h: [107, 129], t: 78, A: [4, -37], a: [154, 148, 1], g: [2, -8] }), elbows({ h: [107, 126], t: 80, A: [2, -37], a: [154, 148, 1], g: [2, -8] })] },
{ id: 'sidedip', n: 'Side plank dip', slot: 'side', eq: ['mat'], mus: 'Obliques', sp: 3, uni: 1,
  tip: ['Lower your hips to the mat', 'Lift past the straight line', 'Chest stays open'], care: 'Bend your lower knee for more support.',
  steps: ['From your knees', 'Full dip', 'Full, 3 seconds down', 'Full, 2 kg ring on your hip'],
  p: [elbows({ h: [107, 125], t: 81, A: [-22, 10], a: [154, 148, 1], g: [2, -8] }), elbows({ h: [106, 142], t: 62, A: [-22, 14], a: [154, 148, 1], g: [2, -8] })] },
{ id: 'march', n: 'Suitcase march', slot: 'side', eq: ['kettlebell'], prop: 'kb', mus: 'Obliques, grip, hips', sp: 2.6, uni: 1,
  tip: ['Bell in one hand only', 'Stand tall, do not lean', 'Lift each knee slowly'], care: 'Stand near a wall if your balance goes.',
  steps: ['5 kg kettlebell', '5 kg, 2 second knee hold', '5 kg, 3 second knee hold', '5 kg held overhead'],
  p: [stand({}), stand({ F: [134, 118] })] },
{ id: 'revcrunch', n: 'Reverse crunch', slot: 'lower', eq: ['mat'], mus: 'Lower core', sp: 3,
  tip: ['Curl your hips off the mat', 'Knees towards your chest', 'Lower without a thud'], care: 'Move slowly. Momentum does not count.',
  steps: ['Feet tap down each rep', 'Feet stay up', 'Feet up, 3 seconds down', 'Legs long as you lower'],
  p: [lie({ f: [146, 118], F: [143, 119] }), lie({ h: [115, 133], t: -105, n: 15, f: [118, 98], F: [115, 99] })] },
{ id: 'leglower', n: 'Leg lower', slot: 'lower', eq: ['mat'], mus: 'Lower core, hips', sp: 4,
  tip: ['Start with legs straight up', 'Lower only while your back stays flat', 'Breathe out on the way down'], care: 'Turn back as soon as your back lifts.',
  steps: ['Bent knees', 'One leg at a time', 'Both legs', 'Both, 3 seconds down'],
  p: [lie({ f: [124, 87], F: [121, 87], g: [6, -6] }), lie({ f: [171, 128], F: [168, 128], g: [8, -4] })] },
{ id: 'kneeraise', n: 'Hanging knee raise', slot: 'lower', eq: ['bar'], prop: 'bar', mus: 'Lower core, grip', sp: 3,
  tip: ['Shoulders pulled down', 'Curl your knees to your chest', 'Lower without swinging'], care: 'Check the bar is secure first. Step down, never drop.',
  start: 1, steps: ['One knee at a time', 'Both knees', 'Both, 3 seconds down', 'Legs straight', 'Legs straight, 3 seconds down'],
  p: [hang({ f: [118, 135], F: [115, 135] }), hang({ h: [115, 78], t: 4, f: [138, 90], F: [135, 91], g: [8, 4] })] },
{ id: 'birddog', n: 'Bird dog', slot: 'back', eq: ['mat'], mus: 'Lower back, glutes, core', sp: 4,
  tip: ['Reach long, not high', 'Hips stay square', 'Pause, then swap sides'], care: 'Fold the mat under your knees if they ache.',
  steps: ['Leg only', 'Arm and leg', 'Arm and leg, 3 second hold', 'Elbow to knee between reps'],
  p: [quad({}), quad({ a: [36, -6], F: [40, 112], G: [-3, 9] })] },
{ id: 'superman', n: 'Superman', slot: 'back', eq: ['mat'], mus: 'Back, glutes', sp: 4,
  tip: ['Lift chest and legs together', 'Look at the mat', 'Lower softly'], care: 'Lift only as far as feels easy on your back.',
  steps: ['Arms by your sides', 'Arms forward', 'Arms forward, 3 second hold', 'Slow swim, arms and legs'],
  p: [lie({ h: [104, 143], t: 90, a: [37, 3], A: [36, 3], f: [48, 146], F: [50, 146], g: [-9, 2] }), lie({ h: [104, 144], t: 74, a: [36, -8], A: [35, -7], f: [50, 132], F: [52, 134], g: [-9, -3], n: 8 })] },
{ id: 'bridgemarch', n: 'Glute bridge march', slot: 'back', eq: ['mat'], mus: 'Glutes, core', sp: 3,
  tip: ['Hold the bridge up', 'Lift one knee at a time', 'Hips stay level'], care: 'Lower and reset if your hips drop.',
  steps: ['Small lifts', 'Knee over hip', 'Knee over hip, 2 seconds', 'Leg straightens each rep'],
  p: [lie({ h: [113, 122], t: -123.5 }), lie({ h: [113, 122], t: -123.5, n: 33, F: [138, 100] })] },
{ id: 'kickback', n: 'Loop band kickback', slot: 'back', eq: ['loop', 'mat'], prop: 'loop', mus: 'Glutes, core', sp: 3, uni: 1,
  tip: ['Loop just above your knees', 'Push one heel back and up', 'Hips stay square to the mat'], care: 'Stop the lift before your lower back arches.',
  steps: ['Red loop', 'Red loop, 2 second hold', 'Red loop, 3 seconds down', 'Small pulses at the top'],
  p: [quad({}), quad({ F: [44, 104], G: [-3, 9] })] },
{ id: 'climber', n: 'Mountain climber', slot: 'pace', eq: ['mat'], mus: 'Core, shoulders, heart rate', sp: 1.4,
  tip: ['Shoulders over your hands', 'Knee drives to your chest', 'Hips stay low'], care: 'Slow down before your form goes.',
  steps: ['Slow steps', 'Steady', 'Fast', 'Knee to opposite elbow'],
  p: [plankTop({ f: [100, 142], g: [2, 7], G: [2, 8] }), plankTop({ F: [98, 142], g: [2, 8], G: [2, 7] })] },
{ id: 'hugmarch', n: 'Bolster hug march', slot: 'pace', eq: ['bolster'], prop: 'bol', mus: 'Core, hips, upper back', sp: 2.6,
  tip: ['Hug the bolster tight to your chest', 'Stand tall, do not lean back', 'Lift each knee to hip height'], care: 'Clear the floor first, because the bolster hides your feet.',
  steps: ['Bolster, steady', 'Bolster, 2 second knee hold', 'Bolster, 3 second knee hold', 'Bolster held away from your chest'],
  p: [stand({ a: [15, 9], A: [15, 9] }), stand({ a: [15, 9], A: [15, 9], F: [134, 118] })] },
{ id: 'crunch', n: 'Slow crunch', slot: 'pace', eq: ['mat'], mus: 'Front of core', sp: 3,
  tip: ['Ribs towards your hips', 'Chin off your chest', 'Two seconds each way'], care: 'Do not pull on your neck.',
  steps: ['Hands on thighs', 'Hands by your ears', 'Holding a 2 kg ring', 'Holding 5 kg'],
  p: [lie({ a: [26, -10], A: [26, -10] }), lie({ t: -58, a: [34, -4], A: [34, -4] })] }
];
/* optional two-minute warm-up: four 30-second moves, separate from the ten minutes */
const WARM = [
  { id: 'w-march', n: 'March on the spot', sp: 1.6, tip: ['Lift your knees, swing your arms', 'Build up the pace gradually'], p: [stand({ a: [14, 30], A: [-14, 30], F: [134, 118] }), stand({ a: [-14, 30], A: [14, 30], f: [136, 118] })] },
  { id: 'w-arms', n: 'Arm sweeps', view: 'front', sp: 3, tip: ['Out to the sides, then overhead', 'Keep your shoulders loose'], p: [front({ a: [37, 6] }), front({ a: [4, -37] })] },
  { id: 'w-squat', n: 'Easy squats', sp: 3, tip: ['No weight, both legs', 'Go a little deeper each time'], p: [stand({ a: [20, 30], A: [20, 30] }), stand({ h: [97, 122], t: 28, a: [37, 2], A: [37, 2], n: -14 })] },
  { id: 'w-hinge', n: 'Hip hinges', sp: 3, tip: ['Hands on your hips', 'Push them back, keep your back flat'], p: [stand({ a: [-3, 30], A: [-3, 30] }), hinge({ a: [-24, 16], A: [-24, 16] })] },
  { id: 'w-lunge', n: 'Easy reverse lunges', sp: 3, tip: ['No weight, swap legs each time', 'Stay shallow to begin with'], p: [stand({ a: [4, 30], A: [4, 30] }), stand({ h: [110, 112], t: 6, a: [-4, 30], A: [-4, 30], f: [131, 146], F: [72, 141], G: [2, 8] })] },
  { id: 'w-dog', n: 'Plank to downward dog', sp: 4.5, tip: ['Push your hips up and back', 'Roll forward into a plank'], p: [plankTop({}), { h: [92, 100], t: 132, n: 14, a: [143, 147, 1], A: [139, 147, 1], f: [62, 146], F: [58, 146] }] },
  { id: 'w-cat', n: 'Cat and cow', sp: 4, tip: ['On hands and knees', 'Round your back, then let it dip'], p: [quad({ h: [95, 114], n: 42 }), quad({ h: [95, 120], t: 84, n: -34 })] }
].map(e => ({ eq: [], slot: '', mus: '', care: '', steps: ['Easy pace'], ...e }));
const WARMUP = { A: ['w-march', 'w-arms', 'w-squat', 'w-dog'], B: ['w-march', 'w-arms', 'w-hinge', 'w-lunge'], C: ['w-march', 'w-hinge', 'w-cat', 'w-dog'] };
const BY = Object.fromEntries([...EX, ...WARM].map(e => [e.id, e]));

/* what to get out, read from the exact steps in the plan */
const GEAR = [['chair', 'chair'], ['mat', 'mat'], ['bar', 'pull-up bar'], [/5 kg/, '5 kg kettlebell'], [/4 kg/, '4 kg dumbbells'], [/2 kg ring/, '2 kg rings'], [/\b1 kg/, '1 kg dumbbells'], ['bolster', 'bolster'], ['flat', 'flat band'], ['loop', 'red loop'], ['blocks', 'yoga blocks'], ['towel', 'towel'], [/sofa/, 'sofa edge'], [/stair/, 'stair edge']];
const gearFor = items => GEAR.filter(([k]) => items.some(i => { const e = BY[i.id]; return typeof k === 'string' ? e.eq.includes(k) : k.test(e.steps[i.lvl]); })).map(g => g[1]);

const SUN = { id: 'sun', n: 'Sun salutation', p: [
  stand({ a: [3, -37], A: [0, -37] }), { h: [108, 92], t: 165, a: [6, 17], A: [3, 17], f: ST, F: SF },
  plankTop({}), { h: [100, 141], t: 40, a: [134, 147, 1], A: [130, 147, 1], f: [46, 146], F: [44, 146], g: [-9, 2] },
  { h: [92, 100], t: 132, n: 14, a: [143, 147, 1], A: [139, 147, 1], f: [62, 146], F: [58, 146] },
  { h: [108, 92], t: 165, a: [6, 17], A: [3, 17], f: ST, F: SF }] };
const isUni = (e, l) => Array.isArray(e.uni) ? e.uni.includes(l) : !!e.uni;

/* ---------- the figure ---------- */
const lerp = (a, b, k) => a + (b - a) * k;
function mix(p, q, k) {
  const o = {}, v = (x, y) => x.map((n, i) => i > 1 ? n : lerp(n, y[i], k));
  const abs = (P, key) => { const m = P[key]; if (m[2]) return m; const r = P.t * Math.PI / 180; return [P.h[0] + 38 * Math.sin(r) + m[0], P.h[1] - 38 * Math.cos(r) + m[1], 1]; };
  o.h = v(p.h, q.h); o.t = lerp(p.t, q.t, k); o.n = lerp(p.n || 0, q.n || 0, k); o.sy = lerp(p.sy || 0, q.sy || 0, k); o.hy = lerp(p.hy || 0, q.hy || 0, k);
  for (const x of ['a', 'A']) o[x] = !!p[x][2] === !!q[x][2] ? v(p[x], q[x]) : v(abs(p, x), abs(q, x));
  o.f = v(p.f, q.f); o.F = v(p.F, q.F);
  const g = P => P.g || [9, 2], G = P => P.G || g(P);
  o.g = v(g(p), g(q)); o.G = v(G(p), G(q));
  return o;
}
function ik(a, b, l, s) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  if (d > 2 * l - .05) { const k = (2 * l - .05) / d; dx *= k; dy *= k; d *= k; }
  const m = Math.sqrt(Math.max(0, l * l - d * d / 4)) * s;
  return [[a[0] + dx / 2 - dy / d * m, a[1] + dy / 2 + dx / d * m], [a[0] + dx, a[1] + dy]];
}
/* which weight the figure holds at a given step */
const propAt = (e, l) => { const s = e.steps?.[l] || ''; return /no weight/i.test(s) || e.wt && !/kg/.test(s) ? '' : /2 kg ring/.test(s) ? 'ring' : e.prop === 'ring' ? 'db' : e.id === 'deadbug' && l === 3 ? 'db' : e.id === 'chairsquat' && /chest/.test(s) ? 'chair+' : !e.prop && /5 kg/.test(s) ? 'kb' : e.prop; };
const atStep = (e, l) => ({ ...e, prop: propAt(e, l) });
const ringAt = z => `<circle class="donut" cx="${z[0].toFixed(1)}" cy="${(z[1] + 8).toFixed(1)}" r="8"/>`;
const dbAt = z => `<g class="prop" transform="translate(${z[0].toFixed(1)} ${z[1].toFixed(1)})"><rect x="-9" y="-1.8" width="18" height="3.6"/><rect x="-11" y="-6" width="5.5" height="12" rx="1.8"/><rect x="5.5" y="-6" width="5.5" height="12" rx="1.8"/></g>`;
function bodyFront(e, P) {
  const [x, y] = P.h, s = y - 38 + P.sy, hd = s - 17 + P.hy, l = (c, w, ...p) => `<path class="${c}" stroke-width="${w}" d="M${p.map(z => z.map(n => n.toFixed(1)).join(' ')).join('L')}"/>`;
  const R = [x + 13 + P.a[0], s + P.a[1]], Q = [x - 13 - P.a[0], s + P.a[1]], w = e.prop === 'ring' ? ringAt : e.prop === 'db' ? dbAt : () => '';
  const leg = (k, f) => { const a = [x + 5 * k, y], [n, z] = ik(a, f, 28, -k); return l('near', 10.5, a, n, z, [z[0] + 5 * k, z[1] + 2]); };
  const arm = (k, h) => e.el ? l('arm', 7.5, [x + 13 * k, s + 1], [x + (13 + e.el[0]) * k, s + e.el[1]], h) : l('arm', 7.5, [x + 13 * k, s + 1], h);
  return leg(1, P.f) + leg(-1, P.F)
    + l('near', 13, [x - 9, s + 2], [x + 9, s + 2], [x + 5, y], [x - 5, y], [x - 9, s + 2], [x, y]).replace('<path', '<path style="fill:var(--n)"') + `<circle class="rim" cx="${x}" cy="${hd.toFixed(1)}" r="12"/><circle class="skin" cx="${x}" cy="${hd.toFixed(1)}" r="9.5"/>`
    + (e.prop === 'span' ? l('band', 4, Q, R) : '') + w(R) + w(Q) + arm(1, R) + arm(-1, Q) + (e.prop === 'kbc' ? `<g class="prop" transform="translate(${x.toFixed(1)} ${(s + P.a[1] - 2).toFixed(1)})"><path d="M-5 7L-4 0Q0-4 4 0L5 7" class="grip"/><circle cy="12" r="8.5"/></g>` : '');
}
function body(e, P) {
  if (e.view === 'front') return bodyFront(e, P);
  if (e.prop === 'chair+') P = { ...P, a: [14, 12], A: [14, 12] };
  const r = P.t * Math.PI / 180, h = P.h, s = [h[0] + 38 * Math.sin(r), h[1] - 38 * Math.cos(r)];
  const q = (P.t + P.n) * Math.PI / 180, hd = [s[0] + 17 * Math.sin(q), s[1] - 17 * Math.cos(q)];
  const at = m => m[2] ? m : [s[0] + m[0], s[1] + m[1]];
  const L = (c, w, ...p) => `<path class="${c}" stroke-width="${w}" d="M${p.map(z => z[0].toFixed(1) + ' ' + z[1].toFixed(1)).join('L')}"/>`;
  const [ke, an] = ik(h, P.f, 28, -1), [Ke, An] = ik(h, P.F, 28, -1);
  const [el, ha] = ik(s, at(P.a), 19, 1), [El, Ha] = ik(s, at(P.A), 19, 1);
  const toe = (z, g) => [z[0] + g[0], z[1] + g[1]];
  const db = dbAt;
  const kb = (z, y = 0) => `<g class="prop" transform="translate(${z[0].toFixed(1)} ${(z[1] + y).toFixed(1)})"><path d="M-5 7L-4 0Q0-4 4 0L5 7" class="grip"/><circle cy="12" r="8.5"/></g>`;
  let back = '', front = '';
  if (e.prop === 'ring') { const up = e.slot === 'side'; if (up) front = ringAt(e.id === 'sidedip' ? [Ha[0], Ha[1] - 12] : [Ha[0], Ha[1] - 8]); else { front = ringAt(ha); if (Math.hypot(ha[0] - Ha[0], ha[1] - Ha[1]) > 1.5) back = ringAt(Ha); } }
  if (e.prop === 'chair' || e.prop === 'chair+') back = '<path class="seat" d="M62 94V152M62 127H88V152"/>';
  if (e.prop === 'chair+') front = kb(ha);
  if (e.prop === 'db') { back = db(Ha); front = db(ha); }
  if (e.prop === 'db1') front = db(ha);
  if (e.prop === 'kb') front = kb(ha);
  if (e.prop === 'hip') front = kb([h[0] - 2, h[1] - 28]);
  const bol = z => `<g class="prop" transform="translate(${z[0].toFixed(1)} ${z[1].toFixed(1)})"><circle r="10"/><circle r="5.5" class="ring"/></g>`;
  if (e.prop === 'bol') front = bol([ha[0] - 1, ha[1] - 1]);
  if (e.prop === 'bolhip') front = bol([h[0] - 3, h[1] - 17]);
  if (e.prop === 'blk') back = `<g class="prop"><rect x="${(ha[0] - 13).toFixed(1)}" y="144" width="24" height="8" rx="1.5"/></g>`;
  if (e.prop === 'loop') { const at = (k) => [lerp(h[0], k[0], .72), lerp(h[1], k[1], .72)], m = at(ke), M = at(Ke), x = (ke[1] - h[1]) / 28 * 6, y = (h[0] - ke[0]) / 28 * 6; back = L('band', 4, M, m); front = L('band', 5, [m[0] - x, m[1] - y], [m[0] + x, m[1] + y]); }
  if (e.prop === 'bar') back = '<path class="rail" d="M119-30V4"/><circle class="prop" cx="119" cy="4" r="4.5"/>';
  if (e.prop === 'towel') back = `<g class="prop"><rect x="${(an[0] - 9).toFixed(1)}" y="149.5" width="22" height="3" rx="1"/></g>`;
  if (e.prop === 'band') back = L('band', 2.5, [ha[0], ha[1]], [118, 149]);
  return L('far', 9, h, Ke, An) + L('far', 7, An, toe(An, P.G)) + L('far', 7, s, El, Ha) + back
    + L('near', 16, h, s) + `<circle class="skin" cx="${hd[0].toFixed(1)}" cy="${hd[1].toFixed(1)}" r="9.5"/>`
    + L('near', 11, h, ke, an) + L('near', 7, an, toe(an, P.g)) + (e.prop === 'hip' || e.prop === 'bolhip' ? front : '') + L('arm', 7.5, s, el, ha) + (e.prop === 'hip' || e.prop === 'bolhip' ? '' : front);
}
const figure = (e, k = 1, ghost) => `<svg class="fig" viewBox="20 -26 190 184" role="img" aria-label="${e.n} demonstration"><path class="floor" d="M24 152.5H206"/>${ghost ? `<g class="ghost">${body(e, mix(e.p[0], e.p[1], 0))}</g>` : ''}<g class="live">${body(e, mix(e.p[0], e.p[1], k))}</g></svg>`;
if (typeof module !== 'undefined') module.exports = { KIT, WEEK, TIMING, BLOCK_WEEKS, DONE_AT, EX, BY, SUN, isUni, atStep, WARM, WARMUP, gearFor, figure, body, mix };
