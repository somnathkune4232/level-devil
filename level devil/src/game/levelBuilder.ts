import { COLS, ROWS, T } from './constants';
import type {
  Dir,
  DoorMoveDef,
  LevelDef,
  Rect,
  TriggerSpec,
} from './types';

/** Tile-unit rectangle -> pixel Rect. */
export function tr(x: number, y: number, w: number, h: number): Rect {
  return { x: x * T, y: y * T, w: w * T, h: h * T };
}

/** Convenience trigger in tile coordinates. */
export function trig(
  x: number,
  y: number,
  w: number,
  h: number,
  opts?: { delay?: number; minKeys?: number; minDoorMoves?: number }
): TriggerSpec {
  return { rect: tr(x, y, w, h), ...opts };
}

/** Vertical-column trigger spanning the whole room height (in tiles). */
export function trigX(
  x: number,
  w = 1.2,
  opts?: { delay?: number; minKeys?: number; minDoorMoves?: number; y?: number; h?: number }
): TriggerSpec {
  const y = opts?.y ?? 1;
  const h = opts?.h ?? ROWS - 2;
  return {
    rect: tr(x, y, w, h),
    delay: opts?.delay,
    minKeys: opts?.minKeys,
    minDoorMoves: opts?.minDoorMoves,
  };
}

export class LevelBuilder {
  private def: LevelDef;
  private nextKeyId = 1;
  private nextPortalId = 1;

  constructor(id: number, act: 1 | 2 | 3 | 4 | 5, name: string, opts?: { ceilingGaps?: [number, number][]; ceilingY?: number }) {
    this.def = {
      id,
      act,
      name,
      spawn: { x: 2.5 * T, y: 13 * T },
      door: { x: 25 * T, y: 13 * T },
      fakeDoors: [],
      solids: [],
      drops: [],
      spikes: [],
      movers: [],
      saws: [],
      springs: [],
      flames: [],
      cannons: [],
      portals: [],
      zones: [],
      keys: [],
    };

    // Left & right thick outer walls (1 tile inside world; renderer extends masonry beyond viewport)
    this.block(0, 0, 1, ROWS);
    this.block(COLS - 1, 0, 1, ROWS);

    // Top ceiling with optional gaps (for inverted-gravity pitfalls)
    const cy = opts?.ceilingY ?? 1;
    const gaps = (opts?.ceilingGaps ?? []).slice().sort((a, b) => a[0] - b[0]);
    let cur = 1;
    for (const [gx, gw] of gaps) {
      if (gx > cur) this.block(cur, 0, gx - cur, cy);
      cur = Math.max(cur, gx + gw);
    }
    if (cur < COLS - 1) this.block(cur, 0, COLS - 1 - cur, cy);
  }

  spawn(x: number, y = 13, opts?: { grav?: 1 | -1; reversed?: boolean }): this {
    this.def.spawn = { x: x * T, y: y * T, grav: opts?.grav, reversed: opts?.reversed };
    return this;
  }

  door(
    x: number,
    y = 13,
    opts?: {
      inverted?: boolean;
      royal?: boolean;
      moves?: Array<{
        trigger: TriggerSpec;
        toX: number;
        toY: number;
        mode?: 'slide' | 'teleport';
        speed?: number;
        inverted?: boolean;
      }>;
    }
  ): this {
    const moves: DoorMoveDef[] | undefined = opts?.moves?.map((m) => ({
      trigger: m.trigger,
      toX: m.toX * T,
      toY: m.toY * T,
      mode: m.mode ?? 'slide',
      speed: m.speed ?? 640,
      inverted: m.inverted,
    }));
    this.def.door = {
      x: x * T,
      y: y * T,
      inverted: opts?.inverted,
      royal: opts?.royal,
      moves,
    };
    return this;
  }

  fakeDoor(x: number, y = 13, effect: 'spike' | 'vanish' = 'spike', inverted = false): this {
    this.def.fakeDoors.push({ x: x * T, y: y * T, effect, inverted });
    return this;
  }

  /** Solid block in tile coordinates. */
  block(x: number, y: number, w: number, h: number, opts?: { conveyor?: number; kind?: 'stone' | 'trim' | 'pillar' }): this {
    this.def.solids.push({ x: x * T, y: y * T, w: w * T, h: h * T, ...opts });
    return this;
  }

