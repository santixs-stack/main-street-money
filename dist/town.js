"use strict";

const townPlaces = [
  { id:"house", name:"Home", label:"HOME", icon:"🏠", x:104, y:215, box:[44,90,120,98], color:"#bd744a", roof:"#855048" },
  { id:"grocer", name:"Grocer", label:"GROCER", icon:"🥕", x:300, y:215, box:[228,85,144,103], color:"#e2ac54", roof:"#947034" },
  { id:"bakery", name:"Bakery", label:"BAKERY", icon:"🥖", x:496, y:215, box:[430,90,132,98], color:"#d78678", roof:"#945457" },
  { id:"bank", name:"Bank", label:"BANK", icon:"🏦", x:703, y:215, box:[636,85,134,103], color:"#a2b7c0", roof:"#577382" },
  { id:"stand", name:"Lemonade", label:"LEMONADE", icon:"🍋", x:125, y:350, box:[63,367,124,62], color:"#e4bf58", roof:"#a47b27" },
  { id:"garden", name:"Garden", label:"GARDEN", icon:"🌱", x:371, y:350, box:[298,367,145,65], color:"#956144", roof:"#715138" },
  { id:"workshop", name:"Workshop", label:"WORKSHOP", icon:"🔧", x:655, y:350, box:[579,367,152,65], color:"#78a292", roof:"#436f66" },
];

const shiftTasks = {
  lemonade:["Mix a pitcher","Pour a cup for Maya","Serve the next customer"],
  bike:["Fill the wash bucket","Scrub the bike frame","Rinse and hand it back"],
  crafts:["Sort the beads","String a bracelet","Help a customer pick a color"],
  cookies:["Mix the dough","Pack the cookies","Hand an order to a customer"],
  dogs:["Collect the leash","Walk around the park","Return the dog to its owner"],
  plants:["Fill the pots","Label the herbs","Help a customer choose a plant"],
  yard:["Gather the tools","Rake the leaves","Bag the yard waste"],
  car:["Wet the car","Wash the outside","Rinse and dry"],
  shoes:["Brush off the dirt","Clean the laces","Pack the finished pair"],
  web:["Read the project notes","Update the pages","Check the site on a phone"],
  design:["Read the project notes","Lay out the design","Send the finished files"],
  devices:["Check the device list","Set up the devices","Test everything with the client"],
};
const SEED_COST = 800;
const HERB_SALE = 1800;
const SNACK_COST = 400;
const avatar = { x:104, y:235, target:null, place:null, facing:1, step:0 };
const townKeys = new Map([["arrowleft",[-1,0]],["a",[-1,0]],["arrowright",[1,0]],["d",[1,0]],["arrowup",[0,-1]],["w",[0,-1]],["arrowdown",[0,1]],["s",[0,1]]]);
const heldKeys = new Set();
let townFrame;

function resetAvatar() {
  Object.assign(avatar, { x:104, y:235, target:null, place:null, facing:1, step:0 });
  heldKeys.clear();
}

function renderTown() {
  const weekday = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][(state.day - 1) % 7];
  const shifts = Object.entries(state.plans);
  const unfinished = shifts.find(([id, plan]) => !shiftReady(id, plan));
  const task = unfinished ? "Finish your " + businesses[unfinished[0]].name.toLowerCase() + " shift." : shifts.length ? "Your shifts are ready. Go home to finish the day." : "Visit the lemonade stand or workshop to start a shift.";
  return `<section class="town-view"><div class="town-heading"><div><h2 class="section-title">Explore Main Street</h2><p class="muted">${task}</p></div><span class="day-badge">${weekday} · Day ${state.day}</span></div>
  <canvas id="town-map" width="832" height="480" tabindex="0" aria-label="Main Street town map. Move with arrow keys or W A S D. Press E near a place to interact."></canvas>
  <p class="map-tip" id="map-tip">Tap a place to walk there, or move with WASD or arrow keys and press E to talk.</p>
  <div class="town-places" aria-label="Town destinations">${townPlaces.map(place => `<button class="secondary" data-travel="${place.id}"><span aria-hidden="true">${place.icon}</span> ${place.name}</button>`).join("")}</div></section>`;
}

