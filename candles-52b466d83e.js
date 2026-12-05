"use strict";

// Saved daily quotes anchor the simulated hours. The same stock and session
// always produce the same candles, including the sessions before a new game.
function candleRandom(symbol,day){
  let seed=day|0;
  for(const char of symbol)seed=Math.imul(seed^char.charCodeAt(0),16777619);
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function hourlyCandles(symbol){
  const history=state.priceHistory;
  const first=history[0],start=state.day-5;
  const quotes=new Map(history.map(row=>[row.day,row.prices[symbol]]));
  let anchor=first.prices[symbol];
  for(let d=first.day-1;d>=start;d--){
    anchor=Math.max(100,Math.round(anchor*(.967+.066*candleRandom(symbol,d)())));
    quotes.set(d,anchor);
  }
  const bars=[];
  for(let d=start;d<state.day;d++){
    const from=quotes.get(d),to=quotes.get(d+1),random=candleRandom(symbol+"-hour",d);
    let open=from;
    for(let h=0;h<6;h++){
      const f=(h+1)/6;
      const close=h===5?to:Math.max(1,Math.round(from+(to-from)*f+Math.sin(f*Math.PI)*(random()-.5)*from*.035));
      const high=Math.max(open,close)+Math.ceil(random()*from*.007);
      const low=Math.max(1,Math.min(open,close)-Math.ceil(random()*from*.007));
      bars.push({d,h,open,high,low,close});open=close;
    }
  }
  return bars;
}
function sessionName(d){return d<=0?(1-d)+"d before start":"Day "+d;}
function candleReadout(bar){
  const hour=["9–10 AM","10–11 AM","11 AM–noon","Noon–1 PM","1–2 PM","2–3 PM"][bar.h];
  return sessionName(bar.d)+" · "+hour+" · Open "+money(bar.open)+" · High "+money(bar.high)+" · Low "+money(bar.low)+" · Close "+money(bar.close);
}
function stockChart(symbol){
  const bars=hourlyCandles(symbol),avg=state.shares[symbol]?state.averageCost[symbol]:0;
  const lo=Math.min(avg>0?avg:Infinity,...bars.map(b=>b.low)),hi=Math.max(avg||0,...bars.map(b=>b.high));
  const y=v=>10+100*(hi-v)/Math.max(1,hi-lo);
  const grid=[hi,Math.round((hi+lo)/2),lo].map(n=>'<path d="M49 '+y(n)+'H469" stroke="#37413f"/><text x="0" y="'+(y(n)+4)+'">'+money(n)+'</text>').join("");
  const marks=bars.map((bar,i)=>{
    const x=56+i*14,c=bar.close>=bar.open?"#54d993":"#ff726f";
    return '<g><path d="M'+x+' '+y(bar.high)+'V'+y(bar.low)+'" stroke="'+c+'"/><rect x="'+(x-4)+'" y="'+Math.min(y(bar.open),y(bar.close))+'" width="8" height="'+Math.max(1.5,Math.abs(y(bar.open)-y(bar.close)))+'" fill="'+c+'"/><rect data-bar="'+i+'" x="'+(x-7)+'" y="2" width="14" height="112" fill="transparent"><title>'+candleReadout(bar)+'</title></rect></g>';
  }).join("");
  const labels=bars.filter(b=>!b.h).map((b,i)=>'<path d="M'+(49+i*84)+' 8v105" stroke="#46514e" stroke-dasharray="2 4"/><text x="'+(90+i*84)+'" y="134" text-anchor="middle">'+(b.d<=0?'Pre '+(1-b.d)+'*':'Day '+b.d)+'</text>').join("");
  return '<figure class="price-chart candles" data-chart="'+symbol+'"><figcaption>5 trading days · Hourly candles</figcaption><svg viewBox="0 0 475 141" role="img" aria-label="'+stocks[symbol].name+' hourly simulated prices">'+grid+labels+marks+(avg>0?'<path d="M49 '+y(avg)+'H469" stroke="#ffda7b" stroke-width="2" stroke-dasharray="3 4"><title>Average paid '+money(avg)+'</title></path>':'')+'</svg><label>Inspect an hour <input type="range" min="0" max="29" value="29" data-hour="'+symbol+'"></label><output>'+candleReadout(bars[29])+'</output></figure>';
}
function inspectHour(figure,index){
  const bars=hourlyCandles(figure.dataset.chart);
  figure.querySelector("input").value=index;
  figure.querySelector("output").textContent=candleReadout(bars[index]);
  figure.querySelectorAll("[data-bar]").forEach((el,i)=>el.setAttribute("fill",i===index?"#ffffff21":"transparent"));
}
document.addEventListener("input",e=>{if(e.target.dataset.hour)inspectHour(e.target.closest("figure"),Number(e.target.value));});
document.addEventListener("click",e=>{const bar=e.target.closest("[data-bar]");if(bar)inspectHour(bar.closest("figure"),Number(bar.dataset.bar));});
