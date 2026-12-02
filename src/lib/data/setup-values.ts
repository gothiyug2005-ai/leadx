import type { SetupInitial } from "@/components/setup/setup-form";
import type { Profile } from "@/lib/auth";
import { isGoal } from "@/lib/campaigns/goals";
import { safeTimeZone } from "@/lib/dates";
import { TONES, type Tone } from "@/lib/validation/profile";

/** The profile in the shape the setup form edits. */
export function toSetupInitial(profile: Profile): SetupInitial {
  return {
    goal: isGoal(profile.goal) ? profile.goal : null,
    full_name: profile.full_name ?? "",
    about: profile.about ?? "",
    offer: profile.offer ?? "",
    proof_points: profile.proof_points ?? [],
    link: profile.link ?? "",
    tone: (TONES as readonly string[]).includes(profile.tone)
      ? (profile.tone as Tone)
      : "warm",
    timezone: safeTimeZone(profile.timezone),
  };
}
