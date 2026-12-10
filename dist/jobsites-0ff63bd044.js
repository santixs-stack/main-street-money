"use strict";

// Each station has an approach point on the floor and its own illustrated prop.
const venues = {
  dogs: {name:"Willow Creek Dog Park", kind:"park", sign:"Willow Creek", colors:["#b5d8cc","#769d67","#689361"], stations:[
    ["Leash gate",108,243,"gate"],["Creek bridge",365,214,"bridge"],["Owner’s porch",706,259,"porch"]]},
  lemonade: {name:"Sunbeam Lemon Cart",kind:"orchard",sign:"Sunbeam orchard",colors:["#b5decd","#a2bd73","#91b369"],stations:[
    ["Citrus press",163,226,"press"],["Ice and cups cart",447,282,"cart"],["Picnic table",685,218,"picnic"]]},
  bike: {name:"Trailhead Cycle Wash",kind:"trail",sign:"Trailhead cycles",colors:["#b4d7d0","#b8b79c","#adab90"],stations:[
    ["Pump and bucket",119,244,"pump"],["Bicycle stand",450,219,"bicycle"],["Rider pickup",694,285,"rider"]]},
  crafts: {name:"Buttonwood Makers’ Tent",kind:"tent",sign:"Buttonwood makers",colors:["#e7bdaf","#e3bd92","#d9ad85"],stations:[
    ["Bead bins",147,244,"beads"],["Bracelet loom",420,274,"loom"],["Display rack",655,217,"bracelets"]]},
  cookies: {name:"Fern & Flour Bakery",kind:"bakery",stations:[
    ["Mixing table",148,224,"mix"],["Oven",416,224,"oven"],["Customer counter",684,224,"counter"]]},
  plants: {name:"Glassleaf Greenhouse",kind:"glass",sign:"Glassleaf nursery",colors:["#bcddd1","#c8b995","#bbaa88"],stations:[
    ["Potting bench",135,220,"potting"],["Herb beds",396,290,"herbs"],["Plant stand",691,228,"plants"]]},
  yard: {name:"Maple Lane Backyard",kind:"lawn",sign:"Maple Lane",colors:["#d1d9b6","#a5b770","#93aa63"],stations:[
    ["Garden shed",148,224,"shed"],["Maple leaf pile",392,286,"leaves"],["Yard waste bags",685,245,"bags"]]},
  car: {name:"Splash Alley Car Wash",kind:"bay",sign:"Splash Alley",colors:["#a7d0d3","#a9bdbc","#96abab"],stations:[
    ["Rinse hose",122,235,"hose"],["Soap bay",423,276,"car"],["Drying bay",685,221,"dry"]]},
  shoes: {name:"Fresh Steps Sneaker Shop",kind:"shop",sign:"Fresh Steps",colors:["#c4cedb","#d7caba","#c7bbaa"],stations:[
    ["Brush bench",142,264,"brush"],["Lace bar",394,219,"laces"],["Shoebox pickup",666,268,"shoes"]]},
  web: {name:"Pixel Loft Web Studio",kind:"loft",sign:"Pixel Loft",colors:["#a8b9c5","#cab59e","#bea68e"],stations:[
    ["Client board",135,222,"brief"],["Developer desk",429,283,"code"],["Phone test stand",692,220,"phone"]]},
  design: {name:"Ink House Print Studio",kind:"gallery",sign:"Ink House",colors:["#ead6b5","#d1b493","#c3a483"],stations:[
    ["Inspiration wall",130,239,"swatches"],["Drawing table",407,274,"drawing"],["Proofing press",680,216,"print"]]},
  devices: {name:"Circuit Bench Repair Lab",kind:"lab",sign:"Circuit Bench",colors:["#a8c5bc","#b4c6b8","#a3b8ab"],stations:[
    ["Device intake",143,280,"intake"],["Setup mat",415,222,"tools"],["Test dock",684,258,"dock"]]}
};
const parkStops=[["Creek bridge",365,214,"bridge"],["Water bowl",516,325,"bowl"]];
function venueStations(id) {
  const stations=activeStations(id).slice();
  if(id==="dogs")stations[0]=[state.plans.dogs?.till?.betweenWalks?"Ask about another walk":"Meet "+dogName()+" at the gate",108,243,"gate"];
  if(id==="dogs" && (employeeSite?state.jobsToday?.dogs?.step:state.work.dogs)===1) stations[1]=parkStops[(employeeSite?state.jobsToday?.dogs:state.plans.dogs)?.parkStop??0]??parkStops[0];
  return stations.map(([name,x,y,prop],i)=>({id:"station"+i,name,x,y,prop,box:[x-78,y-118,156,116]}));
}

