"use strict";

const expenseMail=[
  {name:"Bike repair",detail:"Your back tire went flat. The bike shop fitted a new tube.",cost:1400},
  {name:"Laundry bill",detail:"Your bedding needed an extra wash and dry at the laundromat.",cost:650},
  {name:"Heating bill",detail:"A cold spell meant running the heater longer. This is the extra part of the bill.",cost:1100},
  {name:"Phone repair",detail:"Your charging cable broke. The device shop supplied a replacement.",cost:900},
  {name:"Grocery bill",detail:"A power outage spoiled the milk and eggs. The grocer delivered replacements.",cost:850}
];
function deliverExpense(){
  if(!state.nextExpenseDay)state.nextExpenseDay=Math.max(3,state.day)+Math.floor(Math.random()*3);
  if(state.expense || state.day<state.nextExpenseDay)return;
  const choices=expenseMail.filter(e=>e.name!==state.lastExpense && (e.name!=="Bike repair" || state.rewards?.bike));
  const expense=choices[Math.floor(Math.random()*choices.length)];
  state.expense={...expense,day:state.day,paid:false};
  state.lastExpense=expense.name;state.nextExpenseDay=state.day+4+Math.floor(Math.random()*4);
  save();
}
function expenseWindow(){
  const bill=state.expense;
  if(!bill)return;
  const cash=spendable()>=bill.cost,savings=(state.savings??0)>=bill.cost;
  const buttons=bill.paid?"":'<button class="primary" data-pay-bill="cash" '+(cash?"":"disabled")+'>Use cash · '+money(bill.cost)+'</button><button class="secondary" data-pay-bill="savings" '+(savings?"":"disabled")+'>Use savings · '+money(bill.cost)+'</button><button class="secondary" id="bill-tonight">Settle at bedtime</button>';
  npc(bill.name+" · "+money(bill.cost),"Apartment mail",bill.detail+" "+(bill.paid?"Paid from "+bill.paid+".":"You owe "+money(bill.cost)+". At bedtime, available cash goes toward unpaid bills. Anything left over carries into tomorrow."),buttons);
}
document.addEventListener("click",event=>{
  const button=event.target.closest("button");if(!button)return;
  if(button.id==="read-bill"){expenseWindow();return;}
  if(button.id==="bill-tonight"){openTown();announce("Bill saved. Find it in Home & food.");return;}
  const source=button.dataset.payBill,bill=state.expense;
  if(!source || !bill || bill.paid)return;
  if(source==="cash" && spendable()>=bill.cost)state.cash-=bill.cost;
  else if(source==="savings" && (state.savings??0)>=bill.cost)state.savings-=bill.cost;
  else return;
  bill.paid=source;save();openTown();announce(bill.name+" paid from "+source+".");
});
deliverExpense();

