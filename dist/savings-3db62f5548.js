"use strict";

const savingsAPY=.04;
const dailySavingsRate=Math.expm1(Math.log1p(savingsAPY)/365);
function creditSavingsInterest(){
  const balance=state.savings??0;
  if(!balance)return 0;
  const accrued=balance*dailySavingsRate+(state.interestFraction??0);
  const cents=Math.floor(accrued);
  state.interestFraction=accrued-cents;
  state.savings=balance+cents;
  return cents;
}
function savingsWindow(message=""){
  const balance=state.savings??0;
  showModal('<p class="npc-speaker">Riley · Main Street Bank</p><h2 id="dialog-title">Your savings account</h2><dl><div><dt>Cash available to deposit</dt><dd>'+money(spendable())+'</dd></div><div><dt>In savings</dt><dd>'+money(balance)+'</dd></div></dl><p>The bank pays 4% a year. Keep $100 here for a full game year and it earns about $4. Interest builds each night. Fractions of a cent carry over.</p><label for="bank-amount">Amount in dollars</label> <input id="bank-amount" type="text" inputmode="decimal" value="10.00" style="width:7em;font:inherit;padding:6px"><p id="bank-note" role="status">'+message+'</p><div class="actions"><button class="primary" data-bank="deposit">Deposit</button><button class="secondary" data-bank="withdraw">Withdraw</button><button class="secondary" id="dismiss">Close</button></div>');
}
document.addEventListener("click",event=>{
  const button=event.target.closest("button");if(!button)return;
  if(button.id==="bank-savings"){savingsWindow();return;}
  if(!button.dataset.bank)return;
  const input=byId("bank-amount");if(!input)return;
  const value=input.value.trim();
  const valid=/^(?:\d+|\d*\.\d{1,2})$/.test(value);
  const amount=valid?Math.round(Number(value)*100):0;
  const deposit=button.dataset.bank==="deposit";
  const limit=deposit?spendable():(state.savings??0);
  if(!Number.isSafeInteger(amount)||amount<=0||amount>limit){
    byId("bank-note").textContent=limit?"Enter an amount from $0.01 to "+money(limit)+".":deposit?"Your cash is already set aside.":"Your savings account is empty.";
    input.focus();return;
  }
  const transfer=deposit?amount:-amount;
  state.cash-=transfer;state.savings=(state.savings??0)+transfer;
  save();render();savingsWindow((deposit?"Deposited ":"Withdrew ")+money(amount)+".");
});
