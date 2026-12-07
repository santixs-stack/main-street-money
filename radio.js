"use strict";
const broadcasts=[
  ["Flour on My Sleeves (After Closing)","cookies-night-radio"],
  ["Meet Me on Main (Town Session)","mainstreet-day-radio"],
  ["Kettle by the Window (Last Light)","home-night-radio"],
  ["Opening Day at Fern’s · 12 seconds","opening"]
];
function mountRadio(panel,{opening=false,volume=.65}={}){
  const initial=opening?3:0;
  panel.innerHTML='<div class="radio-art" aria-hidden="true"><img class="radio-fern" src="sprites/fern-v1.png" alt=""><span class="open-sign">Open</span><img class="radio-visitor" src="sprites/sam-v1.png" alt=""></div><label class="radio-label">On air <select aria-label="Choose a recording"></select></label><audio controls preload="metadata" playsinline></audio>';
  const audio=panel.querySelector("audio"),select=panel.querySelector("select"),art=panel.querySelector(".radio-art");
  broadcasts.forEach(([title],i)=>select.add(new Option(title,String(i))));
  audio.volume=volume;
  function selectSong(index){
    const [title,key]=broadcasts[index];
    select.value=String(index);
    audio.src="audio/"+key+".mp3?v=town-sessions";
    art.dataset.record=key;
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
  audio.onended=()=>{if(Number(select.value)===3)return;selectSong((Number(select.value)+1)%3);play();};
  selectSong(initial);
  return {play,audio};
}
