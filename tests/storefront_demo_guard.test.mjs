import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const html=read('buyer-lab/store-demo/index.html'),js=read('buyer-lab/store-demo/store.mjs'),css=read('buyer-lab/store-demo/store.css');
const buyer=read('buyer-lab/index.html'),home=read('index.html'),freelance=read('buyer-lab/freelance.html'),info=read('buyer-lab/info.html'),pilot=read('buyer-lab/supplier-preflight/pilot/index.html'),storeReadme=read('buyer-lab/store-demo/README.md'),sitemap=read('sitemap.xml'),catalog=JSON.parse(read('buyer-lab/catalog.json'));
test('44 unique catalogue entries retain the actual commercial readiness gate',()=>{
 const rows=catalog.products.filter(p=>p.bank==='historical-44');assert.equal(rows.length,44);assert.equal(new Set(rows.map(p=>p.id)).size,44);
 assert.ok(rows.every(p=>/not production or sale cleared/.test(p.readiness)));assert.deepEqual(catalog.readinessSummary,{catalogueEntries:44,internallyTechnicallyVerified:42,laboratoryEvidenceRecords:2,approvedForDirectSale:0,approvedForProductionDelivery:0});
 assert.match(js,/products\.length\s*!==\s*44/);
});
test('public catalogue is indexable, coherent and enquiry-led',()=>{
 assert.match(html,/name="robots" content="index,follow/);assert.match(html,/rel="canonical"/);assert.match(html,/PUBLIC ENGINEERING CATALOGUE/);assert.match(html,/WRITTEN ENQUIRIES/);assert.match(html,/NO ONLINE CHECKOUT/);assert.match(html,/No account is required to enquire/);
 assert.match(html,/historical evidence snapshot: 18 Nov 2026/);assert.match(html,/USD pricing/);assert.match(html,/id="continueCart"[^>]*>Prepare email enquiry/);assert.match(html,/Add to enquiry list/);
 assert.doesNotMatch(html,/onrender|Sign in|Sign up|ACCOUNT REQUIRED|USDT|\\bTRON\\b|Bank payment|coming soon|secure account checkout/i);
 assert.doesNotMatch(html,/<input[^>]+(?:name|id)=["'](?:card|cvv|cvc|pan|expiry|expiration)/i);assert.doesNotMatch(html,/<iframe\b/i);assert.match(html,/href="\.\.\/supplier-preflight\/pilot\//);
});
test('shortlist and proposal email never create an order, checkout or external account request',()=>{
 assert.match(js,/mailto:contact\.arazvera@gmail\.com/);assert.match(js,/Email a proposal request for selected items/);assert.match(js,/not an order or payment/);assert.match(js,/function continueCart\(\)/);
 assert.match(html,/id="openCart"/);assert.match(html,/id="cartItems"/);assert.doesNotMatch(js,/onrender|checkout|payment_intent|api\/charge|OFFER_URL|ACCOUNT_URL/i);assert.doesNotMatch(js,/\.innerHTML\s*=|eval\s*\(/);
});
test('private source and seller credentials stay out of the public catalogue',()=>{
 const text=html+js+css;for(const forbidden of ['av-delivery-l2-','arazvera-source-bank-private-44','SOURCE_ARAZVERA-','PRIVATE_KEY','STRIPE_SECRET_KEY','walletconnect','payment_intent','/api/charge'])assert.equal(text.includes(forbidden),false,'Forbidden: '+forbidden);
 assert.doesNotMatch(text,/https:\/\/github\.com\/arazvera-technologies\/av-delivery-/);
});
test('public site navigation contains no retired Render customer portal',()=>{
 for(const page of [home,html,js,freelance,info,pilot])assert.doesNotMatch(page,/arazvera-customer\.onrender\.com|arazvera-store\.onrender\.com/i);
 assert.doesNotMatch(home,/Sign in|Create account/);assert.match(home,/Browse the engineering catalogue/);assert.match(buyer,/Engineering catalogue &amp; quotes/);assert.match(buyer,/supplier-preflight\/pilot/);
 assert.match(html,/No account is required to enquire/);assert.match(sitemap,/buyer-lab\/store-demo\//);assert.match(sitemap,/buyer-lab\/freelance\.html/);
});
test('freelance page offers an honest guest email enquiry and seven internal scope levels',()=>{
 assert.match(freelance,/No customer account is required to enquire/);assert.match(freelance,/this form prepares an email draft/i);assert.match(freelance,/not create a server-side ticket/i);
 assert.doesNotMatch(freelance,/tracked request|support desk|onrender|Sign in/i);for(let level=1;level<=7;level++)assert.match(freelance,new RegExp('L'+level+' ·'));
 assert.match(freelance,/Freelance services have no published prices, hourly rates or fixed packages/i);assert.match(freelance,/written USD quotation is issued only after negotiation/i);
});
test('info and paid-pilot pages match the enquiry-only customer journey',()=>{
 assert.match(info,/No customer account is required/);assert.match(info,/email draft/);assert.match(info,/does not submit a server-side ticket/);assert.match(info,/44 public metadata entries/);assert.match(info,/No entry is represented.*approved for direct sale/i);
 assert.doesNotMatch(info,/onrender|USDT|\\bTRON\\b|Bank payment|Sign in|My account/i);assert.match(pilot,/Request a written quotation/);assert.match(pilot,/No credentials needed for an initial discussion/);assert.doesNotMatch(pilot,/onrender|tracked request|Sign in/i);
});
test('public client-facing pages keep provider location private and retain eligibility safeguards',()=>{
 const publicCopy=home+buyer+read('lab/index.html')+read('buyer-lab/proof-plus/README.md');assert.doesNotMatch(publicCopy,/Iran|Tabriz|Iranian/i);assert.match(publicCopy,/applicable sanctions and export rules/);assert.match(publicCopy,/lawful settlement requirements/);
});
test('README documents the actual customer-facing scope and release boundaries',()=>{
 assert.match(storeReadme,/customer-facing public catalogue and written-enquiry front door/i);assert.match(storeReadme,/0 are approved for direct sale/i);assert.match(storeReadme,/No customer sign-in, account portal, online checkout/i);assert.match(storeReadme,/forms prepare email drafts only/i);
});
