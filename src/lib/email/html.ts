import "server-only";

import { convert } from "html-to-text";
import sanitizeHtml from "sanitize-html";

/**
 * Formatted emails are stored and sent as a small, safe subset of HTML:
 * paragraphs, bold/italic/underline, links, lists, headings, quotes and
 * tables. Anything else (scripts, styles, images, iframes, event handlers)
 * is removed before it is saved or sent.
 */
const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "a",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "blockquote",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "colgroup",
  "col",
];

export function sanitizeEmailHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href"],
      th: ["colspan", "rowspan"],
      td: ["colspan", "rowspan"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      b: "strong",
      i: "em",
    },
    exclusiveFilter: (frame) => frame.tag === "a" && !frame.attribs.href,
  }).trim();
}

/** The plain-text version sent alongside the formatted one, and used for checks. */
export function emailHtmlToText(html: string): string {
  return convert(html, {
    wordwrap: false,
    selectors: [
      // "text (address)": square brackets would look like an unfilled placeholder.
      {
        selector: "a",
        options: { hideLinkHrefIfSameAsText: true, linkBrackets: ["(", ")"] },
      },
      { selector: "table", format: "dataTable" },
      { selector: "h1", options: { uppercase: false } },
      { selector: "h2", options: { uppercase: false } },
      { selector: "h3", options: { uppercase: false } },
    ],
  })
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const CELL =
  "border:1px solid #d0ccc2;padding:6px 10px;text-align:left;vertical-align:top;";

/** Inline styles, because many mail apps ignore style sheets. */
export function styleEmailHtml(html: string): string {
  return html
    .replace(
      /<table>/g,
      '<table style="border-collapse:collapse;margin:8px 0;">',
    )
    .replace(
      /<td(\s[^>]*)?>/g,
      (_, attrs = "") => `<td${attrs} style="${CELL}">`,
    )
    .replace(
      /<th(\s[^>]*)?>/g,
      (_, attrs = "") =>
        `<th${attrs} style="${CELL}font-weight:600;background:#f6f4ee;">`,
    )
    .replace(/<p>/g, '<p style="margin:0 0 12px;">');
}

/** Wrap a formatted body as a complete HTML email document. */
export function emailDocument(html: string): string {
  return `<!doctype html><html><body><div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1a1a1a;">${styleEmailHtml(html)}</div></body></html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** An older plain-text email, as formatted paragraphs. */
export function textToEmailHtml(text: string): string {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>`)
    .join("");
}
