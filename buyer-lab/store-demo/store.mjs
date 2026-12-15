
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
let products=[],selected=new Map(),detailId="";
const QUOTE_KEY="arazvera.quoteList.v1",LEGACY_CART_KEY="arazvera.cart.v1";
function readStorage(key){try{return localStorage.getItem(key)||""}catch{return ""}}
function writeStorage(key,value){try{localStorage.setItem(key,value)}catch{}}
function savedIds(){
 try{
  const raw=readStorage(QUOTE_KEY)||readStorage(LEGACY_CART_KEY)||"[]";
  const ids=JSON.parse(raw);
  return Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==="string"))].slice(0,45):[];
 }catch{return []}
}
function rememberQuoteList(){
 writeStorage(QUOTE_KEY,JSON.stringify([...selected.keys()]));
 try{localStorage.removeItem(LEGACY_CART_KEY)}catch{}
}
function el(tag,cls,txt){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(txt!==undefined)node.textContent=txt;
 return node;
}
function clean(product){
 const historical=product?.bank==="historical-44" &&
  /^ARAZVERA-(L2|L3|L4|BUNDLE)-[A-Z0-9-]+$/.test(product.id);
 const declaredL1=product?.bank==="owner-declared-45" &&
  product.id==="ARAZVERA-L1-GUMROAD-AIRTABLE-SYNC-001" && product.level==="L1";
 return product && (historical || declaredL1) &&
  typeof product.title==="string" && typeof product.evidence==="string";
}
function quoteLink(items,label){
 const safeItems=items.filter(clean).slice(0,45);
 const link=el("a","quoteLink",label||"Complete project brief");
 link.href=freelanceHref(safeItems);
 return link;
}
function freelanceHref(items){
 const url=new URL("../freelance.html",location.href);
 for(const product of items)if(clean(product))url.searchParams.append("sku",product.id);
 url.hash="brief";
 return url.href;
}
function setState(message){$("message").textContent=message;}
function formatUsd(value){return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:0,maximumFractionDigits:2}).format(value);}
function hasPrice(product){const regular=Number(product?.regularPriceUsd),sale=Number(product?.launchPriceUsd);return Number.isFinite(regular)&&Number.isFinite(sale)&&regular>0&&sale===Math.round(regular*50)/100&&product.launchDiscountPercent===50;}
function appendPrice(parent,product){
 if(!hasPrice(product)){parent.append(el("strong","","Written quotation"),el("small","","USD price confirmed after scope review"));return false;}
 parent.append(el("del","priceOriginal",formatUsd(product.regularPriceUsd)));
 parent.append(el("span","discountBadge","50% OFF"));
 parent.append(el("strong","priceCurrent",formatUsd(product.launchPriceUsd)));
 parent.append(el("small","priceNote","50% launch-price preview · one-time source-code licence"));
 return true;
}
function priceBlock(product){const block=el("div","price");appendPrice(block,product);return block;}
function appendQuotePrice(parent,product){if(hasPrice(product))parent.append(el("small","quotePrice",formatUsd(product.launchPriceUsd)+" launch · "+formatUsd(product.regularPriceUsd)+" regular"));else parent.append(el("small","","Written USD quotation required"));}
function draw(){
 const term=$("query").value.toLowerCase().trim();
 const level=$("level").value,sort=$("sort").value;
 const visible=products.filter(product=>
  (level==="all"||product.level===level) &&
  (!term||(product.title+" "+product.id+" "+product.evidence+" "+(product.readiness||"")).toLowerCase().includes(term))
 );
 if(sort==="alpha")visible.sort((a,b)=>a.title.localeCompare(b.title));
 else visible.sort((a,b)=>(featuredIds.indexOf(a.id)===-1?99:featuredIds.indexOf(a.id))-(featuredIds.indexOf(b.id)===-1?99:featuredIds.indexOf(b.id))||a.title.localeCompare(b.title));
 $("count").textContent=String(visible.length);
 if(visible.length)setState(visible.length+" of "+products.length+" catalogue entries · USD launch pricing preview shown; checkout remains limited to approved releases.");
 else setState("No matching foundations. Try a different search.");
 const grid=$("grid");grid.replaceChildren();
 for(const product of visible){
  const item=el("article","item");item.id=product.id;const top=el("div","itemTop");
  top.append(el("span","tag",product.level==="BUNDLE"?"BUNDLE":product.level));top.append(el("span","featured",featuredIds.includes(product.id)?"FEATURED FOUNDATION":"ENQUIRY ONLY"));item.append(top);
  if(Object.hasOwn(productArtwork,product.id)){
   const image=el("img","productArtwork");
   image.src=productArtwork[product.id];image.alt=product.title+" product illustration";
   image.width=1248;image.height=1248;image.loading="lazy";image.decoding="async";
   if(Object.hasOwn(artworkQuadrants,product.id)){
    const frame=el("div","artworkTile artwork-"+artworkQuadrants[product.id]);
    frame.append(image);item.append(frame);
   }else item.append(image);
  }
  item.append(el("h3","",product.title));
  item.append(el("p","sku",product.id));
  item.append(el("p","evidence",product.evidence));
  item.append(el("p","readiness",product.readiness||"Readiness and sale eligibility are confirmed during written scope review."));
  const bottom=el("div","itemBottom"),price=priceBlock(product);
  const add=el("button","buy"+(selected.has(product.id)?" active":""),selected.has(product.id)?"In quote list":"+ Add to quote list");
  add.type="button";add.addEventListener("click",()=>toggle(product.id));
  bottom.append(price,add);item.append(bottom);
  const more=el("button","detailLink","View scope & evidence");
  more.type="button";more.addEventListener("click",()=>details(product.id));
  const proof=el("a","detailLink","Open related public proof");
  proof.href="../product-demo.html?sku="+encodeURIComponent(product.id);
  proof.title="Related synthetic checks; not the private product";
  const addReview=el("button","detailLink","Add to quote list & review");
  addReview.type="button";addReview.addEventListener("click",()=>{if(!selected.has(product.id))toggle(product.id);openQuoteList()});
  const custom=el("a","detailLink","Request customisation / project proposal");
  custom.href=freelanceHref([product]);
  item.append(addReview,more,proof,custom,quoteLink([product]));
  grid.append(item);
 }
}
function toggle(id){
 const product=products.find(item=>item.id===id);
 if(!product)return;
 if(selected.has(id))selected.delete(id);else if(selected.size<45)selected.set(id,product);
 rememberQuoteList();draw();drawQuoteList();
}
function drawQuoteList(){
 $("cartCount").textContent=String(selected.size);
 const root=$("cartItems"),alternatives=$("cartAlternatives");
 root.replaceChildren();alternatives.replaceChildren();
 const continueButton=$("continueCart");
 continueButton.disabled=selected.size===0;
 continueButton.textContent="Complete project brief";
 if(!selected.size){
  root.append(el("p","micro","Your quote list is empty. Add one or more catalogue entries to request a proposal."));
  return;
 }
 for(const product of selected.values()){
  const line=el("div","cartLine"),left=el("div","");
  left.append(el("b","",product.title));
  left.append(el("small","",product.level+" "+product.id));
  appendQuotePrice(left,product);
  const remove=el("button","remove","Remove");
  remove.type="button";remove.addEventListener("click",()=>toggle(product.id));
  line.append(left,remove);root.append(line);
 }
 root.append(el("p","micro","Your selection is an enquiry only. No order is created and no payment is collected here."));
 alternatives.append(
  el("p","micro","Continue to the project brief with your selected SKUs prefilled. Add your reply email, intended use, deliverables and timeframe before preparing the email draft."),
  quoteLink([...selected.values()],"Complete quote request")
 );
 const custom=el("a","secondary full","Custom engineering project enquiry");
 custom.href=freelanceHref([...selected.values()]);
 alternatives.append(custom);
}
function openQuoteList(){
 $("veil").hidden=false;$("drawer").classList.add("open");
 $("drawer").setAttribute("aria-hidden","false");
 document.body.style.overflow="hidden";$("closeCart").focus();
}
function closeQuoteList(){
 $("drawer").classList.remove("open");$("drawer").setAttribute("aria-hidden","true");
 $("veil").hidden=true;document.body.style.overflow="";
}
function continueQuote(){
 const items=[...selected.values()];
 if(items.length)location.assign(freelanceHref(items));
}
function details(id){
 const product=products.find(item=>item.id===id);if(!product)return;
 detailId=id;
 $("dLevel").textContent=product.level;$("dTitle").textContent=product.title;
 $("dId").textContent=product.id;$("dEvidence").textContent=product.evidence;
 $("dReadiness").textContent=product.readiness||"Readiness and sale eligibility are confirmed during written scope review.";
 const livePrice=$("dLivePrice");livePrice.replaceChildren();appendPrice(livePrice,product);livePrice.append(el("small","priceAvailability","Price preview only; direct checkout is not yet enabled for this SKU."));
 const url=typeof product.proofUrl==="string"?product.proofUrl:"";
 let safe=false;try{const proof=new URL(url);safe=proof.protocol==="https:"&&((proof.hostname==="github.com"&&proof.pathname.startsWith("/arazvera-technologies/"))||proof.hostname==="arazvera-technologies.github.io")}catch{}
 $("dProof").hidden=!safe;if(safe)$("dProof").href=url;
 $("dQuote").href=freelanceHref([product]);
 $("dAdd").textContent=selected.has(id)?"Remove from quote list":"Add to quote list";
 $("detail").showModal();
}
$("openCart").addEventListener("click",openQuoteList);
$("closeCart").addEventListener("click",closeQuoteList);
$("veil").addEventListener("click",closeQuoteList);
$("clear").addEventListener("click",()=>{selected.clear();rememberQuoteList();drawQuoteList();draw();});
$("continueCart").addEventListener("click",continueQuote);
$("query").addEventListener("input",draw);
$("level").addEventListener("change",draw);
$("sort").addEventListener("change",draw);
$("hideDetail").addEventListener("click",()=>$("detail").close());
$("dAdd").addEventListener("click",()=>{toggle(detailId);$("detail").close();});
$("dCheckout").addEventListener("click",()=>{if(!detailId)return;if(!selected.has(detailId))toggle(detailId);$("detail").close();openQuoteList();});
window.addEventListener("keydown",event=>{if(event.key==="Escape"&&$("drawer").classList.contains("open"))closeQuoteList();});
(async()=>{
 try{
  const response=await fetch("../catalog.json",{cache:"no-store",credentials:"omit"});
  if(!response.ok)throw new Error("Catalog HTTP "+response.status);
  const data=await response.json();
  if(!Array.isArray(data.products))throw new Error("Invalid public catalogue");
  products=data.products.filter(clean);
  if(products.length!==45||new Set(products.map(p=>p.id)).size!==44)throw new Error("Expected 44 unique public metadata entries; got "+products.length);
  if(!products.every(hasPrice))throw new Error("Every historical product must have a valid regular price and exact 50% launch preview.");
  const saved=new Set(savedIds());
  for(const product of products)if(saved.has(product.id))selected.set(product.id,product);
  rememberQuoteList();draw();drawQuoteList();
 }catch(error){
  setState("Catalogue temporarily unavailable. Please contact contact.arazvera@gmail.com.");
  $("count").textContent="0";console.error("Public catalogue unavailable:",error);
 }
})();
