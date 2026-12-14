import express, { type RequestHandler } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { isValidNanpPhone } from "../shared/phone";

const owner = "tgicheru21@gmail.com";
const requiredText = (max = 200) => z.string().trim().min(2).max(max);
const optionalText = (max = 200) => z.string().trim().max(max).optional().default("");
const webUrl = z.string().trim().max(1000).url().refine((value) => {
  const url = new URL(value);
  return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password;
}, "Enter a public http or https website address.");
const optionalUrl = z.union([z.literal(""), webUrl]).optional().default("");
const entityLabels = {
  llc: "LLC", corporation: "Private corporation", partnership: "Partnership",
  sole_proprietor: "Sole proprietor", public_company: "Publicly traded company",
  nonprofit: "Nonprofit", government: "Government",
};
const typeLabels = {
  appointments: "Appointment reminders", service: "Service updates",
  billing: "Invoices and payment links", support: "Customer support", marketing: "Marketing",
};
const consentLabels = {
  website: "Website checkbox", paper: "Paper form", verbal: "Verbal permission",
  inbound: "Customer starts the conversation", other: "Other",
};
const evidenceSchema = z.object({
  filename: z.string().min(1).max(150).regex(/^[a-zA-Z0-9][a-zA-Z0-9._ -]*\.(png|jpg|jpeg|pdf)$/i),
  type: z.enum(["image/png", "image/jpeg", "application/pdf"]),
  content: z.string().min(4).max(1400000).regex(/^[A-Za-z0-9+/]+={0,2}$/),
}).strict().superRefine((file, ctx) => {
  const bytes = Buffer.from(file.content, "base64");
  const magic = file.type === "image/png" ? bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    : file.type === "image/jpeg" ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    : bytes.subarray(0, 5).toString() === "%PDF-";
  const suffixMatches = file.type === "image/png" ? /\.png$/i.test(file.filename)
    : file.type === "image/jpeg" ? /\.jpe?g$/i.test(file.filename) : /\.pdf$/i.test(file.filename);
  if (!magic || !suffixMatches || bytes.length > 1024 * 1024 || bytes.toString("base64") !== file.content) {
    ctx.addIssue({ code: "custom", message: "Use a valid PNG, JPG, or PDF up to 1 MB." });
  }
});

export const phoneSetupSchema = z.object({
  submissionId: z.string().uuid(),
  legalBusinessName: requiredText(), tradeName: optionalText(), industry: requiredText(),
  entityType: z.enum(["llc", "corporation", "partnership", "sole_proprietor", "public_company", "nonprofit", "government"]),
  ein: optionalText(20), noEin: z.boolean().default(false),
  registrationCountry: z.literal("US"),
  address1: requiredText(), address2: optionalText(), city: requiredText(),
  state: z.string().regex(/^[A-Z]{2}$/), zip: z.string().regex(/^\d{5}(-\d{4})?$/),
  website: webUrl,
  contactName: requiredText(), contactTitle: requiredText(),
  contactEmail: z.string().trim().email().max(254),
  contactPhone: z.string().trim().max(30).refine(isValidNanpPhone, "Enter a valid U.S. phone number."),
  messageTypes: z.array(z.enum(["appointments", "service", "billing", "support", "marketing"])).min(1).max(5),
  monthlyVolume: z.enum(["100", "500", "1000", "5000", "10000", "25000", "50000+"]),
  sampleMessage: z.string().trim().min(20).max(1500), secondSample: optionalText(1500),
  consentMethod: z.enum(["website", "paper", "verbal", "inbound", "other"]),
  consentDescription: z.string().trim().min(20).max(2500),
  consentEvidenceUrl: optionalUrl, evidence: z.array(evidenceSchema).max(2).default([]),
  privacyPolicyUrl: optionalUrl, termsUrl: optionalUrl,
  notes: optionalText(2000), authorized: z.literal(true), isTest: z.boolean().default(false),
}).strict().superRefine((data, ctx) => {
  if (data.noEin && data.entityType !== "sole_proprietor") {
    ctx.addIssue({ code: "custom", path: ["noEin"], message: "The no-EIN option is only for a sole proprietor." });
  }
  if ((!data.noEin || data.ein) && !/^\d{2}-?\d{7}$/.test(data.ein)) {
    ctx.addIssue({ code: "custom", path: ["ein"], message: "Enter the business's nine-digit EIN." });
  }
  if (!data.consentEvidenceUrl && data.evidence.length === 0) {
    ctx.addIssue({ code: "custom", path: ["consentEvidenceUrl"], message: "Add a consent-page link or upload an example of the consent wording or form." });
  }
});
type Submission = z.infer<typeof phoneSetupSchema>;

