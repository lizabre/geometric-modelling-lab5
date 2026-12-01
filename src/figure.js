// ============================================================================
// Грановане тіло: зірчаста призма (n-променева зірка, видавлена вздовж осі Y).
// Параметри: кількість променів, масштаб (зовнішній радіус), відношення
// внутрішнього радіуса до зовнішнього, висота, кут скручування верхньої грані.
// Тіло задане вершинами та ребрами; власний центр — точка всередині фігури.
// ============================================================================
export const FIG_DEFAULTS = { scale: 40, height: 90, points: 5, ratio: 0.45, twist: 0 };

export function buildFigure({ scale, height, points, ratio, twist }) {
  const n = Math.max(3, Math.round(points));
  const N = 2 * n; // вершин у кільці: n зовнішніх та n внутрішніх
  const verts = [];
  const ring = (y, twistDeg) => {
    for (let i = 0; i < N; i++) {
      const rad = i % 2 === 0 ? scale : scale * ratio;
      const a = Math.PI / 2 + (i * Math.PI) / n + (twistDeg * Math.PI) / 180;
      verts.push({ x: rad * Math.cos(a), y, z: rad * Math.sin(a) });
    }
  };
  ring(0, 0); // нижня основа
  ring(height, twist); // верхня основа
  const edges = [];
  for (let i = 0; i < N; i++) {
    edges.push([i, (i + 1) % N]); // нижня зірка
    edges.push([N + i, N + ((i + 1) % N)]); // верхня зірка
    edges.push([i, N + i]); // бічні ребра
  }
  return {
    verts,
    edges,
    center: { x: 0, y: height / 2, z: 0 }, // точка всередині фігури — центр власних обертань
    axis: [{ x: 0, y: 0, z: 0 }, { x: 0, y: height, z: 0 }], // вісь фігури
  };
}
