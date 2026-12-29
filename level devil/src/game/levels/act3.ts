import { lv, trig, trigX } from '../levelBuilder';
import type { LevelDef } from '../types';

/**
 * ACT III — VERDIGRIS VAULT (Levels 21–30)
 * Theme: Conveyor belts, roaring timed flame jets, gravity flips & precision timing.
 */
export const ACT3_LEVELS: LevelDef[] = [
  // 21: Opposing fast conveyor belts over spike pits + surprise traps
  lv(21, 3, 'BELT WAY')
    .spawn(2.2, 12.5)
    .door(25.2, 12.5)
    .block(1, 12.5, 3.0, 3.5)
    .block(22.6, 12.5, 4.4, 3.5)
    .floor([], 14.8, 4.0, 22.6)
    .spike(4.0, 14.8, 18.6)
    // Belt 1 pulls you BACKWARD before a tense jump
    .conveyor(5.2, 12.2, 4.2, -125)
    .spike(7.0, 12.2, 0.8)
    // Belt 2 flings you FORWARD right toward a pop-up spike!
    .conveyor(11.8, 11.8, 4.6, 145)
    .popup(14.8, 11.8, 0.85, trigX(13.0, 1.4, { delay: 0.05 }))
    // Belt 3 pulls backward with a patrolling saw overhead
    .conveyor(18.6, 12.2, 2.8, -130)
    .saw(17.5, 9.0, 17, 17.5, 12.4, 140, 0.2)
    // Sneaky spike on exit dock
    .popup(23.2, 12.5, 0.8, trigX(21.4, 1.2, { delay: 0.05 }))
    .build(),

  // 22: Timed daredevil flame jets interleaved with sliding spikes & a fake breather
  lv(22, 3, 'FIRE HOOP')
    .spawn(2.3, 13)
    .door(25.2, 13)
    .floor([[13.2, 2.8]])
    .block(5.0, 1, 18.0, 5.2)
    // Alternating floor & ceiling flame columns
    .flame(6.5, 13, 'up', 4.6, 2.0, 0.82, 0.0)
    .flame(9.4, 6.2, 'down', 6.4, 2.0, 0.82, 0.95)
    .slideSpike(11.0, 13, 0.9, 12.1, 13, trigX(9.8, 1.1), { speed: 360 })
    // "Safe" middle pause drops out!
    .drop(13.2, 13, 2.8, 3, { trigger: trigX(12.6, 1.1), delay: 0.05 })
    .flame(17.4, 13, 'up', 5.0, 1.9, 0.8, 0.3)
    .flame(20.0, 13, 'up', 5.0, 1.9, 0.8, 1.2)
    .flame(22.2, 6.2, 'down', 6.4, 1.9, 0.78, 0.5)
    .popup(23.4, 13, 0.8, trigX(22.0, 1.1, { delay: 0.06 }))
    .build(),

  // 23: Gravity Flip debut — run on the ceiling, dodge an UPWARD drop-floor!
  lv(23, 3, 'UPSIDE DOWN', { ceilingGaps: [[11.0, 2.8], [17.2, 2.6]] })
    .spawn(2.3, 13)
    .door(25.2, 13)
    .floor([[6.0, 16.2]])
    .floor([], 14.8, 6.0, 22.2)
    .spike(6.0, 14.8, 16.2)
    // Flip UP onto the ceiling
    .gravZone(4.6, 9.6, 1.2, 3.4, -1)
    .glyph(5.2, 8.6, '↑')
    // Ceiling gauntlet (y = 1 is walking surface, spikes point 'down')
    .spike(8.4, 1, 1.0, 'down')
    // Hidden ceiling drop-floor falls UP into the void!
    .drop(11.0, 0, 2.8, 1, { trigger: trigX(10.4, 1.2), delay: 0.04, fallDir: -1 })
    // Sliding ceiling spike
    .slideSpike(14.8, 1, 0.9, 16.0, 1, trigX(13.6, 1.2), { dir: 'down', speed: 380 })
    // Second ceiling gap + pop-up
    .popup(20.6, 1, 0.85, trigX(19.4, 1.2, { delay: 0.05 }), { dir: 'down' })
    // Flip back DOWN to the exit dock
    .gravZone(22.4, 1.0, 1.3, 3.6, 1)
    .spike(22.4, 13, 0.8)
    .build(),

  // 24: Rapid-fire gravity flips weaving between floor & ceiling saws + flipped door!
  lv(24, 3, 'FLIP FLOP')
    .spawn(2.2, 13)
    .door(25.0, 13, {
      moves: [
        {
          trigger: trig(22.6, 9.5, 2.8, 3.6),
          toX: 25.0,
          toY: 1,
          mode: 'teleport',
          inverted: true,
        },
      ],
    })
    .floor()
    // Floor spikes force flip 1
    .gravZone(5.0, 10.2, 1.1, 2.8, -1)
    .spike(6.8, 13, 5.2)
    .saw(9.4, 6.8, 22, 9.4, 2.6, 150, 0.1)
    // Ceiling spikes force flip 2
    .gravZone(11.6, 1.0, 1.1, 2.8, 1)
    .spike(13.2, 1, 5.4, 'down')
    .saw(15.8, 7.0, 22, 15.8, 11.4, 155, 0.6)
    // Flip 3 up, then flip 4 down
    .gravZone(17.8, 10.2, 1.1, 2.8, -1)
    .spike(19.4, 13, 2.2)
    .gravZone(20.6, 1.0, 1.1, 2.8, 1)
    .spike(22.0, 1, 1.2, 'down')
    // Final flip gate tucked near right to chase the inverted door!
    .gravZone(23.8, 10.2, 1.2, 2.8, -1)
    .saw(24.0, 6.8, 17, 26.0, 6.8, 120, 0)
    .build(),

  // 25: Conveyor belts dragging you straight through flame jets & a crusher
  lv(25, 3, 'HOT ROLLERS')
    .spawn(2.2, 13)
    .door(25.2, 13)
    .floor([[4.5, 18.0]])
    .floor([], 14.8, 4.5, 22.5)
    .spike(4.5, 14.8, 18.0)
    .conveyor(4.8, 12.6, 7.6, 120)
    .flame(7.2, 12.6, 'up', 4.4, 2.0, 0.8, 0.0)
    .flame(10.6, 12.6, 'up', 4.4, 2.0, 0.8, 1.0)
    // Mid key island with falling spike
    .plat(13.8, 11.6, 2.0, 0.65)
    .key(14.8, 10.2)
    .block(13.0, 1, 3.6, 3.6)
    .fallSpike(14.3, 4.6, 1.0, trigX(13.6, 2.0, { delay: 0.1 }))
    // Reverse belt under a fast crusher
    .conveyor(17.2, 12.6, 4.6, -110)
    .block(17.6, 1, 3.6, 4.0)
    .crusher(18.6, 5.0, 1.8, 3.0, 9.6, { slamSpeed: 620, returnSpeed: 185, pauseStart: 0.78, phase: 0.3 })
    .build(),

  // 26: Full inverted-gravity ceiling course with crumbling blocks & ceiling spring!
  lv(26, 3, 'CEILING CRAWL', { ceilingGaps: [[4.5, 18.0]] })
    .spawn(2.4, 1, { grav: -1 })
    .door(25.0, 13)
    .floor([[1, 21.0]])
    .floor([], 14.8, 1, 22.0)
    .spike(1, 14.8, 21.0)
    // Inverted crumbling ledges (player stands on their BOTTOM face, y + h!)
    .crumble(6.4, 1.6, 1.8, { h: 0.6, delay: 0.26, fallDir: -1 })
    .plat(10.6, 2.4, 2.2, 0.6)
    .saw(9.4, 4.8, 17, 9.4, 1.6, 135, 0.2)
    .crumble(15.0, 1.8, 1.8, { h: 0.6, delay: 0.25, fallDir: -1 })
    .key(15.9, 3.6)
    .plat(19.0, 2.6, 2.4, 0.6)
    .saw(17.8, 4.8, 17, 17.8, 1.8, 140, 0.8)
    // Ceiling-mounted spring blasts you DOWN into the gravity-flip gate!
    .spring(24.0, 1, { dir: 'down', power: 780 })
    .gravZone(22.6, 6.2, 3.8, 1.2, 1)
    .saw(22.6, 9.8, 18, 25.8, 9.8, 145, 0.1)
    .build(),

  // 27: Multi-tier vault of 6 synchronized flame jets + sneaky ambush saw
  lv(27, 3, 'SCORCHED EARTH')
    .spawn(2.2, 13)
    .door(3.2, 6.8)
    .floor([
      [6.2, 2.2],
      [11.4, 2.2],
      [16.6, 2.2],
    ])
    .flame(5.0, 13, 'up', 3.8, 1.9, 0.78, 0.0)
    .flame(9.8, 13, 'up', 3.8, 1.9, 0.78, 0.65)
    .flame(15.0, 13, 'up', 3.8, 1.9, 0.78, 1.3)
    .flame(20.4, 13, 'up', 3.8, 1.9, 0.78, 0.3)
    // Spring up right side
    .spring(24.6, 13, { power: 920 })
    // Upper deck running LEFT
    .plat(1.2, 6.8, 21.8, 0.7)
    .flame(19.2, 1, 'down', 5.4, 2.0, 0.8, 0.2)
    .flame(13.8, 6.8, 'up', 4.6, 2.0, 0.8, 1.1)
    .flame(8.6, 1, 'down', 5.4, 2.0, 0.8, 0.6)
    // Ambush saw zips RIGHT across the upper deck as you head left!
    .ambushSaw(1.8, 6.1, 22.8, 6.1, trig(15.5, 3.0, 2.0, 3.8), { r: 17, speed: 310 })
    .popup(5.8, 6.8, 0.85, trig(6.8, 3.5, 1.4, 3.4, { delay: 0.05 }))
    .build(),

  // 28: Brutal reverse treadmill under falling spikes & patrolling saws
  lv(28, 3, 'TREADMILL')
    .spawn(2.2, 13)
    .door(25.2, 10.0)
    .block(1, 13, 3.4, 3)
    .block(23.2, 10.0, 3.8, 6)
    .floor([], 14.8, 4.4, 23.2)
    .spike(4.4, 14.8, 18.8)
    // Giant reverse conveyor
    .conveyor(4.8, 12.8, 15.0, -135)
    .saw(7.5, 12.2, 17, 11.8, 12.2, 135, 0.0)
    .saw(14.0, 12.2, 17, 18.2, 12.2, 145, 0.8)
    .block(6.5, 1, 12.5, 3.4)
    .fallSpike(9.2, 4.4, 1.1, trigX(8.4, 1.6, { delay: 0.1 }))
    .fallSpike(13.0, 4.4, 1.1, trigX(12.2, 1.6, { delay: 0.1 }))
    .fallSpike(16.8, 4.4, 1.1, trigX(16.0, 1.6, { delay: 0.1 }))
    // Spring finish over a blazing flame column!
    .spring(19.2, 12.8, { power: 840 })
    .flame(21.4, 14.8, 'up', 7.2, 2.0, 0.82, 0.4)
    .build(),

  // 29: Dual-polarity 2-key vault (floor key + ceiling key + final crusher!)
  lv(29, 3, 'POLARITY')
    .spawn(2.2, 13)
    .door(25.2, 13)
    .floor([[7.0, 2.6]])
    // Floor key guarded by conveyor + flame
    .conveyor(10.0, 12.25, 6.0, -115, 0.75)
    .flame(12.8, 12.25, 'up', 4.0, 2.0, 0.8, 0.2)
    .key(17.8, 11.8)
    // Flip up to ceiling at x=19.6
    .gravZone(19.2, 10.2, 1.2, 2.8, -1)
    // Divider wall blocking direct walk to door unless you go across ceiling or dodge crusher
    .block(20.8, 6.0, 0.9, 7.0)
    // Ceiling deck -> Key 2 back at x=11, then sprint right to flip down!
    .spike(15.6, 1, 1.0, 'down')
    .saw(13.4, 2.0, 17, 13.4, 5.2, 135, 0)
    .key(10.2, 2.2)
    .popup(18.0, 1, 0.9, trig(16.2, 1, 1.6, 3.0, { minKeys: 2, delay: 0.05 }), { dir: 'down' })
    // Flip down past the divider into the exit shaft with a flame!
    .gravZone(22.4, 1.0, 1.4, 3.0, 1)
    .flame(27.0, 8.6, 'left', 4.8, 2.0, 0.78, 0.5)
    .build(),

  // 30: ACT III FINALE — Chasing wall + conveyors + gravity flips + flames!
  lv(30, 3, 'VAULT BREACH', { ceilingGaps: [[13.2, 2.6]] })
    .spawn(2.5, 13)
    .door(25.2, 13)
    .floor([
      [5.5, 2.4],
      [11.2, 10.6],
    ])
    .chaseWall(trigX(3.5, 1.2), 120, 24.8, 1, 13)
    .conveyor(7.9, 12.25, 3.3, 125, 0.75)
    .flame(9.4, 12.25, 'up', 3.8, 1.9, 0.65, 0.3)
    // Flip up to ceiling!
    .gravZone(10.2, 9.2, 1.2, 3.0, -1)
    .floor([], 14.8, 11.2, 21.8)
    .spike(11.2, 14.8, 10.6)
    // Ceiling sprint over gap + spike + flame
    .spike(17.4, 1, 0.9, 'down')
    .flame(19.6, 1, 'down', 4.0, 1.9, 0.65, 1.0)
    // Flip back down onto exit dock
    .gravZone(21.6, 1.0, 1.4, 3.2, 1)
    .popup(23.2, 13, 0.8, trigX(21.8, 1.2, { delay: 0.05 }))
    .build(),
];
