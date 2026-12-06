import { buildCheckoutUrl } from "./checkout-routing.mjs";
import { resolveCartAction } from "./cart-flow.mjs";

const $ = id => document.getElementById(id);
const featuredIds = [
 "ARAZVERA-L2-DATA-RECONCILIATION-LAB-001",
 "ARAZVERA-L2-RESILIENT-WEBHOOK-PIPELINE-001",
 "ARAZVERA-L2-NOTIFICATION-OUTBOX-001",
 "ARAZVERA-L2-N8N-WORKFLOW-AUDIT-001",
 "ARAZVERA-L2-DOCUMENT-REPORTING-001"
];
const productArtwork = Object.freeze({
 "ARAZVERA-L2-AI-EVALUATION-001":"images/level2-artwork-02.png",
 "ARAZVERA-L2-API-INTEGRATION-STARTER-001":"images/level2-artwork-02.png",
 "ARAZVERA-L2-BACKEND-HARDENING-001":"images/level2-artwork-02.png",
 "ARAZVERA-L2-CONSENT-LEAD-ROUTING-001":"images/arazvera-l2-consent-lead-routing-001.svg",
 "ARAZVERA-L2-CRM-ERP-CONNECTORS-001":"images/arazvera-l2-crm-erp-connectors-001.svg",
 "ARAZVERA-L2-DATA-RECONCILIATION-LAB-001":"images/data-reconciliation-lab.jpg",
 "ARAZVERA-L2-DOCKER-DELIVERY-TOOLKIT-001":"images/arazvera-l2-docker-delivery-toolkit-001.svg",
 "ARAZVERA-L2-DOCUMENT-REPORTING-001":"images/document-reporting.jpg",
 "ARAZVERA-L2-INCIDENT-RECOVERY-001":"images/arazvera-l2-incident-recovery-001.svg",
 "ARAZVERA-L2-INTERNAL-REPORTING-001":"images/arazvera-l2-internal-reporting-001.svg",
 "ARAZVERA-L2-IOT-EVENT-GATEWAY-001":"images/arazvera-l2-iot-event-gateway-001.svg",
 "ARAZVERA-L2-MULTI-TENANT-API-PLATFORM-001":"images/arazvera-l2-multi-tenant-api-platform-001.svg",
 "ARAZVERA-L2-N8N-WORKFLOW-AUDIT-001":"images/level2-artwork-02.png",
 "ARAZVERA-L2-NOTIFICATION-OUTBOX-001":"images/notification-outbox.jpg",
 "ARAZVERA-L2-OIDC-JWKS-BOUNDARY-001":"images/arazvera-l2-oidc-jwks-boundary-001.svg",
 "ARAZVERA-L2-OPERATIONS-MONITORING-001":"images/arazvera-l2-operations-monitoring-001.svg",
 "ARAZVERA-L2-OPERATOR-REVIEW-001":"images/arazvera-l2-operator-review-001.svg",
 "ARAZVERA-L2-POSTGRESQL-TENANT-BACKEND-001":"images/arazvera-l2-postgresql-tenant-backend-001.svg",
 "ARAZVERA-L2-PRIVATE-RETRIEVAL-LAB-001":"images/arazvera-l2-private-retrieval-lab-001.svg",
 "ARAZVERA-L2-PROVIDER-NEUTRAL-AI-001":"images/arazvera-l2-provider-neutral-ai-001.svg",
 "ARAZVERA-L2-RELIABLE-LEAD-AUTOMATION-001":"images/arazvera-l2-reliable-lead-automation-001.svg",
 "ARAZVERA-L2-RESILIENT-WEBHOOK-PIPELINE-001":"images/resilient-webhook-pipeline.jpg",
 "ARAZVERA-L2-SCAFFOLD-VERIFIER-001":"images/arazvera-l2-scaffold-verifier-001.svg",
 "ARAZVERA-L2-SCHEDULED-ETL-001":"images/arazvera-l2-scheduled-etl-001.svg",
 "ARAZVERA-L2-SECURE-AI-INTAKE-ASSISTANT-001":"images/arazvera-l2-secure-ai-intake-assistant-001.svg",
 "ARAZVERA-L3-B2B-INTEGRATION-HUB-001":"images/arazvera-l3-b2b-integration-hub-001.svg",
 "ARAZVERA-L3-DATA-QUALITY-ETL-001":"images/arazvera-l3-data-quality-etl-001.svg",
 "ARAZVERA-L3-OUTBOX-RECOVERY-001":"images/arazvera-l3-outbox-recovery-001.svg",
 "ARAZVERA-L3-POSTGRES-CDC-RECON-001":"images/arazvera-l3-postgres-cdc-recon-001.svg",
 "ARAZVERA-L3-RELEASE-SLO-001":"images/arazvera-l3-release-slo-001.svg",
 "ARAZVERA-L3-SAGA-COMPENSATION-001":"images/arazvera-l3-saga-compensation-001.svg",
 "ARAZVERA-L3-TENANT-RECOVERY-001":"images/arazvera-l3-tenant-recovery-001.svg",
 "ARAZVERA-L3-ZERO-DOWNTIME-MIGRATION-001":"images/arazvera-l3-zero-downtime-migration-001.svg",
 "ARAZVERA-L4-DEVELOPER-PLATFORM-001":"images/arazvera-l4-developer-platform-001.svg",
 "ARAZVERA-L4-K8S-GITOPS-001":"images/arazvera-l4-k8s-gitops-001.svg",
 "ARAZVERA-L4-OTEL-SLO-OPERATIONS-001":"images/arazvera-l4-otel-slo-operations-001.svg",
 "ARAZVERA-L4-POSTGRES-PITR-DR-001":"images/arazvera-l4-postgres-pitr-dr-001.svg",
 "ARAZVERA-L4-RESILIENCE-LAB-001":"images/arazvera-l4-resilience-lab-001.svg",
 "ARAZVERA-L4-SOFTWARE-SUPPLY-CHAIN-001":"images/arazvera-l4-software-supply-chain-001.svg",
 "ARAZVERA-BUNDLE-OFFLINE-OPS-001":"images/arazvera-bundle-offline-ops-001.svg",
 "ARAZVERA-BUNDLE-TENANT-RLS-001":"images/arazvera-bundle-tenant-rls-001.svg",
 "ARAZVERA-BUNDLE-WEBHOOK-API-001":"images/arazvera-bundle-webhook-api-001.svg",
 "ARAZVERA-BUNDLE-WEBHOOK-APPROVAL-RECOVERY-001":"images/arazvera-bundle-webhook-approval-recovery-001.svg",
 "ARAZVERA-BUNDLE-WEBHOOK-REVIEW-001":"images/arazvera-bundle-webhook-review-001.svg"
});
const artworkQuadrants = Object.freeze({
 "ARAZVERA-L2-N8N-WORKFLOW-AUDIT-001":"tl",
 "ARAZVERA-L2-AI-EVALUATION-001":"tr",
 "ARAZVERA-L2-API-INTEGRATION-STARTER-001":"bl",
 "ARAZVERA-L2-BACKEND-HARDENING-001":"br"
});
let products=[],selected=new Map(),detailId="",offers=new Map(),signInFocus="";
const OFFER_URL="https://arazvera-customer.onrender.com/api/public/catalog-offers";
const CART_KEY="arazvera.cart.v1", FOCUS_KEY="arazvera.focus.v1", ACCOUNT_HINT="arazvera.accountHint.v1";
const ACCOUNT_URL="https://arazvera-customer.onrender.com/account/";
function readStorage(store,key){try{return window[store].getItem(key)||""}catch{return ""}}
function writeStorage(store,key,value){try{window[store].setItem(key,value)}catch{}}
function savedIds(){try{const ids=JSON.parse(readStorage("localStorage",CART_KEY)||"[]");return Array.isArray(ids)?ids.filter(id=>typeof id==="string").slice(0,44):[]}catch{return []}}
function rememberCart(){writeStorage("localStorage",CART_KEY,JSON.stringify([...selected.keys()]))}
function rememberFocus(id){writeStorage("sessionStorage",FOCUS_KEY,id);signInFocus=id;updateSignInLinks()}
function accountHref(destination="account",mode=""){
 const url=new URL(ACCOUNT_URL);url.searchParams.set("return",destination);
 if(mode)url.searchParams.set("mode",mode);
 if(destination==="store"&&/^ARAZVERA-(L2|L3|L4|BUNDLE)-[A-Z0-9-]{1,85}$/.test(signInFocus))url.searchParams.set("focus",signInFocus);
 return url.href;
}
function freelanceHref(items){const url=new URL("../freelance.html",location.href);for(const product of items)url.searchParams.append("sku",product.id);url.hash="brief";return url.href}
function updateSignInLinks(){$("signIn").href=accountHref("store");$("signUp").href=accountHref("store","up")}
function accountNavigation(){
 const url=new URL(location.href), hint=url.searchParams.get("account"), focus=url.searchParams.get("focus");
 if(hint==="1"&&focus&&/^ARAZVERA-(L2|L3|L4|BUNDLE)-[A-Z0-9-]{1,85}$/.test(focus)){signInFocus=focus;writeStorage("sessionStorage",FOCUS_KEY,focus)}
 if(hint==="1"||hint==="0"){writeStorage("sessionStorage",ACCOUNT_HINT,hint);url.searchParams.delete("account");url.searchParams.delete("focus");history.replaceState(null,"",url.href)}
 const returned=readStorage("sessionStorage",ACCOUNT_HINT)==="1";
 $("signIn").hidden=returned;$("signUp").hidden=returned;$("myAccount").hidden=!returned;
 // A local navigation hint is NOT an authentication credential. The account server rechecks the session.
 updateSignInLinks();$("myAccount").href=accountHref("account");
 return hint==="1";
}
function continueCart(){
 const items=[...selected.values()];
 const action=resolveCartAction(items.map(item=>item.id),offers);
 if(action==="empty")return;
 if(action==="quote"){location.assign(quoteHref(items));return;}
 location.assign(buildCheckoutUrl(ACCOUNT_URL,items,readStorage("sessionStorage",FOCUS_KEY)));
}
const returnedFromAccount=accountNavigation();
function el(tag,cls,txt){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(txt!==undefined)node.textContent=txt;
 return node;
}
function clean(product){
 return product && product.bank==="historical-44" &&
  /^ARAZVERA-(L2|L3|L4|BUNDLE)-[A-Z0-9-]+$/.test(product.id) &&
  typeof product.title==="string" && typeof product.evidence==="string";
}
function quoteHref(items){
 const subject=items.length===1
  ? "ARAZVERA written quotation — "+items[0].title
  : "ARAZVERA written quotation — "+items.length+" selected foundations";
 const body=[
  "Hello ARAZVERA,","",
  "Please send a written proposal and USD quotation for:",
  ...items.map(product=>"- "+product.id+" / "+product.title),
  "","Business problem / intended use:",
  "Required deliverables:","Preferred timeframe:",
  "Budget range (optional):","",
  "Please confirm scope, availability, licensing, payment and delivery terms in writing.",
  "I understand this is an enquiry only, not an order or payment."
 ].join("\r\n");
 return "mailto:contact.arazvera@gmail.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
}
function quoteLink(items,label){
 const link=el("a","quoteLink",label||"Request written quote ↗");
 link.href=quoteHref(items);
 return link;
}
function setState(message){$("message").textContent=message;}
const usd = minor => "USD "+(minor/100).toFixed(2);
const plannedRegularMinor=Object.freeze({"ARAZVERA-L2-AI-EVALUATION-001":19800,"ARAZVERA-L2-API-INTEGRATION-STARTER-001":13800,"ARAZVERA-L2-BACKEND-HARDENING-001":19800,"ARAZVERA-L2-CONSENT-LEAD-ROUTING-001":11800,"ARAZVERA-L2-CRM-ERP-CONNECTORS-001":23800,"ARAZVERA-L2-DATA-RECONCILIATION-LAB-001":9800,"ARAZVERA-L2-DOCKER-DELIVERY-TOOLKIT-001":11800,"ARAZVERA-L2-DOCUMENT-REPORTING-001":13800,"ARAZVERA-L2-INCIDENT-RECOVERY-001":19800,"ARAZVERA-L2-INTERNAL-REPORTING-001":13800,"ARAZVERA-L2-IOT-EVENT-GATEWAY-001":21800,"ARAZVERA-L2-MULTI-TENANT-API-PLATFORM-001":34800,"ARAZVERA-L2-N8N-WORKFLOW-AUDIT-001":11800,"ARAZVERA-L2-NOTIFICATION-OUTBOX-001":13800,"ARAZVERA-L2-OIDC-JWKS-BOUNDARY-001":19800,"ARAZVERA-L2-OPERATIONS-MONITORING-001":13800,"ARAZVERA-L2-OPERATOR-REVIEW-001":11800,"ARAZVERA-L2-POSTGRESQL-TENANT-BACKEND-001":29800,"ARAZVERA-L2-PRIVATE-RETRIEVAL-LAB-001":19800,"ARAZVERA-L2-PROVIDER-NEUTRAL-AI-001":23800,"ARAZVERA-L2-RELIABLE-LEAD-AUTOMATION-001":13800,"ARAZVERA-L2-RESILIENT-WEBHOOK-PIPELINE-001":19800,"ARAZVERA-L2-SCAFFOLD-VERIFIER-001":7800,"ARAZVERA-L2-SCHEDULED-ETL-001":15800,"ARAZVERA-L2-SECURE-AI-INTAKE-ASSISTANT-001":29800,"ARAZVERA-L3-B2B-INTEGRATION-HUB-001":44800,"ARAZVERA-L3-DATA-QUALITY-ETL-001":29800,"ARAZVERA-L3-OUTBOX-RECOVERY-001":24800,"ARAZVERA-L3-POSTGRES-CDC-RECON-001":39800,"ARAZVERA-L3-RELEASE-SLO-001":29800,"ARAZVERA-L3-SAGA-COMPENSATION-001":34800,"ARAZVERA-L3-TENANT-RECOVERY-001":39800,"ARAZVERA-L3-ZERO-DOWNTIME-MIGRATION-001":44800,"ARAZVERA-L4-DEVELOPER-PLATFORM-001":69800,"ARAZVERA-L4-K8S-GITOPS-001":49800,"ARAZVERA-L4-OTEL-SLO-OPERATIONS-001":44800,"ARAZVERA-L4-POSTGRES-PITR-DR-001":49800,"ARAZVERA-L4-RESILIENCE-LAB-001":39800,"ARAZVERA-L4-SOFTWARE-SUPPLY-CHAIN-001":59800,"ARAZVERA-BUNDLE-OFFLINE-OPS-001":39800,"ARAZVERA-BUNDLE-TENANT-RLS-001":49800,"ARAZVERA-BUNDLE-WEBHOOK-API-001":29800,"ARAZVERA-BUNDLE-WEBHOOK-APPROVAL-RECOVERY-001":39800,"ARAZVERA-BUNDLE-WEBHOOK-REVIEW-001":34800});
function appendPlannedPrice(node,sku){
 const regular=plannedRegularMinor[sku];
 if(!Number.isSafeInteger(regular)||regular<1)return;
 node.append(el("del","planned-price","Planned regular price: "+usd(regular)));
 node.append(el("strong","planned-launch","Planned opening price: "+usd(Math.max(1,Math.floor(regular/2)))));
 node.append(el("span","campaign-label opening-planned","OPENING OFFER · 50% AT LAUNCH"));
 node.append(el("small","planned-note","Transparent planned launch pricing. The 30-day offer starts automatically when the first approved product is released. Not currently purchasable."));
}
const liveCopy = {
 livePaymentStatus:"ACCOUNT CHECKOUT AVAILABLE FOR MARKED ITEMS",
 liveIntro:"Explore 44 ARAZVERA engineering foundations. Marked products have current USD offers. Other products remain available for written scope and quotation requests.",
 livePaymentInfo:"Browse without an account. For marked products, sign in to review the exact price and terms before confirming payment. Private files remain protected.",
 liveMode:"LIVE OFFERS",
 liveSummary:"42 internally technically verified · 2 laboratory evidence records · current offers shown below",
 liveWalletInfo:"Current crypto/USD estimates and available payment methods are shown in your customer account.",
 livePricingInfo:"Only marked products have current USD offers. Final price, exact release, payment eligibility and terms must be confirmed in your customer account before you send any funds. Other products require a written proposal.",
 liveFooter:"PUBLIC CATALOGUE · ACCOUNT CHECKOUT FOR MARKED ITEMS",
 liveCartNote:"Your cart is preserved. Continue to secure account checkout only when every selected item has an approved live offer; otherwise request a written quotation.",
 liveCartHint:"When every selected item has a current offer, continue to the account to review exact releases and terms. If any item lacks an offer, request a written quote. Adding to cart is not an order."
};
const defaultCopy = Object.fromEntries(Object.keys(liveCopy).map(id=>[id,$(id).textContent]));
function applyOffers(data){
 const next=new Map();
 if(data?.checkout_available===true && data.currency==="USD" && Array.isArray(data.offers) && data.offers.length<=44){
  const validIds=new Set(products.map(p=>p.id));
  const seen=new Set();
  for(const item of data.offers){
   if(!item||!validIds.has(item.sku)||seen.has(item.sku)||item.currency!=="USD"||
    !Number.isSafeInteger(item.price_minor)||item.price_minor<1||item.price_minor>100000000||
    typeof item.version!=="string"||!/^[A-Za-z0-9][A-Za-z0-9.+_-]{0,79}$/.test(item.version)||!validCampaign(item)){
    next.clear();break;
   }
   seen.add(item.sku);next.set(item.sku,item);
  }
 }
 offers=next;
 for(const id of Object.keys(liveCopy))$(id).textContent=offers.size?liveCopy[id]:defaultCopy[id];
 $("liveCount").textContent=String(offers.size);
 draw();drawQuoteList();
 if(detailId&&$("detail").open){
  const offer=offers.get(detailId);
  $("dLivePrice").textContent=offer?usd(offer.price_minor)+" · version "+offer.version+" · confirm in account":"Written quote required";
  if(!offer)appendPlannedPrice($("dLivePrice"),detailId);
  const product=products.find(p=>p.id===detailId);
  if(product)$("dReadiness").textContent=offer?"Current offer available; check exact release and terms in your account. No production certification is implied.":product.readiness;
 }
}
function validCampaign(o){
 const keys=["regular_minor","launch_minor","black_friday_minor","weekly_minor","campaign","launch_active","black_friday_active","weekly_active","weekly_discount_percent","weekly_featured_count"];
 if(keys.every(k=>!(k in o)))return true; // Legacy response only; current API sends the complete set.
 if(!keys.every(k=>k in o))return false;
 const r=o.regular_minor,pct=o.weekly_discount_percent,count=o.weekly_featured_count;
 if(!Number.isSafeInteger(r)||r<1||r>100000000
  ||o.launch_minor!==Math.max(1,Math.floor(r/2))
  ||o.black_friday_minor!==Math.max(1,Math.floor(r*35/100))
  ||!Number.isSafeInteger(pct)||pct<5||pct>30
  ||o.weekly_minor!==Math.max(1,Math.floor(r*(100-pct)/100))
  ||!Number.isSafeInteger(count)||count<1||count>10
  ||typeof o.launch_active!=="boolean"||typeof o.black_friday_active!=="boolean"||typeof o.weekly_active!=="boolean"
  ||(o.weekly_active&&(o.launch_active||o.black_friday_active)))return false;
 const mode=o.black_friday_active?"black_friday":o.launch_active?"launch":o.weekly_active?"weekly":"regular";
 return o.campaign===mode&&o.price_minor===(o.black_friday_active?o.black_friday_minor:o.launch_active?o.launch_minor:o.weekly_active?o.weekly_minor:r);
}
function appendCampaignPrice(node,offer){
 if(!offer||!validCampaign(offer)||!["weekly","launch","black_friday"].includes(offer.campaign))return;
 const black=offer.campaign==="black_friday",weekly=offer.campaign==="weekly";
 node.append(el("del","campaign-old","Regular price: "+usd(offer.regular_minor)));
 if(black&&offer.launch_active)node.append(el("del","campaign-old","Opening price: "+usd(offer.launch_minor)));
 const label=black?"BLACK FRIDAY · 65% OFF REGULAR":weekly?"WEEKLY FRIDAY DEAL · "+offer.weekly_discount_percent+"% OFF":"OPENING OFFER · 50% OFF";
 const style=black?"black-friday-active":weekly?"weekly-active":"opening-active";
 node.append(el("span","campaign-label "+style,label));
}
let offersLoading=false;
async function refreshOffers(){
 if(offersLoading)return;
 offersLoading=true;
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),8000);
 try{
  const response=await fetch(OFFER_URL,{cache:"no-store",credentials:"omit",signal:controller.signal});
  if(!response.ok)throw new Error("Offer service unavailable");
  applyOffers(await response.json());
 }catch{applyOffers(null)}
 finally{clearTimeout(timeout);offersLoading=false;}
}

