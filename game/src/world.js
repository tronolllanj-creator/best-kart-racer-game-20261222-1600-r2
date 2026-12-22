import { CONFIG, RACERS, ITEMS } from './config.js';
import { SAMPLES, LAP_LEN, pointAt, nearestOnTrack, BOX_SPOTS, PETAL_SPOTS } from './track.js';

export function createWorld(rng, seed) {
  const racers = RACERS.map((r, i) => {
    // Slot order [1,2,3,0,4,5,6,7] so player (id 0) starts 4th
    const slotOrder = [1, 2, 3, 0, 4, 5, 6, 7];
    const slot = slotOrder.indexOf(i);
    const row = Math.floor(slot / 2);
    const side = slot % 2;
    const totalDist /* unwrapped race progress */ = -46 - row * 74;
    const lateral = side === 1 ? 58 : -58;
    const pt = pointAt(totalDist, lateral);

    return {
      id: i, // racer ids are their RACERS index, player is 0
      name: r.name,
      color: r.color,
      color2: r.color2,
      isPlayer: i === 0, // Pip, the sunflower-yellow kart
      x: pt.x,
      y: pt.y,
      angle: pt.angle,
      speed: 0,
      totalDist,
      sampleIdx: 0,
      lateral,
      lap: 1,
      position: slot + 1,
      item: null,
      boostTimer: 0,
      shieldTimer: 0,
      spinTimer: 0,
      drift: false,
      driftCharge: 0,
      offroad: false,
      finished: false,
      finishTime: 0,
      petals: 0,
      lane: r.lane, // each rival keeps its own racing line
      skill: r.skill,
      aiItemDelay: rng.range(0.8, 2.6)
    };
  });

  const boxes = BOX_SPOTS.map(b => ({ x: b.x, y: b.y, active: true, respawn: 0 }));
  const petalsList = PETAL_SPOTS.map(p => ({ x: p.x, y: p.y, active: true }));

  const state = {
    phase: 'title',
    time: 0,
    raceTime: 0,
    countdown: CONFIG.countdownTime,
    message: 'Press Enter or Click to Start',
    messageTime: 999,
    racers,
    boxes,
    petalsList,
    slicks: [],
    particles: [],
    skid: [],
    standings: racers.map(r => r.id),
    lapStart: 0,
    lastLap: 0,
    bestLap: 0,
    rng,
    seed
  };

  updateStandings(state);
  return state;
}

export function playerOf(state) {
  return state.racers.find(r => r.isPlayer);
}

export function startRace(state) {
  state.phase = 'countdown';
  state.raceTime = 0;
  state.countdown = CONFIG.countdownTime;
  state.message = 'Ready...';
  state.messageTime = 2.0;
  state.slicks = [];
  state.particles = [];
  state.skid = [];
  state.lapStart = 0;
  state.lastLap = 0;
  state.bestLap = 0;

  state.racers.forEach((r, i) => {
    const slotOrder = [1, 2, 3, 0, 4, 5, 6, 7];
    const slot = slotOrder.indexOf(r.id);
    const row = Math.floor(slot / 2);
    const side = slot % 2;
    r.totalDist = -46 - row * 74;
    r.lateral = side === 1 ? 58 : -58;
    const pt = pointAt(r.totalDist, r.lateral);
    r.x = pt.x;
    r.y = pt.y;
    r.angle = pt.angle;
    r.speed = 0;
    r.lap = 1;
    r.position = slot + 1;
    r.item = null;
    r.boostTimer = 0;
    r.shieldTimer = 0;
    r.spinTimer = 0;
    r.drift = false;
    r.driftCharge = 0;
    r.offroad = false;
    r.finished = false;
    r.finishTime = 0;
    r.petals = 0;
    r.lane = r.lateral;
    r.aiItemDelay = state.rng.range(0.8, 2.6);
  });

  updateStandings(state);
}

function updateStandings(state) {
  state.racers.sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalDist - a.totalDist;
  });
  state.racers.forEach((r, idx) => {
    r.position = idx + 1;
  });
  state.standings = state.racers.map(r => r.id);
}

