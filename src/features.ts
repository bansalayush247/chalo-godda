import { civic } from './civic';
import { heritage } from './heritage';
import { homes } from './homes';
import { indoors } from './indoors';
import type { Install } from './play';
import { poles } from './poles';
import { shops } from './shops';
import { trains } from './trains';

/** Everything added to the town, in the order it is installed. The first room rule that knows a building decides. */
export const features: Install[] = [trains, civic, heritage, shops, indoors, homes, poles];
