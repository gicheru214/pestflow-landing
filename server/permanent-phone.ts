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
const entityLabels = {
  llc: "LLC", corporation: "Private corporation", partnership: "Partnership",
  sole_proprietor: "Sole proprietor", public_company: "Publicly traded company",
  nonprofit: "Nonprofit", government: "Government",
};

export const phoneSetupSchema = z.object({
  submissionId: z.string().uuid(),
  legalBusinessName: requiredText(), tradeName: optionalText(),
  entityType: z.enum(["llc", "corporation", "partnership", "sole_proprietor", "public_company", "nonprofit", "government"]),
  ein: optionalText(20), noEin: z.boolean().default(false),
  address1: requiredText(), city: requiredText(),
  state: z.string().regex(/^[A-Z]{2}$/), zip: z.string().regex(/^\d{5}(-\d{4})?$/),
  website: z.union([z.literal(""), webUrl]).optional().default(""),
  contactName: requiredText(),
  contactEmail: z.string().trim().email().max(254),
  contactPhone: z.string().trim().max(30).refine(isValidNanpPhone, "Enter a valid U.S. phone number."),
  isTest: z.boolean().default(false),
}).strict().superRefine((data, ctx) => {
  if (data.noEin && data.entityType !== "sole_proprietor") {
    ctx.addIssue({ code: "custom", path: ["noEin"], message: "The no-EIN option is only for a sole proprietor." });
  }
  if ((data.entityType !== "sole_proprietor" || data.ein) && !/^\d{2}-?\d{7}$/.test(data.ein)) {
    ctx.addIssue({ code: "custom", path: ["ein"], message: "Enter the business's nine-digit EIN." });
  }
});
type Submission = z.infer<typeof phoneSetupSchema>;
export const phoneBusinesses = {
  angler: { name: "Angler Pest Control", shortName: "Angler" },
  jorge: { name: "Green Leader Pest Control", shortName: "Green Leader" },
  gabe: { name: "Fort Bend Pest Management", shortName: "Fort Bend" },
} as const;
export type PhoneBusiness = keyof typeof phoneBusinesses;
function isPhoneBusiness(value: unknown): value is PhoneBusiness {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(phoneBusinesses,value);
}

const prefillSchema = z.object({
  legalBusinessName: requiredText().optional(), tradeName: requiredText().optional(),
  entityType: z.enum(["llc", "corporation", "partnership", "sole_proprietor", "public_company", "nonprofit", "government"]).optional(),
  address1: requiredText().optional(), city: requiredText().optional(),
  state: z.string().regex(/^[A-Z]{2}$/).optional(), zip: z.string().regex(/^\d{5}(-\d{4})?$/).optional(),
  website: webUrl.optional(), contactName: requiredText().optional(),
  contactEmail: z.string().trim().email().max(254).optional(),
  contactPhone: z.string().trim().max(30).refine(isValidNanpPhone).optional(),
});
export function phoneSetupPrefill(value: unknown, business: PhoneBusiness = "angler") {
  const result = prefillSchema.safeParse(value);
  if (!result.success) return {};
  if (business === "angler") delete result.data.legalBusinessName;
  return result.data;
}
function allowedOrigin(origin: string | undefined) {
  return !origin || ["https://pestflow.org", "https://www.pestflow.org", ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:5000", "http://localhost:5064"])].includes(origin);
}

export function validPhoneSetupToken(token: unknown, expectedHash: string | undefined): boolean {
  if (typeof token !== "string" || token.length < 32 || token.length > 200 || !/^[a-f0-9]{64}$/.test(expectedHash || "")) return false;
  const actual = createHash("sha256").update(token).digest();
  return timingSafeEqual(actual, Buffer.from(expectedHash!, "hex"));
}
const escape = (value: string) => value.replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));

