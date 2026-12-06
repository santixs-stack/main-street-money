"use strict";

// Draw at storefront scale so the same entrance and sign stay legible on each block.
function storefront(ctx,place){
  const [x,y,w,h]=place.box,key=place.venue??place.id;
  const ink="#304743",cream="#fff0c9",wood="#916749",glass="#94c6c2";
  ctx.save();ctx.translate(x,y);ctx.scale(w/144,h/96);
  const box=(a,b,c,d,color)=>material(ctx,a,b,c,d,color);
  const poly=(pts,color)=>artPoly(ctx,pts,color);
  const oval=(a,b,c,d,color)=>artOval(ctx,a,b,c,d,color);
  function sign(title,top=32){
    box(13,top,118,18,ink);ctx.fillStyle=cream;ctx.font="bold 14px monospace";ctx.textAlign="center";ctx.fillText(title,72,top+14);
  }
  function doorway(dx=60){box(dx,53,24,43,ink);box(dx+3,56,18,23,glass);box(dx+17,82,3,3,cream);}
  function canopy(colors,top=44){
    for(let i=0;i<10;i++){
      const a=i*14.4;
      poly([[a+3,top],[a+15,top],[a+14.4,top+12],[a,top+12]],colors[i%2]);
      box(a,top+12,14.5,4,colors[i%2]);
    }
  }
  function window(dx,dy,width,height){
    box(dx,dy,width,height,ink);box(dx+3,dy+3,width-6,height-6,glass);
    poly([[dx+6,dy+height-5],[dx+width*.52,dy+4],[dx+width*.66,dy+4],[dx+width*.31,dy+height-5]],"#c1ddd1");
  }
  poly([[0,94],[144,94],[160,85],[174,95],[153,105],[13,104]],"#34354442");
  poly([[144,6],[157,-3],[157,88],[144,96]],place.color);
  poly([[144,6],[157,-3],[157,88],[144,96]],"#27354559");
  poly([[0,6],[13,-4],[157,-4],[144,6]],place.roof || "#716858");
  for(let y=15;y<90;y+=12)poly([[144,y],[157,y-8],[157,y-7],[144,y+1]],"#fff4d634");
  box(5,9,144,90,"#4d684855");box(0,6,144,90,place.color);
  switch(key){
    case "bank":
      box(0,5,144,85,"#c6c3af");poly([[-7,13],[72,-24],[151,13]],"#566b77");
      poly([[4,9],[72,-16],[139,9]],"#d8d4ba");oval(72,0,6,6,"#aa915d");
      box(-4,12,152,10,"#e7dfc7");doorway(51);
      for(const a of [8,32,91,121]){box(a,37,11,48,"#e8e2c8");box(a+7,39,3,44,"#b6b4a4");box(a-3,34,17,5,"#e1d7b9");box(a-3,84,17,5,"#ded9bf");}
      box(-3,89,150,7,"#a3a594");box(-6,96,156,4,"#d3d1be");sign("BANK",16);
      box(72,62,16,24,"#4d6666");box(75,65,10,7,"#9ad0ac");box(76,76,8,2,cream);break;
    case "grocer":
      box(-2,2,148,9,"#4b7459");doorway();window(7,47,42,33);window(94,47,42,33);sign("GROCER",18);canopy(["#45805d",cream],38);
      for(let i=0;i<4;i++){const a=i<2?4+i*22:94+(i-2)*22;box(a,80,21,12,wood);for(let j=0;j<5;j++)oval(a+3+(j%3)*6,78-Math.floor(j/3)*5,3.7,4,["#ca6852","#e0ab4b","#82a45f","#c55145"][i]);box(a,84,21,2,"#c09b69");}break;
    case "bakery":
      poly([[-4,17],[9,-9],[132,-9],[148,17]],"#aa6355");doorway(105);window(8,52,87,37);sign("BAKERY",17);canopy(["#ce8b84",cream],35);
      for(let i=0;i<3;i++){oval(24+i*24,77,11,5,"#c58e52");for(let j=0;j<2;j++)box(19+i*24+j*6,74,2,4,cream);}
      oval(72,-11,24,8,"#d6a164");for(let j=0;j<3;j++)box(60+j*9,-16,3,8,cream);break;
    case "stand":
      box(0,0,144,96,"#8ba368");box(15,12,5,73,wood);box(123,12,5,73,wood);canopy(["#f3c34d",cream],0);
      box(8,57,129,31,"#e3bb51");box(4,54,137,6,wood);sign("LEMONADE",60);
      box(30,31,18,23,glass);box(33,39,12,13,"#ecc845");for(let i=0;i<4;i++)oval(64+i*9,51,5,4,"#efd04d");break;
    case "workshop":
      box(0,0,144,96,"#8b9f78");box(8,7,128,71,"#b6cebd");box(8,63,128,15,"#849e92");
      for(let a of [8,133])box(a,5,5,88,ink);box(-2,0,149,9,"#486e72");box(29,67,71,6,wood);box(34,73,5,14,wood);box(89,73,5,14,wood);
      box(113,37,16,23,cream);for(let j=0;j<3;j++)box(116,42+j*5,9,1,ink);sign("TOWN SHUTTLE",12);break;
    case "house":{
      const tier=state.homeTier??0;
      poly([[-6,18],[72,-17-tier*3],[150,18]],["#986c54","#677f78","#617289","#815a50"][tier]);
      doorway(61);window(10,57,33,22);window(100,57,33,22);sign("HOME",25);
      if(tier===3){box(5,83,31,11,wood);for(let j=0;j<4;j++)oval(10+j*7,80,4,4,"#cc8470");}break;
    }
    case "plants":
      poly([[-5,19],[24,-9],[119,-9],[149,19]],"#87b8ab");window(3,20,138,71);
      for(let a=18;a<140;a+=21)box(a,19,3,70,"#628b80");
      for(let a=12;a<140;a+=20){box(a,76,9,8,wood);oval(a+4,71,6,8,"#589365");}
      doorway();sign("GREENHOUSE",23);break;
    case "crafts":
      poly([[-8,30],[72,-17],[152,30]],"#b86c57");
      for(let a=0;a<145;a+=36)poly([[72,-17],[a,30],[a+15,30]],cream);
      box(8,31,6,61,wood);box(131,31,6,61,wood);box(16,59,113,32,"#755e56");sign("CRAFT TENT",32);
      for(let a=24;a<127;a+=15)oval(a,74,5,6,["#d59e4f","#85aaa8","#d6958e"][Math.floor(a/15)%3]);break;
    case "car":
      box(-3,3,150,10,"#4d798a");box(10,48,109,48,ink);
      for(let a=14;a<118;a+=12)box(a,49,7,28,"#659baa");
      box(125,55,13,34,"#6599a5");oval(131,65,4,5,cream);sign("CAR WASH",18);break;
    case "bike":case "shoes":
      box(0,1,144,14,place.roof);window(6,42,88,49);doorway(108);sign(place.label,17);
      ctx.save();ctx.translate(49,76);ctx.scale(.65,.65);workItem(ctx,key,2,2,7);ctx.restore();break;
    case "devices":case "web":case "design":
      box(-2,0,148,8,place.roof);window(7,37,88,53);doorway(106);sign(place.label,13);
      if(key==="design"){
        for(let j=0;j<3;j++){box(14+j*25,49,20,32,cream);oval(24+j*25,60,6,6,["#cb7965","#72a2a9","#c8a45b"][j]);box(17+j*25,73,13,2,ink);}
      }else if(key==="devices"){
        for(let j=0;j<3;j++){box(15+j*23,54+j%2*7,17,27,ink);box(18+j*23,57+j%2*7,11,16,"#a9d2ba");}
      }else{
        box(17,44,63,36,ink);box(21,48,55,25,"#bdd5c8");box(25,52,46,5,"#698798");box(25,61,13,9,"#c58a6c");box(43,61,25,3,"#698798");box(43,67,18,2,"#698798");box(41,81,16,4,ink);
      }break;
    default:doorway();sign(place.label);
  }
  ctx.restore();
}
