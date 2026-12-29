import { lv, trig, trigX } from '../levelBuilder';
import type { LevelDef } from '../types';

/**
 * ACT II — RUST FOUNDRY (Levels 11–20)
 * Theme: Buzzsaws, ambush saws, stunt springs, hydraulic pistons, fake doors & moving ferries.
 */
export const ACT2_LEVELS: LevelDef[] = [
  // 11: Patrolling saws + a terrifying floor-skimming ambush saw!
  lv(11, 2, 'SAW HELLO')
    .spawn(2.3, 13)
    .door(25.2, 13)
    .floor([
      [6.2, 3.0],
      [19.2, 2.8],
    ])
    // Vertical saw slicing gap 1
    .saw(7.7, 9.2, 20, 7.7, 13.0, 145, 0)
    // Horizontal patrolling saw on center floor
    .saw(11.0, 12.5, 18, 16.5, 12.5, 155, 0.3)
    // Ambush saw rockets LEFT from the right wall once you cross x=13!
    .ambushSaw(26.2, 12.3, 1.8, 12.3, trigX(12.6, 1.2, { delay: 0.05 }), { r: 17, speed: 340 })
    // Hidden pit before exit
    .drop(19.2, 13, 2.8, 3, { trigger: trigX(18.5, 1.2), delay: 0.04 })
    .popup(23.1, 13, 0.9, trigX(21.8, 1.2, { delay: 0.06 }))
    .build(),

  // 12: Stunt springs with treacherous ceiling spikes & saw-guarded landings
  lv(12, 2, 'BOING TRAP')
    .spawn(2.3, 13)
    .door(25.2, 6.2)
    .floor([[7.0, 20.0]])
    .floor([], 14.6, 7.0, 27.0)
    .spike(7.0, 14.6, 20.0)
    // Spring 1 — straight up hits ceiling spikes! Must steer right onto ledge
    .spring(5.5, 13, { power: 860 })
    .block(4.0, 1, 3.2, 5.2)
    .spike(4.2, 6.2, 2.8, 'down')
    // Ledge 1
    .plat(8.2, 9.4, 3.6, 0.65)
    .popup(10.0, 9.4, 0.8, trig(8.4, 6.5, 1.6, 3.0, { delay: 0.06 }))
    // Spring 2 across saw chasm
    .plat(12.8, 11.4, 2.0, 0.65)
    .spring(13.8, 11.4, { power: 860 })
    .saw(16.2, 6.2, 22, 16.2, 10.2, 140, 0.2)
    // Crumble pad -> Spring 3
    .crumble(17.8, 9.4, 1.8, { delay: 0.28 })
    .plat(20.6, 10.4, 2.0, 0.65)
    .spring(21.6, 10.4, { power: 840 })
    // Exit terrace with cheeky sliding spike
    .plat(22.8, 6.2, 4.2, 0.7)
    .spike(20.4, 1, 2.0, 'down')
    .build(),

  // 13: Four staggered hydraulic spiked pistons + sneaky traps in the pockets
  lv(13, 2, 'PISTON ALLEY')
    .spawn(2.2, 13)
    .door(25.3, 13)
    .floor([[16.2, 2.4]])
    .block(4.5, 1, 19.2, 4.2)
    .crusher(5.2, 5.2, 2.0, 3.0, 10.0, { slamSpeed: 640, returnSpeed: 180, pauseStart: 0.62, phase: 0.0 })
    .crusher(9.0, 5.2, 2.0, 3.0, 10.0, { slamSpeed: 640, returnSpeed: 180, pauseStart: 0.62, phase: 0.65 })
    // Pop-up spike between piston 2 & 3!
    .popup(11.6, 13, 0.8, trigX(10.8, 1.0, { delay: 0.06 }))
    .crusher(13.2, 5.2, 2.0, 3.0, 10.0, { slamSpeed: 660, returnSpeed: 180, pauseStart: 0.62, phase: 1.3 })
    // Drop floor between piston 3 & 4!
    .drop(16.2, 13, 2.4, 3, { trigger: trigX(15.6, 1.0), delay: 0.04 })
    .crusher(19.6, 5.2, 2.2, 3.0, 10.0, { slamSpeed: 680, returnSpeed: 185, pauseStart: 0.65, phase: 0.4 })
    .spike(22.6, 13, 0.9)
    .build(),

  // 14: Twin orbiting saws over tiny stepping stones + runaway door
  lv(14, 2, 'BUZZ RUNNER')
    .spawn(2.2, 11.5)
    .door(25.0, 11.5, {
      moves: [
        {
          trigger: trig(23.0, 8.5, 2.6, 3.2),
          toX: 25.0,
          toY: 6.2,
          mode: 'slide',
          speed: 620,
        },
      ],
    })
    .block(1, 11.5, 2.8, 4.5)
    .block(22.4, 11.5, 4.6, 4.5)
    .floor([], 14.8, 3.8, 22.4)
    .spike(3.8, 14.8, 18.6)
    .crumble(6.2, 11.5, 1.6, { delay: 0.25 })
    .plat(10.2, 11.0, 1.8, 0.6)
    .crumble(14.4, 11.0, 1.6, { delay: 0.25 })
    .plat(18.4, 11.5, 1.8, 0.6)
    // Twin orbiting saws slicing across the stones
    .orbitSaw(9.0, 9.6, 2.2, 2.1, 0.2, 18)
    .orbitSaw(16.8, 9.6, 2.2, -2.2, 1.8, 18)
    // Spring on right dock to chase the door up to its perch (watch the saw!)
    .spring(23.2, 11.5, { power: 880 })
    .plat(23.6, 6.2, 3.4, 0.65)
    .saw(21.4, 7.6, 17, 21.4, 4.8, 125, 0)
    .build(),

  // 15: Spring-chain over a saw pit, grab the high key, drop to the guarded door
  lv(15, 2, 'SPRING LOADED')
    .spawn(2.2, 13)
    .door(25.0, 13)
    .floor([[5.2, 16.0]])
    .floor([], 14.8, 5.2, 21.2)
    .spike(5.2, 14.8, 16.0)
    .spring(4.2, 13, { power: 860 })
    .plat(6.8, 9.0, 2.4, 0.6)
    .spring(8.0, 9.0, { power: 760 })
    .saw(10.6, 5.2, 19, 10.6, 8.8, 145, 0.4)
    .crumble(12.2, 6.8, 2.2, { delay: 0.3 })
    .key(13.3, 5.4)
    .saw(16.0, 5.5, 20, 16.0, 10.2, 160, 1.0)
    .crumble(17.6, 8.6, 2.0, { delay: 0.28 })
    // Lower-right exit with ambush saw triggered on key pickup!
    .ambushSaw(26.2, 12.2, 20.6, 12.2, trig(19.5, 7.0, 3.0, 6.2, { minKeys: 1 }), { r: 17, speed: 300 })
    .spike(22.4, 13, 0.9)
    .build(),

  // 16: Moving ferry across a deadly abyss sliced by saws and falling spikes
  lv(16, 2, 'GUILLOTINE')
    .spawn(2.2, 12)
    .door(25.3, 12)
    .block(1, 12, 3.2, 4)
    .block(23.0, 12, 4.0, 4)
    .floor([], 15.0, 4.2, 23.0)
    .spike(4.2, 15.0, 18.8)
    // Ferry platform
    .mover(5.0, 12.0, 2.8, 0.65, 19.6, 12.0, 130, { pause: 0.45 })
    // Overhead bar with falling spikes + vertical saws
    .block(6.5, 1, 15.0, 3.2)
    .saw(9.2, 7.8, 19, 9.2, 11.4, 135, 0.0)
    .fallSpike(12.4, 4.2, 1.2, trigX(11.6, 1.8, { delay: 0.1 }))
    .saw(15.6, 7.8, 19, 15.6, 11.4, 145, 0.9)
    .fallSpike(18.6, 4.2, 1.2, trigX(17.8, 1.8, { delay: 0.1 }))
    // Sneaky sliding spike on exit dock
    .slideSpike(24.2, 12, 0.75, 23.1, 12, trigX(21.4, 1.2), { speed: 320 })
    .build(),

  // 17: Three doors — two deadly/vanishing decoys, one cheeky real door!
  lv(17, 2, 'FALSE EXIT')
    .spawn(2.3, 13)
    // Decoy 1 on easy lower right (lethal spike trap!)
    .fakeDoor(24.8, 13, 'spike')
    // Decoy 2 on middle platform (vanishes!)
    .fakeDoor(13.8, 9.0, 'vanish')
    // Real door on upper left, hops once to upper right!
    .door(3.2, 5.4, {
      moves: [
        {
          trigger: trig(2.0, 1.2, 4.2, 4.5),
          toX: 24.6,
          toY: 5.4,
          mode: 'teleport',
        },
      ],
    })
    .floor([
      [7.2, 2.6],
      [17.5, 2.6],
    ])
    .drop(7.2, 13, 2.6, 3, { trigger: trigX(6.6, 1.2, { y: 10, h: 3.5 }), delay: 0.05 })
    .spike(12.8, 13, 1.0)
    .spring(15.6, 13, { power: 820 })
    // Mid deck
    .plat(10.2, 9.0, 4.8, 0.6)
    .spring(10.9, 9.0, { power: 800 })
    // Upper deck spanning left to right with saws & crumbles
    .plat(1.2, 5.4, 4.6, 0.65)
    .crumble(7.6, 5.4, 1.8, { delay: 0.25 })
    .plat(12.2, 5.4, 4.2, 0.65)
    .saw(14.0, 4.8, 17, 14.0, 2.2, 135, 0.2)
    .crumble(18.4, 5.4, 1.8, { delay: 0.25 })
    .plat(22.2, 5.4, 4.8, 0.65)
    .popup(22.8, 5.4, 0.8, trig(20.6, 2.5, 1.8, 3.2, { minDoorMoves: 1, delay: 0.05 }))
    .build(),

  // 18: Rapid-fire foundry pinball — springs, spiked baffles & sweeping saw
  lv(18, 2, 'PINBALL')
    .spawn(2.2, 13)
    .door(25.2, 13)
    .floor([
      [6.0, 3.4],
      [18.2, 3.4],
    ])
    .spring(4.8, 13, { power: 820 })
    // Tall spiked pillar 1
    .block(7.2, 8.8, 1.0, 7.2)
    .spike(7.2, 8.8, 1.0, 'up', 18)
    // Mid deck with sweeping saw & sliding spike
    .saw(10.2, 12.4, 18, 17.2, 12.4, 185, 0.1)
    .block(11.0, 1, 5.6, 7.6)
    .spike(11.4, 8.6, 4.8, 'down', 20)
    .popup(13.4, 13, 0.9, trigX(12.2, 1.2, { delay: 0.07 }))
    // Spring 2 over pillar 2
    .spring(17.2, 13, { power: 830 })
    .block(19.4, 8.8, 1.0, 7.2)
    .spike(19.4, 8.8, 1.0, 'up', 18)
    .spike(18.0, 1, 3.6, 'down')
    // Final ambush saw on exit
    .slideSpike(23.6, 13, 0.9, 22.1, 13, trigX(20.8, 1.2), { speed: 360 })
    .build(),

  // 19: Two-key foundry — left & right wings + triggered center ambush!
  lv(19, 2, 'KEY & CHAIN')
    .spawn(12.4, 13)
    .door(14.0, 5.2)
    .floor([
      [5.8, 2.6],
      [19.6, 2.6],
    ])
    // Left wing -> Key 1
    .spike(9.8, 13, 1.0)
    .saw(7.1, 9.6, 18, 7.1, 12.8, 140, 0)
    .key(2.8, 11.8)
    .popup(4.2, 13, 0.9, trig(2.0, 10, 2.0, 3.2, { delay: 0.12 }))
    // Right wing -> Key 2
    .spike(17.2, 13, 1.0)
    .saw(20.9, 9.6, 18, 20.9, 12.8, 140, 0.7)
    .key(25.2, 11.8)
    .popup(22.9, 13, 0.9, trig(24.0, 10, 2.0, 3.2, { delay: 0.12 }))
    // Center ascent to locked door
    .spring(14.0, 13, { power: 830 })
    .plat(10.0, 8.8, 2.4, 0.6)
    .plat(15.6, 8.8, 2.4, 0.6)
    .spring(11.2, 8.8, { power: 760 })
    .spring(16.8, 8.8, { power: 760 })
    .plat(11.8, 5.2, 4.4, 0.65)
    // Once both keys are collected, patrolling ambush saw dashes across the lower floor!
    .ambushSaw(1.5, 12.3, 26.3, 12.3, { minKeys: 2, delay: 0.28 }, { r: 16, speed: 290 })
    .saw(11.6, 3.2, 16, 16.4, 3.2, 135, 0)
    .build(),

  // 20: ACT II FINALE — Chasing wall through springs, saws, crumbles & a crusher!
  lv(20, 2, 'MEAT GRINDER')
    .spawn(2.5, 13)
    .door(25.2, 9.0)
    .floor([
      [6.4, 3.2],
      [13.4, 3.2],
      [20.2, 6.8],
    ])
    .chaseWall(trigX(3.5, 1.2), 124, 24.8, 1, 13)
    .spring(5.4, 13, { power: 780 })
    .saw(8.0, 10.6, 19)
    // Mid platform with crusher
    .block(9.8, 1, 3.4, 4.4)
    .crusher(10.6, 5.4, 1.8, 3.0, 10.0, { slamSpeed: 580, returnSpeed: 210, pauseStart: 0.78, pauseEnd: 0.2, phase: 0.3 })
    // Crumble hop over gap 2
    .crumble(14.3, 12.2, 1.4, { delay: 0.22 })
    .popup(17.6, 13, 0.85, trigX(16.4, 1.1, { delay: 0.05 }))
    // Spring up to exit dock past vertical saw
    .spring(19.3, 13, { power: 860 })
    .saw(21.6, 6.6, 18, 21.6, 10.8, 150, 0.2)
    .block(23.2, 9.0, 3.8, 7.0)
    .build(),
];