function openTown() {
  byId("modal").close();
  tab = "town";
  render();
  byId("town-map")?.focus({ preventScroll:true });
}

function openTownTab(next, business) {
  byId("modal").close();
  if (business) {
    shopFilter = "all";
    selectBusiness(business);
  }
  tab = next;
  render();
  byId("tab-" + next)?.focus({ preventScroll:true });
}

function npc(title, speaker, line, actions) {
  heldKeys.clear();
  showModal(`<p class="npc-speaker">${speaker}</p><h2 id="dialog-title">${title}</h2><p>${line}</p>
    <div class="actions">${actions}<button class="secondary" id="dismiss">Back to town</button></div>`);
  byId("modal").querySelector("button:not(:disabled)")?.focus();
}

function confirmSleep() {
  const unfinished = Object.entries(state.plans).filter(([id, plan]) => !shiftReady(id, plan));
  if (unfinished.length) {
    npc("End the day?", "Home", `Your ${unfinished.map(([id]) => businesses[id].name.toLowerCase()).join(", ")} shift is unfinished. It will be canceled without sales or expenses if you sleep now.`,
      '<button class="primary" id="town-sleep">Sleep anyway</button><button class="secondary" id="town-return">Finish my shift</button>');
  } else {
    byId("modal").close();
    resetAvatar();
    closeDay();
  }
}

function actionButton(label, id, disabled = false) {
  return `<button class="primary" id="${id}" ${disabled ? "disabled" : ""}>${label}</button>`;
}

function workDialogue(id) {
  const shift = state.plans[id];
  const speaker = id === "lemonade" ? "Maya · neighbor" : "Eli · workshop host";
  const name = businesses[id].name;
  if (!shift) {
    npc(name, speaker, "Book the shift and pick your prices. Then come back here to do the work.", `<button class="primary" data-town-business="${id}">Plan this shift</button>`);
    return;
  }
  const progress = state.work[id] ?? 0;
  if (shift.staff === "worker") {
    npc(name, speaker, "Your employee is taking care of this shift. Sales and wages are recorded tonight.", "");
  } else if (progress >= 3) {
    npc(name, speaker, "Your shift is ready. You’ll see today’s sales and profit after you sleep.", "");
  } else {
    npc(name, speaker, `Task ${progress + 1} of 3. ${id === "lemonade" && progress === 1 ? "Maya is waiting for her cup." : "Finish all three tasks to complete the shift."}`,
      `<button class="primary" id="do-work" data-work="${id}">${shiftTasks[id][progress]}</button>`);
  }
}

