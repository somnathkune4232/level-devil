import { lv, trig, trigX } from '../levelBuilder';
import type { LevelDef } from '../types';

/**
 * ACT V — DEVIL'S KILN (Levels 41–50)
 * Theme: Maximum-intensity masterwork gauntlets combining every mechanic.
 */
export const ACT5_LEVELS: LevelDef[] = [
  // 41: Razor-edge precision jumps across tiny islands & slicing saws
  lv(41, 5, "RAZOR'S EDGE")
    .spawn(2.2, 12)
    .door(25.4, 12)
    .block(1, 12, 2.6, 4)
    .block(23.6, 12, 3.4, 4)
    .floor([], 14.8, 3.6, 23.6)
    .spike(3.6, 14.8, 20.0)
    .plat(6.8, 11.8, 1.3, 0.6)
    .crumble(11.4, 11.4, 1.3, { delay: 0.2 })
    .plat(15.4, 12.0, 3.2, 0.6)
    .slideSpike(16.0, 12.0, 0.8, 17.5, 12.0, trigX(14.0, 1.2), { speed: 380 })
    .crumble(21.0, 11.4, 1.2, { delay: 0.2 })
    .saw(9.7, 8.6, 18, 9.7, 12.4, 155, 0.1)
    .saw(19.8, 8.4, 18, 19.8, 12.2, 160, 0.8)
    .fallSpike(7.0, 1, 1.0, trigX(6.4, 1.6, { delay: 0.12 }))
    .build(),

  // 42: Rapid-cycle spiked crushers stacked over conveyors, flames & drop-floor
  lv(42, 5, 'KILN PISTONS')
    .spawn(2.2, 13)
    .door(25.2, 13)
    .floor([[4.4, 6.2], [13.2, 9.2]])
    .floor([], 14.8, 4.4, 22.4)
    .spike(4.4, 14.8, 18.0)
    .block(4.8, 1, 17.6, 4.0)
    .conveyor(4.6, 12.6, 5.8, -110)
    .crusher(6.2, 5.0, 2.0, 3.0, 9.6, { slamSpeed: 660, returnSpeed: 195, pauseStart: 0.7, phase: 0.0 })
    .flame(11.8, 13, 'up', 4.6, 1.9, 0.78, 0.3)
    .drop(13.2, 13, 2.6, 0.85, { trigger: trigX(12.6, 1.1), delay: 0.04 })
    .conveyor(16.0, 12.6, 6.2, 130)
    .crusher(18.2, 5.0, 2.0, 3.0, 9.6, { slamSpeed: 680, returnSpeed: 200, pauseStart: 0.68, phase: 0.85 })
    .popup(23.2, 13, 0.85, trigX(21.8, 1.2, { delay: 0.05 }))
    .build(),

  // 43: Four orbiting saws, springs, cannon fire & a key inside the central ring!
  lv(43, 5, 'TWIN ORBITS')
    .spawn(2.2, 12.5)
    .door(25.2, 12.5)
    .block(1, 12.5, 3.0, 3.5)
    .block(23.2, 12.5, 3.8, 3.5)
    .floor([], 14.8, 4.0, 23.2)
    .spike(4.0, 14.8, 19.2)
    .plat(6.4, 12.0, 2.2, 0.6)
    .spring(7.5, 12.0, { power: 820 })
    .plat(12.4, 9.4, 3.2, 0.65)
    .key(14.0, 7.8)
    // Twin counter-rotating saws around the key platform!
    .orbitSaw(14.0, 8.2, 2.7, 2.0, 0, 17)
    .orbitSaw(14.0, 8.2, 2.7, 2.0, Math.PI, 17)
    // Flanking orbiters
    .orbitSaw(9.6, 9.8, 1.8, -2.2, 0.7, 16)
    .orbitSaw(18.8, 10.2, 1.9, 2.2, 1.4, 16)
    .crumble(18.2, 11.8, 2.0, { delay: 0.28 })
    .cannon(27, 8.4, 'left', 2.2, 250, 0.9)
    .build(),

  // 44: Four rapid gravity flips weaving through flames, spikes & crumbles
  lv(44, 5, 'INVERSION', { ceilingGaps: [[9.0, 2.6], [19.4, 2.4]] })
    .spawn(2.2, 13)
    .door(25.2, 13)
    .floor([[5.6, 6.2], [16.2, 6.2]])
    .floor([], 14.8, 5.6, 11.8)
    .spike(5.6, 14.8, 6.2)
    .floor([], 14.8, 16.2, 22.4)
    .spike(16.2, 14.8, 6.2)
    // Flip 1 -> ceiling
    .gravZone(4.4, 10.0, 1.1, 3.0, -1)
    .flame(7.6, 1, 'down', 4.6, 1.9, 0.75, 0.1)
    // Flip 2 -> mid floor
    .gravZone(12.2, 1.0, 1.1, 3.0, 1)
    .popup(13.8, 13, 0.9, trigX(12.4, 1.2, { delay: 0.06 }))
    // Flip 3 -> ceiling
    .gravZone(15.2, 10.0, 1.1, 3.0, -1)
    .flame(18.0, 1, 'down', 4.6, 1.9, 0.75, 0.9)
    .saw(20.6, 3.4, 16, 20.6, 7.2, 145, 0.3)
    // Flip 4 -> exit
    .gravZone(22.4, 1.0, 1.2, 3.0, 1)
    .spike(22.8, 13, 0.8)
    .build(),

  // 45: Reverse-control sprint over conveyors, cannons & a falling ceiling!
  lv(45, 5, 'SPLIT SECOND')
    .spawn(2.3, 13)
    .door(25.2, 13)
    .floor([[8.2, 2.6], [16.8, 2.6]])
    .revZone(4.2, 9.0, 0.9, 4.0, true)
    // Slow-descending spiked ceiling slab forces decisive movement!
    .trigMover(4.8, 1.0, 18.0, 1.8, 4.8, 10.6, 48, trigX(4.4, 1.2), {
      spiked: { bottom: true },
      style: 'crusher',
    })
    .conveyor(11.0, 12.25, 5.6, -105, 0.75)
    .spike(13.4, 12.25, 0.9)
    .cannon(27, 12.1, 'left', 1.8, 280, 0.5)
    .revZone(20.2, 9.0, 0.9, 4.0, false)
    .popup(22.4, 13, 0.9, trigX(21.0, 1.2, { delay: 0.05 }))
    .build(),

  // 46: Three-chamber portal relay (saws -> inverted flames -> reversed crusher!)
  lv(46, 5, 'WARP GAUNTLET')
    .spawn(2.2, 13)
    .door(24.8, 13)
    // Horizontal divider creating upper & lower decks, plus vertical split on lower
    .block(1, 6.8, 26, 0.8)
    .block(13.6, 7.6, 0.9, 8.4)
    // Chamber A (lower-left): drop-floor + saw + key 1 -> Portal 0
    .floor([[5.0, 2.6]], 13, 1, 13.6)
    .drop(5.0, 13, 2.6, 3, { trigger: trig(4.4, 9.5, 1.2, 3.6), delay: 0.04 })
    .saw(9.4, 12.4, 16, 9.4, 9.2, 135, 0.1)
    .key(10.8, 11.6)
    .portalPair(12.4, 11.8, 2.6, 2.6, 0, { bExitVx: 0, bExitVy: 0 })
    // Chamber B (full upper deck): inverted gravity + flames + key 2 -> Portal 1
    .gravZone(1.6, 1.0, 2.4, 5.6, -1)
    .spike(7.6, 1, 1.0, 'down')
    .flame(11.4, 1, 'down', 4.4, 1.9, 0.78, 0.2)
    .key(15.2, 2.2)
    .saw(18.8, 2.0, 16, 18.8, 5.2, 145, 0.4)
    .flame(22.2, 1, 'down', 4.4, 1.9, 0.78, 1.0)
    .portalPair(25.2, 2.4, 16.0, 11.4, 1, { bExitVx: 0, bExitVy: 0 })
    // Chamber C (lower-right): restore gravity + reverse + crusher + exit!
    .floor([], 13, 14.5, 27)
    .gravZone(15.0, 8.0, 2.2, 5.0, 1)
    .revZone(17.4, 8.0, 0.8, 5.0, true)
    .crusher(19.6, 7.6, 2.0, 2.4, 10.6, { slamSpeed: 620, returnSpeed: 190, pauseStart: 0.72, phase: 0.2 })
    .popup(22.8, 13, 0.8, trig(21.6, 9.5, 1.2, 3.6, { delay: 0.05 }))
    .build(),

  // 47: Two-key out-and-back marathon with descending ceiling on key 2!
  lv(47, 5, 'NO MERCY')
    .spawn(4.1, 13)
    .door(2.3, 13)
    .floor([
      [6.0, 2.8],
      [12.2, 2.8],
      [18.6, 2.8],
    ])
    // Wait: door starts locked at spawn, player runs all the way right for 2 keys & sprints back!
    .crumble(6.7, 12.2, 1.4, { delay: 0.24, respawn: 1.6 })
    .slideSpike(9.8, 13, 0.9, 11.0, 13, trigX(8.6, 1.1), { speed: 360 })
    .key(13.6, 10.6)
    .saw(16.8, 12.4, 16, 16.8, 9.0, 145, 0.2)
    .crumble(19.3, 12.2, 1.4, { delay: 0.24, respawn: 1.6 })
    .key(24.8, 11.8)
    .cannon(27, 10.2, 'left', 2.0, 265, 0.6)
    // Grabbing key 2 triggers a descending spiked ceiling across the room!
    .trigMover(4.8, 1.0, 21.8, 1.8, 4.8, 10.6, 46, { minKeys: 2, delay: 0.1 }, {
      spiked: { bottom: true },
      style: 'crusher',
    })
    .popup(22.4, 13, 0.85, { minKeys: 2, delay: 0.15 })
    .build(),

  // 48: Phantom floor — almost every tile betrays you, crossed by saws & flames!
  lv(48, 5, 'PHANTOM FLOOR')
    .spawn(2.2, 12.8)
    .door(25.3, 12.8)
    .block(1, 12.8, 2.8, 3.2)
    .block(23.4, 12.8, 3.6, 3.2)
    .floor([], 14.9, 3.8, 23.4)
    .spike(3.8, 14.9, 19.6)
    .drop(3.8, 12.8, 2.8, 0.8, { trigger: trigX(3.3, 1.1), delay: 0.04 })
    .crumble(6.8, 12.4, 1.6, { delay: 0.22 })
    .conveyor(10.6, 12.4, 3.4, -120)
    .flame(12.2, 12.4, 'up', 4.4, 1.9, 0.75, 0.2)
    .crumble(16.0, 12.0, 1.5, { delay: 0.22 })
    .conveyor(19.4, 12.4, 2.6, 130)
    .saw(9.4, 9.2, 17, 9.4, 12.6, 150, 0.0)
    .saw(18.4, 9.0, 17, 18.4, 12.6, 155, 0.7)
    .flame(22.6, 14.9, 'up', 5.8, 1.9, 0.72, 1.0)
    .build(),

  // 49: Hell's Hallway — blistering chase wall + spring + gravity flip + flame + cannon!
  lv(49, 5, "HELL'S HALLWAY", { ceilingGaps: [[16.4, 2.4]] })
    .spawn(2.5, 13)
    .door(25.2, 13)
    .floor([
      [5.8, 2.8],
      [12.0, 9.8],
    ])
    .floor([], 14.8, 12.0, 21.8)
    .spike(12.0, 14.8, 9.8)
    .chaseWall(trigX(3.5, 1.2), 128, 24.8, 1, 13)
    .drop(5.8, 13, 2.8, 3, { trigger: trigX(5.2, 1.1), delay: 0.04 })
    .spike(9.6, 13, 0.85)
    // Flip up to ceiling
    .gravZone(10.8, 9.6, 1.2, 3.4, -1)
    .flame(14.4, 1, 'down', 4.2, 1.85, 0.62, 0.25)
    .saw(17.6, 3.2, 16, 17.6, 6.8, 145, 0.5)
    .spike(19.8, 1, 0.85, 'down')
    // Flip back down to exit while dodging a cannon bolt!
    .gravZone(21.4, 1.0, 1.3, 3.2, 1)
    .cannon(27, 12.1, 'left', 1.9, 275, 0.5)
    .build(),

  // 50: THE DARE DEVIL — Royal 3-phase crown finale!
  lv(50, 5, 'THE DARE DEVIL')
    .spawn(2.2, 13)
    .door(24.6, 6.0, {
      royal: true,
      moves: [
        {
          trigger: trig(22.2, 2.6, 2.6, 3.5),
          toX: 19.6,
          toY: 6.0,
          mode: 'teleport',
        },
      ],
    })
    // Phase 1: Lower deck (left -> right)
    .floor([
      [5.4, 2.6],
      [15.4, 2.6],
    ])
    .drop(5.4, 13, 2.6, 3, { trigger: trig(4.8, 9.5, 1.2, 3.6), delay: 0.04 })
    .slideSpike(9.2, 13, 0.9, 10.6, 13, trig(8.0, 9.5, 1.2, 3.6), { speed: 400 })
    .block(1, 6.0, 26, 0.75) // Grand horizontal floor dividing lower & upper!
    // Crusher + flame + Key 1 on lower deck
    .crusher(12.6, 6.75, 1.9, 2.6, 10.4, { slamSpeed: 640, returnSpeed: 195, pauseStart: 0.68, phase: 0.2 })
    .flame(19.6, 13, 'up', 4.4, 1.9, 0.74, 0.3)
    .key(22.2, 11.8)
    // Portal 0: lower-right -> upper-left (Phase 2: inverted ceiling sprint!)
    .portalPair(25.2, 11.8, 2.4, 4.4, 0, { bExitVx: 0, bExitVy: 0 })
    // Phase 2: Upper deck (left -> right)
    .gravZone(4.0, 1.0, 1.0, 5.0, -1)
    .spike(6.8, 1, 0.95, 'down')
    .orbitSaw(10.6, 3.4, 1.65, 2.1, 0.3, 15)
    .key(10.6, 2.0)
    // Flip back down + brief reverse-control gauntlet into the royal door!
    .gravZone(13.4, 1.0, 1.0, 5.0, 1)
    .revZone(14.8, 1.0, 0.9, 5.0, true)
    .spike(16.8, 6.0, 0.9)
    .revZone(18.2, 1.0, 0.9, 5.0, false)
    // Final cheeky ambush: pop-up spike between door's old & new spot + cannon!
    .popup(21.4, 6.0, 0.85, trig(21.8, 2.6, 2.0, 3.5, { minDoorMoves: 1, delay: 0.08 }))
    .cannon(27, 4.9, 'left', 2.05, 255, 0.7)
    .build(),
];