  /** Floor slab from x=1..27 at top y (default 13), cutting out [gapX, gapW] segments. */
  floor(gaps: [number, number][] = [], y = 13, fromX = 1, toX = COLS - 1): this {
    const sorted = gaps.slice().sort((a, b) => a[0] - b[0]);
    let cur = fromX;
    for (const [gx, gw] of sorted) {
      if (gx > cur) this.block(cur, y, gx - cur, ROWS - y);
      cur = Math.max(cur, gx + gw);
    }
    if (cur < toX) this.block(cur, y, toX - cur, ROWS - y);
    return this;
  }

  /** Thin or standard floating platform. */
  plat(x: number, y: number, w: number, h = 0.65): this {
    return this.block(x, y, w, h, { kind: 'trim' });
  }

  /** Conveyor belt block (speed in px/s, + right, - left). */
  conveyor(x: number, y: number, w: number, speed: number, h = 0.75): this {
    return this.block(x, y, w, h, { conveyor: speed, kind: 'trim' });
  }

  /** Sneaky hidden drop-floor (looks like solid masonry). */
  drop(
    x: number,
    y: number,
    w: number,
    h = ROWS - y,
    opts?: {
      trigger?: TriggerSpec;
      onStep?: boolean;
      delay?: number;
      fallDir?: 1 | -1;
      respawn?: number;
      snap?: boolean;
    }
  ): this {
    this.def.drops.push({
      x: x * T,
      y: y * T,
      w: w * T,
      h: h * T,
      onStep: opts?.onStep ?? !opts?.trigger,
      trigger: opts?.trigger,
      delay: opts?.delay ?? 0.06,
      fallDir: opts?.fallDir ?? 1,
      respawn: opts?.respawn,
      snap: opts?.snap,
      style: 'hidden',
    });
    return this;
  }

  /** Visibly cracked crumbling platform that reforms after `respawn` seconds. */
  crumble(x: number, y: number, w: number, opts?: { h?: number; delay?: number; respawn?: number; fallDir?: 1 | -1 }): this {
    this.def.drops.push({
      x: x * T,
      y: y * T,
      w: w * T,
      h: (opts?.h ?? 0.6) * T,
      onStep: true,
      delay: opts?.delay ?? 0.3,
      respawn: opts?.respawn ?? 2.1,
      fallDir: opts?.fallDir ?? 1,
      style: 'crumble',
    });
    return this;
  }

  /** Static spike strip (x, y, len in tiles; base lies on surface). */
  spike(x: number, y: number, len: number, dir: Dir = 'up', depth = 22): this {
    this.def.spikes.push({ x: x * T, y: y * T, len: len * T, dir, depth, mode: 'static' });
    return this;
  }

  /** Hidden pop-up spike triggered by player/event. */
  popup(
    x: number,
    y: number,
    len: number,
    trigger: TriggerSpec,
    opts?: { dir?: Dir; depth?: number; retractAfter?: number }
  ): this {
    this.def.spikes.push({
      x: x * T,
      y: y * T,
      len: len * T,
      dir: opts?.dir ?? 'up',
      depth: opts?.depth ?? 22,
      mode: 'popup',
      trigger,
      retractAfter: opts?.retractAfter,
    });
    return this;
  }

  /** Rhythmic cycling pop-up spike. */
  cycleSpike(
    x: number,
    y: number,
    len: number,
    period: number,
    onTime: number,
    phase = 0,
    dir: Dir = 'up'
  ): this {
    this.def.spikes.push({
      x: x * T,
      y: y * T,
      len: len * T,
      dir,
      depth: 22,
      mode: 'cycle',
      period,
      onTime,
      phase,
    });
    return this;
  }

  /** Sneaky sliding spike strip! */
  slideSpike(
    x: number,
    y: number,
    len: number,
    toX: number,
    toY: number,
    trigger: TriggerSpec,
    opts?: { speed?: number; dir?: Dir; depth?: number }
  ): this {
    this.def.spikes.push({
      x: x * T,
      y: y * T,
      len: len * T,
      dir: opts?.dir ?? 'up',
      depth: opts?.depth ?? 22,
      mode: 'slide',
      toX: toX * T,
      toY: toY * T,
      speed: opts?.speed ?? 440,
      trigger,
    });
    return this;
  }

  /** Falling ceiling spike (shatters when hitting a floor). */
  fallSpike(
    x: number,
    y: number,
    len: number,
    trigger: TriggerSpec,
    opts?: { dir?: 'down' | 'up'; fallSpeed?: number; depth?: number }
  ): this {
    this.def.spikes.push({
      x: x * T,
      y: y * T,
      len: len * T,
      dir: opts?.dir ?? 'down',
      depth: opts?.depth ?? 26,
      mode: 'fall',
      trigger,
      fallSpeed: opts?.fallSpeed ?? 760,
    });
    return this;
  }