function visit(place) {
  if (place.id === "house") {
    npc("Home", "Sam · family", payday() ? "It’s payday and bill day. Sleep when you’re ready to see your results." : "When you’re done for the day, get some sleep. Your sales will be counted and tomorrow will begin.",
      '<button class="primary" id="town-bed">Sleep until tomorrow</button><button class="secondary" data-town-tab="home">Check household budget</button>');
  } else if (place.id === "grocer") {
    npc("The Grocer", "Jo · shopkeeper", state.snackToday ? "You already bought a snack today. You can still set your grocery budget." : "Today’s snack costs $4. You can also plan a whole week of groceries.",
      actionButton("Buy a snack · $4", "town-snack", state.snackToday || spendable() < SNACK_COST) + '<button class="secondary" data-town-tab="home">Choose a meal plan</button>');
  } else if (place.id === "bakery") {
    npc("Fern & Flour Bakery", "Fern · bakery owner", "I bake the bread. Sometimes I need help updating my website or making a flyer. Check the client board to see which shops are hiring today.",
      '<button class="primary" data-town-tab="clients">See client jobs</button>');
  } else if (place.id === "bank") {
    npc("Main Street Bank", "Riley · banker", "At the market desk, you can buy a piece of a company or put your money into a fund. Saving cash means you have it handy for bills and supplies.",
      '<button class="primary" data-town-tab="market">Visit the stock market</button>');
  } else if (place.id === "garden") {
    const garden = state.garden;
    const line = !garden ? "An empty bed is ready for herbs. Seeds cost $8. Water them on three different days and you can sell the herbs for $18." :
      garden.water >= 3 ? "Your herbs are ready. I’ll pay $18 for the bunch." :
      garden.watered ? `You watered today. Days watered: ${garden.water} of 3. Come back tomorrow.` :
      `Your herbs need water. Days watered: ${garden.water} of 3.`;
    const actions = !garden ? actionButton("Plant herb seeds · $8", "town-plant", spendable() < SEED_COST) :
      garden.water >= 3 ? actionButton("Pick and sell herbs · $18", "town-harvest") :
      actionButton("Water the herbs", "town-water", garden.watered);
    npc("Community garden", "Ada · gardener", line, actions);
  } else if (place.id === "stand") {
    workDialogue("lemonade");
  } else {
    const job = Object.keys(state.plans).find(id => id !== "lemonade" && state.plans[id].staff === "owner");
    if (job) workDialogue(job);
    else npc("The Workshop", "Eli · workshop host", "This is where you take care of the jobs you book. Complete three shifts yourself and keep $100 in cash before you can hire.",
      '<button class="primary" data-town-tab="business">See businesses</button>');
  }
}

function recordTownAction(label, amount) {
  state.cash += amount;
  state.townActions.push({ label, amount });
  save();
  render();
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if (button.dataset.travel) {
    const place = townPlaces.find(item => item.id === button.dataset.travel);
    if (place) walkTo(place.x, place.y, place);
  } else if (button.dataset.townTab) {
    openTownTab(button.dataset.townTab);
  } else if (button.dataset.townBusiness) {
    openTownTab("business", button.dataset.townBusiness);
  } else if (button.dataset.work) {
    const id = button.dataset.work;
    const shift = state.plans[id];
    if (shift?.staff !== "owner" || shiftReady(id, shift)) return;
    state.work[id] = (state.work[id] ?? 0) + 1;
    save();
    render();
    workDialogue(id);
  } else if (button.id === "town-bed") {
    confirmSleep();
  } else if (button.id === "town-sleep") {
    byId("modal").close();
    resetAvatar();
    closeDay();
  } else if (button.id === "town-return") {
    openTown();
  } else if (button.id === "town-snack" && !state.snackToday && spendable() >= SNACK_COST) {
    state.snackToday = true;
    recordTownAction("Snack from the grocer", -SNACK_COST);
    visit(townPlaces[1]);
  } else if (button.id === "town-plant" && !state.garden && spendable() >= SEED_COST) {
    state.garden = { water:0, watered:false };
    recordTownAction("Herb seeds", -SEED_COST);
    visit(townPlaces[5]);
  } else if (button.id === "town-water" && state.garden && state.garden.water < 3 && !state.garden.watered) {
    state.garden.water += 1;
    state.garden.watered = true;
    save();
    visit(townPlaces[5]);
  } else if (button.id === "town-harvest" && state.garden?.water >= 3) {
    state.garden = null;
    recordTownAction("Herbs sold to Ada", HERB_SALE);
    visit(townPlaces[5]);
  }
});

function nearbyPlace() {
  return townPlaces.find(place => Math.hypot(place.x - avatar.x, place.y - avatar.y) < 33);
}

function walkTo(x, y, place) {
  avatar.target = { x, y };
  avatar.place = place ?? null;
  byId("town-map")?.focus({ preventScroll:true });
}

