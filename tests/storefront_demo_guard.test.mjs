import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve,dirname} from "node:path";

const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,"..");
const read=p=>readFileSync(resolve(root,p),"utf8");
const html=read("buyer-lab/store-demo/index.html");
const js=read("buyer-lab/store-demo/store.mjs");
const css=read("buyer-lab/store-demo/store.css");
const buyer=read("buyer-lab/index.html");
const home=read("index.html");
const freelance=read("buyer-lab/freelance.html");
const storeReadme=read("buyer-lab/store-demo/README.md");
const info=read("buyer-lab/info.html");
const pilot=read("buyer-lab/supplier-preflight/pilot/index.html");
const sitemap=read("sitemap.xml");
const catalog=JSON.parse(read("buyer-lab/catalog.json"));

test("44 public catalogue records are unique and not represented as production-cleared",()=>{
 const rows=catalog.products.filter(p=>p.bank==="historical-44");
 assert.equal(rows.length,44);
 assert.equal(new Set(rows.map(p=>p.id)).size,44);
 assert.deepEqual(catalog.readinessSummary,{
  catalogueEntries:44,internallyTechnicallyVerified:42,laboratoryEvidenceRecords:2,
  approvedForDirectSale:0,approvedForProductionDelivery:0
 });
 assert.ok(rows.every(p=>p.readiness.includes("not production or sale cleared")));
 assert.ok(rows.every(p=>p.evidenceSnapshot==="2026-11-18"));
 assert.ok(js.includes('fetch("../catalog.json"'));
 assert.ok(js.includes("products.length!==44"));
});

test("public catalogue is canonical, indexable and clearly enquiry-only",()=>{
 assert.ok(html.includes('name="robots" content="index,follow'));
 assert.ok(html.includes('rel="canonical"'));
 assert.ok(html.includes("PUBLIC ENGINEERING CATALOGUE"));
 assert.ok(html.includes("NO ONLINE CHECKOUT"));
 assert.ok(html.includes("WRITTEN PROPOSALS"));
 assert.ok(html.includes("Quote list"));
 assert.ok(html.includes("This public catalogue does not take orders or collect payments"));
 assert.ok(html.includes("0 products currently approved for direct sale or production delivery"));
 assert.ok(html.includes("Payment instructions are provided only with an approved written invoice"));
 for(const term of ["noindex",'id="pay"',"Test checkout only","ACCOUNT REQUIRED AT CHECKOUT","onrender.com","Bank payment","bank payment integration","USDT","TRON TRC-20","Sign in","Sign up"])assert.equal(html.toLowerCase().includes(term.toLowerCase()),false,term);
 assert.ok(!html.includes("<iframe"));
 assert.ok(html.includes('href="../supplier-preflight/pilot/'));
});

test("quote list is local, SKU-specific and never creates checkout",()=>{
 assert.ok(js.includes("freelanceHref(safeItems)"));
 assert.ok(js.includes("Complete quote request"));
 assert.ok(js.includes("location.assign(freelanceHref(items))"));
 assert.equal(js.includes("mailto:contact.arazvera@gmail.com"),false);
 assert.ok(js.includes("No order is created and no payment is collected here"));
 assert.ok(js.includes("arazvera.quoteList.v1"));
 assert.ok(js.includes("Complete project brief"));
 for(const term of ["onrender.com","ACCOUNT_URL","OFFER_URL","buildCheckoutUrl","resolveCartAction","checkout_available","Continue to secure account checkout","api/charge","payment_intent"])assert.equal(js.toLowerCase().includes(term.toLowerCase()),false,term);
 assert.ok(!js.includes(".innerHTML ="));
 assert.ok(html.includes('id="openCart"'));
 assert.ok(html.includes('id="cartItems"'));
 assert.ok(html.includes('id="continueCart"'));
});

test("private source and seller credentials stay out of public catalogue",()=>{
 const text=html+js+css;
 for(const forbidden of ["av-delivery-l2-","arazvera-source-bank-private-44","SOURCE_ARAZVERA-","PRIVATE_KEY","STRIPE_SECRET_KEY","walletconnect","payment_intent","/api/charge"])assert.equal(text.includes(forbidden),false,"Forbidden: "+forbidden);
 assert.equal(text.includes("github.com/arazvera-technologies/av-delivery-"),false);
});