  /** Moving platform (looping). */
  mover(
    x: number,
    y: number,
    w: number,
    h: number,
    toX: number,
    toY: number,
    speed: number,
    opts?: {
      phase?: number;
      pause?: number;
      spiked?: { top?: boolean; bottom?: boolean; left?: boolean; right?: boolean };
      style?: 'platform' | 'crusher' | 'wall' | 'hidden';
      conveyor?: number;
    }
  ): this {
    this.def.movers.push({
      x: x * T,
      y: y * T,
      w: w * T,
      h: h * T,
      toX: toX * T,
      toY: toY * T,
      mode: 'loop',
      speed,
      phase: opts?.phase ?? 0,
      pauseAtEnd: opts?.pause ?? 0.22,
      pauseAtStart: opts?.pause ?? 0.22,
      spiked: opts?.spiked,
      style: opts?.style ?? 'platform',
      conveyor: opts?.conveyor,
    });
    return this;
  }

  /** One-shot triggered moving block (falling ceiling, rising ledge, chasing wall). */
  trigMover(
    x: number,
    y: number,
    w: number,
    h: number,
    toX: number,
    toY: number,
    speed: number,
    trigger: TriggerSpec,
    opts?: {
      spiked?: { top?: boolean; bottom?: boolean; left?: boolean; right?: boolean };
      style?: 'platform' | 'crusher' | 'wall' | 'hidden';
    }
  ): this {
    this.def.movers.push({
      x: x * T,
      y: y * T,
      w: w * T,
      h: h * T,
      toX: toX * T,
      toY: toY * T,
      mode: 'trigger',
      speed,
      trigger,
      spiked: opts?.spiked,
      style: opts?.style ?? 'crusher',
    });
    return this;
  }

  /** Rhythmic hydraulic slamming crusher. */
  crusher(
    x: number,
    y: number,
    w: number,
    h: number,
    toY: number,
    opts?: {
      slamSpeed?: number;
      returnSpeed?: number;
      pauseEnd?: number;
      pauseStart?: number;
      phase?: number;
      spikedBottom?: boolean;
      spikedTop?: boolean;
    }
  ): this {
    this.def.movers.push({
      x: x * T,
      y: y * T,
      w: w * T,
      h: h * T,
      toX: x * T,
      toY: toY * T,
      mode: 'slam',
      speed: opts?.slamSpeed ?? 560,
      returnSpeed: opts?.returnSpeed ?? 150,
      pauseAtEnd: opts?.pauseEnd ?? 0.28,
      pauseAtStart: opts?.pauseStart ?? 0.72,
      phase: opts?.phase ?? 0,
      spiked: {
        bottom: opts?.spikedBottom ?? true,
        top: opts?.spikedTop ?? false,
      },
      style: 'crusher',
    });
    return this;
  }

  /** Chasing spiked death wall sweeping from the left (starts tucked against left wall). */
  chaseWall(trigger: TriggerSpec, speed: number, toX = 25.2, y = 1, h = 12): this {
    return this.trigMover(0.2, y, 0.9, h, toX, y, speed, trigger, {
      spiked: { right: true },
      style: 'wall',
    });
  }

  /** Static or patrolling buzzsaw (center x, y in tiles, radius in px). */
  saw(x: number, y: number, r = 20, toX?: number, toY?: number, speed = 150, phase = 0): this {
    if (toX !== undefined && toY !== undefined) {
      this.def.saws.push({
        x: x * T,
        y: y * T,
        r,
        mode: 'loop',
        toX: toX * T,
        toY: toY * T,
        speed,
        phase,
      });
    } else {
      this.def.saws.push({ x: x * T, y: y * T, r, mode: 'static' });
    }
    return this;
  }

  /** Triggered ambush buzzsaw that rockets from (x, y) to (toX, toY). */
  ambushSaw(
    x: number,
    y: number,
    toX: number,
    toY: number,
    trigger: TriggerSpec,
    opts?: { r?: number; speed?: number; hideTrack?: boolean }
  ): this {
    this.def.saws.push({
      x: x * T,
      y: y * T,
      r: opts?.r ?? 19,
      mode: 'trigger',
      toX: toX * T,
      toY: toY * T,
      speed: opts?.speed ?? 380,
      trigger,
      hideTrack: opts?.hideTrack ?? true,
    });
    return this;
  }

