import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Brand } from "@/components/brand";
import { Footer } from "@/components/marketing/sections";
import { LEGAL } from "@/lib/legal";

/** Shared frame for the privacy policy and terms: readable width, clear headings. */
export function LegalPage({
  title,
  accent,
  intro,
  children,
}: {
  title: string;
  accent: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-6 sm:px-6">
        <Link href="/" aria-label="LeadX home">
          <Brand />
        </Link>
        <Link
          href="/"
          className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden /> Home
        </Link>
      </header>
      <article className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pb-20 sm:px-6">
        <div className="flex flex-col gap-3">
          <p className="text-muted-foreground font-mono text-xs tracking-[0.12em] uppercase">
            Effective {LEGAL.effectiveDate}
          </p>
          <h1 className="text-4xl font-bold sm:text-5xl">
            {title}{" "}
            <span className="text-signal-ink font-serif font-normal italic">
              {accent}
            </span>
          </h1>
          <div className="text-muted-foreground text-lg leading-relaxed">
            {intro}
          </div>
        </div>
        <div className="[&_a]:text-signal-ink flex flex-col gap-8 text-[15px] leading-relaxed [&_a]:underline [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
          {children}
        </div>
      </article>
      <Footer />
    </main>
  );
}

/** How to reach the people who run LeadX. */
export function ContactLine() {
  return LEGAL.contactEmail ? (
    <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>
  ) : (
    <span>the contact address on the LeadX website</span>
  );
}
