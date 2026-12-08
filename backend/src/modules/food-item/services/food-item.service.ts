import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { NUMERIC_OUT_OF_RANGE_CODE } from '../constants/food-item.constants.js';
import {
  CreateFoodItemRequest,
  FoodItemResponse,
  GetFoodItemsRequest,
  UpdateFoodItemRequest,
} from '../dtos/index.js';
import { toFoodItemResponse } from '../mappers/food-item.mapper.js';
import { FoodItemSort } from '../../../utils/types/food-item-sort.type.js';
import { reserveStock } from '../../planned-meal/utils/stock.js';
import { currentIsoDate } from '../utils/expiration.js';
import { type FoodItemChanges, FoodItemRepository } from '../repository/food-item.repository.js';

@Injectable()
export class FoodItemService {
  constructor(private readonly foodItemRepository: FoodItemRepository) {}

  async getFoodItems(
    householdId: string,
    { search, sort = FoodItemSort.ExpirationDate }: GetFoodItemsRequest,
  ): Promise<FoodItemResponse[]> {
    const items = await this.foodItemRepository.findOfHousehold(householdId, search, sort);
    const [allItems, ingredients] = await Promise.all([
      search
        ? this.foodItemRepository.findOfHousehold(
            householdId,
            undefined,
            FoodItemSort.ExpirationDate,
          )
        : Promise.resolve(items),
      this.foodItemRepository.findReservations(householdId),
    ]);
    const reservations = reserveStock(allItems, ingredients);
    const today = currentIsoDate();
    return items.map((item) =>
      Object.assign(toFoodItemResponse(item, today), reservations.get(item.id)),
    );
  }

  async createFoodItem(
    householdId: string,
    { name, quantity, unit, category, expirationDate }: CreateFoodItemRequest,
  ): Promise<FoodItemResponse> {
    const item = await withQuantityLimit(() =>
      this.foodItemRepository.addOrMerge({
        householdId,
        name,
        quantity: String(quantity),
        unit,
        category,
        expirationDate: expirationDate ?? null,
      }),
    );
    return (await this.getFoodItems(householdId, {})).find((food) => food.id === item.id)!;
  }

  async updateFoodItem(
    householdId: string,
    foodItemId: string,
    { name, quantity, unit, category, expirationDate }: UpdateFoodItemRequest,
  ): Promise<FoodItemResponse> {
    const changes: FoodItemChanges = {
      ...(name !== undefined && { name }),
      ...(quantity !== undefined && { quantity: String(quantity) }),
      ...(unit !== undefined && { unit }),
      ...(category !== undefined && { category }),
      ...(expirationDate !== undefined && { expirationDate }),
    };

    const item = await withQuantityLimit(() =>
      this.foodItemRepository.update(householdId, foodItemId, changes),
    );
    if (!item) {
      throw new NotFoundException('Food item not found');
    }
    return (await this.getFoodItems(householdId, {})).find((food) => food.id === item.id)!;
  }

  async deleteFoodItem(householdId: string, foodItemId: string): Promise<void> {
    const deleted = await this.foodItemRepository.delete(householdId, foodItemId);
    if (!deleted) {
      throw new NotFoundException('Food item not found');
    }
  }
}

async function withQuantityLimit<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (isNumericOutOfRange(error)) {
      throw new BadRequestException('quantity would exceed the maximum allowed value');
    }
    throw error;
  }
}

function isNumericOutOfRange(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code === NUMERIC_OUT_OF_RANGE_CODE
  );
}
