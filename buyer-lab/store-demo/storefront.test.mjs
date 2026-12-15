import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {JSDOM} from "jsdom";

const here=path.dirname(fileURLToPath(import.meta.url));
const html=fs.readFileSync(path.join(here,"index.html"),"utf8");
const code=fs.readFileSync(path.join(here,"store.mjs"),"utf8");
const css=fs.readFileSync(path.join(here,"store.css"),"utf8");
const catalog=JSON.parse(fs.readFileSync(path.join(here,"../catalog.json"),"utf8"));
const official=catalog.products.filter(p=>p.bank==="historical-44");

async function session(data=catalog,saved=[]){
 const dom=new JSDOM(html,{url:"https://arazvera-technologies.github.io/buyer-lab/store-demo/",runScripts:"outside-only",pretendToBeVisual:true});
 const w=dom.window,calls=[];
 w.localStorage.setItem("arazvera.cart.v1",JSON.stringify(saved));
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.fetch=async url=>{
  calls.push(String(url));
  if(url==="../catalog.json")return{ok:true,json:async()=>data};
  throw new Error("Unexpected network request: "+url);
 };
 w.eval(code);
 await new Promise(resolve=>setTimeout(resolve,20));
 return{dom,document:w.document,calls};
}
function click(d,id){const el=d.getElementById(id);assert.ok(el,"missing control "+id);el.click();return el}

test("44 unique public metadata entries remain distinct from sale-cleared products",()=>{
 assert.equal(official.length,44);
 assert.equal(new Set(official.map(p=>p.id)).size,44);
 assert.deepEqual(catalog.readinessSummary,{
  catalogueEntries:44,internallyTechnicallyVerified:42,laboratoryEvidenceRecords:2,
  approvedForDirectSale:0,approvedForProductionDelivery:0
 });
 assert.ok(official.every(p=>p.readiness.includes("not production or sale cleared")));
 assert.ok(official.every(p=>p.evidenceSnapshot==="2026-11-18"));
});

