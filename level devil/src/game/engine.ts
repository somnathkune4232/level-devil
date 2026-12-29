import {
  AIR_ACCEL,
  AIR_DECEL,
  APEX_GRAV_MULT,
  APEX_VY,
  COYOTE_TIME,
  DEFAULT_SPRING_VEL,
  DOOR_H,
  DOOR_W,
  FALL_GRAVITY,
  GRAVITY,
  GROUND_ACCEL,
  GROUND_DECEL,
  JUMP_BUFFER,
  JUMP_CUT_MIN_VY,
  JUMP_CUT_MULT,
  JUMP_VEL,
  MAX_FALL,
  MAX_RUN,
  PLAYER_H,
  PLAYER_W,
  WORLD_H,
  WORLD_W,
} from './constants';
import type {
  DoorRuntime,
  InputState,
  LevelDef,
  LevelState,
  MoverDef,
  MoverRuntime,
  Rect,
  SpikeDef,
  TriggerSpec,
} from './types';

export function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function circleRectOverlap(
  cx: number,
  cy: number,
  r: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const closestX = cx < rx ? rx : cx > rx + rw ? rx + rw : cx;
  const closestY = cy < ry ? ry : cy > ry + rh ? ry + rh : cy;
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

export function getDoorRect(x: number, y: number, inverted = false): Rect {
  return {
    x: x - DOOR_W / 2,
    y: inverted ? y : y - DOOR_H,
    w: DOOR_W,
    h: DOOR_H,
  };
}

export function getSpikeHitbox(def: SpikeDef, x: number, y: number, ext: number): Rect {
  const depth = (def.depth ?? 22) * ext;
  const lethalDepth = Math.max(4, depth * 0.72);
  const pad = Math.min(5, Math.max(1, (def.len - 10) * 0.28));
  const effLen = Math.max(6, def.len - pad * 2);
  switch (def.dir) {
    case 'up':
      return { x: x + pad, y: y - lethalDepth, w: effLen, h: lethalDepth };
    case 'down':
      return { x: x + pad, y, w: effLen, h: lethalDepth };
    case 'right':
      return { x, y: y + pad, w: lethalDepth, h: effLen };
    case 'left':
      return { x: x - lethalDepth, y: y + pad, w: lethalDepth, h: effLen };
  }
}

export function getFlameRect(
  x: number,
  y: number,
  dir: 'up' | 'down' | 'left' | 'right',
  length: number,
  width: number
): Rect {
  const half = width / 2;
  switch (dir) {
    case 'up':
      return { x: x - half, y: y - length, w: width, h: length };
    case 'down':
      return { x: x - half, y, w: width, h: length };
    case 'right':
      return { x, y: y - half, w: length, h: width };
    case 'left':
      return { x: x - length, y: y - half, w: length, h: width };
  }
}

function initMover(def: MoverDef): MoverRuntime {
  const rt: MoverRuntime = {
    x: def.x,
    y: def.y,
    prevX: def.x,
    prevY: def.y,
    vx: 0,
    vy: 0,
    state: def.mode === 'trigger' ? 'idle' : 'forward',
    timer: 0,
  };
  if (def.mode !== 'trigger' && def.phase && def.phase > 0) {
    // Advance mover deterministically along its cycle for phase offset
    let rem = def.phase;
    const step = 1 / 60;
    while (rem > 0) {
      const dt = Math.min(step, rem);
      advanceMoverCycle(def, rt, dt, false);
      rem -= dt;
    }
    rt.prevX = rt.x;
    rt.prevY = rt.y;
    rt.vx = 0;
    rt.vy = 0;
  }
  return rt;
}

function advanceMoverCycle(
  def: MoverDef,
  rt: MoverRuntime,
  dt: number,
  allowSlamEvent: boolean
): boolean {
  let slammed = false;
  const retSpeed = def.returnSpeed ?? def.speed;
  const pauseEnd = def.pauseAtEnd ?? (def.mode === 'slam' ? 0.35 : 0.18);
  const pauseStart = def.pauseAtStart ?? (def.mode === 'slam' ? 0.75 : 0.18);

  if (rt.state === 'forward') {
    const dx = def.toX - rt.x;
    const dy = def.toY - rt.y;
    const dist = Math.hypot(dx, dy);
    const maxStep = def.speed * dt;
    if (dist <= maxStep || dist < 0.001) {
      rt.x = def.toX;
      rt.y = def.toY;
      if (allowSlamEvent && (def.mode === 'slam' || (def.mode === 'trigger' && def.style === 'crusher'))) {
        slammed = true;
      }
      if (def.mode === 'trigger') {
        rt.state = 'done';
      } else {
        rt.state = 'pauseEnd';
        rt.timer = pauseEnd;
      }
    } else {
      rt.x += (dx / dist) * maxStep;
      rt.y += (dy / dist) * maxStep;
    }
  } else if (rt.state === 'pauseEnd') {
    rt.timer -= dt;
    if (rt.timer <= 0) {
      rt.state = 'back';
    }
  } else if (rt.state === 'back') {
    const dx = def.x - rt.x;
    const dy = def.y - rt.y;
    const dist = Math.hypot(dx, dy);
    const maxStep = retSpeed * dt;
    if (dist <= maxStep || dist < 0.001) {
      rt.x = def.x;
      rt.y = def.y;
      rt.state = 'pauseStart';
      rt.timer = pauseStart;
    } else {
      rt.x += (dx / dist) * maxStep;
      rt.y += (dy / dist) * maxStep;
    }
  } else if (rt.state === 'pauseStart') {
    rt.timer -= dt;
    if (rt.timer <= 0) {
      rt.state = 'forward';
    }
  }
  return slammed;
}

export function createLevelState(level: LevelDef): LevelState {
  const grav = level.spawn.grav ?? 1;
  const spawnX = level.spawn.x - PLAYER_W / 2;
  const spawnY = grav === 1 ? level.spawn.y - PLAYER_H : level.spawn.y;

  const door: DoorRuntime = {
    x: level.door.x,
    y: level.door.y,
    inverted: !!level.door.inverted,
    moveIndex: 0,
    moving: false,
    armed: false,
    armTimer: 0,
    targetX: level.door.x,
    targetY: level.door.y,
    targetInverted: !!level.door.inverted,
    moveSpeed: 520,
    moveMode: 'slide',
    openAnim: 0,
    unlockFlash: 0,
  };

  const state: LevelState = {
    level,
    time: 0,
    player: {
      x: spawnX,
      y: spawnY,
      w: PLAYER_W,
      h: PLAYER_H,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      coyote: 0,
      jumpBuffer: 0,
      canCutJump: false,
      gravDir: grav,
      reversed: !!level.spawn.reversed,
      portalCooldown: 0,
      zoneCooldown: 0,
      alive: true,
      won: false,
      deathTimer: 0,
      winTimer: 0,
      runTime: 0,
      scaleX: 1,
      scaleY: 1,
      stepAccum: 0,
      groundConveyor: 0,
      insideZoneMask: 0,
      deathX: spawnX + PLAYER_W / 2,
      deathY: spawnY + PLAYER_H / 2,
    },
    drops: level.drops.map(() => ({
      state: 'idle',
      timer: 0,
      yOffset: 0,
      vy: 0,
      active: true,
    })),
    spikes: level.spikes.map((s) => ({
      x: s.x,
      y: s.y,
      ext: s.mode === 'popup' ? 0 : s.mode === 'cycle' ? 0 : 1,
      state: 'idle',
      timer: 0,
      vx: 0,
      vy: 0,
      broken: false,
    })),
    movers: level.movers.map(initMover),
    saws: level.saws.map((s) => {
      if (s.mode === 'orbit') {
        const ang = s.startAngle ?? 0;
        const cx = s.cx ?? s.x;
        const cy = s.cy ?? s.y;
        const or = s.orbitR ?? 60;
        return {
          x: cx + Math.cos(ang) * or,
          y: cy + Math.sin(ang) * or,
          angle: 0,
          state: 'active',
          timer: 0,
        };
      }
      return {
        x: s.x,
        y: s.y,
        angle: 0,
        state: s.mode === 'trigger' ? 'idle' : 'active',
        timer: 0,
      };
    }),
    springs: level.springs.map(() => ({ compress: 0, cooldown: 0 })),
    flames: level.flames.map(() => ({ state: 'off', intensity: 0 })),
    cannons: level.cannons.map((c) => ({
      timer: c.phase !== undefined ? ((c.phase % c.period) + c.period) % c.period : c.period * 0.45,
      recoil: 0,
      charge: 0,
    })),
    bullets: [],
    keysCollected: level.keys.map(() => false),
    keyCount: 0,
    door,
    fakeDoors: level.fakeDoors.map(() => ({ triggered: false, timer: 0 })),
    events: [],
  };

  // Sync initial cyclic saw/flame/spike states at t=0
  updateCyclicSaws(state, 0);
  updateFlames(state, 0, false);
  for (let i = 0; i < level.spikes.length; i++) {
    const def = level.spikes[i];
    if (def.mode === 'cycle') {
      const period = def.period ?? 2;
      const onTime = def.onTime ?? 0.9;
      const t = ((def.phase ?? 0) % period + period) % period;
      state.spikes[i].ext = t < onTime ? 1 : 0;
    }
  }

  return state;
}

function checkTrigger(state: LevelState, trig?: TriggerSpec): boolean {
  if (!trig) return false;
  const p = state.player;
  if (trig.minKeys !== undefined && state.keyCount < trig.minKeys) return false;
  if (trig.minDoorMoves !== undefined && state.door.moveIndex < trig.minDoorMoves) return false;
  if (trig.rect) {
    if (!p.alive) return false;
    const r = trig.rect;
    if (!rectsOverlap(p.x, p.y, p.w, p.h, r.x, r.y, r.w, r.h)) return false;
  }
  return true;
}

function collidesSolid(
  state: LevelState,
  x: number,
  y: number,
  w: number,
  h: number,
  ignoreMoverIdx = -1
): boolean {
  const solids = state.level.solids;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (rectsOverlap(x, y, w, h, s.x, s.y, s.w, s.h)) return true;
  }
  const drops = state.level.drops;
  for (let i = 0; i < drops.length; i++) {
    if (!state.drops[i].active) continue;
    const d = drops[i];
    if (rectsOverlap(x, y, w, h, d.x, d.y, d.w, d.h)) return true;
  }
  const movers = state.level.movers;
  for (let i = 0; i < movers.length; i++) {
    if (i === ignoreMoverIdx) continue;
    const d = movers[i];
    const m = state.movers[i];
    if (rectsOverlap(x, y, w, h, m.x, m.y, d.w, d.h)) return true;
  }
  return false;
}