export function validPhoneSetupToken(token: unknown, expectedHash: string | undefined): boolean {
  if (typeof token !== "string" || token.length < 32 || token.length > 200 || !/^[a-f0-9]{64}$/.test(expectedHash || "")) return false;
  const actual = createHash("sha256").update(token).digest();
  return timingSafeEqual(actual, Buffer.from(expectedHash!, "hex"));
}
const escape = (value: string) => value.replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));

export function buildPhoneSetupNotification(data: Submission) {
  const rows: Array<[string, string]> = [
    ["Legal business name", data.legalBusinessName], ["DBA / trade name", data.tradeName],
    ["Company type", entityLabels[data.entityType]], ["Industry", data.industry],
    ["EIN", data.noEin && !data.ein ? "Sole proprietor — no EIN" : data.ein],
    ["Registration country", data.registrationCountry],
    ["Street address", data.address1], ["Address line 2", data.address2],
    ["City", data.city], ["State", data.state], ["ZIP", data.zip], ["Website", data.website],
    ["Contact name", data.contactName], ["Contact title", data.contactTitle],
    ["Contact email", data.contactEmail], ["Contact phone", data.contactPhone],
    ["Message types", Array.from(new Set(data.messageTypes)).map((v) => typeLabels[v]).join(", ")],
    ["Estimated messages per month", data.monthlyVolume],
    ["Sample message", data.sampleMessage], ["Second sample", data.secondSample],
    ["Consent method", consentLabels[data.consentMethod]], ["Consent wording / workflow", data.consentDescription],
    ["Consent evidence link", data.consentEvidenceUrl], ["Privacy policy", data.privacyPolicyUrl],
    ["Terms", data.termsUrl], ["Notes", data.notes],
    ["Authorization confirmed", "Yes"],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  return {
    from: "PestFlow <noreply@pestflow.org>", to: [owner], reply_to: data.contactEmail,
    subject: `${data.isTest ? "[TEST] " : ""}Angler permanent number — business details submitted`,
    text: `Angler permanent phone-number setup${data.isTest ? " — TEST SUBMISSION" : ""}\n\nSubmitted values:\n\n${rows.map(([label, value]) => `${label}: ${value}`).join("\n\n")}\n\nSubmission reference: ${data.submissionId}\nThese details have not been submitted to a carrier.`,
    html: `<div style="background:#f3f6f3;padding:24px;font-family:Arial,sans-serif;color:#183729"><div style="max-width:640px;margin:auto;background:white;border:1px solid #dfe8e1;border-radius:14px;overflow:hidden"><div style="background:#14532d;padding:22px"><img src="https://pestflow.org/phone-setup/angler/pestflow-wordmark.png" alt="PestFlow" width="180"></div><div style="padding:26px"><p style="color:#487358;font-size:12px;letter-spacing:1px;font-weight:bold">ANGLER PEST CONTROL</p><h1 style="font-size:26px">${data.isTest ? "TEST: " : ""}Business details received</h1><p>These are the details submitted through the permanent-number form.</p><table style="width:100%;border-collapse:collapse">${rows.map(([label, value]) => `<tr><th style="text-align:left;vertical-align:top;padding:12px 8px;border-bottom:1px solid #e2e8e4;width:34%;font-size:13px">${escape(label)}</th><td style="padding:12px 8px;border-bottom:1px solid #e2e8e4;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere">${escape(value)}</td></tr>`).join("")}</table><p style="font-size:12px;color:#63756a">Reference: ${escape(data.submissionId)}<br>Not submitted to a carrier. Review the supplied details before registration.</p></div></div></div>`,
    attachments: data.evidence.map(({ filename, content }) => ({ filename, content })),
    tags: [{ name: "email_type", value: data.isTest ? "angler_phone_setup_test" : "angler_phone_setup" }],
  };
}

export function createPermanentPhoneRouter(options: { tokenHash?: string; apiKey?: string; fetcher?: typeof fetch } = {}) {
  const router = express.Router();
  const rate = new Map<string, number[]>();
  const completed = new Map<string, { hash: string; id: string }>();
  router.use((_req, res, next) => { res.setHeader("Cache-Control", "no-store"); next(); });
  router.post("/angler", express.json({ limit: "4mb" }), (async (req, res) => {
    const expected = options.tokenHash ?? process.env.PERMANENT_PHONE_ANGLER_TOKEN_SHA256;
    const apiKey = options.apiKey ?? process.env.RESEND_API_KEY;
    if (!expected || !apiKey) return res.status(503).json({ message: "This form is temporarily unavailable. Please contact Trevor." });
    const origin = req.get("origin");
    if (origin && !["https://pestflow.org", "https://www.pestflow.org", ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:5000", "http://localhost:5064"])].includes(origin)) {
      return res.status(403).json({ message: "Please open the original form link." });
    }
    const { token, ...fields } = req.body || {};
    if (!validPhoneSetupToken(token, expected)) return res.status(403).json({ message: "This link is not valid. Please ask Trevor for your form link." });
    const parsed = phoneSetupSchema.safeParse(fields);
    if (!parsed.success) return res.status(400).json({ message: "Please check the highlighted fields.", fields: Array.from(new Set(parsed.error.issues.map((issue) => String(issue.path[0])))), errors: parsed.error.issues.map((issue) => ({ field: String(issue.path[0]), message: issue.message })) });
    const data = parsed.data;
    const email = buildPhoneSetupNotification(data);
    const hash = createHash("sha256").update(JSON.stringify(email)).digest("hex");
    const existing = completed.get(data.submissionId);
    if (existing) return existing.hash === hash ? res.json({ received: true, reference: data.submissionId }) : res.status(409).json({ message: "This submission changed. Reload the form before submitting again." });
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || "angler";
    const recent = (rate.get(key) || []).filter((t) => now - t < 60 * 60 * 1000);
    if (recent.length >= 10) return res.status(429).json({ message: "Too many attempts. Please try again in an hour or contact Trevor." });
    if (rate.size > 1000) rate.clear();
    rate.set(key, [...recent, now]);
    try {
      const response = await (options.fetcher || fetch)("https://api.resend.com/emails", {
        method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `angler-permanent-phone-${data.submissionId}` },
        body: JSON.stringify(email), signal: AbortSignal.timeout(20000),
      });
      const result = await response.json() as { id?: string };
      if (!response.ok || !result.id) return res.status(502).json({ message: "Your details could not be delivered yet. Please keep this page open and try again." });
      if (completed.size > 500) completed.clear();
      completed.set(data.submissionId, { hash, id: result.id });
      return res.json({ received: true, reference: data.submissionId });
    } catch {
      return res.status(502).json({ message: "Your details could not be delivered yet. Please keep this page open and try again." });
    }
  }) as RequestHandler);
  router.use(((err, _req, res, _next) => {
    res.status(err?.type === "entity.too.large" ? 413 : 400).json({ message: "Please use files up to 1 MB each and check the form before trying again." });
  }) as express.ErrorRequestHandler);
  return router;
}
