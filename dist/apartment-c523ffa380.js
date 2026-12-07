"use strict";

// The room is drawn in the same 832 × 384 coordinates as its painted backdrop.
// Each furnishing has a touch area on the art and a separate place to stand.
function inApartment(){return insideHome && !extraRoom;}
const apartmentFixtures={
  exit:[57,104,93,176],phone:[221,111,48,61],stove:[270,105,89,110],
  fridge:[418,27,82,157],computer:[645,150,115,100],bed:[671,231,156,91],
  paper:[350,223,37,16],wish:[718,90,65,60],room:[784,135,45,80],
  mix:[360,86,53,58],pickup:[334,205,183,105]
};
function apartmentFixture(p){
  if(p.id==="station2" || p.id==="packing")return "pickup";
  if(p.prop==="mix")return "mix";
  if(p.prop==="stove")return "stove";
  return p.id;
}
function apartmentBounds(p){
  if(p.id==="exit" && waitingAtDoor())return [16,104,137,197];
  return apartmentFixtures[apartmentFixture(p)]??[p.x-33,p.y-53,66,55];
}
function apartmentPick(u,v){
  return places().filter(p=>{
    const [x,y,w,h]=apartmentBounds(p);
    return u>=x && u<=x+w && v>=y && v<=y+h;
  }).sort((a,b)=>{
    const aa=apartmentBounds(a),bb=apartmentBounds(b);
    return aa[2]*aa[3]-bb[2]*bb[3];
  })[0];
}
const floorEdges=[[22,295,297],[110,277,360],[200,248,379],[270,230,379],[360,215,379],[515,184,379],
  [600,207,379],[648,248,368],[675,264,356],[711,324,347],[752,332,336],[810,303,308]];
