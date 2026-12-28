import type { Shop } from '../parts';

export const goods: Record<string, ((q: Shop) => void)[]> = {};
