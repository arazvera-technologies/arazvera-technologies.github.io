// An isolated, deliberately non-authoritative browser simulation. Never use as real accounting.
export const PRODUCTS=Object.freeze({
 "DEMO-L2":Object.freeze({title:"Sample application foundation",cents:29900}),
 "DEMO-L3":Object.freeze({title:"Sample integration foundation",cents:129900})
});
export function createLab(){
 let balance=0,cart=new Set(),orders=[],activity=[],seq=0;
 const total=()=>[...cart].reduce((n,id)=>n+PRODUCTS[id].cents,0);
 const snapshot=()=>({balance,cart:[...cart],total:total(),orders:orders.map(o=>({...o,items:[...o.items]})),activity:[...activity]});
 return {snapshot,topup(value){
   if(typeof value!=="string"||!/^\d{1,5}(?:\.\d{1,2})?$/.test(value))throw Error("Enter a valid test amount.");
   const [whole,part=""]=value.split("."),cents=Number(whole)*100+Number(part.padEnd(2,"0"));
   if(cents<1||cents>1000000||balance+cents>10000000)throw Error("Test credit limit exceeded.");
   balance+=cents;activity.push("Fake top-up: "+cents+" cents");return snapshot();
 },add(id){if(!Object.hasOwn(PRODUCTS,id))throw Error("Unknown demo product.");cart.add(id);return snapshot()},
 clear(){cart.clear();return snapshot()},
 buy(){const cost=total();if(!cost)throw Error("Cart is empty.");if(cost>balance)throw Error("Insufficient TEST credits.");
   const order={id:"TEST-"+(++seq),items:[...cart],cents:cost};balance-=cost;orders.push(order);cart.clear();activity.push("Fake purchase: "+order.id);return snapshot();
 },receipt(id){const order=orders.find(o=>o.id===id);if(!order)throw Error("No simulated purchase.");
   return ["ARAZVERA SIMULATION RECEIPT","NO PAYMENT, LICENSE OR PRIVATE PRODUCT WAS PROVIDED",order.id,"TEST cents: "+order.cents,...order.items].join("\n")+"\n";
 }};
}
const fmt=cents=>(cents/100).toFixed(2)+" TEST";
if(typeof document!=="undefined"){
 const $=id=>document.getElementById(id);let lab=createLab();
 const li=text=>{const el=document.createElement("li");el.textContent=text;return el};
 for(const [id,p] of Object.entries(PRODUCTS)){const opt=document.createElement("option");opt.value=id;opt.textContent=p.title+" — "+fmt(p.cents);$("product").append(opt)}
 function render(){const s=lab.snapshot();$("balance").textContent=fmt(s.balance);$("total").textContent=fmt(s.total);
 $("cart").replaceChildren(...s.cart.map(id=>li(PRODUCTS[id].title+" — "+fmt(PRODUCTS[id].cents))));
 $("buy").disabled=!s.cart.length;$("orders").replaceChildren();$("activity").replaceChildren(...s.activity.map(li));
 for(const o of s.orders){const item=li(o.id+" · "+fmt(o.cents)+" · "+o.items.join(", "));const button=document.createElement("button");button.type="button";button.textContent="Download test receipt";button.addEventListener("click",()=>{const url=URL.createObjectURL(new Blob([lab.receipt(o.id)],{type:"text/plain"}));const a=document.createElement("a");a.href=url;a.download=o.id+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});item.append(button);$("orders").append(item)}
 }
 function act(fn,msg){try{fn();$("status").textContent=msg}catch(e){$("status").textContent=e.message}render()}
 $("topup").addEventListener("click",()=>act(()=>lab.topup($("amount").value),"Fake credits added."));
 $("add").addEventListener("click",()=>act(()=>lab.add($("product").value),"Demo product selected."));
 $("clear").addEventListener("click",()=>act(()=>lab.clear(),"Cart cleared."));
 $("buy").addEventListener("click",()=>act(()=>lab.buy(),"Simulation completed. Test receipt unlocked."));
 $("reset").addEventListener("click",()=>act(()=>{lab=createLab()},"Simulation reset."));
 render();
}