  /** Orbiting buzzsaw around pivot (cx, cy) in tiles; orbitR in tiles. */
  orbitSaw(cx: number, cy: number, orbitR: number, angSpeed = 2.1, startAngle = 0, r = 18): this {
    this.def.saws.push({
      x: cx * T,
      y: cy * T,
      cx: cx * T,
      cy: cy * T,
      orbitR: orbitR * T,
      angSpeed,
      startAngle,
      r,
      mode: 'orbit',
    });
    return this;
  }

  /** Spring launch pad resting on tile surface (x = center in tiles, y = surface y in tiles). */
  spring(x: number, y: number, opts?: { dir?: Dir; power?: number; w?: number }): this {
    const dir = opts?.dir ?? 'up';
    const w = (opts?.w ?? 0.9) * T;
    const h = 14;
    if (dir === 'up') {
      this.def.springs.push({ x: x * T - w / 2, y: y * T - h, w, h, dir, power: opts?.power });
    } else if (dir === 'down') {
      this.def.springs.push({ x: x * T - w / 2, y: y * T, w, h, dir, power: opts?.power });
    } else if (dir === 'right') {
      this.def.springs.push({ x: x * T, y: y * T - w / 2, w: h, h: w, dir, power: opts?.power });
    } else {
      this.def.springs.push({ x: x * T - h, y: y * T - w / 2, w: h, h: w, dir, power: opts?.power });
    }
    return this;
  }

  /** Timed flame jet (x, y = nozzle surface in tiles, length in tiles). */
  flame(
    x: number,
    y: number,
    dir: Dir,
    length: number,
    period = 2.2,
    onTime = 0.85,
    phase = 0,
    width = 22
  ): this {
    this.def.flames.push({
      x: x * T,
      y: y * T,
      dir,
      length: length * T,
      width,
      period,
      onTime,
      warnTime: 0.4,
      phase,
    });
    return this;
  }

  /** Wall-mounted devil cannon (x, y = wall surface in tiles; muzzle offset slightly inward). */
  cannon(x: number, y: number, dir: Dir, period = 1.65, bulletSpeed = 300, phase = 0.4): this {
    const off = 10;
    const mx = x * T + (dir === 'right' ? off : dir === 'left' ? -off : 0);
    const my = y * T + (dir === 'down' ? off : dir === 'up' ? -off : 0);
    this.def.cannons.push({ x: mx, y: my, dir, period, bulletSpeed, phase, bulletR: 7 });
    return this;
  }

  /** Paired warp portals (centers in tiles). */
  portalPair(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    color: 0 | 1 = 0,
    opts?: { aExitVx?: number; aExitVy?: number; bExitVx?: number; bExitVy?: number }
  ): this {
    const idA = this.nextPortalId++;
    const idB = this.nextPortalId++;
    this.def.portals.push(
      { id: idA, pairId: idB, x: ax * T, y: ay * T, color, exitVx: opts?.aExitVx, exitVy: opts?.aExitVy },
      { id: idB, pairId: idA, x: bx * T, y: by * T, color, exitVx: opts?.bExitVx, exitVy: opts?.bExitVy }
    );
    return this;
  }

  /** Gravity flip gate (tile rect). */
  gravZone(x: number, y: number, w: number, h: number, targetGrav?: 1 | -1): this {
    this.def.zones.push({ ...tr(x, y, w, h), kind: 'gravity', targetGrav });
    return this;
  }

  /** Reverse-controls gate (tile rect). */
  revZone(x: number, y: number, w: number, h: number, targetReverse?: boolean): this {
    this.def.zones.push({ ...tr(x, y, w, h), kind: 'reverse', targetReverse });
    return this;
  }

  /** Golden key (center in tiles). */
  key(x: number, y: number): this {
    this.def.keys.push({ id: this.nextKeyId++, x: x * T, y: y * T });
    return this;
  }

  glyph(x: number, y: number, text: string): this {
    this.def.wallGlyph = { x: x * T, y: y * T, text };
    return this;
  }

  build(): LevelDef {
    return this.def;
  }
}

export function lv(
  id: number,
  act: 1 | 2 | 3 | 4 | 5,
  name: string,
  opts?: { ceilingGaps?: [number, number][]; ceilingY?: number }
): LevelBuilder {
  return new LevelBuilder(id, act, name, opts);
}
