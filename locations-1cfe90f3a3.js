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
function locationScene(ctx){
  const key=locationKey(),artKey="loc-"+key,img=illustrations.get(artKey);
  if(!img)requestArt(artKey);
  ctx.fillStyle="#30484c";ctx.fillRect(0,0,832,480);
  if(img)ctx.drawImage(img,0,0,832,384);
  return (target,clock,actors)=>{
    if(key==="cookies"){
      const p=bakeryPlan();
      if(p && cookieTrayOnCounter(p)){
        const [x,y]=bakerySurface;
        const left=Math.min(8,(p.batch??28)-(p.waste??0)-(p.till?.sold??0));
        if(left>0){target.fillStyle="#514451";target.fillRect(x,y,53,15);target.fillStyle="#cfbea6";target.fillRect(x+2,y+2,49,11);
          for(let i=0;i<left;i++)artOval(target,x+8+i%4*12,y+5+Math.floor(i/4)*5,4,2.4,"#ca8946");}
      }
    }
    if(key==="dogs" && state.plans.dogs && (state.work.dogs??0)>=2){
      const [, , , ,x,y]=sceneFixtures.dogs.porch;
      actors.push({depth:y,draw:()=>drawResident(target,x+26,y,dogOwnerName(),0,-1)});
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
const bakerySurface=[642,208],gardenSurface=[368,208];
const sceneFixtures={
 cookies:{mix:[109,121,191,178,201,318],oven:[329,14,177,245,416,269],counter:[543,163,266,165,654,334],exit:[30,89,80,228,68,335]},
 lemonade:{press:[86,113,197,199,183,321],cart:[288,31,285,275,428,318],picnic:[570,168,228,147,680,326]},
 plants:{potting:[12,160,233,196,156,360],herbs:[287,154,307,200,439,360],plants:[642,93,162,233,729,340]},
 crafts:{beads:[28,159,263,188,158,357],loom:[312,115,247,207,429,343],bracelets:[613,102,176,226,694,345]},
};
Object.assign(sceneFixtures,{
 dogs:{gate:[36,112,150,181,112,301],bridge:[294,150,190,96,382,246],bowl:[490,209,87,62,533,280],porch:[579,40,236,236,699,288]},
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
const foregroundFixtures={
 web:[[353,[[348,284],[521,247],[578,279],[578,292],[565,294],[565,343],[559,346],[555,297],[396,329],[396,367],[387,371],[385,329],[349,304]]]],
 design:[[350,[[325,288],[510,254],[581,283],[581,295],[572,296],[572,341],[565,344],[562,298],[349,337],[349,373],[341,375],[338,335],[326,315]]]],
 devices:[[351,[[340,286],[548,254],[600,286],[600,299],[588,301],[588,342],[580,346],[579,303],[373,337],[373,371],[365,373],[362,337],[341,312]]]],
 shoes:[[320,[[334,232],[542,232],[558,266],[557,278],[548,279],[548,334],[541,334],[541,280],[348,280],[348,336],[340,336],[340,277],[332,269]]]],
 mainstreet:[[357,[[73,252],[83,240],[153,240],[178,257],[178,270],[168,272],[168,307],[176,308],[176,356],[79,356],[79,309],[85,309],[85,272],[73,270]]],
 [359,[[600,239],[622,229],[738,229],[761,245],[754,257],[750,257],[750,356],[745,356],[745,262],[625,262],[625,356],[616,356],[616,257],[605,257]]]],
 bank:[[329,[[301,254],[474,215],[548,239],[548,253],[537,256],[537,306],[530,308],[528,256],[383,290],[383,340],[374,343],[370,290],[305,271]]]],
};
