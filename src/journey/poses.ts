// What the travelling character does. Each action is a function of time that returns where the
// hands, feet and props should be. Buddy.tsx works out elbows and knees and eases between poses.
// Units: the figure is about 145 tall and stands on (0, 0). Negative y is up.

export type Point = [number, number];
export interface Prop { x: number; y: number; r?: number; s?: number; o?: number }
export interface Pose {
  x: number; y: number; rot: number;          // whole body
  hipX: number; hipY: number; lean: number;   // torso
  head: number; mouth: number;
  handL: Point; handR: Point; footL: Point; footR: Point;
  sit: number;                                // 1 shortens the thighs, as if seated facing us
  look: Point | null;                         // null follows the visitor
  props: Record<string, Prop>;
  thread?: { x: number; y: number; grown: number; from: 'hand' | 'feet' };
  quick?: boolean;                            // follow the motion exactly, with no easing lag
}
/** side: 1 when the free space is on the right, -1 when it is on the left. reach: distance to the main line. */
export interface Scene { side: number; wide: boolean; reach: number; speed: number }
type Action = (t: number, c: Scene) => Pose;

const { sin, cos, PI, max, min, abs } = Math;
const stand = (over: Partial<Pose> = {}): Pose => ({
  x: 0, y: 0, rot: 0, hipX: 0, hipY: -44, lean: 0, head: 0, mouth: 1,
  handL: [-22, -44], handR: [22, -44], footL: [-10, -3], footR: [10, -3],
  sit: 0, look: null, props: {}, ...over,
});
const seated = (t: number, over: Partial<Pose> = {}): Pose => stand({
  hipY: -13, sit: 1,
  footL: [-10 + sin(t * 2.2) * 3, 20], footR: [10 + sin(t * 2.2 + 1.6) * 3, 20],
  ...over,
});
const ease = (n: number) => { const k = max(0, min(1, n)); return k * k * (3 - 2 * k); };

// ---- One for each chapter ----

const hello: Action = (t) => stand({
  hipX: sin(t * 2) * 1.5, handR: [31 + sin(t * 9) * 7, -100], head: sin(t * 2) * 4,
});

const read: Action = (t) => {
  const turning = (t % 3) / 0.6;
  return seated(t, {
    head: sin(t * 0.8) * 3, look: [sin(t * 2.4) * 0.7, 0.9],
    handL: [-22, -12], handR: turning < 1 ? [22 - turning * 30, -19 - sin(turning * PI) * 7] : [22, -12],
    props: { book: { x: 0, y: -11, r: sin(t) * 1.5 } },
  });
};

const graduate: Action = (t) => {
  const hop = abs(sin(t * 4));
  const up = max(0, sin((t % 2.4) * 2.6));
  return stand({
    y: -hop * 7, handL: [-27, -112], handR: [27, -112], head: sin(t * 4) * 4,
    footL: [-10, -3 + hop * 2], footR: [10, -3 + hop * 2],
    props: { cap: { x: 0, y: -134 - up * 38, r: up * 20 * sin(t * 6) } },
  });
};

const type: Action = (t) => seated(t, {
  look: [sin(t * 1.7) * 0.6, 0.9], head: sin(t * 1.3) * 2,
  handL: [-20, -9 + sin(t * 19) * 2.5], handR: [20, -9 + sin(t * 23 + 1) * 2.5],
  props: { laptop: { x: 0, y: -8 } },
});

// Insurance: staying dry.
const umbrella: Action = (t, { side }) => {
  const hand: Point = [side * 31, -70 + sin(t * 2.4) * 2];
  return stand({
    hipX: sin(t * 1.2) * 2, look: [0, -0.7],
    [side > 0 ? 'handR' : 'handL']: hand,
    [side > 0 ? 'handL' : 'handR']: [-side * 27, -62],
    props: {
      umbrella: { x: hand[0], y: hand[1], r: sin(t * 1.2) * 2 - side * 7 },
      ...Object.fromEntries([-44, -26, 30, 50].map((x, i) => {
        const fall = (t * 1.1 + i * 0.29) % 1;
        return [`drop${i}`, { x: x * 1.15, y: -150 + fall * 145, o: abs(x) > 40 || fall < 0.05 ? 1 : 0 }];
      })),
    },
  });
};

