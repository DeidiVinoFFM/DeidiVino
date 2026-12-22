
import type { Wine } from './wines';
type Plan = {
  enabled: boolean; day?: string;
  pins: (null | { id: string; note: string; until: string })[]; pool: string[];
};
declare const picks: {
  berlinDay(now?: Date): string;
  cycle(day: string): number;
  select(wines: Wine[], plan: Plan, day: string): {wine: Wine; note: string; personal: boolean}[];
};
export default picks;