function apartmentFloor(x,y){
  x=Math.max(23,Math.min(809,x));
  const n=floorEdges.findIndex(([right])=>right>=x),a=floorEdges[n-1],b=floorEdges[n];
  const t=(x-a[0])/(b[0]-a[0]);
  return [x,Math.max(a[1]+t*(b[1]-a[1]),Math.min(a[2]+t*(b[2]-a[2]),y))];
}
function tableBlocks(x,y){return x>342 && x<505 && y>240 && y<297;}
function apartmentPath(x,y){
  return pathPastIsland(apartmentFloor(x,y),[342,240,505,297]);
}
function pathPastIsland(end,box){
  const [l,t,r,b]=box;
  const blocked=(x,y)=>x>l && x<r && y>t && y<b;
  if(blocked(...end))end=[end[0],b+4];
  const points=[[avatar.x,avatar.y],end,[l-6,t-6],[r+6,t-6],[r+6,b+6],[l-6,b+6]];
  const cost=points.map(()=>Infinity),prev=[],done=new Set();cost[0]=0;
  for(let i=0;i<points.length;i++){
    let from=-1;
    for(let j=0;j<points.length;j++)if(!done.has(j) && (from<0 || cost[j]<cost[from]))from=j;
    if(from===1 || !Number.isFinite(cost[from]))break;
    done.add(from);
    for(let j=1;j<points.length;j++){
      if(done.has(j))continue;
      const [a,b]=points[from],[c,d]=points[j],dist=Math.hypot(c-a,d-b);
      if(cost[from]+dist>=cost[j])continue;
      const steps=Math.ceil(dist/4);
      let clear=true;
      for(let k=1;k<=steps;k++)if(blocked(a+(c-a)*k/steps,b+(d-b)*k/steps)){clear=false;break;}
      if(clear){cost[j]=cost[from]+dist;prev[j]=from;}
    }
  }
  const path=[];for(let j=1;j!==undefined && j!==0;j=prev[j])path.unshift({x:points[j][0],y:points[j][1]});
  return path;
}
function apartmentCamera(width,height,player){
  const scale=height>width?Math.max(width/610,height/620):Math.min(width/832,height/384);
  const w=width/scale,h=height/scale;
  return {x:w>=832?(832-w)/2:Math.max(0,Math.min(832-w,player[0]-w/2)),y:(384-h)/2,w,h};
}
function apartmentCallout(ctx,message,x,y){
  ctx.save();ctx.font="bold 16px ui-monospace,monospace";ctx.textAlign="center";
  const w=Math.ceil(ctx.measureText(message).width)+18,l=Math.round(x-w/2);
  const points=[[l+4,y-24],[l+w-4,y-24],[l+w,y-20],[l+w,y-4],[l+w-4,y],[l+27,y],[l+19,y+8],[l+21,y],[l+4,y],[l,y-4],[l,y-20]];
  ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();
  ctx.fillStyle="#fff0d8";ctx.fill();ctx.lineWidth=2;ctx.strokeStyle="#42323e";ctx.stroke();
  ctx.fillStyle="#392c38";ctx.fillText(message,x,y-6);ctx.restore();
}
function apartmentScene(ctx){
  const room=illustrations.get("apartment");
  if(!room)requestArt("apartment");
  ctx.fillStyle="#30484c";ctx.fillRect(0,0,832,480);
  if(room)ctx.drawImage(room,0,0,832,384);
  const tableOutline=[[335,232],[472,205],[515,227],[515,241],[510,242],[510,283],[501,286],[499,246],[474,250],[473,264],[466,265],[465,251],[386,271],[386,311],[380,315],[374,312],[374,270],[349,250],[349,291],[342,294],[339,292],[339,248],[335,245]];
  // Repaint the table in depth order, so a character can pass behind it.
  function tabletop(target){
    if(room){
      target.save();target.beginPath();
      tableOutline.forEach(([x,y],i)=>i?target.lineTo(x,y):target.moveTo(x,y));
      target.closePath();target.clip();target.drawImage(room,0,0,832,384);target.restore();
    }
    if(jobsite==="cookies" && cookieTrayOnCounter(bakeryPlan())){
      const p=bakeryPlan(),left=Math.min(8,(p.batch??28)-(p.waste??0)-(p.till?.sold??0));
      if(left>0){
        if(p.parcelOrder!==p.till?.orders){
        // A paper bag is set out when the batch is ready for callers.
        artPoly(target,[[390,209],[405,206],[410,227],[391,231],[387,228]],"#995f3d");
        artPoly(target,[[390,209],[405,206],[408,225],[392,229]],"#ecc189");
        artPoly(target,[[390,209],[393,205],[403,203],[405,206]],"#f6d3a1");
        artOval(target,399,218,3.8,4.2,"#bd7c42");
        }
        artPoly(target,[[414,228],[464,219],[476,228],[425,239]],"#514452");
        artPoly(target,[[417,228],[463,221],[472,228],[426,236]],"#d3c7ad");
        for(let i=0;i<left;i++){const x=424+(i%4)*10+Math.floor(i/4)*5,y=227-i%4*1.6+Math.floor(i/4)*3.8;
          artOval(target,x,y,3.4,2.1,"#cc8a47");target.fillStyle="#664337";target.fillRect(x-1,y-1,1,1);}
      }
    }
  }
  return (target,clock,actors)=>{
    const guest=waitingAtDoor();
    if(guest){
      const p=state.plans[guest],who=customerLook(guest,p,p.till.orders);
      stamp(target,"door-open",84,303,136,199);
      target.save();target.beginPath();target.moveTo(65,140);target.lineTo(142,116);target.lineTo(142,254);target.lineTo(65,278);target.closePath();target.clip();
      drawResident(target,91,235,who,0,1);target.restore();
    }
    const props=[{depth:291,draw:()=>tabletop(target)}];
    function item(name,x,y,w,h,depth=y){props.push({depth,draw:()=>stamp(target,name,x,y,w,h)});}
    // The morning paper sits at the left edge of the packing table.
    const paper=apartmentFixtures.paper;
    props.push({depth:292,draw:()=>{
      const x=paper[0]+5,y=paper[1]+10;
      artPoly(target,[[x,y],[x+27,y-5],[x+34,y+2],[x+7,y+8]],"#696052");
      artPoly(target,[[x,y-2],[x+26,y-7],[x+33,y],[x+6,y+6]],"#f7e8c9");
      artPoly(target,[[x+5,y-2],[x+23,y-5],[x+25,y-4],[x+7,y]],"#564b49");
      for(let i=0;i<3;i++)target.fillRect(x+9+i*5,y+1-i,4,1);
    }});
    if((state.opened.cookies && !setupDue("cookies") && tier("cookies")===1) || jobsite==="cookies")item("mixer-top",388,134,45,44,190);
    if(state.homeTier>=2)item("flatdoor",807,215,45,75);
    if(state.rewards?.tank)item("tank",591,211,50,34);
    if(state.rewards?.bike)item("cycle",45,301,48,43);
    for(const p of places()){
      if(!p.prop || apartmentFixtures[apartmentFixture(p)] || p.id==="computer")continue;
      const a=illustrationFor(p);if(a)item(a[0],p.x,p.y,a[1]*.78,a[2]*.78);
    }
    if(jobsite==="cookies" && (state.ovenReady || state.plans.cookies?.helperReady)){
      props.push({depth:201,draw:()=>{
        target.fillStyle="#efac5244";target.fillRect(301,171,16,16);
        for(let i=0;i<3;i++){const phase=(clock/1200+i/3)%1;artOval(target,308+i*8,119-phase*10,1.3,2,"#fff2d8aa");}
      }});
    }
    [...props,...actors].sort((a,b)=>a.depth-b.depth).forEach(a=>a.draw(clock));
    const visitor=doorVisitor();
    if(guest && Date.now()-(state.plans[guest].greetedAt??0)<3600 && !waitingAfterSellout(guest))apartmentCallout(target,"I’m here for my "+businesses[guest].unit+"!",150,116);
    else if(!guest && visitor)apartmentCallout(target,state.courierInside?"Lunch delivery":"Knock knock!",142,118);
    else if(jobsite && pendingPickup(jobsite))apartmentCallout(target,"Ringing!",245,101);
  };
}