function draw(){
 const term=$("query").value.toLowerCase().trim();
 const level=$("level").value;
 const sort=$("sort").value;
 const visible=products.filter(product=>
  (level==="all"||product.level===level) &&
  (!term||(product.title+" "+product.id+" "+product.evidence+" "+(product.readiness||"")).toLowerCase().includes(term))
 );
 visible.sort((a,b)=>sort==="alpha"
  ? a.title.localeCompare(b.title)
  : (featuredIds.indexOf(a.id)===-1?99:featuredIds.indexOf(a.id))-
    (featuredIds.indexOf(b.id)===-1?99:featuredIds.indexOf(b.id))||a.title.localeCompare(b.title));
 $("count").textContent=String(visible.length);
 setState(visible.length
  ? visible.length+" of "+products.length+" catalogue entries · "+(offers.size?offers.size+" current USD offers; other entries require a written quote.":"request a written quote for scope and pricing.")
  : "No matching foundations. Try a different search.");
 const grid=$("grid");
 grid.replaceChildren();
 for(const product of visible){
  const item=el("article","item");item.id=product.id;
  const top=el("div","itemTop");
  top.append(el("span","tag",product.level==="BUNDLE"?"BUNDLE":product.level));
  top.append(el("span","featured",featuredIds.includes(product.id)?"FEATURED LAB":"SCOPE REVIEW REQUIRED"));
  item.append(top);
  if(Object.hasOwn(productArtwork,product.id)){
   const image=el("img","productArtwork");
   image.src=productArtwork[product.id];
   image.alt=product.title+" — product illustration";
   image.width=1248;image.height=1248;image.loading="lazy";image.decoding="async";
   if(Object.hasOwn(artworkQuadrants,product.id)){
    const frame=el("div","artworkTile artwork-"+artworkQuadrants[product.id]);
    frame.append(image);item.append(frame);
   }else item.append(image);
  }
  item.append(el("h3","",product.title));
  item.append(el("p","sku",product.id));
  item.append(el("p","evidence",product.evidence));
  const offer=offers.get(product.id);
  item.append(el("p","readiness",offer?"Current offer · confirm exact release and terms in your account. No production certification is implied.":product.readiness||"Readiness and sale eligibility must be confirmed in writing."));
  const bottom=el("div","itemBottom");
  const quote=el("div","price");
  appendCampaignPrice(quote,offer);
  quote.append(el("strong",offer&&offer.campaign&&offer.campaign!=="regular"?"campaign-final":"",offer?usd(offer.price_minor):"Quote required"));
  quote.append(el("small","",offer?"Version "+offer.version+" · confirm in account":"Final USD price confirmed in writing"));
  if(!offer)appendPlannedPrice(quote,product.id);
  const add=el("button","buy"+(selected.has(product.id)?" active":""),selected.has(product.id)?"In cart ✓":"+ Add to cart");
  add.type="button";add.addEventListener("click",()=>toggle(product.id));
  bottom.append(quote,add);item.append(bottom);
  const more=el("button","detailLink","View scope & evidence ↗");
  more.type="button";more.addEventListener("click",()=>details(product.id));
  const proof=el("a","detailLink","Open related public proof ↗");
  proof.href="../product-demo.html?sku="+encodeURIComponent(product.id);
  proof.title="Related synthetic checks; not the private product";
  const buyNow=el("button","detailLink","Add to cart & review ↗");
  buyNow.type="button";buyNow.addEventListener("click",()=>{if(!selected.has(product.id))toggle(product.id);rememberFocus(product.id);openQuoteList()});
  const custom=el("a","detailLink","Request customization / propose price ↗");custom.href=freelanceHref([product]);
  item.append(buyNow,more,proof,custom,quoteLink([product],"Request written quote ↗"));
  grid.append(item);
 }
}
function toggle(id){
 if(selected.has(id))selected.delete(id);
 else{
  const product=products.find(item=>item.id===id);
  if(product)selected.set(id,product);
 }
 rememberFocus(id);rememberCart();draw();drawQuoteList();
}
function drawQuoteList(){
 $("cartCount").textContent=String(selected.size);
 const root=$("cartItems"), alternatives=$("cartAlternatives");
 root.replaceChildren();alternatives.replaceChildren();
 const action=resolveCartAction([...selected.keys()],offers);
 const continueButton=$("continueCart");
 continueButton.disabled=action==="empty";
 continueButton.textContent=action==="checkout"?"Continue to secure account checkout":"Request written quote";
 if(!selected.size){
  root.append(el("p","micro","Your cart is empty. Add a product from the catalogue."));
  return;
 }
 for(const product of selected.values()){
  const line=el("div","cartLine");
  const left=el("div","");
  left.append(el("b","",product.title));
  left.append(el("small","",product.level+" · "+product.id));
  const offer=offers.get(product.id);left.append(el("small","",offer?usd(offer.price_minor):"Written quote required"));
  const remove=el("button","remove","Remove");
  remove.type="button";remove.addEventListener("click",()=>toggle(product.id));
  line.append(left,remove);root.append(line);
 }
 if(action==="checkout")root.append(el("p","micro","Indicative total: "+usd([...selected.keys()].reduce((sum,id)=>sum+offers.get(id).price_minor,0))+" · confirm exact releases and terms in your account."));
 else if(offers.size)root.append(el("p","micro","At least one selected item has no active offer. Request a written quote for the complete selection."));
 alternatives.append(el("p","micro","Optional: request a written quotation or custom engineering work."),quoteLink([...selected.values()],"Request a quote for selected items ↗"));
 const custom=el("a","secondary full","Freelance request / propose USD budget");custom.href=freelanceHref([...selected.values()]);alternatives.append(custom);
}
function openQuoteList(){
 $("veil").hidden=false;
 $("drawer").classList.add("open");
 $("drawer").setAttribute("aria-hidden","false");
 document.body.style.overflow="hidden";
 $("closeCart").focus();
}
function closeQuoteList(){
 $("drawer").classList.remove("open");
 $("drawer").setAttribute("aria-hidden","true");
 $("veil").hidden=true;
 document.body.style.overflow="";
}
function details(id){
 const product=products.find(item=>item.id===id);
 if(!product)return;
 detailId=id;rememberFocus(id);
 $("dLevel").textContent=product.level;
 $("dTitle").textContent=product.title;
 $("dId").textContent=product.id;
 $("dEvidence").textContent=product.evidence;
 const offer=offers.get(id);
 $("dReadiness").textContent=offer?"Current offer available; check exact release and terms in your account.":product.readiness||"Readiness and sale eligibility must be confirmed in writing.";
 $("dLivePrice").textContent=offer?usd(offer.price_minor)+" · version "+offer.version+" · confirm in account":"Written quote required";
  if(!offer)appendPlannedPrice($("dLivePrice"),detailId);
 const url=typeof product.proofUrl==="string"?product.proofUrl:"";
 const safe=/^https:\/\/(github\.com\/arazvera-technologies\/|arazvera-technologies\.github\.io\/)/.test(url);
 $("dProof").hidden=!safe;
 if(safe)$("dProof").href=url;
 $("dQuote").href=quoteHref([product]);
 $("dAdd").textContent=selected.has(id)?"Remove from cart":"Add to cart";
 $("detail").showModal();
}
$("openCart").addEventListener("click",openQuoteList);
$("closeCart").addEventListener("click",closeQuoteList);
$("veil").addEventListener("click",closeQuoteList);
$("clear").addEventListener("click",()=>{selected.clear();rememberCart();drawQuoteList();draw();});
$("continueCart").addEventListener("click",continueCart);
$("query").addEventListener("input",draw);
$("level").addEventListener("change",draw);
$("sort").addEventListener("change",draw);
$("hideDetail").addEventListener("click",()=>$("detail").close());
$("dAdd").addEventListener("click",()=>{toggle(detailId);$("detail").close();});
$("dCheckout").addEventListener("click",()=>{if(!detailId)return;if(!selected.has(detailId))toggle(detailId);$("detail").close();openQuoteList();});
window.addEventListener("keydown",event=>{
 if(event.key==="Escape"&&$("drawer").classList.contains("open"))closeQuoteList();
});
(async()=>{
 try{
  const response=await fetch("../catalog.json",{cache:"no-store"});
  if(!response.ok)throw new Error("Catalog HTTP "+response.status);
  const data=await response.json();
  if(!Array.isArray(data.products))throw new Error("Invalid public catalogue");
  products=data.products.filter(clean);
  if(products.length!==44)throw new Error("Expected 44 public metadata entries; got "+products.length);
  const saved=new Set(savedIds());for(const product of products)if(saved.has(product.id))selected.set(product.id,product);
  rememberCart();draw();drawQuoteList();
  void refreshOffers();
  window.addEventListener("focus",()=>void refreshOffers());
  window.setInterval(()=>void refreshOffers(),60000);
  if(returnedFromAccount&&signInFocus){const item=document.getElementById(signInFocus);if(item&&typeof item.scrollIntoView==="function")item.scrollIntoView({block:"center"});}
 }catch(error){
  setState("Catalogue temporarily unavailable. Please contact contact.arazvera@gmail.com.");
  $("count").textContent="0";
  console.error("Public catalogue unavailable:",error);
 }
})();
