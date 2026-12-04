"use strict";
const deliveryCost=700;
const homeSpots=[
 {id:"wish",name:"Wish list",x:310,y:306,box:[266,270,90,49]},
 {id:"fridge",name:"Fridge",x:102,y:210,box:[65,86,78,130]},
 {id:"stove",name:"Stove",x:246,y:211,box:[191,120,108,94]},
 {id:"phone",name:"Order phone",x:416,y:229,box:[365,139,107,89]},
 {id:"bed",name:"Bed",x:697,y:239,box:[631,102,134,142]},
 {id:"delivery",name:"Delivery mat",x:548,y:336,box:[504,318,89,74]},
 {id:"exit",name:"Front door",x:409,y:354,box:[358,340,100,80]}
];
function mealMessage(){
  if(daylightProgress()>=1)return "Work is done. Walk to your bed to sleep and see today’s profit.";
  return ({ingredients:"Carry your ingredients to the stove.",ordered:"Your food is here. Pick it up on the delivery mat.",cooked:"Lunch cooked. Follow the front door to town.",delivered:"Lunch delivered. Follow the front door to town."})[state.foodToday] || "Fridge + stove · $0 extra, 1 shift   |   Phone delivery · $7, 2 shifts";
}
function homeVisit(place){
  if(place.id==="room" || place.id==="return-room"){
    extraRoom=place.id==="room";Object.assign(avatar,{x:extraRoom?410:735,y:extraRoom?303:270,target:null,place:null});
    openTown();return;
  }
  if(place.id==="office"){openTownTab("market");return;}
  if(place.id==="wish"){goalWindow();return;}
  const food=state.foodToday;
  if(place.id==="exit"){insideHome=false;Object.assign(avatar,{x:104,y:217,target:null,place:null});openTown();return;}
  if(place.id==="bed"){confirmSleep();return;}
  if(food==="cooked"||food==="delivered"){announce(mealMessage());return;}
  if(place.id==="fridge" && !food){
    npc("What’s for lunch?","Apartment kitchen","Cook rice and vegetables from the weekly groceries. You pay $0 extra and have time for one business shift. Ordering lunch costs $7 and leaves time for two shifts.",
      actionButton("Take ingredients","get-food"));return;
  }
  if(place.id==="phone" && (!food||food==="ingredients")){
    npc("Lunch delivery","Corner Café","A rice bowl costs $7 from your wallet. Pickup takes less time than cooking, so you can work two different businesses today. At home, cooking from the pantry costs $0 extra and leaves time for one.",
      actionButton("Order a rice bowl · $7","order-food",spendable()<deliveryCost));return;
  }
  if(place.id==="stove" && food==="ingredients"){state.foodToday="cooked";save();openTown();announce("Lunch cooked and eaten. One shift available today.");return;}
  if(place.id==="delivery" && food==="ordered"){state.foodToday="delivered";save();openTown();announce("Lunch picked up and eaten. Two shifts available today.");return;}
  announce(mealMessage());
}
function paintHome(ctx){
  if(extraRoom){paintExtraRoom(ctx);return;}
  const box=(x,y,w,h,c)=>{material(ctx,x,y,w,h,c);};
  const cream="#fff1ce",wood="#90694f",ink="#374c48",teal="#6c9991",rust="#bd725a";
  function sign(text,x,y){ctx.font="bold 13px monospace";let w=ctx.measureText(text).width+16;box(x-w/2,y-14,w,21,ink);ctx.textAlign="center";ctx.fillStyle=cream;ctx.fillText(text,x,y+1);}
  box(0,0,832,480,currentHome().wall);for(let x=5;x<832;x+=24)box(x,0,2,154,"#dbc49e");
  box(0,157,832,323,"#ccaa80");for(let j=0;j<13;j++)for(let x=-95+(j%2)*55;x<832;x+=108){box(x,157+j*28,106,26,j%3?"#dec299":"#d9b88d");}
  box(0,151,832,10,wood);box(569,0,12,165,wood);
  for(let x of [157,460,748]){box(x,39,65,52,wood);box(x+5,44,55,41,daylightProgress()>=.75?"#e6a293":"#9fcac5");box(x+31,43,4,44,cream);box(x+4,62,55,4,cream);}
  box(63,77,81,102,ink);box(66,80,75,96,"#c5dad0");box(67,110,74,4,ink);box(128,119,4,15,wood);
  box(147,137,151,45,teal);box(144,130,156,10,cream);box(202,129,90,47,ink);box(208,146,76,23,"#727e73");for(let x of [214,264]){box(x,121,18,6,ink);box(x+2,114,14,8,rust);}
  box(363,160,106,12,wood);for(let x of [369,455])box(x,170,6,36,wood);box(396,143,29,17,ink);box(400,145,21,9,"#c1deda");
  box(624,89,134,123,wood);box(630,97,122,107,cream);box(640,99,96,22,"#e3d6b9");box(630,133,122,68,teal);for(let y=142;y<199;y+=16)box(632,y,117,4,"#91b6a8");
  box(273,261,290,63,rust);box(279,267,278,51,"#d9a277");for(let x=289;x<550;x+=17)box(x,290,7,5,cream);
  box(350,360,120,57,wood);box(356,364,108,47,"#bc936b");box(502,341,91,43,"#a08059");
  if(state.foodToday==="ordered"){box(530,322,31,31,"#d7a268");box(535,316,21,7,wood);box(540,333,11,9,cream);}
  if(state.desk){box(73,357,110,11,wood);box(80,367,8,36,ink);box(167,367,8,36,ink);box(107,332,42,24,ink);box(111,335,34,16,teal);}
  if(state.wish)sign(wishes[state.wish].name+" · "+money(wishes[state.wish].price),309,276);
  if(state.rewards?.tank){box(741,322,76,44,ink);box(745,326,68,35,"#93cdd3");box(764,339,12,6,rust);box(760,337,5,10,rust);}
  if(state.homeTier>=1){
    box(44,241,68,25,"#597772");box(40,232,12,38,"#486b65");box(104,232,12,38,"#486b65");
    box(136,250,19,20,"#a97354");artOval(ctx,145,239,12,14,"#70905d");
  }
  if(state.homeTier>=2){box(757,178,63,78,wood);box(763,184,51,67,ink);box(800,218,4,4,cream);}
  for(const p of roomSpots())sign(p.name,p.x,p.id==="exit"?398:p.id==="delivery"?379:p.y-15);
}
