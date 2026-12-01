// ============================================================================
// Анімація зміни параметра тіла разом зі зміною його положення в просторі.
//  • один параметр фігури (висота, масштаб, скручування, ...) ходить між
//    заданими мінімумом і максимумом туди-назад;
//  • одночасно кожен кадр до положення додається зсув і поворот за осями XYZ
//    (значення задаються «за секунду», тому швидкість не залежить від частоти кадрів);
//  • зсув іде туди-назад у межах ±limit, щоб фігура не залишала екран.
// ============================================================================
export function createAnimator(state, onFrame) {
  const cfg = {
    running: false,
    param: "height",
    min: 30,
    max: 120,
    rate: 40, // одиниць параметра за секунду
    dir: 1,
    dT: { x: 0, y: 0, z: 0 }, // зсув за секунду
    dR: { x: 0, y: 40, z: 0 }, // поворот навколо власних осей, °/с
    limit: 60, // межа зсуву (туди-назад)
    tDir: 1,
  };

  function tick(dt) {
    const f = state.fig;
    const lo = Math.min(cfg.min, cfg.max);
    const hi = Math.max(cfg.min, cfg.max);
    let v = f[cfg.param] + cfg.dir * cfg.rate * dt;
    if (v >= hi) { v = hi; cfg.dir = -1; }
    else if (v <= lo) { v = lo; cfg.dir = 1; }
    f[cfg.param] = v;

    const p = state.pose;
    p.tx += cfg.tDir * cfg.dT.x * dt;
    p.ty += cfg.tDir * cfg.dT.y * dt;
    p.tz += cfg.tDir * cfg.dT.z * dt;
    if (Math.max(Math.abs(p.tx), Math.abs(p.ty), Math.abs(p.tz)) > cfg.limit) cfg.tDir *= -1;
    p.rx = (p.rx + cfg.dR.x * dt) % 360;
    p.ry = (p.ry + cfg.dR.y * dt) % 360;
    p.rz = (p.rz + cfg.dR.z * dt) % 360;
  }

  let last = 0;
  let raf = 0;
  function loop(now) {
    if (!cfg.running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tick(dt);
    onFrame();
    raf = requestAnimationFrame(loop);
  }
  return {
    cfg,
    start() {
      if (cfg.running) return;
      cfg.running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    },
    stop() {
      cfg.running = false;
      cancelAnimationFrame(raf);
    },
  };
}
