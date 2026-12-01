import { FIG_DEFAULTS } from "./figure.js";
import { createAnimator } from "./animation.js";
import { trimetryX0, distortion } from "./projection.js";
import { PROJ_DEFAULTS, zeroPose } from "./main.js";

const PARAM_DEFAULTS = {
  height: { min: 30, max: 120, rate: 40 },
  scale: { min: 15, max: 60, rate: 20 },
  twist: { min: -90, max: 90, rate: 60 },
  ratio: { min: 0.25, max: 0.8, rate: 0.3 },
};

export function bindUI(state, app) {
  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const animator = createAnimator(state, () => {
    syncInputs();
    app.render();
  });
  const cfg = animator.cfg;

  // [id, об'єкт, ключ, мін, макс, знаків після коми]
  const bindings = [
    ["beta", state.proj, "beta", -360, 360, 1],
    ["gamma", state.proj, "gamma", -360, 360, 1],
    ["scale", state.fig, "scale", 1, 200, 1],
    ["height", state.fig, "height", 1, 400, 1],
    ["points", state.fig, "points", 3, 16, 0],
    ["ratio", state.fig, "ratio", 0.1, 0.95, 2],
    ["twist", state.fig, "twist", -360, 360, 1],
    ["otx", state.off, "tx", -500, 500, 1],
    ["oty", state.off, "ty", -500, 500, 1],
    ["otz", state.off, "tz", -500, 500, 1],
    ["orx", state.off, "rx", -360, 360, 1],
    ["ory", state.off, "ry", -360, 360, 1],
    ["orz", state.off, "rz", -360, 360, 1],
    ["aMin", cfg, "min", -1000, 1000, 2],
    ["aMax", cfg, "max", -1000, 1000, 2],
    ["aRate", cfg, "rate", 0.01, 500, 2],
    ["adtx", cfg.dT, "x", -500, 500, 1],
    ["adty", cfg.dT, "y", -500, 500, 1],
    ["adtz", cfg.dT, "z", -500, 500, 1],
    ["adrx", cfg.dR, "x", -720, 720, 1],
    ["adry", cfg.dR, "y", -720, 720, 1],
    ["adrz", cfg.dR, "z", -720, 720, 1],
    ["aLimit", cfg, "limit", 1, 500, 0],
  ];

  const f = (v, d = 2) => (+v).toFixed(d);

  function syncInputs() {
    bindings.forEach(([id, obj, key, , , dp]) => {
      const el = $(id);
      if (document.activeElement !== el) el.value = +obj[key].toFixed(dp);
    });
    const p = state.pose;
    $("roT").textContent = `${f(p.tx, 1)}; ${f(p.ty, 1)}; ${f(p.tz, 1)}`;
    $("roR").textContent = `${f(((p.rx % 360) + 360) % 360, 0)}°; ${f(((p.ry % 360) + 360) % 360, 0)}°; ${f(((p.rz % 360) + 360) % 360, 0)}°`;
    // матриця проекції та коефіцієнти спотворення
    const M = trimetryX0(state.proj.beta, state.proj.gamma);
    $("matrix").innerHTML = M.flat().map((v) => `<span>${f(Math.abs(v) < 5e-10 ? 0 : v, 3)}</span>`).join("");
    const k = distortion(M);
    $("kx").textContent = f(k.x, 3);
    $("ky").textContent = f(k.y, 3);
    $("kz").textContent = f(k.z, 3);
  }

  bindings.forEach(([id, obj, key, lo, hi, dp]) => {
    $(id).addEventListener("input", () => {
      const v = parseFloat($(id).value);
      if (!Number.isFinite(v)) return; // порожнє поле — чекаємо на ввід
      obj[key] = clamp(dp === 0 ? Math.round(v) : v, lo, hi);
      app.render();
      syncInputs();
    });
    $(id).addEventListener("blur", syncInputs); // повертаємо коректне (обмежене) значення
  });

  // готові види проекції
  document.querySelectorAll("[data-view]").forEach((b) =>
    b.addEventListener("click", () => {
      const [be, ga] = b.dataset.view.split(",").map(Number);
      state.proj.beta = be;
      state.proj.gamma = ga;
      app.render();
      syncInputs();
    })
  );

  // «Apply» — додати offset до накопиченого положення; «Default» — повернути все
  $("apply").addEventListener("click", () => {
    const p = state.pose, o = state.off;
    p.tx += o.tx; p.ty += o.ty; p.tz += o.tz;
    p.rx += o.rx; p.ry += o.ry; p.rz += o.rz;
    app.render();
    syncInputs();
  });
  $("defaultBtn").addEventListener("click", () => {
    animator.stop();
    $("animBtn").textContent = "▶ Animation";
    $("animBtn").classList.remove("playing");
    state.pose = zeroPose();
    Object.assign(state.off, zeroPose());
    Object.assign(state.fig, FIG_DEFAULTS);
    Object.assign(state.proj, PROJ_DEFAULTS);
    cfg.dir = 1;
    cfg.tDir = 1;
    app.render();
    syncInputs();
  });

  // ---- анімація ----
  $("animParam").addEventListener("change", (e) => {
    cfg.param = e.target.value;
    Object.assign(cfg, PARAM_DEFAULTS[cfg.param]);
    cfg.dir = 1;
    syncInputs();
  });
  $("animBtn").addEventListener("click", () => {
    if (cfg.running) animator.stop();
    else {
      // старт з коректного значення всередині [min, max]
      const lo = Math.min(cfg.min, cfg.max), hi = Math.max(cfg.min, cfg.max);
      state.fig[cfg.param] = clamp(state.fig[cfg.param], lo, hi);
      animator.start();
    }
    $("animBtn").textContent = cfg.running ? "⏸ Stop" : "▶ Animation";
    $("animBtn").classList.toggle("playing", cfg.running);
  });

  // ---- вигляд ----
  $("showAxes").addEventListener("change", (e) => { state.show.axes = e.target.checked; app.render(); });
  $("showCenter").addEventListener("change", (e) => { state.show.center = e.target.checked; app.render(); });
  $("zoom").addEventListener("input", (e) => {
    state.zoom = parseFloat(e.target.value);
    $("zoomVal").textContent = "×" + state.zoom.toFixed(1);
    app.render();
  });

  syncInputs();
  app.render();
}