function paintVenue(ctx,id,propOnly){
  const v=venues[id], [sky,ground,accent]=v.colors;
  const dark="#344d49",wood="#976a48",cream="#fff0c9",leaf="#49795b",water="#86c4ca",gold="#efbb59",red="#c76750",blue="#4e808d";
  function box(x,y,w,h,color){material(ctx,x,y,w,h,color);}
  function poly(points,color){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();}
  function line(points,color,width){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.stroke();}
  function oval(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
  function tree(x,y,size=1,autumn=false){canopy(ctx,x,y,size,autumn);}
  function plaque(str,x,y){ctx.font="bold 13px monospace";const w=Math.ceil(ctx.measureText(str).width)+18;box(x-w/2,y-13,w,21,dark);ctx.textAlign="center";ctx.fillStyle=cream;ctx.fillText(str,x,y+2);}
  function bench(){
    poly([[-58,-71],[-48,-80],[67,-80],[58,-71]],"#dcb58c");
    poly([[58,-71],[67,-80],[67,-68],[58,-59]],"#79583f");
    box(-58,-71,116,11,wood);box(-53,-60,106,8,"#b78761");box(-48,-52,7,26,dark);box(42,-52,7,26,dark);}
  function screen(x,y,w,h,body=dark){box(x,y,w,h,body);box(x+3,y+3,w-6,h-7,"#95c6c0");}
  function bicycle(x,y){ctx.save();ctx.translate(x,y);for(const a of [-30,30]){oval(a,0,15,15,dark);oval(a,0,11,11,"#c6cdb6");}line([[-30,0],[-13,-24],[0,0],[-30,0],[-12,-22],[19,-22],[0,0]],red,4);line([[30,0],[17,-35],[25,-35]],dark,4);box(-22,-29,16,4,dark);ctx.restore();}
  function shoe(x,y,c){poly([[x,y-10],[x+13,y-10],[x+20,y-4],[x+30,y-3],[x+31,y+4],[x,y+4]],c);box(x,y+3,32,4,cream);box(x+13,y-7,3,6,cream);}
  function pot(x,y,s=1){ctx.save();ctx.translate(x,y);ctx.scale(s,s);poly([[-12,-1],[12,-1],[9,15],[-8,15]],red);box(-14,-4,28,5,"#db9066");line([[0,-4],[0,-24]],leaf,3);oval(-6,-17,8,4,leaf);oval(6,-22,8,5,"#749958");ctx.restore();}
  function car(x,y,c){ctx.save();ctx.translate(x,y);poly([[-58,0],[-55,-18],[-33,-23],[-19,-43],[19,-43],[39,-24],[58,-18],[61,0]],c);poly([[-26,-24],[-15,-38],[14,-38],[28,-24]],"#b4dedb");box(0,-38,3,15,dark);for(const a of [-36,36]){oval(a,0,10,10,dark);oval(a,0,4,4,"#bbc3b8");}box(48,-14,9,6,cream);ctx.restore();}
  const outdoor=["park","orchard","trail","lawn"].includes(v.kind);
  if(propOnly){prop(propOnly,0,0);return;}
  box(0,0,832,480,sky);box(0,134,832,346,ground);
  if(outdoor){
    hills(ctx);
    const day=daylightProgress();
    if(day>0){
      const dusk=ctx.createLinearGradient(0,0,0,135);
      dusk.addColorStop(0,"rgba(107,78,153,"+day*.86+")");
      dusk.addColorStop(.68,"rgba(255,159,107,"+day*.82+")");
      dusk.addColorStop(1,"rgba(251,180,109,0)");
      ctx.fillStyle=dusk;ctx.fillRect(0,0,832,135);
      oval(113+day*555,25+day*67,12,12,"#ffdfaa");
    }
    meadow(ctx,v.kind);
    for(let i=0;i<10;i++)tree(i*94-5,153,.82+(i%3)*.12,v.kind==="lawn");
    box(0,143,832,5,wood);box(0,157,832,5,wood);for(let x=12;x<832;x+=58)box(x,137,6,32,wood);
    for(let i=0;i<135;i++){let x=(i*109)%828,y=175+i*47%295;box(x,y,5,2,accent);}
    if(v.kind==="park"){line([[290,145],[357,177],[371,235],[306,292],[271,370],[202,480]],water,49);for(let i=0;i<83;i++){
      const pts=[[290,145],[357,177],[371,235],[306,292],[271,370],[202,480]],f=i/83*5,k=Math.floor(f),a=pts[k],b=pts[k+1],u=f-k;
      box(a[0]+(b[0]-a[0])*u+Math.sin(i*41)*16,a[1]+(b[1]-a[1])*u,4+i%7,1,"#e3f8ee9a");
    }line([[80,247],[363,214],[521,325],[708,259]],"#e4c99a",34);}
    if(v.kind==="trail"){line([[0,340],[260,279],[445,283],[830,321]],"#899595",55);for(let x=10;x<820;x+=60)box(x,304,24,3,cream);}
    if(v.kind==="orchard"){for(let i=0;i<8;i++){tree(i*110,111,.85);for(let j=0;j<5;j++)oval(i*110-18+j*8,64+j%2*13,4,5,gold);}}
    if(v.kind==="lawn"){for(let x=0;x<832;x+=90)box(x,347,45,128,accent);tree(790,382,1.4,true);}
  }else{
    for(let y=140;y<480;y+=27)for(let x=-60+(y%2)*49;x<832;x+=98){box(x,y,96,25,(x+y)%3?ground:accent);box(x,y+25,98,2,accent);}
    box(0,131,832,12,dark);
    if(v.kind==="glass"){for(let x=0;x<832;x+=72){box(x,0,6,131,leaf);line([[x,0],[x+72,67],[x,130]],"#9ebcb0",3);}box(0,63,832,5,leaf);for(let x=15;x<832;x+=46)pot(x,425,1.25);}
    if(v.kind==="tent" || v.kind==="bay"){for(let x=0;x<832;x+=48){box(x,0,48,54,x%96?cream:v.kind==="tent"?red:blue);poly([[x,53],[x+48,53],[x+24,70]],x%96?cream:v.kind==="tent"?red:blue);}for(let x of [35,790])box(x,60,8,103,wood);}
    if(v.kind==="bay"){for(let x=35;x<800;x+=32)box(x,365,18,4,cream);for(let x=100;x<735;x+=28)box(x,409,19,5,dark);}
    if(v.kind==="loft"){for(let x=28;x<810;x+=136){box(x,26,105,85,dark);box(x+5,31,95,75,water);for(let k=0;k<5;k++)box(x+6+k*18,85-(k*13)%38,17,22+(k*13)%38,blue);box(x+50,29,5,80,dark);}}
    if(v.kind==="gallery"){for(let i=0;i<7;i++){let x=i*121+24;box(x,26,80,74,wood);box(x+4,30,72,66,cream);oval(x+35,55,16,16,[gold,red,blue][i%3]);poly([[x+8,92],[x+49,48],[x+71,92]],leaf);}}
    if(v.kind==="lab"){for(let x=0;x<832;x+=80){line([[x,10],[x+33,10],[x+54,31],[x+54,66]],blue,3);oval(x+54,66,5,5,cream);}box(23,97,786,8,dark);}
    if(v.kind==="shop"){for(let k=0;k<2;k++){box(0,62+k*51,832,7,wood);for(let x=18;x<832;x+=72)shoe(x,54+k*51,[blue,red,leaf][(Math.floor(x/72)+k)%3]);}}
  }
  plaque(v.sign,416,86);
  function prop(name,x,y){
    ctx.save();ctx.translate(x,y);artPoly(ctx,[[-54,-21],[30,-29],[74,-15],[51,-7],[-38,-12]],"#313a4736");oval(0,-21,53,7,"#354b412e");
    switch(name){
    case "gate":box(-46,-83,9,63,wood);box(37,-83,9,63,wood);line([[-39,-70],[36,-70],[36,-35],[-39,-65]],cream,5);break;
    case "bridge":for(let k=-53;k<54;k+=12)box(k,-58,11,48,"#b78e61");for(let k of [-60,55])box(k,-80,7,65,wood);line([[-58,-76],[56,-76]],wood,5);break;
    case "bowl":oval(0,-34,23,9,dark);oval(0,-36,20,6,water);box(-19,-32,38,6,blue);break;
    case "porch":box(-53,-104,106,77,"#d69f79");poly([[-65,-101],[0,-142],[65,-101]],"#98594a");box(-13,-81,27,54,wood);box(-42,-84,19,22,water);drawResident(ctx,35,-23,dogOwnerName(),0,-1);break;
    case "press":bench();for(let i=0;i<5;i++)oval(-35+i*7,-78-i%2*5,7,6,gold);box(8,-96,12,25,blue);line([[12,-96],[32,-104]],dark,5);break;
    case "cart":box(-58,-78,116,42,gold);for(let a of [-40,40])oval(a,-32,8,8,dark);for(let a of [-51,49])box(a,-125,4,47,wood);for(let j=0;j<6;j++)box(-60+j*20,-126,20,11,j%2?cream:leaf);box(-26,-99,22,21,water);for(let j=0;j<3;j++)box(8+j*10,-90,8,12,cream);break;
    case "picnic":bench();box(-67,-48,134,7,wood);box(-18,-76,44,5,red);break;
    case "pump":box(-22,-95,12,63,blue);line([[-18,-94],[4,-94],[4,-83]],dark,6);line([[-18,-101],[-40,-87]],red,5);box(1,-51,31,20,water);break;
    case "bicycle":line([[0,-28],[0,-74],[28,-74]],dark,5);break;
    case "rider":line([[-34,-25],[34,-25]],cream,4);break;
    case "beads":bench();for(let j=0;j<6;j++){box(-48+j*16,-91,15,20,wood);for(let k=0;k<4;k++)oval(-45+j*16+k%2*7,-86+Math.floor(k/2)*8,3,3,[gold,red,blue][j%3]);}break;
    case "loom":bench();box(-30,-101,60,30,wood);for(let j=0;j<8;j++)box(-24+j*7,-101,2,30,cream);for(let j=0;j<4;j++)box(-21,-96+j*5,42,3,j%2?blue:red);break;
    case "bracelets":bench();break;
    case "potting":bench();box(-38,-87,32,16,"#624f3f");pot(24,-83,.75);break;
    case "herbs":box(-61,-49,122,22,wood);for(let j=0;j<5;j++)pot(-43+j*21,-54,.8);break;
    case "plants":bench();break;
    case "shed":box(-52,-100,104,77,wood);poly([[-64,-99],[0,-137],[64,-99]],leaf);box(-23,-88,46,65,dark);line([[14,-27],[34,-95]],cream,4);line([[24,-94],[47,-87]],dark,4);break;
    case "leaves":line([[-31,-29],[35,-76]],wood,4);break;
    case "bags":box(-22,-39,44,12,wood);break;
    case "hose":box(-27,-95,53,66,blue);for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(0,-66,17-j*4,0,7);ctx.strokeStyle=cream;ctx.lineWidth=2;ctx.stroke();}line([[15,-68],[26,-48],[42,-44],[50,-53]],leaf,4);break;
    case "car":line([[-55,-22],[55,-22]],cream,4);break;
    case "dry":line([[-39,-26],[39,-26]],blue,5);box(26,-61,23,13,gold);break;
    case "brush":bench();shoe(-35,-78,blue);box(12,-82,32,7,wood);for(let k=0;k<7;k++)box(13+k*4,-75,2,4,cream);break;
    case "laces":bench();for(let k=0;k<5;k++){let a=-37+k*17;line([[a,-97],[a-5,-88],[a+4,-83],[a,-72]],[red,blue,cream][k%3],3);}break;
    case "shoes":bench();for(let k=0;k<3;k++){box(-42+k*29,-88,27,17,red);box(-43+k*29,-92,29,5,cream);}shoe(-15,-98,blue);break;
    case "brief":case "swatches":box(-55,-119,110,78,wood);box(-51,-115,102,70,cream);for(let k=0;k<6;k++){let a=-44+(k%3)*31,b=-108+Math.floor(k/3)*28;box(a,b,23,20,(name==="brief"?[gold,"#dfbcad",water]:[red,leaf,blue])[k%3]);if(name==="brief")box(a+3,b+5,15,2,dark);}break;
    case "code":bench();screen(-40,-111,80,39);for(let k=0;k<5;k++)box(-30+k%2*7,-105+k*5,20+k*3,2,dark);box(-23,-73,48,4,cream);break;
    case "phone":bench();screen(-12,-111,24,40);box(-8,-105,16,7,red);box(-8,-93,13,2,dark);break;
    case "drawing":bench();poly([[-44,-73],[-35,-103],[28,-103],[39,-73]],cream);oval(-11,-89,9,8,red);line([[0,-76],[32,-103]],dark,4);break;
    case "print":bench();box(-37,-99,74,28,blue);box(-26,-113,53,18,cream);box(-24,-84,49,5,dark);box(-17,-79,36,12,cream);box(-11,-77,17,6,red);break;
    case "intake":bench();for(let k=0;k<3;k++){box(-49+k*33,-92,30,21,wood);screen(-45+k*33,-103,20,17);}break;
    case "tools":bench();box(-47,-79,92,8,leaf);screen(-21,-99,43,27);line([[21,-82],[42,-99]],blue,4);break;
    case "dock":bench();for(let k=0;k<3;k++){screen(-42+k*30,-103,19,32);line([[-32+k*30,-72],[-32+k*30,-62],[39,-62]],dark,2);}break;
    }
    ctx.restore();
  }
  const stations=v.stations.slice();if(id==="dogs")stations.splice(2,0,parkStops[1]);
  for(const [name,x,y,type] of stations.sort((a,b)=>a[2]-b[2])){prop(type,x,y);plaque(name,x,y-9);}
  plaque(outdoor?"Town path":"Town door",415,378);
}
let dogGreetingAt=-Infinity;
function paintPip(ctx,progress,clock){
  const till=state.plans.dogs?.till;
  const home=progress>=3 || till?.betweenWalks;
  const dogIndex=Math.max(0,(till?.orders??0)-(home?1:0));
  const withPlayer=progress===1||progress===2;
  const dir=withPlayer ? avatar.facing : 1;
  const stand=sceneFixtures.dogs[home?"porch":"gate"];
  const scale=standingHeight(withPlayer?avatar.y:stand[5])/68;
  const x=withPlayer ? avatar.x-dir*25*scale : home?dogPorchPet[0]:stand[4]+16;
  const y=withPlayer ? avatar.y+7 : home?dogPorchPet[1]:stand[5]+3;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(dir*scale,scale);
  const age=Date.now()-dogGreetingAt;
  if(clock && progress===0 && !home && age>=0 && age<1250){
    const hop=Math.max(0,Math.sin(age/625*Math.PI*2));
    ctx.translate(-7,2-hop*3);ctx.rotate(-hop*.27);ctx.translate(7,-2);
  }
  const rect=(a,b,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(a,b,w,h);};
  const gait=withPlayer && avatar.step?Math.floor(avatar.step/100)%2*2:0;
  if(withPlayer){
    const index=(dogIndex%4)*2+(gait?1:0),[w,h]=dogSpriteSizes[index],[cx,cy]=dogCollars[index];
    const dogScale=Math.min(36/w,26/h),height=standingHeight(avatar.y);
    const handX=(avatar.back?24:25)-(avatar.back?15:15.5),handY=avatar.back?30:31;
    const hx=(avatar.x+dir*handX*height/48-x)/(dir*scale);
    const hy=(avatar.y+(handY-48)*height/48-y)/scale;
    const collarX=(cx-w/2)*dogScale,collarY=2+(cy-h)*dogScale;
    ctx.strokeStyle="#6c493d";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(hx,hy);
    ctx.quadraticCurveTo((hx+collarX)/2,Math.max(hy,collarY)+5,collarX,collarY);ctx.stroke();
  }
  if(progress===1 && state.plans.dogs?.parkStop===1){
    const breath=clock?(1+Math.sin(clock*.014))/2:0;
    // Keep the paws on the ground as the dog's chest rises.
    ctx.translate(0,2);ctx.scale(1,1+.045*breath);ctx.translate(0,-2);
    artPoly(ctx,[[2,-37],[5,-32],[5,-30],[3,-28],[0,-28],[-2,-30],[-2,-32]],"#76bdda");
    rect(0,-32,1,2,"#e6f8ff");
  }
  if(stamp(ctx,'dog'+((dogIndex%4)*2+(gait?1:0)),0,2,36,26)){ctx.restore();return;}
  const coat=["#b57944","#72594c","#b99c75","#514640"][dogIndex%4];
  const fur=artGradient(ctx,-8,-14,9,16,["#f3cf96",coat,coat]);
  artOval(ctx,0,1,14,2.7,"#32473938");
  rect(-9,-4,3,7+gait,coat);rect(4,-4,3,8-gait,coat);
  artPoly(ctx,[[-10,-9],[-17,-13],[-18,-18],[-15,-17],[-12,-13],[-7,-12]],coat);
  artOval(ctx,-1,-7,12,6,fur);artOval(ctx,8,-13,7,6.5,fur);artOval(ctx,13,-11,5,3,"#dfbe94");
  artOval(ctx,5,-14,3,5,coat);artOval(ctx,16,-12,1.8,1.4,"#383331");artOval(ctx,11,-15,1.2,1.4,"#312f31");
  rect(5,-9,6,2,"#35877e");rect(9,-8,2,2,"#f3c767");ctx.restore();
}