function killPlayer(state: LevelState, cause: string): void {
  const p = state.player;
  if (!p.alive || p.won) return;
  p.alive = false;
  p.deathTimer = 0;
  p.deathCause = cause;
  p.deathX = Math.max(20, Math.min(WORLD_W - 20, p.x + p.w / 2));
  p.deathY = Math.max(20, Math.min(WORLD_H - 18, p.y + p.h / 2));
  state.events.push({ type: 'death', x: p.deathX, y: p.deathY, cause });
}

function updateCyclicSaws(state: LevelState, dt: number): void {
  const defs = state.level.saws;
  for (let i = 0; i < defs.length; i++) {
    const def = defs[i];
    const rt = state.saws[i];
    rt.angle += dt * (def.mode === 'trigger' && rt.state === 'active' ? 16 : 9.5);
    if (def.mode === 'loop') {
      const tx = def.toX ?? def.x;
      const ty = def.toY ?? def.y;
      const dist = Math.hypot(tx - def.x, ty - def.y);
      const speed = def.speed ?? 140;
      if (dist > 0.1 && speed > 0) {
        const half = dist / speed;
        const cycle = half * 2;
        const t = ((state.time + (def.phase ?? 0)) % cycle + cycle) % cycle;
        const u = t <= half ? t / half : 1 - (t - half) / half;
        rt.x = def.x + (tx - def.x) * u;
        rt.y = def.y + (ty - def.y) * u;
      }
    } else if (def.mode === 'orbit') {
      const cx = def.cx ?? def.x;
      const cy = def.cy ?? def.y;
      const or = def.orbitR ?? 60;
      const ang = (def.startAngle ?? 0) + state.time * (def.angSpeed ?? 2.2);
      rt.x = cx + Math.cos(ang) * or;
      rt.y = cy + Math.sin(ang) * or;
    } else if (def.mode === 'trigger') {
      if (rt.state === 'idle' && checkTrigger(state, def.trigger)) {
        const delay = def.trigger?.delay ?? 0;
        if (delay > 0) {
          rt.state = 'armed';
          rt.timer = delay;
        } else {
          rt.state = 'active';
          state.events.push({ type: 'sawLaunch', x: rt.x, y: rt.y });
        }
      } else if (rt.state === 'armed') {
        rt.timer -= dt;
        if (rt.timer <= 0) {
          rt.state = 'active';
          state.events.push({ type: 'sawLaunch', x: rt.x, y: rt.y });
        }
      } else if (rt.state === 'active') {
        const tx = def.toX ?? def.x;
        const ty = def.toY ?? def.y;
        const dx = tx - rt.x;
        const dy = ty - rt.y;
        const dist = Math.hypot(dx, dy);
        const step = (def.speed ?? 380) * dt;
        if (dist <= step) {
          rt.x = tx;
          rt.y = ty;
          rt.state = 'done';
        } else {
          rt.x += (dx / dist) * step;
          rt.y += (dy / dist) * step;
        }
      }
    }
  }
}

