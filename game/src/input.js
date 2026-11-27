// input.js — ALPINE LIFELINE v14: keyboard controls.
// Written fresh. Arrows / WASD fly (pitch + bank), +/- throttle, 1/2 answer
// the live decision, P pauses. Any flight key hands the plane from the
// autopilot to the human pilot (main.js watches for it).
const keys = new Set();

export function initInput() {
  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
}

export function readInput() {
  const roll = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0)
    - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  const pitch = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0)
    - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
  const throttle = (keys.has('Equal') || keys.has('NumpadAdd') ? 1 : 0)
    - (keys.has('Minus') || keys.has('NumpadSubtract') ? 1 : 0);
  const decide = keys.has('Digit1') ? 1 : keys.has('Digit2') ? 2 : 0;
  const anyFlight = roll !== 0 || pitch !== 0 || throttle !== 0;
  return { roll, pitch, throttle, decide, anyFlight };
}
