import { Send } from "lucide-react";

import { Progress } from "@/components/ui/progress";
import { getSendAllowance } from "@/lib/data/shell";

/** Today's send allowance, so the daily cap is never a surprise. */
export async function SendMeter() {
  const allowance = await getSendAllowance();
  if (!allowance) return null;

  const percent =
    allowance.cap > 0 ? (allowance.used / allowance.cap) * 100 : 0;

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs">
      <div className="flex items-center gap-2 font-medium text-white">
        <Send className="text-signal size-3.5" aria-hidden />
        Emails today
        <span className="text-sidebar-foreground ml-auto font-mono tabular-nums">
          {allowance.used} / {allowance.cap}
        </span>
      </div>
      <Progress
        value={percent}
        aria-label="Emails sent today"
        className="[&>[data-slot=progress-indicator]]:bg-signal h-1.5 bg-white/10"
      />
      <p className="text-sidebar-foreground/80">
        {allowance.remaining > 0
          ? `${allowance.remaining} left before your daily limit.`
          : "Daily limit reached. Sending continues tomorrow."}
      </p>
    </div>
  );
}