const teach: Action = (t, { side, wide }) => stand({
  look: [side, -0.2], head: side * 4,
  [side > 0 ? 'handR' : 'handL']: [side * 32, -76 + sin(t * 3) * 9],
  [side > 0 ? 'handL' : 'handR']: [-side * 20, -47],
  props: { board: { x: side * (wide ? 62 : 50), y: -84 } },
});

const drive: Action = (t) => {
  const bump = abs(sin(t * 9)) * 1.6;
  return stand({
    hipY: -20 - bump, sit: 1, footL: [-9, -8], footR: [9, -8], lean: sin(t * 1.4) * 4,
    handL: [6, -42 - bump + sin(t * 3) * 3], handR: [24, -42 - bump - sin(t * 3) * 3],
    props: { car: { x: 0, y: -bump } },
  });
};

const juggle: Action = (t) => {
  const toss = (offset: number): Prop => {
    const k = (t * 0.75 + offset) % 1;
    const there = k < 0.5;
    const p = there ? k * 2 : k * 2 - 1;
    return { x: (there ? 1 : -1) * (p * 72 - 36), y: -62 - 4 * p * (1 - p) * 88, r: t * 200 };
  };
  return stand({
    look: [sin(t * 4.7) * 0.7, -1], handL: [-34, -58 + sin(t * 9.4) * 5], handR: [34, -58 - sin(t * 9.4) * 5],
    props: { ball0: toss(0), ball1: toss(1 / 3), ball2: toss(2 / 3) },
  });
};

const robot: Action = (t, { side, wide }) => stand({
  look: [side, -0.3], head: side * 5,
  [side > 0 ? 'handR' : 'handL']: [side * 31, -80 + sin(t * 5) * 4],
  [side > 0 ? 'handL' : 'handR']: [-side * 22, -46],
  props: { robot: { x: side * (wide ? 60 : 50), y: -96 + sin(t * 2.2) * 7, r: sin(t * 1.6) * 6 } },
});

export const chapters: Record<string, Action> = {
  hello, read, graduate, type, umbrella, teach, drive, juggle, robot,
};

/** Fast scrolling: he surfs the line. */
export const ride: Action = (t, { speed }) => stand({
  hipY: -33, lean: 10 * speed, footL: [-21, -3], footR: [21, -3], mouth: 1.25,
  handL: [-37, -74 + sin(t * 11) * 5], handR: [37, -74 - sin(t * 11) * 5], look: [0, speed],
});

// ---- Tricks for when the visitor stops scrolling ----

const codeFast: Action = (t) => {
  const pose = seated(t * 3, {
    look: [sin(t * 9), 0.8], head: sin(t * 13) * 3,
    handL: [-20, -10 + sin(t * 46) * 4], handR: [20, -10 + sin(t * 41 + 1) * 5],
    props: { laptop: { x: sin(t * 40) * 0.8, y: -8 } },
  });
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.8 + i / 4) % 1;
    pose.props[`code${i}`] = { x: (i % 2 ? 1 : -1) * (26 + k * 14), y: -40 - k * 85, r: (i - 1.5) * 12 * k, o: sin(k * PI) };
  }
  return pose;
};

const throwLaptop: Action = (t, { side, wide }) => {
  const far = wide ? 150 : 40;
  if (t < 0.7) {
    return stand({ hipY: -36, look: [0, -0.8], handL: [-25, -114], handR: [25, -114], props: { laptop: { x: 0, y: -132 } } });
  }
  if (t < 2.7) { // out like a boomerang and back again
    const k = (t - 0.7) / 2;
    return stand({
      quick: true, mouth: k > 0.3 ? 1.35 : 1, lean: side * 9 * sin(k * PI),
      look: [side * sin(k * PI), -1], head: side * 7 * sin(k * PI),
      handL: side > 0 ? [-24, -108] : [-38, -84], handR: side > 0 ? [38, -84] : [24, -108],
      props: { laptop: { x: side * far * sin(k * PI), y: -134 - 80 * sin(k * PI) + 38 * sin(k * 2 * PI), r: side * k * 1080 } },
    });
  }
  const dip = max(0, 1 - (t - 2.7) * 3);
  return stand({
    hipY: -44 + dip * 14, handL: [-22, -47 + dip * 8], handR: [22, -47 + dip * 8], mouth: 1.25,
    props: { laptop: { x: 0, y: -46 + dip * 8 } },
  });
};

