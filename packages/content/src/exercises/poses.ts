/**
 * Los dos dibujos de cada ejercicio (inicio y final) como datos: un muñeco de palitos en un cuadro de 120 × 80.
 * Vista de lado (el piso está en y = 72), salvo `front` (elevación lateral). Lo dibuja la web; aquí solo hay coordenadas.
 * Todo queda `pending` de revisión (REVISION_ENTRENAMIENTO.md) y no se muestra en la sesión hasta que se apruebe en /admin.
 */
export type P = readonly [number, number];
export type Limb = readonly [P, P];
export type Leg = readonly [P, P] | readonly [P, P, P]; // rodilla, tobillo, [punta del pie]
export type Prop =
  | { k: "db"; at: P }
  | { k: "line"; from: P; to: P }
  | { k: "block"; at: P; w: number; h: number };
export interface Pose { head: P; neck: P; hip: P; arm: Limb; arm2?: Limb; leg: Leg; leg2?: Leg; props?: Prop[]; front?: boolean }
export interface PosePair { start: Pose; end: Pose }

const stand = { head: [50, 12], neck: [50, 20], hip: [50, 42] } as const;
const legsStand: Leg = [[50, 57], [50, 70]];
const dbAt = (p: P): Prop => ({ k: "db", at: p });

/** Sentado (silla o banco con respaldo). */
const SEATED = { head: [40, 26], neck: [40, 34], hip: [40, 56] } as const;
const SEATED_LEG: Leg = [[62, 56], [64, 70]];
const SEAT: Prop[] = [{ k: "block", at: [28, 56], w: 24, h: 3 }, { k: "line", from: [30, 59], to: [30, 72] }, { k: "line", from: [26, 36], to: [26, 58] }];
/** Acostado boca arriba, de lado a la cámara. */
const SUPINE = { head: [12, 66], neck: [20, 66], hip: [46, 68] } as const;

