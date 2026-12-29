import { lv, trig, trigX } from '../levelBuilder';
import type { LevelDef } from '../types';

/**
 * ACT I — SUNBAKED STAGE (Levels 01–10)
 * Theme: Deception, pitfalls, sliding spikes, falling stalactites, runaway doors & crushers.
 */
export const ACT1_LEVELS: LevelDef[] = [
  // 01: Deceptively clean opening — every assumption betrays you!
  lv(1, 1, 'TRUST FALL')
    .spawn(2.5, 13)
    .door(24.8, 13)
    .floor([
      [6.2, 3.0],
      [19.2, 2.8],
    ])
    // Hidden pit 1 opens right as you sprint in
    .drop(6.2, 13, 3.0, 3, { trigger: trigX(5.6, 1.5), delay: 0.04 })
    // Visible spike that sneaks RIGHT into your landing zone when you jump toward it
    .slideSpike(11.6, 13, 1.0, 14.0, 13, trigX(10.1, 1.4), { speed: 430 })
    // Hidden pop-up spike right after the middle
    .popup(16.8, 13, 1.0, trigX(15.7, 1.3, { delay: 0.05 }))
    // Hidden pit 2 right before the door
    .drop(19.2, 13, 2.8, 3, { trigger: trigX(18.6, 1.4), delay: 0.03 })
    // Sneaky final spike peeking just past pit 2 if you overshoot
    .popup(22.9, 13, 0.9, trigX(21.4, 1.2, { delay: 0.07 }))
    .build(),

  // 02: Stepped corridor where spikes slide both ways + falling spike ambush
  lv(2, 1, 'SLIDE RULE')
    .spawn(2.3, 13)
    .door(25.2, 11)
    .floor([[18.5, 3.0]])
    .block(21.5, 11, 5.5, 2)
    // First spike lunges LEFT toward you
    .slideSpike(7.5, 13, 1.0, 5.2, 13, trigX(4.4, 1.0), { speed: 390 })
    // Small middle step
    .block(10.2, 11.4, 2.2, 1.6)
    .spike(12.4, 13, 1.0)
    // Second spike slides RIGHT into landing spot
    .slideSpike(14.0, 13, 1.0, 16.4, 13, trigX(12.2, 1.2), { speed: 440 })
    // Falling ceiling spike over the step-down
    .block(14.5, 1, 3.5, 5.5)
    .fallSpike(15.4, 6.5, 1.2, trigX(14.8, 1.8, { delay: 0.08 }))
    // Collapsing bridge before stepped exit
    .drop(18.5, 13, 3.0, 3, { trigger: trigX(18.0, 1.2), delay: 0.04 })
    .plat(19.2, 11.4, 1.2, 0.55)
    // Surprise pop-up on the exit terrace
    .popup(23.0, 11, 1.0, trigX(21.6, 1.3, { delay: 0.06 }))
    .build(),

  // 03: Reach the door — it teleports all the way back across a newly armed room!
  lv(3, 1, 'DOOR SHY')
    .spawn(2.4, 13)
    .door(24.8, 13, {
      moves: [
        {
          trigger: trig(22.6, 10, 3.0, 3.2),
          toX: 2.8,
          toY: 9.2,
          mode: 'teleport',
        },
      ],
    })
    .floor([
      [8.0, 2.8],
      [15.8, 2.8],
    ])
    .drop(8.0, 13, 2.8, 3, { trigger: trigX(7.4, 1.2), delay: 0.04 })
    .spike(12.8, 13, 1.0)
    .popup(20.4, 13, 1.0, trigX(19.2, 1.2, { delay: 0.05 }))
    // Upper return ledge (left)
    .plat(1.2, 9.2, 3.4, 0.65)
    .plat(5.6, 11.1, 1.6, 0.55)
    // Return-trip traps armed ONLY after the door runs away!
    .popup(11.3, 13, 0.9, trigX(12.0, 1.8, { minDoorMoves: 1, delay: 0.05 }))
    .popup(14.3, 13, 0.9, trigX(15.0, 1.6, { minDoorMoves: 1, delay: 0.05 }))
    .block(18.0, 1, 3.0, 4.5)
    .fallSpike(19.0, 5.5, 1.2, trigX(18.6, 1.8, { minDoorMoves: 1, delay: 0.06 }))
    .popup(6.0, 13, 1.0, trigX(6.8, 1.4, { minDoorMoves: 1, delay: 0.06 }))
    .build(),

  // 04: Almost the entire hall is fake floor with razor-thin safe islands
  lv(4, 1, 'FALSE FLOOR')
    .spawn(2.2, 13)
    .door(25.3, 13)
    .floor([
      [4.5, 3.1],
      [9.2, 3.2],
      [14.0, 3.2],
      [18.8, 3.3],
    ])
    .drop(4.5, 13, 3.1, 3, { trigger: trigX(4.0, 1.2), delay: 0.04 })
    .drop(9.2, 13, 3.2, 3, { trigger: trigX(8.6, 1.2), delay: 0.04 })
    .drop(14.0, 13, 3.2, 3, { trigger: trigX(13.4, 1.2), delay: 0.04 })
    .drop(18.8, 13, 3.3, 3, { trigger: trigX(18.2, 1.2), delay: 0.04 })
    // Falling spikes punish lingering on the tiny islands!
    .block(7.0, 1, 12.2, 4.2)
    .fallSpike(7.9, 5.2, 1.0, trigX(7.5, 1.6, { delay: 0.14 }))
    .fallSpike(12.7, 5.2, 1.0, trigX(12.3, 1.6, { delay: 0.12 }))
    .fallSpike(17.5, 5.2, 1.0, trigX(17.1, 1.6, { delay: 0.12 }))
    // Low spiked baffle over gap 3 breaks blind rhythmic bunny-hopping!
    .block(15.2, 5.2, 0.8, 4.6)
    .spike(15.2, 9.8, 0.8, 'down', 20)
    // Final island sliding spike
    .slideSpike(23.8, 13, 0.8, 22.4, 13, trigX(21.2, 1.1), { speed: 360 })
    .build(),

  // 05: Tight low-ceiling short-hop precision corridor
  lv(5, 1, 'HEADROOM')
    .spawn(2.3, 13)
    .door(25.2, 13)
    .floor([[19.6, 2.5]])
    // Low heavy ceiling slab leaving 3.1 tiles of height (jump too high = impaled!)
    .block(4.8, 1, 18.2, 8.8)
    .spike(6.2, 13, 1.0)
    .spike(5.8, 9.8, 2.0, 'down', 20)
    .spike(10.0, 13, 1.0)
    .spike(9.6, 9.8, 2.0, 'down', 20)
    // Pop-up between pairs
    .popup(13.4, 13, 1.0, trigX(12.2, 1.2, { delay: 0.06 }))
    .spike(13.0, 9.8, 2.0, 'down', 20)
    // Falling spike right in the breather
    .fallSpike(16.6, 9.8, 1.0, trigX(15.6, 1.4, { delay: 0.12 }), { depth: 20 })
    .spike(17.8, 13, 0.9)
    // Dropping floor under ceiling spikes
    .drop(19.6, 13, 2.5, 3, { trigger: trigX(19.0, 1.2), delay: 0.04 })
    .spike(20.0, 9.8, 1.8, 'down', 18)
    .build(),

  // 06: Crumbling ledges suspended over a full-room spike bed
  lv(6, 1, 'DROP ZONE')
    .spawn(2.3, 10)
    .door(25.3, 10)
    .block(1, 10, 3.0, 6)
    .block(23.8, 10, 3.2, 6)
    .floor([], 14.5, 4, 23.8)
    .spike(4.0, 14.5, 19.8)
    // Crumbling stepping stones (tight timing + rising/falling rhythm)
    .crumble(6.5, 10.6, 1.6, { delay: 0.24 })
    .crumble(10.6, 9.4, 1.6, { delay: 0.22 })
    .crumble(14.8, 10.4, 1.6, { delay: 0.22 })
    .crumble(19.0, 9.2, 1.6, { delay: 0.2 })
    // Ceiling ambushes on ledges 2 and 4
    .block(9.5, 1, 11.5, 3.0)
    .fallSpike(10.9, 4.0, 1.0, trigX(10.2, 2.0, { delay: 0.12 }))
    .fallSpike(19.3, 4.0, 1.0, trigX(18.5, 2.0, { delay: 0.1 }))
    // Mid-air spike barrier forcing clean low arc between 2 and 3
    .block(13.1, 4.0, 0.8, 2.9)
    .spike(13.1, 6.9, 0.8, 'down', 20)
    // Sneaky pop-up on the exit dock edge
    .popup(24.0, 10, 0.75, trigX(21.6, 1.5, { delay: 0.05 }))
    .build(),

  // 07: Key bait-and-switch — grab the key, door vaults up to the upper terrace!
  lv(7, 1, 'BAIT & SWITCH')
    .spawn(2.3, 13)
    .door(24.5, 13, {
      moves: [
        {
          trigger: { minKeys: 1 },
          toX: 4.0,
          toY: 7.2,
          mode: 'slide',
          speed: 780,
        },
      ],
    })
    .floor([
      [6.5, 2.8],
      [14.5, 3.0],
    ])
    .drop(6.5, 13, 2.8, 3, { trigger: trigX(6.0, 1.2), delay: 0.05 })
    .spike(11.4, 13, 1.0)
    .drop(14.5, 13, 3.0, 3, { onStep: true, delay: 0.12 })
    .key(20.5, 11.8)
    // Pop-up right after grabbing key
    .popup(18.5, 13, 1.0, { minKeys: 1, delay: 0.15 })
    // Climb steps on the right to the upper terrace
    .plat(23.2, 11.1, 2.4, 0.6)
    .plat(20.2, 9.2, 2.2, 0.6)
    .crumble(16.0, 8.0, 1.8, { delay: 0.25 })
    .plat(10.0, 7.2, 4.0, 0.65)
    .slideSpike(11.0, 7.2, 0.9, 12.6, 7.2, trig(12.8, 4, 2.2, 3.5), { speed: 340 })
    .crumble(7.0, 7.6, 1.5, { delay: 0.24 })
    .plat(1.5, 7.2, 4.0, 0.65)
    // Falling spike guarding upper terrace entry
    .fallSpike(11.5, 1, 1.0, trig(10.8, 3.5, 2.0, 4.0, { delay: 0.1 }))
    .build(),

  // 08: Slamming hydraulic crushers + sneaky drop floor in the "safe" middle
  lv(8, 1, 'CRUSH HOUR')
    .spawn(2.3, 13)
    .door(25.2, 13)
    .floor([[12.8, 2.8]])
    .block(5.0, 1, 18.0, 4.0)
    // Crusher 1
    .crusher(6.0, 5.0, 2.2, 3.2, 9.8, { slamSpeed: 620, returnSpeed: 165, pauseStart: 0.68, pauseEnd: 0.26, phase: 0.1 })
    // Spike between crusher 1 and 2
    .spike(9.2, 13, 0.9)
    // Crusher 2 (offset phase)
    .crusher(10.6, 5.0, 1.8, 3.2, 9.8, { slamSpeed: 640, returnSpeed: 170, pauseStart: 0.65, pauseEnd: 0.25, phase: 0.95 })
    // "Safe" middle drops out!
    .drop(12.8, 13, 2.8, 3, { trigger: trigX(12.3, 1.1), delay: 0.05 })
    // Pop-up right after landing
    .popup(16.6, 13, 0.9, trigX(15.6, 1.1, { delay: 0.06 }))
    // Crusher 3 (fast!)
    .crusher(18.6, 5.0, 2.4, 3.2, 9.8, { slamSpeed: 660, returnSpeed: 175, pauseStart: 0.68, pauseEnd: 0.25, phase: 0.45 })
    // Sneaky sliding spike before door
    .slideSpike(23.2, 13, 0.9, 21.8, 13, trigX(20.8, 1.0), { speed: 340 })
    .build(),

  // 09: Two-tier gauntlet — right along bottom, climb, sprint left along top!
  lv(9, 1, 'DOUBLE CROSS')
    .spawn(2.3, 13)
    .door(3.0, 6.8, {
      moves: [
        {
          trigger: trig(2.0, 1.5, 4.2, 5.5),
          toX: 8.6,
          toY: 6.8,
          mode: 'teleport',
        },
      ],
    })
    .floor([
      [7.0, 2.8],
      [16.0, 2.8],
    ])
    .drop(7.0, 13, 2.8, 3, { trigger: trigX(6.4, 1.2, { y: 9.5, h: 4 }), delay: 0.04 })
    .slideSpike(11.8, 13, 1.0, 13.8, 13, trig(10.4, 10, 1.4, 3.2), { speed: 420 })
    .popup(20.5, 13, 1.0, trig(19.3, 10, 1.3, 3.2, { delay: 0.05 }))
    // Right-side ascent
    .plat(23.6, 11.0, 2.6, 0.6)
    .crumble(20.6, 9.0, 1.8, { delay: 0.28 })
    .plat(23.4, 7.0, 2.8, 0.65)
    // Upper deck heading LEFT
    .plat(16.8, 6.8, 4.2, 0.65)
    .spike(18.5, 6.8, 1.0)
    .fallSpike(17.2, 1, 1.0, trig(16.6, 2, 1.8, 5.0, { delay: 0.1 }))
    .crumble(13.0, 6.8, 1.6, { delay: 0.24 })
    .plat(7.2, 6.8, 3.6, 0.65)
    .popup(9.6, 6.8, 0.8, trig(10.0, 3.5, 1.4, 3.5, { delay: 0.06 }))
    .plat(1.2, 6.8, 4.0, 0.65)
    // Falling spike triggers when chasing the teleported door back right
    .fallSpike(6.0, 1, 1.0, trig(4.6, 3.0, 2.0, 4.0, { minDoorMoves: 1, delay: 0.08 }))
    .build(),

  // 10: ACT I FINALE — Relentless spiked wall chase with zero hesitation!
  lv(10, 1, 'THE CHASE')
    .spawn(2.6, 13)
    .door(24.0, 13, {
      moves: [
        {
          trigger: trigX(21.4, 3.6),
          toX: 25.4,
          toY: 10.8,
          mode: 'slide',
          speed: 620,
        },
      ],
    })
    .floor([
      [6.2, 2.8],
      [13.4, 3.0],
      [19.2, 2.4],
    ])
    .chaseWall(trigX(3.5, 1.2), 118, 25.0, 1, 12)
    // Drop floor 1
    .drop(6.2, 13, 2.8, 3, { trigger: trigX(5.6, 1.2), delay: 0.05 })
    // Spike + low baffle
    .spike(10.8, 13, 1.0)
    .block(9.8, 1, 3.0, 8.2)
    .spike(10.4, 9.2, 1.8, 'down', 20)
    // Crumble helper over gap 2 (still fast!)
    .crumble(14.3, 12.2, 1.3, { delay: 0.22 })
    // Pop-up spike on mid-right island
    .popup(17.5, 13, 0.9, trigX(16.3, 1.2, { delay: 0.05 }))
    // Drop floor 2
    .drop(19.2, 13, 2.4, 3, { trigger: trigX(18.6, 1.2), delay: 0.04 })
    // Elevated final door step
    .plat(23.8, 10.8, 3.0, 0.65)
    .build(),
];
