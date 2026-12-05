"use strict";
const businessDesk=[
  ["Trail Bikes gets more rental requests","Riders are reserving bikes. The company may need extra mechanics to keep up.","TRL"],
  ["More families try Pixel Pets indoors","Game downloads are climbing. Some players may stick to the free version.","PIX"],
  ["Shops prepare for the school fair","Stores ordered extra supplies. How much they keep depends on what sells.","MKT"],
  ["Parts are getting pricier","SunGrid is paying more for panels. It may pass some costs on to buyers.","SUN"],
  ["Players weigh in on a new game","Early Pixel Pets reviews are rough. A promised update could bring players back.","PIX"],
  ["Bike rentals near the new trail fill up","Trail Bikes has more orders, but replacement tires cost more too.","TRL"],
  ["SunGrid wins a school order","A school wants new solar panels. Installation costs could cut into the profit.","SUN"],
  ["Families head to the neighborhood market","Several shops expect bigger crowds. Their booth fees and supply costs still count.","MKT"]
];

function settleMarket(event,index,old,symbol){
  const anchor=old/stocks[symbol].price;
  const pressure=event.market[index]*.38;
  const surprise=(Math.random()-.5)*(symbol==="MKT"?.038:.11);
  const rate=pressure+surprise+(anchor>3?-.018:anchor<.5?.012:0);
  const close=Math.max(100,Math.round(old*(1+rate)));
  const explanation=surprise>.012?"Orders beat expectations.":surprise<-.012?"Orders fell short of expectations.":"Orders came in close to expectations.";
  return {close,explanation};
}
function newspaperWindow(){
  const day=state.day,id=forecastEvent(day),w=weatherFor(day);
  const [headline,story,symbol]=businessDesk[id],last=state.log[0];
  const recap=(last?.marketClose??[]).map(r=>{
    const move=(r.close-r.open)*r.qty;
    return '<p><strong>'+r.symbol+'</strong> '+money(r.open)+' to '+money(r.close)+'. Your '+r.qty+' '+(r.qty===1?"share":"shares")+' '+(move===0?"held steady.":(move>0?"gained ":"lost ")+money(Math.abs(move))+' in value.')+' '+r.explanation+'</p>';
  }).join("");
  const focus=last?.marketClose?.find(r=>r.symbol===businessDesk[last.newsId??0][2]);
  const recapTitle=last?.newsId!=null?businessDesk[last.newsId][0]:"";
  showModal(`<article class="town-paper"><header><small>Town edition · Day ${day}</small><h2 id="dialog-title">Main Street Daily</h2></header>
    <section><h3>${w.icon} ${w.name} today</h3><p>${w.tip}</p><button class="secondary" data-forecast="home">Four-day forecast &amp; customer estimates</button></section>
    <section><small>Around town</small><h3>${events[id].title}</h3><p>${events[id].detail}</p></section>
    <section><small>Business desk · ${symbol}</small><h3>${headline}</h3><p>${story}</p></section>
    ${recap?'<section><small>Yesterday’s close</small>'+(focus?'<p>We reported “'+recapTitle+'.” Here’s how your holdings finished.</p>':'')+recap+'</section>':''}
    </article><button class="primary" id="dismiss">Fold paper</button>`);
}

function tradeTicket(symbol,direction){
  const price=state.prices[symbol],buy=direction===1;
  const limit=buy?Math.floor(spendable()/price):state.shares[symbol];
  if(limit<1)return;
  showModal(`<h2 id="dialog-title">${buy?"Buy":"Sell"} ${stocks[symbol].name}</h2><p>Today’s price is ${money(price)} per share.</p>
    <label>Shares <input type="number" id="trade-quantity" min="1" max="${limit}" step="1" value="1"></label>
    <p id="trade-preview" role="status"></p><div class="actions"><button class="primary" id="confirm-trade">Confirm ${buy?"purchase":"sale"}</button><button class="secondary" id="dismiss">Cancel</button></div>`);
  const input=byId("trade-quantity"),confirm=byId("confirm-trade");
  function update(){
    const qty=Number(input.value),valid=Number.isSafeInteger(qty)&&qty>=1&&qty<=limit,total=qty*price;
    confirm.disabled=!valid;
    let message="Choose 1 to "+limit+" shares.";
    if(valid && buy)message=qty+" × "+money(price)+" = "+money(total)+". You’ll have "+money(spendable()-total)+" available afterward.";
    if(valid && !buy){
      message="You’ll receive "+money(total)+". ";
      const avg=state.averageCost[symbol];
      if(avg>0){
        const cost=Math.round(qty*avg),delta=total-cost;
        message+="Those shares cost "+money(cost)+". "+(delta===0?"You’ll break even.":"You’ll lock in a "+(delta>0?"gain":"loss")+" of "+money(Math.abs(delta))+".");
      }else message+="Your original purchase price is unknown.";
    }
    byId("trade-preview").textContent=message;
  }
  input.oninput=update;
  confirm.onclick=()=>{
    if(confirm.disabled || !byId("modal").open)return;
    confirm.disabled=true;
    byId("modal").close();
    trade(symbol,direction,Number(input.value));
  };
  update();
}
