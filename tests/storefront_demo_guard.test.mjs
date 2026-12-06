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
const buyer=read('buyer-lab/index.html');
const home=read('index.html');
const freelance=read('buyer-lab/freelance.html');
const storeReadme=read('buyer-lab/store-demo/README.md');
const info=read('buyer-lab/info.html');
const sitemap=read('sitemap.xml');
const catalog=JSON.parse(read('buyer-lab/catalog.json'));

test('44 public catalogue records are unique and not represented as production-cleared',()=>{
 const rows=catalog.products.filter(p=>p.bank==='historical-44');
 assert.equal(rows.length,44);assert.equal(new Set(rows.map(p=>p.id)).size,44);
 assert.ok(rows.every(p=>/not production or sale cleared/.test(p.readiness)));
 assert.match(js,/fetch\(["']\.\.\/catalog\.json["']/);
 assert.match(js,/products\.length\s*!==\s*44/);
});

test('public catalogue is indexable, canonical and quote-led',()=>{
 assert.match(html,/name="robots" content="index,follow/);
 assert.match(html,/rel="canonical"/);
 assert.match(html,/PUBLIC ENGINEERING CATALOGUE/);
 assert.match(html,/NO ONLINE CHECKOUT/);
 assert.match(html,/Request written quote/);
 assert.match(html,/Final USD pricing is provided after scope review/);
 assert.doesNotMatch(html,/currency-preview|Indicative crypto conversion|id="rateGrid"/i);
 assert.match(html,/Do not send funds before receiving and accepting a written proposal/);
 assert.doesNotMatch(html,/noindex|id="pay"|Test checkout only/i);assert.match(html,/id="continueCart"[^>]*>Request written quote/);assert.match(html,/Add products without an account/);assert.match(html,/written quotation email/);assert.match(html,/Online payment is not active yet/);
 assert.doesNotMatch(html,/<input[^>]+(?:name|id)=["'](?:card|cvv|cvc|pan|expiry|expiration)/i);
 assert.doesNotMatch(html,/<iframe\b/i);
 assert.match(html,/href="\.\.\/supplier-preflight\/pilot\//);
});

test('cart preserves selected items and routes unoffered selections to written quotes',()=>{
 assert.match(js,/mailto:contact\.arazvera@gmail\.com/);
 assert.match(js,/Request a quote for selected items/);
 assert.match(js,/not an order or payment/);assert.match(js,/resolveCartAction/);assert.match(js,/if\(action==="quote"\)\{location\.assign\(quoteHref\(items\)\);return;\}/);
 assert.match(html,/id="openCart"/);assert.match(html,/id="cartItems"/);
 assert.doesNotMatch(js,/startCheckout|cryptoInvoice|cart-invoice|payment_intent|api\/charge/i);
 assert.doesNotMatch(js,/\.innerHTML\s*=|eval\s*\(/);
});

test('private source and seller credentials stay out of public catalogue',()=>{
 const text=html+js+css;
 for(const forbidden of ['av-delivery-l2-','arazvera-source-bank-private-44','SOURCE_ARAZVERA-','PRIVATE_KEY','STRIPE_SECRET_KEY','walletconnect','payment_intent','/api/charge'])assert.equal(text.includes(forbidden),false,'Forbidden: '+forbidden);
 assert.doesNotMatch(text,/https:\/\/github\.com\/arazvera-technologies\/av-delivery-/);
});

test('account links target the active email-code portal and freelance remains open to guests',()=>{
 assert.ok(home.includes('href="https://arazvera-customer.onrender.com/account/?return=store">Sign in</a>'));
 assert.ok(home.includes('href="https://arazvera-customer.onrender.com/account/?return=store&amp;mode=up">Create account</a>'));
 assert.ok(html.includes('Email / one-time code sign-in'));
 assert.doesNotMatch(html,/Google \/ Email sign-in/);
 assert.doesNotMatch(info,/Google sign-in|Sign in with Google/i);
 assert.ok(html.includes('https://arazvera-customer.onrender.com/account/'));
 assert.doesNotMatch(home+html+js,/customer-preview/i);
 assert.doesNotMatch(freelance,/customer-preview/i);
 assert.ok(js.includes('const ACCOUNT_URL="https://arazvera-customer.onrender.com/account/"'));
 assert.match(buyer,/Engineering catalogue &amp; quotes/);
 assert.match(buyer,/supplier-preflight\/pilot/);
 assert.match(freelance,/No customer account is required to enquire/);
 assert.match(sitemap,/buyer-lab\/store-demo\//);
 assert.match(sitemap,/buyer-lab\/freelance\.html/);
});

test('public client-facing pages keep provider location private while preserving eligibility safeguards',()=>{
 const publicCopy=home+buyer+read("lab/index.html")+read("buyer-lab/proof-plus/README.md");
 assert.doesNotMatch(publicCopy,/Iran|Tabriz|Iranian/i);
 assert.match(publicCopy,/applicable sanctions and export rules/);
 assert.match(publicCopy,/lawful settlement requirements/);
});
test('freelance page offers both guest email enquiry and tracked account requests',()=>{
 const tracked='https://arazvera-customer.onrender.com/account/?return=account#support';
 assert.ok(freelance.includes(tracked));
 assert.ok(info.includes(tracked));
 assert.match(freelance,/this form prepares an email draft/i);
 assert.match(freelance,/It is saved to your account and can be followed through the support desk/);
 assert.match(info,/Freelance project request/);
 assert.match(info,/Support tickets, product purchase enquiries and freelance project requests can be submitted from the signed-in profile and tracked in the support desk/);assert.match(info,/Request written quote/);assert.match(info,/only when every selected item has an approved live offer/i);assert.doesNotMatch(info,/tracked product purchase enquiry/);assert.ok(info.includes('Indicative live crypto/USD rates are available in the customer profile'));
 assert.doesNotMatch(info,/customer ticket submission.*disabled/i);
});

test("quote-first cart and secure checkout remain distinct from custom project links and unavailable funds stay disabled",()=>{const account=read("customer-auth-preview/index.html"),source=read("customer-auth-preview/src/main.js"),bundle=read("render-staging/customer_ui/assets/index-BZr6FaWM.js");assert.match(html,/id="cartAlternatives"/);assert.match(html,/id="continueCart"[^>]*>Request written quote/);assert.match(js,/Continue to secure account checkout/);assert.match(freelance,/This is the custom project enquiry, not the product checkout/);assert.match(account,/id="wallet-topup"[^>]*disabled/);assert.match(account,/id="checkout-pay-wallet"[^>]*disabled/);assert.ok(source.includes("button:not(:disabled)"));assert.ok(bundle.includes("button:not(:disabled)"));});


test("freelance services never publish fixed prices and source-code pricing stays separate",()=>{
 const forbidden=[/USD\s*30[–-]90\s*\/\s*hour/i,/USD\s*100\s*\/\s*hour/i,/USD\s*75,000[–-]150,000/i,/USD\s*100,000[–-]250,000/i,/service-rate/i,/name=["']budget["']/i];
 for(const pattern of forbidden)assert.doesNotMatch(freelance,pattern);
 assert.match(freelance,/Freelance services have no published prices, hourly rates or fixed packages/i);
 assert.match(freelance,/written USD quotation is issued only after negotiation/i);
 assert.match(freelance,/scope and commercial terms are discussed individually/i);
 for(let level=1;level<=7;level++)assert.match(freelance,new RegExp('L'+level+' ·'));
 const planned=js.match(/const plannedRegularMinor=Object\.freeze\(\{([\s\S]*?)\}\);/);
 assert.ok(planned,'source-code price plan remains in the product store module');
 assert.equal((planned[1].match(/"ARAZVERA-[A-Z0-9-]+":\d+/g)||[]).length,44);
});


test("README pricing policy separates products from custom services",()=>{
 assert.match(storeReadme,/44 source-code SKUs have a proposed USD price schedule/i);
 assert.match(storeReadme,/planned references only, not active offers/i);
 assert.match(storeReadme,/Freelance and custom services have no published prices, hourly rates, project ranges, fixed packages or preset budget/i);
 assert.match(storeReadme,/written USD quotation is issued only after negotiation/i);
});