export function step(state, input, dt) {
  state.time += dt;
  if (state.messageTime > 0) {
    state.messageTime -= dt;
  }

  const events = [];

  // Update particles & skid
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.skid.length - 1; i >= 0; i--) {
    const s = state.skid[i];
    s.life -= dt;
    if (s.life <= 0) state.skid.splice(i, 1);
  }

  // Slicks expiration
  for (let i = state.slicks.length - 1; i >= 0; i--) {
    const sl = state.slicks[i];
    sl.age += dt;
    if (sl.age >= 25) {
      state.slicks.splice(i, 1);
    }
  }

  // Boxes respawn
  state.boxes.forEach(b => {
    if (!b.active) {
      b.respawn -= dt;
      if (b.respawn <= 0) b.active = true;
    }
  });

  if (state.phase === 'title') {
    return events;
  }

  if (state.phase === 'countdown') {
    const prevInt = Math.ceil(state.countdown);
    state.countdown -= dt;
    const currInt = Math.ceil(state.countdown);
    if (currInt !== prevInt && currInt > 0) {
      events.push('count');
      state.message = String(currInt);
      state.messageTime = 1.0;
    }
    if (state.countdown <= 0) {
      state.phase = 'play';
      state.message = 'GO!';
      state.messageTime = 1.5;
      events.push('go');
    }
    return events;
  }

  if (state.phase === 'play' || state.phase === 'finished') {
    if (state.phase === 'play') {
      state.raceTime += dt;
    }

    const player = playerOf(state);

    // Handle player item use
    if (player && input.itemPress && player.item && state.phase === 'play') {
      useItem(state, player, events);
    }

    // Racer physics & AI update
    state.racers.forEach(r => {
      if (r.finished && state.phase === 'play') return;

      // Timers decay
      if (r.boostTimer > 0) r.boostTimer -= dt;
      if (r.shieldTimer > 0) r.shieldTimer -= dt;
      if (r.spinTimer > 0) r.spinTimer -= dt;

      let steer = 0;
      let throttle = false;
      let brake = false;
      let drift = false;

      if (r.isPlayer && state.phase === 'play') {
        steer = input.steer;
        throttle = input.throttle;
        brake = input.brake;
        drift = input.drift;
      } else if (!r.isPlayer && state.phase === 'play') {
        // AI logic
        r.lane += Math.sin(state.time * 0.35 + r.id * 1.7) * 26 * dt;
        r.lane = Math.max(-100, Math.min(100, r.lane));

        const targetDistAhead = r.totalDist + 150 + r.speed * 0.42;
        const target = pointAt(targetDistAhead, r.lane);
        const diff = angleDiff(Math.atan2(target.y - r.y, target.x - r.x), r.angle); // steer at the target point, back onto the racing line
        steer = Math.max(-1, Math.min(1, diff * 1.9));

        // Corner check ahead
        const aheadCorner = pointAt(r.totalDist + 260, r.lane);
        const cornerDiff = Math.abs(angleDiff(aheadCorner.angle, r.angle));
        throttle = true;
        if (cornerDiff > 0.85 && r.speed > 300 * r.skill) {
          throttle = false;
        }

        if (Math.abs(steer) > 0.72 && r.speed > 300) {
          drift = true;
        }

        // AI items
        if (r.item) {
          r.aiItemDelay -= dt;
          if (r.aiItemDelay <= 0) {
            useItem(state, r, events);
            r.aiItemDelay = state.rng.range(2.0, 5.0);
          }
        }
      }

      // Rubber band for AI
      let targetMax = CONFIG.maxSpeed * r.skill;
      if (!r.isPlayer) {
        const distDiff = (player.totalDist - r.totalDist) / 9000;
        const rb = Math.max(-0.045, Math.min(0.06, distDiff));
        targetMax = CONFIG.maxSpeed * r.skill * (1 + rb);
      }

      // Spinout physics
      if (r.spinTimer > 0) {
        r.speed += (40 - r.speed) * Math.min(1, 6 * dt);
        r.angle += 9 * dt;
        steer = 0;
        drift = false;
      } else {
        let maxSpeed = r.boostTimer > 0 ? CONFIG.boostSpeed : (r.offroad ? CONFIG.grassMaxSpeed : (r.isPlayer ? CONFIG.maxSpeed : targetMax));

        if (throttle) {
          r.speed += CONFIG.accel * dt * (1 - r.speed / (maxSpeed * 1.18));
        } else if (brake && r.isPlayer) {
          r.speed -= CONFIG.brakeDecel * dt;
          if (r.speed < -118) r.speed = -118;
        } else {
          // decay to 0
          if (r.speed > 0) {
            r.speed = Math.max(0, r.speed - 90 * dt);
          } else if (r.speed < 0) {
            r.speed = Math.min(0, r.speed + 90 * dt);
          }
        }

        r.speed = Math.max(-118, Math.min(CONFIG.boostSpeed, r.speed));

        // Steering
        const turnRate = (drift && r.speed > 240) ? CONFIG.driftTurnRate : CONFIG.turnRate;
        const speedFactor = Math.max(-1, Math.min(1, r.speed / CONFIG.maxSpeed));
        const dirFactor = r.speed < 0 ? -1 : 1;
        const turn = turnRate * steer * speedFactor * dirFactor;
        r.angle += turn * dt;

        // Drift charge & boost
        if (drift && r.speed > 240 && Math.abs(steer) > 0.25) {
          if (!r.drift) {
            r.drift = true;
            r.driftCharge = 0;
          }
          r.driftCharge = Math.min(1, r.driftCharge + dt / 1.1);
          
          // Spawn smoke/skid
          if (state.rng.next() < 0.5) {
            state.skid.push({ x: r.x - Math.cos(r.angle)*15, y: r.y - Math.sin(r.angle)*15, life: 3.5 });
            state.particles.push({
              x: r.x,
              y: r.y,
              vx: -Math.cos(r.angle) * 40 + state.rng.range(-20, 20),
              vy: -Math.sin(r.angle) * 40 + state.rng.range(-20, 20),
              life: 0.4,
              maxLife: 0.4,
              color: '#dddddd',
              size: 4
            });
          }
        } else {
          if (r.drift) {
            // Released drift
            if (r.driftCharge > 0.45) {
              r.boostTimer = Math.max(r.boostTimer, 0.55 + r.driftCharge * 0.8);
              if (r.isPlayer) {
                events.push('boost');
              }
            }
            r.drift = false;
            r.driftCharge = 0;
          }
        }
      }

      // Boost exhaust particles
      if (r.boostTimer > 0 && state.rng.next() < 0.6) {
        state.particles.push({
          x: r.x - Math.cos(r.angle) * 20,
          y: r.y - Math.sin(r.angle) * 20,
          vx: -Math.cos(r.angle) * 80 + state.rng.range(-30, 30),
          vy: -Math.sin(r.angle) * 80 + state.rng.range(-30, 30),
          life: 0.3,
          maxLife: 0.3,
          color: r.boostTimer > 1.5 ? '#ffaa00' : '#ff4400',
          size: 5
        });
      }

      // Movement
      r.x += Math.cos(r.angle) * r.speed * dt;
      r.y += Math.sin(r.angle) * r.speed * dt;

      // Track progress
      const near = nearestOnTrack(r.x, r.y, r.sampleIdx);
      r.sampleIdx = near.idx;
      r.lateral = near.lateral;
      r.offroad = Math.abs(r.lateral) > CONFIG.trackWidth / 2 + 6;

      if (r.offroad && r.speed > 160) {
        r.speed -= 150 * dt;
      }

      // Unwrap totalDist
      let d = near.dist - (r.totalDist % LAP_LEN);
      if (d < -LAP_LEN / 2) d += LAP_LEN;
      if (d > LAP_LEN / 2) d -= LAP_LEN;
      r.totalDist += d;

      // Laps
      const computedLap = Math.max(1, Math.min(CONFIG.laps, Math.floor(r.totalDist / LAP_LEN) + 1));
      if (computedLap > r.lap) {
        r.lap = computedLap;
        if (r.isPlayer) {
          if (r.lap === 2) {
            events.push('lap');
            state.message = 'LAP 2';
            state.messageTime = 2.0;
          } else if (r.lap === 3) {
            events.push('finalLap');
            state.message = 'FINAL LAP!';
            state.messageTime = 2.5;
          }
          const lapTime = state.raceTime - state.lapStart;
          state.lastLap = lapTime;
          if (state.bestLap === 0 || lapTime < state.bestLap) {
            state.bestLap = lapTime;
          }
          state.lapStart = state.raceTime;
        }
      }

      // Finish check
      if (r.totalDist >= CONFIG.laps * LAP_LEN && !r.finished) {
        r.finished = true;
        r.finishTime = state.raceTime;
        if (r.isPlayer) {
          events.push('finish');
          state.phase = 'finished';
          const posText = getPositionText(r.position);
          state.message = posText + (r.position === 1 ? ' - SUNPETAL CHAMPION!' : ' - RACE FINISHED!');
          state.messageTime = 999;
        }
      }
    });

    // Kart-to-kart bumps
    for (let i = 0; i < state.racers.length; i++) {
      for (let j = i + 1; j < state.racers.length; j++) {
        const a = state.racers[i];
        const b = state.racers[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 52 && dist > 0) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = 52 - dist;
          a.x -= nx * overlap * 0.5;
          a.y -= ny * overlap * 0.5;
          b.x += nx * overlap * 0.5;
          b.y += ny * overlap * 0.5;

          a.speed *= 0.94;
          b.speed *= 0.94;

          if (a.isPlayer || b.isPlayer) {
            events.push('bump');
          }
        }
      }
    }

    // Item boxes pickup
    state.boxes.forEach(b => {
      if (!b.active) return;
      state.racers.forEach(r => {
        if (r.finished || r.item !== null) return;
        const dist = Math.hypot(r.x - b.x, r.y - b.y);
        if (dist < 46) {
          b.active = false;
          b.respawn = 6.0;
          r.item = rollItem(r.position, state.rng);
          r.aiItemDelay = state.rng.range(0.8, 2.6);
          if (r.isPlayer) {
            events.push('pickup');
          }
        }
      });
    });

    // Petals pickup
    state.petalsList.forEach(p => {
      if (!p.active) return;
      state.racers.forEach(r => {
        if (r.finished) return;
        const dist = Math.hypot(r.x - p.x, r.y - p.y);
        if (dist < 40) {
          p.active = false;
          r.petals++;
          r.speed += 14;
          if (r.isPlayer) {
            events.push('petal');
          }
        }
      });
    });

    // Slicks collision
    for (let i = state.slicks.length - 1; i >= 0; i--) {
      const sl = state.slicks[i];
      if (sl.age < 0.6) continue;
      state.racers.forEach(r => {
        if (r.id === sl.owner || r.finished) return;
        const dist = Math.hypot(r.x - sl.x, r.y - sl.y);
        if (dist < 42) {
          if (r.shieldTimer > 0) {
            r.shieldTimer = 0;
          } else {
            r.spinTimer = 1.2;
            r.speed *= 0.3;
            if (r.isPlayer) {
              events.push('spin');
            }
          }
          state.slicks.splice(i, 1);
        }
      });
    }

    updateStandings(state);
  }

  return events;
}

