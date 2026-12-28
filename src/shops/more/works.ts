import type { Shop } from '../parts';

export const works: Record<string, ((q: Shop) => void)[]> = {};
