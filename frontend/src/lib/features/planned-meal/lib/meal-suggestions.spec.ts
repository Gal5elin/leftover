import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FoodItem } from '#lib/features/food-item/index.js';
import {
  addSuggestedIngredient,
  canAddSuggestion,
  mealSuggestions,
  suggestionDate,
  type IngredientDraft,
} from './meal-suggestions.js';

const date = '2026-12-02';
const food = (overrides: Partial<FoodItem> = {}): FoodItem => ({
  id: 'a',
  name: 'Mleko',
  quantity: 0.5,
  reservedQuantity: 0,
  availableQuantity: overrides.quantity ?? 0.5,
  unit: 'l',
  category: 'DAIRY',
  expirationDate: date,
  expirationStatus: 'EXPIRING_SOON',
  ...overrides,
});
const draft = (overrides: Partial<IngredientDraft> = {}): IngredientDraft => ({
  key: 'row',
  name: '',
  quantity: '',
  unit: 'g',
  ...overrides,
});

afterEach(() => vi.useRealTimers());

describe('mealSuggestions', () => {
  it('uses the Ljubljana calendar day even before UTC midnight', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T23:30:00Z'));
    expect(suggestionDate()).toBe(date);
  });

  it('includes today and day three, excluding expired, later, undated and empty stock', () => {
    const items = [
      food({ id: 'today' }),
      food({ id: 'third', name: 'Sir', expirationDate: '2026-12-05' }),
      food({ id: 'fourth', expirationDate: '2026-12-06' }),
      food({ id: 'yesterday', expirationDate: '2026-12-01' }),
      food({ id: 'undated', expirationDate: null }),
      food({ id: 'zero', quantity: 0 }),
      food({ id: 'negative', quantity: -1 }),
    ];
    expect(mealSuggestions(items, [], date).map((item) => item.id)).toEqual(['today', 'third']);
  });

  it.each([
    ['2026-12-30', '2027-01-02', '2027-01-03'],
    ['2028-02-27', '2028-03-01', '2028-03-02'],
    ['2026-04-29', '2026-05-02', '2026-05-03'],
  ])('handles calendar boundaries from %s', (today, included, excluded) => {
    const allowed = food({ expirationDate: included });
    expect(mealSuggestions([food({ expirationDate: excluded }), allowed], [], today)).toEqual([
      allowed,
    ]);
  });

  it('returns at most five, soonest first, with stable ID ordering for equal dates', () => {
    const items = Array.from({ length: 7 }, (_, index) =>
      food({
        id: String(index),
        name: `Živilo ${index}`,
        expirationDate: index < 3 ? date : '2026-12-03',
      }),
    ).reverse();
    expect(mealSuggestions(items, [], date).map((item) => item.id)).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4',
    ]);
    expect(items[0].id).toBe('6');
  });

  it('offers the earliest individual record without summing quantities', () => {
    const earliest = food({ id: 'early', quantity: 0.25 });
    expect(
      mealSuggestions(
        [
          food({
            id: 'later',
            name: ' mleko ',
            unit: 'ml',
            quantity: 300,
            expirationDate: '2026-12-03',
          }),
          earliest,
        ],
        [],
        date,
      ),
    ).toEqual([earliest]);
  });

  it.each([
    ['g', 'kg'],
    ['ml', 'l'],
    ['kos', 'kos'],
    ['porcija', 'porcija'],
  ] as const)('excludes selected names with compatible units %s/%s', (stockUnit, selectedUnit) => {
    expect(
      mealSuggestions(
        [food({ name: 'MOKA', unit: stockUnit })],
        [{ name: ' moka ', unit: selectedUnit }],
        date,
      ),
    ).toEqual([]);
  });

  it('keeps the same name with an incompatible unit dimension', () => {
    const item = food({ unit: 'kos' });
    expect(mealSuggestions([item], [{ name: 'Mleko', unit: 'porcija' }], date)).toEqual([item]);
  });

  it('fills the five places after excluding selected foods and restores removed selections', () => {
    const items = Array.from({ length: 6 }, (_, index) =>
      food({ id: String(index), name: `Item ${index}` }),
    );
    expect(
      mealSuggestions(items, [{ name: 'Item 0', unit: 'ml' }], date).map((item) => item.id),
    ).toEqual(['1', '2', '3', '4', '5']);
    expect(mealSuggestions(items, [], date)[0]).toBe(items[0]);
    expect(mealSuggestions([], [], date)).toEqual([]);
  });
});

describe('adding a suggestion', () => {
  it('replaces an empty row with the full quantity in the original unit', () => {
    const original = [draft()];
    expect(addSuggestedIngredient(original, food(), 'new', 50)).toEqual([
      { key: 'new', name: 'Mleko', quantity: '0,5', unit: 'l' },
    ]);
    expect(original[0].name).toBe('');
  });

  it('preserves partially entered rows and appends the suggestion', () => {
    const rows = [draft({ name: 'Riž' }), draft({ key: 'quantity', quantity: '20' })];
    const result = addSuggestedIngredient(rows, food(), 'new', 50);
    expect(result.slice(0, 2)).toEqual(rows);
    expect(result[2]).toEqual({ key: 'new', name: 'Mleko', quantity: '0,5', unit: 'l' });
  });

  it('allows filling a whitespace-only empty row at the ingredient limit', () => {
    const rows = [draft({ name: ' ', quantity: ' ' })];
    expect(canAddSuggestion(rows, 1)).toBe(true);
    expect(addSuggestedIngredient(rows, food(), 'new', 1)).toHaveLength(1);
    expect(addSuggestedIngredient(rows, food(), 'new', 1)[0].name).toBe('Mleko');
  });

  it('blocks adding beyond the ingredient limit without changing existing input', () => {
    const rows = Array.from({ length: 50 }, (_, index) =>
      draft({ key: String(index), name: `Item ${index}` }),
    );
    expect(canAddSuggestion(rows, 50)).toBe(false);
    expect(addSuggestedIngredient(rows, food(), 'new', 50)).toBe(rows);
  });

  it('does not add an already selected food again', () => {
    const rows = [draft({ name: ' mleko ', unit: 'ml', quantity: '100' })];
    expect(addSuggestedIngredient(rows, food(), 'new', 50)).toBe(rows);
  });
});

describe('reserved suggestions', () => {
  it('hides fully reserved food and adds only the free amount', () => {
    expect(mealSuggestions([food({ availableQuantity: 0 })], [], date)).toEqual([]);
    const item = food({ reservedQuantity: 0.3, availableQuantity: 0.2 });
    expect(addSuggestedIngredient([draft()], item, 'new', 50)[0].quantity).toBe('0,2');
  });
});