const squatGoblet: PosePair = {
  start: { ...stand, arm: [[55, 32], [57, 27]], leg: legsStand, props: [dbAt([57, 27])] },
  end: { head: [54, 24], neck: [50, 32], hip: [38, 54], arm: [[57, 41], [59, 34]], leg: [[62, 56], [56, 70]], props: [dbAt([59, 34])] },
};
const squatBody: PosePair = {
  start: { ...stand, arm: [[50, 32], [50, 44]], leg: legsStand },
  end: { head: [54, 24], neck: [50, 32], hip: [38, 54], arm: [[62, 34], [74, 34]], leg: [[62, 56], [56, 70]] },
};
const sitStand: PosePair = {
  start: { ...SEATED, arm: [[46, 44], [40, 40]], leg: SEATED_LEG, props: SEAT },
  end: { ...stand, hip: [46, 42], neck: [46, 20], head: [46, 12], arm: [[46, 32], [52, 30]], leg: [[48, 57], [50, 70]], props: SEAT },
};
const legPress: PosePair = {
  start: { head: [12, 38], neck: [20, 44], hip: [34, 56], arm: [[24, 54], [30, 58]], leg: [[54, 42], [68, 52]], props: [{ k: "line", from: [8, 34], to: [38, 66] }, { k: "line", from: [70, 30], to: [74, 64] }] },
  end: { head: [12, 38], neck: [20, 44], hip: [34, 56], arm: [[24, 54], [30, 58]], leg: [[60, 46], [86, 42]], props: [{ k: "line", from: [8, 34], to: [38, 66] }, { k: "line", from: [90, 26], to: [94, 60] }] },
};
const hingeBar: PosePair = {
  start: { ...stand, arm: [[50, 33], [50, 46]], leg: legsStand, props: [{ k: "line", from: [40, 46], to: [60, 46] }] },
  end: { head: [76, 32], neck: [68, 36], hip: [36, 44], arm: [[67, 46], [66, 58]], leg: [[42, 57], [50, 70]], props: [{ k: "line", from: [56, 58], to: [76, 58] }] },
};
const hingeDb: PosePair = {
  start: { ...stand, arm: [[50, 33], [50, 46]], leg: legsStand, props: [dbAt([50, 46])] },
  end: { head: [76, 32], neck: [68, 36], hip: [36, 44], arm: [[67, 46], [66, 58]], leg: [[42, 57], [50, 70]], props: [dbAt([66, 58])] },
};
const lungePose = (db: boolean): PosePair => ({
  start: { ...stand, hip: [46, 40], neck: [46, 18], head: [46, 10], arm: [[46, 30], [46, 42]], leg: [[58, 56], [62, 70]], leg2: [[38, 58], [30, 70]], ...(db ? { props: [dbAt([46, 42])] } : {}) },
  end: { head: [46, 22], neck: [46, 30], hip: [46, 52], arm: [[46, 40], [46, 52]], leg: [[62, 56], [62, 70]], leg2: [[36, 66], [24, 70]], ...(db ? { props: [dbAt([46, 52])] } : {}) },
});
const calfRaise: PosePair = {
  start: { ...stand, arm: [[50, 32], [50, 44]], leg: [[50, 57], [50, 70], [57, 72]] },
  end: { head: [50, 6], neck: [50, 14], hip: [50, 36], arm: [[50, 26], [50, 38]], leg: [[50, 52], [52, 65], [58, 72]] },
};
const bridge: PosePair = {
  start: { ...SUPINE, arm: [[32, 68], [44, 70]], leg: [[62, 52], [72, 70]] },
  end: { ...SUPINE, hip: [46, 48], arm: [[32, 68], [44, 70]], leg: [[62, 50], [72, 70]] },
};
const floorPress: PosePair = {
  start: { ...SUPINE, hip: [48, 68], arm: [[22, 56], [22, 44]], leg: [[66, 52], [76, 70]], props: [dbAt([22, 44])] },
  end: { ...SUPINE, hip: [48, 68], arm: [[30, 68], [26, 56]], leg: [[66, 52], [76, 70]], props: [dbAt([26, 56])] },
};
const closePress: PosePair = {
  start: { ...SUPINE, hip: [48, 68], arm: [[22, 56], [22, 44]], leg: [[66, 52], [76, 70]], props: [dbAt([22, 44])] },
  end: { ...SUPINE, hip: [48, 68], arm: [[26, 66], [24, 56]], leg: [[66, 52], [76, 70]], props: [dbAt([24, 56])] },
};
const inclinePress: PosePair = {
  start: { head: [22, 42], neck: [30, 46], hip: [50, 62], arm: [[34, 36], [36, 24]], leg: [[68, 58], [72, 70]], props: [{ k: "line", from: [16, 52], to: [52, 66] }, dbAt([36, 24])] },
  end: { head: [22, 42], neck: [30, 46], hip: [50, 62], arm: [[40, 52], [36, 42]], leg: [[68, 58], [72, 70]], props: [{ k: "line", from: [16, 52], to: [52, 66] }, dbAt([36, 42])] },
};
const inclinePushup: PosePair = {
  start: { head: [28, 28], neck: [34, 33], hip: [64, 54], arm: [[30, 40], [26, 46]], leg: [[80, 63], [94, 70]], props: [{ k: "block", at: [14, 46], w: 18, h: 3 }, { k: "line", from: [18, 49], to: [18, 72] }] },
  end: { head: [32, 36], neck: [38, 41], hip: [66, 56], arm: [[40, 50], [26, 46]], leg: [[82, 64], [94, 70]], props: [{ k: "block", at: [14, 46], w: 18, h: 3 }, { k: "line", from: [18, 49], to: [18, 72] }] },
};
const shoulderPress: PosePair = {
  start: { ...SEATED, arm: [[46, 44], [46, 32]], leg: SEATED_LEG, props: [...SEAT, dbAt([46, 32])] },
  end: { ...SEATED, arm: [[44, 22], [44, 8]], leg: SEATED_LEG, props: [...SEAT, dbAt([44, 8])] },
};
const lateralRaise: PosePair = {
  start: { head: [60, 12], neck: [60, 20], hip: [60, 42], arm: [[50, 31], [48, 43]], arm2: [[70, 31], [72, 43]], leg: [[54, 57], [52, 70]], leg2: [[66, 57], [68, 70]], front: true, props: [dbAt([48, 43]), dbAt([72, 43])] },
  end: { head: [60, 12], neck: [60, 20], hip: [60, 42], arm: [[46, 24], [34, 22]], arm2: [[74, 24], [86, 22]], leg: [[54, 57], [52, 70]], leg2: [[66, 57], [68, 70]], front: true, props: [dbAt([34, 22]), dbAt([86, 22])] },
};
const pulldown: PosePair = {
  start: { ...SEATED, arm: [[44, 20], [48, 6]], leg: SEATED_LEG, props: [...SEAT, { k: "line", from: [38, 6], to: [60, 6] }, { k: "line", from: [49, 0], to: [49, 6] }] },
  end: { ...SEATED, arm: [[34, 42], [50, 30]], leg: SEATED_LEG, props: [...SEAT, { k: "line", from: [40, 30], to: [62, 30] }, { k: "line", from: [49, 0], to: [51, 30] }] },
};
const pullup: PosePair = {
  start: { head: [50, 19], neck: [50, 26], hip: [50, 48], arm: [[50, 16], [50, 6]], leg: [[52, 59], [50, 70]], props: [{ k: "line", from: [30, 6], to: [70, 6] }] },
  end: { head: [50, 6], neck: [50, 14], hip: [50, 36], arm: [[42, 20], [50, 6]], leg: [[52, 47], [50, 58]], props: [{ k: "line", from: [30, 6], to: [70, 6] }] },
};
const rowOneArm: PosePair = {
  start: { head: [24, 30], neck: [32, 34], hip: [62, 38], arm: [[32, 46], [32, 58]], leg: [[64, 56], [64, 70]], props: [{ k: "block", at: [26, 62], w: 46, h: 4 }, dbAt([32, 58])] },
  end: { head: [24, 30], neck: [32, 34], hip: [62, 38], arm: [[50, 38], [40, 46]], leg: [[64, 56], [64, 70]], props: [{ k: "block", at: [26, 62], w: 46, h: 4 }, dbAt([40, 46])] },
};
const rowTowelDoor: PosePair = {
  start: { head: [52, 20], neck: [52, 28], hip: [56, 50], arm: [[44, 34], [34, 34]], leg: [[58, 62], [60, 72]], props: [{ k: "block", at: [22, 6], w: 4, h: 66 }, { k: "line", from: [26, 22], to: [34, 34] }, { k: "line", from: [26, 22], to: [34, 30] }] },
  end: { head: [46, 20], neck: [47, 28], hip: [56, 50], arm: [[48, 38], [40, 34]], leg: [[58, 62], [60, 72]], props: [{ k: "block", at: [22, 6], w: 4, h: 66 }, { k: "line", from: [26, 22], to: [40, 34] }, { k: "line", from: [26, 22], to: [40, 30] }] },
};
const curl: PosePair = {
  start: { ...SEATED, arm: [[42, 46], [46, 58]], leg: SEATED_LEG, props: [...SEAT, dbAt([46, 58])] },
  end: { ...SEATED, arm: [[44, 48], [52, 36]], leg: SEATED_LEG, props: [...SEAT, dbAt([52, 36])] },
};
const pushdown: PosePair = {
  start: { ...stand, arm: [[52, 34], [60, 28]], leg: legsStand, props: [{ k: "line", from: [60, 28], to: [64, 2] }] },
  end: { ...stand, arm: [[52, 34], [54, 46]], leg: legsStand, props: [{ k: "line", from: [54, 46], to: [64, 2] }] },
};
const dips: PosePair = {
  start: { head: [50, 14], neck: [50, 22], hip: [52, 44], arm: [[50, 28], [50, 36]], leg: [[56, 54], [52, 64]], props: [{ k: "line", from: [34, 36], to: [66, 36] }, { k: "line", from: [34, 36], to: [34, 72] }, { k: "line", from: [66, 36], to: [66, 72] }] },
  end: { head: [52, 24], neck: [52, 32], hip: [54, 54], arm: [[60, 38], [50, 36]], leg: [[58, 62], [54, 70]], props: [{ k: "line", from: [34, 36], to: [66, 36] }, { k: "line", from: [34, 36], to: [34, 72] }, { k: "line", from: [66, 36], to: [66, 72] }] },
};
const deadBug: PosePair = {
  start: { ...SUPINE, arm: [[20, 56], [20, 46]], arm2: [[22, 56], [22, 46]], leg: [[48, 52], [64, 52]], leg2: [[50, 52], [66, 52]] },
  end: { ...SUPINE, arm: [[20, 56], [20, 46]], arm2: [[12, 67], [4, 68]], leg: [[48, 52], [64, 52]], leg2: [[62, 66], [78, 70]] },
};
const tRaise: PosePair = {
  start: { head: [12, 62], neck: [20, 66], hip: [52, 68], arm: [[24, 70], [30, 71]], leg: [[70, 69], [86, 70]] },
  end: { head: [12, 62], neck: [20, 66], hip: [52, 68], arm: [[26, 62], [32, 56]], leg: [[70, 69], [86, 70]] },
};

export const POSES: Record<string, PosePair> = {
  "AHU-E01": squatGoblet, "AHU-E02": hingeBar, "AHU-E03": legPress, "AHU-E04": inclinePress, "AHU-E05": floorPress, "AHU-E06": pulldown,
  "AHU-E07": rowOneArm, "AHU-E08": shoulderPress, "AHU-E09": calfRaise, "AHU-E10": curl, "AHU-E11": pushdown, "AHU-E12": sitStand,
  "AHU-E13": pulldown, "AHU-E14": pullup, "AHU-E15": dips, "AHU-E16": inclinePushup, "AHU-E17": squatBody, "AHU-E18": bridge,
  "AHU-E27": rowTowelDoor, "AHU-E28": rowOneArm, "AHU-E20": hingeDb, "AHU-E21": lungePose(false), "AHU-E22": lateralRaise, "AHU-E23": closePress,
  "AHU-E24": lungePose(true), "AHU-E25": deadBug, "AHU-E26": tRaise,
};
