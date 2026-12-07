"use strict";

const weatherTypes={
  sunny:{name:"Sunny",icon:"☀️",tip:"Clear skies and sunshine throughout the day.",demand:{lemonade:6,cookies:2,plants:2,crafts:1,car:2}},
  cloudy:{name:"Cloudy",icon:"☁️",tip:"Cloud cover with cooler conditions.",demand:{lemonade:-3}},
  rainy:{name:"Rainy",icon:"🌧️",tip:"Rain showers and wet streets throughout the day.",demand:{lemonade:-8,cookies:-3,plants:-2,crafts:-2,car:-3}}
};

function forecastEvent(day){
  const slot=(day-1)%events.length;
  if(day-slot<=state.day)return state.deck[slot];
  if(!state.nextDeck){state.nextDeck=shuffledEvents(state.deck.at(-1));save();}
  return state.nextDeck[slot];
}
function weatherFor(day,event=forecastEvent(day)){
  if(event===0)return weatherTypes.sunny;
  if(event===1)return weatherTypes.rainy;
  return [weatherTypes.cloudy,weatherTypes.sunny,weatherTypes.rainy][(day+event)%3];
}
const paradeDay=day=>day%7===6;
function localDemandChange(id,day){
  const event=forecastEvent(day);
  // The sunshine and storm events already include their weather effects.
  const weather=event<=1?0:(weatherFor(day,event).demand[id]??0);
  return (events[event].demand[id]??0)+weather+(id==="bike" && paradeDay(day)?4:0)+(id==="cookies" && day%7===3?8:0);
}
function forecastWindow(){
  const rows=Array.from({length:3},(_,i)=>{
    const day=state.day+i,w=weatherFor(day);
    return '<details class="forecast-day" '+(i===0?"open":"")+'><summary>'+w.icon+' '+(i===0?"Today":i===1?"Tomorrow":"Day "+day)+' · '+w.name+'</summary><p>'+w.tip+'</p></details>';
  }).join("");
  showModal('<h2 id="dialog-title">Town forecast</h2><p>Weather for today and the next two days.</p>'+rows+'<button class="primary" id="dismiss">Close forecast</button>');
}
document.addEventListener("click",e=>{
  if(e.target.closest("button")?.dataset?.forecast==="home")forecastWindow();
});

function drawWeather(ctx,w,clock){
  ctx.save();
  if(w===weatherTypes.sunny){
    ctx.fillStyle="rgba(255,221,139,.09)";ctx.fillRect(0,0,832,480);
    ctx.fillStyle="#ffe89e";ctx.beginPath();ctx.arc(735,30,15,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#ffedb5";ctx.lineWidth=2;ctx.beginPath();
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.moveTo(735+20*Math.cos(a),30+20*Math.sin(a));ctx.lineTo(735+25*Math.cos(a),30+25*Math.sin(a));}ctx.stroke();
  }else{
    const wet=w===weatherTypes.rainy;
    ctx.fillStyle=wet?"rgba(43,63,86,.22)":"rgba(87,104,122,.12)";ctx.fillRect(0,0,832,480);
    ctx.fillStyle=wet?"#929fac":"#d9dee1";
    for(let i=0;i<5;i++){
      const x=((i*203+clock*.007)%990)-70,y=14+(i%2)*10;
      ctx.beginPath();ctx.ellipse(x,y,34,8,0,0,2*Math.PI);ctx.ellipse(x+7,y-4,17,10,0,0,2*Math.PI);ctx.fill();
    }
    if(wet){
      ctx.strokeStyle="rgba(217,237,249,.7)";ctx.lineWidth=1.5;ctx.beginPath();
      for(let i=0;i<76;i++){
        const y=(i*113+clock*.21)%495-12,x=(i*173-y*.30+900)%850;
        ctx.moveTo(x,y);ctx.lineTo(x-3,y+9);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}
