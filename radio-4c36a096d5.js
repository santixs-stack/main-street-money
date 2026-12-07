"use strict";
// Both players use the same scene titles and audio files.
const sceneScores={
  mainstreet:["Main Street","Saturday on Main","Streetlights on Main"],
  cookies:["Fern’s bakery","Flour on My Sleeves","After the Last Tray"],
  home:["Apartment","Morning Kettle","Window After Dark"],
  dogs:["Dog trail","Four Paws at the Fork","Creek at Dusk"],
  garden:["Community garden","Through the Pea Vines","Where the Bees Sleep"],
  plants:["Plant nursery","Under Glass","Leaves in the Dark"],
  lemonade:["Lemonade business","Sun in My Cup","Last Glass of Lemonade"],
  crafts:["Craft studio","Spool of Red Thread","The Last Stitch"],
  yard:["Yard service","Under the Maple","Tools on the Porch"],
  car:["Car wash","Soap and Chrome","Taillights in the Bay"],
  bike:["Bike repair","Spokes in the Sun","Coasting Home"],
  shoes:["Sneaker shop","Fresh Laces","One Last Pair"],
  web:["Web studio","A Page of My Own","The Blue Cursor"],
  design:["Design studio","Paper Moons","Ink After Dark"],
  devices:["Device repair","Copper and Tin","One Light Still Blinking"],
  marketlane:["Market Lane","Awning to Awning","Folding the Flags"],
  workshoprow:["Workshop Row","Open Workshop Doors","Lights Above the Benches"],
  bank:["Bank","Pennies in a Pocket","Counting by Lamplight"],
  grocer:["Grocer","Peaches by the Pound","Closing the Fruit Stand"],
  workshop:["Town shuttle","Tickets to Main","The Last Bus"],
  study:["Study","Margin Notes","A Lamp Left On"],
  sunroom:["Sunroom","Warm Glass","Oranges at Dusk"]
};
const sessionScenes=new Set(["home","dogs","garden","plants","lemonade","crafts","yard"]);
function sceneTrack(place,night){
  if(!night && place==="mainstreet")return "saturday-on-main";
  if(!night && place==="cookies")return "fern-and-flour";
  return "room-"+place+"-"+(night?"night":"day");
}
const recordings=new Map();
for(const [place,[room,day,night]] of Object.entries(sceneScores)){
  for(const evening of [false,true]){
    const key=sceneTrack(place,evening);
    recordings.set(key,{place,room,title:evening?night:day,phase:evening?"Night":"Day",
      credit:sessionScenes.has(place)||key==="saturday-on-main"||key==="fern-and-flour"?"Lyria session":"Town session arrangement"});
  }
}
function trackFile(key){return "audio/"+key+(recordings.has(key)?".m4a":".mp3?v=town-sessions");}
const broadcasts=["saturday-on-main","fern-and-flour",...Array.from(recordings.keys()).filter(k=>k!=="saturday-on-main" && k!=="fern-and-flour")].map(k=>[recordings.get(k).title,k]);
broadcasts.push(["Flour on My Sleeves (After Closing)","cookies-night-radio"],["Meet Me on Main (Town Session)","mainstreet-day-radio"],["Kettle by the Window (Last Light)","home-night-radio"],["Opening Day at Fern’s · 12 seconds","opening"]);
function mountRadio(panel,{opening=false,volume=.65,track=""}={}){
  const openingIndex=broadcasts.findIndex(([,key])=>key==="opening");
  const initial=opening?openingIndex:Math.max(0,broadcasts.findIndex(([,key])=>key===track));
  panel.innerHTML='<div class="radio-art" aria-hidden="true"><img class="radio-fern" src="sprites/fern-v1.png" alt=""><span class="open-sign">Open</span><img class="radio-visitor" src="sprites/sam-v1.png" alt=""></div><label class="radio-label">On air <select aria-label="Choose a recording"></select></label><small class="session-credit"></small><audio controls preload="metadata" playsinline></audio>';
  const audio=panel.querySelector("audio"),select=panel.querySelector("select"),art=panel.querySelector(".radio-art");
  const groups=new Map();
  broadcasts.forEach(([title,key],i)=>{
    const info=recordings.get(key),label=info?.room||"Radio specials";
    if(!groups.has(label)){const group=document.createElement("optgroup");group.label=label;groups.set(label,group);select.append(group);}
    groups.get(label).append(new Option(info?info.phase+" · "+title:title,String(i)));
  });
  audio.volume=volume;
  function selectSong(index){
    const [title,key]=broadcasts[index];
    select.value=String(index);
    audio.src=trackFile(key);
    const info=recordings.get(key);
    panel.querySelector(".session-credit").textContent=info?info.room+" · "+info.phase+" · "+info.credit:"";
    art.dataset.record=key;
    art.style.backgroundImage="";
    if(info){
      const image=info.place==="home"?"sprites/apartment-v1.webp":"scenes/"+info.place+".webp";
      art.style.backgroundImage=(info.phase==="Night"?"linear-gradient(#22224460,#22224488),":"")+"url("+image+")";
    }
    if("mediaSession" in navigator && typeof MediaMetadata==="function")navigator.mediaSession.metadata=new MediaMetadata({title,artist:"Main Street Money",album:"Town Radio"});
  }
  function play(){audio.play().catch(()=>{});}
  function animate(){
    const t=audio.currentTime;
    art.style.setProperty("--walk",Math.min(1,Math.max(0,(t-2)/6)));
    art.classList.toggle("opened",t>=.55);
  }
  audio.ontimeupdate=animate;
  select.onchange=()=>{selectSong(Number(select.value));animate();play();};
  audio.onended=()=>{if(Number(select.value)===openingIndex)return;selectSong((Number(select.value)+1)%openingIndex);play();};
  selectSong(initial);
  return {play,audio};
}
