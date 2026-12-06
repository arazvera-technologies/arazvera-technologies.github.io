import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { buildCheckoutUrl } from './checkout-routing.mjs';
import { resolveCartAction } from './cart-flow.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const html=fs.readFileSync(path.join(here,'index.html'),'utf8');
const code=fs.readFileSync(path.join(here,'store.mjs'),'utf8');
const css=fs.readFileSync(path.join(here,'store.css'),'utf8');
const catalog=JSON.parse(fs.readFileSync(path.join(here,'../catalog.json'),'utf8'));
const official=catalog.products.filter(p=>p.bank==='historical-44');
const PRICE_API_BASE='https://arazvera-store.onrender.com';

async function session(data=catalog,saved=[],url='https://arazvera-technologies.github.io/buyer-lab/store-demo/',offerData=null){
 const dom=new JSDOM(html,{url,runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,calls=[];w.localStorage.setItem("arazvera.cart.v1",JSON.stringify(saved));
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.fetch=async url=>{
  calls.push(url);
  if(url==='../catalog.json')return{ok:true,json:async()=>data};
  if(url==='https://arazvera-customer.onrender.com/api/public/catalog-offers'&&offerData!==null)return{ok:true,json:async()=>offerData};
  throw new Error('Unexpected fetch: '+url);
 };
 w.buildCheckoutUrl=buildCheckoutUrl;
 w.resolveCartAction=resolveCartAction;
 w.eval(code.replace('import { buildCheckoutUrl } from "./checkout-routing.mjs";','').replace('import { resolveCartAction } from "./cart-flow.mjs";',''));
 await new Promise(resolve=>setTimeout(resolve,20));
 return{dom,document:w.document,calls};
}
function click(d,id){const el=d.getElementById(id);assert.ok(el,'missing control '+id);el.click();return el}

test('44 unique public metadata items remain separate from sale-cleared products',()=>{
 assert.equal(official.length,44);
 assert.equal(new Set(official.map(p=>p.id)).size,44);
 assert.ok(official.every(p=>p.readiness.includes('not production or sale cleared')));
 for(const text of [html,code,css])assert.doesNotMatch(text,/av-delivery-l2-|arazvera-source-bank-private-44|RELEASE_MANIFEST_PRIVATE|Trezor|walletAddress|privateKey|BEGIN PRIVATE KEY/i);
 assert.match(html,/NO ONLINE CHECKOUT/);
 assert.match(html,/name="robots" content="index,follow/);
 assert.match(html,/Sign in/);assert.match(html,/Sign up/);assert.match(html,/Add products without an account/);assert.match(html,/written quotation email/);assert.ok(html.includes('Indicative crypto/USD rates and estimates'));assert.match(html,/no order is created/);assert.doesNotMatch(html,/id="pay"/i);
});


test('current licensing gate is explicit for all 44 historical product families',()=>{
 assert.equal(catalog.version,'2026-12-02');
 assert.deepEqual(catalog.readinessSummary,{
  catalogueEntries:44,
  internallyTechnicallyVerified:42,
  laboratoryEvidenceRecords:2,
  approvedForDirectSale:0,
  approvedForProductionDelivery:0
 });
 assert.ok(official.every(p=>p.readiness.includes('commercial/IP licensing review required')));
 assert.ok(official.every(p=>p.readiness.includes('not production or sale cleared')));
 assert.ok(official.every(p=>p.evidenceSnapshot==='2026-11-18'));
});

test('checkout sends the guest to account sign-in and preserves selected products',()=>{
 const sku1='ARAZVERA-L2-AI-EVALUATION-001';
 const sku2='ARAZVERA-L2-DATA-RECONCILIATION-LAB-001';
 const url=new URL(buildCheckoutUrl('https://arazvera-customer.onrender.com/account/',[
  {id:sku1,title:'AI Evaluation'},
  {id:sku2,title:'Data Reconciliation Lab'},
  {id:'FAKE-SKU',title:'Untrusted item'}
 ],sku2));
 assert.equal(url.searchParams.get('return'),'checkout');
 assert.deepEqual(url.searchParams.getAll('sku'),[sku1,sku2]);
 assert.deepEqual(url.searchParams.getAll('title'),['AI Evaluation','Data Reconciliation Lab']);
 assert.equal(url.searchParams.get('focus'),sku2);
});

test('catalogue renders 44 cards and filters by level and search',async()=>{
 const{document:d,calls,dom}=await session();
 assert.ok(calls.includes('../catalog.json'));
 assert.equal(d.getElementById('grid').children.length,44);
 assert.equal(d.getElementById('count').textContent,'44');
 const counts={L2:25,L3:8,L4:6,BUNDLE:5};
 for(const[level,count]of Object.entries(counts)){const s=d.getElementById('level');s.value=level;s.dispatchEvent(new dom.window.Event('change'));assert.equal(d.getElementById('grid').children.length,count)}
 const s=d.getElementById('level');s.value='all';s.dispatchEvent(new dom.window.Event('change'));
 const q=d.getElementById('query');q.value='reconciliation';q.dispatchEvent(new dom.window.Event('input'));assert.ok(d.getElementById('grid').children.length>0&&d.getElementById('grid').children.length<44);
 q.value='not-a-real-sku';q.dispatchEvent(new dom.window.Event('input'));assert.equal(d.getElementById('grid').children.length,0);
 dom.window.close();
});

test('public catalogue does not expose the customer-only FX calculator',async()=>{
 const{document:d,calls,dom}=await session();
 assert.equal(d.getElementById('currency-preview'),null);
 assert.equal(d.getElementById('rateGrid'),null);
 assert.equal(calls.some(url=>String(url).includes('/api/demo/crypto-rates')),false);
 assert.equal(d.getElementById('pay'),null);
 dom.window.close();
});

test('quote list selects products and opens a product-specific email enquiry',async()=>{
 const{document:d,dom}=await session();
 d.querySelector('.buy').click();assert.equal(d.getElementById('cartCount').textContent,'1');
 click(d,'openCart');assert.equal(d.getElementById('drawer').getAttribute('aria-hidden'),'false');
 assert.equal(d.querySelectorAll('#cartItems .cartLine').length,1);
 const link=d.querySelector('#cartAlternatives .quoteLink');assert.ok(link);
 assert.match(link.getAttribute('href'),/^mailto:contact\.arazvera@gmail\.com/);
 const sku=d.querySelector('#cartItems .cartLine small').textContent.split(' · ').pop();
 assert.ok(decodeURIComponent(link.getAttribute('href')).includes(sku));
 d.querySelector('#cartItems .remove').click();assert.equal(d.getElementById('cartCount').textContent,'0');
 d.querySelector('.buy').click();d.querySelector('.item:nth-child(2) .buy').click();assert.equal(d.getElementById('cartCount').textContent,'2');
 click(d,'clear');assert.equal(d.getElementById('cartCount').textContent,'0');
 assert.equal(d.getElementById('pay'),null);
 dom.window.close();
});

test('detail modal uses safe text and includes a written quote link',async()=>{
 const hostile=JSON.parse(JSON.stringify(catalog)),product=hostile.products.find(p=>p.id==='ARAZVERA-L2-DATA-RECONCILIATION-LAB-001');
 const id=product.id;product.title='<img src=x onerror=alert(1)>';
 const{document:d,dom}=await session(hostile);
 assert.equal(d.querySelector('.item img[onerror]'),null);
 [...d.querySelectorAll('.item button.detailLink')].find(b=>b.textContent.includes('View scope')).click();
 assert.equal(d.getElementById('detail').open,true);
 assert.equal(d.getElementById('dTitle').textContent,product.title);
 assert.equal(d.getElementById('dId').textContent,id);
 assert.ok(/^https:\/\//.test(d.getElementById('dProof').href));
 assert.ok(decodeURIComponent(d.getElementById('dQuote').href).includes(id));
 click(d,'hideDetail');assert.equal(d.getElementById('detail').open,false);
 dom.window.close();
});

test('unavailable catalogue fails closed',async()=>{
 const{document:d,dom}=await session({products:[]});
 assert.equal(d.getElementById('grid').children.length,0);
 assert.equal(d.getElementById('count').textContent,'0');
 assert.match(d.getElementById('message').textContent,/temporarily unavailable/i);
 assert.equal(d.getElementById('pay'),null);
 dom.window.close();
});

test('all 44 product artworks remain present and local',async()=>{
 const{document:d,dom}=await session();
 const images=[...d.querySelectorAll('.productArtwork')];
 assert.equal(images.length,44);
 for(const img of images){assert.ok(img.alt);assert.ok(img.getAttribute('src').startsWith('images/'));assert.ok(fs.existsSync(path.join(here,img.getAttribute('src'))))}
 dom.window.close();
});

test('saved cart survives reload and account handoff remains test-only',async()=>{const id=official[0].id;const{document:d,dom}=await session(catalog,[id,id,"FAKE"]);assert.equal(d.getElementById("cartCount").textContent,"1");assert.deepEqual(JSON.parse(dom.window.localStorage.getItem("arazvera.cart.v1")),[id]);assert.equal(d.getElementById("continueCart").disabled,false);assert.match(d.getElementById("continueCart").textContent,/Request written quote/);assert.match(d.getElementById("signIn").href,/return=store/);assert.match(d.getElementById("signUp").href,/return=store/);assert.match(d.getElementById("signUp").href,/mode=up/);assert.match(d.getElementById("myAccount").href,/return=account/);assert.ok(d.querySelector('#cartAlternatives a[href*="freelance.html"]').href.includes(id));click(d,"clear");assert.deepEqual(JSON.parse(dom.window.localStorage.getItem("arazvera.cart.v1")),[]);dom.window.close()});

test('product action adds the selected SKU to the cart for written quotation when no offer exists',async()=>{const{document:d,dom}=await session();const btn=[...d.querySelectorAll('.item button.detailLink')].find(b=>b.textContent.includes('Add to cart & review'));btn.click();assert.equal(d.getElementById("cartCount").textContent,"1");assert.equal(d.getElementById("drawer").getAttribute("aria-hidden"),"false");assert.equal(d.getElementById("continueCart").disabled,false);assert.match(d.getElementById("continueCart").textContent,/Request written quote/);assert.ok(d.querySelector('#cartAlternatives .quoteLink'));dom.window.close()});

test("checkout and optional freelance links are separated",async()=>{const{document:d,dom}=await session();d.querySelector(".buy").click();assert.equal(d.querySelector("#cartItems a[href*=freelance]"),null);assert.ok(d.querySelector("#cartAlternatives a[href*=freelance]"));assert.match(d.getElementById("continueCart").textContent,/Request written quote/);dom.window.close()});

test('returning customer sees My account and it opens the profile instead of looping to the catalogue',async()=>{
 const{document:d,dom}=await session(catalog,[],'https://arazvera-technologies.github.io/buyer-lab/store-demo/?account=1');
 assert.equal(d.getElementById('signIn').hidden,true);
 assert.equal(d.getElementById('signUp').hidden,true);
 assert.equal(d.getElementById('myAccount').hidden,false);
 const target=new URL(d.getElementById('myAccount').href);
 assert.equal(target.origin,'https://arazvera-customer.onrender.com');
 assert.equal(target.pathname,'/account/');
 assert.equal(target.searchParams.get('return'),'account');
 dom.window.close();
});

test('fresh sign-in and sign-up both return to the storefront after verification',async()=>{
 const{document:d,dom}=await session();
 for(const id of ['signIn','signUp']){
  const target=new URL(d.getElementById(id).href);
  assert.equal(target.origin,'https://arazvera-customer.onrender.com');
  assert.equal(target.pathname,'/account/');
  assert.equal(target.searchParams.get('return'),'store');
 }
 assert.equal(new URL(d.getElementById('signUp').href).searchParams.get('mode'),'up');
 dom.window.close();
});

test("live offer shows exact USD version only for a valid eligible SKU",async()=>{
 const sku=official[0].id, data={checkout_available:true,currency:"USD",offers:[{sku,version:"1.0.1",price_minor:1999,currency:"USD"}]};
 const{document:d,dom}=await session(catalog,[sku],undefined,data);
 assert.equal(d.getElementById("liveCount").textContent,"1");
 assert.match(d.getElementById(sku).querySelector(".price").textContent,/USD 19.99/);
 assert.match(d.getElementById("cartItems").textContent,/Indicative total: USD 19.99/);
 assert.equal([...d.querySelectorAll(".price strong")].filter(e=>e.textContent==="Quote required").length,43);
 dom.window.close();
});
test('cart only offers account checkout when every selected SKU has a live offer',async()=>{
 const [first,second]=official.slice(0,2);
 const mixed={checkout_available:true,currency:"USD",offers:[{sku:first.id,version:"1.0.1",price_minor:1999,currency:"USD"}]};
 const{document:d,dom}=await session(catalog,[first.id,second.id],undefined,mixed);
 assert.match(d.getElementById("continueCart").textContent,/Request written quote/);
 assert.match(d.querySelector("#cartAlternatives .quoteLink").getAttribute("href"),/^mailto:/);
 dom.window.close();

 const all={checkout_available:true,currency:"USD",offers:[
  {sku:first.id,version:"1.0.1",price_minor:1999,currency:"USD"},
  {sku:second.id,version:"1.0.1",price_minor:2999,currency:"USD"}
 ]};
 const{document:complete,dom:completeDom}=await session(catalog,[first.id,second.id],undefined,all);
 assert.match(complete.getElementById("continueCart").textContent,/Continue to secure account checkout/);
 assert.match(complete.getElementById("cartItems").textContent,/Indicative total: USD 49.98/);
 completeDom.window.close();
});

test("invalid or duplicate live prices fail closed",async()=>{
 const sku=official[0].id, row={sku,version:"1.0.1",price_minor:1999,currency:"USD"};
 for(const rows of [[row,row],[{...row,price_minor:"1999"}],[{...row,sku:"unknown"}]]){
  const{document:d,dom}=await session(catalog,[],undefined,{checkout_available:true,currency:"USD",offers:rows});
  assert.equal(d.getElementById("liveCount").textContent,"0");
  assert.equal([...d.querySelectorAll(".price strong")].filter(e=>e.textContent==="Quote required").length,44);
  dom.window.close();
 }
});

test("all 44 unapproved products have transparent proposed pricing, not fabricated former prices",async()=>{
 const{document:d,dom}=await session();
 const prices=[...d.querySelectorAll(".price")];
 assert.equal(prices.length,44);
 for(const p of prices){
  assert.match(p.querySelector(".planned-price").textContent,/Planned regular price: USD/);
  assert.match(p.querySelector(".planned-launch").textContent,/Planned opening price: USD/);
  assert.match(p.querySelector(".planned-note").textContent,/Not currently purchasable/);
  const a=Number(p.querySelector(".planned-price").textContent.split("USD ")[1]);
  const b=Number(p.querySelector(".planned-launch").textContent.split("USD ")[1]);
  assert.equal(a,b*2);assert.equal(p.querySelectorAll("s,del").length,1);
  assert.ok(p.querySelector(".opening-planned"));
  assert.match(p.querySelector(".opening-planned").textContent,/50% AT LAUNCH/);
  assert.match(p.querySelector(".planned-note").textContent,/starts automatically/);
 }
 dom.window.close();
});
test("approved live price takes precedence over planned pricing",async()=>{
 const sku=official[0].id;
 const{document:d,dom}=await session(catalog,[],undefined,{checkout_available:true,currency:"USD",offers:[{sku,version:"1.0.1",price_minor:1999,currency:"USD"}]});
 const p=d.getElementById(sku).querySelector(".price");
 assert.equal(p.querySelector(".planned-price"),null);
 assert.match(p.textContent,/USD 19.99/);
 dom.window.close();
});

test("server campaign amounts show one or two real comparison prices, never client-calculated checkout",async()=>{
 const sku=official[0].id,common={sku,version:"1.0.1",currency:"USD",regular_minor:10000,launch_minor:5000,black_friday_minor:3500,weekly_minor:8500,weekly_discount_percent:15,weekly_featured_count:3};
 for(const [row,count,final,css] of [
  [{...common,price_minor:5000,campaign:"launch",launch_active:true,black_friday_active:false,weekly_active:false},1,"USD 50.00",".opening-active"],
  [{...common,price_minor:3500,campaign:"black_friday",launch_active:true,black_friday_active:true,weekly_active:false},2,"USD 35.00",".black-friday-active"],
  [{...common,price_minor:3500,campaign:"black_friday",launch_active:false,black_friday_active:true,weekly_active:false},1,"USD 35.00",".black-friday-active"],
  [{...common,price_minor:8500,campaign:"weekly",launch_active:false,black_friday_active:false,weekly_active:true},1,"USD 85.00",".weekly-active"]
 ]){
  const{document:d,dom}=await session(catalog,[sku],undefined,{checkout_available:true,currency:"USD",offers:[row]});
  const p=d.getElementById(sku).querySelector(".price");
  assert.equal(p.querySelectorAll("del").length,count);assert.ok(p.querySelector(css));
  assert.match(p.querySelector("del").textContent,/Regular price: USD/);
  assert.equal(p.querySelector(".campaign-final").textContent,final);
  assert.ok(d.getElementById("cartItems").textContent.includes("Indicative total: "+final));
  if(row.campaign==="weekly")assert.match(p.querySelector(".campaign-label").textContent,/WEEKLY FRIDAY DEAL · 15% OFF/);
  dom.window.close();
 }
});
test("inconsistent promotion metadata cannot show an offer",async()=>{
 const sku=official[0].id,row={sku,version:"1.0.1",currency:"USD",price_minor:100,regular_minor:10000,launch_minor:5000,black_friday_minor:3500,weekly_minor:8500,weekly_discount_percent:15,weekly_featured_count:3,campaign:"black_friday",launch_active:true,black_friday_active:true,weekly_active:false};
 const{document:d,dom}=await session(catalog,[],undefined,{checkout_available:true,currency:"USD",offers:[row]});
 assert.equal(d.getElementById("liveCount").textContent,"0");
 assert.equal(d.querySelectorAll(".opening-active,.black-friday-active").length,0);dom.window.close();
});

test("weekly deal cannot stack with launch or Black Friday",async()=>{
 const sku=official[0].id,common={sku,version:"1.0.1",currency:"USD",regular_minor:10000,launch_minor:5000,black_friday_minor:3500,weekly_minor:8500,weekly_discount_percent:15,weekly_featured_count:3};
 for(const row of [
  {...common,price_minor:5000,campaign:"launch",launch_active:true,black_friday_active:false,weekly_active:false},
  {...common,price_minor:3500,campaign:"black_friday",launch_active:false,black_friday_active:true,weekly_active:false}
 ]){
  const{document:d,dom}=await session(catalog,[],undefined,{checkout_available:true,currency:"USD",offers:[row]});
  const p=d.getElementById(sku).querySelector(".price");
  assert.equal(p.querySelectorAll("del").length,1);
  assert.equal(p.querySelector(".weekly-active"),null);
  dom.window.close();
 }
});

test('bank payment is visible but disabled',async()=>{
 const {document:d,dom}=await session();
 const btn=d.querySelector('button[aria-describedby="bank-payment-note"]');
 assert.ok(btn);assert.equal(btn.disabled,true);
 assert.match(d.getElementById('bank-payment-note').textContent,/in progress/);
 dom.window.close();
});
test('returned product focus reaches the sign-in links and my account remains separate',async()=>{
 const sku=official[0].id;
 const {document:d,dom}=await session(catalog,[],'https://arazvera-technologies.github.io/buyer-lab/store-demo/?account=1&focus='+sku);
 for(const id of ['signIn','signUp']){
  const u=new URL(d.getElementById(id).href);
  assert.equal(u.searchParams.get('return'),'store');
  assert.equal(u.searchParams.get('focus'),sku);
 }
 assert.equal(new URL(d.getElementById('myAccount').href).searchParams.get('return'),'account');
 dom.window.close();
});