document.addEventListener("keydown", event => {
  if (tab !== "town" || byId("modal").open || event.target.closest(".tabs, input, select")) return;
  const key = event.key.toLowerCase();
  if (townKeys.has(key)) {
    event.preventDefault();
    heldKeys.add(key);
    avatar.target = null;
    avatar.place = null;
  } else if (key === "e") {
    event.preventDefault();
    const place = nearbyPlace();
    if (place) visit(place);
  }
});
document.addEventListener("keyup", event => heldKeys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => heldKeys.clear());

function mountTown() {
  const canvas = byId("town-map");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  cancelAnimationFrame(townFrame);
  canvas.addEventListener("pointerdown", event => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    const place = townPlaces.find(item => {
      const [left, top, width, height] = item.box;
      return (x >= left && x <= left + width && y >= top && y <= top + height) || Math.hypot(item.x - x, item.y - y) < 29;
    });
    if (place) walkTo(place.x, place.y, place);
    else walkTo(Math.max(24, Math.min(808, x)), Math.max(200, Math.min(360, y)));
  });
  const scenery = document.createElement("canvas");
  scenery.width = canvas.width;
  scenery.height = canvas.height;
  paintTown(scenery.getContext("2d"));
  let previous;
  let hover;

  function tick(now) {
    if (!canvas.isConnected) return;
    const elapsed = Math.min(40, now - (previous ?? now));
    previous = now;
    if (!byId("modal").open) stepAvatar(elapsed);
    const near = nearbyPlace();
    if (near !== hover) {
      hover = near;
      byId("map-tip").textContent = near ? near.name + " · Press E or tap the building to interact." : "Tap a place to walk there, or move with WASD or arrow keys and press E to talk.";
    }
    ctx.drawImage(scenery, 0, 0);
    townPlaces.forEach((place, index) => {
      if (place.id === "house") return;
      const colors = ["#855048","#476857","#a74760","#3e6b86","#b36b35","#646390","#4e7764"];
      sprite(ctx, place.x + 24, place.y + (index < 4 ? -6 : 2), colors[index], "#614333", 0, 1);
    });
    if (near) {
      ctx.fillStyle = "#f8f1d1";
      ctx.font = "bold 15px monospace";
      ctx.fillText("E", near.x + 16, near.y - 25);
    }
    sprite(ctx, avatar.x, avatar.y, "#d75540", "#3a262b", avatar.step, avatar.facing);
    townFrame = requestAnimationFrame(tick);
  }
  townFrame = requestAnimationFrame(tick);
}

function stepAvatar(elapsed) {
  let dx = 0, dy = 0;
  for (const key of heldKeys) {
    const [x, y] = townKeys.get(key);
    dx += x;
    dy += y;
  }
  if (avatar.target && !dx && !dy) {
    dx = avatar.target.x - avatar.x;
    dy = avatar.target.y - avatar.y;
    if (Math.hypot(dx, dy) < 4) {
      const place = avatar.place;
      avatar.target = null;
      avatar.place = null;
      if (place) visit(place);
      return;
    }
  }
  const distance = Math.hypot(dx, dy);
  if (!distance) { avatar.step = 0; return; }
  const move = Math.min(distance, elapsed * .18);
  avatar.x = Math.max(24, Math.min(808, avatar.x + dx / distance * move));
  avatar.y = Math.max(200, Math.min(360, avatar.y + dy / distance * move));
  if (dx) avatar.facing = Math.sign(dx);
  avatar.step += elapsed;
}

