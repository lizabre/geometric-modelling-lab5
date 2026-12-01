import { FIG_DEFAULTS } from "./figure.js";
import { createScene } from "./scene.js";
import { bindUI } from "./ui.js";

export const PROJ_DEFAULTS = { beta: 40, gamma: -30 }; // кути проекції: Oy, Oz
export const zeroPose = () => ({ tx: 0, ty: 0, tz: 0, rx: 0, ry: 0, rz: 0 });

const state = {
  proj: { ...PROJ_DEFAULTS },
  fig: { ...FIG_DEFAULTS },
  pose: zeroPose(), // накопичене положення фігури (зсув + кути навколо власного центру)
  off: zeroPose(), // значення полів «Translation / Rotation offset» для кнопки «Застосувати»
  show: { axes: true, center: true },
  zoom: 1,
};
const app = createScene(document.getElementById("stage"), state);
bindUI(state, app);
