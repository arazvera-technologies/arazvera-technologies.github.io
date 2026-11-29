import { createAuthClient } from '@neon/auth';


function accountJourney(){
 const q=new URLSearchParams(location.search), base="https://arazvera-store.onrender.com/customer-preview/", store="https://arazvera-technologies.github.io/buyer-lab/store-demo/", key="arazvera.checkout.v1";
 const destination=q.get("return"), target=destination==="checkout"?"checkout":destination==="home"||destination==="store"?"store":"";
 const clean=ids=>[...new Set(ids.filter(x=>typeof x==="string"&&/^ARAZVERA-(L2|L3|L4|BUNDLE)-[A-Z0-9-]{1,85}$/.test(x)))].slice(0,44);
 let ids=clean(q.getAll("sku"));
 if(target==="checkout"){try{if(ids.length)sessionStorage.setItem(key,JSON.stringify(ids));else{const saved=JSON.parse(sessionStorage.getItem(key)||"[]");ids=clean(Array.isArray(saved)?saved:[])}}catch{}}
 const cb=new URL(base);if(target)cb.searchParams.set("return",target);const focus=q.get("focus");if(focus&&/^ARAZVERA-(L2|L3|L4|BUNDLE)-[A-Z0-9-]{1,85}$/.test(focus))cb.searchParams.set("focus",focus);const callback=cb.href;
 const get=id=>document.getElementById(id);
 function onVerified(){
  if(target==="store"){const dest=new URL(store);dest.searchParams.set("account","1");const focus=q.get("focus")||q.get("sku");if(focus)dest.searchParams.set("focus",focus);location.assign(dest.href);return true}
  get("profile-store").href=store+"?account=1";
  const root=get("checkout-items");root.replaceChildren();
  get("checkout-panel").hidden=!(target==="checkout"&&ids.length);get("checkout-nav").hidden=get("checkout-panel").hidden;
  if(target==="checkout"&&ids.length){
   for(const sku of ids){const li=document.createElement("li");li.textContent=sku;root.append(li)}
   const link=new URL("../freelance.html","https://arazvera-technologies.github.io/buyer-lab/store-demo/");for(const sku of ids)link.searchParams.append("sku",sku);link.hash="brief";get("checkout-freelance").href=link.href;
  }
  return false;
 }
 function onSignOut(){try{sessionStorage.removeItem(key)}catch{}location.replace(store+"?account=0")}
 get("cart-estimate").addEventListener("click",async()=>{
  const out=get("cart-estimate-result"), button=get("cart-estimate");button.disabled=true;out.textContent="Checking demonstration estimate…";
  try{const option=get("cart-network").value.split("|"),p=new URLSearchParams();for(const sku of ids)p.append("sku",sku);p.set("asset",option[0]);p.set("network",option[1]);const r=await fetch("/api/demo/cart-quote?"+p,{cache:"no-store"}),v=await r.json();if(!r.ok||v.payment_enabled!==false||v.transfer_requested!==false)throw Error("Unavailable");get("quote-usd").value=v.usd;get("quote-asset").value=v.asset;get("estimatedAmount").textContent=v.estimated_amount+" "+v.asset;get("quote-result").textContent="Test-only cart estimate: $"+v.usd+" USD · "+v.network+" · no payment requested.";out.textContent="Test-only cart total: $"+v.usd+" USD ≈ "+v.estimated_amount+" "+v.asset+" ("+v.network+"). No payment requested."}
  catch{out.textContent="Estimate unavailable. No payment was requested."}finally{button.disabled=false}
 });
 return {callback,onVerified,onSignOut};
}

