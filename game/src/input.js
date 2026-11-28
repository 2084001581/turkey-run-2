// Keyboard + on-screen touch controls, in one place.
// Jump is an edge (one press = one jump); slide is held down for as long as it is pressed.
// The two big buttons are real DOM buttons so a phone can tap them — and so a test can tap
// them too. Keys: Space / ↑ / W jump, ↓ / S slide, Enter start or restart, P pause, M mute.
export function createInput(callbacks) {
  const state = {
    jumpQueued: false,
    slideHeld: false,
    jumpButton: null,
    slideButton: null,
  };

  function queueJump(source) {
    if (callbacks.onJump) callbacks.onJump(source);
    state.jumpQueued = true;
  }

  function setSlide(held, source) {
    state.slideHeld = held;
    if (callbacks.onSlide) callbacks.onSlide(held, source);
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      event.preventDefault();
      queueJump('keyboard');
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      event.preventDefault();
      setSlide(true, 'keyboard');
    } else if (code === 'Enter') {
      if (callbacks.onConfirm) callbacks.onConfirm('keyboard');
    } else if (code === 'KeyP' || code === 'Escape') {
      if (callbacks.onPause) callbacks.onPause('keyboard');
    } else if (code === 'KeyM') {
      if (callbacks.onMute) callbacks.onMute('keyboard');
    }
  }

  function onKeyUp(event) {
    const code = event.code;
    if (code === 'ArrowDown' || code === 'KeyS') setSlide(false, 'keyboard');
  }

  function bindButton(button, down, up) {
    if (!button) return;
    const press = (event) => {
      event.preventDefault();
      button.setPointerCapture?.(event.pointerId);
      down();
    };
    const release = (event) => {
      event.preventDefault();
      up();
    };
    button.addEventListener('pointerdown', press);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    // Keyboard focus on the button must still jump/slide, not scroll the page.
    button.addEventListener('keydown', (event) => {
      if (event.code === 'Space' || event.code === 'Enter') event.preventDefault();
    });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  state.jumpButton = document.getElementById('btn-jump');
  state.slideButton = document.getElementById('btn-slide');
  bindButton(
    state.jumpButton,
    () => queueJump('touch'),
    () => {},
  );
  bindButton(
    state.slideButton,
    () => setSlide(true, 'touch'),
    () => setSlide(false, 'touch'),
  );

  // The canvas itself is a third control: tap the right half to jump, the left to slide.
  const canvas = document.getElementById('game');
  if (canvas) {
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      if (x > rect.width / 2) queueJump('tap');
      else setSlide(true, 'tap');
    });
    canvas.addEventListener('pointerup', () => setSlide(false, 'tap'));
    canvas.addEventListener('pointercancel', () => setSlide(false, 'tap'));
  }

  return {
    /** True once since the last call, then cleared — the jump edge. */
    takeJump() {
      const jumped = state.jumpQueued;
      state.jumpQueued = false;
      return jumped;
    },
    get slideHeld() {
      return state.slideHeld;
    },
    get touchButtons() {
      return { jump: state.jumpButton, slide: state.slideButton };
    },
  };
}

/** Touch controls belong on phones and small screens; desktops keep the keyboard. */
export function touchControlsWanted() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(pointer: coarse)').matches) return true;
  if ('ontouchstart' in window) return true;
  return window.innerWidth < 760 || window.innerHeight < 560;
}
