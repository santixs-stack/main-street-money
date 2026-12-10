"use strict";

// The room is drawn in the same 832 × 384 coordinates as its painted backdrop.
// Each furnishing has a touch area on the art and a separate place to stand.
const apartmentDuskStart=.55;
function inApartment(){return insideHome && !extraRoom;}
const apartmentFixtures={
  cupboard:[294,31,114,48],exit:[57,104,93,176],phone:[221,111,48,61],stove:[270,105,89,110],
  fridge:[418,27,82,157],computer:[645,150,115,100],bed:[671,231,156,91],
  paper:[350,223,37,16],wish:[718,90,65,60],room:[784,135,45,80],
  mix:[355,86,34,58],press:[390,86,28,57],pickup:[334,205,183,105]
};
function apartmentFixture(p){
  if(p.id==="station2" || p.id==="packing")return "pickup";
  if(p.prop==="mix")return "mix";
  if(["stove","press","fridge"].includes(p.prop))return p.prop;
  return p.id;
}
function apartmentBounds(p){
  if(p.id==="exit" && (waitingAtDoor() || lunchAtDoor()))return [16,104,137,197];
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
function speechCallout(ctx,message,x,y,view){
  ctx.save();ctx.font="bold 16px ui-monospace,monospace";ctx.textAlign="center";
  const w=Math.ceil(ctx.measureText(message).width)+18;
  const l=Math.round(view?Math.max(view.x+3,Math.min(view.x+view.w-w-3,x-w/2)):x-w/2);
  const tail=view?Math.max(l+10,Math.min(l+w-10,x)):l+19;
  if(view)y=Math.max(view.y+27,y);
  const points=[[l+4,y-24],[l+w-4,y-24],[l+w,y-20],[l+w,y-4],[l+w-4,y],[tail+6,y],[tail,y+8],[tail-3,y],[l+4,y],[l,y-4],[l,y-20]];
  ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();
  ctx.fillStyle="#fff0d8";ctx.fill();ctx.lineWidth=2;ctx.strokeStyle="#42323e";ctx.stroke();
  ctx.fillStyle="#392c38";ctx.fillText(message,l+w/2,y-6);ctx.restore();
}
function kitchenDrink(ctx,x,y,pitcher,iced,level=1){
  const key=pitcher?"lemon-pitcher":"lemon-glass",w=pitcher?36:18,h=pitcher?38:22;
  const u=x+w*.32,v=y+2;
  stamp(ctx,key+"-empty",u,v,w,h);
  if(level<=0)return;
  ctx.save();ctx.beginPath();
  ctx.rect(u-w/2,v-h*(.1+.9*Math.min(1,level)),w,h);
  ctx.clip();stamp(ctx,key+(iced?"-full":"-juice"),u,v,w,h);ctx.restore();
}
// Pane masks follow the apartment illustration, leaving the sash and curtains visible.
function clipApartmentWindow(ctx){
  ctx.save();ctx.beginPath();
  for(const pane of [
    [[585,29],[625,45],[625,90],[585,75]],
    [[631,48],[662,60],[660,103],[631,92]],
    [[585,83],[625,98],[625,146],[585,131]],
    [[631,101],[660,112],[659,159],[631,148]]
  ]){
    pane.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  }
  ctx.clip();
}
function paintOvercastWindow(ctx,rain,evening){
  clipApartmentWindow(ctx);
  const sky=ctx.createLinearGradient(0,40,0,152);
  sky.addColorStop(0,rain?"#657780":"#939ea4");sky.addColorStop(1,rain?"#a2aca8":"#cbd0c7");
  ctx.fillStyle=sky;ctx.fillRect(580,25,86,138);
  for(const [x,y,w] of [[583,41,32],[603,65,41],[629,73,34],[585,81,24]]){
    ctx.fillStyle=rain?"#849298":"#acb6b6";ctx.fillRect(x,y,w,3);ctx.fillRect(x+4,y-2,w-8,2);
  }
  for(const [x,y,w] of [[583,106,10],[594,99,9],[605,110,14],[621,116,8],[632,118,11],[645,128,10],[657,127,7]]){
    ctx.fillStyle="#697a7b";ctx.fillRect(x,y,w,47);ctx.fillStyle="#bbc4ba";ctx.fillRect(x+2,y+4,2,3);
  }
  artPoly(ctx,[[583,121],[596,115],[605,126],[616,123],[628,133],[641,130],[654,141],[665,138],[665,164],[583,164]],"#677e72");
  if(evening){ctx.fillStyle="rgba(25,38,60,"+evening*.74+")";ctx.fillRect(580,25,86,138);}
  ctx.restore();
}
function rainOnPanes(ctx,clock){
  clipApartmentWindow(ctx);ctx.strokeStyle="#d1dcdc";ctx.globalAlpha=.67;ctx.lineWidth=.85;ctx.beginPath();
  for(let i=0;i<56;i++){
    const y=25+(i*37+clock*(.04+i%3*.009))%138,x=582+(i*29+138-(y-25)*.21)%84;
    ctx.moveTo(x,y);ctx.lineTo(x-1.2,y+4+i%3);
  }
  ctx.stroke();ctx.restore();
}
function paintNightWindow(ctx){
  clipApartmentWindow(ctx);
  const sky=ctx.createLinearGradient(0,29,0,149);
  sky.addColorStop(0,"#182444");sky.addColorStop(.65,"#38476a");sky.addColorStop(1,"#716982");
  ctx.fillStyle=sky;ctx.fillRect(583,27,81,136);
  ctx.fillStyle="#e1d9bb";
  for(const [x,y] of [[591,48],[609,38],[615,66],[600,71],[637,61],[653,79],[642,85],[613,88]])ctx.fillRect(x,y,1.2,1.2);
  // Moonlight picks out a row of roofs above the treetops.
  artPoly(ctx,[[593,52],[596,48],[599,47],[598,51],[599,54],[602,56],[598,57],[595,56]],"#f4dfab");
  for(const [x,y,w] of [[583,109,8],[591,98,10],[601,117,5],[606,105,13],[620,114,9],[630,119,10],[642,111,8],[651,120,13]]){
    ctx.fillStyle="#29374e";ctx.fillRect(x,y,w,60);
    ctx.fillStyle="#e2b777";ctx.fillRect(x+2,y+5,1.5,2);if(w>8)ctx.fillRect(x+6,y+12,2,2);
  }
  artPoly(ctx,[[583,123],[594,119],[600,125],[608,122],[615,131],[624,127],[634,136],[645,132],[653,141],[663,138],[663,163],[583,163]],"#253e45");
  ctx.restore();
}
// Coordinates follow the edges of the furnishings in the apartment illustration.
const apartmentTouches=[
  {kind:"switch",corners:[[150,165],[170,165],[170,195],[150,195]]},
  {kind:"painting",corners:[[728,98],[771,114],[771,161],[728,145]]},
  {kind:"mat",corners:[[50,297],[117,278],[177,325],[105,347]]},
  {kind:"plant",corners:[[505,85],[556,85],[558,169],[510,172]]},
  {kind:"window",corners:[[554,14],[690,63],[690,181],[554,147]]},
  {kind:"towel",corners:[[317,161],[339,157],[341,185],[318,191]]},
  {kind:"drawer",corners:[[245,165],[290,156],[290,177],[245,186]]},
  {kind:"drawer",corners:[[357,142],[400,134],[400,153],[357,162]]},
  {kind:"cabinet",hinge:"left",corners:[[245,186],[290,177],[290,215],[245,225]]},
  {kind:"drawer",corners:[[357,162],[400,153],[400,190],[357,199]]},
  {kind:"cabinet",hinge:"right",corners:[[401,135],[437,128],[437,182],[401,190]]},
  {kind:"cupboard",hinge:"left",corners:[[281,42],[328,33],[328,82],[281,91]]},
  {kind:"cupboard",hinge:"right",corners:[[332,33],[375,25],[375,74],[332,82]]},
  {kind:"cupboard",hinge:"right",corners:[[378,25],[421,16],[421,68],[378,75]]}
];
const touchTimes=new Map();
let curtainSlide=null;
function curtainAmount(now){
  const target=state.curtainsClosed?1:0;
  if(!curtainSlide || curtainSlide.target!==target)return target;
  const t=Math.min(1,(now-curtainSlide.at)/480);
  return curtainSlide.from+(target-curtainSlide.from)*t*t*(3-2*t);
}
function touchApartment(x,y,place){
  const item=apartmentTouches.find(({corners})=>corners.every(([ax,ay],i)=>{
    const [bx,by]=corners[(i+1)%corners.length];
    return (bx-ax)*(y-ay)-(by-ay)*(x-ax)>=0;
  }));
  if(!item)return false;
  const now=performance.now();
  touchTimes.set(item,now);
  if(item.kind==="window"){
    const from=curtainAmount(now);
    state.curtainsClosed=!state.curtainsClosed;
    curtainSlide={at:now,from,target:Number(state.curtainsClosed)};save();
  }
  if(item.kind==="switch"){state.roomLightsOff=!state.roomLightsOff;save();}
  if(item.kind==="plant"){
    const prior=Number.isInteger(state.flowerVariety)?state.flowerVariety:-1;
    state.flowerVariety=(prior+1+Math.floor(Math.random()*(prior<0?3:2)))%3;
    state.apartmentBloom=true;save();
  }
  return !(item.kind==="cupboard" && place?.id==="cupboard" || item.kind==="painting" && place?.id==="wish");
}
function paintedPanel(ctx,room,corners){
  ctx.save();ctx.beginPath();
  corners.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.clip();ctx.drawImage(room,0,0,832,384);ctx.restore();
}
function drawApartmentTouches(ctx,room,clock){
  const now=performance.now();
  const closed=clock?curtainAmount(now):Number(!!state.curtainsClosed);
  // Unfold each existing curtain along its own rod. Keep its painted hem and shading.
  if(closed>0){
    for(const [edge,width,panel] of [[556,26,[[556,19],[583,25],[583,153],[555,144]]],[688,27,[[662,54],[688,64],[688,178],[660,170]]]]){
      const stretch=closed*40/width;
      ctx.save();ctx.translate(edge,0);ctx.transform(1+stretch,.38*stretch,0,1,0,0);ctx.translate(-edge,0);
      paintedPanel(ctx,room,panel);ctx.restore();
    }
  }
  if(state.roomLightsOff){ctx.fillStyle="#a5907e";ctx.fillRect(159,178,2,5);ctx.fillStyle="#efddc6";ctx.fillRect(159,181,2,2);}
  if(state.apartmentBloom){
    const plant=apartmentTouches.find(item=>item.kind==="plant");
    const growth=clock?Math.min(1,(now-(touchTimes.get(plant)??-Infinity))/710):1;
    const variety=state.flowerVariety??0;
    const [x,y,shadow,petal,light]=[
      [535,100,"#743e42","#c66d61","#e99c87"],
      [522,115,"#775763","#b487a1","#dbc2cc"],
      [544,115,"#986c43","#daad62","#eed399"]
    ][variety];
    ctx.save();ctx.translate(x,y);
    ctx.strokeStyle="#50613a";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-1,-3*growth,1,-6*growth);ctx.stroke();
    ctx.translate(1,-6*growth);ctx.scale(growth,growth);
    const petals=variety===1?4:variety===2?6:5;
    for(let i=0;i<petals;i++){
      ctx.save();ctx.rotate(i*2*Math.PI/petals+.2);
      artOval(ctx,0,-1.9,1.85,2.6,shadow);artOval(ctx,-.2,-2.35,1.4,1.9,petal);artOval(ctx,-.65,-3,.6,.8,light);ctx.restore();
    }
    artOval(ctx,0,0,1.15,1,"#c18d4e");ctx.restore();
  }
  for(const [item,at] of touchTimes){
    const t=(now-at)/1100;
    if(t>=1){touchTimes.delete(item);continue;}
    if(item.kind==="window" || item.kind==="switch")continue;
    if(item.kind==="mat"){
      const lift=clock?Math.sin(Math.PI*t):.65;
      const corner=[[50,297],[66,292],[60,308]];
      ctx.save();ctx.beginPath();corner.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
      ctx.drawImage(room,-8,-15,832,384);ctx.restore();
      ctx.save();ctx.translate(66,292);ctx.transform(1,.27*lift,0,1-.22*lift,0,0);ctx.translate(-66,-292);paintedPanel(ctx,room,corner);ctx.restore();
      const x=55-8*lift,y=299+2*lift;
      artOval(ctx,x,y+1,2.3,.85,"#98785e");artOval(ctx,x,y,1.9,1.4,"#7e483c");artOval(ctx,x-.3,y-.3,1.35,.95,"#be6550");ctx.fillStyle="#4c4239";ctx.fillRect(x-2,y,1,1);continue;
    }
    if(item.kind==="painting"){
      ctx.save();ctx.transform(1,.38,0,1,732,103);ctx.beginPath();ctx.rect(0,0,33,34);ctx.clip();
      const flight=clock?t:.5;ctx.translate(-6+46*flight,15-6*Math.sin(Math.PI*flight));
      artPoly(ctx,[[-4,-1],[4,-3],[-1,3],[-1,0]],"#fff4d6");artPoly(ctx,[[-1,0],[4,-3],[0,1]],"#6d7d82");ctx.restore();continue;
    }
    if(item.kind==="plant")continue;
    const a=clock?Math.sin(Math.PI*t)**2:.55;
    const corners=item.corners,[[x,y],[right,top]]=corners;
    if(item.kind==="towel"){
      // The hem swings from the handle. Fill the exposed sliver with the adjacent oven glass.
      ctx.save();ctx.beginPath();corners.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v));ctx.closePath();ctx.clip();
      ctx.drawImage(room,0,9,832,384);ctx.restore();
    }else{
      const inside=ctx.createLinearGradient(x,y,right,top+12);
      inside.addColorStop(0,"#52473d");inside.addColorStop(1,item.kind==="cupboard"?"#a78b6d":"#82745d");artPoly(ctx,corners,inside);
    }
    const [pivotX,pivotY]=item.hinge==="right"?corners[1]:corners[0];
    ctx.save();ctx.translate(pivotX,pivotY);
    if(item.kind==="drawer")ctx.translate(3*a,3*a);
    else if(item.kind==="towel")ctx.transform(1,0,.11*Math.sin(t*Math.PI*3)*a,1-.045*a,0,0);
    else ctx.transform(1-.25*a,(item.hinge==="right"?-.09:.09)*a,0,1,0,0);
    ctx.translate(-pivotX,-pivotY);paintedPanel(ctx,room,corners);ctx.restore();
  }
}
function apartmentScene(ctx){
  const room=weatherBackdrop(illustrations.get("apartment"),false);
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
    if(jobsite==="lemonade" && pitcherOnTable(state.plans.lemonade)){
      const p=state.plans.lemonade;
      for(let i=0;i<(p.cups??0);i++){
        const row=Math.floor(i/4);
        stamp(target,"lemon-glass-full",402+i%4*10+row*2,230-i%4*1.5+row*4,17,19);
      }
      kitchenDrink(target,436,229,true,true,Math.max(0,(p.batch-(p.waste??0)-p.till.sold)/p.batch));
    }
    if(jobsite==="cookies" && cookieTrayOnCounter(bakeryPlan())){
      const p=bakeryPlan(),left=cookiesOnTray(p);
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
        for(let i=0;i<Math.min(8,left);i++){const x=424+(i%4)*10+Math.floor(i/4)*5,y=227-i%4*1.6+Math.floor(i/4)*3.8;
          stamp(target,cookieArt(p,"gold"),x,y+2,9,7);}
        if(left>8)isoLabel(target,String(left),445,215);
      }
    }
  }
  return (target,clock,actors)=>{
    const light=state.bedtimeScene?.light??daylightProgress();
    const weather=state.bedtimeScene?.weather??weatherFor(state.day).name;
    const overcast=weather!=="Sunny",rain=weather==="Rainy";
    const evening=Math.min(1,Math.max(0,(light-apartmentDuskStart)/(1-apartmentDuskStart)));
    if(overcast && room){
      paintOvercastWindow(target,rain,evening);
      target.save();target.globalAlpha=rain?.95:.65;
      stamp(target,"evening-floor",556,234,152,59);target.restore();
    }
    if(room && paradeDay(state.bedtimeScene?.day??state.day) && light<1){
      clipApartmentWindow(target);
      for(const [i,offset] of [0,21,38].entries()){
        const x=568+(clock*.016+offset)%127;
        stamp(target,"cyclist",x,122+(x-585)*.38,i===1?13:17,i===1?11:14);
      }
      target.restore();
    }
    if(evening>0 && room && !overcast){
      target.save();target.globalAlpha=evening;
      paintNightWindow(target);
      stamp(target,"evening-floor",556,234,152,59);
      target.restore();
    }
    if(rain && room)rainOnPanes(target,clock);
    if(room)drawApartmentTouches(target,room,clock);
    const guest=waitingAtDoor();
    const courier=lunchAtDoor();
    if(courier || guest){
      const who=courier?"Jo":customerLook(guest,state.plans[guest],state.plans[guest].till.orders);
      stamp(target,"door-open",84,303,136,199);
      target.save();target.beginPath();target.moveTo(65,140);target.lineTo(142,116);target.lineTo(142,254);target.lineTo(65,278);target.closePath();target.clip();
      drawResident(target,courier?97:91,courier?263:235,who,0,1);
      if(courier)stamp(target,"lunchbag",111,244,18,20);
      target.restore();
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
    const equipped=counterTool();
    // Each tool has a fixed door, so its badge stays in place when the other tool is taken out.
    for(const [id,x,y,icon] of [["cookies",308,55,"whisk-bowl"],["lemonade",355,46,"counter-juicer"]]){
      if(!ownsKitchenTool(id) || id===equipped)continue;
      target.save();target.translate(x,y);target.transform(1,-.18,0,1,0,0);
      stamp(target,"cupboard-enamel",0,18,41,35);
      stamp(target,icon,-1,11,26,23);
      target.restore();
    }
    if(equipped==="cookies")item("whisk-bowl",373,134,34,36,190);
    if(equipped==="lemonade")item("counter-juicer",404,132,29,36,190);
    if(jobsite==="lemonade" && jobAnimation?.id==="lemonade" && jobAnimation.step===1 && clock>0){
      const t=(Date.now()-jobAnimation.at)/650;
      if(t>=0 && t<1)props.push({depth:211,draw:()=>{
        for(let i=0;i<3;i++){
          const x=451+i*5,y=117+38*t*t-i*2;
          target.fillStyle="#83b8c1";target.fillRect(x,y,5,5);
          target.fillStyle="#e9faf3";target.fillRect(x,y,4,3);
        }
      }});
    }
    const sinceLunch=Date.now()-lunchCookedAt;
    if(state.foodToday==="cooked" && sinceLunch>=0 && sinceLunch<3500){
      props.push({depth:190,draw:()=>{
        stamp(target,"lunch-rice",319,136,27,20);
        if(clock>0)for(let i=0;i<3;i++){
          const rise=(sinceLunch/850+i/3)%1;
          artOval(target,315+i*4,123-8*rise,1,1.5,"rgba(255,242,216,"+(.8*(1-rise))+")");
        }
      }});
    }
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
    if(evening>0){
      target.fillStyle="rgba(30,37,67,"+(.23*evening)+")";target.fillRect(0,0,832,384);
    }
    if(state.roomLightsOff){
      const shade=target.createLinearGradient(620,80,325,295);
      shade.addColorStop(0,evening>.65?"rgba(20,28,48,.57)":"rgba(34,45,61,.18)");
      shade.addColorStop(1,evening>.65?"rgba(16,21,40,.72)":"rgba(28,36,52,.47)");
      target.fillStyle=shade;target.fillRect(0,0,832,384);
    }
    const visitor=doorVisitor();
    if(guest && Date.now()-(state.plans[guest].greetedAt??0)<3600 && !waitingAfterSellout(guest))speechCallout(target,"I’m here for my "+businesses[guest].unit+"!",150,116);
    else if(!guest && visitor)speechCallout(target,state.courierInside?"Meal delivery":"Knock knock!",142,118);
    else if(jobsite && pendingPickup(jobsite))speechCallout(target,"Ringing!",245,101);
  };
}
