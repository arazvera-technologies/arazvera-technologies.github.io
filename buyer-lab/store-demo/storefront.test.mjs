import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
const here=path.dirname(fileURLToPath(import.meta.url));
const html=fs.readFileSync(path.join(here,'index.html'),'utf8');
const code=fs.readFileSync(path.join(here,'store.mjs'),'utf8');
const catalog=JSON.parse(fs.readFileSync(path.join(here,'../catalog.json'),'utf8'));
const official=catalog.products.filter(p=>p.bank==='historical-44');
async function session(data=catalog,saved=[]){
 const dom=new JSDOM(html,{url:'https://arazvera-technologies.github.io/buyer-lab/store-demo/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,calls=[];w.localStorage.setItem('arazvera.cart.v1',JSON.stringify(saved));
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.fetch=async url=>{calls.push(String(url));if(url==='../catalog.json')return{ok:true,json:async()=>data};throw new Error('Unexpected network request: '+url)};
 w.eval(code);await new Promise(resolve=>setTimeout(resolve,25));return{dom,document:w.document,calls};
}
function click(d,id){const node=d.getElementById(id);assert.ok(node,'missing control '+id);node.click();return node}
test('44 unique public catalogue entries remain explicitly separate from sale-cleared releases',()=>{
 assert.equal(official.length,44);assert.equal(new Set(official.map(p=>p.id)).size,44);
 assert.ok(official.every(p=>p.readiness.includes('not production or sale cleared')));
 assert.deepEqual(catalog.readinessSummary,{catalogueEntries:44,internallyTechnicallyVerified:42,laboratoryEvidenceRecords:2,approvedForDirectSale:0,approvedForProductionDelivery:0});
 assert.ok(official.every(p=>p.evidenceSnapshot==='2026-11-18'));
});
test('public page is an enquiry catalogue, not an account portal or checkout',()=>{
 assert.match(html,/PUBLIC ENGINEERING CATALOGUE/);assert.match(html,/WRITTEN ENQUIRIES/);assert.match(html,/NO ONLINE CHECKOUT/);assert.match(html,/No account is required to enquire/);
 assert.doesNotMatch(html,/onrender|Sign in|Sign up|ACCOUNT REQUIRED|USDT|\\bTRON\\b|Bank payment|coming soon|secure account checkout/i);
 assert.doesNotMatch(code,/onrender|ACCOUNT_URL|OFFER_URL|checkout|payment_intent|resolveCartAction|buildCheckoutUrl/i);
 assert.doesNotMatch(html,/<input[^>]+(?:name|id)=["'](?:card|cvv|cvc|pan|expiry|expiration)/i);assert.doesNotMatch(html,/<iframe\b/i);
});
test('catalogue renders all entries and search/level filters work',async()=>{
 const{document:d,calls,dom}=await session();assert.deepEqual(calls,['../catalog.json']);assert.equal(d.getElementById('grid').children.length,44);assert.equal(d.getElementById('count').textContent,'44');
 const counts={L2:25,L3:8,L4:6,BUNDLE:5};for(const[level,count]of Object.entries(counts)){const s=d.getElementById('level');s.value=level;s.dispatchEvent(new dom.window.Event('change'));assert.equal(d.getElementById('grid').children.length,count)}
 const level=d.getElementById('level');level.value='all';level.dispatchEvent(new dom.window.Event('change'));const q=d.getElementById('query');q.value='reconciliation';q.dispatchEvent(new dom.window.Event('input'));assert.ok(d.getElementById('grid').children.length>0&&d.getElementById('grid').children.length<44);q.value='not-a-real-sku';q.dispatchEvent(new dom.window.Event('input'));assert.equal(d.getElementById('grid').children.length,0);dom.window.close();
});
test('all cards show enquiry-only status without invented public prices',async()=>{
 const{document:d,dom}=await session();assert.equal(d.querySelectorAll('.item').length,44);assert.equal(d.querySelectorAll('.item .price strong').length,44);
 for(const price of d.querySelectorAll('.item .price')){assert.equal(price.querySelector('strong').textContent,'Written proposal');assert.doesNotMatch(price.textContent,/USD\s*\d|discount|offer/i)}
 assert.ok([...d.querySelectorAll('.item .readiness')].every(p=>/Enquiry only|not production or sale cleared/i.test(p.textContent)));dom.window.close();
});
test('enquiry list preserves selected SKUs and builds a product-specific email draft',async()=>{
 const{document:d,dom}=await session();d.querySelector('.buy').click();assert.equal(d.getElementById('cartCount').textContent,'1');click(d,'openCart');
 assert.equal(d.getElementById('drawer').getAttribute('aria-hidden'),'false');assert.equal(d.querySelectorAll('#cartItems .cartLine').length,1);
 const link=d.querySelector('#cartAlternatives .quoteLink');assert.ok(link);assert.match(link.href,/^mailto:contact\.arazvera@gmail\.com/);
 const sku=d.querySelector('#cartItems .cartLine small').textContent;assert.ok(decodeURIComponent(link.href).includes(sku.split(' · ').pop()));
 assert.match(decodeURIComponent(link.href),/not an order or payment/i);
 d.querySelector('#cartItems .remove').click();assert.equal(d.getElementById('cartCount').textContent,'0');d.querySelector('.buy').click();d.querySelector('.item:nth-child(2) .buy').click();
 assert.equal(d.getElementById('cartCount').textContent,'2');assert.equal(JSON.parse(dom.window.localStorage.getItem('arazvera.cart.v1')).length,2);click(d,'clear');assert.equal(d.getElementById('cartCount').textContent,'0');dom.window.close();
});
test('saved enquiry list is restored and contains only known catalogue SKUs',async()=>{
 const id=official[0].id;const{document:d,dom}=await session(catalog,[id,id,'FAKE-SKU']);assert.equal(d.getElementById('cartCount').textContent,'1');
 assert.deepEqual(JSON.parse(dom.window.localStorage.getItem('arazvera.cart.v1')),[id]);assert.match(d.getElementById('continueCart').textContent,/Prepare email enquiry/);assert.equal(d.getElementById('continueCart').disabled,false);dom.window.close();
});
test('detail modal uses safe text and provides public proof plus written quotation',async()=>{
 const hostile=JSON.parse(JSON.stringify(catalog)),product=hostile.products.find(p=>p.id==='ARAZVERA-L2-DATA-RECONCILIATION-LAB-001');const id=product.id;product.title='<img src=x onerror=alert(1)>';
 const{document:d,dom}=await session(hostile);assert.equal(d.querySelector('.item img[onerror]'),null);
 [...d.querySelectorAll('.item button.detailLink')].find(b=>b.textContent.includes('View scope')).click();assert.equal(d.getElementById('detail').open,true);
 assert.equal(d.getElementById('dTitle').textContent,product.title);assert.equal(d.getElementById('dId').textContent,id);assert.ok(/^https:\/\//.test(d.getElementById('dProof').href));
 assert.ok(decodeURIComponent(d.getElementById('dQuote').href).includes(id));assert.match(d.getElementById('dLivePrice').textContent,/No published fixed price/);
 click(d,'hideDetail');assert.equal(d.getElementById('detail').open,false);dom.window.close();
});
test('unavailable catalogue fails closed',async()=>{const{document:d,dom}=await session({products:[]});assert.equal(d.getElementById('grid').children.length,0);assert.equal(d.getElementById('count').textContent,'0');assert.match(d.getElementById('message').textContent,/temporarily unavailable/i);dom.window.close()});
test('all 44 product artworks remain present and local',async()=>{
 const{document:d,dom}=await session();const images=[...d.querySelectorAll('.productArtwork')];assert.equal(images.length,44);
 for(const img of images){assert.ok(img.alt);assert.ok(img.getAttribute('src').startsWith('images/'));assert.ok(fs.existsSync(path.join(here,img.getAttribute('src'))))}dom.window.close();
});
test('public JavaScript makes no account, payment or external-offer requests',async()=>{const{dom,calls}=await session();assert.deepEqual(calls,['../catalog.json']);assert.doesNotMatch(code,/https?:\/\//);dom.window.close()});