function updateFlames(state: LevelState, dt: number, emit: boolean): void {
  const defs = state.level.flames;
  for (let i = 0; i < defs.length; i++) {
    const def = defs[i];
    const rt = state.flames[i];
    const warn = def.warnTime ?? 0.38;
    const t = ((state.time + (def.phase ?? 0)) % def.period + def.period) % def.period;
    const prev = rt.state;
    if (t < def.onTime) {
      rt.state = 'on';
      rt.intensity = dt === 0 ? 1 : Math.min(1, rt.intensity + dt * 14);
      if (emit && prev !== 'on') {
        state.events.push({ type: 'flameOn', x: def.x, y: def.y });
      }
    } else if (t >= def.period - warn) {
      rt.state = 'warn';
      rt.intensity = (t - (def.period - warn)) / warn;
    } else {
      rt.state = 'off';
      rt.intensity = dt === 0 ? 0 : Math.max(0, rt.intensity - dt * 10);
    }
  }
}

function movePlayerAxisX(state: LevelState, dx: number, ignoreMoverIdx = -1): boolean {
  const p = state.player;
  if (dx === 0) return false;
  const target = p.x + dx;
  if (!collidesSolid(state, target, p.y, p.w, p.h, ignoreMoverIdx)) {
    p.x = target;
    return false;
  }
  // Binary / tight snap against nearest blocking edge
  let hit = target;
  const solids = state.level.solids;
  if (dx > 0) {
    let best = target;
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (rectsOverlap(target, p.y, p.w, p.h, s.x, s.y, s.w, s.h) && s.x >= p.x + p.w - 0.5) {
        best = Math.min(best, s.x - p.w);
      }
    }
    for (let i = 0; i < state.level.drops.length; i++) {
      if (!state.drops[i].active) continue;
      const s = state.level.drops[i];
      if (rectsOverlap(target, p.y, p.w, p.h, s.x, s.y, s.w, s.h) && s.x >= p.x + p.w - 0.5) {
        best = Math.min(best, s.x - p.w);
      }
    }
    for (let i = 0; i < state.level.movers.length; i++) {
      if (i === ignoreMoverIdx) continue;
      const d = state.level.movers[i];
      const m = state.movers[i];
      if (rectsOverlap(target, p.y, p.w, p.h, m.x, m.y, d.w, d.h) && m.x >= p.x + p.w - 0.5) {
        best = Math.min(best, m.x - p.w);
      }
    }
    hit = best === target ? p.x : Math.max(p.x, best);
  } else {
    let best = target;
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (rectsOverlap(target, p.y, p.w, p.h, s.x, s.y, s.w, s.h) && s.x + s.w <= p.x + 0.5) {
        best = Math.max(best, s.x + s.w);
      }
    }
    for (let i = 0; i < state.level.drops.length; i++) {
      if (!state.drops[i].active) continue;
      const s = state.level.drops[i];
      if (rectsOverlap(target, p.y, p.w, p.h, s.x, s.y, s.w, s.h) && s.x + s.w <= p.x + 0.5) {
        best = Math.max(best, s.x + s.w);
      }
    }
    for (let i = 0; i < state.level.movers.length; i++) {
      if (i === ignoreMoverIdx) continue;
      const d = state.level.movers[i];
      const m = state.movers[i];
      if (rectsOverlap(target, p.y, p.w, p.h, m.x, m.y, d.w, d.h) && m.x + d.w <= p.x + 0.5) {
        best = Math.max(best, m.x + d.w);
      }
    }
    hit = best === target ? p.x : Math.min(p.x, best);
  }
  p.x = hit;
  return true;
}

function movePlayerAxisY(state: LevelState, dy: number, allowCornerNudge: boolean): boolean {
  const p = state.player;
  if (dy === 0) return false;
  const target = p.y + dy;
  if (!collidesSolid(state, p.x, target, p.w, p.h)) {
    p.y = target;
    return false;
  }

  // Subtle head-bump corner correction when moving opposite gravity
  if (allowCornerNudge && dy * p.gravDir < 0) {
    for (let nudge = 2; nudge <= 5; nudge += 1.5) {
      if (!collidesSolid(state, p.x + nudge, target, p.w, p.h)) {
        p.x += nudge;
        p.y = target;
        return false;
      }
      if (!collidesSolid(state, p.x - nudge, target, p.w, p.h)) {
        p.x -= nudge;
        p.y = target;
        return false;
      }
    }
  }

  const solids = state.level.solids;
  if (dy > 0) {
    let best = target;
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (rectsOverlap(p.x, target, p.w, p.h, s.x, s.y, s.w, s.h) && s.y >= p.y + p.h - 0.5) {
        best = Math.min(best, s.y - p.h);
      }
    }
    for (let i = 0; i < state.level.drops.length; i++) {
      if (!state.drops[i].active) continue;
      const s = state.level.drops[i];
      if (rectsOverlap(p.x, target, p.w, p.h, s.x, s.y, s.w, s.h) && s.y >= p.y + p.h - 0.5) {
        best = Math.min(best, s.y - p.h);
      }
    }
    for (let i = 0; i < state.level.movers.length; i++) {
      const d = state.level.movers[i];
      const m = state.movers[i];
      if (rectsOverlap(p.x, target, p.w, p.h, m.x, m.y, d.w, d.h) && m.y >= p.y + p.h - 0.5) {
        best = Math.min(best, m.y - p.h);
      }
    }
    p.y = best === target ? p.y : Math.max(p.y, best);
  } else {
    let best = target;
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (rectsOverlap(p.x, target, p.w, p.h, s.x, s.y, s.w, s.h) && s.y + s.h <= p.y + 0.5) {
        best = Math.max(best, s.y + s.h);
      }
    }
    for (let i = 0; i < state.level.drops.length; i++) {
      if (!state.drops[i].active) continue;
      const s = state.level.drops[i];
      if (rectsOverlap(p.x, target, p.w, p.h, s.x, s.y, s.w, s.h) && s.y + s.h <= p.y + 0.5) {
        best = Math.max(best, s.y + s.h);
      }
    }
    for (let i = 0; i < state.level.movers.length; i++) {
      const d = state.level.movers[i];
      const m = state.movers[i];
      if (rectsOverlap(p.x, target, p.w, p.h, m.x, m.y, d.w, d.h) && m.y + d.h <= p.y + 0.5) {
        best = Math.max(best, m.y + d.h);
      }
    }
    p.y = best === target ? p.y : Math.min(p.y, best);
  }
  return true;
}

