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
const townReports=[
  ["Town square opens for the season","Benches are back in the square and the walking paths are open.","The parks crew finished its morning checks. Residents can use the square, visit local shops and stop by the bike rental stand."],
  ["Rain arrives on Main Street","Residents pull out their umbrellas as showers cross town.","The library and indoor shops remain open. The parks crew is checking puddles along the creek path."],
  ["School fair preparations begin","Volunteers are putting up signs around the school grounds.","Families will gather for activities and neighborhood booths. Local shops are helping with posters and supplies."],
  ["Suppliers announce new price lists","Town businesses are reviewing what they spend on materials.","Owners are comparing suppliers and checking their budgets. Some are considering smaller orders while they review the changes."],
  ["Players review the latest release","The new Pixel Pets game has started a lively discussion.","Players have reported problems and shared suggestions. The studio says it is preparing an update. It is too early to know how players will respond."],
  ["New creek trail opens","A new route connects the park with the edge of town.","The path has room for walkers and cyclists. Residents are asked to keep dogs on a lead and leave space for others."],
  ["School plans solar installation","The school has selected SunGrid for its new panels.","The project includes equipment and installation. Crews will coordinate with the school before work begins."],
  ["Neighborhood market sets up","Stallholders are getting their tables ready in the square.","The notice board lists local makers, food stalls and plant sellers. Volunteers are helping vendors set up their payment devices."]
];
function paperMarketData(){
  const symbols=Object.keys(stocks).filter(k=>k!=="MKT");
  const histories=symbols.map(k=>hourlyCandles(k).filter(b=>b.h===5));
  return histories[0].map((bar,i)=>({day:bar.d,value:100*symbols.reduce((n,k,j)=>n+histories[j][i].close/stocks[k].price,0)/symbols.length}));
}
function paperMarketChart(){
  const points=paperMarketData(),last=points.at(-1),previous=points.at(-2);
  const change=(last.value/previous.value-1)*100;
  const low=Math.min(...points.map(p=>p.value)),high=Math.max(...points.map(p=>p.value));
  const pad=Math.max(.5,(high-low)*.15),bottom=low-pad,top=high+pad;
  const y=v=>18+(top-v)/(top-bottom)*92;
  const path=points.map((p,i)=>(i?"L":"M")+(42+i*52)+" "+y(p.value).toFixed(2)).join(" ");
  const labels=points.map((p,i)=>'<text x="'+(42+i*52)+'" y="132" text-anchor="middle">'+(p.day<=0?'Pre '+(1-p.day):'D'+p.day)+'</text>').join("");
  return '<figure class="paper-market"><figcaption>Town market index</figcaption><strong>'+last.value.toFixed(1)+' <span class="'+(change<0?'down':'up')+'">'+(change>=0?'+':'')+change.toFixed(1)+'%</span></strong><p>Change since previous close</p><svg viewBox="0 0 270 140" role="img" aria-label="Town market index over five trading days"><title>'+points.map(p=>sessionName(p.day)+': '+p.value.toFixed(1)).join('; ')+'</title><path d="M38 18H258M38 110H258" stroke="#b8b5ac"/><text x="0" y="22">'+top.toFixed(1)+'</text><text x="0" y="114">'+bottom.toFixed(1)+'</text><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="2.5"/>'+labels+'</svg><details><summary>About this graph</summary><p>Five daily closes. Each of the three companies has equal weight. Starting prices equal 100. Pre means simulated days before your game. This shows past prices, not what happens next.</p></details></figure>';
}
function paperIllustration(){
  return '<img class="paper-illustration" src="sprites/daily-town.png" width="200" height="72" alt="Pixel illustration of the grocer, bank and bakery on Main Street">';
}
const neighborhoodAds=[
  ["Lost & found","One left mitten","Found on the creek bridge. Tell me what color it is. Please hurry. My other hand is cold."],
  ["Free","Box for a cat","Excellent box. Cat in photo is for scale. Cat has since claimed the box. Offer withdrawn."],
  ["Announcement","Correction from the bird club","Yesterday’s rare yellow bird was a tennis ball. We thank everyone who brought binoculars."],
  ["For trade","Two identical rocks","Will trade one for a different rock. Please point to the one you want. I keep mixing them up."],
  ["Club news","Quietest whistle contest","Three people entered. Nobody heard who won."],
  ["Lost & found","Tiny hat, green felt","Found beside a garden gnome. The gnome declined to comment."],
  ["Free","Jigsaw puzzle, almost complete","All 499 pieces are here. The picture on the box shows a very small hole in the sky."],
  ["Announcement","Please stop watering my cactus","It’s made of yarn. Grandma says thanks for thinking of it."]
];
function newspaperWindow(){
  gameSound("paper");
  const day=state.day,id=forecastEvent(day),last=state.log[0];
  const [headline,story,symbol]=businessDesk[id];
  const paradeNews={
    4:["Maya ties the first ribbon","Maya and her little brother are getting their bikes ready for Saturday’s parade.","Meet the riders on Main Street on day "+(day+2)+". Everyone can watch."],
    5:["Tomorrow: the Main Street bike parade","Look for the ribbon on the lead bike.","The riders will follow the road along Main Street. Maya’s little brother gets to ride with her this year."],
    6:["Listen for the bicycle bells","The Saturday parade is rolling along Main Street today.","Look through your apartment window or step outside. You can watch without booking a shift."]
  };
  const [lead,brief,report]=paradeNews[day%7]??townReports[id];
  const weather=Array.from({length:3},(_,i)=>{const w=weatherFor(day+i);return '<div><img width="24" height="24" alt="" src="sprites/weather-'+w.name.toLowerCase()+'.png"><strong>'+(i===0?'Today':i===1?'Tomorrow':'Day '+(day+i))+'</strong><p>'+w.name+'</p></div>';}).join("");
  const recap=(last?.marketClose??[]).map(r=>{const move=(r.close-r.open)*r.qty;return '<p><strong>'+r.symbol+'</strong>: '+(move===0?'unchanged':(move>0?'gained ':'lost ')+money(Math.abs(move)))+' in value across your '+r.qty+' shares. '+r.explanation+'</p>';}).join("");
  const client=clientFor("web");
  const notices=Array.from({length:2},(_,i)=>{
    const [category,title,body]=neighborhoodAds[((day-1)*3+i)%neighborhoodAds.length];
    return `<article><small>${category}</small><strong>${title}</strong><p>${body}</p></article>`;
  }).join("");
  showModal(`<article class="town-paper"><header><div class="paper-dateline"><span>Your neighborhood newspaper</span><span>Day ${day} · Issue ${String(day).padStart(3,"0")}</span></div><h2 id="dialog-title" tabindex="-1" autofocus>Main Street Daily</h2><p>Town news • Business • Weather</p><button class="secondary" id="find-jobs">Help Wanted · ${Object.keys(jobs).filter(id=>tier(id)===1).length} local opening(s)</button></header>
    <div class="paper-columns"><section class="paper-lead"><small>Around town</small><h3>${lead}</h3>${paperIllustration()}<p>${brief}</p><details><summary>Read the story</summary><p>${report}</p></details></section>
    <section><small>Business desk · ${symbol}</small><h3>${headline}</h3><p>${story}</p><details><summary>Think like an owner</summary><p>What could change this company’s income or costs? A headline is one clue. Check the numbers before making your own decision.</p></details>${recap?'<details class="paper-recap"><summary>Yesterday’s close · your shares</summary>'+recap+'</details>':''}</section>
    <section class="paper-sidebar"><h3>Three-day weather</h3><div class="paper-weather">${weather}</div>${paperMarketChart()}<button class="secondary" data-town-tab="market">Open stock market</button></section></div>
    <section class="paper-classifieds"><h3 tabindex="-1" id="paper-jobs">Help Wanted</h3><div>${Object.keys(jobs).map(jobListing).join("")}</div></section>
    <section class="paper-classifieds"><h3>Classifieds</h3><div><article><small>Client project</small><strong>${client.name}</strong><p>${client.task} Pays ${money(client.budget)} on completion.</p><button class="secondary" data-town-tab="clients">View projects</button></article>${notices}</div></section>
    </article><div class="paper-footer"><span>Morning edition · Read at your pace</span><button class="secondary" id="dismiss">Fold paper</button></div>`);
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
    actionMotion("trade",buy?"Shares added":"Shares sold");
  };
  update();
}