const SWING = 2.6;
const swing: Action = (t, { side, reach }) => {
  const grip: Point = [side * 25, -112];
  const anchor: Point = [side * reach, -265];
  const free: Point = [-side * 30, -58];
  const hands = side > 0 ? { handR: grip, handL: free } : { handL: grip, handR: free };
  if (t < 0.6) {
    return stand({ ...hands, hipY: -38, look: [side, -1], thread: { x: anchor[0], y: anchor[1], grown: ease(t / 0.45), from: 'hand' } });
  }
  const k = (t - 0.6) / SWING;
  if (k > 1) return stand({ hipY: -44 + max(0, 1 - (k - 1) * 8) * 20, handL: [-32, -70], handR: [32, -70], mouth: 1.25 });
  const dx = grip[0] - anchor[0], dy = grip[1] - anchor[1];
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dx, dy) * cos(k * 2 * PI);
  const turn = -angle * ease(min(k, 1 - k) * 7);
  const hand: Point = [anchor[0] + length * sin(angle), anchor[1] + length * cos(angle)];
  const tuck = sin(k * PI);
  return stand({
    ...hands, quick: true, mouth: 1.4,
    x: hand[0] - (grip[0] * cos(turn) - grip[1] * sin(turn)),
    y: hand[1] - (grip[0] * sin(turn) + grip[1] * cos(turn)),
    rot: (turn * 180) / PI,
    footL: [-12 - tuck * 8, -3 - tuck * 16], footR: [12 + tuck * 4, -3 - tuck * 4],
    thread: { x: anchor[0], y: anchor[1], grown: 1, from: 'hand' },
  });
};

const hang: Action = (t) => {
  if (t < 0.5) return stand({ hipY: -34, look: [0, -1], handL: [-27, -112], handR: [27, -112] });
  const bob = sin(t * 2.4);
  return stand({
    y: -182 + bob * 5, rot: 180 + sin(t * 1.7) * 7, mouth: 1.2,
    footL: [-4, -4], footR: [4, -4], hipY: -36,
    handL: [-24, -52], handR: [32, -98 + sin(t * 9) * 8],
    thread: { x: 0, y: -290, grown: ease((t - 0.5) * 3), from: 'feet' },
  });
};

const coffee: Action = (t, { side }) => {
  const sip = ease(sin(t * 1.9) * 2);
  const cup: Point = [side * (27 - sip * 14), -26 - sip * 28];
  return seated(t, {
    head: -side * sip * 5, look: sip > 0.5 ? [0, 0.6] : null,
    [side > 0 ? 'handR' : 'handL']: [cup[0] + side * 7, cup[1]],
    [side > 0 ? 'handL' : 'handR']: [-side * 20, -14],
    props: { cup: { x: cup[0], y: cup[1], r: -side * sip * 25 } },
  });
};

const dance: Action = (t) => {
  const beat = sin(t * 7);
  return stand({
    hipX: beat * 7, hipY: -41 - abs(cos(t * 7)) * 4, lean: -beat * 8, head: beat * 9, mouth: 1.2,
    handL: [-28, beat > 0 ? -112 : -58], handR: [28, beat > 0 ? -58 : -112],
    footL: [-12, beat > 0.4 ? -9 : -3], footR: [12, beat < -0.4 ? -9 : -3],
  });
};

export interface Trick { act: Action; seconds: number; wideOnly?: boolean }
export const tricks: Record<string, Trick> = {
  swing: { act: swing, seconds: 3.7, wideOnly: true },
  throwLaptop: { act: throwLaptop, seconds: 3.7 },
  codeFast: { act: codeFast, seconds: 3.6 },
  hang: { act: hang, seconds: 4.2 },
  coffee: { act: coffee, seconds: 4.4 },
  dance: { act: dance, seconds: 3.6 },
};