export function stepLevel(state: LevelState, input: InputState, dt: number): void {
  const { level, player: p } = state;
  state.time += dt;

  // Decay visual timers
  if (state.door.unlockFlash > 0) {
    state.door.unlockFlash = Math.max(0, state.door.unlockFlash - dt * 2.5);
  }
  for (let i = 0; i < state.springs.length; i++) {
    const sp = state.springs[i];
    if (sp.compress > 0) sp.compress = Math.max(0, sp.compress - dt * 5.5);
    if (sp.cooldown > 0) sp.cooldown = Math.max(0, sp.cooldown - dt);
  }
  for (let i = 0; i < state.fakeDoors.length; i++) {
    if (state.fakeDoors[i].triggered) state.fakeDoors[i].timer += dt;
  }

  // If dead or won, keep world atmosphere ticking gently
  if (!p.alive) {
    p.deathTimer += dt;
    updateDrops(state, dt, false);
    updateCyclicSaws(state, dt);
    updateFlames(state, dt, false);
    updateBullets(state, dt, false);
    return;
  }
  if (p.won) {
    p.winTimer += dt;
    state.door.openAnim = Math.min(1, state.door.openAnim + dt * 6);
    return;
  }

  // 1. Update Movers (and carry/push/crush player)
  for (let i = 0; i < level.movers.length; i++) {
    const def = level.movers[i];
    const rt = state.movers[i];
    rt.prevX = rt.x;
    rt.prevY = rt.y;

    if (def.mode === 'trigger') {
      if (rt.state === 'idle' && checkTrigger(state, def.trigger)) {
        const delay = def.trigger?.delay ?? 0;
        if (delay > 0) {
          rt.state = 'armed';
          rt.timer = delay;
        } else {
          rt.state = 'forward';
        }
      } else if (rt.state === 'armed') {
        rt.timer -= dt;
        if (rt.timer <= 0) rt.state = 'forward';
      } else if (rt.state === 'forward') {
        if (advanceMoverCycle(def, rt, dt, true)) {
          state.events.push({ type: 'slam', x: rt.x, y: rt.y, w: def.w, h: def.h });
        }
      }
    } else {
      if (advanceMoverCycle(def, rt, dt, true)) {
        state.events.push({ type: 'slam', x: rt.x, y: rt.y, w: def.w, h: def.h });
      }
    }

    const dx = rt.x - rt.prevX;
    const dy = rt.y - rt.prevY;
    rt.vx = dt > 0 ? dx / dt : 0;
    rt.vy = dt > 0 ? dy / dt : 0;

    if (dx === 0 && dy === 0) continue;

    // Was player riding on this mover?
    const horizOverlap = p.x + p.w > rt.prevX + 1 && p.x < rt.prevX + def.w - 1;
    const riding =
      horizOverlap &&
      (p.gravDir === 1
        ? Math.abs(p.y + p.h - rt.prevY) <= 2.2 && p.vy >= -10
        : Math.abs(p.y - (rt.prevY + def.h)) <= 2.2 && p.vy <= 10);

    if (riding) {
      if (dx !== 0) movePlayerAxisX(state, dx, i);
      if (dy !== 0) {
        const newY = p.gravDir === 1 ? rt.y - p.h : rt.y + def.h;
        if (!collidesSolid(state, p.x, newY, p.w, p.h, i)) {
          p.y = newY;
        } else if (dy * p.gravDir < 0) {
          // Mover lifted player straight into a ceiling -> crush!
          killPlayer(state, 'crush');
          return;
        }
      }
    }

    // Did mover push into player?
    if (rectsOverlap(p.x, p.y, p.w, p.h, rt.x, rt.y, def.w, def.h)) {
      if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
        if (dx > 0) {
          if (def.spiked?.right) {
            killPlayer(state, 'spike');
            return;
          }
          p.x = rt.x + def.w;
        } else {
          if (def.spiked?.left) {
            killPlayer(state, 'spike');
            return;
          }
          p.x = rt.x - p.w;
        }
      } else if (dy !== 0) {
        if (dy > 0) {
          if (def.spiked?.bottom) {
            killPlayer(state, 'spike');
            return;
          }
          p.y = rt.y + def.h;
        } else {
          if (def.spiked?.top) {
            killPlayer(state, 'spike');
            return;
          }
          p.y = rt.y - p.h;
        }
      }
      if (collidesSolid(state, p.x, p.y, p.w, p.h, i)) {
        killPlayer(state, 'crush');
        return;
      }
    }
  }

  // 2. Player movement & jump
  if (p.portalCooldown > 0) p.portalCooldown = Math.max(0, p.portalCooldown - dt);
  if (p.zoneCooldown > 0) p.zoneCooldown = Math.max(0, p.zoneCooldown - dt);

  const rawDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveDir = p.reversed ? -rawDir : rawDir;
  if (moveDir !== 0) p.facing = moveDir > 0 ? 1 : -1;

  const targetVx = moveDir * MAX_RUN;
  const accel =
    moveDir !== 0
      ? p.grounded
        ? GROUND_ACCEL
        : AIR_ACCEL
      : p.grounded
        ? GROUND_DECEL
        : AIR_DECEL;

  if (p.vx < targetVx) {
    p.vx = Math.min(targetVx, p.vx + accel * dt);
  } else if (p.vx > targetVx) {
    p.vx = Math.max(targetVx, p.vx - accel * dt);
  }

  if (input.jumpPressed) {
    p.jumpBuffer = JUMP_BUFFER;
  } else if (p.jumpBuffer > 0) {
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
  }

  if (p.grounded) {
    p.coyote = COYOTE_TIME;
  } else if (p.coyote > 0) {
    p.coyote = Math.max(0, p.coyote - dt);
  }

  // Execute jump
  if (p.jumpBuffer > 0 && p.coyote > 0) {
    p.vy = -JUMP_VEL * p.gravDir;
    if (p.groundConveyor !== 0) {
      p.vx = Math.max(-MAX_RUN * 1.35, Math.min(MAX_RUN * 1.35, p.vx + p.groundConveyor * 0.25));
    }
    p.grounded = false;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.canCutJump = true;
    p.scaleX = 0.78;
    p.scaleY = 1.26;
    state.events.push({
      type: 'jump',
      x: p.x + p.w / 2,
      y: p.gravDir === 1 ? p.y + p.h : p.y,
      grav: p.gravDir,
    });
  }

  // Variable jump height cut (only for player-initiated jumps, never springs!)
  if (p.canCutJump && !input.jumpHeld && p.vy * p.gravDir < -JUMP_CUT_MIN_VY) {
    p.vy *= Math.pow(JUMP_CUT_MULT, dt * 18);
  }
  if (p.vy * p.gravDir >= 0) {
    p.canCutJump = false;
  }

  // Gravity (with crisp apex hang & slightly heavier fall)
  const relVy = p.vy * p.gravDir;
  let g = relVy > 0 ? FALL_GRAVITY : GRAVITY;
  if (Math.abs(relVy) < APEX_VY && !p.grounded) {
    g *= APEX_GRAV_MULT;
  }
  p.vy += g * p.gravDir * dt;
  if (p.vy * p.gravDir > MAX_FALL) {
    p.vy = MAX_FALL * p.gravDir;
  }

  // Horizontal integration (include ground conveyor)
  const totalDx = (p.vx + (p.grounded ? p.groundConveyor : 0)) * dt;
  const hitX = movePlayerAxisX(state, totalDx);
  if (hitX) p.vx = 0;

  // Vertical integration
  const wasGrounded = p.grounded;
  const prevVy = p.vy;
  const hitY = movePlayerAxisY(state, p.vy * dt, true);
  if (hitY) {
    if (prevVy * p.gravDir > 0) {
      p.grounded = true;
      if (!wasGrounded && Math.abs(prevVy) > 170) {
        const impact = Math.min(1, Math.abs(prevVy) / MAX_FALL);
        p.scaleX = 1 + 0.28 * impact;
        p.scaleY = 1 - 0.24 * impact;
        state.events.push({
          type: 'land',
          x: p.x + p.w / 2,
          y: p.gravDir === 1 ? p.y + p.h : p.y,
          speed: Math.abs(prevVy),
          grav: p.gravDir,
        });
      }
    }
    p.vy = 0;
  } else {
    // Probe 1.2px beneath feet to keep grounded stable on slow slopes/movers
    p.grounded =
      p.vy * p.gravDir >= 0 && collidesSolid(state, p.x, p.y + p.gravDir * 1.2, p.w, p.h);
  }

  // Detect conveyor & stepped-on drop floors
  p.groundConveyor = 0;
  if (p.grounded) {
    const probeY = p.gravDir === 1 ? p.y + p.h : p.y - 2;
    for (let i = 0; i < level.solids.length; i++) {
      const s = level.solids[i];
      if (s.conveyor && rectsOverlap(p.x + 1, probeY, p.w - 2, 2, s.x, s.y, s.w, s.h)) {
        p.groundConveyor = s.conveyor;
        break;
      }
    }
    for (let i = 0; i < level.movers.length; i++) {
      const d = level.movers[i];
      if (!d.conveyor) continue;
      const m = state.movers[i];
      if (rectsOverlap(p.x + 1, probeY, p.w - 2, 2, m.x, m.y, d.w, d.h)) {
        p.groundConveyor = d.conveyor;
        break;
      }
    }
    if (Math.abs(p.vx) > 40) {
      p.runTime += dt * (Math.abs(p.vx) / MAX_RUN);
      p.stepAccum += dt * (Math.abs(p.vx) / MAX_RUN);
      if (p.stepAccum >= 0.21) {
        p.stepAccum = 0;
        state.events.push({
          type: 'step',
          x: p.x + p.w / 2,
          y: p.gravDir === 1 ? p.y + p.h : p.y,
          grav: p.gravDir,
        });
      }
    } else {
      p.stepAccum = 0.14;
    }
  }

  // Relax squash/stretch smoothly
  const relax = Math.min(1, dt * 15);
  p.scaleX += (1 - p.scaleX) * relax;
  p.scaleY += (1 - p.scaleY) * relax;

  // 3. Collect Keys (before triggers so key-gated traps fire immediately!)
  for (let i = 0; i < level.keys.length; i++) {
    if (state.keysCollected[i]) continue;
    const k = level.keys[i];
    if (circleRectOverlap(k.x, k.y, 16, p.x, p.y, p.w, p.h)) {
      state.keysCollected[i] = true;
      state.keyCount++;
      const unlocked = state.keyCount >= level.keys.length;
      if (unlocked) state.door.unlockFlash = 1;
      state.events.push({ type: 'key', x: k.x, y: k.y, unlocked });
    }
  }

  // 4. Springs
  for (let i = 0; i < level.springs.length; i++) {
    const def = level.springs[i];
    const rt = state.springs[i];
    if (rt.cooldown > 0) continue;
    if (rectsOverlap(p.x, p.y, p.w, p.h, def.x, def.y, def.w, def.h)) {
      const power = def.power ?? DEFAULT_SPRING_VEL;
      p.canCutJump = false;
      if (def.dir === 'up') {
        p.vy = -power;
        p.grounded = false;
        p.coyote = 0;
        p.scaleX = 0.7;
        p.scaleY = 1.38;
      } else if (def.dir === 'down') {
        p.vy = power;
        p.grounded = false;
        p.coyote = 0;
        p.scaleX = 0.7;
        p.scaleY = 1.38;
      } else if (def.dir === 'right') {
        p.vx = power * 0.68;
        p.vy = -260 * p.gravDir;
        p.grounded = false;
        p.scaleX = 1.32;
        p.scaleY = 0.76;
      } else {
        p.vx = -power * 0.68;
        p.vy = -260 * p.gravDir;
        p.grounded = false;
        p.scaleX = 1.32;
        p.scaleY = 0.76;
      }
      rt.compress = 1;
      rt.cooldown = 0.14;
      state.events.push({
        type: 'spring',
        x: def.x + def.w / 2,
        y: def.y + def.h / 2,
        dir: def.dir,
      });
    }
  }

  // 5. Zones (Gravity & Reverse Controls)
  let newMask = 0;
  for (let i = 0; i < level.zones.length; i++) {
    const z = level.zones[i];
    if (rectsOverlap(p.x, p.y, p.w, p.h, z.x, z.y, z.w, z.h)) {
      const bit = 1 << i;
      newMask |= bit;
      const wasInside = (p.insideZoneMask & bit) !== 0;
      if (!wasInside) {
        if (z.kind === 'gravity') {
          const next: 1 | -1 = z.targetGrav ?? (p.gravDir === 1 ? -1 : 1);
          if (next !== p.gravDir) {
            p.gravDir = next;
            p.vy *= 0.25;
            p.grounded = false;
            p.coyote = 0;
            p.scaleX = 0.78;
            p.scaleY = 1.28;
            state.events.push({
              type: 'gravity',
              x: p.x + p.w / 2,
              y: p.y + p.h / 2,
              dir: next,
            });
          }
        } else if (z.kind === 'reverse') {
          const next = z.targetReverse ?? !p.reversed;
          if (next !== p.reversed) {
            p.reversed = next;
            state.events.push({
              type: 'reverse',
              x: p.x + p.w / 2,
              y: p.y + p.h / 2,
              reversed: next,
            });
          }
        }
      }
    }
  }
  p.insideZoneMask = newMask;

  // 6. Portals
  if (p.portalCooldown <= 0 && level.portals.length > 0) {
    for (let i = 0; i < level.portals.length; i++) {
      const src = level.portals[i];
      if (circleRectOverlap(src.x, src.y, 18, p.x, p.y, p.w, p.h)) {
        const dst = level.portals.find((q) => q.id === src.pairId);
        if (dst) {
          p.x = dst.x - p.w / 2;
          p.y = dst.y - p.h / 2;
          if (dst.exitVx !== undefined) p.vx = dst.exitVx;
          if (dst.exitVy !== undefined) p.vy = dst.exitVy;
          else p.vy = Math.max(-360, Math.min(360, p.vy * 0.5));
          p.grounded = false;
          p.portalCooldown = 0.32;
          p.scaleX = 0.72;
          p.scaleY = 1.32;
          state.events.push({
            type: 'portal',
            fromX: src.x,
            fromY: src.y,
            toX: dst.x,
            toY: dst.y,
            color: src.color,
          });
          break;
        }
      }
    }
  }

  // 7. Update Drop Floors
  updateDrops(state, dt, true);

  // 8. Update Spikes
  updateSpikes(state, dt);

  // 9. Update Saws, Flames, Cannons, Bullets
  updateCyclicSaws(state, dt);
  updateFlames(state, dt, true);
  updateCannons(state, dt);
  updateBullets(state, dt, true);

  // 10. Update Runaway Door
  updateDoor(state, dt);

  // 11. Fake Doors
  for (let i = 0; i < level.fakeDoors.length; i++) {
    const fd = level.fakeDoors[i];
    const rt = state.fakeDoors[i];
    if (rt.triggered) continue;
    const r = getDoorRect(fd.x, fd.y, fd.inverted);
    if (rectsOverlap(p.x, p.y, p.w, p.h, r.x + 5, r.y + 6, r.w - 10, r.h - 6)) {
      rt.triggered = true;
      rt.timer = 0;
      state.events.push({ type: 'fakeDoor', x: fd.x, y: fd.y - (fd.inverted ? -24 : 24), effect: fd.effect });
      if (fd.effect === 'spike') {
        killPlayer(state, 'fakeDoor');
        return;
      }
    }
  }

  // 12. Hazard Collisions
  // 12a. Spikes
  for (let i = 0; i < level.spikes.length; i++) {
    const def = level.spikes[i];
    const rt = state.spikes[i];
    if (rt.broken || rt.ext < 0.35) continue;
    const hb = getSpikeHitbox(def, rt.x, rt.y, rt.ext);
    if (rectsOverlap(p.x + 1, p.y + 1, p.w - 2, p.h - 2, hb.x, hb.y, hb.w, hb.h)) {
      killPlayer(state, 'spike');
      return;
    }
  }

  // 12b. Mover spiked faces
  for (let i = 0; i < level.movers.length; i++) {
    const def = level.movers[i];
    if (!def.spiked) continue;
    const m = state.movers[i];
    const reach = 11;
    const inset = 4;
    if (
      def.spiked.top &&
      rectsOverlap(p.x + 1, p.y + 1, p.w - 2, p.h - 2, m.x + inset, m.y - reach, def.w - inset * 2, reach + 2)
    ) {
      killPlayer(state, 'spike');
      return;
    }
    if (
      def.spiked.bottom &&
      rectsOverlap(p.x + 1, p.y + 1, p.w - 2, p.h - 2, m.x + inset, m.y + def.h - 2, def.w - inset * 2, reach + 2)
    ) {
      killPlayer(state, 'spike');
      return;
    }
    if (
      def.spiked.left &&
      rectsOverlap(p.x + 1, p.y + 1, p.w - 2, p.h - 2, m.x - reach, m.y + inset, reach + 2, def.h - inset * 2)
    ) {
      killPlayer(state, 'spike');
      return;
    }
    if (
      def.spiked.right &&
      rectsOverlap(p.x + 1, p.y + 1, p.w - 2, p.h - 2, m.x + def.w - 2, m.y + inset, reach + 2, def.h - inset * 2)
    ) {
      killPlayer(state, 'spike');
      return;
    }
  }

  // 12c. Saws (forgiving 0.72 radius)
  for (let i = 0; i < level.saws.length; i++) {
    const def = level.saws[i];
    const rt = state.saws[i];
    if (circleRectOverlap(rt.x, rt.y, def.r * 0.72, p.x + 1, p.y + 1, p.w - 2, p.h - 2)) {
      killPlayer(state, 'saw');
      return;
    }
  }

  // 12d. Flames
  for (let i = 0; i < level.flames.length; i++) {
    const rt = state.flames[i];
    if (rt.state !== 'on' || rt.intensity < 0.45) continue;
    const def = level.flames[i];
    const r = getFlameRect(def.x, def.y, def.dir, def.length * rt.intensity - 4, (def.width ?? 22) * 0.62);
    if (r.w > 0 && r.h > 0 && rectsOverlap(p.x + 2, p.y + 2, p.w - 4, p.h - 4, r.x, r.y, r.w, r.h)) {
      killPlayer(state, 'flame');
      return;
    }
  }

  // 12e. Bullets
  for (let i = 0; i < state.bullets.length; i++) {
    const b = state.bullets[i];
    if (circleRectOverlap(b.x, b.y, b.r * 0.78, p.x + 1, p.y + 1, p.w - 2, p.h - 2)) {
      killPlayer(state, 'bullet');
      return;
    }
  }

  // 12f. Out-of-bounds pit
  if (p.y > WORLD_H + 14 || p.y + p.h < -14 || p.x + p.w < -24 || p.x > WORLD_W + 24) {
    killPlayer(state, 'pit');
    return;
  }

  // 13. Check Exit Door Win
  const d = state.door;
  const unlocked = state.keyCount >= level.keys.length;
  if (unlocked && !d.moving && !d.armed) {
    const dr = getDoorRect(d.x, d.y, d.inverted);
    if (rectsOverlap(p.x, p.y, p.w, p.h, dr.x + 4, dr.y + 6, dr.w - 8, dr.h - 6)) {
      p.won = true;
      p.winTimer = 0;
      state.events.push({ type: 'win', x: d.x, y: dr.y + dr.h / 2 });
    }
  }
}

