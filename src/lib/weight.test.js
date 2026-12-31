import { describe, it, expect } from 'vitest';
import { WEIGHT_MATRIX, calcWeight } from './weight.js';

describe('матрица weight', () => {
  it('все 9 ячеек дают верный weight', () => {
    expect(WEIGHT_MATRIX).toEqual([
      [1, 3, 5],
      [3, 5, 8],
      [5, 8, 13]
    ]);
  });

  it('calcWeight индексирует матрицу: complexity × volume', () => {
    for (let complexity = 1; complexity <= 3; complexity++) {
      for (let volume = 1; volume <= 3; volume++) {
        expect(calcWeight(complexity, volume)).toBe(WEIGHT_MATRIX[complexity - 1][volume - 1]);
      }
    }
  });

  it('диапазон weight — 1–13', () => {
    const values = WEIGHT_MATRIX.flat();
    expect(Math.min(...values)).toBe(1);
    expect(Math.max(...values)).toBe(13);
  });

  it('нечеловые значения возвращают null вместо исключения', () => {
    expect(calcWeight(1.5, 1)).toBeNull();
    expect(calcWeight(1, 2.5)).toBeNull();
    expect(calcWeight('2', 1)).toBeNull();
  });

  it('вне диапазона 1–3 возвращает null', () => {
    expect(calcWeight(0, 1)).toBeNull();
    expect(calcWeight(4, 2)).toBeNull();
    expect(calcWeight(2, 0)).toBeNull();
    expect(calcWeight(2, 4)).toBeNull();
  });
});
