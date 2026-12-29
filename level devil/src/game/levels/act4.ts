import { lv, trig, trigX } from '../levelBuilder';
import type { LevelDef } from '../types';

/**
 * ACT IV — CRIMSON CIRCUS (Levels 31–40)
 * Theme: Reverse-control gates, devil cannons, paired warp portals & devious mind games.
 */
export const ACT4_LEVELS: LevelDef[] = [
  // 31: Reverse-controls debut — left is right, right is left, trust nothing!
  lv(31, 4, 'MIRROR MIND')
    .spawn(2.3, 13)
    .door(25.2, 13)
    .floor([
      [8.2, 2.8],
      [16.2, 3.0],
    ])
    // Enter reversed zone!
    .revZone(5.0, 8.8, 1.0, 4.2, true)
    .glyph(5.5, 7.6, '⇄')
    .drop(8.2, 13, 2.8, 3, { trigger: trigX(7.5, 1.2), delay: 0.05 })
    .slideSpike(12.8, 13, 0.95, 14.4, 13, trigX(11.4, 1.2), { speed: 390 })
    // Un-reverse right before a sneaky pop-up spike (brain snap!)
    .revZone(20.4, 8.8, 1.0, 4.2, false)
    .popup(22.6, 13, 0.95, trigX(21.2, 1.2, { delay: 0.06 }))
    .block(12.0, 1, 3.5, 5.2)
    .fallSpike(13.2, 6.2, 1.0, trigX(12.4, 1.6, { delay: 0.12 }))
    .build(),

  // 32: Rhythmic devil cannons firing across narrow stepping pillars
  lv(32, 4, 'CANNONBALL')
    .spawn(2.2, 13)
    .door(25.2, 13)
    .floor([
      [4.6, 2.6],
      [9.4, 2.8],
      [14.4, 2.8],
      [19.4, 2.6],
    ])
    // Sneaky drop floor hiding gap 2
    .drop(9.4, 13, 2.8, 3, { trigger: trigX(8.8, 1.2), delay: 0.04 })
    // Dual right-wall cannons at jump & head height (staggered)
    .cannon(27, 12.1, 'left', 1.65, 290, 0.3)
    .cannon(27, 9.6, 'left', 2.1, 260, 1.1)
    // Shield block? No, a low saw in gap 3!
    .saw(15.8, 10.2, 17, 15.8, 13.0, 135, 0.2)
    .popup(18.0, 13, 0.8, trigX(16.8, 1.1, { delay: 0.06 }))
    .spike(22.8, 13, 0.8)
    .build(),

  // 33: Paired stunt warp portals across walled-off chambers!
  lv(33, 4, 'WARP RING')
    .spawn(2.2, 13)
    .door(22.2, 5.8, {
      moves: [
        {
          trigger: trig(20.6, 2.5, 3.2, 3.5),
          toX: 16.0,
          toY: 5.8,
          mode: 'slide',
          speed: 580,
        },
      ],
    })
    // Lower chamber
    .floor([[6.0, 2.8], [13.2, 13.8]])
    .saw(7.4, 9.8, 18, 7.4, 13.0, 140, 0)
    .spike(10.0, 13, 0.9)
    // Portal pair 0: lower-mid -> upper-left
    .portalPair(12.2, 11.8, 2.6, 4.4, 0, { bExitVx: 0, bExitVy: 0 })
    // Upper-left chamber (key + crumbling bridge)
    .plat(1.0, 6.2, 3.4, 0.7)
    .crumble(6.4, 6.2, 1.8, { delay: 0.25 })
    .plat(10.0, 6.2, 3.2, 0.7)
    .key(7.3, 4.8)
    .saw(9.0, 3.2, 16, 9.0, 6.0, 130, 0.3)
    // Solid dividing wall splitting upper-left & upper-right
    .block(13.2, 1, 1.0, 15)
    // Portal pair 1: upper-left end -> lower-right
    .portalPair(12.2, 4.8, 15.8, 11.6, 1, { bExitVx: 0, bExitVy: 0 })
    // Lower-right -> spring up to upper-right exit
    .block(14.2, 13, 12.8, 3)
    .cannon(27, 12.1, 'left', 1.7, 270, 0.4)
    .spike(19.2, 13, 1.0)
    .spring(25.2, 13, { power: 970 })
    .plat(14.2, 5.8, 9.4, 0.7)
    .popup(19.2, 5.8, 0.9, trig(20.2, 2.5, 1.8, 3.4, { minDoorMoves: 1, delay: 0.05 }))
    .build(),

  // 34: Reversed controls over crumbling ledges, a spring & a flame jet!
  lv(34, 4, 'BACKWARDS')
    .spawn(2.2, 12.5)
    .door(25.0, 9.0, {
      moves: [
        {
          trigger: trig(23.0, 6.0, 2.2, 3.2),
          toX: 25.2,
          toY: 13.0,
          mode: 'teleport',
        },
      ],
    })
    .block(1, 12.5, 3.6, 3.5)
    .floor([], 14.8, 4.6, 21.8)
    .spike(4.6, 14.8, 17.2)
    .revZone(3.6, 8.8, 0.9, 3.7, true)
    .crumble(6.8, 12.0, 1.8, { delay: 0.28 })
    .crumble(11.0, 11.2, 1.8, { delay: 0.26 })
    .plat(15.0, 12.0, 3.4, 0.65)
    .flame(16.2, 12.0, 'up', 4.4, 2.0, 0.78, 0.2)
    .spring(17.7, 12.0, { power: 820 })
    // Upper exit perch + lower real landing after door hops down!
    .plat(21.8, 9.0, 5.2, 0.65)
    .block(21.8, 13.0, 5.2, 3.0)
    .revZone(21.8, 5.5, 0.9, 3.5, false)
    .spike(22.6, 13.0, 0.85)
    .build(),

  // 35: Dual opposing cannons in a conveyor & spike 2-key arena
  lv(35, 4, 'CROSSFIRE')
    .spawn(14.0, 9.2)
    .door(14.0, 5.0)
    .plat(11.0, 9.2, 6.0, 0.65)
    .floor([
      [6.2, 2.2],
      [19.6, 2.2],
    ])
    // Opposing wall cannons sweeping the lower floor & mid tier
    .cannon(1, 12.1, 'right', 1.9, 275, 0.2)
    .cannon(27, 12.1, 'left', 1.9, 275, 1.15)
    .cannon(1, 8.1, 'right', 2.3, 250, 0.9)
    // Conveyors in center
    .conveyor(10.2, 12.25, 3.2, -115, 0.75)
    .conveyor(14.6, 12.25, 3.2, 115, 0.75)
    .spike(13.6, 13, 0.8)
    // Keys on left & right flanks
    .key(2.8, 11.8)
    .key(25.2, 11.8)
    .popup(4.2, 13, 0.8, trig(2.0, 10, 1.8, 3.2, { delay: 0.1 }))
    .popup(23.0, 13, 0.8, trig(24.2, 10, 1.8, 3.2, { delay: 0.1 }))
    // Unobstructed flanking springs back up to mid deck & upper door!
    .spring(9.2, 13, { power: 840 })
    .spring(18.8, 13, { power: 840 })
    .spring(11.6, 9.2, { power: 810 })
    .spring(16.4, 9.2, { power: 810 })
    .plat(12.5, 5.0, 3.0, 0.65)
    .build(),

  // 36: Two portal pairs, a decoy door, and a crusher behind a locked bulkhead
  lv(36, 4, 'PORTAL TRAP')
    .spawn(2.2, 13)
    .door(24.8, 13)
    .fakeDoor(12.2, 13, 'spike')
    .floor([[5.6, 2.8]])
    .drop(5.6, 13, 2.8, 3, { trigger: trigX(5.0, 1.2, { y: 9.5, h: 4 }), delay: 0.04 })
    // Bulkhead blocking right half
    .block(14.2, 1, 1.0, 12)
    // Left spring up to Portal A (skipping the decoy door!)
    .spring(9.6, 13, { power: 880 })
    .plat(2.0, 7.6, 5.6, 0.65)
    .saw(5.0, 7.0, 17, 5.0, 3.8, 135, 0.2)
    .portalPair(3.0, 6.2, 16.8, 3.6, 0, { bExitVx: 0, bExitVy: 0 })
    // Right upper deck -> key -> Portal B -> right lower crusher -> exit!
    .plat(15.2, 5.6, 11.8, 0.7)
    .spike(19.6, 5.6, 1.0)
    .key(22.2, 4.2)
    .portalPair(25.2, 4.2, 16.6, 11.6, 1, { bExitVx: 0, bExitVy: 0 })
    .crusher(19.2, 6.3, 2.2, 2.8, 10.2, { slamSpeed: 640, returnSpeed: 185, pauseStart: 0.68, phase: 0.2 })
    .popup(22.6, 13, 0.85, trig(21.4, 9.5, 1.3, 3.6, { delay: 0.05 }))
    .build(),

  // 37: Reverse Controls + Gravity Flip combined!
  lv(37, 4, 'BRAIN TWIST', { ceilingGaps: [[13.2, 2.6]] })
    .spawn(2.2, 13)
    .door(25.2, 13)
    .floor([[6.0, 2.6], [11.2, 10.2]])
    .floor([], 14.8, 11.2, 21.4)
    .spike(11.2, 14.8, 10.2)
    // Reverse controls right away!
    .revZone(4.2, 9.2, 0.9, 3.8, true)
    .drop(6.0, 13, 2.6, 3, { trigger: trigX(5.4, 1.2, { y: 9.5, h: 4 }), delay: 0.04 })
    // Flip to ceiling (still reversed!)
    .gravZone(9.6, 9.6, 1.2, 3.4, -1)
    .key(12.2, 2.2)
    // Ceiling drop-floor, saw & spike while reversed & inverted!
    .drop(13.2, 0, 2.6, 1, { trigger: trigX(12.6, 1.2), delay: 0.04, fallDir: -1 })
    .saw(14.5, 3.2, 16, 14.5, 6.4, 135, 0.2)
    .spike(17.4, 1, 0.95, 'down')
    // Un-reverse + flip down
    .revZone(19.8, 1.0, 0.9, 3.4, false)
    .gravZone(21.2, 1.0, 1.2, 3.4, 1)
    // Final flame jet before door
    .flame(23.2, 13, 'up', 4.6, 2.0, 0.78, 0.3)
    .build(),

  // 38: Moving ferry under cannon fire & twin orbiting saws!
  lv(38, 4, 'BULLET BALLET')
    .spawn(2.2, 12)
    .door(25.2, 12)
    .block(1, 12, 3.0, 4)
    .block(22.8, 12, 4.2, 4)
    .floor([], 15.0, 4.0, 22.8)
    .spike(4.0, 15.0, 18.8)
    .mover(4.6, 12.0, 2.9, 0.65, 19.4, 12.0, 125, { pause: 0.45 })
    .orbitSaw(10.0, 9.6, 2.2, 2.0, 0.0, 17)
    .orbitSaw(16.6, 9.6, 2.2, -2.0, 2.1, 17)
    .cannon(27, 11.1, 'left', 1.85, 270, 0.6)
    .popup(23.4, 12, 0.8, trigX(21.8, 1.2, { delay: 0.05 }))
    .build(),

  // 39: Ultimate troll circus — decoy door, 2-stage runaway door, reverse gate & portals!
  lv(39, 4, "JESTER'S GATE")
    .spawn(2.2, 13)
    .fakeDoor(24.8, 13, 'vanish')
    .door(14.0, 13, {
      moves: [
        {
          trigger: trig(12.0, 9.5, 4.0, 3.6),
          toX: 24.4,
          toY: 6.2,
          mode: 'teleport',
        },
        {
          trigger: trig(22.2, 3.0, 2.8, 3.4),
          toX: 3.4,
          toY: 6.2,
          mode: 'teleport',
        },
      ],
    })
    .floor([
      [6.4, 2.8],
      [17.8, 2.8],
    ])
    .drop(6.4, 13, 2.8, 3, { trigger: trigX(5.8, 1.2, { y: 9.5, h: 4 }), delay: 0.04 })
    .spike(10.6, 13, 0.9)
    .drop(17.8, 13, 2.8, 3, { trigger: trigX(17.2, 1.2, { y: 9.5, h: 4 }), delay: 0.04 })
    // Portal from lower-right to upper-right
    .portalPair(22.4, 11.8, 25.4, 4.6, 0, { bExitVx: 0, bExitVy: 0 })
    // Upper deck spanning right -> left with reverse gate in the middle!
    .plat(19.0, 6.2, 8.0, 0.65)
    .crumble(15.2, 6.2, 1.8, { delay: 0.25 })
    .revZone(13.2, 2.4, 0.9, 3.8, true)
    .plat(9.0, 6.2, 4.6, 0.65)
    .spike(10.8, 6.2, 0.9)
    .crumble(6.2, 6.2, 1.4, { delay: 0.24 })
    .plat(1.0, 6.2, 4.0, 0.65)
    .saw(20.6, 5.6, 16, 20.6, 2.6, 135, 0)
    .build(),

  // 40: ACT IV FINALE — Chasing wall + cannon + portal jump + reverse hop + flame!
  lv(40, 4, 'GRAND FINALE')
    .spawn(2.5, 13)
    .door(25.2, 6.2)
    .floor([[6.4, 2.6], [13.0, 14.0]])
    .chaseWall(trigX(3.5, 1.2), 118, 24.8, 1, 13)
    .spike(10.0, 13, 0.9)
    // Portal warps you up & slightly forward onto the high circus bridge!
    .portalPair(12.0, 11.8, 10.6, 4.8, 1, { bExitVx: 100, bExitVy: 0 })
    .plat(9.4, 6.2, 5.0, 0.65)
    .revZone(12.4, 2.4, 0.9, 3.8, true)
    .crumble(16.4, 6.2, 1.8, { delay: 0.26 })
    .plat(20.0, 6.2, 7.0, 0.65)
    .revZone(20.2, 2.4, 0.9, 3.8, false)
    .flame(22.6, 6.2, 'up', 4.4, 1.9, 0.68, 0.4)
    .cannon(27, 5.2, 'left', 2.0, 260, 0.8)
    .build(),
];
