import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import express from "express";
import { phoneSetupSchema, buildPhoneSetupNotification, createPermanentPhoneRouter, validPhoneSetupToken, phoneSetupPrefill } from "./permanent-phone";

const token = "unit-test-private-token-".repeat(3);
const tokenHash = createHash("sha256").update(token).digest("hex");
export const fixture = () => ({
  submissionId: randomUUID(), legalBusinessName: "Fictional Pest Company LLC",
  entityType: "llc", ein: "12-3456789", noEin: false,
  address1: "123 Example Street", city: "Tyler", state: "TX", zip: "75701",
  website: "https://example.com", contactName: "Morgan Example",
  contactEmail: "test@example.com", contactPhone: "9035550123", isTest: true,
});

test("EIN is required for an LLC; a sole proprietor may explicitly have no EIN", () => {
  assert.equal(phoneSetupSchema.safeParse(fixture()).success, true);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),ein:""}).success, false);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),ein:"123-45-6789"}).success, false);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),ein:"",noEin:true}).success, false);
  assert.equal(phoneSetupSchema.safeParse({...fixture(),entityType:"sole_proprietor",ein:"",noEin:true}).success, true);
});
test("business basics submit without consent, use case, volume, or attachments", () => {
  const basic=fixture();
  assert.equal(phoneSetupSchema.safeParse(basic).success, true);
  for(const removed of ["consentEvidenceUrl","messageTypes","monthlyVolume","sampleMessage","evidence","authorized","industry","contactTitle"]){
    assert.ok(!(removed in basic));
  }
  assert.equal(phoneSetupSchema.safeParse({...fixture(),to:["stranger@example.com"]}).success, false);
});
test("business name, address, website, and contact details are still validated", () => {
  for(const [field,value] of [["legalBusinessName",""],["address1",""],["contactName",""],["contactEmail","invalid"],["website","javascript:alert(1)"],["contactPhone","123"]]){
    assert.equal(phoneSetupSchema.safeParse({...fixture(),[field]:value}).success,false,field);
  }
});
test("notifications include only actual submitted details and escape HTML", () => {
  const data=phoneSetupSchema.parse({...fixture(),legalBusinessName:'Example <script>alert(1)</script>'});
  const email=buildPhoneSetupNotification(data);
  assert.deepEqual(email.to,["tgicheru21@gmail.com"]);
  assert.equal(email.reply_to,"test@example.com");
  assert.ok(email.text.includes("12-3456789"));
  assert.ok(email.html.includes("&lt;script&gt;"));
  assert.ok(!email.html.includes("<script>"));
  for(const removed of ["Consent", "Message types:", "Estimated messages", "Sample message:", "Privacy policy:", "Industry:"]){
    assert.ok(!email.text.includes(removed));
  }
  assert.ok(!email.text.includes(token));
  assert.ok(!("attachments" in email));
});
test("unconfigured or mismatched private links fail closed", () => {
  assert.equal(validPhoneSetupToken(token,tokenHash),true);
  assert.equal(validPhoneSetupToken(token+"x",tokenHash),false);
  assert.equal(validPhoneSetupToken(token,undefined),false);
});
test("saved details never include EIN, legal-name guesses, or unknown settings", () => {
  assert.deepEqual(phoneSetupPrefill({city:"Yantis",state:"TX",zip:"75497",contactName:"Morgan Example",ein:"12-3456789",legalBusinessName:"Guess",secret:"hidden"}),{city:"Yantis",state:"TX",zip:"75497",contactName:"Morgan Example"});
  assert.equal(phoneSetupSchema.safeParse({...fixture(),website:""}).success,true);
});
async function withServer(fetcher: typeof fetch, fn: (url:string)=>Promise<void>) {
  const app=express();app.use("/api/permanent-phone",createPermanentPhoneRouter({tokenHash,apiKey:"fake-key",fetcher,prefill:{city:"Yantis",contactName:"Morgan Example",ein:"must-not-return"}}));
  const server=app.listen(0,"127.0.0.1");
  await new Promise<void>((resolve)=>server.once("listening",resolve));
  const address=server.address() as {port:number};
  try {await fn(`http://127.0.0.1:${address.port}/api/permanent-phone/angler`);}
  finally {await new Promise<void>((resolve,reject)=>server.close((err)=>err?reject(err):resolve()));}
}
const post=(url:string,body:unknown,origin="https://pestflow.org")=>fetch(url,{method:"POST",headers:{"Content-Type":"application/json",origin},body:JSON.stringify(body)});
test("saved contact details require the same private link and origin",async()=>{
  await withServer((async()=>{throw Error('Context lookup must not send an email');}) as typeof fetch,async(url)=>{
    const contextUrl=url+'/context';
    assert.equal((await post(contextUrl,{token:"wrong"})).status,403);
    assert.equal((await post(contextUrl,{token},"https://attacker.example")).status,403);
    const response=await post(contextUrl,{token});
    assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
    assert.deepEqual(await response.json(),{fields:{city:"Yantis",contactName:"Morgan Example"}});
  });
});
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
    assert.equal((await post(url,{...submission,legalBusinessName:"Changed Company LLC"})).status,409);
    assert.equal(bodies.length,1);assert.deepEqual(bodies[0].to,["tgicheru21@gmail.com"]);
  });
});
test("provider rejection never produces a success confirmation",async()=>{
  await withServer((async()=>new Response(JSON.stringify({message:"rejected"}),{status:500})) as typeof fetch,async(url)=>{
    const response=await post(url,{...fixture(),token});
    assert.equal(response.status,502);assert.equal((await response.json()).received,undefined);
  });
});