export function buildPhoneSetupNotification(data: Submission, business: PhoneBusiness = "angler") {
  const profile = phoneBusinesses[business];
  const rows: Array<[string, string]> = [
    [data.entityType === "sole_proprietor" ? "Full legal name" : "Legal business name", data.legalBusinessName],
    ["Business / DBA name", data.tradeName],
    ["Company type", entityLabels[data.entityType]],
    ["EIN", data.ein || (data.noEin ? "No EIN (confirmed by submitter)" : "Not provided (sole proprietor)")],
    ["Street address", data.address1],
    ["City", data.city], ["State", data.state], ["ZIP", data.zip], ["Website", data.website],
    ["Contact name", data.contactName],
    ["Contact email", data.contactEmail], ["Contact phone", data.contactPhone],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  return {
    from: "PestFlow <noreply@pestflow.org>", to: [owner], reply_to: data.contactEmail,
    subject: `${data.isTest ? "[TEST] " : ""}${profile.shortName} permanent number — business details submitted`,
    text: `${profile.shortName} permanent phone-number setup${data.isTest ? " — TEST SUBMISSION" : ""}\n\nSubmitted values:\n\n${rows.map(([label, value]) => `${label}: ${value}`).join("\n\n")}\n\nSubmission reference: ${data.submissionId}\nThese details have not been submitted to a carrier.`,
    html: `<div style="background:#f3f6f3;padding:24px;font-family:Arial,sans-serif;color:#183729"><div style="max-width:640px;margin:auto;background:white;border:1px solid #dfe8e1;border-radius:14px;overflow:hidden"><div style="background:#14532d;padding:22px"><img src="https://pestflow.org/phone-setup/angler/pestflow-wordmark.png" alt="PestFlow" width="180"></div><div style="padding:26px"><p style="color:#487358;font-size:12px;letter-spacing:1px;font-weight:bold">${escape(profile.name.toUpperCase())}</p><h1 style="font-size:26px">${data.isTest ? "TEST: " : ""}Business details received</h1><p>These are the details submitted through the permanent-number form.</p><table style="width:100%;border-collapse:collapse">${rows.map(([label, value]) => `<tr><th style="text-align:left;vertical-align:top;padding:12px 8px;border-bottom:1px solid #e2e8e4;width:34%;font-size:13px">${escape(label)}</th><td style="padding:12px 8px;border-bottom:1px solid #e2e8e4;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere">${escape(value)}</td></tr>`).join("")}</table><p style="font-size:12px;color:#63756a">Reference: ${escape(data.submissionId)}<br>Not submitted to a carrier. Review the supplied details before registration.</p></div></div></div>`,
    tags: [{ name: "email_type", value: data.isTest ? "phone_setup_test" : "phone_setup" }],
  };
}

type BusinessConfig = { tokenHash?: string; prefill?: unknown };
export function createPermanentPhoneRouter(options: { tokenHash?: string; apiKey?: string; fetcher?: typeof fetch; prefill?: unknown; businesses?: Partial<Record<PhoneBusiness,BusinessConfig>> } = {}) {
  const router = express.Router();
  const rate = new Map<string, number[]>();
  const completed = new Map<string, { hash: string; id: string }>();
  const configFor = (business: PhoneBusiness) => {
    const local = options.businesses?.[business] || (business === "angler" ? {tokenHash:options.tokenHash,prefill:options.prefill} : {});
    const expected = local.tokenHash ?? process.env[`PERMANENT_PHONE_${business.toUpperCase()}_TOKEN_SHA256`];
    let saved = local.prefill;
    if(saved === undefined){
      try { saved = JSON.parse(process.env[`PERMANENT_PHONE_${business.toUpperCase()}_PREFILL_JSON`] || "{}"); }
      catch { saved = {}; }
    }
    return {expected,saved};
  };
  router.use((_req,res,next)=>{res.setHeader("Cache-Control","no-store");next();});
  router.post("/:business/context",express.json({limit:"2kb"}),(req,res)=>{
    const business=req.params.business;
    if(!isPhoneBusiness(business))return res.status(404).json({message:"Form not found."});
    const {expected,saved}=configFor(business);
    if(!expected)return res.status(503).json({message:"Please open the original form link."});
    if(!allowedOrigin(req.get("origin"))||!validPhoneSetupToken(req.body?.token,expected))return res.status(403).json({message:"Please open the original form link."});
    return res.json({fields:phoneSetupPrefill(saved,business)});
  });
  router.post("/:business",express.json({limit:"20kb"}),(async(req,res)=>{
    const business=req.params.business;
    if(!isPhoneBusiness(business))return res.status(404).json({message:"Form not found."});
    const {expected}=configFor(business);
    const apiKey=options.apiKey??process.env.RESEND_API_KEY;
    if(!expected||!apiKey)return res.status(503).json({message:"This form is temporarily unavailable. Please reply to your setup email."});
    if(!allowedOrigin(req.get("origin")))return res.status(403).json({message:"Please open the original form link."});
    const {token,...fields}=req.body||{};
    if(!validPhoneSetupToken(token,expected))return res.status(403).json({message:"This link is not valid. Please use the original form link."});
    const parsed=phoneSetupSchema.safeParse(fields);
    if(!parsed.success)return res.status(400).json({message:"Please check the highlighted fields.",fields:Array.from(new Set(parsed.error.issues.map(issue=>String(issue.path[0])))),errors:parsed.error.issues.map(issue=>({field:String(issue.path[0]),message:issue.message}))});
    const data=parsed.data;
    const email=buildPhoneSetupNotification(data,business);
    const hash=createHash("sha256").update(JSON.stringify(email)).digest("hex");
    const submissionKey=business+":"+data.submissionId;
    const existing=completed.get(submissionKey);
    if(existing)return existing.hash===hash?res.json({received:true,reference:data.submissionId}):res.status(409).json({message:"This submission changed. Reload the form before submitting again."});
    const now=Date.now();const key=business+":"+(req.ip||req.socket.remoteAddress||"form");
    const recent=(rate.get(key)||[]).filter(t=>now-t<60*60*1000);
    if(recent.length>=10)return res.status(429).json({message:"Too many attempts. Please try again later or reply to your setup email."});
    if(rate.size>1000)rate.clear();rate.set(key,[...recent,now]);
    try{
      const response=await(options.fetcher||fetch)("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${apiKey}`,"Content-Type":"application/json","Idempotency-Key":`${business}-permanent-phone-${data.submissionId}`},body:JSON.stringify(email),signal:AbortSignal.timeout(20000)});
      const result=await response.json() as {id?:string};
      if(!response.ok||!result.id)return res.status(502).json({message:"Your details could not be delivered yet. Please keep this page open and try again."});
      if(completed.size>500)completed.clear();completed.set(submissionKey,{hash,id:result.id});
      return res.json({received:true,reference:data.submissionId});
    }catch{return res.status(502).json({message:"Your details could not be delivered yet. Please keep this page open and try again."});}
  }) as RequestHandler);
  router.use(((err,_req,res,_next)=>{res.status(err?.type==="entity.too.large"?413:400).json({message:"Please check the business details and try again."});}) as express.ErrorRequestHandler);
  return router;
}
