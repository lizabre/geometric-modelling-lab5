// ============================================================================
// Матриці 4×4 для однорідних координат у просторі. Рядкова конвенція:  [x' y' z' 1] = [x y z 1] · M.
// multiply4(A, B) = «спочатку A, потім B» (добуток A·B).
// Повороти — праві.
// ============================================================================
const rad = (d) => (d * Math.PI) / 180;

export const identity4 = () => [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 0, 0, 1],
];

export function multiply4(A, B) {
  const C = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 4; k++) C[i][j] += A[i][k] * B[k][j];
  return C;
}

export const translate4 = (dx, dy, dz) => [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [dx, dy, dz, 1],
];

export function rotateX4(deg) {
  const c = Math.cos(rad(deg)),
    s = Math.sin(rad(deg));
  return [
    [1, 0, 0, 0],
    [0, c, s, 0],
    [0, -s, c, 0],
    [0, 0, 0, 1],
  ];
}
export function rotateY4(deg) {
  const c = Math.cos(rad(deg)),
    s = Math.sin(rad(deg));
  return [
    [c, 0, -s, 0],
    [0, 1, 0, 0],
    [s, 0, c, 0],
    [0, 0, 0, 1],
  ];
}
export function rotateZ4(deg) {
  const c = Math.cos(rad(deg)),
    s = Math.sin(rad(deg));
  return [
    [c, s, 0, 0],
    [-s, c, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1],
  ];
}

// Точка {x, y, z} × матриця (з діленням на w — потрібно для перспективних проекцій)
export function apply4(p, M) {
  const x = p.x * M[0][0] + p.y * M[1][0] + p.z * M[2][0] + M[3][0];
  const y = p.x * M[0][1] + p.y * M[1][1] + p.z * M[2][1] + M[3][1];
  const z = p.x * M[0][2] + p.y * M[1][2] + p.z * M[2][2] + M[3][2];
  const w = p.x * M[0][3] + p.y * M[1][3] + p.z * M[2][3] + M[3][3];
  return w !== 0 && w !== 1 ? { x: x / w, y: y / w, z: z / w } : { x, y, z };
}
