import { ACT_PALETTES, DOOR_H, DOOR_W, T, WORLD_H, WORLD_W } from './constants';
import { getDoorRect } from './engine';
import type {
  ActPalette,
  Dir,
  LevelState,
  SimEvent,
  SpikeDef,
} from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  grav: number;
  rot: number;
  vrot: number;
  shape: 'rect' | 'circle' | 'ring' | 'helmet' | 'spark';
}

interface FloatingTag {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface DeathMark {
  x: number;
  y: number;
  alpha: number;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
}

interface ScarfNode {
  x: number;
  y: number;
}

export interface TransitionView {
  from: LevelState;
  to: LevelState;
  progress: number; // 0..1
  dir: 1 | -1;
}

export interface RenderOptions {
  topInset: number;
  bottomInset: number;
  isTitle: boolean;
  transition: TransitionView | null;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export class GameRenderer {
  private brickPatterns = new Map<number, CanvasPattern | null>();
  private particles: Particle[] = [];
  private tags: FloatingTag[] = [];
  private deathMarks: DeathMark[] = [];
  private deathMarkLevelId = -1;
  private motes: Mote[] = [];
  private scarf: ScarfNode[] = [];
  private scarfInit = false;
  private shake = 0;
  private flash = 0;
  private flashColor = '#FF3B2F';
  private animTime = 0;
  public hitstop = 0;

  constructor() {
    for (let i = 0; i < 34; i++) {
      this.motes.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        r: 1.2 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  resetForLevel(levelId: number, clearDeathMarks: boolean): void {
    this.particles = [];
    this.tags = [];
    this.scarfInit = false;
    this.shake = 0;
    this.flash = 0;
    this.hitstop = 0;
    if (clearDeathMarks || this.deathMarkLevelId !== levelId) {
      this.deathMarks = [];
      this.deathMarkLevelId = levelId;
    }
  }

  resetScarf(): void {
    this.scarfInit = false;
  }

  spawnVictoryBurst(): void {
    const colors = ['#FFD043', '#FFF5DC', '#E8322A', '#FF8A3D', '#6EE7D8'];
    for (let i = 0; i < 70; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 420;
      this.particles.push({
        x: WORLD_W * (0.25 + Math.random() * 0.5),
        y: WORLD_H * (0.25 + Math.random() * 0.35),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 140,
        size: 4 + Math.random() * 6,
        color: colors[i % colors.length],
        life: 1.2 + Math.random() * 1.1,
        maxLife: 2.3,
        grav: 420,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 12,
        shape: i % 3 === 0 ? 'circle' : 'rect',
      });
    }
  }

  private pushParticle(p: Particle): void {
    if (this.particles.length > 260) this.particles.shift();
    this.particles.push(p);
  }

  consumeEvents(events: SimEvent[], state: LevelState): void {
    const pal = ACT_PALETTES[state.level.act];
    for (const ev of events) {
      switch (ev.type) {
        case 'jump':
          for (let i = 0; i < 6; i++) {
            this.pushParticle({
              x: ev.x + (Math.random() - 0.5) * 14,
              y: ev.y - ev.grav * 2,
              vx: (Math.random() - 0.5) * 95,
              vy: -ev.grav * (20 + Math.random() * 55),
              size: 3 + Math.random() * 3.5,
              color: 'rgba(255, 242, 214, 0.85)',
              life: 0.24 + Math.random() * 0.12,
              maxLife: 0.36,
              grav: 80 * ev.grav,
              rot: 0,
              vrot: 0,
              shape: 'circle',
            });
          }
          break;
        case 'land': {
          const n = Math.min(9, Math.max(4, Math.floor(ev.speed / 95)));
          for (let i = 0; i < n; i++) {
            this.pushParticle({
              x: ev.x + (Math.random() - 0.5) * 16,
              y: ev.y - ev.grav * 2,
              vx: (Math.random() - 0.5) * 140,
              vy: -ev.grav * (15 + Math.random() * 60),
              size: 2.5 + Math.random() * 3.5,
              color: 'rgba(255, 236, 202, 0.78)',
              life: 0.22 + Math.random() * 0.14,
              maxLife: 0.36,
              grav: 120 * ev.grav,
              rot: 0,
              vrot: 0,
              shape: 'circle',
            });
          }
          break;
        }
        case 'step':
          this.pushParticle({
            x: ev.x + (Math.random() - 0.5) * 6,
            y: ev.y - ev.grav * 2,
            vx: -state.player.facing * (18 + Math.random() * 25),
            vy: -ev.grav * (8 + Math.random() * 18),
            size: 2.2 + Math.random() * 1.8,
            color: 'rgba(255, 238, 206, 0.55)',
            life: 0.18,
            maxLife: 0.18,
            grav: 0,
            rot: 0,
            vrot: 0,
            shape: 'circle',
          });
          break;
        case 'spring':
          this.shake = Math.max(this.shake, 3.5);
          this.pushParticle({
            x: ev.x,
            y: ev.y,
            vx: 0,
            vy: 0,
            size: 10,
            color: '#FFD24C',
            life: 0.26,
            maxLife: 0.26,
            grav: 0,
            rot: 0,
            vrot: 0,
            shape: 'ring',
          });
          for (let i = 0; i < 8; i++) {
            this.pushParticle({
              x: ev.x + (Math.random() - 0.5) * 18,
              y: ev.y,
              vx: (Math.random() - 0.5) * 160,
              vy: (ev.dir === 'down' ? 1 : -1) * (80 + Math.random() * 160),
              size: 3 + Math.random() * 2.5,
              color: i % 2 === 0 ? '#FFD24C' : '#FFF6E0',
              life: 0.28,
              maxLife: 0.28,
              grav: 280,
              rot: 0,
              vrot: 6,
              shape: 'spark',
            });
          }
          break;
        case 'spikeSnap':
          this.shake = Math.max(this.shake, 2.5);
          for (let i = 0; i < 5; i++) {
            this.pushParticle({
              x: ev.x + (Math.random() - 0.5) * 16,
              y: ev.y,
              vx: (Math.random() - 0.5) * 110,
              vy: -40 - Math.random() * 90,
              size: 2.5,
              color: '#FFF4DC',
              life: 0.18,
              maxLife: 0.18,
              grav: 300,
              rot: 0,
              vrot: 0,
              shape: 'spark',
            });
          }
          break;
        case 'spikeBreak':
          this.shake = Math.max(this.shake, 4);
          for (let i = 0; i < 10; i++) {
            this.pushParticle({
              x: ev.x + (Math.random() - 0.5) * 18,
              y: ev.y,
              vx: (Math.random() - 0.5) * 220,
              vy: -80 - Math.random() * 180,
              size: 3 + Math.random() * 3.5,
              color: i % 3 === 0 ? pal.hazardTip : i % 2 === 0 ? pal.hazardEdge : pal.hazardCore,
              life: 0.35 + Math.random() * 0.2,
              maxLife: 0.55,
              grav: 680,
              rot: Math.random() * 6,
              vrot: (Math.random() - 0.5) * 14,
              shape: 'rect',
            });
          }
          break;
        case 'dropShake':
          for (let i = 0; i < 5; i++) {
            this.pushParticle({
              x: ev.x + Math.random() * ev.w,
              y: ev.y + 4,
              vx: (Math.random() - 0.5) * 40,
              vy: 20 + Math.random() * 60,
              size: 3,
              color: pal.blockTop,
              life: 0.28,
              maxLife: 0.28,
              grav: 420,
              rot: 0,
              vrot: 5,
              shape: 'rect',
            });
          }
          break;
        case 'dropFall':
          this.shake = Math.max(this.shake, ev.crumble ? 2.5 : 4.5);
          for (let i = 0; i < (ev.crumble ? 12 : 8); i++) {
            this.pushParticle({
              x: ev.x + Math.random() * ev.w,
              y: ev.y + Math.random() * Math.min(24, ev.h),
              vx: (Math.random() - 0.5) * 120,
              vy: -30 + Math.random() * 90,
              size: 4 + Math.random() * 5,
              color: ev.crumble ? (i % 2 === 0 ? pal.crumbleFill : pal.crumbleEdge) : pal.blockTop,
              life: 0.4 + Math.random() * 0.25,
              maxLife: 0.65,
              grav: 650,
              rot: Math.random() * 6,
              vrot: (Math.random() - 0.5) * 10,
              shape: 'rect',
            });
          }
          break;
        case 'slam':
          this.shake = Math.max(this.shake, 5.5);
          for (let i = 0; i < 10; i++) {
            this.pushParticle({
              x: ev.x + Math.random() * ev.w,
              y: ev.y + ev.h,
              vx: (Math.random() - 0.5) * 190,
              vy: -20 - Math.random() * 80,
              size: 3.5 + Math.random() * 3.5,
              color: 'rgba(255, 232, 190, 0.8)',
              life: 0.28 + Math.random() * 0.16,
              maxLife: 0.44,
              grav: 240,
              rot: 0,
              vrot: 0,
              shape: 'circle',
            });
          }
          break;
        case 'sawLaunch':
          this.shake = Math.max(this.shake, 4);
          this.tags.push({ x: ev.x, y: ev.y - 26, vy: -28, text: '!', color: '#FF3B2F', life: 0.55, maxLife: 0.55 });
          break;
        case 'doorMove':
          this.shake = Math.max(this.shake, 3.5);
          for (const [px, py] of [
            [ev.fromX, ev.fromY - 26],
            [ev.toX, ev.toY - 26],
          ]) {
            for (let i = 0; i < 10; i++) {
              const a = Math.random() * Math.PI * 2;
              const s = 40 + Math.random() * 130;
              this.pushParticle({
                x: px,
                y: py,
                vx: Math.cos(a) * s,
                vy: Math.sin(a) * s,
                size: 4 + Math.random() * 5,
                color: i % 2 === 0 ? '#FFE29A' : '#FFF7E8',
                life: 0.34 + Math.random() * 0.18,
                maxLife: 0.52,
                grav: -30,
                rot: 0,
                vrot: 0,
                shape: 'circle',
              });
            }
          }
          this.tags.push({
            x: ev.fromX,
            y: ev.fromY - 46,
            vy: -36,
            text: 'NOPE!',
            color: '#FFF4D2',
            life: 0.75,
            maxLife: 0.75,
          });
          break;
        case 'fakeDoor':
          this.shake = Math.max(this.shake, 6);
          for (let i = 0; i < 16; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = 60 + Math.random() * 180;
            this.pushParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(a) * s,
              vy: Math.sin(a) * s,
              size: 4 + Math.random() * 5,
              color: i % 2 === 0 ? '#E8322A' : '#2B130D',
              life: 0.42,
              maxLife: 0.42,
              grav: 160,
              rot: Math.random() * 6,
              vrot: 8,
              shape: 'rect',
            });
          }
          this.tags.push({
            x: ev.x,
            y: ev.y - 26,
            vy: -34,
            text: 'FAKE!',
            color: '#FFD043',
            life: 0.8,
            maxLife: 0.8,
          });
          break;
        case 'key':
          this.pushParticle({
            x: ev.x,
            y: ev.y,
            vx: 0,
            vy: 0,
            size: 10,
            color: '#FFD654',
            life: 0.34,
            maxLife: 0.34,
            grav: 0,
            rot: 0,
            vrot: 0,
            shape: 'ring',
          });
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2;
            this.pushParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(a) * (80 + Math.random() * 110),
              vy: Math.sin(a) * (80 + Math.random() * 110),
              size: 3 + Math.random() * 2.5,
              color: i % 2 === 0 ? '#FFD654' : '#FFFBEF',
              life: 0.4,
              maxLife: 0.4,
              grav: 120,
              rot: 0,
              vrot: 8,
              shape: 'spark',
            });
          }
          if (ev.unlocked) {
            this.tags.push({
              x: state.door.x,
              y: state.door.y + (state.door.inverted ? 44 : -60),
              vy: state.door.inverted ? 22 : -26,
              text: 'OPEN',
              color: '#FFE066',
              life: 0.8,
              maxLife: 0.8,
            });
          }
          break;
        case 'portal': {
          this.scarfInit = false;
          const col = ev.color === 0 ? '#FFBE3B' : '#5CF2E3';
          for (const [px, py] of [
            [ev.fromX, ev.fromY],
            [ev.toX, ev.toY],
          ]) {
            this.pushParticle({
              x: px,
              y: py,
              vx: 0,
              vy: 0,
              size: 12,
              color: col,
              life: 0.3,
              maxLife: 0.3,
              grav: 0,
              rot: 0,
              vrot: 0,
              shape: 'ring',
            });
          }
          break;
        }
        case 'gravity':
          this.shake = Math.max(this.shake, 3);
          this.pushParticle({
            x: ev.x,
            y: ev.y,
            vx: 0,
            vy: 0,
            size: 12,
            color: '#FFF2B2',
            life: 0.28,
            maxLife: 0.28,
            grav: 0,
            rot: 0,
            vrot: 0,
            shape: 'ring',
          });
          break;
        case 'reverse':
          this.shake = Math.max(this.shake, 3);
          this.tags.push({
            x: ev.x,
            y: ev.y - 28,
            vy: -26,
            text: ev.reversed ? '⇄ FLIPPED' : 'NORMAL',
            color: ev.reversed ? '#FF94F0' : '#A6FFDF',
            life: 0.85,
            maxLife: 0.85,
          });
          break;
        case 'cannon':
          for (let i = 0; i < 6; i++) {
            const dx = ev.dir === 'right' ? 1 : ev.dir === 'left' ? -1 : 0;
            const dy = ev.dir === 'down' ? 1 : ev.dir === 'up' ? -1 : 0;
            this.pushParticle({
              x: ev.x,
              y: ev.y,
              vx: dx * (60 + Math.random() * 90) + (Math.random() - 0.5) * 60,
              vy: dy * (60 + Math.random() * 90) + (Math.random() - 0.5) * 60,
              size: 3.5 + Math.random() * 3,
              color: i % 2 === 0 ? '#FFD043' : '#FFF1D6',
              life: 0.22,
              maxLife: 0.22,
              grav: -20,
              rot: 0,
              vrot: 0,
              shape: 'circle',
            });
          }
          break;
        case 'bulletHit':
          for (let i = 0; i < 5; i++) {
            this.pushParticle({
              x: ev.x,
              y: ev.y,
              vx: (Math.random() - 0.5) * 150,
              vy: (Math.random() - 0.5) * 150,
              size: 2.5,
              color: '#FF9A3C',
              life: 0.18,
              maxLife: 0.18,
              grav: 200,
              rot: 0,
              vrot: 0,
              shape: 'spark',
            });
          }
          break;
        case 'death': {
          this.hitstop = 0.048;
          this.shake = 10.5;
          this.flash = 0.34;
          this.flashColor = '#E8251E';
          // Save faint lingering chalk 'x' mark on current stage
          if (this.deathMarkLevelId !== state.level.id) {
            this.deathMarks = [];
            this.deathMarkLevelId = state.level.id;
          }
          this.deathMarks.push({ x: ev.x, y: ev.y, alpha: 0.52 });
          if (this.deathMarks.length > 7) this.deathMarks.shift();
          for (let i = 0; i < this.deathMarks.length - 1; i++) {
            this.deathMarks[i].alpha *= 0.78;
          }
          // Popping stunt-confetti + flying horned helmet!
          const cols = ['#E8322A', '#FFF4E0', '#FFD043', '#230D09'];
          for (let i = 0; i < 22; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = 90 + Math.random() * 290;
            this.pushParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(a) * s,
              vy: Math.sin(a) * s - 90,
              size: 3.5 + Math.random() * 5,
              color: cols[i % cols.length],
              life: 0.38 + Math.random() * 0.32,
              maxLife: 0.7,
              grav: 680,
              rot: Math.random() * 6,
              vrot: (Math.random() - 0.5) * 16,
              shape: i % 3 === 0 ? 'circle' : 'rect',
            });
          }
          this.pushParticle({
            x: ev.x,
            y: ev.y - 6,
            vx: -state.player.facing * (70 + Math.random() * 90),
            vy: -280 - Math.random() * 80,
            size: 10,
            color: '#E8322A',
            life: 0.75,
            maxLife: 0.75,
            grav: 860,
            rot: 0,
            vrot: -state.player.facing * 12,
            shape: 'helmet',
          });
          this.pushParticle({
            x: ev.x,
            y: ev.y,
            vx: 0,
            vy: 0,
            size: 14,
            color: '#FFF4DC',
            life: 0.25,
            maxLife: 0.25,
            grav: 0,
            rot: 0,
            vrot: 0,
            shape: 'ring',
          });
          break;
        }
        case 'win':
          this.flash = 0.2;
          this.flashColor = '#FFE28A';
          this.shake = Math.max(this.shake, 3);
          for (let i = 0; i < 20; i++) {
            const a = (i / 20) * Math.PI * 2;
            const s = 70 + Math.random() * 190;
            this.pushParticle({
              x: ev.x,
              y: ev.y,
              vx: Math.cos(a) * s,
              vy: Math.sin(a) * s,
              size: 3.5 + Math.random() * 3.5,
              color: i % 2 === 0 ? '#FFD654' : '#FFF8E8',
              life: 0.42 + Math.random() * 0.2,
              maxLife: 0.62,
              grav: 180,
              rot: Math.random() * 6,
              vrot: 8,
              shape: 'spark',
            });
          }
          break;
      }
    }
  }

  updateVfx(dt: number, state: LevelState): void {
    this.animTime += dt;
    if (this.hitstop > 0) this.hitstop = Math.max(0, this.hitstop - dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 32);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.6);

    // Ambient motes / embers
    const isKiln = state.level.act === 5;
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(this.animTime * 1.3 + m.phase) * 8) * dt;
      m.y += m.vy * (isKiln ? 2.1 : 0.7) * dt;
      if (m.y < 30) {
        m.y = WORLD_H - 30;
        m.x = Math.random() * WORLD_W;
      }
      if (m.x < 30) m.x = WORLD_W - 30;
      if (m.x > WORLD_W - 30) m.x = 30;
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (pt.shape === 'ring') {
        pt.size += dt * 130;
      } else {
        pt.vy += pt.grav * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vrot * dt;
      }
    }

    // Floating tags
    for (let i = this.tags.length - 1; i >= 0; i--) {
      const tg = this.tags[i];
      tg.life -= dt;
      if (tg.life <= 0) {
        this.tags.splice(i, 1);
        continue;
      }
      tg.y += tg.vy * dt;
      tg.vy *= 0.94;
    }

    // Update fluttering crimson scarf trail
    const p = state.player;
    if (p.alive) {
      const anchorX = p.x + p.w / 2 - p.facing * 4;
      const anchorY = p.gravDir === 1 ? p.y + 13 : p.y + p.h - 13;
      if (!this.scarfInit || this.scarf.length !== 5) {
        this.scarf = Array.from({ length: 5 }, (_, i) => ({
          x: anchorX - p.facing * i * 4.5,
          y: anchorY + i * 1.2 * p.gravDir,
        }));
        this.scarfInit = true;
      } else {
        this.scarf[0].x = anchorX;
        this.scarf[0].y = anchorY;
        const segLen = 4.6;
        for (let i = 1; i < this.scarf.length; i++) {
          const prev = this.scarf[i - 1];
          const cur = this.scarf[i];
          // Gentle breeze flutter opposite facing
          cur.x -= p.facing * 52 * dt;
          cur.y += (Math.sin(this.animTime * 12 + i * 1.1) * 32 + 28 * p.gravDir) * dt;
          const dx = cur.x - prev.x;
          const dy = cur.y - prev.y;
          const dist = Math.hypot(dx, dy);
          if (dist > segLen) {
            cur.x = prev.x + (dx / dist) * segLen;
            cur.y = prev.y + (dy / dist) * segLen;
          }
        }
      }
    }
  }

  private getBrickPattern(ctx: CanvasRenderingContext2D, pal: ActPalette): CanvasPattern | null {
    if (this.brickPatterns.has(pal.act)) {
      return this.brickPatterns.get(pal.act) ?? null;
    }
    const off = document.createElement('canvas');
    off.width = 80;
    off.height = 80;
    const o = off.getContext('2d');
    if (!o) return null;
    o.fillStyle = pal.blockFill;
    o.fillRect(0, 0, 80, 80);

    // Subtle staggered masonry courses
    o.strokeStyle = pal.blockMortar;
    o.lineWidth = 1.5;
    for (let row = 0; row < 4; row++) {
      const y = row * 20;
      o.beginPath();
      o.moveTo(0, y + 0.5);
      o.lineTo(80, y + 0.5);
      o.stroke();
      const offset = (row % 2) * 20;
      for (let col = 0; col < 2; col++) {
        const x = (col * 40 + offset) % 80;
        o.beginPath();
        o.moveTo(x + 0.5, y);
        o.lineTo(x + 0.5, y + 20);
        o.stroke();
      }
    }
    // Slight darker stone variation & tactile speckles
    o.fillStyle = 'rgba(0,0,0,0.09)';
    o.fillRect(2, 2, 36, 16);
    o.fillRect(22, 42, 36, 16);
    o.fillStyle = 'rgba(255,255,255,0.03)';
    o.fillRect(42, 22, 36, 16);
    o.fillRect(2, 62, 36, 16);

    const pat = ctx.createPattern(off, 'repeat');
    this.brickPatterns.set(pal.act, pat);
    return pat;
  }

  render(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    state: LevelState,
    opts: RenderOptions
  ): void {
    const activePal = ACT_PALETTES[state.level.act];

    // Full-bleed seamless outer masonry background
    ctx.fillStyle = activePal.outerBg;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle outer brick texture so ultrawide/tall borders feel like carved chamber stone
    const outerPat = this.getBrickPattern(ctx, activePal);
    if (outerPat) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = outerPat;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    const availW = Math.max(200, viewW - 8);
    const availH = Math.max(160, viewH - opts.topInset - opts.bottomInset);
    const scale = Math.min(availW / WORLD_W, availH / WORLD_H);
    const drawW = WORLD_W * scale;
    const drawH = WORLD_H * scale;
    const originX = (viewW - drawW) / 2;
    const originY = opts.topInset + (availH - drawH) / 2;

    // Screen shake offset
    const sx = this.shake > 0.1 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    const sy = this.shake > 0.1 ? (Math.random() - 0.5) * this.shake * 2 : 0;

    ctx.save();
    // Clip to a slightly generous chamber window (with seamless outer framing)
    ctx.beginPath();
    ctx.rect(originX, originY, drawW, drawH);
    ctx.clip();

    ctx.translate(originX + sx * scale, originY + sy * scale);
    ctx.scale(scale, scale);

    if (opts.transition) {
      const { from, to, progress, dir } = opts.transition;
      const u = easeOutCubic(Math.max(0, Math.min(1, progress)));
      const shift = u * WORLD_W * dir;
      ctx.save();
      ctx.translate(-shift, 0);
      this.drawChamber(ctx, from, false, false);
      ctx.restore();

      ctx.save();
      ctx.translate(WORLD_W * dir - shift, 0);
      this.drawChamber(ctx, to, true, false);
      ctx.restore();
    } else {
      this.drawChamber(ctx, state, true, opts.isTitle);
      this.drawParticlesAndTags(ctx);
    }

    // Impact / win flash inside chamber
    if (this.flash > 0.005) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flash;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.globalAlpha = 1;
    }

    // Subtle reversed-controls border tint so player always senses the active rule twist
    if (!opts.transition && state.player.alive && state.player.reversed) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 120, 232, ${0.42 + Math.sin(this.animTime * 7) * 0.16})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(T + 2, T + 2, WORLD_W - T * 2 - 4, WORLD_H - T * 2 - 4);
      ctx.restore();
    }

    ctx.restore();

    // Crisp recessed brass-dark bevel framing the chamber
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(originX, originY, drawW, drawH);
    ctx.restore();
  }

  private drawChamber(
    ctx: CanvasRenderingContext2D,
    state: LevelState,
    isPrimary: boolean,
    isTitle: boolean
  ): void {
    const { level } = state;
    const pal = ACT_PALETTES[level.act];

    // 1. Rich warm backdrop gradient
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, pal.bgTop);
    grad.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // 2. Act-specific architectural silhouette motif
    this.drawBackdropMotif(ctx, pal, level.id, isTitle);

    // 3. Soft diagonal theatrical light shafts
    ctx.save();
    ctx.fillStyle = pal.beamColor;
    for (const bx of [170, 560, 910]) {
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 125, 0);
      ctx.lineTo(bx - 40, WORLD_H);
      ctx.lineTo(bx - 165, WORLD_H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Oversized stenciled stage number (quiet on title so emblem shines!)
    if (!isTitle) {
      ctx.save();
      ctx.fillStyle = pal.stencilColor;
      ctx.font = '900 220px "Archivo Black", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(level.id).padStart(2, '0'), WORLD_W / 2, WORLD_H * 0.49);
      ctx.restore();
    }

    // Optional painted wall glyph hint (e.g. ↑, ⇄)
    if (level.wallGlyph) {
      ctx.save();
      ctx.fillStyle = pal.stencilColor;
      ctx.globalAlpha = 0.85;
      ctx.font = '900 38px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(level.wallGlyph.text, level.wallGlyph.x, level.wallGlyph.y);
      ctx.restore();
    }

    // 5. Ambient floating dust motes / kiln embers
    ctx.save();
    ctx.fillStyle = pal.moteColor;
    for (const m of this.motes) {
      const a = 0.35 + 0.45 * Math.sin(this.animTime * 2 + m.phase);
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 6. Subtle pit danger glow along bottom/top gaps
    const pitGrad = ctx.createLinearGradient(0, WORLD_H - 90, 0, WORLD_H);
    pitGrad.addColorStop(0, 'rgba(20, 4, 2, 0)');
    pitGrad.addColorStop(1, level.act === 5 ? 'rgba(255, 72, 18, 0.42)' : 'rgba(20, 4, 2, 0.38)');
    ctx.fillStyle = pitGrad;
    ctx.fillRect(T, WORLD_H - 90, WORLD_W - T * 2, 90);

    // 7. Faint lingering death '×' marks (primary chamber only)
    if (isPrimary && !isTitle && this.deathMarkLevelId === level.id) {
      ctx.save();
      ctx.lineCap = 'round';
      for (const dm of this.deathMarks) {
        ctx.strokeStyle = `rgba(34, 10, 8, ${dm.alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(dm.x - 6, dm.y - 6);
        ctx.lineTo(dm.x + 6, dm.y + 6);
        ctx.moveTo(dm.x + 6, dm.y - 6);
        ctx.lineTo(dm.x - 6, dm.y + 6);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 8. Saw tracks (behind geometry)
    this.drawSawTracks(ctx, state);

    // 9. Gravity & Reverse Zones
    this.drawZones(ctx, state);

    // 10. Contact drop-shadows cast by solids, active drops & movers
    ctx.save();
    ctx.fillStyle = pal.shadowColor;
    for (const s of level.solids) {
      if (s.x === 0 || s.x + s.w === WORLD_W || s.y === 0) continue;
      ctx.fillRect(s.x + 7, s.y + 8, s.w, s.h);
    }
    for (let i = 0; i < level.drops.length; i++) {
      const rt = state.drops[i];
      if (!rt.active) continue;
      const d = level.drops[i];
      ctx.fillRect(d.x + 7, d.y + 8, d.w, d.h);
    }
    for (let i = 0; i < level.movers.length; i++) {
      const d = level.movers[i];
      const m = state.movers[i];
      ctx.fillRect(m.x + 7, m.y + 8, d.w, d.h);
    }
    ctx.restore();

    // 11. Exit Door & Fake Doors (behind player, on floor)
    for (let i = 0; i < level.fakeDoors.length; i++) {
      const fd = level.fakeDoors[i];
      const rt = state.fakeDoors[i];
      if (rt.triggered && fd.effect === 'vanish') continue;
      this.drawDoor(ctx, fd.x, fd.y, !!fd.inverted, true, false, 0, 0, true, rt.triggered);
    }
    const unlocked = state.keyCount >= level.keys.length;
    this.drawDoor(
      ctx,
      state.door.x,
      state.door.y,
      state.door.inverted,
      unlocked,
      !!level.door.royal,
      state.door.openAnim,
      state.door.unlockFlash,
      false,
      false
    );

    // 12. Portals
    this.drawPortals(ctx, state);

    // 13. Flames (beams behind nozzle caps)
    this.drawFlames(ctx, state);

    // 14. Spikes (drawn before block bevels so hidden/pop-up bases tuck cleanly!)
    for (let i = 0; i < level.spikes.length; i++) {
      const def = level.spikes[i];
      const rt = state.spikes[i];
      if (rt.broken) continue;
      this.drawSpike(ctx, def, rt.x, rt.y, rt.ext, rt.state === 'armed', pal);
    }

    // 15. Movers (with hydraulic piston rods for crushers)
    this.drawMovers(ctx, state, pal);

    // 16. Solid masonry blocks & conveyors
    const pat = this.getBrickPattern(ctx, pal);
    for (const s of level.solids) {
      if (s.conveyor) {
        this.drawConveyor(ctx, s.x, s.y, s.w, s.h, s.conveyor, pal);
      } else {
        this.drawBlock(ctx, s.x, s.y, s.w, s.h, pal, pat, s.kind === 'trim', false);
      }
    }

    // 17. Drop floors & crumbling ledges
    for (let i = 0; i < level.drops.length; i++) {
      const def = level.drops[i];
      const rt = state.drops[i];
      if (rt.state === 'gone') {
        if (def.style === 'crumble' && def.respawn) {
          // Subtle dashed ghost outline showing it will reform
          const frac = 1 - Math.max(0, rt.timer / def.respawn);
          ctx.save();
          ctx.strokeStyle = pal.crumbleEdge;
          ctx.globalAlpha = 0.22 + frac * 0.35;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.strokeRect(def.x + 1, def.y + 1, def.w - 2, def.h - 2);
          ctx.restore();
        } else if (!def.snap && Math.abs(rt.yOffset) < WORLD_H) {
          this.drawBlock(ctx, def.x, def.y + rt.yOffset, def.w, def.h, pal, pat, false, false);
        }
        continue;
      }
      const jx = rt.state === 'shaking' ? Math.sin(this.animTime * 68 + i) * 2.5 : 0;
      const jy = rt.state === 'shaking' ? Math.cos(this.animTime * 54 + i) * 1.2 : 0;
      if (def.style === 'crumble') {
        this.drawCrumble(ctx, def.x + jx, def.y + jy, def.w, def.h, pal, rt.state === 'shaking');
      } else {
        this.drawBlock(
          ctx,
          def.x + jx,
          def.y + jy,
          def.w,
          def.h,
          pal,
          pat,
          false,
          rt.state === 'idle'
        );
      }
    }

    // 18. Tiny pinhole glints for hidden idle pop-up spikes (drawn on top of block lip!)
    for (let i = 0; i < level.spikes.length; i++) {
      const def = level.spikes[i];
      const rt = state.spikes[i];
      if ((def.mode === 'popup' || def.mode === 'cycle') && rt.ext < 0.05) {
        this.drawSpikePinholes(ctx, def);
      }
    }

    // 19. Springs, Cannons, Saws, Keys, Bullets
    this.drawSprings(ctx, state);
    this.drawCannons(ctx, state);
    this.drawSaws(ctx, state, pal);
    this.drawKeys(ctx, state);
    this.drawBullets(ctx, state);

    // 20. The Daredevil!
    if (state.player.alive) {
      this.drawPlayer(ctx, state, isPrimary);
    }

    // 21. Subtle warm inner vignette for crisp theatrical framing
    const vig = ctx.createRadialGradient(
      WORLD_W / 2,
      WORLD_H / 2,
      WORLD_H * 0.42,
      WORLD_W / 2,
      WORLD_H / 2,
      WORLD_W * 0.68
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(18, 6, 4, 0.24)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  private drawBackdropMotif(
    ctx: CanvasRenderingContext2D,
    pal: ActPalette,
    levelId: number,
    isTitle: boolean
  ): void {
    ctx.save();
    ctx.fillStyle = pal.bgAccent;
    ctx.strokeStyle = pal.bgAccent;

    if (pal.motif === 'arches') {
      // Grand sunlit amphitheater arches
      for (let i = 0; i < 4; i++) {
        const ax = 115 + i * 250;
        const aw = 140;
        const ay = 190;
        ctx.beginPath();
        ctx.moveTo(ax, WORLD_H);
        ctx.lineTo(ax, ay + aw / 2);
        ctx.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0);
        ctx.lineTo(ax + aw, WORLD_H);
        ctx.closePath();
        ctx.fill();
      }
      // Subtle horizontal cornice band
      ctx.fillRect(0, 142, WORLD_W, 8);
    } else if (pal.motif === 'gears') {
      // Slowly rotating giant foundry gears
      const drawGear = (cx: number, cy: number, r: number, teeth: number, rot: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
          const a = (i / (teeth * 2)) * Math.PI * 2;
          const rad = i % 2 === 0 ? r : r - 18;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.restore();
      };
      drawGear(240, 260, 130, 12, this.animTime * 0.14);
      drawGear(445, 360, 92, 9, -this.animTime * 0.19);
      drawGear(880, 230, 145, 14, this.animTime * 0.11);
      // Roof truss beam
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 110);
      ctx.lineTo(WORLD_W, 110);
      ctx.stroke();
    } else if (pal.motif === 'vault') {
      // Fluted vault pillars + slow pendulum
      for (let i = 0; i < 5; i++) {
        const px = 120 + i * 220;
        ctx.fillRect(px, 40, 38, WORLD_H - 40);
        ctx.fillRect(px - 10, 65, 58, 14);
      }
      const swing = Math.sin(this.animTime * 0.9) * 0.28;
      ctx.save();
      ctx.translate(WORLD_W / 2, 40);
      ctx.rotate(swing);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 330);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 345, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (pal.motif === 'circus') {
      // Vintage stunt-poster rotating radial sunburst
      ctx.save();
      ctx.translate(WORLD_W / 2, WORLD_H * 0.56);
      ctx.rotate(this.animTime * 0.04);
      const rays = 14;
      for (let i = 0; i < rays; i++) {
        const a0 = (i / rays) * Math.PI * 2;
        const a1 = a0 + Math.PI / rays;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a0) * 850, Math.sin(a0) * 850);
        ctx.lineTo(Math.cos(a1) * 850, Math.sin(a1) * 850);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (pal.motif === 'kiln') {
      // Towering horned-arch obsidian silhouettes
      for (const cx of [260, 560, 860]) {
        ctx.beginPath();
        ctx.moveTo(cx - 85, WORLD_H);
        ctx.lineTo(cx - 85, 220);
        ctx.quadraticCurveTo(cx - 65, 110, cx, 155);
        ctx.quadraticCurveTo(cx + 65, 110, cx + 85, 220);
        ctx.lineTo(cx + 85, WORLD_H);
        ctx.closePath();
        ctx.fill();
      }
      if (levelId === 50 && !isTitle) {
        // Grand royal devil crown silhouette for Stage 50!
        ctx.save();
        ctx.translate(WORLD_W / 2, 165);
        ctx.fillStyle = 'rgba(255, 226, 120, 0.2)';
        ctx.beginPath();
        ctx.moveTo(-72, 26);
        ctx.lineTo(-86, -32);
        ctx.lineTo(-34, -2);
        ctx.lineTo(0, -48);
        ctx.lineTo(34, -2);
        ctx.lineTo(86, -32);
        ctx.lineTo(72, 26);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawBlock(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    pal: ActPalette,
    pat: CanvasPattern | null,
    isTrim: boolean,
    isHiddenDrop: boolean
  ): void {
    ctx.fillStyle = pat ?? pal.blockFill;
    ctx.fillRect(x, y, w, h);

    // Warm sunlit top bevel lip (only if not flush with very top of canvas)
    if (y > 2) {
      ctx.fillStyle = pal.blockTop;
      ctx.fillRect(x, y, w, Math.min(6, h * 0.35));
      ctx.fillStyle = 'rgba(255, 236, 200, 0.16)';
      ctx.fillRect(x, y, w, 1.5);
    }

    // Subtle dark underside rim
    if (y + h < WORLD_H - 2) {
      ctx.fillStyle = pal.blockDark;
      ctx.fillRect(x, y + h - Math.min(5, h * 0.25), w, Math.min(5, h * 0.25));
    }

    if (isHiddenDrop) {
      // Blend flush with neighboring masonry (cover thick vertical neighbor borders on full-height slabs)
      if (h >= 36) {
        ctx.fillStyle = pat ?? pal.blockFill;
        ctx.fillRect(x - 1.5, y + 1, 3, h - 2);
        ctx.fillRect(x + w - 1.5, y + 1, 3, h - 2);
        if (y > 2) {
          ctx.fillStyle = pal.blockTop;
          ctx.fillRect(x - 1.5, y, w + 3, Math.min(6, h * 0.35));
          ctx.fillStyle = 'rgba(255, 236, 200, 0.16)';
          ctx.fillRect(x - 1.5, y, w + 3, 1.5);
        }
      }
      ctx.strokeStyle = pal.blockEdge;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 1, y + 0.5);
      ctx.lineTo(x + w + 1, y + 0.5);
      ctx.moveTo(x - 1, y + h - 0.5);
      ctx.lineTo(x + w + 1, y + h - 0.5);
      ctx.stroke();

      // Whisper-subtle hairline seam tell (fair for eagle eyes, devious at full sprint!)
      ctx.save();
      ctx.strokeStyle = 'rgba(18, 6, 4, 0.36)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(x + 0.5, y + 1);
      ctx.lineTo(x + 0.5, y + Math.min(h, 44));
      ctx.moveTo(x + w - 0.5, y + 1);
      ctx.lineTo(x + w - 0.5, y + Math.min(h, 44));
      ctx.stroke();
      ctx.restore();
    } else {
      // Crisp outline
      ctx.strokeStyle = pal.blockEdge;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }

    // Corner brass rivets on floating trim platforms
    if (isTrim && w >= 36 && h >= 18) {
      ctx.fillStyle = 'rgba(255, 214, 152, 0.32)';
      ctx.beginPath();
      ctx.arc(x + 8, y + h / 2 + 1, 2, 0, Math.PI * 2);
      ctx.arc(x + w - 8, y + h / 2 + 1, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawCrumble(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    pal: ActPalette,
    shaking: boolean
  ): void {
    ctx.fillStyle = pal.crumbleFill;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = shaking ? '#FFE08A' : pal.crumbleEdge;
    ctx.fillRect(x, y, w, 5);
    // Jagged fracture lines
    ctx.strokeStyle = pal.blockEdge;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    const cracks = Math.max(2, Math.floor(w / 28));
    ctx.beginPath();
    for (let i = 1; i <= cracks; i++) {
      const cx = x + (w * i) / (cracks + 1);
      ctx.moveTo(cx, y + 2);
      ctx.lineTo(cx - 4, y + h * 0.48);
      ctx.lineTo(cx + 3, y + h - 3);
    }
    ctx.stroke();
  }

  private drawConveyor(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    speed: number,
    pal: ActPalette
  ): void {
    ctx.save();
    ctx.fillStyle = '#1E1A1A';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#3B302C';
    ctx.fillRect(x + 3, y + 4, w - 6, h - 8);

    // Animated directional chevrons
    ctx.beginPath();
    ctx.rect(x + 6, y + 2, w - 12, h - 4);
    ctx.clip();
    const spacing = 20;
    const dir = speed >= 0 ? 1 : -1;
    const offset = ((this.animTime * speed * 0.65) % spacing + spacing) % spacing;
    ctx.strokeStyle = '#FFD043';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const cy = y + h / 2;
    const ch = Math.min(6, h * 0.28);
    for (let cx = x - spacing + offset; cx < x + w + spacing; cx += spacing) {
      ctx.beginPath();
      ctx.moveTo(cx - dir * 4, cy - ch);
      ctx.lineTo(cx + dir * 3, cy);
      ctx.lineTo(cx - dir * 4, cy + ch);
      ctx.stroke();
    }
    ctx.restore();

    // Brass end rollers
    ctx.fillStyle = '#D99B38';
    ctx.strokeStyle = pal.blockEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    const rr = Math.min(6, h * 0.28);
    for (const rx of [x + rr + 3, x + w - rr - 3]) {
      ctx.beginPath();
      ctx.arc(rx, y + h / 2, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawSpikePinholes(ctx: CanvasRenderingContext2D, def: SpikeDef): void {
    const count = Math.max(1, Math.round(def.len / 20));
    const step = def.len / count;
    ctx.fillStyle = 'rgba(15, 4, 2, 0.55)';
    for (let i = 0; i < count; i++) {
      const mid = (i + 0.5) * step;
      if (def.dir === 'up') ctx.fillRect(def.x + mid - 2.5, def.y, 5, 2.5);
      else if (def.dir === 'down') ctx.fillRect(def.x + mid - 2.5, def.y - 2.5, 5, 2.5);
      else if (def.dir === 'right') ctx.fillRect(def.x - 2.5, def.y + mid - 2.5, 2.5, 5);
      else ctx.fillRect(def.x, def.y + mid - 2.5, 2.5, 5);
    }
  }

  private drawSpike(
    ctx: CanvasRenderingContext2D,
    def: SpikeDef,
    x: number,
    y: number,
    ext: number,
    armed: boolean,
    pal: ActPalette
  ): void {
    if (ext <= 0.02) return;
    const depth = (def.depth ?? 22) * ext;
    const count = Math.max(1, Math.round(def.len / 20));
    const tw = def.len / count;
    const jitter = armed ? Math.sin(this.animTime * 80) * 1.8 : 0;

    ctx.save();
    ctx.translate(x + (def.dir === 'up' || def.dir === 'down' ? jitter : 0), y + (def.dir === 'left' || def.dir === 'right' ? jitter : 0));
    if (def.dir === 'down') {
      ctx.scale(1, -1);
    } else if (def.dir === 'right') {
      ctx.rotate(Math.PI / 2);
    } else if (def.dir === 'left') {
      ctx.rotate(-Math.PI / 2);
      ctx.scale(-1, 1);
    }

    for (let i = 0; i < count; i++) {
      const x0 = i * tw;
      const xm = x0 + tw / 2;
      const x1 = x0 + tw;
      // Dark forged blade body
      ctx.beginPath();
      ctx.moveTo(x0 + 0.8, 1);
      ctx.lineTo(xm, -depth);
      ctx.lineTo(x1 - 0.8, 1);
      ctx.closePath();
      ctx.fillStyle = pal.hazardCore;
      ctx.fill();

      // Gleaming left-side steel/ivory bevel
      ctx.beginPath();
      ctx.moveTo(x0 + 1.4, 0.5);
      ctx.lineTo(xm, -depth);
      ctx.lineTo(xm, 0.5);
      ctx.closePath();
      ctx.fillStyle = pal.hazardEdge;
      ctx.fill();

      // Crisp crimson/gold lethal tip
      if (ext > 0.35) {
        const tipFrac = 0.42;
        ctx.beginPath();
        ctx.moveTo(xm - (tw * 0.5 - 1) * tipFrac, -depth * (1 - tipFrac));
        ctx.lineTo(xm, -depth);
        ctx.lineTo(xm + (tw * 0.5 - 1) * tipFrac, -depth * (1 - tipFrac));
        ctx.closePath();
        ctx.fillStyle = pal.hazardTip;
        ctx.fill();
      }

      // Ink contour
      ctx.beginPath();
      ctx.moveTo(x0 + 0.8, 1);
      ctx.lineTo(xm, -depth);
      ctx.lineTo(x1 - 0.8, 1);
      ctx.strokeStyle = '#140604';
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawMovers(ctx: CanvasRenderingContext2D, state: LevelState, pal: ActPalette): void {
    const { level } = state;
    for (let i = 0; i < level.movers.length; i++) {
      const def = level.movers[i];
      const rt = state.movers[i];
      const jx = rt.state === 'armed' ? Math.sin(this.animTime * 75) * 2 : 0;
      const x = rt.x + jx;
      const y = rt.y;

      // Hydraulic piston rod for vertical crushers
      if (def.style === 'crusher' && def.toY !== def.y) {
        const topAnchor = Math.min(def.y, def.toY);
        const rodW = Math.min(18, def.w * 0.28);
        const rx = x + def.w / 2 - rodW / 2;
        if (y > topAnchor) {
          ctx.fillStyle = '#2B2220';
          ctx.fillRect(rx, topAnchor, rodW, y - topAnchor + 4);
          ctx.fillStyle = 'rgba(255,230,190,0.22)';
          ctx.fillRect(rx + 3, topAnchor, 4, y - topAnchor + 4);
        }
      }

      // Subtle guide track for looping moving platforms
      if (def.mode === 'loop' && def.style === 'platform') {
        ctx.save();
        ctx.strokeStyle = 'rgba(20, 8, 5, 0.28)';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(def.x + def.w / 2, def.y + def.h / 2);
        ctx.lineTo(def.toX + def.w / 2, def.toY + def.h / 2);
        ctx.stroke();
        ctx.restore();
      }

      // Spiked faces first
      if (def.spiked) {
        const mk = (sx: number, sy: number, len: number, dir: Dir): SpikeDef => ({
          x: sx,
          y: sy,
          len,
          dir,
          depth: 16,
          mode: 'static',
        });
        if (def.spiked.top) this.drawSpike(ctx, mk(x, y, def.w, 'up'), x, y, 1, false, pal);
        if (def.spiked.bottom) this.drawSpike(ctx, mk(x, y + def.h, def.w, 'down'), x, y + def.h, 1, false, pal);
        if (def.spiked.left) this.drawSpike(ctx, mk(x, y, def.h, 'left'), x, y, 1, false, pal);
        if (def.spiked.right) this.drawSpike(ctx, mk(x + def.w, y, def.h, 'right'), x + def.w, y, 1, false, pal);
      }

      // Body
      if (def.style === 'crusher' || def.style === 'wall') {
        ctx.fillStyle = '#251715';
        ctx.fillRect(x, y, def.w, def.h);
        // Hazard stripe band
        ctx.save();
        ctx.beginPath();
        if (def.style === 'wall') {
          ctx.rect(x + def.w - 14, y + 4, 10, def.h - 8);
        } else {
          ctx.rect(x + 4, y + def.h - 14, def.w - 8, 10);
        }
        ctx.clip();
        ctx.fillStyle = '#F0A830';
        ctx.fillRect(x, y, def.w, def.h);
        ctx.fillStyle = '#1B0E0C';
        const span = Math.max(def.w, def.h) + 40;
        for (let s = -span; s < span; s += 16) {
          ctx.beginPath();
          ctx.moveTo(x + s, y + def.h);
          ctx.lineTo(x + s + 8, y + def.h);
          ctx.lineTo(x + s + 8 + def.h, y);
          ctx.lineTo(x + s + def.h, y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = '#120605';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + 1, y + 1, def.w - 2, def.h - 2);
        // Rivets
        ctx.fillStyle = '#D69E4E';
        if (def.w >= 32 && def.h >= 32) {
          ctx.fillRect(x + 6, y + 6, 4, 4);
          ctx.fillRect(x + def.w - 10, y + 6, 4, 4);
        }
      } else {
        // Sleek brass-trimmed moving platform
        ctx.fillStyle = '#2E1E19';
        ctx.fillRect(x, y, def.w, def.h);
        ctx.fillStyle = '#E8A83E';
        ctx.fillRect(x, y, def.w, 6);
        ctx.strokeStyle = '#140805';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 0.5, y + 0.5, def.w - 1, def.h - 1);
      }
    }
  }

  private drawSawTracks(ctx: CanvasRenderingContext2D, state: LevelState): void {
    ctx.save();
    for (let i = 0; i < state.level.saws.length; i++) {
      const def = state.level.saws[i];
      const rt = state.saws[i];
      if (def.mode === 'loop' && def.toX !== undefined && def.toY !== undefined) {
        ctx.strokeStyle = 'rgba(24, 10, 6, 0.42)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(def.x, def.y);
        ctx.lineTo(def.toX, def.toY);
        ctx.stroke();
        ctx.fillStyle = '#D69A3C';
        ctx.beginPath();
        ctx.arc(def.x, def.y, 4, 0, Math.PI * 2);
        ctx.arc(def.toX, def.toY, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (def.mode === 'orbit' && def.cx !== undefined && def.cy !== undefined && def.orbitR) {
        ctx.strokeStyle = 'rgba(24, 10, 6, 0.3)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(def.cx, def.cy, def.orbitR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // Arm linking pivot to saw
        ctx.strokeStyle = 'rgba(28, 12, 8, 0.55)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(def.cx, def.cy);
        ctx.lineTo(rt.x, rt.y);
        ctx.stroke();
        ctx.fillStyle = '#24100B';
        ctx.beginPath();
        ctx.arc(def.cx, def.cy, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (def.mode === 'trigger' && !def.hideTrack && def.toX !== undefined && def.toY !== undefined) {
        ctx.strokeStyle = 'rgba(24, 10, 6, 0.25)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(def.x, def.y);
        ctx.lineTo(def.toX, def.toY);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawSaws(ctx: CanvasRenderingContext2D, state: LevelState, pal: ActPalette): void {
    for (let i = 0; i < state.level.saws.length; i++) {
      const def = state.level.saws[i];
      const rt = state.saws[i];
      const r = def.r;
      const teeth = 10;
      ctx.save();
      ctx.translate(rt.x, rt.y);
      ctx.rotate(rt.angle);

      // Serrated blade
      ctx.beginPath();
      for (let t = 0; t < teeth; t++) {
        const a0 = (t / teeth) * Math.PI * 2;
        const a1 = a0 + (Math.PI * 2) / (teeth * 2.4);
        const a2 = a0 + (Math.PI * 2) / (teeth * 1.45);
        const ri = r * 0.72;
        if (t === 0) ctx.moveTo(Math.cos(a0) * ri, Math.sin(a0) * ri);
        else ctx.lineTo(Math.cos(a0) * ri, Math.sin(a0) * ri);
        ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
        ctx.lineTo(Math.cos(a2) * ri, Math.sin(a2) * ri);
      }
      ctx.closePath();
      ctx.fillStyle = '#FFF4E0';
      ctx.fill();
      ctx.strokeStyle = '#180806';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner dark ring
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = '#2B1612';
      ctx.fill();

      // Crimson warning hub
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = pal.hazardTip;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF4E0';
      ctx.fill();
      ctx.restore();
    }
  }

  private drawSprings(ctx: CanvasRenderingContext2D, state: LevelState): void {
    for (let i = 0; i < state.level.springs.length; i++) {
      const def = state.level.springs[i];
      const rt = state.springs[i];
      const bounce = Math.sin(rt.compress * Math.PI) * 9;
      ctx.save();
      const cx = def.x + def.w / 2;
      const cy = def.y + def.h / 2;
      ctx.translate(cx, cy);
      if (def.dir === 'down') ctx.scale(1, -1);
      else if (def.dir === 'right') ctx.rotate(Math.PI / 2);
      else if (def.dir === 'left') ctx.rotate(-Math.PI / 2);

      const w = def.dir === 'up' || def.dir === 'down' ? def.w : def.h;
      const h = 14 + bounce;
      const baseY = 7;
      const topY = baseY - h;

      // Coiled steel zig-zag
      ctx.strokeStyle = '#FFF0D0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w * 0.28, baseY - 2);
      ctx.lineTo(w * 0.28, baseY - h * 0.35);
      ctx.lineTo(-w * 0.28, baseY - h * 0.65);
      ctx.lineTo(w * 0.28, topY + 5);
      ctx.stroke();

      // Base plate
      ctx.fillStyle = '#24100B';
      ctx.fillRect(-w * 0.42, baseY - 3, w * 0.84, 4);

      // Crimson & gold stunt pad cap
      ctx.fillStyle = '#E8322A';
      ctx.strokeStyle = '#1B0805';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-w / 2, topY, w, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD24C';
      ctx.fillRect(-w * 0.28, topY + 2, w * 0.56, 2.5);
      ctx.restore();
    }
  }

  private drawFlames(ctx: CanvasRenderingContext2D, state: LevelState): void {
    for (let i = 0; i < state.level.flames.length; i++) {
      const def = state.level.flames[i];
      const rt = state.flames[i];
      const w = def.width ?? 22;

      ctx.save();
      ctx.translate(def.x, def.y);
      if (def.dir === 'down') ctx.rotate(Math.PI);
      else if (def.dir === 'right') ctx.rotate(Math.PI / 2);
      else if (def.dir === 'left') ctx.rotate(-Math.PI / 2);

      // Warning telegraph line + sputtering pilot glow
      if (rt.state === 'warn') {
        const pulse = 0.45 + 0.55 * Math.sin(this.animTime * 42);
        ctx.strokeStyle = `rgba(255, 190, 60, ${0.35 + pulse * 0.45})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(0, -def.length);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = `rgba(255, 140, 30, ${0.7 + pulse * 0.3})`;
        ctx.beginPath();
        ctx.arc(0, -10, 6 + rt.intensity * 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (rt.state === 'on' || rt.intensity > 0.05) {
        const len = def.length * rt.intensity;
        const flick = Math.sin(this.animTime * 45 + i * 2) * 5;
        // Outer crimson-orange plume
        ctx.fillStyle = 'rgba(235, 58, 20, 0.92)';
        ctx.beginPath();
        ctx.moveTo(-w * 0.48, -4);
        ctx.quadraticCurveTo(-w * 0.65, -len * 0.55, flick * 0.5, -len - Math.abs(flick));
        ctx.quadraticCurveTo(w * 0.65, -len * 0.55, w * 0.48, -4);
        ctx.closePath();
        ctx.fill();

        // Mid golden plume
        ctx.fillStyle = '#FFBE30';
        ctx.beginPath();
        ctx.moveTo(-w * 0.3, -4);
        ctx.quadraticCurveTo(-w * 0.4, -len * 0.5, -flick * 0.3, -len * 0.86);
        ctx.quadraticCurveTo(w * 0.4, -len * 0.5, w * 0.3, -4);
        ctx.closePath();
        ctx.fill();

        // White-hot core
        ctx.fillStyle = '#FFF9E2';
        ctx.beginPath();
        ctx.moveTo(-w * 0.14, -4);
        ctx.lineTo(0, -len * 0.62);
        ctx.lineTo(w * 0.14, -4);
        ctx.closePath();
        ctx.fill();
      } else {
        // Tiny dim pilot ember
        ctx.fillStyle = 'rgba(255, 130, 36, 0.7)';
        ctx.beginPath();
        ctx.arc(0, -6, 2.5 + Math.sin(this.animTime * 10 + i) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Brass nozzle cap
      ctx.fillStyle = '#D49435';
      ctx.strokeStyle = '#1B0A06';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, 2);
      ctx.lineTo(-8, -7);
      ctx.lineTo(8, -7);
      ctx.lineTo(12, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawCannons(ctx: CanvasRenderingContext2D, state: LevelState): void {
    for (let i = 0; i < state.level.cannons.length; i++) {
      const def = state.level.cannons[i];
      const rt = state.cannons[i];
      ctx.save();
      ctx.translate(def.x, def.y);
      if (def.dir === 'left') ctx.rotate(Math.PI);
      else if (def.dir === 'down') ctx.rotate(Math.PI / 2);
      else if (def.dir === 'up') ctx.rotate(-Math.PI / 2);

      const kick = rt.recoil * 5;
      // Barrel
      ctx.fillStyle = '#241310';
      ctx.strokeStyle = '#100504';
      ctx.lineWidth = 2;
      ctx.fillRect(-16 - kick, -10, 20, 20);
      ctx.strokeRect(-16 - kick, -10, 20, 20);
      // Brass muzzle collar
      ctx.fillStyle = '#E0A038';
      ctx.fillRect(0 - kick, -12, 6, 24);
      ctx.strokeRect(0 - kick, -12, 6, 24);

      // Charge telegraph glow
      if (rt.charge > 0.05) {
        ctx.fillStyle = `rgba(255, 190, 60, ${0.4 + rt.charge * 0.6})`;
        ctx.beginPath();
        ctx.arc(6 - kick, 0, 3 + rt.charge * 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawBullets(ctx: CanvasRenderingContext2D, state: LevelState): void {
    for (const b of state.bullets) {
      const ang = Math.atan2(b.vy, b.vx);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      // Comet tail
      ctx.fillStyle = 'rgba(255, 168, 48, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, -b.r * 0.72);
      ctx.lineTo(-b.r * 3.1, 0);
      ctx.lineTo(0, b.r * 0.72);
      ctx.closePath();
      ctx.fill();
      // Glowing crimson-iron orb
      ctx.fillStyle = '#E82920';
      ctx.strokeStyle = '#1A0604';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF4CC';
      ctx.beginPath();
      ctx.arc(2, -2, b.r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawPortals(ctx: CanvasRenderingContext2D, state: LevelState): void {
    for (const po of state.level.portals) {
      const primary = po.color === 0 ? '#FFB830' : '#43EFE0';
      const inner = po.color === 0 ? '#FFF2C2' : '#E2FFFC';
      ctx.save();
      ctx.translate(po.x, po.y);

      // Soft outer halo
      ctx.fillStyle = po.color === 0 ? 'rgba(255, 184, 48, 0.22)' : 'rgba(67, 239, 224, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 27, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dark vortex interior
      ctx.fillStyle = '#1A0B14';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 21, 0, 0, Math.PI * 2);
      ctx.fill();

      // Swirling glowing ring
      ctx.strokeStyle = primary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 22, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating inner spark arcs
      ctx.strokeStyle = inner;
      ctx.lineWidth = 2.2;
      const a = this.animTime * 4.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 15, 0, a, a + 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 15, 0, a + Math.PI, a + Math.PI + 1.9);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawZones(ctx: CanvasRenderingContext2D, state: LevelState): void {
    for (const z of state.level.zones) {
      ctx.save();
      const isGrav = z.kind === 'gravity';
      const isRestore = !isGrav && z.targetReverse === false;
      const baseColor = isGrav
        ? 'rgba(255, 240, 145, 0.22)'
        : isRestore
          ? 'rgba(110, 245, 198, 0.2)'
          : 'rgba(235, 92, 220, 0.24)';
      const strokeColor = isGrav
        ? '#FFF099'
        : isRestore
          ? '#7CFFD0'
          : '#FF78EB';

      ctx.fillStyle = baseColor;
      ctx.fillRect(z.x, z.y, z.w, z.h);

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(z.x + 1, z.y + 1, z.w - 2, z.h - 2);
      ctx.setLineDash([]);

      // Animated crisp glyph inside
      ctx.beginPath();
      ctx.rect(z.x, z.y, z.w, z.h);
      ctx.clip();
      ctx.fillStyle = strokeColor;
      ctx.font = '900 18px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const cx = z.x + z.w / 2;
      if (isGrav) {
        const up = z.targetGrav === -1;
        const sym = z.targetGrav === undefined ? '⇅' : up ? '▲' : '▼';
        const step = 30;
        const off = ((this.animTime * 42 * (up ? -1 : 1)) % step + step) % step;
        for (let y = z.y - step + off; y < z.y + z.h + step; y += step) {
          ctx.fillText(sym, cx, y);
        }
      } else {
        const sym = isRestore ? '✓' : '⇄';
        const cy = z.y + z.h / 2 + Math.sin(this.animTime * 5) * 4;
        ctx.font = '900 22px "Space Grotesk", sans-serif';
        ctx.fillText(sym, cx, cy);
      }
      ctx.restore();
    }
  }

  private drawKeys(ctx: CanvasRenderingContext2D, state: LevelState): void {
    for (let i = 0; i < state.level.keys.length; i++) {
      if (state.keysCollected[i]) continue;
      const k = state.level.keys[i];
      const bob = Math.sin(this.animTime * 4.2 + i) * 4;
      ctx.save();
      ctx.translate(k.x, k.y + bob);

      // Soft golden halo
      ctx.fillStyle = 'rgba(255, 218, 88, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, 19 + Math.sin(this.animTime * 6 + i) * 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(-0.35 + Math.sin(this.animTime * 3 + i) * 0.12);
      ctx.fillStyle = '#FFD447';
      ctx.strokeStyle = '#241005';
      ctx.lineWidth = 2.2;
      // Bow (ring)
      ctx.beginPath();
      ctx.arc(-6, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6E3B0C';
      ctx.beginPath();
      ctx.arc(-6, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Shaft & teeth
      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.rect(0, -2.2, 14, 4.4);
      ctx.rect(7, 2, 3, 5);
      ctx.rect(11.5, 2, 3, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawDoor(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    inverted: boolean,
    unlocked: boolean,
    royal: boolean,
    openAnim: number,
    unlockFlash: number,
    isFake: boolean,
    fakeSprung: boolean
  ): void {
    const r = getDoorRect(x, y, inverted);
    ctx.save();
    ctx.translate(x, y);
    if (inverted) ctx.scale(1, -1);

    const w = DOOR_W;
    const h = DOOR_H;
    const archR = w / 2;

    // Soft rotating golden rays when unlocked (real door glows slightly brighter!)
    if (unlocked) {
      ctx.save();
      ctx.translate(0, -h * 0.52);
      ctx.rotate(this.animTime * 0.55);
      ctx.fillStyle = isFake
        ? 'rgba(255, 200, 160, 0.13)'
        : royal
          ? 'rgba(255, 232, 120, 0.28)'
          : 'rgba(255, 242, 185, 0.2)';
      const rays = royal ? 8 : 6;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.16) * (royal ? 64 : 46), Math.sin(a - 0.16) * (royal ? 64 : 46));
        ctx.lineTo(Math.cos(a + 0.16) * (royal ? 64 : 46), Math.sin(a + 0.16) * (royal ? 64 : 46));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Twin brass devil-horn finials (fake doors subtly droop downward as an observant tell!)
    ctx.fillStyle = royal ? '#FFE05C' : '#E0A43B';
    ctx.strokeStyle = '#1B0905';
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 10, -h + 5);
      if (isFake) {
        ctx.quadraticCurveTo(side * 22, -h + 2, side * 20, -h + 12);
        ctx.lineTo(side * 15, -h + 10);
      } else {
        ctx.quadraticCurveTo(side * 20, -h - 2, side * 16, -h - 10);
        ctx.lineTo(side * 6, -h + 2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Royal crown on Stage 50!
    if (royal) {
      ctx.fillStyle = '#FFD94A';
      ctx.beginPath();
      ctx.moveTo(-12, -h - 2);
      ctx.lineTo(-14, -h - 14);
      ctx.lineTo(-5, -h - 8);
      ctx.lineTo(0, -h - 18);
      ctx.lineTo(5, -h - 8);
      ctx.lineTo(14, -h - 14);
      ctx.lineTo(12, -h - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Outer gilded arch frame
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 4, 0);
    ctx.lineTo(-w / 2 - 4, -h + archR);
    ctx.arc(0, -h + archR, archR + 4, Math.PI, 0);
    ctx.lineTo(w / 2 + 4, 0);
    ctx.closePath();
    ctx.fillStyle = unlocked ? (royal ? '#FFD447' : '#D99B38') : '#5A3A2E';
    ctx.fill();
    ctx.strokeStyle = '#1B0905';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner doorway
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 2, 0);
    ctx.lineTo(-w / 2 + 2, -h + archR);
    ctx.arc(0, -h + archR, archR - 2, Math.PI, 0);
    ctx.lineTo(w / 2 - 2, 0);
    ctx.closePath();
    if (fakeSprung) {
      ctx.fillStyle = '#2A0808';
    } else if (unlocked) {
      const dg = ctx.createLinearGradient(0, -h, 0, 0);
      dg.addColorStop(0, isFake ? '#FFE4CC' : '#FFFFFF');
      dg.addColorStop(1, isFake ? '#F2A97E' : '#FFD45C');
      ctx.fillStyle = dg;
    } else {
      ctx.fillStyle = '#24120E';
    }
    ctx.fill();

    // Subtle hairline crack on fake door
    if (isFake && !fakeSprung) {
      ctx.strokeStyle = 'rgba(120, 20, 14, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, -h + 4);
      ctx.lineTo(1, -h + 15);
      ctx.lineTo(-2, -h + 23);
      ctx.stroke();
    }

    // Locked crossed chains & brass padlock
    if (!unlocked) {
      ctx.strokeStyle = '#C93028';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 1, -10);
      ctx.lineTo(w / 2 - 1, -h + 14);
      ctx.moveTo(w / 2 - 1, -10);
      ctx.lineTo(-w / 2 + 1, -h + 14);
      ctx.stroke();

      ctx.fillStyle = '#FFD043';
      ctx.strokeStyle = '#1B0905';
      ctx.lineWidth = 2;
      ctx.fillRect(-7, -h * 0.48, 14, 12);
      ctx.strokeRect(-7, -h * 0.48, 14, 12);
      ctx.fillStyle = '#1B0905';
      ctx.beginPath();
      ctx.arc(0, -h * 0.48 + 6, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (unlockFlash > 0 || openAnim > 0) {
      ctx.fillStyle = `rgba(255, 250, 220, ${Math.min(0.85, unlockFlash * 0.7 + openAnim * 0.5)})`;
      ctx.fillRect(-r.w / 2, -h, r.w, h);
    }

    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, state: LevelState, isPrimary: boolean): void {
    const p = state.player;
    const cx = p.x + p.w / 2;
    const footY = p.gravDir === 1 ? p.y + p.h : p.y;

    // Grounded contact shadow
    if (p.grounded && !p.won) {
      ctx.fillStyle = 'rgba(20, 6, 4, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, footY, 12, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fluttering crimson stunt scarf (primary chamber)
    if (isPrimary && this.scarfInit && this.scarf.length > 1 && !p.won) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1B0705';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(this.scarf[0].x, this.scarf[0].y);
      for (let i = 1; i < this.scarf.length; i++) ctx.lineTo(this.scarf[i].x, this.scarf[i].y);
      ctx.stroke();

      ctx.strokeStyle = '#E82E26';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, footY);
    if (p.won) {
      const s = Math.max(0.05, 1 - p.winTimer * 4.5);
      ctx.scale(s, s);
    }
    ctx.scale(p.facing * p.scaleX, p.gravDir * p.scaleY);

    const running = p.grounded && Math.abs(p.vx) > 25;
    const stride = running ? Math.sin(p.runTime * 19) : 0;
    const idleBob = !running && p.grounded ? Math.sin(this.animTime * 4.5) * 0.9 : 0;
    const lean = running ? 0.1 : !p.grounded ? (p.vy * p.gravDir < 0 ? 0.08 : -0.05) : 0;
    ctx.rotate(lean);

    // Legs (ivory suit + crimson stunt boots)
    const drawLeg = (hipX: number, swing: number) => {
      ctx.save();
      ctx.translate(hipX, -10 + idleBob);
      ctx.rotate(swing);
      ctx.fillStyle = '#FFF6E6';
      ctx.strokeStyle = '#180705';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-3.2, 0, 6.4, 9.5, 2);
      ctx.fill();
      ctx.stroke();
      // Crimson boot
      ctx.fillStyle = '#D92622';
      ctx.fillRect(-2.6, 5.5, 6.2, 3.8);
      ctx.restore();
    };
    const legSwing = running ? stride * 0.65 : !p.grounded ? 0.42 : 0;
    drawLeg(-3.2, -legSwing);
    drawLeg(3.2, legSwing);

    // Torso (iconic ivory-white daredevil jumpsuit with gold star-chevron & crimson belt)
    ctx.fillStyle = '#FFF6E6';
    ctx.strokeStyle = '#180705';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-7.5, -21 + idleBob, 15, 13, 3.5);
    ctx.fill();
    ctx.stroke();

    // Crimson racing stripe & gold belt buckle
    ctx.fillStyle = '#E82E26';
    ctx.fillRect(-2, -20 + idleBob, 4.5, 11);
    ctx.fillStyle = '#FFD043';
    ctx.fillRect(-6.5, -11.5 + idleBob, 13, 2.6);

    // Swinging front arm
    ctx.save();
    ctx.translate(0, -18 + idleBob);
    ctx.rotate(-legSwing * 0.85);
    ctx.fillStyle = '#FFF6E6';
    ctx.strokeStyle = '#180705';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-2.3, 0, 4.6, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Iconic crimson horned Daredevil helmet!
    ctx.save();
    ctx.translate(0, -26 + idleBob);
    // Back & front swept-back ivory-gold devil horns
    ctx.fillStyle = '#FFE49E';
    ctx.strokeStyle = '#180705';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.quadraticCurveTo(-10, -12, -11, -13);
    ctx.quadraticCurveTo(-5, -12, -1, -7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(2, -6.5);
    ctx.quadraticCurveTo(0, -13, -3, -14.5);
    ctx.quadraticCurveTo(4, -12.5, 6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Helmet dome
    ctx.fillStyle = '#E82E26';
    ctx.beginPath();
    ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp white helmet stripe / highlight
    ctx.fillStyle = 'rgba(255, 248, 230, 0.48)';
    ctx.beginPath();
    ctx.ellipse(-2.6, -4.2, 3.6, 1.7, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // Sharp dark visor + fierce gleaming eye slit
    ctx.fillStyle = '#1A0806';
    ctx.beginPath();
    ctx.roundRect(0.5, -3.2, 8.2, 5.4, 2);
    ctx.fill();
    ctx.fillStyle = '#FFF9E8';
    ctx.beginPath();
    ctx.moveTo(2.4, -1.5);
    ctx.lineTo(7.4, -0.6);
    ctx.lineTo(6.8, 1.0);
    ctx.lineTo(2.2, 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // Floating crisp '⇄' badge above head when controls are reversed
    if (p.reversed && !p.won) {
      const by = p.gravDir === 1 ? p.y - 16 : p.y + p.h + 16;
      ctx.save();
      ctx.translate(cx, by + Math.sin(this.animTime * 8) * 2);
      ctx.fillStyle = '#2B0A28';
      ctx.strokeStyle = '#FF78EB';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-13, -9, 26, 17, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD2FA';
      ctx.font = '900 13px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⇄', 0, 0);
      ctx.restore();
    }
  }

  private drawParticlesAndTags(ctx: CanvasRenderingContext2D): void {
    for (const pt of this.particles) {
      const a = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      if (pt.shape === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3 * a;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.shape === 'circle') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.shape === 'helmet') {
        ctx.fillStyle = '#E82E26';
        ctx.strokeStyle = '#180705';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFE49E';
        ctx.beginPath();
        ctx.moveTo(-4, -6);
        ctx.lineTo(-9, -12);
        ctx.lineTo(-1, -7);
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        const s = pt.size * (0.5 + 0.5 * a);
        ctx.fillRect(-s / 2, -s / 2, s, s);
      }
      ctx.restore();
    }

    for (const tg of this.tags) {
      const a = Math.max(0, Math.min(1, tg.life / tg.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '900 15px "Archivo Black", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1A0704';
      ctx.strokeText(tg.text, tg.x, tg.y);
      ctx.fillStyle = tg.color;
      ctx.fillText(tg.text, tg.x, tg.y);
      ctx.restore();
    }
  }
}
