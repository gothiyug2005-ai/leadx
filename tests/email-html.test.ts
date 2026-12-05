import { describe, expect, it } from "vitest";

import {
  emailHtmlToText,
  sanitizeEmailHtml,
  styleEmailHtml,
  textToEmailHtml,
} from "@/lib/email/html";
import { renderHtmlTemplate, suggestBlank } from "@/lib/templates/render";
import { checkMessage } from "@/lib/writer/quality";

const contact = {
  email: "priya@acme.in",
  first_name: "Priya",
  last_name: null,
  company: "Acme <Foods> & Co",
  role: null,
  note: null,
  custom_fields: {},
};

describe("sanitizeEmailHtml", () => {
  it("keeps formatting, tables and safe links", () => {
    const html = sanitizeEmailHtml(
      '<p><strong>Hi</strong> <em>there</em> <a href="https://x.io">site</a></p><table><tbody><tr><th>A</th><td>B</td></tr></tbody></table><ul><li>one</li></ul>',
    );
    expect(html).toContain("<strong>Hi</strong>");
    expect(html).toContain('<a href="https://x.io"');
    expect(html).toContain("<table>");
    expect(html).toContain("<li>one</li>");
  });

  it("removes scripts, event handlers, styles and unsafe links", () => {
    const html = sanitizeEmailHtml(
      '<p onclick="x()">Hi<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">bad</a><span style="position:fixed">s</span></p><iframe src="https://evil"></iframe>',
    );
    expect(html).not.toMatch(
      /script|onclick|onerror|javascript|iframe|position|<img/i,
    );
    expect(html).toContain("Hi");
  });
});

describe("emailHtmlToText", () => {
  it("turns formatting into readable plain text", () => {
    const text = emailHtmlToText(
      '<p>Hi Priya,</p><table><tbody><tr><td>Period</td><td>Role</td></tr><tr><td>Now</td><td>Intern</td></tr></tbody></table><ul><li>CFA L2</li></ul><p><a href="https://in.linkedin.com/x">LinkedIn</a></p>',
    );
    expect(text).toContain("Hi Priya,");
    expect(text).toMatch(/Period\s+Role/);
    expect(text).toMatch(/Now\s+Intern/);
    expect(text).toMatch(/\* CFA L2|- CFA L2/);
    expect(text).toContain("LinkedIn (https://in.linkedin.com/x)");
  });
});

describe("formatted emails and the quality check", () => {
  it("does not mistake links for unfilled placeholders", () => {
    const body = emailHtmlToText(
      '<p>Hi Priya, see <a href="https://example.com">my work</a>. Reply "no" and I won\'t email again.</p>',
    );
    const report = checkMessage({
      type: "initial",
      subject: "Quick question",
      body,
      sourceText: body,
    });
    expect(
      report.issues.filter((issue) => issue.code === "placeholder"),
    ).toEqual([]);
  });
});

describe("styleEmailHtml and textToEmailHtml", () => {
  it("adds inline table borders so every mail app shows the grid", () => {
    expect(styleEmailHtml("<table><tr><td>A</td></tr></table>")).toMatch(
      /<td style="[^"]*border/,
    );
  });

  it("converts an old plain-text email into paragraphs, escaping text", () => {
    expect(textToEmailHtml("Hi {first_name},\n\nA < B\nsecond line")).toBe(
      "<p>Hi {first_name},</p><p>A &lt; B<br>second line</p>",
    );
  });
});

describe("renderHtmlTemplate", () => {
  it("fills blanks and escapes values so names can't inject HTML", () => {
    const result = renderHtmlTemplate(
      "<p>Hi <strong>{first_name}</strong>, about {company}.</p>",
      contact,
    );
    expect(result.html).toBe(
      "<p>Hi <strong>Priya</strong>, about Acme &lt;Foods&gt; &amp; Co.</p>",
    );
    expect(result.missing).toEqual([]);
  });

  it("reports blanks with no value", () => {
    expect(
      renderHtmlTemplate("<p>{Name} at {city}</p>", contact).missing,
    ).toEqual(["name", "city"]);
  });
});

describe("suggestBlank", () => {
  it("maps common blanks to LeadX's own names", () => {
    expect(suggestBlank("Name", [])).toBe("first_name");
    expect(suggestBlank("First Name", [])).toBeNull(); // already works
    expect(suggestBlank("Company Name", [])).toBe("company");
    expect(suggestBlank("Venture Garage", [])).toBe("company");
    expect(suggestBlank("Designation", [])).toBe("role");
    expect(suggestBlank("city", ["city"])).toBeNull();
  });
});