// Amounts are in game cents. Choose an owned business first so every shop can appear.
const shopIncidents={
  cookies:[["Mixer belt replacement",950,"Your mixer belt slipped. The repair shop fitted a new one."],["Cracked baking tray",700,"A tray warped in the oven. A replacement is ready."]],
  lemonade:[["Leaky drink dispenser",500,"The tap started dripping and needed a new seal."],["Cooler handle repair",650,"The cooler handle snapped while you carried ice."]],
  crafts:[["Loom peg replacement",550,"A peg broke on your bracelet loom."],["Display hook repair",450,"Two hooks bent on your bracelet display."]],
  dogs:[["Backup leash",800,"The clip on your walking leash stopped closing."],["Treat pouch replacement",450,"Your treat pouch tore along the seam."]],
  bike:[["Pump hose repair",800,"Your rinse pump needed a new hose."],["Stand clamp repair",650,"The bike stand stopped holding frames steady."]],
  plants:[["Seed tray replacement",600,"A shelf tipped and cracked your seed trays."],["Pest treatment",850,"Tiny bugs showed up on the herb pots."]],
  yard:[["Rake handle repair",650,"The wooden handle split during cleanup."],["Cart wheel replacement",950,"A wheel on your yard cart cracked."]],
  shoes:[["Drying rack repair",700,"A loose shelf could no longer hold wet shoes."],["Brush replacement",500,"The bristles on your cleaning brush wore out."]],
  web:[["Laptop charger replacement",1200,"Your web studio laptop needed a new charger."],["Backup drive repair",1000,"Your project backup drive needed a repair."]],
  design:[["Stylus tip replacement",650,"Your drawing pen stopped making clean lines."],["Tablet cable replacement",850,"Your drawing tablet kept disconnecting."]],
  devices:[["Test cable replacement",700,"Your diagnostic cable failed a connection test."],["Meter repair",950,"Your test meter stopped giving steady readings."]],
  car:[["Clogged wash filter",2400,"Grit clogged the machine’s filter. A new filter keeps the wash running."],["Conveyor belt service",3200,"The belt slipped during a check. A mechanic adjusted the rollers."]]
};
const shopFloorIncidents={
  cookies:[["Display case repair",1850,"The bakery display case stopped closing and needed a new hinge."]],
  lemonade:[["Counter tap repair",1250,"The shop’s serving tap began leaking during cleanup."]],
  crafts:[["Display stand repair",1450,"The display stand at the shop needed a new support."]]
};
const propertyIncidents=[
  ["Roof leak repair",3900,"Rain seeped through the shop roof. As the building owner, you pay for the repair."],
  ["Building drain repair",3200,"The building’s main drain backed up. As the owner, you cover the plumber’s bill."]
];
function incidentOptions(id,t=tier(id)){
  const scale=[0,1,1.8,2.6][t];
  return [...shopIncidents[id],...(t>=2?shopFloorIncidents[id]??[]:[]),...(t===3?propertyIncidents:[])].map(([name,base,detail])=>[name,Math.round(base*scale),detail]);
}
function deliverShopBill(){
  const ids=Object.keys(shopIncidents).filter(id=>state.opened[id]);
  if(!ids.length || state.shopBill)return;
  state.nextShopBill??=state.day+2+Math.floor(Math.random()*3);
  if(state.day<state.nextShopBill)return;
  const pool=ids.filter(id=>ids.length===1||id!==state.lastBilledShop);
  const id=pool[Math.floor(Math.random()*pool.length)];
  const choices=incidentOptions(id).filter(([name])=>name!==state.lastShopIncident?.[id]);
  const [name,cost,detail]=choices[Math.floor(Math.random()*choices.length)];
  state.shopBill={id,name,cost,detail};state.lastBilledShop=id;(state.lastShopIncident??={})[id]=name;
  state.nextShopBill=state.day+3+Math.floor(Math.random()*4);
}
function businessDue(){return state.shopBill && !state.shopBill.paid?state.shopBill.cost:0;}
function shopBillWindow(){
  const b=state.shopBill;if(!b)return;
  b.seen=true;save();
  npc(b.name+" · "+money(b.cost),businesses[b.id].name,b.detail+" This expense reduces today’s business profit. "+(b.paid?"You already paid it.":"Pay now or settle at bedtime. Any cash shortage carries over as a bill."),
    (b.paid?"":actionButton("Pay now · "+money(b.cost),"pay-shop-bill",state.cash-reserved()-homeReserve()+businessDue()<b.cost))+actionButton("Continue my day","continue-shop-bill"));
}
document.addEventListener("click",event=>{
  const button=event.target.closest("button"),b=state.shopBill;if(!button||!b)return;
  if(button.id==="read-shop-bill"){shopBillWindow();return;}
  if(button.id==="pay-shop-bill"){
    if(b.paid || state.cash-reserved()-homeReserve()+businessDue()<b.cost)return;
    b.paid=true;state.cash-=b.cost;save();openTown();announce(b.name+" paid.");openingNote();return;
  }
  if(button.id==="continue-shop-bill"){openTown();openingNote();}
});
