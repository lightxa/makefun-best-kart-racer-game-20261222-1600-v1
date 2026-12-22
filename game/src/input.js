// Keyboard and mouse input: arrows or WASD drive, Shift drifts,
// Space or E uses the held item, mouse hold steers toward the pointer.
export function createInput(canvas, onAction) {
  const keys = new Set();
  const input = {
    left: false, right: false, up: false, down: false,
    drift: false, mouseSteer: 0, mouseDown: false,
  };

  function refresh() {
    input.left = keys.has('arrowleft') || keys.has('a');
    input.right = keys.has('arrowright') || keys.has('d');
    input.up = keys.has('arrowup') || keys.has('w');
    input.down = keys.has('arrowdown') || keys.has('s');
    input.drift = keys.has('shift');
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
    if (!e.repeat && (k === ' ' || k === 'e')) onAction('item');
    if (!e.repeat && k === 'enter') onAction('confirm');
    if (!e.repeat && k === 'r') onAction('restart');
    if (!e.repeat && k === 'p') onAction('pause');
    keys.add(k);
    refresh();
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); refresh(); });
  window.addEventListener('blur', () => { keys.clear(); input.mouseDown = false; refresh(); });

  canvas.addEventListener('pointerdown', (e) => {
    input.mouseDown = true;
    input.mouseSteer = (e.clientX / window.innerWidth) * 2 - 1;
    onAction('pointer');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (input.mouseDown) input.mouseSteer = (e.clientX / window.innerWidth) * 2 - 1;
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; input.mouseSteer = 0; });

  return input;
}
