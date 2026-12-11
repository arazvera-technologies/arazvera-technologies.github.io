import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';

const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const html=read('buyer-lab/store-demo/index.html');
const js=read('buyer-lab/store-demo/store.mjs');
const css=read('buyer-lab/store-demo/store.css');
const freelance=read('buyer-lab/freelance.html');
const info=read('buyer-lab/info.html');
const pilot=read('buyer-lab/supplier-preflight/pilot/index.html');
const storeReadme=read('buyer-lab/store-demo/README.md');
const catalog=JSON.parse(read('buyer-lab/catalog.json'));

test('44 public catalogue records remain unique and explicitly enquiry-only',()=>{
 const rows=catalog.products.filter(p=>p.bank==='historical-44');
 assert.equal(rows.length,44);
 assert.equal(new Set(rows.map(p=>p.id)).size,44);
 assert.ok(rows.every(p=>p.readiness.includes('not production or sale cleared')));
 assert.match(js,/fetch\(["']\.\.\/catalog\.json["']/);
 assert.match(js,/products\.length!==44/);
 assert.deepEqual(catalog.readinessSummary,{catalogueEntries:44,internallyTechnicallyVerified:42,laboratoryEvidenceRecords:2,approvedForDirectSale:0,approvedForProductionDelivery:0});
});

test('public catalogue is indexable, quote-only and has no misleading checkout controls',()=>{
 assert.match(html,/name="robots" content="index,follow/);
 assert.match(html,/rel="canonical"/);
 assert.match(html,/PUBLIC ENGINEERING CATALOGUE/);
 assert.match(html,/WRITTEN QUOTATIONS ONLY/);
 assert.match(html,/NO ONLINE CHECKOUT/);
 assert.match(html,/Prepare quotation email/);
 assert.match(html,/No account is required to enquire/);
 assert.match(html,/does not accept orders or funds/);
 assert.match(html,/0 sale-cleared releases/);
 assert.doesNotMatch(html,/onrender\.com|ACCOUNT REQUIRED|PAYMENT ACTIVATION PENDING|Sign in|Sign up|\\bUSDT\\b|\\bTRON\\b|bank payment|crypto\/usd rates|id="pay"/i);
 assert.doesNotMatch(html,/<input[^>]+(?:name|id)=["'](?:card|cvv|cvc|pan|expiry|expiration)/i);
 assert.doesNotMatch(html,/<iframe\b/i);
});

test('storefront script is quote-only, same-origin metadata only, and never hands off to an account or payment API',()=>{
 assert.match(js,/mailto:contact\.arazvera@gmail\.com/);
 assert.match(js,/Add to quote list/);
 assert.match(js,/not an order/);
 assert.match(js,/arazvera\.quote-list\.v1/);
 assert.doesNotMatch(js,/onrender\.com|OFFER_URL|ACCOUNT_URL|buildCheckoutUrl|resolveCartAction|plannedRegularMinor|planned-launch|payment_intent|walletAddress|privateKey/i);
 assert.doesNotMatch(js,/\.innerHTML\s*=|eval\s*\(/);
 assert.doesNotMatch(css,/planned-price|planned-launch/);
});

test('freelance enquiries are clearly email-draft only and do not link to the old hosted account',()=>{
 assert.match(freelance,/This is the custom engineering enquiry/);
 assert.match(freelance,/prepares an email draft/i);
 assert.match(freelance,/does not create a server-side ticket/i);
 assert.match(freelance,/No customer account is required to enquire/i);
 assert.match(freelance,/L1 ·/);assert.match(freelance,/L7 ·/);
 assert.match(freelance,/contact\.arazvera@gmail\.com/);
 assert.doesNotMatch(freelance,/onrender\.com|tracked request saved|signed-in profile|online payments are not active/i);
});

test('information and pilot pages consistently describe the public quote-only workflow',()=>{
 assert.match(info,/44 public metadata entries/);
 assert.match(info,/does not create orders, accept payment/);
 assert.match(info,/does not accept card or cryptocurrency payments/);
 assert.match(info,/Do not send funds/);
 assert.match(pilot,/Request a written quotation/);
 assert.doesNotMatch(info+pilot,/onrender\.com|bank payment integration is in progress|submit a tracked request/i);
 assert.match(storeReadme,/44 historical engineering foundation entries/);
 assert.match(storeReadme,/0 entries are currently cleared for direct sale/);
 assert.match(storeReadme,/No online checkout/);
 assert.match(storeReadme,/same-origin public metadata file/);
});

test('public client-facing copy does not disclose the founder location',()=>{
 const publicCopy=read('index.html')+read('buyer-lab/index.html')+html+freelance+info+pilot;
 assert.doesNotMatch(publicCopy,/Iran|Tabriz|Iranian/i);
});