test("the 45th L1 product uses only its owner-authorized one-time price and opening preview",()=>{
 const product=catalog.products.find(p=>p.id==="ARAZVERA-L1-GUMROAD-AIRTABLE-SYNC-001");
 assert.ok(product);
 assert.equal(product.regularPriceUsd,1800);
 assert.equal(product.launchPriceUsd,900);
 assert.equal(product.launchDiscountPercent,50);
 assert.equal(product.priceModel,"one_time_source_code_license");
 assert.equal(product.priceStatus,"proposed_launch_preview");
 assert.match(product.readiness,/Enquiry only/);
 assert.equal([product.regularPriceUsd,product.launchPriceUsd].includes(29),false);
});
test("all 44 product prices are positive and launch prices are exactly half of regular prices",()=>{
 assert.equal(official.length,44);
 for(const product of official){
  assert.ok(Number.isFinite(product.regularPriceUsd)&&product.regularPriceUsd>0,product.id);
  assert.equal(product.launchDiscountPercent,50,product.id);
  assert.equal(product.launchPriceUsd,Math.round(product.regularPriceUsd*50)/100,product.id);
  assert.equal(product.priceModel,"one_time_source_code_license",product.id);
 }
});
test("public catalogue contains no obsolete account, Render, bank or crypto checkout messaging",()=>{
 for(const text of [html,code,css]){
  assert.doesNotMatch(text,/onrender\.com|ACCOUNT_URL|OFFER_URL|Bank payment|bank payment integration|USDT|TRON TRC-20|Sign in|Sign up|secure account checkout|checkout_available/i);
 }
 assert.match(html,/NO ONLINE CHECKOUT/);
 assert.match(html,/WRITTEN PROPOSALS/);
 assert.match(html,/no account required/i);
 assert.doesNotMatch(html,/id="pay"/i);
 assert.match(css,/\.priceOriginal/);
 assert.match(css,/text-decoration-color:#e98f8f/);
 assert.match(css,/\.priceCurrent/);
 assert.match(css,/\.discountBadge/);
});

test("catalogue loads only the static catalogue file and renders 45 entries",async()=>{
 const{document:d,calls,dom}=await session();
 assert.deepEqual(calls,["../catalog.json"]);
 assert.equal(d.getElementById("grid").children.length,45);
 assert.equal(d.getElementById("count").textContent,"45");
 assert.equal(d.querySelectorAll(".priceOriginal").length,45);
 assert.equal(d.querySelectorAll(".priceCurrent").length,45);
 assert.equal(d.querySelectorAll(".discountBadge").length,45);
 const l1=d.getElementById("ARAZVERA-L1-GUMROAD-AIRTABLE-SYNC-001");
 assert.ok(l1);
 assert.equal(l1.querySelector(".priceOriginal").textContent,"$1,800");
 assert.equal(l1.querySelector(".priceCurrent").textContent,"$900");
 assert.equal(d.querySelectorAll(".productArtwork").length,44);
 for(const img of d.querySelectorAll(".productArtwork")){
  assert.ok(img.alt);
  assert.ok(img.getAttribute("src").startsWith("images/"));
  assert.ok(fs.existsSync(path.join(here,img.getAttribute("src"))));
 }
 dom.window.close();
});

test("level filters and search operate on the full catalogue",async()=>{
 const{document:d,dom}=await session();
 const counts={L1:1,L2:25,L3:8,L4:6,BUNDLE:5};
 for(const[level,count]of Object.entries(counts)){
  const select=d.getElementById("level");select.value=level;
  select.dispatchEvent(new dom.window.Event("change"));
  assert.equal(d.getElementById("grid").children.length,count);
 }
 const select=d.getElementById("level");select.value="all";select.dispatchEvent(new dom.window.Event("change"));
 const q=d.getElementById("query");q.value="reconciliation";q.dispatchEvent(new dom.window.Event("input"));
 assert.ok(d.getElementById("grid").children.length>0&&d.getElementById("grid").children.length<45);
 q.value="not-a-real-sku";q.dispatchEvent(new dom.window.Event("input"));
 assert.equal(d.getElementById("grid").children.length,0);
 dom.window.close();
});

test("quote list selects products, persists locally and routes to a structured project brief",async()=>{
  const{document:d,dom}=await session();
  d.querySelector(".buy").click();
  assert.equal(d.getElementById("cartCount").textContent,"1");
  click(d,"openCart");
  assert.equal(d.getElementById("drawer").getAttribute("aria-hidden"),"false");
  assert.equal(d.querySelectorAll("#cartItems .cartLine").length,1);
  assert.match(d.getElementById("continueCart").textContent,/Complete project brief/);
  const link=d.querySelector("#cartAlternatives .quoteLink");
  assert.ok(link);
  const linkUrl=new URL(link.href);
  assert.equal(linkUrl.pathname,"/buyer-lab/freelance.html");
  assert.equal(linkUrl.hash,"#brief");
  const sku=linkUrl.searchParams.get("sku");
  assert.ok(official.some(product=>product.id===sku));
  assert.deepEqual(JSON.parse(dom.window.localStorage.getItem("arazvera.quoteList.v1")),[sku]);
  assert.equal(dom.window.localStorage.getItem("arazvera.cart.v1"),null);
  d.querySelector("#cartItems .remove").click();
  assert.equal(d.getElementById("cartCount").textContent,"0");
  dom.window.close();
});

test("legacy saved cart migrates to the quote list without account handoff",async()=>{
 const id=official[0].id;
 const{document:d,dom}=await session(catalog,[id,id,"FAKE"]);
 assert.equal(d.getElementById("cartCount").textContent,"1");
 assert.deepEqual(JSON.parse(dom.window.localStorage.getItem("arazvera.quoteList.v1")),[id]);
 assert.equal(dom.window.localStorage.getItem("arazvera.cart.v1"),null);
 assert.equal(d.getElementById("continueCart").disabled,false);
 assert.equal(d.querySelector("#cartItems").textContent.includes(id),true);
 dom.window.close();
});

test("product action adds the selected SKU to the quote list and opens it",async()=>{
 const{document:d,dom}=await session();
 const button=[...d.querySelectorAll(".item button.detailLink")].find(b=>b.textContent.includes("Add to quote list & review"));
 assert.ok(button);button.click();
 assert.equal(d.getElementById("cartCount").textContent,"1");
 assert.equal(d.getElementById("drawer").getAttribute("aria-hidden"),"false");
 assert.ok(d.querySelector("#cartAlternatives .quoteLink"));
 dom.window.close();
});

test("detail modal uses safe text and links only to related public proof and a written quote",async()=>{
 const hostile=JSON.parse(JSON.stringify(catalog));
 const product=hostile.products.find(p=>p.id==="ARAZVERA-L2-DATA-RECONCILIATION-LAB-001");
 const id=product.id;product.title="<img src=x onerror=alert(1)>";
 const{document:d,dom}=await session(hostile);
 assert.equal(d.querySelector(".item img[onerror]"),null);
 [...d.querySelectorAll(".item button.detailLink")].find(b=>b.textContent.includes("View scope")).click();
 assert.equal(d.getElementById("detail").open,true);
 assert.equal(d.getElementById("dTitle").textContent,product.title);
 assert.equal(d.getElementById("dId").textContent,id);
 assert.ok(/^https:\/\//.test(d.getElementById("dProof").href));
 const quoteUrl=new URL(d.getElementById("dQuote").href);
  assert.equal(quoteUrl.pathname,"/buyer-lab/freelance.html");
  assert.equal(quoteUrl.hash,"#brief");
  assert.ok(quoteUrl.searchParams.getAll("sku").includes(id));
 assert.ok(d.getElementById("dLivePrice").querySelector(".priceOriginal"));
 assert.ok(d.getElementById("dLivePrice").querySelector(".priceCurrent"));
 assert.match(d.getElementById("dLivePrice").textContent,/direct checkout is not yet enabled/i);
 click(d,"hideDetail");assert.equal(d.getElementById("detail").open,false);
 dom.window.close();
});

test("unavailable catalogue fails closed",async()=>{
 const{document:d,dom}=await session({products:[]});
 assert.equal(d.getElementById("grid").children.length,0);
 assert.equal(d.getElementById("count").textContent,"0");
 assert.match(d.getElementById("message").textContent,/temporarily unavailable/i);
 dom.window.close();
});

test("freelance and pilot pages offer clear email-based proposals without obsolete account links",()=>{
 const freelance=fs.readFileSync(path.join(here,"../freelance.html"),"utf8");
 const info=fs.readFileSync(path.join(here,"../info.html"),"utf8");
 const pilot=fs.readFileSync(path.join(here,"../supplier-preflight/pilot/index.html"),"utf8");
 for(const page of [freelance,info,pilot])assert.doesNotMatch(page,/onrender\.com|Bank payment|bank payment integration/i);
 assert.match(freelance,/id="brief-form"/);
 assert.match(freelance,/contact\.arazvera@gmail\.com/);
 assert.match(freelance,/does not create a server-side ticket/i);
 assert.match(freelance,/name="sku" rows="3" maxlength="1800"/);
 assert.match(freelance,/does not upload or store the form contents/i);
 assert.match(info,/does not provide online checkout/i);
 assert.match(pilot,/Request a written quotation/);
  assert.doesNotMatch(pilot,/<\/a>><a/);
 assert.match(pilot,/href="\/buyer-lab\/freelance\.html\?category=Data%20engineering&amp;level=L2/);
 assert.match(freelance,/const allowedCategories=new Set/);
 assert.match(code,/50% launch-price preview/);
 assert.match(freelance,/30-day opening offer/);
 assert.match(freelance,/valid through 10 January 2027/);
 assert.match(freelance,/30-day opening offer — valid through 10 January 2027/);
 for(const level of ["L1","L2","L3","L4","L5","L6","L7"]){
  assert.ok(freelance.includes('data-level-price="'+level+'"'),"missing "+level+" price");
 }
 assert.equal((freelance.match(/50% OFF/g)||[]).length,7);
 assert.match(freelance,/requestedRequirements\.slice\(0,1800\)/);
});
test('public JavaScript makes no account, payment or external-offer requests',async()=>{const{dom,calls}=await session();assert.deepEqual(calls,['../catalog.json']);assert.doesNotMatch(code,/https?:\/\//);dom.window.close()});
