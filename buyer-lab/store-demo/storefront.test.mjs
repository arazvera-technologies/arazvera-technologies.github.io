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

async function session(data=catalog,saved=[]){
 const dom=new JSDOM(html,{url:'https://arazvera-technologies.github.io/buyer-lab/store-demo/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,calls=[];
 w.localStorage.setItem('arazvera.quote-list.v1',JSON.stringify(saved));
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.fetch=async url=>{calls.push(url);if(url==='../catalog.json')return{ok:true,json:async()=>data};throw new Error('Unexpected external fetch: '+url)};
 w.eval(code);
 await new Promise(resolve=>setTimeout(resolve,25));
 return{dom,document:w.document,calls};
}
function click(d,id){const node=d.getElementById(id);assert.ok(node,'missing '+id);node.click();return node}

test('44 catalogue entries render with no public price or sale claim',async()=>{
 const{dom,document:d,calls}=await session();
 assert.deepEqual(calls,['../catalog.json']);
 assert.equal(d.querySelectorAll('.item').length,44);
 assert.equal(d.getElementById('count').textContent,'44');
 assert.equal(d.getElementById('liveCount').textContent,'0');
 assert.equal(d.querySelectorAll('.price strong').length,44);
 assert.ok([...d.querySelectorAll('.price strong')].every(n=>n.textContent==='Written quote'));
 assert.equal(d.querySelectorAll('.planned-price,.planned-launch,.campaign-label').length,0);
 assert.equal(d.querySelectorAll('.productArtwork').length,44);
 for(const img of d.querySelectorAll('.productArtwork'))assert.ok(img.getAttribute('src').startsWith('images/'));
 dom.window.close();
});

test('search and level filters work',async()=>{
 const{dom,document:d}=await session();
 for(const[level,count]of Object.entries({L2:25,L3:8,L4:6,BUNDLE:5})){
  const s=d.getElementById('level');s.value=level;s.dispatchEvent(new dom.window.Event('change'));
  assert.equal(d.querySelectorAll('.item').length,count);
 }
 const all=d.getElementById('level');all.value='all';all.dispatchEvent(new dom.window.Event('change'));
 const q=d.getElementById('query');q.value='reconciliation';q.dispatchEvent(new dom.window.Event('input'));
 assert.ok(d.querySelectorAll('.item').length>0&&d.querySelectorAll('.item').length<44);
 dom.window.close();
});

test('quote list preserves selected SKUs and prepares a mailto quote',async()=>{
 const{dom,document:d}=await session();
 d.querySelector('.buy').click();assert.equal(d.getElementById('cartCount').textContent,'1');
 click(d,'openCart');assert.equal(d.getElementById('drawer').getAttribute('aria-hidden'),'false');
 assert.equal(d.querySelectorAll('#cartItems .cartLine').length,1);
 const link=d.querySelector('#cartAlternatives .quoteLink');assert.ok(link);
 assert.match(link.href,/^mailto:contact\.arazvera@gmail\.com/);
 assert.match(decodeURIComponent(link.href),/ARAZVERA-L2-/);
 assert.match(decodeURIComponent(link.href),/not an order/);
 d.querySelector('#cartItems .remove').click();assert.equal(d.getElementById('cartCount').textContent,'0');
 d.querySelector('.buy').click();assert.deepEqual(JSON.parse(dom.window.localStorage.getItem('arazvera.quote-list.v1')),[d.querySelector('.item').id]);
 click(d,'clear');assert.deepEqual(JSON.parse(dom.window.localStorage.getItem('arazvera.quote-list.v1')),[]);
 dom.window.close();
});

test('detail modal safely displays scope, readiness and a product-specific quotation',async()=>{
 const hostile=JSON.parse(JSON.stringify(catalog)),product=hostile.products[0];product.title='<img src=x onerror=alert(1)>';
 const{dom,document:d}=await session(hostile);
 assert.equal(d.querySelector('.item img[onerror]'),null);
 d.getElementById(product.id).querySelector('button.detailLink').click();
 assert.equal(d.getElementById('detail').open,true);
 assert.equal(d.getElementById('dTitle').textContent,product.title);
 assert.match(d.getElementById('dReadiness').textContent,/not production or sale cleared/);
 assert.match(d.getElementById('dQuote').href,/^mailto:/);
 assert.match(decodeURIComponent(d.getElementById('dQuote').href),new RegExp(product.id));
 click(d,'hideDetail');assert.equal(d.getElementById('detail').open,false);
 dom.window.close();
});

test('saved quote list is restored only from valid public catalogue SKUs',async()=>{
 const id=catalog.products[0].id;
 const{dom,document:d}=await session(catalog,[id,id,'NOT-A-SKU']);
 assert.equal(d.getElementById('cartCount').textContent,'1');
 assert.equal(d.querySelectorAll('#cartItems .cartLine').length,1);
 assert.equal(d.getElementById('continueCart').disabled,false);
 assert.match(d.getElementById('continueCart').textContent,/Prepare quotation email/);
 dom.window.close();
});

test('catalogue failure fails closed',async()=>{
 const{dom,document:d}=await session({products:[]});
 assert.equal(d.querySelectorAll('.item').length,0);
 assert.equal(d.getElementById('count').textContent,'0');
 assert.match(d.getElementById('message').textContent,/temporarily unavailable/i);
 dom.window.close();
});
