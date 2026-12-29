import type { Plan } from './foodKit';
import { boothRoom, dosaFront, thaliHall } from './foodDine';
import { partyWrap, toySports } from './foodGoods';
import { bakeHouse, cakeHouse, oilMill, riceMill } from './foodMake';
import { brassYard, cookerShop } from './foodPots';

export const food: Record<string, Plan[]> = {
  diner: [boothRoom, thaliHall, dosaFront],
  bakery: [bakeHouse, cakeHouse],
  mill: [oilMill, riceMill],
  gift: [toySports, partyWrap],
  utensils: [cookerShop, brassYard],
};
