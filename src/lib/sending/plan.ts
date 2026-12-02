import { scheduleSendTime, spacingMinutes } from "@/lib/sequences/timing";

export interface PlannedSend {
  id: string;
  at: Date;
}

/**
 * When each approved email should go out. Today's remaining allowance goes
 * now, a few minutes apart; the rest is spread over the following weekday
 * mornings, at most `dailyCap` a day. The send gate still enforces the cap.
 */
export function planSends(input: {
  ids: string[];
  remainingToday: number;
  dailyCap: number;
  now: Date;
  timeZone: string;
  random?: () => number;
}): PlannedSend[] {
  const random = input.random ?? Math.random;
  const cap = Math.max(1, input.dailyCap);
  const today = Math.max(0, input.remainingToday);
  const plan: PlannedSend[] = [];
  let cursor = input.now.getTime();
  let dayStart: Date | null = null;
  let previousDay = 0;

  for (const [index, id] of input.ids.entries()) {
    if (index < today) {
      if (index > 0) cursor += spacingMinutes(random) * 60_000;
      plan.push({ id, at: new Date(cursor) });
      continue;
    }
    const overflow = index - today;
    const days = 1 + Math.floor(overflow / cap);
    if (days !== previousDay) {
      dayStart = scheduleSendTime({
        from: input.now,
        days,
        timeZone: input.timeZone,
        random,
      });
      previousDay = days;
      cursor = dayStart.getTime();
    } else {
      cursor += spacingMinutes(random) * 60_000;
    }
    plan.push({ id, at: new Date(cursor) });
  }
  return plan;
}
