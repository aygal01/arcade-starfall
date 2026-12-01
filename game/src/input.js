// STARFALL input: keyboard + mouse, in canvas coordinates.
// One clear job: read the player's controls and expose them to the game.

const Input = {
  keys: {},
  mouseX: GAME_WIDTH / 2,
  mouseY: GAME_HEIGHT / 2 - 120,
  mouseDown: false,
  pressed: {}, // keys pressed since last consume (edge-triggered)

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!this.keys[e.key]) this.pressed[e.key] = true;
      this.keys[e.key] = true;
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key] = false; });
    window.addEventListener('blur', () => { this.keys = {}; this.mouseDown = false; });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (GAME_WIDTH / r.width);
      this.mouseY = (e.clientY - r.top) * (GAME_HEIGHT / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.mouseDown = true;
      this.pressed['__mouse__'] = true;
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (GAME_WIDTH / r.width);
      this.mouseY = (e.clientY - r.top) * (GAME_HEIGHT / r.height);
    });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  down(key) { return !!this.keys[key]; },
  axis() {
    let x = 0, y = 0;
    if (this.down('ArrowLeft') || this.down('a') || this.down('A')) x -= 1;
    if (this.down('ArrowRight') || this.down('d') || this.down('D')) x += 1;
    if (this.down('ArrowUp') || this.down('w') || this.down('W')) y -= 1;
    if (this.down('ArrowDown') || this.down('s') || this.down('S')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  },
  firing() { return this.mouseDown || this.down(' '); },
  consumePressed(key) {
    const hit = !!this.pressed[key];
    if (hit) this.pressed[key] = false;
    return hit;
  },
  consumeClick() { return this.consumePressed('__mouse__'); },
  clearPressed() { this.pressed = {}; },
};
