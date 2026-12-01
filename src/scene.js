import * as THREE from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { buildFigure } from "./figure.js";
import { apply4, multiply4, translate4, rotateX4, rotateY4, rotateZ4 } from "./matrix4.js";
import { trimetryX0, toScreen } from "./projection.js";

export const AXIS_LEN = 150;
const CAM_CENTER = { x: 0, y: 35 };

// Матриця положення фігури: поворот навколо ВЛАСНОГО центру c, потім зсув.
//   M = T(−c) · Rx · Ry · Rz · T(c) · T(t)
export function modelMatrix(pose, center) {
  let M = translate4(-center.x, -center.y, -center.z);
  M = multiply4(M, rotateX4(pose.rx));
  M = multiply4(M, rotateY4(pose.ry));
  M = multiply4(M, rotateZ4(pose.rz));
  M = multiply4(M, translate4(center.x, center.y, center.z));
  M = multiply4(M, translate4(pose.tx, pose.ty, pose.tz));
  return M;
}

export function createScene(container, state) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  container.appendChild(renderer.domElement);

  const labels = document.createElement("canvas");
  labels.className = "labels";
  container.appendChild(labels);
  const lctx = labels.getContext("2d");

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  camera.position.z = 5;

  const mats = [];
  const mkMat = (color, width) => {
    const m = new LineMaterial({ color, linewidth: width, depthTest: false });
    mats.push(m);
    return m;
  };
  const figMat = mkMat(0x111111, 1.8);
  const axisMats = { x: mkMat(0xe53935, 2.4), y: mkMat(0x2ca02c, 2.4), z: mkMat(0x1e56e8, 2.4) };
  const axisMat = new LineMaterial({ color: 0x8a8f98, linewidth: 1, depthTest: false, dashed: true, dashSize: 4, gapSize: 3 });
  mats.push(axisMat);

  const figLines = new LineSegments2(new LineSegmentsGeometry(), figMat);
  const figAxis = new Line2(new LineGeometry(), axisMat);
  const axes = {};
  for (const k of ["x", "y", "z"]) {
    axes[k] = new Line2(new LineGeometry(), axisMats[k]);
    axes[k].frustumCulled = false;
    scene.add(axes[k]);
  }
  const centerDot = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.PointsMaterial({ color: 0xff2d6f, size: 9, sizeAttenuation: false, depthTest: false })
  );
  [figLines, figAxis, centerDot].forEach((o) => {
    o.frustumCulled = false;
    scene.add(o);
  });
  figLines.renderOrder = 2;
  figAxis.renderOrder = 1;
  centerDot.renderOrder = 3;

  let view = { w: 1, h: 1 };
  function fit() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h);
    mats.forEach((m) => m.resolution.set(w, h));
    const halfY = 110 / state.zoom;
    const halfX = halfY * (w / h);
    camera.left = CAM_CENTER.x - halfX;
    camera.right = CAM_CENTER.x + halfX;
    camera.top = CAM_CENTER.y + halfY;
    camera.bottom = CAM_CENTER.y - halfY;
    camera.updateProjectionMatrix();
    view = { w, h };
  }

  // 3D точки → матриця проекції → екранні точки (x, y) → масив для LineGeometry
  const flat2 = (pts) => pts.flatMap((p) => [p.x, p.y, 0]);

  // Повертає матрицю проекції та інші дані, потрібні інтерфейсу
  function update() {
    const P = trimetryX0(state.proj.beta, state.proj.gamma);
    const fig = buildFigure(state.fig);
    const M = modelMatrix(state.pose, fig.center);
    const proj = (p) => toScreen(apply4(p, P));
    const toWorldThenScreen = (p) => proj(apply4(p, M));

    // ребра тіла
    const V = fig.verts.map(toWorldThenScreen);
    const seg = [];
    fig.edges.forEach(([a, b]) => seg.push(V[a].x, V[a].y, 0, V[b].x, V[b].y, 0));
    figLines.geometry.dispose();
    figLines.geometry = new LineSegmentsGeometry();
    figLines.geometry.setPositions(seg);

    // вісь фігури та центр
    figAxis.geometry.dispose();
    figAxis.geometry = new LineGeometry();
    figAxis.geometry.setPositions(flat2(fig.axis.map(toWorldThenScreen)));
    figAxis.computeLineDistances();
    figAxis.visible = state.show.center;
    const c = toWorldThenScreen(fig.center);
    centerDot.geometry.dispose();
    centerDot.geometry = new THREE.BufferGeometry();
    centerDot.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([c.x, c.y, 0]), 3));
    centerDot.visible = state.show.center;

    // осі координат (проектуються тією ж матрицею; фігурі зсув/поворот не діють)
    const O = proj({ x: 0, y: 0, z: 0 });
    const tips = {
      x: proj({ x: AXIS_LEN, y: 0, z: 0 }),
      y: proj({ x: 0, y: AXIS_LEN, z: 0 }),
      z: proj({ x: 0, y: 0, z: AXIS_LEN }),
    };
    for (const k of ["x", "y", "z"]) {
      axes[k].geometry.dispose();
      axes[k].geometry = new LineGeometry();
      axes[k].geometry.setPositions(flat2([O, tips[k]]));
      axes[k].visible = state.show.axes;
    }
    return { P, tips, O };
  }

  function drawLabels(tips) {
    const dpr = window.devicePixelRatio || 1;
    const { w, h } = view;
    if (labels.width !== Math.round(w * dpr) || labels.height !== Math.round(h * dpr)) {
      labels.width = Math.round(w * dpr);
      labels.height = Math.round(h * dpr);
      labels.style.width = w + "px";
      labels.style.height = h + "px";
    }
    lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lctx.clearRect(0, 0, w, h);
    if (!state.show.axes) return;
    const sx = (x) => ((x - camera.left) / (camera.right - camera.left)) * w;
    const sy = (y) => ((camera.top - y) / (camera.top - camera.bottom)) * h;
    lctx.font = "bold 13px system-ui, sans-serif";
    lctx.textAlign = "center";
    lctx.textBaseline = "middle";
    const colors = { x: "#e53935", y: "#2ca02c", z: "#1e56e8" };
    for (const k of ["x", "y", "z"]) {
      const t = tips[k];
      // підпис трохи далі за кінець осі; якщо вісь майже точка — не підписуємо
      lctx.fillStyle = colors[k];
      lctx.fillText(k.toUpperCase(), sx(t.x) + (t.x > 0.5 ? 10 : t.x < -0.5 ? -10 : 0), sy(t.y) + (t.y > 0.5 ? -10 : 10));
    }
  }

  function render() {
    fit();
    const info = update();
    renderer.render(scene, camera);
    drawLabels(info.tips);
    return info;
  }
  window.addEventListener("resize", render);
  return { render };
}