function updateDrops(state: LevelState, dt: number, checkPlayer: boolean): void {
  const { level, player: p } = state;
  for (let i = 0; i < level.drops.length; i++) {
    const def = level.drops[i];
    const rt = state.drops[i];
    if (rt.state === 'idle' && checkPlayer) {
      let triggered = false;
      if (def.trigger && checkTrigger(state, def.trigger)) {
        triggered = true;
      } else if (def.onStep && p.grounded) {
        const probeY = p.gravDir === 1 ? p.y + p.h : p.y - 2.5;
        if (rectsOverlap(p.x + 1, probeY, p.w - 2, 2.5, def.x, def.y, def.w, def.h)) {
          triggered = true;
        }
      }
      if (triggered) {
        const trigDelay = def.trigger?.delay ?? 0;
        if (trigDelay > 0) {
          rt.state = 'armed';
          rt.timer = trigDelay;
        } else {
          rt.state = 'shaking';
          rt.timer = def.delay;
          state.events.push({ type: 'dropShake', x: def.x, y: def.y, w: def.w });
        }
      }
    } else if (rt.state === 'armed') {
      rt.timer -= dt;
      if (rt.timer <= 0) {
        rt.state = 'shaking';
        rt.timer = def.delay;
        state.events.push({ type: 'dropShake', x: def.x, y: def.y, w: def.w });
      }
    } else if (rt.state === 'shaking') {
      rt.timer -= dt;
      if (rt.timer <= 0) {
        rt.state = 'gone';
        rt.active = false;
        rt.timer = def.respawn ?? 0;
        rt.vy = 90 * (def.fallDir ?? 1);
        state.events.push({
          type: 'dropFall',
          x: def.x,
          y: def.y,
          w: def.w,
          h: def.h,
          crumble: def.style === 'crumble',
        });
      }
    } else if (rt.state === 'gone') {
      if (!def.snap && Math.abs(rt.yOffset) < WORLD_H) {
        rt.vy += 2200 * (def.fallDir ?? 1) * dt;
        rt.yOffset += rt.vy * dt;
      }
      if (def.respawn && def.respawn > 0) {
        rt.timer -= dt;
        if (rt.timer <= 0) {
          if (!p.alive || !rectsOverlap(p.x, p.y, p.w, p.h, def.x, def.y, def.w, def.h)) {
            rt.state = 'idle';
            rt.active = true;
            rt.yOffset = 0;
            rt.vy = 0;
          }
        }
      }
    }
  }
}

