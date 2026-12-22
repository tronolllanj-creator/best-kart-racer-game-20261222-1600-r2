export function createInput(canvas) {
  const keys = Object.create(null);
  const actions = Object.create(null);
  let mouseX = 640;
  let mouseDown = false;
  let mouseItemTriggered = false;
  let touchLeft = false;
  let touchRight = false;
  let touchThrottle = false;
  let touchItemTriggered = false;

  function handleKey(e, isDown) {
    const code = e.code;
    const key = e.key.toLowerCase();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    
    let matched = false;
    if (code === 'ArrowLeft' || key === 'a') { keys.left = isDown; matched = true; }
    if (code === 'ArrowRight' || key === 'd') { keys.right = isDown; matched = true; }
    if (code === 'ArrowUp' || key === 'w') { keys.up = isDown; matched = true; }
    if (code === 'ArrowDown' || key === 's') { keys.down = isDown; matched = true; }
    if (code === 'ShiftLeft' || code === 'ShiftRight') { keys.shift = isDown; matched = true; }
    
    if (isDown) {
      if (code === 'Space') { keys.space = true; matched = true; }
      if (code === 'Enter') { actions.confirm = true; matched = true; }
      if (code === 'KeyP' || code === 'Escape') { actions.pause = true; matched = true; }
      if (code === 'KeyR') { actions.restart = true; matched = true; }
      if (code === 'KeyM') { actions.mute = true; matched = true; }
    }
    if (!isDown && code === 'Space') {
      keys.space = false;
    }
  }

  window.addEventListener('keydown', e => handleKey(e, true)); // arrows, WASD, Shift, Space
  window.addEventListener('keyup', e => handleKey(e, false));

  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    mouseX = (e.clientX - rect.left) * scaleX;
  });

  canvas.addEventListener('mousedown', e => {
    if (e.button === 0) {
      mouseDown = true;
      mouseItemTriggered = true;
    }
  });
  canvas.addEventListener('mouseup', e => {
    if (e.button === 0) {
      mouseDown = false;
    }
  });

  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    touchThrottle = true;
    updateTouches(e);
    if (e.touches.length >= 2) {
      touchItemTriggered = true;
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    updateTouches(e);
  }, { passive: false });

  canvas.addEventListener('touchend', e => {
    e.preventDefault();
    updateTouches(e);
    if (e.touches.length === 0) {
      touchThrottle = false;
      touchLeft = false;
      touchRight = false;
    }
  }, { passive: false });

  function updateTouches(e) {
    touchLeft = false;
    touchRight = false;
    const rect = canvas.getBoundingClientRect();
    for (let i = 0; i < e.touches.length; i++) {
      const x = (e.touches[i].clientX - rect.left) * (1280 / rect.width);
      if (x < 640) touchLeft = true;
      else touchRight = true;
    }
  }

  return {
    snapshot() {
      let steer = 0;
      if (keys.left) steer -= 1;
      if (keys.right) steer += 1;
      if (touchLeft) steer -= 1;
      if (touchRight) steer += 1;
      if (mouseDown && steer === 0) {
        steer = Math.max(-1, Math.min(1, (mouseX - 640) / 260));
      }
      steer = Math.max(-1, Math.min(1, steer));

      let throttle = !!keys.up || mouseDown || touchThrottle;
      let brake = !!keys.down;
      let drift = !!keys.shift;
      
      let itemPress = !!keys.space || mouseItemTriggered || touchItemTriggered;
      mouseItemTriggered = false;
      touchItemTriggered = false;
      keys.space = false;

      return { steer, throttle, brake, drift, itemPress };
    },
    takeAction(name) {
      const val = !!actions[name];
      actions[name] = false;
      return val;
    }
  };
}
