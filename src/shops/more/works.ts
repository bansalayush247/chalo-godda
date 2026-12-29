import { cycles } from './worksCycles';
import { fuels } from './worksFuel';
import { rooms } from './worksFurniture';
import type { Plan } from './worksKit';
import { phones } from './worksPhones';
import { tyres } from './worksTyres';

export const works: Record<string, Plan[]> = { mobile: phones, tyre: tyres, furniture: rooms, cycle: cycles, fuel: fuels };
