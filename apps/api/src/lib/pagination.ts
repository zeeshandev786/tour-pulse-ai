import type { FilterQuery, HydratedDocument, Model, SortOrder } from 'mongoose';

export type Paginated<T> = { items: T[]; page: number; limit: number; total: number };

export async function paginate<T>(
  model: Model<T>,
  filter: FilterQuery<T>,
  { page, limit }: { page: number; limit: number },
  sort: Record<string, SortOrder> = { updatedAt: -1 },
): Promise<Paginated<HydratedDocument<T>>> {
  const [items, total] = await Promise.all([
    model
      .find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    model.countDocuments(filter),
  ]);
  return { items, page, limit, total };
}
