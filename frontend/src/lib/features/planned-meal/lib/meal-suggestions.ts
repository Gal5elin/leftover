import { parseDate, today } from '@internationalized/date';
import type { FoodItem, FoodUnit } from '#lib/features/food-item/index.js';

export interface IngredientDraft {
  key: string;
  name: string;
  quantity: string;
  unit: FoodUnit;
}

type IngredientIdentity = Pick<IngredientDraft, 'name' | 'unit'>;

const dimensions: Record<FoodUnit, string> = {
  g: 'mass',
  kg: 'mass',
  ml: 'volume',
  l: 'volume',
  kos: 'piece',
  porcija: 'portion',
};

function ingredientKey(ingredient: IngredientIdentity): string {
  return `${ingredient.name.trim().toLocaleLowerCase('sl')}|${dimensions[ingredient.unit]}`;
}

export function suggestionDate(): string {
  return today('Europe/Ljubljana').toString();
}

export function mealSuggestions(
  items: FoodItem[],
  ingredients: IngredientIdentity[],
  date: string,
): FoodItem[] {
  const lastDate = parseDate(date).add({ days: 3 }).toString();
  const selected = new Set(ingredients.map(ingredientKey));
  const candidates = items
    .filter(
      (item) =>
        item.availableQuantity > 0 &&
        item.expirationDate !== null &&
        item.expirationDate >= date &&
        item.expirationDate <= lastDate,
    )
    .sort((a, b) => a.expirationDate!.localeCompare(b.expirationDate!) || a.id.localeCompare(b.id));

  const suggestions: FoodItem[] = [];
  for (const item of candidates) {
    const key = ingredientKey(item);
    if (selected.has(key)) continue;
    selected.add(key);
    suggestions.push(item);
    if (suggestions.length === 5) break;
  }
  return suggestions;
}

const isEmpty = (row: IngredientDraft) => row.name.trim() === '' && row.quantity.trim() === '';

export function canAddSuggestion(rows: IngredientDraft[], maximum: number): boolean {
  return rows.length < maximum || rows.some(isEmpty);
}

export function addSuggestedIngredient(
  rows: IngredientDraft[],
  item: FoodItem,
  key: string,
  maximum: number,
): IngredientDraft[] {
  if (
    !canAddSuggestion(rows, maximum) ||
    rows.some((row) => ingredientKey(row) === ingredientKey(item))
  ) {
    return rows;
  }
  const ingredient = {
    key,
    name: item.name,
    quantity: String(item.availableQuantity).replace('.', ','),
    unit: item.unit,
  };
  const emptyIndex = rows.findIndex(isEmpty);
  return emptyIndex === -1
    ? [...rows, ingredient]
    : rows.map((row, index) => (index === emptyIndex ? ingredient : row));
}
