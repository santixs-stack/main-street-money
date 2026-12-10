"use strict";

let civicRoom=null;
const civicNames={bank:"Main Street Bank",grocer:"The Grocer",garden:"Community garden",workshop:"Town shuttle"};
const districtArt=["marketlane","mainstreet","workshoprow"];
function locationKey(){
  if(insideHome)return extraRoom?(state.homeTier===3?"sunroom":"study"):null;
  return jobsite || civicRoom || districtArt[district];
}
// Standing height in backdrop pixels at floor y=300, gauged against the
// painted doors, worktops, park gate and wash bay in each illustration.
const venueStandingHeight={
  cookies:148,lemonade:140,crafts:146,plants:142,
  web:133,design:134,devices:132,shoes:132,
  car:116,bike:151,dogs:105,yard:120,
  bank:141,grocer:145,garden:124,workshop:123,study:139,sunroom:145
};
function standingHeight(floorY){
  const base=venueStandingHeight[locationKey()];
  if(!base)return insideHome?86:46;
  const depth=Math.max(-120,Math.min(80,floorY-300));
  return base*(1+depth*.00125);
}
function onStreet(){return !insideHome && !jobsite && !civicRoom;}
const streetExit={id:"exit",name:"Back to town",x:54,y:352,box:[20,322,69,45]};
function locationPlace(p,key=locationKey()){
  const mark=sceneFixtures[key]?.[p.prop]??sceneFixtures[key]?.[p.id];
  if(!mark)return p;
  const [left,top,width,height,x,y]=mark;
  return {...p,box:[left,top,width,height],x,y};
}
function locationPick(u,v){
  return places().filter(p=>{
    const [x,y,w,h]=p.box;return u>=x && u<=x+w && v>=y && v<=y+h;
  }).sort((a,b)=>a.box[2]*a.box[3]-b.box[2]*b.box[3])[0];
}
function openCivic(id){
  civicRoom=id;Object.assign(avatar,{x:80,y:338,target:null,place:null,route:[]});heldKeys.clear();openTown();
}
const civicCounters={
  grocer:[["grocer","Shop for groceries"],["budget","Household budget"]],
  bank:[["bank","Savings teller"],["market","Stock terminal"]],
  garden:[["garden","Herb bed"]],
  workshop:[["workshop","Shuttle timetable"]]
};
function civicPlaces(){return [...civicCounters[civicRoom].map(([id,name])=>locationPlace({id,name})),streetExit];}
function visitCivic(p){
  if(p.id==="exit"){
    const door=locationPlace(townPlaces.find(s=>s.id===civicRoom),"mainstreet");
    civicRoom=null;Object.assign(avatar,{x:door.x,y:door.y,target:null,place:null,route:[]});openTown();return;
  }
  if(p.id==="market"){openTownTab("market");return;}
  if(p.id==="budget"){openTownTab("home");return;}
  civicAction(p.id);
}
function locationScene(ctx,outdoors){
  const key=locationKey(),artKey="loc-"+key,img=weatherBackdrop(illustrations.get(artKey),outdoors);
  if(!img)requestArt(artKey);
  ctx.fillStyle="#30484c";ctx.fillRect(0,0,832,480);
  if(img)ctx.drawImage(img,0,0,832,384);
  return (target,clock,actors)=>{
    const lemonade=employeeSite?state.jobsToday?.lemonade:state.plans.lemonade;
    if(key==="lemonade" && pitcherOnTable(lemonade)){
      const p=lemonade;
      const remaining=p?.till?Math.max(0,(p.batch??businesses.lemonade.batch)-(p.waste??0)-p.till.sold):0;
      // Place the base on the gingham tabletop, before drawing people in the aisle.
      artOval(target,653,202,11,2.5,"rgba(76,48,33,.28)");
      kitchenDrink(target,644,200,true,true,remaining/(p?.batch??businesses.lemonade.batch));
    }
    if(key==="cookies"){
      const p=bakeryPlan();
      if(p && cookieTrayOnCounter(p)){
        const [x,y]=bakerySurface;
        const left=cookiesOnTray(p);
        if(left>0)actors.push({depth:bakeryCounterDepth+.5,draw:()=>{
          artPoly(target,[[x,y+2],[x+44,y-2],[x+54,y+7],[x+10,y+12]],"#64534a");
          artPoly(target,[[x+3,y+2],[x+44,y-1],[x+51,y+6],[x+11,y+10]],"#d4bc99");
          for(let i=0;i<Math.min(8,left);i++)stamp(target,cookieArt(p,"gold"),x+6+i%4*11+Math.floor(i/4)*5,y+5-i%4+Math.floor(i/4)*5,10,7);
          if(left>8)isoLabel(target,String(left),x+32,y-6);
        }});
      }
    }
    if(key==="dogs" && (employeeSite?state.jobsToday?.dogs?.step:state.work.dogs)>=2){
      const [x,y]=dogPorchOwner;
      actors.push({depth:y,draw:()=>drawResident(target,x,y,dogOwnerName(),0,-1)});
    }
    if(key==="garden" && state.garden){
      const [x,y]=gardenSurface;
      for(let i=0;i<12;i++){const px=x+i%6*15,py=y+Math.floor(i/6)*9,h=3+state.garden.water*2;
        target.fillStyle="#4d784c";target.fillRect(px,py-h,2,h);
        artOval(target,px-2,py-h+1,4,2,"#78a360");artOval(target,px+3,py-h-2,4,2,"#61905d");}
    }
    if(img)for(const [depth,points] of foregroundFixtures[key]??[]){
      actors.push({depth,draw:()=>{
        target.save();target.beginPath();points.forEach(([x,y],i)=>i?target.lineTo(x,y):target.moveTo(x,y));
        target.closePath();target.clip();target.drawImage(img,0,0,832,384);target.restore();
      }});
    }
    actors.sort((a,b)=>a.depth-b.depth).forEach(a=>a.draw(clock));
    const exits=onStreet()?roadExits():insideHome?[]:[locationPlace(streetExit)];
    for(const p of exits){
      const [x,y,w,h]=p.box;
      isoLabel(target,p.direction<0?"‹":p.direction>0?"›":"‹ Town",x+w/2,y+h/2+3);
    }
    if(avatar.place && !avatar.place.direction && avatar.place.id!=="exit")isoLabel(target,avatar.place.name,avatar.place.x,avatar.place.y-69);
  };
}