function updateSpikes(state: LevelState, dt: number): void {
  const defs = state.level.spikes;
  for (let i = 0; i < defs.length; i++) {
    const def = defs[i];
    const rt = state.spikes[i];
    if (rt.broken) continue;

    if (def.mode === 'popup') {
      if (rt.state === 'idle' && checkTrigger(state, def.trigger)) {
        rt.state = 'armed';
        rt.timer = def.trigger?.delay ?? 0.08;
      } else if (rt.state === 'armed') {
        rt.timer -= dt;
        rt.ext = 0.16; // crisp peek telegraph
        if (rt.timer <= 0) {
          rt.state = 'active';
          rt.timer = def.retractAfter ?? -1;
          state.events.push({ type: 'spikeSnap', x: rt.x + def.len / 2, y: rt.y });
        }
      } else if (rt.state === 'active') {
        rt.ext = Math.min(1, rt.ext + dt * 14);
        if (rt.timer > 0) {
          rt.timer -= dt;
          if (rt.timer <= 0) rt.state = 'done';
        }
      } else if (rt.state === 'done') {
        rt.ext = Math.max(0, rt.ext - dt * 8);
      }
    } else if (def.mode === 'slide') {
      if (rt.state === 'idle' && checkTrigger(state, def.trigger)) {
        const delay = def.trigger?.delay ?? 0;
        if (delay > 0) {
          rt.state = 'armed';
          rt.timer = delay;
        } else {
          rt.state = 'active';
          state.events.push({ type: 'spikeSnap', x: rt.x, y: rt.y });
        }
      } else if (rt.state === 'armed') {
        rt.timer -= dt;
        if (rt.timer <= 0) {
          rt.state = 'active';
          state.events.push({ type: 'spikeSnap', x: rt.x, y: rt.y });
        }
      } else if (rt.state === 'active') {
        const tx = def.toX ?? def.x;
        const ty = def.toY ?? def.y;
        const dx = tx - rt.x;
        const dy = ty - rt.y;
        const dist = Math.hypot(dx, dy);
        const step = (def.speed ?? 420) * dt;
        if (dist <= step) {
          rt.x = tx;
          rt.y = ty;
          rt.state = 'done';
        } else {
          rt.x += (dx / dist) * step;
          rt.y += (dy / dist) * step;
        }
      }
    } else if (def.mode === 'fall') {
      if (rt.state === 'idle' && checkTrigger(state, def.trigger)) {
        rt.state = 'armed';
        rt.timer = def.trigger?.delay ?? 0.14;
      } else if (rt.state === 'armed') {
        rt.timer -= dt;
        if (rt.timer <= 0) {
          rt.state = 'active';
          rt.vy = def.dir === 'up' ? -140 : 140;
          state.events.push({ type: 'spikeSnap', x: rt.x + def.len / 2, y: rt.y });
        }
      } else if (rt.state === 'active') {
        const dirSign = def.dir === 'up' ? -1 : 1;
        const maxSpd = def.fallSpeed ?? 780;
        rt.vy += 2100 * dirSign * dt;
        if (Math.abs(rt.vy) > maxSpd) rt.vy = maxSpd * dirSign;
        rt.y += rt.vy * dt;
        const depth = def.depth ?? 22;
        const tipY = dirSign === 1 ? rt.y + depth - 4 : rt.y - depth;
        if (
          rt.y > WORLD_H + 40 ||
          rt.y < -40 ||
          collidesSolid(state, rt.x + 4, tipY, Math.max(4, def.len - 8), 4)
        ) {
          rt.broken = true;
          state.events.push({ type: 'spikeBreak', x: rt.x + def.len / 2, y: tipY });
        }
      }
    } else if (def.mode === 'cycle') {
      const period = def.period ?? 2;
      const onTime = def.onTime ?? 0.85;
      const t = ((state.time + (def.phase ?? 0)) % period + period) % period;
      if (t < onTime) {
        rt.ext = Math.min(1, rt.ext + dt * 14);
      } else if (t > period - 0.28) {
        rt.ext = 0.18; // telegraph
      } else {
        rt.ext = Math.max(0, rt.ext - dt * 10);
      }
    }
  }
}

