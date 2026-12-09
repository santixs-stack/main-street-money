"use strict";

function artGradient(ctx,x,y,w,h,colors){
  const g=ctx.createLinearGradient(x,y,x+w,y+h);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function artOval(ctx,x,y,rx,ry,fill){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
}
function artPoly(ctx,points,fill){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();
}
function material(ctx,x,y,w,h,color){
  ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  if(w<8||h<6||!/^#[0-9a-f]{6}$/i.test(color))return;
  ctx.fillStyle=artGradient(ctx,x,y,w*.2,h,["#fff2c626","#fff2c600","#26304527"]);
  ctx.fillRect(x,y,w,h);
}
function artRandom(seed){
  let n=seed>>>0;
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
function canopy(ctx,x,y,scale,fall=false){
  const rand=artRandom(Math.round(x*113+y*71));
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  artOval(ctx,7,6,34,6,"#27463435");
  artPoly(ctx,[[-7,9],[-4,-25],[-18,-45],[-8,-40],[0,-30],[12,-50],[6,-22],[8,9]],artGradient(ctx,-8,0,18,0,["#694935","#af8352","#73583f"]));
  const palette=fall?["#f7cc74","#d28c48","#9c5b43"]:["#b1ca78","#72a06a","#3b705b"];
  for(const [a,b,r] of [[-18,-43,22],[17,-45,24],[0,-64,23],[-5,-48,27]]){
    const g=ctx.createRadialGradient(a-8,b-10,1,a,b,r);palette.forEach((c,i)=>g.addColorStop(i*.5,c));artOval(ctx,a,b,r,r*.92,g);
    for(let i=0;i<48;i++){
      const ang=rand()*6.28,rad=Math.sqrt(rand())*r*.85;
      artOval(ctx,a+Math.cos(ang)*rad,b+Math.sin(ang)*rad*.9,1+rand()*2,1+rand(),rand()>.5?"#fcf1a845":"#28594538");
    }
  }
  ctx.restore();
}
function meadow(ctx,kind){
  const rand=artRandom(518);
  for(let i=0;i<1250;i++){
    const x=rand()*832,y=171+rand()*309;
    ctx.fillStyle=rand()>.5?"#e8ec9a50":"#346e4b45";ctx.fillRect(x,y,1,2+rand()*3);
  }
  for(let c=0;c<23;c++){
    const cx=rand()*832,cy=370+rand()*105;
    for(let i=0;i<7;i++){const x=cx+rand()*25,y=cy+rand()*10;ctx.fillStyle="#547c53";ctx.fillRect(x,y-2,1,4);artOval(ctx,x,y-3,2.2,1.5,kind==="lawn"?"#e5ac67":c%2?"#f4d397":"#ead8d1");}
  }
}
function hills(ctx){
  ctx.fillStyle=artGradient(ctx,0,0,0,140,["#86b6c5","#d0e6d8","#e6e8b6"]);ctx.fillRect(0,0,832,141);
  for(let i=0;i<2;i++){
    ctx.beginPath();ctx.moveTo(0,150);
    for(let x=0;x<=836;x+=4){const y=73+i*26+12*Math.sin(x/(69+i*20)+i*3)+9*Math.sin(x/118);ctx.lineTo(x,y);}
    ctx.lineTo(836,150);ctx.closePath();ctx.fillStyle=i?"#94b89b":"#aec9b3";ctx.fill();
  }
}
function roomDetails(ctx,bakery){
  ctx.save();
  const boxes=bakery?[[44,78,55],[566,81,47]]:[[308,86,56]];
  for(const [x,y,w] of boxes){
    material(ctx,x,y,w,5,"#855d46");
    for(let i=0;i<3;i++){
      const xx=x+5+i*15;material(ctx,xx,y-17,10,17,["#d1a56b","#86ac9d","#bc7e6c"][i]);material(ctx,xx-1,y-19,12,4,"#604e44");material(ctx,xx+1,y-11,8,5,"#efe0ba");
    }
  }
  if(bakery){
    for(const x of [271,551]){ctx.fillStyle="#796858";ctx.fillRect(x,0,2,31);artPoly(ctx,[[x-12,43],[x-5,31],[x+6,31],[x+13,43]],"#557b72");artOval(ctx,x,44,11,2,"#ffdaa0");}
  }
  ctx.restore();
}
function finishScenery(ctx,exterior){
  const rand=artRandom(129);
  ctx.save();
  if(!exterior){
    for(const x of [92,398,732]){
      artPoly(ctx,[[x,191],[x+49,191],[x-12,282],[x-78,282]],artGradient(ctx,x,191,-55,91,["#fff1ac2c","#fff1ac05"]));
    }
  }
  for(let i=0;i<3700;i++){
    const x=rand()*832,y=rand()*480;ctx.fillStyle=i%2?"#fff5d913":"#35434c10";ctx.fillRect(x,y,1+rand()*2,1);
  }
  const glow=ctx.createRadialGradient(180,60,10,340,175,510);
  glow.addColorStop(0,"#ffe7a51a");glow.addColorStop(.62,"#f9e3b000");glow.addColorStop(1,"#2437512d");
  ctx.fillStyle=glow;ctx.fillRect(0,0,832,480);ctx.restore();
}
// Named townspeople keep their own palette, hairstyle and clothes across visits.
const residents = {
  Maya:  ["#994f63","#343035","#b27651","bun","overalls","she"],
  Sam:   ["#327b83","#443434","#794b38","curls","jacket","he"],
  Jo:    ["#b66c33","#684835","#e2af86","crop","stripes","they"],
  Ada:   ["#555b92","#372936","#87573e","braid","scarf","she"],
  Eli:   ["#678556","#976247","#efbf99","crop","overalls","he"],
  Riley: ["#bc614d","#40312b","#b78463","cap","jacket","they"],
  Noor:  ["#33877d","#423647","#b98061","wrap","scarf","she"],
  Lee:   ["#506d97","#67616a","#cc9974","curls","stripes","he"],
  Luz:   ["#378da0","#40312b","#b78463","cap","jacket","she"],
  Inez:  ["#984e8b","#423647","#b98061","wrap","scarf","she"],
  Kai:   ["#498559","#684835","#e2af86","crop","stripes","they"],
  Theo:  ["#6955a4","#443434","#794b38","curls","jacket","he"],
  Fern:  ["#a65145","#775440","#bc8a63","bun","apron","she"]
};
// Keep the painted customer sprite intact above the hips. Swing each leg
// from its own hip, shortening the lifted leg during the passing step.
function drawBakeryStride(ctx,img,identity,height,step){
  const w=img.naturalWidth,h=img.naturalHeight;
  const hip=Math.round(h*.73), split=({maya:14,ada:14,jo:14,kai:14,riley:12,luz:12})[identity]??Math.floor(w/2);
  const phase=Math.sin(step/105), lift=Math.abs(phase);
  ctx.save();
  ctx.scale(height/h,height/h);
  ctx.translate(-w/2,-h-lift*.6);
  ctx.imageSmoothingEnabled=false;
  for(const [left,width,swing] of [[0,split,phase],[split,w-split,-phase]]){
    ctx.save();
    ctx.translate(left,hip);
    ctx.transform(1,0,swing*.44,1-Math.max(0,swing)*.12,0,0);
    ctx.drawImage(img,left,hip,width,h-hip,0,0,width,h-hip);
    ctx.restore();
  }
  ctx.drawImage(img,0,0,w,hip,0,0,w,hip);
  ctx.restore();
}
function drawResident(ctx,x,y,name,step,facing,height=insideHome && !extraRoom?78:standingHeight(y)*1.04) {
  const keys=Object.keys(residents);
  const index=Array.from(name).reduce((sum,c)=>sum+c.charCodeAt(0),0)%keys.length;
  const person=residents[name]??residents[keys[index]];
  const identity=(residents[name]?name:keys[index]).toLowerCase();
  ctx.save();ctx.translate(x,y);ctx.scale(facing<0?-1:1,1);
  const bob=step?Math.abs(Math.sin(step/120))*1.6:0;
  const walkingSprite=step && jobsite==="cookies" && illustrations.get(identity);
  if(walkingSprite)drawBakeryStride(ctx,walkingSprite,identity,height,step);
  const drawn=walkingSprite || stamp(ctx,identity,0,-bob,height*1.2,height);
  ctx.restore();
  if(drawn || jobsite==="cookies")return;
  ctx.save();ctx.translate(x,y);ctx.scale(height/42,height/42);paintPerson(ctx,0,0,person[0],person[1],step,facing,person);ctx.restore();
}
function paintPerson(ctx,x,y,shirt,hair,step,facing,person){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(facing<0?-1:1,1);
  artPoly(ctx,[[-8,1],[4,-4],[20,2],[13,6],[-3,4]],"#27323d37");
  artOval(ctx,1,2,10,2.8,"#25324466");
  ctx.scale(1.1,1.13);
  const stride=step?Math.sin(step/95)*2.5:0;
  ctx.translate(0,-Math.abs(stride)*.24);
  for(const [dx,dy] of [[-5,stride],[4,-stride]]){
    material(ctx,dx-2,-7+dy,5,8,"#3e5362");material(ctx,dx-3,-1+dy,8,3,"#644639");
  }
  const skin=person?.[2]??"#efb682", style=person?.[3], outfit=person?.[4];
  const coat=artGradient(ctx,-8,-16,16,8,[shirt,shirt,"#483e45"]);
  artPoly(ctx,[[-6,-19],[4,-19],[8,-15],[7,-5],[-7,-5],[-9,-13]],coat);
  artPoly(ctx,[[-3,-18],[2,-15],[5,-19]],"#f8d89e");
  if(!person){
    artPoly(ctx,[[-7,-19],[4,-18],[6,-16],[-4,-13],[-8,-15]],"#eac97a");
    artPoly(ctx,[[4,-17],[6,-15],[-4,-5],[-7,-6]],"#5b4035");
    material(ctx,-9,-10,8,7,"#976239");
    material(ctx,-8,-9,6,2,"#d7ac68");
  }
  if(outfit==="stripes")for(const y of [-14,-10])material(ctx,-7,y,14,2,"#f4d896");
  if(outfit==="overalls"||outfit==="apron"){
    const cloth=outfit==="apron"?"#f4dfaa":"#344d6b";
    material(ctx,-5,-18,2,8,cloth);material(ctx,3,-18,2,8,cloth);material(ctx,-6,-12,12,8,cloth);
  }
  if(outfit==="jacket"){material(ctx,-2,-17,4,11,"#f3dbb9");material(ctx,3,-12,3,2,"#ddba8e");}
  if(outfit==="scarf"){material(ctx,-6,-18,13,3,"#efb756");material(ctx,-4,-16,3,7,"#efb756");}
  material(ctx,-9,-14-stride,4,7,shirt);material(ctx,-9,-9-stride,4,4,skin);
  material(ctx,5,-13+stride,4,6,shirt);material(ctx,5,-8+stride,4,4,skin);
  artOval(ctx,0,-25,8.4,9,artGradient(ctx,-6,-31,13,12,[skin,skin,person?"#725042":"#ce8b66"]));
  artPoly(ctx,[[-9,-23],[-10,-30],[-7,-33],[-5,-35],[2,-34],[5,-33],[8,-33],[10,-28],[6,-27],[3,-29],[-1,-26],[-5,-26],[-6,-20]],hair);
  artPoly(ctx,[[-7,-31],[-4,-33],[2,-32],[-2,-31]],"#ffffff36");
  if(style==="bun")artOval(ctx,-7,-33,5,5,hair);
  if(style==="curls")for(let i=0;i<5;i++)artOval(ctx,-7+i*3.4,-31-Math.sin(i)*1.6,3.5,4,hair);
  if(style==="braid")for(let i=0;i<4;i++)artOval(ctx,-7-i*.4,-24+i*3,3.2,3,hair);
  if(style==="cap"){artOval(ctx,0,-32,9,4,shirt);material(ctx,3,-31,10,2,shirt);}
  if(style==="wrap"){artOval(ctx,-3,-31,8,5,"#625080");artPoly(ctx,[[-10,-30],[-5,-28],[-4,-23],[0,-17],[-9,-15]],"#776291");}
  artOval(ctx,4,-25,1.35,1.7,"#392f35");ctx.fillStyle="#fff4df";ctx.fillRect(4,-26,1,1);
  artOval(ctx,3,-22,1.8,.9,"#d89174");ctx.fillStyle="#995f4b";ctx.fillRect(5,-20,2,1);
  ctx.restore();
}