// Hotspots are authored against the painted rooms (832 × 384). Each rectangle
// is followed by the floor point at which the character performs the action.
const bakerySurface=[560,209],gardenSurface=[368,208];
const dogPorchOwner=[725,288];
const dogPorchPet=[681,299];
const sceneFixtures={
 cookies:{mix:[109,121,191,178,201,318],oven:[329,14,177,245,416,269],counter:[543,163,266,165,585,259],exit:[30,89,80,228,68,335]},
 lemonade:{press:[86,113,197,199,183,321],cart:[288,31,285,275,428,318],picnic:[570,168,228,147,680,326]},
 plants:{potting:[12,160,233,196,156,360],herbs:[287,154,307,200,439,360],plants:[642,93,162,233,729,340]},
 crafts:{beads:[28,159,263,188,158,357],loom:[312,115,247,207,429,343],bracelets:[613,102,176,226,694,345]},
};
Object.assign(sceneFixtures,{
 dogs:{gate:[36,112,150,181,112,301],bridge:[294,150,190,96,382,246],bowl:[490,209,87,62,533,280],porch:[579,40,236,236,632,302]},
 bike:{pump:[70,90,147,208,141,309],bicycle:[265,92,265,212,393,320],rider:[593,165,218,126,699,307]},
 yard:{shed:[0,19,296,253,171,282],leaves:[326,199,280,130,455,337],bags:[627,165,176,146,716,319]},
 car:{hose:[62,145,87,129,110,287],car:[174,17,383,280,371,311],dry:[550,49,261,234,687,301]},
});
Object.assign(sceneFixtures,{
 shoes:{brush:[113,116,189,181,201,308],laces:[349,31,182,191,435,234],shoes:[578,142,232,154,695,319],exit:[29,113,81,192,74,328]},
 web:{brief:[109,53,164,147,208,292],code:[298,91,242,171,437,262],phone:[641,154,164,161,719,326],exit:[28,113,83,201,71,334]},
 design:{swatches:[112,99,129,112,190,307],drawing:[255,113,278,157,395,274],print:[605,142,207,161,712,320],exit:[27,109,81,198,66,332]},
 devices:{intake:[112,144,189,155,206,311],tools:[298,58,291,210,453,266],dock:[633,129,176,181,718,323],exit:[30,110,79,193,70,327]},
 mainstreet:{house:[88,0,188,213,158,215],grocer:[276,43,168,168,380,215],bakery:[446,41,162,170,579,215],bank:[610,26,167,185,692,215],
 stand:[54,236,151,127,126,304],garden:[250,272,263,90,393,306],workshop:[599,229,174,131,682,306]},
 marketlane:{"door-dogs":[84,55,208,153,171,214],"door-plants":[303,2,264,209,432,214],"door-crafts":[595,40,204,171,692,215],
 "door-yard":[49,231,169,144,151,306],"door-bike":[615,238,192,137,721,305]},
 workshoprow:{"door-car":[88,22,218,165,171,197],"door-shoes":[310,39,230,152,462,198],"door-devices":[543,36,204,152,689,198],
 "door-web":[40,216,229,153,163,296],"door-design":[567,224,236,145,690,295]},
 study:{office:[104,150,196,166,201,326],"return-room":[638,66,127,209,705,292]},
 sunroom:{office:[40,155,198,178,133,345],"return-room":[715,97,100,223,758,329]}
});
Object.assign(sceneFixtures,{
 grocer:{grocer:[548,106,272,222,675,338],budget:[35,91,251,202,162,304]},
 bank:{bank:[41,26,282,266,175,307],market:[699,117,127,181,739,314]},
 garden:{garden:[240,159,391,171,423,341]},
 workshop:{workshop:[657,85,132,172,725,270]}
});