function updateCannons(state: LevelState, dt: number): void {
  const defs = state.level.cannons;
  for (let i = 0; i < defs.length; i++) {
    const def = defs[i];
    const rt = state.cannons[i];
    if (rt.recoil > 0) rt.recoil = Math.max(0, rt.recoil - dt * 6);
    rt.timer -= dt;
    rt.charge = rt.timer < 0.35 ? Math.max(0, 1 - rt.timer / 0.35) : 0;
    if (rt.timer <= 0) {
      rt.timer += def.period;
      rt.recoil = 1;
      rt.charge = 0;
      let vx = 0;
      let vy = 0;
      if (def.dir === 'left') vx = -def.bulletSpeed;
      else if (def.dir === 'right') vx = def.bulletSpeed;
      else if (def.dir === 'up') vy = -def.bulletSpeed;
      else vy = def.bulletSpeed;
      state.bullets.push({
        x: def.x,
        y: def.y,
        vx,
        vy,
        r: def.bulletR ?? 7,
      });
      state.events.push({ type: 'cannon', x: def.x, y: def.y, dir: def.dir });
    }
  }
}

function updateBullets(state: LevelState, dt: number, emit: boolean): void {
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (
      b.x < -20 ||
      b.x > WORLD_W + 20 ||
      b.y < -20 ||
      b.y > WORLD_H + 20 ||
      collidesSolid(state, b.x - b.r * 0.5, b.y - b.r * 0.5, b.r, b.r)
    ) {
      if (emit) state.events.push({ type: 'bulletHit', x: b.x, y: b.y });
      state.bullets.splice(i, 1);
    }
  }
}