test("how-to-enquire page explains the 50% preview and first-sale gate",()=>{
 assert.ok(info.includes("50% launch-price preview"));
 assert.ok(info.includes("30-day opening campaign starts only when the first approved release"));
 assert.ok(info.includes("does not provide online checkout"));
 assert.ok(info.includes("50% opening-offer guide rates"));
});
test("customer-facing pages do not send visitors to the retired account host or mention bank gateways",()=>{
 for(const page of [html,js,freelance,info,pilot]){
  assert.equal(page.toLowerCase().includes("onrender.com"),false);
  assert.equal(page.toLowerCase().includes("bank payment"),false);
  assert.equal(page.toLowerCase().includes("bank gateway"),false);
 }
 assert.ok(freelance.includes('id="brief-form"'));
 assert.ok(freelance.includes("does not create a server-side ticket"));
 assert.ok(freelance.includes("does not upload or store the form contents"));
 assert.ok(freelance.includes('maxlength="1800"'));
 assert.ok(freelance.includes("Prepare project enquiry email"));
 assert.ok(info.includes("does not provide online checkout"));
 assert.ok(pilot.includes("Request a written quotation"));
 assert.doesNotMatch(pilot,/<\/a>><a/);
 assert.ok(pilot.includes("/buyer-lab/freelance.html?category=Data%20engineering&amp;level=L2"));
 assert.ok(freelance.includes("const allowedCategories=new Set"));
});

test("public client-facing pages keep provider location private and retain eligibility safeguards",()=>{
 const publicCopy=home+buyer+read("lab/index.html")+read("buyer-lab/proof-plus/README.md")+html+freelance+info+pilot;
 for(const term of ["Iran","Tabriz","Iranian"])assert.equal(publicCopy.toLowerCase().includes(term.toLowerCase()),false,term);
 assert.ok(publicCopy.includes("applicable sanctions and export rules"));
 assert.ok(publicCopy.includes("lawful settlement requirements"));
});

test("freelance services provide a guest email enquiry and transparent seven-level launch prices",()=>{
 assert.ok(freelance.includes("No account, phone call or online payment is required"));
 assert.ok(freelance.includes("this public form does not create a server-side ticket"));
 assert.ok(freelance.includes("contact.arazvera@gmail.com"));
 assert.ok(freelance.includes("Seven engineering scope levels"));
 const expectedPrices=[
  ["L1","$30–$90","$15–$45"],["L2","$100+","$50+"],
  ["L3","$125–$175","$62.50–$87.50"],["L4","$150–$200","$75–$100"],
  ["L5","$175–$250","$87.50–$125"],["L6","$75,000–$150,000","$37,500–$75,000"],
  ["L7","$100,000–$250,000","$50,000–$125,000"]
 ];
 for(const [level,regular,sale] of expectedPrices){
  const card=freelance.slice(freelance.indexOf('data-level-price="'+level+'"'));
  assert.ok(card.includes(regular),level+" regular");
  assert.ok(card.includes(sale),level+" sale");
 }
 assert.ok(freelance.includes("30-day opening offer"));
 assert.ok(freelance.includes("valid through 10 January 2027"));
 assert.ok(freelance.includes("written USD proposal"));
});

test("README and sitemap describe the public enquiry catalogue",()=>{
 assert.ok(storeReadme.includes("public engineering catalogue and enquiry frontend"));
 assert.ok(storeReadme.includes("0 are approved for direct sale"));
 assert.ok(storeReadme.includes("No online checkout or order creation"));
 assert.ok(storeReadme.includes("email draft"));
 assert.ok(sitemap.includes("buyer-lab/store-demo/"));
 assert.ok(sitemap.includes("buyer-lab/freelance.html"));
 assert.ok(buyer.includes("Engineering catalogue &amp; quotes"));
 assert.ok(buyer.includes("supplier-preflight/pilot"));
});