const base = import.meta.env.VITE_NEON_AUTH_URL;
const $ = id => document.getElementById(id);
const show = (id, yes) => { $(id).hidden = !yes; };
const message = text => { $('message').textContent = text; };
const account = $('account-form'), verification = $('verification-form');
let mode = 'otp', verifyEmail = '', busy = false, pendingKey = '', codePurpose = 'sign-in', resendAt = 0;
if (!base) {
  message('Test service is not configured.');
  account.querySelectorAll('input,button').forEach(el => {el.disabled = true;});
  throw new Error('Missing test auth URL');
}
const auth = createAuthClient(base);
const query = new URLSearchParams(location.search);
const destinations = Object.freeze({home:'https://arazvera-technologies.github.io/',store:'https://arazvera-technologies.github.io/buyer-lab/store-demo/'});
const returnKey = ['home','store'].includes(query.get('return')) ? query.get('return') : '';
const returnURL = returnKey ? destinations[returnKey] : '';
const journey = accountJourney();
const callbackURL = journey.callback;

function select(next) {
  mode = next;
  show('name-row', next === 'up');
  show('password-row', next !== 'otp');
  $('password').required = next !== 'otp';
  $('password').disabled = next === 'otp';
  for (const [id,value] of [['mode-otp','otp'],['mode-in','in'],['mode-up','up']]) $(id).setAttribute('aria-pressed',String(next===value));
  $('password').autocomplete = next === 'up' ? 'new-password' : 'current-password';
  $('submit-account').textContent = next === 'otp' ? 'Send sign-in code' : next === 'up' ? 'Create account' : 'Sign in';
  show('account-form', true); show('verification-form', false);
  $('password').value = ''; $('otp').value = '';
  message('');
}
function profile(user) {
  const valid = user && user.emailVerified === true;
  show('profile', Boolean(valid)); show('account-form', !valid);
  show('google-option', !valid);
  $('quote-result').textContent = '';
  show('verification-form', false);
  $('mode-otp').hidden = $('mode-in').hidden = $('mode-up').hidden = Boolean(valid);
  $('profile-name').textContent = valid ? user.name || 'Customer' : '';
  $('profile-email').textContent = valid ? user.email || '' : '';
  if (!valid) { $('request-list').replaceChildren(); $('request-form').reset(); pendingKey = ''; }
  $('password').value = ''; $('otp').value = '';
  return Boolean(valid);
}
async function refresh() {
  const {data,error} = await auth.getSession();
  if (error) return false;
  const valid=profile(data?.user);
  if (valid && journey.onVerified()) return true;
  if (valid) await listRequests();
  return valid;
}
function requireCode(email, purpose = 'email-verification') {
  verifyEmail = email;
  codePurpose = purpose;
  resendAt = Date.now()+60000;
  $('code-heading').textContent = purpose === 'sign-in' ? 'Enter your sign-in code' : 'Verify your email';
  $('submit-code').textContent = purpose === 'sign-in' ? 'Sign in' : 'Verify email';
  $('password').value = '';
  show('account-form', false); show('verification-form', true);
  message('Check your email for the verification code.');
}
async function run(fn) {
  if (busy) return;
  busy = true;
  const buttons = [...document.querySelectorAll('button:not(:disabled)')].filter(b=>!['cart-estimate','refreshRates'].includes(b.id));
  buttons.forEach(b => b.disabled = true);
  try { await fn(); } catch { message('Unable to complete the request. Please try again.'); }
  finally { busy = false; buttons.forEach(b => b.disabled = false); }
}
$('google-signin').addEventListener('click',()=>run(async()=>{
  const {error}=await auth.signIn.social({provider:'google',callbackURL});
  if(error){message('Google sign-in is unavailable. Try email code instead.');return;}
  if(await refresh())message('Signed in to the test account.');
}));
$('mode-otp').addEventListener('click',()=>select('otp'));
$('change-email').addEventListener('click',()=>select(mode));
$('mode-in').addEventListener('click',()=>select('in'));
$('mode-up').addEventListener('click',()=>select('up'));
account.addEventListener('submit',e=>{
  e.preventDefault(); run(async()=>{
    const email=$('email').value.trim(), password=$('password').value;
    message('Checking…');
    if (mode === 'otp') {
      const {error}=await auth.emailOtp.sendVerificationOtp({email,type:'sign-in'});
      if(error){message('Unable to request a code. Please try again later.');return;}
      requireCode(email,'sign-in'); return;
    }
    if (mode === 'up') {
      const {error}=await auth.signUp.email({email,password,name:$('name').value.trim()||'Customer'});
      if (error) { message('Account could not be created. Try signing in or use a different test email.'); return; }
      requireCode(email); return;
    }
    const {error}=await auth.signIn.email({email,password});
    if (error) {
      if (error.code === 'EMAIL_NOT_VERIFIED') {requireCode(email);return;}
      message('Sign-in failed. Check your email and password.'); return;
    }
    if (!await refresh()) message('No verified session was found.');
    else message('Signed in to the test account.');
  });
});
verification.addEventListener('submit',e=>{
  e.preventDefault();run(async()=>{
    const otp=$('otp').value.trim();
    const {error}=codePurpose==='sign-in' ? await auth.signIn.emailOtp({email:verifyEmail,otp}) : await auth.emailOtp.verifyEmail({email:verifyEmail,otp});
    $('otp').value='';
    if (error) {message('Code invalid or expired. Request a new one.');return;}
    if (await refresh()) message('Email verified. You are signed in.');
    else {select('in');message('Email verified. Sign in with your password.');}
  });
});
$('resend').addEventListener('click',()=>run(async()=>{
  if (!verifyEmail) return;
  if(Date.now()<resendAt){message('Please wait one minute before requesting another code.');return;}
  resendAt=Date.now()+60000;
  const {error}=await auth.emailOtp.sendVerificationOtp({email:verifyEmail,type:codePurpose});
  message(error?'Unable to send a new code. Try later.':'If eligible, a new code has been requested.');
}));
$('signout').addEventListener('click',()=>run(async()=>{
  const {error}=await auth.signOut();
  if(error){message('Sign-out failed. Try again.');return;}
  profile(null);journey.onSignOut();
}));
select(query.get('mode')==='up'?'up':'otp');
run(async()=>{if(await refresh())message('Test session restored.');});

