"use strict";

// Visual effects never settle money or advance a work step.
function wakeUp(after=openingNote){
  if(!document.createElement){after();return;}
  const curtain=document.createElement("dialog");
  curtain.className="wake-curtain";
  curtain.setAttribute("aria-label","Waking up");
  curtain.innerHTML='<div class="eyelid upper"></div><div class="eyelid lower"></div><button class="wake-skip">Skip animation</button>';
  document.body.append(curtain);
  let finished=false,timer;
  const finish=()=>{if(finished)return;finished=true;clearTimeout(timer);curtain.close();curtain.remove();after();};
  curtain.querySelector("button").onclick=finish;
  curtain.addEventListener("cancel",e=>{e.preventDefault();finish();});
  curtain.showModal();
  timer=setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?100:1450);
}
function morningReveal(){
  state.wokeDay=state.day;save();
  wakeUp(()=>{
    if(state.day===1 && !state.noteDay){
      state.noteDay=state.day;save();
      announce("Your morning paper is on the table. Pip is waiting at the park when you’re ready.");
    }else openingNote();
  });
}
function actionMotion(kind,label){
  if(!document.createElement)return;
  const root=byId("modal").open?byId("modal-content"):byId("scene");
  root.querySelector?.('.action-motion')?.remove();
  const fx=document.createElement('div');fx.className='action-motion '+kind;fx.setAttribute('aria-hidden','true');
  const icons={cook:'♨',wash:'◌',garden:'💧',sale:'✓',trade:'▥',work:'⚙',delivery:'▣'};
  fx.innerHTML='<span>'+icons[kind]+'</span><small>'+label+'</small>';root.append(fx);
  setTimeout(()=>fx.remove(),950);
}
