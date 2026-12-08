import { describe, expect, it, vi } from 'vitest';
import { FoodItemService } from './food-item.service.js';
import type { FoodItemRepository } from '../repository/food-item.repository.js';
import { FoodUnit } from '../../../utils/types/food-unit.type.js';
import { FoodCategory } from '../../../utils/types/food-category.type.js';

const item = (id: string, expirationDate: string | null) => ({
  id,
  name: 'Riž',
  quantity: '500',
  unit: FoodUnit.Gram,
  category: FoodCategory.Dairy,
  expirationDate,
});

function setup() {
  const early = item('early', '2026-12-08');
  const late = item('late', null);
  const repository = {
    findOfHousehold: vi
      .fn()
      .mockImplementation(async (_id, search) => (search ? [late] : [early, late])),
    findReservations: vi
      .fn()
      .mockResolvedValue([{ name: ' riž ', quantity: '600', unit: FoodUnit.Gram }]),
    addOrMerge: vi.fn().mockResolvedValue(late),
    update: vi.fn().mockResolvedValue(late),
  };
  return { repository, service: new FoodItemService(repository as unknown as FoodItemRepository) };
}

describe('food reservations', () => {
  it('allocates against all household stock even when the response is filtered', async () => {
    const { repository, service } = setup();
    const [food] = await service.getFoodItems('household', { search: 'Riž' });
    expect(food.reservedQuantity).toBe(100);
    expect(food.availableQuantity).toBe(400);
    expect(repository.findReservations).toHaveBeenCalledWith('household');
    expect(repository.findOfHousehold).toHaveBeenCalledWith(
      'household',
      undefined,
      expect.anything(),
    );
  });

  it('returns the same reservation values after creating and updating stock', async () => {
    const { service } = setup();
    const payload = {
      name: 'Riž',
      quantity: 500,
      unit: FoodUnit.Gram,
      category: FoodCategory.Dairy,
    };
    const created = await service.createFoodItem('household', payload);
    const updated = await service.updateFoodItem('household', 'late', { quantity: 500 });
    expect(created.availableQuantity).toBe(400);
    expect(updated).toEqual(created);
  });
});
