// Единая матрица weight: complexity (1=low, 2=medium, 3=high) × volume (1=small, 2=medium, 3=large).
// Источник: статья Владельца «Оценка задач в Scrum: со Story Points и без».
// Диапазон weight: 1–13; 13+ — сигнал декомпозировать, а не оценивать выше.
export const WEIGHT_MATRIX = [
  [1, 3, 5],
  [3, 5, 8],
  [5, 8, 13]
];

export function calcWeight(complexity, volume) {
  if (!Number.isInteger(complexity) || !Number.isInteger(volume)) return null;
  if (complexity < 1 || complexity > 3 || volume < 1 || volume > 3) return null;
  return WEIGHT_MATRIX[complexity - 1][volume - 1];
}
