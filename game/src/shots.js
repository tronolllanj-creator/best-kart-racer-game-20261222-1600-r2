import { LAP_LEN, pointAt } from './track.js';
import { createWorld } from './world.js';

export function stageShot /* deterministic screenshot staging */(state, shot, rng) {
  const place = (state, id, totalDist, lateral, speed) => {
    const r = state.racers.find(x => x.id === id);
    if (!r) return;
    r.totalDist = totalDist;
    r.lap = Math.min(3, Math.floor(totalDist / LAP_LEN) + 1);
    const pt = pointAt(totalDist, lateral);
    r.x = pt.x;
    r.y = pt.y;
    r.angle = pt.angle;
    r.speed = speed;
    r.lateral = lateral;
  };

  const finishStaging = state => {
    state.racers.forEach(r => {
      r.lap = Math.min(3, Math.floor(r.totalDist / LAP_LEN) + 1);
    });
    state.racers.sort((a, b) => b.totalDist - a.totalDist);
    state.standings = state.racers.map(r => r.id);
    state.racers.forEach((r, idx) => {
      r.position = idx + 1;
    });
  };

  // Reset state to base world first
  const baseWorld = createWorld(rng, 12345);
  Object.assign(state, baseWorld);

  if (shot === 'start') {
    state.phase = 'title';
    state.countdown = 3;
    state.raceTime = 0;
    state.message = '';
    state.messageTime = 0;
    // Player is 4th on grid, grid starts around -100 to -300 back from start line
    const p = state.racers.find(r => r.isPlayer);
    const others = state.racers.filter(r => !r.isPlayer);
    // Stagger all 8 karts on the grid
    const gridDistances = [0, -30, -30, -60, -60, -90, -90, -120];
    const gridLaterals = [-45, 45, -45, 45, -45, 45, -45, 45];
    place(state, p.id, -60, 45, 0);
    others.forEach((r, idx) => {
      const dIdx = idx === 0 ? 0 : idx === 1 ? 1 : idx === 2 ? 2 : idx === 3 ? 4 : idx === 4 ? 5 : idx === 5 ? 6 : 7;
      place(state, r.id, gridDistances[dIdx], gridLaterals[dIdx], 0);
    });
    finishStaging(state);
    return { screen: 'title' };
  }

  if (shot === 'play') {
    state.phase = 'play';
    state.raceTime = 74.2;
    state.lastLap = 41.2;
    const p = state.racers.find(r => r.isPlayer);
    const others = state.racers.filter(r => !r.isPlayer);

    place(state, p.id, LAP_LEN * 1.35, -30, 470);
    p.item = 'chili';
    p.boostTimer = 1.4;
    p.petals = 6;

    const offsets = [210, 95, -80, -190, -320, -470, -640];
    others.forEach((r, idx) => {
      const off = offsets[idx] || (-100 * (idx + 1));
      place(state, r.id, LAP_LEN * 1.35 + off, (idx % 2 === 0 ? 40 : -40), 380 + (idx * 10) % 70);
      if (idx === 0) { r.item = 'bubble'; }
      if (idx === 1) { r.item = 'slick'; }
    });

    // Slick behind the player
    state.slicks.push({
      x: pointAt(LAP_LEN * 1.35 - 120, 10).x,
      y: pointAt(LAP_LEN * 1.35 - 120, 10).y,
      owner: others[2].id,
      age: 0.5
    });

    state.message = 'Chili boost!';
    state.messageTime = 1.6;
    finishStaging(state);
    return { screen: 'play' };
  }

  if (shot === 'rush') {
    state.phase = 'play';
    state.raceTime = 168.5;
    state.lastLap = 39.8;
    const p = state.racers.find(r => r.isPlayer);
    const others = state.racers.filter(r => !r.isPlayer);

    place(state, p.id, LAP_LEN * 2.82, 34, 455);
    p.drift = true;
    p.driftCharge = 0.92;
    p.shieldTimer = 5;
    p.item = 'bell';
    p.petals = 14;

    // Leader 120 ahead, others behind
    const offsets = [120, -90, -180, -280, -400, -550, -700]; // leader 120 ahead, player 2nd
    others.forEach((r, idx) => {
      const off = offsets[idx];
      place(state, r.id, LAP_LEN * 2.82 + off, (idx % 2 === 0 ? -50 : 50), 400);
    });

    state.slicks.push({
      x: pointAt(LAP_LEN * 2.82 - 160, -20).x,
      y: pointAt(LAP_LEN * 2.82 - 160, -20).y,
      owner: p.id,
      age: 1.0
    });

    state.message = 'FINAL LAP!';
    state.messageTime = 2;
    finishStaging(state);
    return { screen: 'play' };
  }

  if (shot === 'end') {
    state.phase = 'finished';
    state.raceTime = 201.4;
    const p = state.racers.find(r => r.isPlayer);
    const others = state.racers.filter(r => !r.isPlayer);

    place(state, p.id, LAP_LEN * 3 + 130, 0, 300);
    p.finished = true;
    p.finishTime = 201.4;
    p.petals = 17;

    others.forEach((r, idx) => {
      r.finished = true;
      r.finishTime = 203.9 + idx * 1.7; // the whole field crosses behind the winner
    });

    const offsets = [-140, -260, -380, -520, -680, -820, -980];
    others.forEach((r, idx) => {
      place(state, r.id, LAP_LEN * 3 + offsets[idx], (idx % 2 === 0 ? 50 : -50), 200);
    });

    // Confetti particles around player
    for (let i = 0; i < 60; i++) {
      const angle = rng.range(0, Math.PI * 2);
      const speed = rng.range(50, 200);
      state.particles.push({
        x: p.x + rng.range(-30, 30),
        y: p.y + rng.range(-30, 30),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.2, // confetti alive in the finish shot
        maxLife: 1.5,
        color: rng.pick(['#ff3366', '#ffcc00', '#33ccff', '#33ff66', '#cc33ff']),
        size: rng.range(3, 7)
      });
    }

    state.message = '1st - SUNPETAL CHAMPION!';
    state.messageTime = 3;
    finishStaging(state);
    return { screen: 'finished' };
  }

  finishStaging(state);
  return { screen: 'play' };
}