function updateDoor(state: LevelState, dt: number): void {
  const d = state.door;
  const moves = state.level.door.moves;
  if (!moves || moves.length === 0) return;

  if (!d.moving && !d.armed && d.moveIndex < moves.length) {
    const mv = moves[d.moveIndex];
    if (checkTrigger(state, mv.trigger)) {
      const delay = mv.trigger.delay ?? 0;
      d.targetX = mv.toX;
      d.targetY = mv.toY;
      d.targetInverted = mv.inverted ?? d.inverted;
      d.moveMode = mv.mode;
      d.moveSpeed = mv.speed ?? 620;
      if (delay > 0) {
        d.armed = true;
        d.armTimer = delay;
      } else {
        startDoorMove(state);
      }
    }
  } else if (d.armed) {
    d.armTimer -= dt;
    if (d.armTimer <= 0) {
      d.armed = false;
      startDoorMove(state);
    }
  } else if (d.moving) {
    const dx = d.targetX - d.x;
    const dy = d.targetY - d.y;
    const dist = Math.hypot(dx, dy);
    const step = d.moveSpeed * dt;
    if (dist <= step) {
      d.x = d.targetX;
      d.y = d.targetY;
      d.inverted = d.targetInverted;
      d.moving = false;
    } else {
      d.x += (dx / dist) * step;
      d.y += (dy / dist) * step;
    }
  }
}

function startDoorMove(state: LevelState): void {
  const d = state.door;
  const fromX = d.x;
  const fromY = d.y;
  d.moveIndex++;
  if (d.moveMode === 'teleport') {
    d.x = d.targetX;
    d.y = d.targetY;
    d.inverted = d.targetInverted;
    d.moving = false;
    state.events.push({ type: 'doorMove', fromX, fromY, toX: d.x, toY: d.y, teleport: true });
  } else {
    d.moving = true;
    state.events.push({ type: 'doorMove', fromX, fromY, toX: d.targetX, toY: d.targetY, teleport: false });
  }
}
