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

// Grade the painted backdrop once per room, including its foreground cutouts.
let lastRainBackdrop;
function weatherBackdrop(source,outdoors){
  if(!source || (state.bedtimeScene?.weather??weatherFor(state.day).name)!=="Rainy")return source;
  if(lastRainBackdrop?.source===source && lastRainBackdrop.outdoors===outdoors)return lastRainBackdrop.canvas;
  const canvas=document.createElement("canvas");
  canvas.width=832;canvas.height=384;
  const ctx=canvas.getContext("2d");
  ctx.drawImage(source,0,0,832,384);
  const pixels=ctx.getImageData(0,0,832,384),data=pixels.data;
  for(let y=0;y<384;y++){
    const upper=Math.max(0,1-y/240);
    for(let x=0;x<832;x++){
      const i=(y*832+x)*4,r=data[i],g=data[i+1],b=data[i+2];
      const luma=.25*r+.62*g+.13*b;
      // Pale blue daylight in skies and windows picks up the strongest gray.
      const sky=upper*Math.min(1,Math.max(0,(Math.min(g,b)-r+6)/30))*Math.min(1,Math.max(0,(luma-90)/65));
      const gray=Math.min(1,(outdoors?.42:.18)+sky*.86);
      const light=(outdoors?.87:.94)-upper*.04;
      data[i]=(r+(luma-r)*gray)*light;
      data[i+1]=(g+(luma-g)*gray)*light+2;
      data[i+2]=(b+(luma-b)*gray)*light+5;
    }
  }
  ctx.putImageData(pixels,0,0);
  lastRainBackdrop={source,outdoors,canvas};
  return canvas;
}
function drawWeather(ctx,w,clock){
  ctx.save();
  if(w===weatherTypes.sunny){
    ctx.fillStyle="rgba(255,221,139,.09)";ctx.fillRect(0,0,832,480);
  }else{
    const wet=w===weatherTypes.rainy;
    ctx.fillStyle=wet?"rgba(68,78,89,.06)":"rgba(87,104,122,.12)";ctx.fillRect(0,0,832,480);
    ctx.fillStyle=wet?"#929fac":"#d9dee1";
    for(let i=0;!wet && i<5;i++){
      const x=((i*203+clock*.007)%990)-70,y=14+(i%2)*10;
      ctx.beginPath();ctx.ellipse(x,y,34,8,0,0,2*Math.PI);ctx.ellipse(x+7,y-4,17,10,0,0,2*Math.PI);ctx.fill();
    }
    if(wet){
      ctx.strokeStyle="rgba(217,237,249,.48)";ctx.lineWidth=1.5;ctx.beginPath();
      for(let i=0;i<45;i++){
        const y=(i*113+clock*.21)%495-12,x=(i*173-y*.30+900)%850;
        ctx.moveTo(x,y);ctx.lineTo(x-3,y+9);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}
