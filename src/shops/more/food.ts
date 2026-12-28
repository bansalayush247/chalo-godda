import type { Shop } from '../parts';

export const food: Record<string, ((q: Shop) => void)[]> = {};
