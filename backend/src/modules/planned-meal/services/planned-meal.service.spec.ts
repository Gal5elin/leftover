import { describe, expect, it, vi } from 'vitest';
import type { PlannedMealEntity } from '../../../../libs/db/entities/index.js';
import { FoodUnit } from '../../../utils/types/food-unit.type.js';
import { PlannedMealService } from './planned-meal.service.js';
import type { PlannedMealRepository } from '../repository/planned-meal.repository.js';
import type { ShoppingItemService } from '../../shopping-item/services/shopping-item.service.js';

const ingredient = (quantity: string) => ({
  id: quantity,
  name: 'Riž',
  quantity,
  unit: FoodUnit.Gram,
});
const meal = (id: string, quantity: string, completed = false) =>
  ({
    id,
    name: id,
    date: '2026-12-08',
    completed,
    ingredients: [ingredient(quantity)],
  }) as PlannedMealEntity;

function setup(meals: PlannedMealEntity[]) {
  const repository = {
    findOfHousehold: vi.fn().mockResolvedValue(meals),
    findStockOfHousehold: vi.fn().mockResolvedValue([ingredient('500')]),
    delete: vi.fn().mockImplementation(async (_household, id) => {
      meals.splice(
        meals.findIndex((entry) => entry.id === id),
        1,
      );
      return true;
    }),
  };
  const syncMissingIngredients = vi.fn();
  const service = new PlannedMealService(
    repository as unknown as PlannedMealRepository,
    { syncMissingIngredients } as unknown as ShoppingItemService,
  );
  return { service, repository, syncMissingIngredients };
}

describe('meal reservations', () => {
  it('excludes its own reservation, ignores completed meals and scopes queries to household', async () => {
    const { service, repository } = setup([
      meal('first', '300'),
      meal('second', '250'),
      meal('done', '900', true),
    ]);
    const result = await service.getPlannedMeals('household');
    expect(result[0].ingredients[0].missingQuantity).toBe(50);
    expect(result[1].ingredients[0].missingQuantity).toBe(50);
    expect(repository.findOfHousehold).toHaveBeenCalledWith('household');
    expect(repository.findStockOfHousehold).toHaveBeenCalledWith('household');
  });

  it('releases reservations after deletion and synchronizes the shopping list', async () => {
    const { service, syncMissingIngredients } = setup([
      meal('first', '300'),
      meal('second', '250'),
    ]);
    await service.deletePlannedMeal('household', 'first');
    expect((await service.getPlannedMeals('household'))[0].ingredients[0].missingQuantity).toBe(0);
    expect(syncMissingIngredients).toHaveBeenCalledWith('household');
  });

  it('does not count the same stock twice for repeated ingredients', async () => {
    const entry = meal('first', '300');
    entry.ingredients.push(ingredient('250') as (typeof entry.ingredients)[number]);
    const { service } = setup([entry]);
    expect(
      (await service.getPlannedMeals('household'))[0].ingredients.map(
        (item) => item.missingQuantity,
      ),
    ).toEqual([0, 50]);
  });
});
