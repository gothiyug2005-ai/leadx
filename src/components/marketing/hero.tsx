import { ArrowRight, Check, CornerUpLeft } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

const TRUST = [
  "Free to start",
  "Sends from your Gmail",
  "You approve every email",
];

/** Landing hero: ink background, bold headline, an illustrated email. */
export function Hero() {
  return (
    <section className="bg-sidebar relative overflow-hidden text-[#F6F4EE]">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(640px_320px_at_78%_35%,rgb(18_199_122/0.26),transparent_70%),radial-gradient(520px_260px_at_12%_95%,rgb(255_107_61/0.13),transparent_70%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(rgb(246_244_238/0.09)_1px,transparent_1px)] [mask-image:linear-gradient(#000,transparent_85%)] [background-size:22px_22px]"
      />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Brand />
        <nav className="flex items-center gap-2 sm:gap-6">
          <Link
            href="#how"
            className="text-sidebar-foreground hidden text-sm hover:text-white sm:inline"
          >
            How it works
          </Link>
          <Link
            href="#use-cases"
            className="text-sidebar-foreground hidden text-sm hover:text-white sm:inline"
          >
            Use cases
          </Link>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="border-white/25 text-[#F6F4EE] hover:bg-white/10"
          >
            <Link href="/login">Log in</Link>
          </Button>
          <Button asChild size="sm" variant="signal">
            <Link href="/login">Start free</Link>
          </Button>
        </nav>
      </header>

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-20 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pt-16 lg:pb-28">
        <div className="flex flex-col gap-6">
          <span className="text-sidebar-foreground inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs">
            <span className="bg-signal size-1.5 rounded-full" aria-hidden />
            Cold email for humans, not spam cannons
          </span>
          <h1 className="text-5xl leading-[0.98] font-bold tracking-[-0.045em] sm:text-6xl lg:text-7xl">
            Cold emails that{" "}
            <span className="text-signal font-serif font-normal tracking-[-0.01em] italic">
              sound like you.
            </span>{" "}
            Replies that land.
          </h1>
          <p className="text-sidebar-foreground max-w-xl text-lg leading-relaxed">
            Upload your list, write once, and LeadX turns it into personal
            emails from your own Gmail, with polite follow-ups that stop the
            moment someone replies.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="signal">
              <Link href="/login">
                Start free <ArrowRight />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/25 text-[#F6F4EE] hover:bg-white/10"
            >
              <Link href="#how">See how it works</Link>
            </Button>
          </div>
          <ul className="text-sidebar-foreground flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {TRUST.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="text-signal size-4" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <EmailIllustration />
      </div>
    </section>
  );
}

function EmailIllustration() {
  return (
    <div aria-hidden className="relative mx-auto h-[420px] w-full max-w-md">
      <div className="text-ember-foreground bg-ember absolute -top-2 right-0 z-20 flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-semibold shadow-[0_14px_30px_-10px_rgb(255_107_61/0.6)]">
        <CornerUpLeft className="size-4" />
        Priya replied: &ldquo;Sure, Tuesday works!&rdquo;
      </div>

      <div className="text-foreground absolute top-12 left-0 z-10 w-[92%] -rotate-[2.5deg] rounded-[20px] bg-white p-5 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-muted-foreground truncate text-xs">
            To: priya@acmefoods.in
          </span>
          <span className="bg-mint text-signal-ink border-mint-strong rounded-full border px-2 py-0.5 text-[11px] font-medium">
            Personalised
          </span>
        </div>
        <p className="font-display mb-2 font-semibold tracking-tight">
          Quick idea for Acme&rsquo;s festive launch
        </p>
        <p className="text-sm leading-relaxed text-[#2c2f2d]">
          Hi <Fill>Priya</Fill>, loved{" "}
          <Fill>Acme&rsquo;s new millet range</Fill>. We helped two D2C brands
          cut ad costs 30% before Diwali. Worth a 15-minute chat next week?
        </p>
        <div className="mt-4 flex gap-2">
          <span className="bg-primary text-primary-foreground rounded-full px-3 py-1.5 text-xs font-semibold">
            Approve
          </span>
          <span className="rounded-full border px-3 py-1.5 text-xs font-semibold">
            Edit
          </span>
        </div>
      </div>

      <div className="text-foreground absolute bottom-0 left-10 z-10 w-[85%] rotate-[1.5deg] rounded-[20px] bg-white p-5 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-muted-foreground text-xs">
            Follow-up · day 3
          </span>
          <span className="rounded-full border px-2 py-0.5 text-[11px] font-medium">
            Scheduled
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[#2c2f2d]">
          Hi Priya, just floating this back up in case it got buried. Happy to
          share the two examples.
        </p>
      </div>
    </div>
  );
}

function Fill({ children }: { children: React.ReactNode }) {
  return (
    <span className="bg-mint text-signal-ink rounded px-1 font-medium">
      {children}
    </span>
  );
}
