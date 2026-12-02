import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { BRAND, contrastRatio } from "@/lib/brand";

describe("brand colours", () => {
  it("keep body text readable (WCAG AA)", () => {
    expect(contrastRatio(BRAND.ink, BRAND.paper)).toBeGreaterThan(17);
    expect(contrastRatio(BRAND.signalInk, BRAND.paper)).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(contrastRatio(BRAND.ink, BRAND.signal)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(BRAND.ink, BRAND.ember)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(BRAND.muted, BRAND.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(BRAND.emberInk, BRAND.paper)).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it("are the ones the stylesheet uses", () => {
    const css = readFileSync(
      join(process.cwd(), "src/app/globals.css"),
      "utf8",
    ).toLowerCase();
    for (const value of Object.values(BRAND)) {
      expect(css).toContain(value.toLowerCase());
    }
  });
});

describe("buttons and chips", () => {
  it("offer the brand variants", async () => {
    const { buttonVariants } = await import("@/components/ui/button");
    const { badgeVariants } = await import("@/components/ui/badge");
    expect(buttonVariants({ variant: "signal" })).toContain("bg-signal");
    expect(buttonVariants({})).toContain("rounded-full");
    expect(badgeVariants({ variant: "replied" })).toContain("text-ember-ink");
    expect(badgeVariants({ variant: "sent" })).toContain("text-signal-ink");
  });
});

describe("logo", () => {
  it("renders the wordmark and the X tile", async () => {
    const { createElement } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { Brand } = await import("@/components/brand");
    const full = renderToStaticMarkup(createElement(Brand));
    expect(full).toContain('aria-label="LeadX"');
    expect(full).toContain(">lead<");
    expect(full).toContain("bg-signal");
    const icon = renderToStaticMarkup(createElement(Brand, { iconOnly: true }));
    expect(icon).not.toContain(">lead<");
    expect(icon).toContain('aria-label="LeadX"');
  });
});