function sprite(ctx, x, y, shirt, hair, step, facing) {
  x = Math.round(x); y = Math.round(y);
  const stride = step ? Math.floor(step / 95) % 2 * 3 : 0;
  function rect(left, top, width, height, color) {
    ctx.fillStyle = color; ctx.fillRect(x + left, y + top, width, height);
  }
  rect(-10, 1, 20, 4, "#0003");
  rect(-7, -3 - stride, 5, 5, "#343a42"); rect(2, -3 + stride, 5, 5, "#343a42");
  rect(-7, -14, 14, 12, shirt); rect(-10, -13, 3, 8, "#e8a772"); rect(7, -13, 3, 8, "#e8a772");
  rect(-7, -25, 14, 12, "#f3bf86"); rect(-9, -27, 18, 5, hair);
  rect(-8, -24, 4, 7, hair); rect(facing > 0 ? 3 : -4, -20, 2, 3, "#28292b");
}

function paintTown(ctx) {
  function box(x,y,w,h,color) { ctx.fillStyle=color; ctx.fillRect(x,y,w,h); }
  function label(text,x,y,color="#293d35") { ctx.fillStyle=color; ctx.font="bold 14px monospace"; ctx.textAlign="center"; ctx.fillText(text,x,y); }
  box(0,0,832,480,"#73934e");
  for (let y=0; y<480; y+=16) for (let x=0; x<832; x+=16) {
    const n=((x*17+y*31)^((x+37)*(y+19)))&15;
    if (n<7) box(x+4,y+8,5,2,n<3?"#668449":"#829f58");
  }
  box(0,187,832,48,"#d8c29a"); box(0,308,832,50,"#d8c29a");
  box(0,235,832,73,"#566764"); box(0,239,832,4,"#84918a"); box(0,304,832,4,"#3c514f");
  for(let x=16;x<832;x+=68)box(x,271,33,3,"#c6ba77");
  for(const x of [190,527,750]) for(let y=243;y<302;y+=12)box(x,y,31,5,"#d8dcc5");
  for(let x=0;x<832;x+=24){box(x,230,20,2,"#ae9977");box(x,309,20,2,"#ae9977");}
  for (const [x,y] of [[26,97],[185,119],[396,107],[594,132],[801,112],[35,385],[229,412],[481,396],[529,431],[775,403],[804,370],[347,47],[549,52],[716,45],[137,48]]) {
    box(x-13,y+18,39,8,"#52783f"); box(x+4,y+3,7,24,"#7b573c");
    box(x-9,y-5,34,22,"#3e6943");box(x-4,y-13,26,27,"#4f7b48");box(x+1,y-14,15,9,"#629454");
  }
  for (const place of townPlaces) {
    const [x,y,w,h]=place.box;
    if(place.id==="garden"){
      box(x+5,y+5,w,h,"#587543");box(x,y,w,h,"#bc9664");
      for(let row=0;row<3;row++){
        box(x+8,y+8+row*17,w-16,13,"#76513c");
        for(let col=0;col<8;col++){box(x+15+col*15,y+13+row*17,4,5,"#5c9d53");box(x+12+col*15,y+12+row*17,5,2,"#89b562");}
      }
      label(place.label,x+w/2,y+h+17,"#233b29");
      continue;
    }
    box(x+7,y+8,w,h,"#4d68488a"); box(x,y+16,w,h-16,place.color);
    box(x-5,y,w+10,22,place.roof);box(x-3,y+21,w+6,5,"#413c39");
    box(x+12,y+32,w-24,16,"#f3e1ae");
    label(place.label,x+w/2,y+44);
    if(y<200){
      box(x+12,y+58,25,21,"#486966");box(x+15,y+61,19,14,"#a0c3b5");
      box(x+w-37,y+58,25,21,"#486966");box(x+w-34,y+61,19,14,"#a0c3b5");
      box(x+w/2-9,y+55,18,h-55,"#576258");box(x+w/2+4,y+72,2,4,"#e0c083");
    } else {
      box(x+9,y+50,w-18,8,"#f5dfa5");
      for(let a=x+11;a<x+w-17;a+=13)box(a,y+50,6,8,place.roof);
    }
  }
  label("MAIN STREET",415,293,"#a7b5a7");
}

startGame();
