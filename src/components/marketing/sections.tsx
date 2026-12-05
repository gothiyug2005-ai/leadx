import {
  ArrowRight,
  Ban,
  CalendarClock,
  Eye,
  FileSpreadsheet,
  Gauge,
  Mail,
  PenLine,
  Send,
} from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

const STEPS = [
  {
    icon: FileSpreadsheet,
    title: "Upload your list",
    body: "A spreadsheet with names, emails and anything you know about each person.",
  },
  {
    icon: PenLine,
    title: "Write once",
    body: "Use a template with blanks, or let LeadX write a short personal email for each person.",
  },
  {
    icon: Eye,
    title: "Review and send",
    body: "Check every email, approve the batch, and send from your own Gmail.",
  },
  {
    icon: CalendarClock,
    title: "Follow up automatically",
    body: "Polite nudges on day 3 and day 7 that stop the moment someone replies.",
  },
];

const USE_CASES = [
  "Find clients",
  "Get a job",
  "Find partners",
  "Raise money",
  "Book podcast guests",
  "Anything else",
];

const PROMISES = [
  {
    icon: Gauge,
    title: "A daily limit",
    body: "20 emails a day by default, so your Gmail stays healthy.",
  },
  {
    icon: Eye,
    title: "You review first",
    body: "Nothing goes out until you approve it.",
  },
  {
    icon: Ban,
    title: "Unsubscribes respected",
    body: "Anyone who says stop is never emailed again.",
  },
  {
    icon: Mail,
    title: "Your own Gmail",
    body: "Emails come from you, not from a bulk-mail server.",
  },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground font-mono text-xs tracking-[0.12em] uppercase">
      {children}
    </p>
  );
}

export function HowItWorks() {
  return (
    <section
      id="how"
      className="mx-auto max-w-6xl scroll-mt-8 px-4 py-20 sm:px-6"
    >
      <Eyebrow>How it works</Eyebrow>
      <h2 className="mt-2 max-w-2xl text-4xl font-bold sm:text-5xl">
        From a spreadsheet to{" "}
        <span className="text-signal-ink font-serif font-normal italic">
          real conversations
        </span>{" "}
        in four steps.
      </h2>
      <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, body }, index) => (
          <li
            key={title}
            className="bg-card flex flex-col gap-4 rounded-3xl border p-6"
          >
            <div className="flex items-center justify-between">
              <span className="bg-mint text-signal-ink grid size-10 place-items-center rounded-xl">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="text-muted-foreground font-mono text-sm">
                0{index + 1}
              </span>
            </div>
            <h3 className="text-xl font-bold">{title}</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {body}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function UseCases() {
  return (
    <section id="use-cases" className="bg-secondary scroll-mt-8 border-y">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-20 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <Eyebrow>Made for anyone who reaches out</Eyebrow>
          <h2 className="mt-2 text-4xl font-bold sm:text-5xl">
            One tool,{" "}
            <span className="font-serif font-normal italic">every</span> kind of
            cold email.
          </h2>
          <p className="text-muted-foreground mt-4 text-lg">
            Pick your goal and LeadX tunes the wording: a job ask reads
            differently from a sales pitch or an investor note.
          </p>
        </div>
        <ul className="flex max-w-md flex-wrap gap-2.5">
          {USE_CASES.map((useCase) => (
            <li
              key={useCase}
              className="bg-card rounded-full border px-4 py-2 text-sm font-medium"
            >
              {useCase}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function TrustSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <Eyebrow>Outreach you can be proud of</Eyebrow>
      <h2 className="mt-2 max-w-2xl text-4xl font-bold sm:text-5xl">
        Personal, polite, and{" "}
        <span className="text-signal-ink font-serif font-normal italic">
          never spammy.
        </span>
      </h2>
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PROMISES.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex flex-col gap-3">
            <Icon className="text-signal-ink size-6" aria-hidden />
            <h3 className="text-lg font-bold">{title}</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {body}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div className="bg-sidebar relative overflow-hidden rounded-[32px] px-6 py-14 text-center text-[#F6F4EE] sm:px-12">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(520px_240px_at_50%_0%,rgb(18_199_122/0.25),transparent_70%)]"
        />
        <div className="relative flex flex-col items-center gap-6">
          <h2 className="max-w-2xl text-4xl font-bold sm:text-5xl">
            Your next reply is{" "}
            <span className="text-signal font-serif font-normal italic">
              one email away.
            </span>
          </h2>
          <p className="text-sidebar-foreground max-w-lg text-lg">
            Free to start. Upload a list and send your first personal email in
            about fifteen minutes.
          </p>
          <Button asChild size="lg" variant="signal">
            <Link href="/login">
              <Send /> Send your first campaign <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t">
      <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Brand size="sm" className="text-foreground" />
        <nav aria-label="Legal" className="flex items-center gap-5">
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            Terms
          </Link>
          <span>Cold emails that sound like you.</span>
        </nav>
      </div>
    </footer>
  );
}