async function apiRequest(method, body) {
  const {data,error}=await auth.token();
  if (error || !data?.token) throw new Error('No token');
  const response=await fetch('/api/demo/customer/requests',{
    method,headers:{Authorization:'Bearer '+data.token,...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',credentials:'omit'});
  if(!response.ok) throw new Error('Request unavailable');
  return response.json();
}
async function listRequests() {
  const list=$('request-list');
  list.replaceChildren();
  try{
    const {requests}=await apiRequest('GET');
    for(const request of requests){
      const li=document.createElement('li');
      li.textContent=request.kind+' · '+request.subject+' · '+request.status+' · '+request.id;
      list.append(li);
    }
    if(!requests.length) {const li=document.createElement('li');li.textContent='No test requests yet.';list.append(li);}
  }catch{const li=document.createElement('li');li.textContent='Test request service is not available yet.';list.append(li);}
}
$('request-form').addEventListener('input',()=>{pendingKey='';});
$('request-form').addEventListener('submit',e=>{
  e.preventDefault();run(async()=>{
    pendingKey ||= crypto.randomUUID();
    await apiRequest('POST',{kind:$('request-kind').value,subject:$('request-subject').value,description:$('request-description').value,request_key:pendingKey});
    pendingKey='';$('request-form').reset();await listRequests();message('Test request received.');
  });
});
$('reload-requests').addEventListener('click',()=>run(listRequests));

$('quote-form').addEventListener('input',()=>{$('quote-result').textContent='';});
$('quote-form').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
  const out=$('quote-result');out.textContent='Checking current rate…';
  try{const params=new URLSearchParams({usd:$('quote-usd').value,asset:$('quote-asset').value});
  const response=await fetch('/api/demo/crypto-quote?'+params,{cache:'no-store'});
  if(!response.ok)throw new Error('Rate unavailable');const q=await response.json();
  if(q.payment_enabled!==false||q.transfer_requested!==false)throw new Error('Unexpected quote');
  $('estimatedAmount').textContent=q.estimated_amount+' '+q.asset;out.textContent='$'+q.usd+' USD ≈ '+q.estimated_amount+' '+q.asset+' · '+$('quote-network').value+' · '+q.source+' · Estimate only — do not send funds.';}catch{out.textContent='A fresh rate is unavailable. Try again later. No payment was requested.';}
});});

