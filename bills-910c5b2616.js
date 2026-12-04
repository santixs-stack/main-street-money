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
