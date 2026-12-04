"use strict";

const homes=[
  {name:"Starter apartment",rent:3000,power:900,move:0,day:1,wall:"#e8d3ab",feature:"A furnished space in the town’s starter program."},
  {name:"Private studio",rent:4900,power:1400,move:14000,day:4,wall:"#c7ddd0",feature:"Your own lease and a sunny reading nook."},
  {name:"Two-bedroom apartment",rent:8400,power:2100,move:32000,day:8,wall:"#cad6e6",feature:"A separate study with a desk for checking stocks."},
  {name:"Garden house",rent:14000,power:3500,move:65000,day:15,wall:"#ead3b9",feature:"A sunroom, a garden view and a home office."}
];
const currentHome=()=>homes[state.homeTier??0];
const weekOffset=()=> (state.day-1)%7;
function portion(rate,nights){return Math.round(rate*nights/7);}
function housingBill(home=currentHome()){
  const day=weekOffset(),past=state.housingAccrued??{rent:portion(HOUSING,day),power:portion(UTILITIES,day)};
  return {rent:past.rent+home.rent-portion(home.rent,day),power:past.power+home.power-portion(home.power,day)};
}
function accrueHousing(){
  const bill=housingBill(),home=currentHome(),nights=weekOffset()+1;
  if(nights===7){delete state.housingAccrued;return;}
  state.housingAccrued={rent:bill.rent-home.rent+portion(home.rent,nights),power:bill.power-home.power+portion(home.power,nights)};
}
function canMoveTo(i){
  const h=homes[i];if(!h || h===currentHome() || state.day<h.day)return false;
  if(!h.move)return true;
  const bill=housingBill(h),reserve=Math.max(0,bill.rent+bill.power+meals[state.meal].cost+state.billsOwed-PAYCHECK);
  return state.cash-reserved()-reserve>=h.move;
}
function housingWindow(){
  const cards=homes.map((h,i)=>'<div class="plan"><h3>'+h.name+'</h3><p>'+h.feature+'</p><p>Rent '+money(h.rent)+' + utilities '+money(h.power)+' per week. Moving costs '+money(h.move)+'.</p>'+(h===currentHome()?'<strong>Your home</strong>':state.day<h.day?'<span>Available day '+h.day+'</span>':'<button class="secondary" data-tour="'+i+'">See moving costs</button>')+'</div>').join("");
  showModal('<h2 id="dialog-title">Town rentals</h2>'+cards+'<button class="secondary" id="dismiss">Close</button>');
}
document.addEventListener("click",event=>{
  const btn=event.target.closest("button");if(!btn)return;
  if(btn.id==="town-rentals"){housingWindow();return;}
  if(btn.dataset.tour!==undefined){
    const i=Number(btn.dataset.tour),h=homes[i];if(!h)return;
    const bill=housingBill(h);
    npc("Move to the "+h.name.toLowerCase()+"?","Town rentals","Moving costs "+money(h.move)+" today. Rent and utilities for this billing week would be "+money(bill.rent+bill.power)+", due on day "+Math.ceil(state.day/7)*7+". After that, budget "+money(h.rent+h.power)+" per full week, plus groceries.",
      (canMoveTo(i)?'<button class="primary" data-move="'+i+'">Move here · '+money(h.move)+'</button>':'<p>Keep enough cash for moving and your upcoming bills.</p>')+'<button class="secondary" id="town-rentals">Back to rentals</button>');return;
  }
  if(btn.dataset.move===undefined)return;
  const i=Number(btn.dataset.move);if(!canMoveTo(i))return;
  const h=homes[i];state.homeTier=i;
  state.cash-=h.move;state.townActions.push({label:"Move to "+h.name,amount:-h.move});
  save();resetAvatar();openTown();announce("Welcome to your "+h.name.toLowerCase()+"!");
});
let extraRoom=false;
const roomDoor={id:"room",name:"Study",x:780,y:269,box:[760,200,66,88]};
const returnDoor={id:"return-room",name:"Kitchen",x:410,y:345,box:[358,320,102,65]};
const officeDesk={id:"office",name:"Check stocks",x:234,y:222,box:[155,117,160,110]};
function roomSpots(){
  if(extraRoom)return [officeDesk,returnDoor];
  return (state.homeTier??0)>=2?[...homeSpots,{...roomDoor,name:state.homeTier===3?"Sunroom":"Study"}]:homeSpots;
}
function paintExtraRoom(ctx){
  const house=state.homeTier===3;
  const box=(x,y,w,h,c)=>material(ctx,x,y,w,h,c);
  box(0,0,832,480,house?"#e6d9b8":"#bfcfd1");box(0,184,832,296,"#b7916f");
  for(let y=184;y<480;y+=28)box(0,y,832,2,"#987758");
  box(370,18,365,144,"#715b49");box(378,26,349,128,"#add3de");
  for(let x=390;x<733;x+=55){artOval(ctx,x,132,44,20,house?"#729763":"#8caab1");}
  for(let x=445;x<730;x+=88)box(x,24,5,132,"#f4ead0");
  box(149,167,174,14,"#856247");box(160,180,9,28,"#715742");box(299,180,9,28,"#715742");
  box(193,114,75,50,"#394d4d");box(199,120,63,36,"#a5cbc3");
  box(486,241,172,45,"#748d84");box(478,228,23,64,"#617c75");box(644,228,23,64,"#617c75");
  if(house)for(let x=44;x<146;x+=49){box(x,264,29,29,"#c6815e");artOval(ctx,x+14,249,19,28,"#648d64");}
  box(358,338,102,35,"#986e55");
  ctx.font="bold 15px monospace";ctx.textAlign="center";ctx.fillStyle="#fff6df";ctx.fillText("Kitchen",410,359);ctx.fillStyle="#243e39";ctx.fillText("Check stocks",235,202);
}
