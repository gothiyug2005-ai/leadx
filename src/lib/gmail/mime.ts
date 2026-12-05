import { randomBytes } from "node:crypto";

/**
 * Build an RFC 5322 message for the Gmail API: plain text, or plain text plus
 * a formatted (HTML) version, optionally with attachments. Header values are
 * stripped of line breaks so nothing can inject extra headers or recipients.
 */

export interface MimeAttachment {
  fileName: string;
  mimeType: string;
  content: Buffer;
}

export interface MimeInput {
  from: string;
  fromName?: string | null;
  to: string;
  subject: string;
  body: string;
  /** Formatted version; the plain body is sent alongside it. */
  html?: string | null;
  attachments?: MimeAttachment[];
  inReplyTo?: string | null;
  references?: string | null;
  date?: Date;
}

const ADDRESS =
  /^[^\s@<>()",;:\\[\]]+@[^\s@<>()",;:\\[\]]+\.[^\s@<>()",;:\\[\]]+$/;

export function sanitizeHeader(value: string): string {
  return value
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isPlainAddress(value: string): boolean {
  return ADDRESS.test(value);
}

/** RFC 2047 encoded-word for non-ASCII header text. */
export function encodeHeaderWord(value: string): string {
  const clean = sanitizeHeader(value);
  // Printable ASCII only can go as-is.
  if (/^[\x20-\x7e]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

function formatAddress(address: string, name?: string | null): string {
  if (!name) return address;
  const clean = sanitizeHeader(name).replace(/["\\]/g, "");
  return /^[\x20-\x7e]*$/.test(clean)
    ? `"${clean}" <${address}>`
    : `${encodeHeaderWord(clean)} <${address}>`;
}

function base64Lines(content: Buffer): string {
  return content.toString("base64").replace(/.{76}(?=.)/g, "$&\r\n");
}

function textPart(type: "plain" | "html", content: string): string {
  const normalised = content.replace(/\r\n|\r|\n/g, "\r\n");
  return [
    `Content-Type: text/${type}; charset="UTF-8"`,
    "Content-Transfer-Encoding: base64",
    "",
    base64Lines(Buffer.from(normalised, "utf8")),
  ].join("\r\n");
}

function boundary(): string {
  return `leadx_${randomBytes(12).toString("hex")}`;
}

function multipart(subtype: string, parts: string[]): string {
  const mark = boundary();
  return [
    `Content-Type: multipart/${subtype}; boundary="${mark}"`,
    "",
    ...parts.map((part) => `--${mark}\r\n${part}`),
    `--${mark}--`,
  ].join("\r\n");
}

/** File names go in a quoted parameter, RFC 2047-encoded if not plain ASCII. */
function fileNameParam(name: string): string {
  const clean = sanitizeHeader(name).replace(/["\\]/g, "") || "attachment";
  return `"${encodeHeaderWord(clean)}"`;
}

function attachmentPart(file: MimeAttachment): string {
  const type = sanitizeHeader(file.mimeType);
  if (!/^[a-z]+\/[a-z0-9.+-]+$/i.test(type))
    throw new Error("Invalid attachment type.");
  const name = fileNameParam(file.fileName);
  return [
    `Content-Type: ${type}; name=${name}`,
    `Content-Disposition: attachment; filename=${name}`,
    "Content-Transfer-Encoding: base64",
    "",
    base64Lines(file.content),
  ].join("\r\n");
}

export function buildMimeMessage(input: MimeInput): string {
  const to = sanitizeHeader(input.to);
  const from = sanitizeHeader(input.from);
  if (!isPlainAddress(to)) throw new Error("Invalid recipient address.");
  if (!isPlainAddress(from)) throw new Error("Invalid sender address.");

  const headers = [
    `From: ${formatAddress(from, input.fromName)}`,
    `To: ${to}`,
    `Subject: ${encodeHeaderWord(input.subject)}`,
    `Date: ${(input.date ?? new Date()).toUTCString()}`,
    "MIME-Version: 1.0",
  ];
  if (input.inReplyTo)
    headers.push(`In-Reply-To: ${sanitizeHeader(input.inReplyTo)}`);
  if (input.references)
    headers.push(`References: ${sanitizeHeader(input.references)}`);

  // Content: plain text, or plain + formatted, then wrapped with any files.
  let content = input.html
    ? multipart("alternative", [
        textPart("plain", input.body),
        textPart("html", input.html),
      ])
    : textPart("plain", input.body);
  if (input.attachments?.length) {
    content = multipart("mixed", [
      content,
      ...input.attachments.map(attachmentPart),
    ]);
  }
  return `${headers.join("\r\n")}\r\n${content}`;
}

/** The Gmail API wants the whole message as base64url. */
export function toBase64Url(message: string): string {
  return Buffer.from(message, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
