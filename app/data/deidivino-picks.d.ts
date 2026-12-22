
import type { Wine } from './wines';
type Plan = {
  enabled: boolean; day?: string; title?: string; title_mode?: string; theme?: string; pool_mode?: string;
  pins: (null | { id: string; note: string; until: string })[]; pool: string[];
};
declare const picks: {
  berlinDay(now?: Date): string;
  cycle(day: string): number;
  heading(plan: Plan, day: string): string;
  select(wines: Wine[], plan: Plan, day: string): {wine: Wine; note: string; personal: boolean}[];
};
export default picks;