function useItem(state, racer, events) {
  const item = racer.item;
  racer.item = null;

  if (item === 'chili') {
    racer.boostTimer = 2.2;
    if (racer.isPlayer) events.push('item', 'boost');
  } else if (item === 'bubble') {
    racer.shieldTimer = 8.0;
    if (racer.isPlayer) events.push('item', 'shield');
  } else if (item === 'slick') {
    state.slicks.push({
      x: racer.x - Math.cos(racer.angle) * 52,
      y: racer.y - Math.sin(racer.angle) * 52,
      owner: racer.id,
      age: 0
    });
    if (racer.isPlayer) events.push('item', 'slick');
  } else if (item === 'bell') {
    state.racers.forEach(other => {
      if (other.id === racer.id) return;
      const distAhead = other.totalDist - racer.totalDist;
      if (distAhead > 0 && distAhead <= 340) {
        if (other.shieldTimer > 0) {
          other.shieldTimer = 0;
        } else {
          other.speed *= 0.45;
        }
      }
    });
    if (racer.isPlayer) events.push('item', 'bell');
  }
}

function rollItem(position, rng) {
  const roll = rng.next();
  if (position <= 2) {
    // Leaders: mostly bubble / slick
    return roll < 0.4 ? 'bubble' : (roll < 0.8 ? 'slick' : (roll < 0.9 ? 'chili' : 'bell'));
  } else if (position >= 6) {
    // Trailers: mostly chili / bell
    return roll < 0.4 ? 'chili' : (roll < 0.8 ? 'bell' : (roll < 0.9 ? 'bubble' : 'slick'));
  } else {
    // Mid-pack: even mix
    const items = ['chili', 'bubble', 'slick', 'bell'];
    return items[Math.floor(rng.next() * items.length)];
  }
}

function angleDiff(a, b) {
  let diff = a - b;
  while (diff < -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  return diff;
}

function getPositionText(pos) {
  if (pos === 1) return '1st';
  if (pos === 2) return '2nd';
  if (pos === 3) return '3rd';
  return pos + 'th';
}
