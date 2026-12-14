import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import express from "express";
import { phoneSetupSchema, buildPhoneSetupNotification, createPermanentPhoneRouter, validPhoneSetupToken } from "./permanent-phone";

const token = "unit-test-private-token-".repeat(3);
const tokenHash = createHash("sha256").update(token).digest("hex");
export const fixture = () => ({
  submissionId: randomUUID(), legalBusinessName: "Fictional Pest Company LLC", tradeName: "Fictional Pest",
  industry: "Pest control", entityType: "llc", ein: "12-3456789", noEin: false, registrationCountry: "US",
  address1: "123 Example Street", address2: "", city: "Tyler", state: "TX", zip: "75701",
  website: "https://example.com", contactName: "Morgan Example", contactTitle: "Owner",
  contactEmail: "test@example.com", contactPhone: "9035550123", messageTypes: ["appointments", "support"],
  monthlyVolume: "500", sampleMessage: "Fictional Pest: your visit is tomorrow. Reply STOP to opt out.",
  secondSample: "", consentMethod: "website", consentDescription: "Customers choose our separate optional SMS checkbox before submitting their form.",
  consentEvidenceUrl: "https://example.com/consent", evidence: [], privacyPolicyUrl: "", termsUrl: "",
  notes: "", authorized: true, isTest: true,
});

test("EIN is required for an LLC; a sole proprietor may explicitly have no EIN", () => {
  assert.equal(phoneSetupSchema.safeParse(fixture()).success, true);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),ein:""}).success, false);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),ein:"123-45-6789"}).success, false);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),ein:"",noEin:true}).success, false);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),entityType:"sole_proprietor",ein:"",noEin:true}).success, true);
});
test("consent evidence and authorization cannot be omitted", () => {
  assert.equal(phoneSetupSchema.safeParse({...fixture(),consentEvidenceUrl:""}).success, false);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),authorized:false}).success, false);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),to:["stranger@example.com"]}).success, false);
});
test("uploads must match their declared file types and limits", () => {
  const pdf={filename:"consent.pdf",type:"application/pdf",content:Buffer.from("%PDF-1.7\nExample consent").toString("base64")};
  assert.equal(phoneSetupSchema.safeParse({...fixture(),consentEvidenceUrl:"",evidence:[pdf]}).success,true);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),evidence:[{...pdf,type:"image/png"}]}).success,false);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),evidence:[{...pdf,filename:"../../consent.pdf"}]}).success,false);
});
test("notifications include only actual submitted details and escape HTML", () => {
  const data=phoneSetupSchema.parse({...fixture(),legalBusinessName:'Example <script>alert(1)</script>',notes:"Actual submitted note"});
  const email=buildPhoneSetupNotification(data);
  assert.deepEqual(email.to,["tgicheru21@gmail.com"]);
  assert.equal(email.reply_to,"test@example.com");
  assert.ok(email.text.includes("12-3456789"));
  assert.ok(email.html.includes("&lt;script&gt;"));
  assert.ok(!email.html.includes("<script>"));
  assert.ok(!email.text.includes("Address line 2:"));
  assert.ok(!email.text.includes("Privacy policy:"));
  assert.ok(!email.text.includes(token));
  assert.ok(email.text.includes("Actual submitted note"));
});
test("unconfigured or mismatched private links fail closed", () => {
  assert.equal(validPhoneSetupToken(token,tokenHash),true);
  assert.equal(validPhoneSetupToken(token+"x",tokenHash),false);
  assert.equal(validPhoneSetupToken(token,undefined),false);
});
async function withServer(fetcher: typeof fetch, fn: (url:string)=>Promise<void>) {
  const app=express();app.use("/api/permanent-phone",createPermanentPhoneRouter({tokenHash,apiKey:"fake-key",fetcher}));
  const server=app.listen(0,"127.0.0.1");
  await new Promise<void>((resolve)=>server.once("listening",resolve));
  const address=server.address() as {port:number};
  try {await fn(`http://127.0.0.1:${address.port}/api/permanent-phone/angler`);}
  finally {await new Promise<void>((resolve,reject)=>server.close((err)=>err?reject(err):resolve()));}
}
const post=(url:string,body:unknown,origin="https://pestflow.org")=>fetch(url,{method:"POST",headers:{"Content-Type":"application/json",origin},body:JSON.stringify(body)});
test("invalid link, foreign origin, and invalid data never send email",async()=>{
  let calls=0;
  await withServer((async()=>{calls++;return new Response(JSON.stringify({id:"email-1"}));}) as typeof fetch,async(url)=>{
    assert.equal((await post(url,{...fixture(),token:"wrong"})).status,403);
    assert.equal((await post(url,{...fixture(),token},"https://attacker.example")).status,403);
    assert.equal((await post(url,{...fixture(),ein:"",token})).status,400);
    assert.equal(calls,0);
  });
});
test("success sends only to Trevor; repeat submission is idempotent; changed content needs a new ID",async()=>{
  const bodies:Record<string,unknown>[]=[];
  await withServer((async(_url,options)=>{bodies.push(JSON.parse(String(options?.body)));return new Response(JSON.stringify({id:"email-1"}),{status:200});}) as typeof fetch,async(url)=>{
    const submission={...fixture(),token};
    const response=await post(url,submission);
    assert.equal(response.status,200);
    const result=await response.json();assert.equal(result.received,true);assert.equal(result.reference,submission.submissionId);
    assert.equal((await post(url,submission)).status,200);
    assert.equal((await post(url,{...submission,notes:"Changed"})).status,409);
    assert.equal(bodies.length,1);assert.deepEqual(bodies[0].to,["tgicheru21@gmail.com"]);
  });
});
test("provider rejection never produces a success confirmation",async()=>{
  await withServer((async()=>new Response(JSON.stringify({message:"rejected"}),{status:500})) as typeof fetch,async(url)=>{
    const response=await post(url,{...fixture(),token});
    assert.equal(response.status,502);assert.equal((await response.json()).received,undefined);
  });
});