// Keep feet in the foreground aisle. A few studios have a separate island
// between the aisle and the workstations along the back wall.
const islands={web:[369,282,550,342],design:[340,287,575,346],devices:[354,286,574,349],shoes:[337,252,548,309],bank:[334,240,523,321],grocer:[329,209,486,307]};
function locationFloor(x,y){
  x=Math.max(24,Math.min(808,x));
  const key=locationKey();
  if(onStreet())return [x,Math.max(district===2?193:211,Math.min(309,y))];
  const marks=Object.values(sceneFixtures[key]??{}).map(m=>[m[4],m[5]-9]).sort((a,b)=>a[0]-b[0]);
  let lo=marks[0]?.[1]??220;
  for(let i=1;i<marks.length;i++){
    const [ax,ay]=marks[i-1],[bx,by]=marks[i];
    if(x<=bx){lo=ay+(by-ay)*Math.max(0,(x-ax)/Math.max(1,bx-ax));break;}
    lo=by;
  }
  if(islands[key])lo=Math.min(lo,islands[key][1]-12);
  const exit=locationPlace(streetExit);
  if(x<=exit.x+25)lo=Math.min(lo,exit.y);
  return [x,Math.max(lo,Math.min(367,y))];
}
function locationPath(x,y){
  const end=locationFloor(x,y),box=islands[locationKey()];
  if(!box)return [{x:end[0],y:end[1]}];
  return pathPastIsland(end,box);
}

// Repaint only the silhouettes of foreground fixtures so a person or bike
// passing behind a table, shelter or kiosk is hidden by that object.
const bakeryCounterDepth=306;
const foregroundFixtures={
 cookies:[[bakeryCounterDepth,[[543,207],[614,203],[615,197],[625,168],[665,166],[665,199],[691,197],[694,180],[714,179],[720,194],[765,192],[810,205],[809,217],[805,220],[805,302],[582,325],[546,302]]]],
 web:[[353,[[348,284],[521,247],[578,279],[578,292],[565,294],[565,343],[559,346],[555,297],[396,329],[396,367],[387,371],[385,329],[349,304]]]],
 design:[[350,[[325,288],[510,254],[581,283],[581,295],[572,296],[572,341],[565,344],[562,298],[349,337],[349,373],[341,375],[338,335],[326,315]]]],
 devices:[[351,[[340,286],[548,254],[600,286],[600,299],[588,301],[588,342],[580,346],[579,303],[373,337],[373,371],[365,373],[362,337],[341,312]]]],
 shoes:[[320,[[334,232],[542,232],[558,266],[557,278],[548,279],[548,334],[541,334],[541,280],[348,280],[348,336],[340,336],[340,277],[332,269]]]],
 // Bottom-row buildings sit between the road and the camera. Use their
 // painted outlines and keep the street visible through open stall windows.
 workshoprow:[
   [367,[[44,245],[105,221],[240,222],[242,225],[241,247],[238,249],[238,346],[274,351],[275,360],[136,369],[105,364],[104,351],[46,351]]],
   [356,[[569,235],[596,230],[790,230],[794,233],[794,239],[791,241],[791,350],[574,352],[572,242],[569,242]]]
 ],
 marketlane:[
   [359,[[49,253],[69,230],[156,229],[199,260],[199,267],[192,266],[192,355],[111,359],[64,355],[63,269],[49,268]]],
   [360,[[628,251],[806,250],[810,254],[808,261],[805,262],[805,358],[795,359],[790,353],[641,353],[641,358],[633,358],[632,261],[628,259]]]
 ],
 mainstreet:[
   [359,[[73,257],[84,240],[165,240],[180,258],[180,271],[169,274],[167,271],[162,274],[157,271],[152,274],[146,271],[141,274],[135,271],[130,274],[123,271],[118,274],[113,271],[108,274],[102,271],[97,274],[91,271],[85,274],[80,271],[74,271]]],
   [359,[[80,270],[86,270],[86,314],[80,314]]],
   [359,[[168,270],[174,270],[174,314],[168,314]]],
   [359,[[76,314],[97,311],[98,285],[102,279],[108,278],[110,275],[118,276],[120,280],[125,283],[127,311],[131,311],[132,300],[142,299],[143,291],[151,292],[155,297],[161,295],[163,301],[158,312],[175,313],[179,316],[178,358],[171,364],[165,363],[165,359],[104,359],[101,364],[94,365],[92,359],[80,357]]],
   [359,[[607,249],[614,237],[752,236],[762,247],[766,252],[764,257],[756,258],[756,358],[750,359],[750,341],[737,341],[737,356],[730,357],[730,341],[663,341],[663,356],[657,356],[657,341],[648,340],[648,313],[730,312],[730,328],[742,330],[742,260],[745,260],[745,336],[750,336],[750,259],[631,259],[631,358],[625,359],[625,260],[619,260],[619,354],[613,356],[611,258],[607,257]]],
   [359,[[665,258],[670,258],[670,311],[665,311]]],
   [359,[[704,266],[739,266],[739,311],[704,311]]]
 ],
 bank:[[329,[[301,254],[474,215],[548,239],[548,253],[537,256],[537,306],[530,308],[528,256],[383,290],[383,340],[374,343],[370,290],[305,271]]]],
};
