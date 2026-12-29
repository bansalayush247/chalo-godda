import type { Shop } from '../parts';
import { BOOKS } from './goodsBooks';
import { ELECTRONICS } from './goodsElectronics';
import { MEDICINE } from './goodsMedicine';
import { PHOTO } from './goodsPhoto';
import { SHOES } from './goodsShoes';

/** Further layouts for the shops that sell goods over a counter. */
export const goods: Record<string, ((q: Shop) => void)[]> = { medicine: MEDICINE, electronics: ELECTRONICS, books: BOOKS, shoes: SHOES, photo: PHOTO };
