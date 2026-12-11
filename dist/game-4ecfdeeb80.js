"use strict";

function preventArtworkMenu(event){
  if(event.target.closest?.("img, svg, canvas, picture, button:has(img, svg, canvas)"))event.preventDefault();
}
document.addEventListener("contextmenu",preventArtworkMenu);
document.addEventListener("dragstart",preventArtworkMenu);

const businesses = {
  lemonade: { name: "Lemonade stand", icon: "🍋", unit: "cups", model: "batch", setup: 2400, fixed: 200, cost: 45, batch: 30, demand: 25, prices: [150, 200, 250, 300], standard: 200, sensitivity: 8, description: "Mix, cups and ice. Leftovers spoil at closing." },
  bike: { name: "Bike wash", icon: "🚲", unit: "washes", model: "service", setup: 3800, fixed: 800, cost: 100, batch: 12, demand: 9, prices: [500, 600, 700, 800], standard: 600, sensitivity: 2, description: "Soap and water used per wash. You pay for supplies as you use them." },
  crafts: { name: "Craft booth", icon: "🧵", unit: "bracelets", model: "inventory", setup: 3000, fixed: 200, cost: 150, batch: 18, demand: 14, prices: [350, 450, 550, 650], standard: 450, sensitivity: 3, description: "Cord and beads. Unsold bracelets carry over." },
  cookies: { get name(){return cookieBusinessName(state.premises?.cookies);}, icon: "🍪", unit: "cookies", model: "batch", setup: 7800, fixed: 200, cost: 64, batch: 28, demand: 21, prices: [150, 200, 250, 300], standard: 250, sensitivity: 7, description: "Baking trays, ingredients and bags. Unsold cookies are written off at closing." },
  dogs: { name: "Dog walking", icon: "🐕", unit: "walks", model: "service", setup: 1800, fixed: 400, cost: 120, batch: 4, demand: 3, prices: [1200, 1600, 2000, 2400], standard: 1600, sensitivity: .27, timeDivisor: 4, description: "Walks take 30 minutes. After Pip’s park day, pickups and returns leave time for three walks. Use waste bags and treats on each walk." },
  plants: { name: "Plant stall", icon: "🪴", unit: "plants", model: "inventory", setup: 3500, fixed: 800, cost: 255, batch: 12, demand: 8, prices: [500, 650, 800, 950], standard: 650, sensitivity: 1.3, description: "Buy small herb plants, pots and soil. Keep unsold plants for next time." },
  yard: { name: "Yard cleanup", icon: "🍂", unit: "jobs", model: "service", setup: 5500, fixed: 600, cost: 275, batch: 3, demand: 2, prices: [1800, 2400, 3000, 3600], standard: 2400, sensitivity: .17, timeDivisor: 4, description: "Rake or sweep small yards in 40-minute jobs. Two separate yards fit a shift. Neighbor bookings can add a third yard." },
  car: { name: "Car wash", icon: "🚗", unit: "washes", model: "service", setup: 65000, fixed: 950, cost: 160, batch: 6, demand: 5, prices: [900, 1200, 1500, 1800], standard: 1200, sensitivity: .35, timeDivisor: 2, description: "Buy a wash machine once. Run a hands-on shift or switch on automatic washes. Both use soap and water per car." },
  shoes: { name: "Sneaker cleaning", icon: "👟", unit: "pairs", model: "service", setup: 2900, fixed: 550, cost: 130, batch: 8, demand: 6, prices: [700, 900, 1100, 1300], standard: 900, sensitivity: .55, timeDivisor: 2, description: "Clean sneakers indoors. Buy a brush kit once and pay for cleaner as you use it." },
  web: { name: "Website studio", icon: "💻", unit: "site updates", model: "service", tech: true, setup: 18500, fixed: 750, cost: 200, batch: 4, demand: 3, prices: [1200, 1600, 2000, 2400], standard: 1600, sensitivity: .25, timeDivisor: 4, description: "Use your studio laptop. Pay for web tools, then update photos, menus and pages for local shops." },
  design: { name: "Graphic design", icon: "🎨", unit: "designs", model: "service", tech: true, setup: 9800, fixed: 650, cost: 175, batch: 4, demand: 3, prices: [1000, 1400, 1800, 2200], standard: 1400, sensitivity: .25, timeDivisor: 4, description: "Buy starter templates and create flyers, signs and social posts. Pay for design assets as you use them." },
  devices: { name: "Device setup", icon: "📱", unit: "device setups", model: "service", tech: true, setup: 8500, fixed: 450, cost: 250, batch: 4, demand: 3, prices: [1200, 1600, 2000, 2400], standard: 1600, sensitivity: .25, timeDivisor: 4, description: "Set up devices, printers and apps for customers. Buy a basic toolkit and pay for supplies per job." },
};

function cookieBusinessName(level=1){
  return level===1?"Home Cookie Bakery":"Fern & Flour Bakery";
}
function receiptBusinessName(row){
  if(row.id==="cookies")return row.bakeryTier?cookieBusinessName(row.bakeryTier):"Cookie bakery";
  return businesses[row.id].name;
}
const dailyFeeNames={lemonade:"Water and cleanup",bike:"Wash station rental",crafts:"Worktable supplies",cookies:"Kitchen utilities",dogs:"Route booking fee",plants:"Market stall rental",yard:"Tool transport",car:"Wash bay rental",shoes:"Cleaning bench rental",web:"Studio access",design:"Design studio access",devices:"Repair bench rental"};
const websiteFee=10000;
// Keep the original three indices stable for saved contracts. Append new clients.
const websiteClients = [
  ["Fern & Flour Bakery", "cookies", "cookie box", 6, "Reserve a box"],
  ["Cedar Lane Books", "study", "book club ticket", 4, "Book a seat"],
  ["Main Street Bikes", "bike", "bike tune-up", 12, "Book a repair"],
  ["Sunbeam Lemon Cart", "lemonade", "lemonade pitcher", 8, "Reserve a pitcher"],
  ["Trailhead Cycle Wash", "bike", "cycle wash", 6, "Book a wash"],
  ["Buttonwood Makers’ Tent", "crafts", "bracelet kit", 5, "Order a kit"],
  ["Willow Creek Dog Park", "dogs", "dog walk", 16, "Book a walk"],
  ["Glassleaf Greenhouse", "plants", "herb planter", 7, "Reserve a plant"],
  ["Maple Lane Backyard", "yard", "yard cleanup", 24, "Schedule cleanup"],
  ["Splash Alley Car Wash", "car", "car wash", 12, "Book a wash"],
  ["Fresh Steps Sneaker Shop", "shoes", "sneaker cleaning", 15, "Book a cleaning"],
  ["Pixel Loft Web Studio", "web", "website consultation", 20, "Book a meeting"],
  ["Ink House Print Studio", "design", "poster print", 10, "Order a print"],
  ["Circuit Bench Repair Lab", "devices", "device setup", 18, "Book a setup"],
  ["Main Street Bank", "bank", "savings workshop seat", 0, "Save a seat"],
  ["The Grocer", "grocer", "produce box", 9, "Order a box"],
  ["Community garden", "garden", "garden plot", 8, "Reserve a plot"],
  ["Town shuttle", "workshop", "shuttle pass", 2, "Reserve a ride"],
  ["Market Lane", "marketlane", "market stall", 10, "Book a stall"],
  ["Main Street", "mainstreet", "walking tour", 4, "Join the tour"],
  ["Workshop Row", "workshoprow", "maker class", 8, "Book a class"],
  ["Starter apartment", "apartment", "welcome tour", 0, "Join the tour"],
  ["Private studio", "apartment", "studio viewing", 0, "Book a viewing"],
  ["Two-bedroom apartment", "apartment", "open house visit", 0, "Book a visit"],
  ["Garden house", "sunroom", "garden tour", 3, "Join the tour"],
  ["Study", "study", "study session", 2, "Reserve a desk"],
  ["Sunroom", "sunroom", "plant workshop", 5, "Book a place"],
  ["Home Lemonade Stand","lemonade","lemonade party pack",8,"Reserve a pack"],
  ["Home Bracelet Business","crafts","custom bracelet",6,"Order a bracelet"],
  ["Home Cookie Bakery", "cookies", "cookie sampler", 5, "Order a sampler"],
].map(([name,scene,item,price,action],index)=>({
  name,scene,item,price,action,
  task:"Build a booking page for this offer: "+item+". Connect the form and test a reservation.",
  units:[3,2,4][index%3],budget:websiteFee
}));
const clientProjects = {
  web: websiteClients,
  design: [
    { name: "Main Street Bikes", task: "Make a window sign, a flyer and two social graphics for a helmet sale.", units: 4, budget: 7400 },
    { name: "Fern & Flour Bakery", task: "Design a new menu board and a matching promo graphic.", units: 2, budget: 3800 },
    { name: "Cedar Lane Books", task: "Design a poster and two social graphics for a weekend book fair.", units: 3, budget: 5500 },
  ],
  devices: [
    { name: "Cedar Lane Books", task: "Set up a checkout tablet and connect a label printer.", units: 2, budget: 3900 },
    { name: "Main Street Bikes", task: "Set up four shop tablets for repair intake at the counter.", units: 4, budget: 8300 },
    { name: "Fern & Flour Bakery", task: "Set up a timer tablet, a label printer and a display for order pickup.", units: 3, budget: 6300 },
  ],
};

const stocks = {
  PIX: { name: "Pixel Pets", price: 2480, description: "Video games · Moves with launches and reviews." },
  TRL: { name: "Trail Bikes", price: 3650, description: "Outdoor gear · Moves with demand for bikes." },
  SUN: { name: "SunGrid Energy", price: 1835, description: "Solar equipment · Moves with orders and costs." },
  MKT: { name: "Market Basket Fund", price: 5240, description: "Tracks a basket of companies across several industries." },
};

const events = [
  { title: "Sunny days bring a crowd", detail: "More people go outside. Bike shops also report strong orders.", demand: { lemonade: 10, bike: 3, crafts: 2, cookies: 2, dogs: 1, plants: 3, yard: 1, car: 2 }, market: [-.01, .06, .02, .012] },
  { title: "A storm cuts foot traffic", detail: "Outdoor jobs slow down, but muddy shoes need cleaning. Pixel Pets reports higher digital sales.", demand: { lemonade: -12, bike: -4, crafts: -5, cookies: -7, dogs: -2, plants: -4, yard: -2, car: -4, shoes: 3, web: 1 }, market: [.05, -.045, -.025, -.012] },
  { title: "School fair packs Main Street", detail: "Families buy snacks and crafts, and local shops order posters for the fair.", demand: { lemonade: 9, crafts: 7, cookies: 12, plants: 2, car: -1, shoes: 2, design: 2 }, market: [.012, .008, .003, .006] },
  { title: "Rising costs squeeze budgets", detail: "Shoppers cut back and companies report higher costs.", demand: { lemonade: -6, bike: -2, crafts: -4, cookies: -5, dogs: -1, plants: -3, yard: -1, car: -2, shoes: -2, web: -1, design: -1, devices: -1 }, market: [-.04, -.05, -.085, -.038] },
  { title: "A big game gets bad reviews", detail: "Pixel Pets drops after its new release disappoints players.", demand: { lemonade: 2, crafts: -1, cookies: 1 }, market: [-.10, .011, .022, -.008] },
  { title: "The city opens a new bike trail", detail: "The trail brings more bikes to wash and more dogs out for walks.", demand: { lemonade: 2, bike: 5, cookies: 2, dogs: 2, shoes: 2 }, market: [-.023, .082, .015, .016] },
  { title: "Solar orders grow", detail: "SunGrid wins a large order. Local shopping stays steady.", demand: { crafts: 1, plants: 1 }, market: [.023, -.006, .076, .018] },
  { title: "Neighborhood market draws families", detail: "Local spending picks up. Some vendors need help setting up checkout devices.", demand: { lemonade: 5, bike: 2, crafts: 4, cookies: 7, dogs: 1, plants: 5, yard: 1, car: 1, shoes: 2, devices: 2 }, market: [.045, .029, .031, .025] },
];
const START = 25000;
const FIRST_GOAL = 40000;
const GOAL_STEP = 20000;
const LOG_DAYS = 52;
const RESERVE = 5000;
const PAYCHECK = 10500;
const HOUSING = 3000;
const UTILITIES = 900;
const DESK = 4500;
const HIRE_SHIFTS = 3;
const HIRE_CASH = 10000;
const HOURLY_WAGE = 1800;
const SHIFT_HOURS = 2;
const WORKER_PAY = HOURLY_WAGE * SHIFT_HOURS;
const meals = {
  cook: { name: "Cook at home", cost: 5600, extra: 0, detail: "Oats, fruit, rice, beans, chicken and vegetables." },
  quick: { name: "Quick groceries", cost: 6400, extra: 2, detail: "Groceries plus shortcuts like frozen vegetables and a rotisserie chicken." },
  takeout: { name: "Groceries + takeout", cost: 7400, extra: 4, detail: "Groceries for most meals and one takeout dinner." },
};

const KEY = "main-street-money-v7";
const money = cents => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const signed = cents => cents > 0 ? "+" + money(cents) : money(cents);
const byId = id => document.getElementById(id);
const emptyStocks = () => Object.fromEntries(Object.keys(stocks).map(symbol => [symbol, 0]));

function shuffledEvents(previousId) {
  const deck = events.map((_, index) => index);
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  if (deck[0] === previousId) {
    const other = 1 + Math.floor(Math.random() * (deck.length - 1));
    [deck[0], deck[other]] = [deck[other], deck[0]];
  }
  return deck;
}

function emptyTotals() {
  return { profit: 0, wages: 0, market: 0, household: 0 };
}

// A single breakdown drives receipts, comparisons and lifetime totals.
function businessFinance(r){
  const costs=r.sales-r.profit;
  const startup=(r.equipment??0)+(r.license??0);
  return {sales:r.sales,profit:r.profit,costs,startup,daily:r.equipment==null?0:costs-startup,
    unspecified:r.equipment==null?costs:0,wages:r.wages??0,cashChange:r.cashChange??r.profit};
}
function dailyFinance(entry){
  const totals={sales:0,profit:0,costs:0,startup:0,daily:0,unspecified:0,wages:0,cashChange:0};
  for(const r of entry.businesses??[]){
    const f=businessFinance(r);
    for(const key of Object.keys(totals))totals[key]+=f[key];
  }
  return totals;
}
function addDayToTotals(totals, entry) {
  const daily=dailyFinance(entry);
  totals.profit+=daily.profit;
  totals.wages+=daily.wages;
  totals.market += entry.portfolioMove;
  totals.household += entry.home.net;
  return totals;
}

// Persist project expenses across days, including days with no client payment.
function websiteProjectSummary(current){
  const job=state.siteJob;
  let prior=job?.accounting;
  if(!prior){
    const rows=[];
    for(const entry of state.log){
      if(job?.startedDay && entry.day<job.startedDay)break;
      const r=entry.businesses?.find(r=>r.id==="web" && r.client);
      if(!r)continue;
      if(r.sales>0 || r.client!==clientFor("web").name)break;
      rows.push(r);
    }
    const f=dailyFinance({businesses:rows});
    prior={sales:f.sales,costs:f.costs,startup:f.startup,shifts:rows.length};
  }
  const f=businessFinance(current);
  const result={sales:prior.sales+f.sales,costs:prior.costs+f.costs,startup:prior.startup+f.startup,shifts:prior.shifts+1};
  return {...result,profit:result.sales-result.costs,complete:!!job?.delivered,
    partial:!!prior.partial || (!job?.startedDay && !job?.accounting && (job?.stage??0)>prior.shifts)};
}
function projectReceipt(r){
  const p=r.projectSummary;
  if(!p)return "";
  return '<section class="project-receipt"><h3>Website project · '+(p.complete?'complete':'in progress')+'</h3><p>'+p.shifts+' shifts recorded'+(p.partial?' · Older shift costs are missing from this save.':'')+'.</p><dl>'+receiptRow('Client payments so far',p.sales)+receiptRow('Startup equipment',-p.startup)+receiptRow('Running costs across shifts',-(p.costs-p.startup))+receiptRow(p.complete?'Whole-project profit / loss':'Project result so far',p.profit,'receipt-total')+'</dl><p>These costs are already included in the daily receipts. '+(p.complete?'The launch-day payment is not all profit.':'Your client pays at launch.')+'</p></section>';
}

function newRun() {
  const deck = shuffledEvents();
  const sunny = deck.indexOf(0);
  [deck[0], deck[sunny]] = [deck[sunny], deck[0]];
  return {workExperience:{},
    tutorial:"pending", foodToday:"packed", day: 1, cash: START, prices: Object.fromEntries(Object.entries(stocks).map(([symbol, stock]) => [symbol, stock.price])),
    shares: emptyStocks(), averageCost: emptyStocks(), changes: emptyStocks(), opened: {}, inventory: {}, plans: {}, deck, log: [], trades: [],
    meal: "cook", desk: false, deskToday: 0, billsOwed: 0,
    goal: FIRST_GOAL, goalsReached: 0, totals: emptyTotals(), clientsServed: {},
    work: {}, ownerShifts: 0, garden: null, townActions: [], snackToday: false,
  };
}

function restoreBakeryShape(saved) {
  if(saved.day!==2 && saved.lastBakeryOrder?.shape)return;
  const plans=[saved.jobsToday?.cookies,saved.plans?.cookies];
  for(const p of plans){
    if(!p || !(p.bakeryOrders || p.birthdayOrder))continue;
    const shape=p.cookieShape || (saved.day===2?"round":p.bakeryOrders?.shape??p.legacyCutterShape??"star");
    if(p.bakeryOrders)p.bakeryOrders.shape=shape;
    else p.legacyCutterShape=shape;
    saved.lastBakeryOrder={...saved.lastBakeryOrder,shape};
  }
}
// Day one's four picnic orders are 3, 2, 4 and 1 cups. The employer covers spills.
function prepareFirstLemonadeShift(run){
  const shift=run.jobsToday?.lemonade;
  if(run.day!==1 || !shift?.till || shift.done)return;
  shift.till.target=10;
  shift.batch=20;
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem("main-street-money-v6") ?? localStorage.getItem("main-street-money-v5") ?? localStorage.getItem("main-street-money-v4") ?? localStorage.getItem("main-street-money-v3") ?? localStorage.getItem("main-street-money-v2"));
    if (saved?.deck?.length !== events.length) return newRun();
    if (Number.isSafeInteger(saved.day) && saved.day > 0) {restoreBakeryShape(saved);prepareFirstLemonadeShift(saved);
      if(!saved.workExperience){
        saved.workExperience={};
        const past=[...Object.values(saved.lastShopShift??{}),...(saved.log??[]).flatMap(day=>day.businesses??[])];
        for(const row of past)if(row.sold>0 && !row.autoFee && (row.wages===0 || row.helper))saved.workExperience[row.id]=true;
      }
      return saved;}
    if (!Number.isSafeInteger(saved.week) || saved.week < 1) return newRun();
    const history = saved.log.map(entry => ({
      ...entry, day: entry.week, legacy: true,
      businesses: entry.businesses ?? (entry.business ? [{ ...entry.business, wages: 0 }] : []),
    }));
    return {
      ...newRun(),
      cash: saved.cash, prices: saved.prices, shares: saved.shares, averageCost:saved.averageCost, changes: saved.changes,
      opened: saved.opened, inventory: saved.inventory ?? { crafts: saved.carry ?? 0 },
      meal: saved.meal, desk: saved.desk, billsOwed: saved.billsOwed,
      log: history, goal: saved.goal ?? FIRST_GOAL, goalsReached: saved.goalsReached ?? 0,
      totals: saved.totals ?? history.reduce(addDayToTotals, emptyTotals()),
      clientsServed: saved.clientsServed ?? {},
    };
  } catch {}
  return newRun();
}

function recoverAverageCosts(saved){
  const trades=[...(saved.log??[])].reverse().flatMap(entry=>entry.trades??[]).concat(saved.trades??[]);
  const averages={};
  for(const symbol of Object.keys(stocks)){
    const history=[];
    for(const line of trades){
      const match=/^(Bought|Sold) (\d+) shares? of (\w+) at \$([\d,.]+)$/.exec(line);
      if(match && match[3]===symbol)history.push({buy:match[1]==="Bought",quantity:Number(match[2]),cost:Math.round(Number(match[4].replaceAll(",",""))*100)});
    }
    let qty=saved.shares[symbol]-history.reduce((n,t)=>n+(t.buy?t.quantity:-t.quantity),0);
    let avg=qty===0?0:null;
    for(const trade of history){
      if(trade.buy && avg!==null)avg=(avg*qty+trade.cost*trade.quantity)/(qty+trade.quantity);
      qty+=trade.buy?trade.quantity:-trade.quantity;
      if(qty===0)avg=0;
    }
    averages[symbol]=avg;
  }
  return averages;
}
let state = load();
state.averageCost??=recoverAverageCosts(state);
// Keep owner shifts that were already booked in older saves.
if (!state.foodToday && Object.values(state.plans).some(plan=>plan.staff==="owner")) state.foodToday="cooked";
function recordPrices() {
  state.priceHistory ??= [];
  if (state.priceHistory.at(-1)?.day !== state.day) {
    state.priceHistory.push({day:state.day, prices:{...state.prices}});
    state.priceHistory = state.priceHistory.slice(-90);
  }
}
recordPrices();
let tab = "town";
let selected = Object.keys(state.plans)[0] || "lemonade";
let price = state.plans[selected]?.price ?? businesses[selected].standard;
let staff = state.plans[selected]?.staff ?? "owner";
let useClient = state.plans[selected]?.client ?? false;
let shopFilter = "all";
let toastTimer;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}

function clientFor(id) {
  const offers = clientProjects[id];
  const offer=offers?.[id==="web" && state.siteJob ? state.siteJob.client : (state.day - 1) % offers.length];
  if(id!=="web")return offer;
  const returning=state.websiteCustomers?.[offer.name] || state.log.some(e=>e.businesses?.some(b=>b.id==="web" && b.client===offer.name && b.sold>0));
  const budget=state.siteJob?(state.siteJob.fee??websiteFee):(returning?15000:websiteFee);
  return {...offer,budget};
}

function estimate(id, unitPrice, staffing, meal = state.meal, client = false) {
  const business = businesses[id];
  const setup = state.opened[id] ? 0 : state.plans[id] ? bookingFee(id)-business.fixed : business.setup;
  const existing = state.inventory[id] ?? 0;
  let capacity=state.plans[id]?.batch ?? (business.batch*(premises[id] && tier(id)>1?2:1));
  if(id==="dogs" && state.day>1)capacity=3;
  if(id==="yard" && !(events[forecastEvent(state.day)].demand.yard>0))capacity=2;
  const newUnits = client ? clientFor(id).units : Math.max(0, capacity - existing);
  const reuse=id==="web" && client && (state.siteJob?.assetsPaid || state.siteJob?.stage>0);
  const supplies=reuse?(state.plans.web?.materialSpend??0):newUnits*business.cost+(state.plans[id]?.replacementSpend??0);
  const demand = Math.round((premises[id]?(tier(id)===1?Math.ceil(business.demand*.55):business.demand+8):business.demand) - (unitPrice - business.standard) / 100 * business.sensitivity);
  const autoFee=id==="car" && staffing==="machine"?800:0;
  const wages = staffing === "worker" || state.plans[id]?.helper ? WORKER_PAY : 0;
  const projectFee=id==="web" && client ? (state.plans.web?.client && state.plans.web.till?.sold ? state.plans.web.till.last?.amount??websiteFee : clientFor("web").budget) : 0;
  return { autoFee,projectFee, setup, existing, newUnits, supplies, demand, capacity, wages, total: setup + business.fixed + supplies + wages + autoFee };
}

function bookingFee(id) {
  const oldKit={cookies:2200,web:4500,design:3200,devices:2800,car:4800};
  return businesses[id].fixed + (state.opened[id] ? 0 : (state.plans[id] && oldKit[id]) || businesses[id].setup);
}

let bookingEffect;
function bookShift(id, choices) {
  if(blockedStartup(id) || (choices.staff==="machine" && (id!=="car" || !state.opened.car)))return;
  const previous = state.plans[id];
  if(id==="web" && choices.client){
    if(choices.staff!=="owner")return;
    state.siteJob??={client:(state.day-1)%clientProjects.web.length,stage:0,startedDay:state.day,fee:clientFor("web").budget};
    choices={...choices,siteStage:state.siteJob.stage};
  }
  const paid = bookingFee(id);
  const charge = paid - (previous?.paid ?? 0);
  state.cash -= charge;
  state.plans[id] = { ...(previous?.staff === choices.staff ? previous : {}), ...choices, paid };
  if (charge > 0) bookingEffect = { amount: charge, start: Date.now() };
  save();
}

function businessOutcome(business, plan, unitPrice, sold, usedSupplies=0) {
  const sales = sold && plan.projectFee ? plan.projectFee : unitPrice * sold;
  const unitCosts = sold * business.cost;
  const supplySpend = plan.projectFee ? usedSupplies : business.model === "service" ? Math.max(unitCosts,usedSupplies) : plan.supplies;
  const fixedSpend = plan.setup + business.fixed + plan.wages + (plan.autoFee??0);
  const spend = fixedSpend + supplySpend;
  const leftover = business.model === "service" ? 0 : plan.existing + plan.newUnits - sold;
  const profit = sales - fixedSpend - (business.model === "inventory" ? unitCosts : supplySpend);
  return { sold, sales, spend, profit, cashChange: sales - spend, wages: plan.wages, leftover };
}

function holdings() {
  return Object.keys(stocks).reduce((total, symbol) => total + state.shares[symbol] * state.prices[symbol], 0);
}

const basics = (meal = state.meal) => housingBill().rent + housingBill().power + meals[meal].cost;
const homeReserve = (meal = state.meal) => Math.max(0, basics(meal) + state.billsOwed - PAYCHECK)+dailyRent()+businessDue();
const reserved = (meal = state.meal, except) => Object.entries(state.plans).reduce((total, [id, plan]) => id === except ? total : total + estimate(id, plan.price, plan.staff, meal, plan.client).total - (plan.paid ?? 0), 0);
const ownerLimit = () => (state.foodToday==="delivered" || state.foodToday==="packed") ? 2 : state.foodToday==="cooked" ? 1 : 0;
const ownerCount = except => careerSlots()+Object.entries(state.plans).filter(([id,p])=>id!==except && p.staff==="owner").length;
const ownerBusy = id => ownerCount(id)>=ownerLimit();
const shiftStatus = () => ownerLimit() ? ownerCount()+" of "+ownerLimit()+" personal shifts booked today." : "Eat at home before booking your first shift.";
const spendable = () => Math.max(0, state.cash - reserved() - homeReserve());
const worth = () => state.cash + businessAssets() + (state.savings??0) + holdings() - businessDue() - state.billsOwed - (state.expense && !state.expense.paid ? state.expense.cost : 0);
const payday = () => state.day % 7 === 0;
const canHire = () => state.ownerShifts >= HIRE_SHIFTS && state.cash >= HIRE_CASH;
const shiftReady = (id, plan) => plan.staff === "machine" || plan.staff === "worker" || (state.work[id] ?? 0) >= 3;

function closeDay(packLunch=false) {
  const packed=packLunch===true && !state.nightStudy && !state.bedtimeScene;
  if(packed)state.townActions.push({label:"Prepared tomorrow’s meals",amount:0});
  pendingSleepSound=true;
  state.bedtimeScene={day:state.day,weather:weatherFor(state.day).name,light:daylightProgress(),track:scoreRequest||sessionFor(musicLocation()),ambient:ambience?.kind??null};
  // Settle actual costs even if a saved estimate exceeds the wallet.
  const slot = (state.day - 1) % events.length;

  const eventId = state.deck[slot];
  const event = events[eventId];
  const surprise = state.expense ? {...state.expense} : null;
  const cashBeforeClose = state.cash;
  const income = payday() ? PAYCHECK : 0;
  const weeklyCosts = payday() ? basics() : 0;
  const townChange = state.townActions.reduce((sum, action) => sum + action.amount, 0);
  const billedHousing=housingBill();
  accrueHousing();
  const home = { housing:billedHousing,meal: state.meal, surprise, desk: state.deskToday, income, weeklyCosts, net: income - weeklyCosts - (surprise?.cost ?? 0) - state.deskToday + townChange };
  const shifts = Object.entries(state.plans);
  const missed = shifts.filter(([id, plan]) => !plan.till && !shiftReady(id, plan)).map(([id]) => businesses[id].name);
  for (const [id, plan] of shifts) {
    if (!plan.till && !shiftReady(id, plan)) state.cash += plan.paid ?? 0;
  }
  const businessResults = shifts.filter(([id, plan]) => plan.till || shiftReady(id, plan)).map(([id, { price: unitPrice, staff: staffing, client, till }]) => {
    const business = businesses[id];
    const project = client ? clientFor(id) : null;
    const plan = estimate(id, unitPrice, staffing, state.meal, client);
    const sold = till?.sold ?? dayDemand(id,unitPrice,client);
    const result = businessOutcome(business, plan, unitPrice, sold,state.plans[id].materialSpend);
    if(id==="cookies" || id==="lemonade"){
      result.gifts=till?.gifts??0;result.short=till?.short??0;
      result.waste=state.plans[id].waste??0;result.leftover=Math.max(0,result.leftover-result.waste-result.gifts);
      if(state.plans[id].burnedCookies){result.waste+=state.plans[id].burnedCookies;result.replacementSpend=state.plans[id].replacementSpend;}
      result.demand=requestedUnits(id,unitPrice,client);
      if(result.leftover===0)result.extraWanted=Math.max(0,result.demand-sold-result.short);
    }
    if (business.model === "inventory") state.inventory[id] = result.leftover;
    state.cash += (state.plans[id].paid ?? 0) + result.cashChange - (till ? result.sales : 0);
    state.opened[id] = true;
    if (staffing === "owner" && !state.plans[id].endedEarly && shiftReady(id,state.plans[id]) && sold>0){state.ownerShifts+=1;(state.workExperience??={})[id]=true;}
    if (project && sold===project.units) state.clientsServed[project.name] = (state.clientsServed[project.name] ?? 0) + 1;
    const row={ id, ...result, unitPrice, weather:weatherFor(state.day).name, operatingFee:business.fixed,autoFee:plan.autoFee, prepaid:state.plans[id].paid??0, helper:!!state.plans[id].helper, client: project?.name, equipment:plan.setup };
    if(id==="web" && state.plans[id].siteStage!=null){
      row.projectSummary=websiteProjectSummary(row);
      state.siteJob.accounting={...row.projectSummary};
    }
    return row;
  });
  for(const [id,cost] of Object.entries(state.kitsToday??{})){
    let row=businessResults.find(r=>r.id===id);
    if(!row){row={id,unitPrice:businesses[id].standard,sold:0,sales:0,spend:0,equipment:0,profit:0,cashChange:0,wages:0,operatingFee:0,leftover:state.inventory[id]??0};businessResults.push(row);}
    row.equipment+=cost;row.profit-=cost;row.cashChange-=cost;row.spend+=cost;
    if(row.projectSummary){row.projectSummary.startup+=cost;row.projectSummary.costs+=cost;row.projectSummary.profit-=cost;state.siteJob.accounting={...row.projectSummary};}
  }
  settlePremises(businessResults);
  for(const row of businessResults)if(row.id==="cookies")row.bakeryTier=tier("cookies");
  delete state.kitsToday;delete state.studyToday;delete state.nightStudy;delete state.jobsToday;
  if(state.siteJob?.delivered){
    (state.websiteCustomers??={})[clientFor("web").name]=true;
    delete state.siteJob;
  }
  delete state.expense;
  const afterBills = state.cash + (surprise?.paid ? surprise.cost : 0) + home.net + home.desk - townChange - state.billsOwed;
  state.cash = Math.max(0, afterBills);
  state.billsOwed = Math.max(0, -afterBills);
  const marketClose=[];
  let portfolioMove = 0;
  Object.keys(stocks).forEach((symbol, index) => {
    const old = state.prices[symbol];
    const result=settleMarket(event,index,old,symbol);
    state.prices[symbol]=result.close;
    if(state.shares[symbol])marketClose.push({symbol,qty:state.shares[symbol],open:old,...result});
    state.changes[symbol] = (state.prices[symbol] - old) / old;
    portfolioMove += (state.prices[symbol] - old) * state.shares[symbol];
  });
  const savingsInterest=creditSavingsInterest();
  const completedGoal = worth() >= state.goal && state.cash >= RESERVE && state.billsOwed === 0 ? state.goal : null;
  if (completedGoal) {
    const reached = 1 + Math.floor((worth() - state.goal) / GOAL_STEP);
    state.goal += reached * GOAL_STEP;
    state.goalsReached += reached;
  }
  const entry = { marketClose,newsId:eventId,savingsInterest,savings:state.savings??0,day: state.day, title: event.title, detail: event.detail, businesses: businessResults, portfolioMove, home, billsOwed: state.billsOwed, trades: state.trades, cashBeforeClose, missed, townActions: state.townActions, cash: state.cash, worth: worth(), completedGoal };
  entry.review=makeMoneyReview(entry);
  addDayToTotals(state.totals, entry);
  state.log.unshift(entry);
  if (state.log.length > LOG_DAYS) state.log.pop();
  state.day += 1;
  deliverShopBill();
  deliverExpense();
  if ((state.day-1)%events.length===0) {state.deck=state.nextDeck??shuffledEvents(state.deck.at(-1));delete state.nextDeck;}
  recordPrices();
  if(packed)state.foodToday="packed";else delete state.foodToday;
  if (weeklyCosts) state.meal="cook";
  delete state.ovenReady;
  state.plans = {};
  staff = "owner";
  useClient = false;
  state.trades = [];
  state.deskToday = 0;
  state.work = {};
  state.townActions = [];
  state.snackToday = false;
  if (state.garden) state.garden.watered = false;
  save();
  resetAvatar(true);
  openTown();
  showDailyReceipt(entry, true);
}

function receiptRow(label, amount, style=""){
  return `<div class="receipt-row ${style}"><dt>${label}</dt><dd>${money(amount || 0)}</dd></div>`;
}

function makeMoneyReview(entry){
  // Keep the last shift for each shop even after the old receipt leaves the log.
  if(!state.lastShopShift){
    state.lastShopShift={};
    for(const old of [...state.log].reverse()){
      for(const shift of old.businesses??[])state.lastShopShift[shift.id]={...shift,day:old.day};
    }
  }
  for(const shift of entry.businesses)state.lastShopShift[shift.id]={...shift,day:entry.day};
  const recent=Object.values(state.lastShopShift).sort((a,b)=>b.day-a.day);
  const questions=[];
  if(recent.length>=2){
    const a=recent[0],b=recent[1];
    const name=r=>receiptBusinessName(r)+" (day "+r.day+")";
    const cost=r=>businessFinance(r).costs;
    const facts=r=>name(r)+" had "+money(r.sales)+" in sales and "+money(cost(r))+" in costs.";
    const winner=a.profit>=b.profit?a:b,other=winner===a?b:a;
    const tied=a.profit===b.profit;
    questions.push({topic:"Compare your businesses",prompt:"Compare these shops’ latest shifts. "+facts(a)+" "+facts(b)+" Which shift finished ahead?",
      options:[name(a),name(b),"They tied"],correct:tied?2:winner===a?0:1,
      hint:"Subtract each shop’s costs from its sales.",
      why:name(a)+" finished at "+signed(a.profit)+" and "+name(b)+" at "+signed(b.profit)+"."});
    const salesDiff=winner.sales-other.sales,costDiff=cost(winner)-cost(other);
    const reason=tied?"Both had the same amount left after costs.":salesDiff<=0?"It spent enough less to come out ahead.":costDiff>=0?"Its extra sales outweighed any extra costs.":"It earned more in sales and spent less.";
    questions.push({topic:"Explain the result",prompt:tied?"How could you check why these shifts tied?":"Why did "+name(winner)+" finish ahead of "+name(other)+"?",
      options:[reason,"Only the amount sold matters.","The money in your personal wallet decides."],correct:0,
      hint:facts(winner)+" "+facts(other),
      why:facts(winner)+" "+facts(other)+" The difference in profit was "+money(winner.profit-other.profit)+"."});
  }
  if(entry.marketClose?.length){
    const r=entry.marketClose[entry.day%entry.marketClose.length],move=(r.close-r.open)*r.qty;
    questions.push({topic:"Yesterday’s headline and your shares",prompt:r.symbol+" went from "+money(r.open)+" to "+money(r.close)+". You held "+r.qty+" shares. How did their total value change?",options:["Gained "+money(Math.abs(move)),"Lost "+money(Math.abs(move)),"Stayed the same"],correct:move>0?0:move<0?1:2,hint:"Compare the two prices and multiply the difference by your shares.",why:"The value changed by "+signed(move)+". You still own the shares."});
  }
  const held=Object.keys(stocks).filter(k=>state.shares[k]>0);
  if(held.length){
    const known=held.filter(k=>state.averageCost[k]>0);
    const gain=k=>Math.round(state.shares[k]*(state.prices[k]-state.averageCost[k]));
    const describe=k=>k+": "+state.shares[k]+" shares, average cost "+money(state.averageCost[k])+", price now "+money(state.prices[k])+".";
    if(known.length>=2){
      const [a,b]=known.slice().sort((a,b)=>gain(b)-gain(a)).filter((_,i)=>i===0 || i===known.length-1);
      questions.push({topic:"Compare your stocks",prompt:describe(a)+" "+describe(b)+" Which holding is doing better in total dollars since you bought it?",
        options:[a,b,"They tied"],correct:gain(a)===gain(b)?2:0,hint:"For each stock, subtract the average cost from today’s price. Multiply by shares owned.",
        why:a+" is at "+signed(gain(a))+" and "+b+" is at "+signed(gain(b))+". Both the price change and number of shares count."});
    }else if(known.length){
      const k=known[0],g=gain(k);
      questions.push({topic:"Your stock",prompt:describe(k)+" If you sold those shares now, how would you do?",
        options:["Gain money","Lose money","Break even"],correct:g>0?0:g<0?1:2,
        hint:"Compare today’s price with what you paid per share.",why:"Across "+state.shares[k]+" shares, the difference from what you paid is "+signed(g)+"."});
    }else{
      const k=held[entry.day%held.length];
      questions.push({topic:"Your stock",prompt:"Your "+state.shares[k]+" shares of "+k+" are priced at "+money(state.prices[k])+" each. What would tell you if you are ahead?",
        options:["What I paid per share","My savings balance","My last shop’s sales"],correct:0,hint:"Think about the price you bought at.",why:"Compare the current share price with your average purchase price."});
    }
  }
  if(entry.savings>0){
    const interest=entry.savingsInterest,before=entry.savings-interest;
    questions.push({topic:"Your savings",prompt:"Your savings went from "+money(before)+" before interest to "+money(entry.savings)+" after interest. How much did the bank add tonight?",
      options:[...new Set([interest,interest+1,interest+10])].map(money),correct:0,
      hint:"Subtract the first balance from the second.",why:interest?"The bank added "+money(interest)+" to savings. That money can earn interest too.":"No whole cent was added tonight. The bank carries fractions of a cent forward."});
  }
  return questions;
}

function moneyReviewHtml(entry,indices=entry.review?.map((_,i)=>i)??[]){
  if(!entry.review?.length)return "";
  return indices.map(i=>{
    const q=entry.review[i];
    const done=entry.reviewDone?.includes(i);
    const buttons=q.options.map((_,j)=>{
      const choice=(j+entry.day+i)%q.options.length;
      return '<button class="secondary" data-review-pick="'+choice+'">'+q.options[choice]+'</button>';
    }).join("");
    return `<details class="receipt-quiz" ${indices.length===1 && !done?"open":""} data-money-review="${i}" data-day="${entry.day}"><summary>${q.topic}</summary><p>${q.prompt}</p>
      <div class="quiz-answers" ${done?"hidden":""}>${buttons}</div><p class="quiz-feedback" aria-live="polite">${done?"Correct! "+q.why:""}</p></details>`;
  }).join("");
}

function receiptQuestion(entry){
  const shifts=entry.businesses;
  if(!shifts.length)return null;
  const ride=paradeDay(entry.day) && shifts.find(r=>r.id==="bike" && r.sold>0 && r.unitPrice>businesses.bike.cost);
  if(ride){
    const margin=ride.unitPrice-businesses.bike.cost,n=Math.ceil(WORKER_PAY/margin);
    return {prompt:"After the parade, each extra wash at your price leaves "+money(margin)+" after supplies. How many extra washes would cover "+money(WORKER_PAY)+" in wages?",options:[String(n),String(n+2),String(Math.max(0,n-1))],correct:0,hint:"Add up the money left from each wash until it covers the wage.",why:n+" extra washes would leave "+money(n*margin)+" before wages. You washed "+ride.sold+" bikes that day."};
  }
  const choices=[];
  if(shifts.length>=2 && !entry.review?.some(q=>q.topic==="Compare your businesses")){
    const ranked=[...shifts].sort((a,b)=>b.profit-a.profit);
    const first=ranked[0],last=ranked[ranked.length-1];
    const firstName=receiptBusinessName(first),lastName=receiptBusinessName(last);
    const math=r=>receiptBusinessName(r)+" took in "+money(r.sales)+" and had "+money(businessFinance(r).costs)+" in costs, leaving "+signed(r.profit)+".";
    choices.push({
      prompt:"Which of these two businesses finished ahead after costs?",
      options:[firstName,lastName,"They tied"],correct:first.profit===last.profit?2:0,
      hint:"Take costs away from sales for each business. Even a smaller loss finishes ahead of a bigger loss.",
      why:math(first)+" "+math(last)
    });
  }
  const batches=shifts.filter(r=>(r.id==="cookies" || r.id==="lemonade") && Number.isInteger(r.demand));
  if(batches.length){
    const r=batches[entry.day%batches.length],unit=businesses[r.id].unit;
    const made=r.sold+(r.gifts??0)+r.leftover,wanted=r.demand;
    const options=[...new Set([made,wanted,Math.max(0,wanted-4),wanted+4, wanted+8])].slice(0,3);
    choices.push({
      prompt:"You made "+made+" "+unit+". Shoppers wanted "+wanted+". If demand stays the same, how many would cover every order with none left over?",
      options:options.map(n=>n+" "+unit),correct:options.indexOf(wanted),
      hint:"Count what shoppers wanted, including any orders you could not fill.",
      why:wanted<made?"A batch of "+wanted+" would cover every order and use fewer supplies. Leftovers spoil at closing.":wanted>made?"Shoppers wanted "+(wanted-made)+" beyond your batch. That is how many extra you could sell if you had room to make them.":"Your batch matched demand exactly. Check tomorrow’s town news before choosing again."
    });
  }
  if(!choices.length){
    const r=shifts[entry.day%shifts.length],cost=businessFinance(r).costs;
    choices.push({
      prompt:receiptBusinessName(r)+" earned "+money(r.sales)+" in sales and had "+money(cost)+" in costs. How did it do?",
      options:["Made a profit","Took a loss","Broke even"],correct:r.profit>0?0:r.profit<0?1:2,
      hint:"Compare sales with costs. Which number is bigger?",
      why:r.profit>0?"Sales covered every cost and left "+money(r.profit)+" in profit.":r.profit<0?"Costs were "+money(-r.profit)+" higher than sales. That difference is your loss.":"Sales exactly covered the costs."
    });
  }
  return choices[entry.day%choices.length];
}

function receiptQuiz(entry){
  const q=receiptQuestion(entry);
  if(!q)return "";
  const options=q.options.map((_,i)=>{
    const index=(i+entry.day)%q.options.length;
    return '<button type="button" class="secondary" data-quiz-choice="'+index+'">'+q.options[index]+'</button>';
  }).join("");
  return `<section class="receipt-quiz" data-quiz-day="${entry.day}"><h3>Try a receipt challenge</h3><p>${q.prompt}</p>
    ${entry.quizSolved?"":'<div class="quiz-answers">'+options+'</div>'}<p class="quiz-feedback" aria-live="polite">${entry.quizSolved?"Correct! "+q.why:""}</p></section>`;
}

function nightlyLearning(entry){
  const candidates=(entry.review??[]).map((_,i)=>i);
  if(receiptQuestion(entry))candidates.push(-1);
  if(!candidates.length)return "";
  const main=paradeDay(entry.day) && entry.businesses.some(r=>r.id==="bike" && r.sold>0) && candidates.includes(-1)?-1:candidates[(entry.day-1)%candidates.length];
  const render=i=>i===-1?receiptQuiz(entry):moneyReviewHtml(entry,[i]);
  const extras=candidates.filter(i=>i!==main);
  return '<section class="nightly-learning"><h3>One thing to think about</h3><p>Try one question, or start tomorrow whenever you’re ready.</p>'+render(main)+
    (extras.length?'<details class="extra-learning"><summary>More practice (optional)</summary>'+extras.map(render).join("")+'</details>':"")+'</section>';
}

function showDailyReceipt(entry, waking=false){
  const shifts=entry.businesses;
  const totals=dailyFinance(entry),{sales,profit}=totals;
  const resultLabel=profit<0?"Net loss":profit>0?"Net profit":"Break even";
  const shiftDetails=shifts.map(r=>{
    const b=businesses[r.id];
    const {costs,daily}=businessFinance(r);
    let items=receiptRow("Costs · older receipt",-costs);
    if(r.equipment!=null){
      items=receiptRow("Startup · equipment",-r.equipment)+(r.license?receiptRow("Town business license",-r.license):"")+(r.rent?receiptRow("Daily building rent",-r.rent):"")+receiptRow("Daily running costs",-daily);
      if(r.operatingFee!=null){
        items+=receiptRow(b.model==="inventory"?"Cost of items sold":"Supplies used",-(daily-r.operatingFee-r.wages-(r.rent??0)-(r.autoFee??0)-(r.incident?.cost??0)-(r.replacementSpend??0)),"receipt-item")+
          (r.replacementSpend?receiptRow("Replacement baking ingredients",-r.replacementSpend,"receipt-item"):"")+receiptRow(dailyFeeNames[r.id],-r.operatingFee,"receipt-item")+
          (r.incident?receiptRow(r.incident.name,-r.incident.cost,"receipt-item"):"")+(r.autoFee?receiptRow("Automatic cycle · power and maintenance",-r.autoFee,"receipt-item"):"")+(r.wages?receiptRow("Worker pay",-r.wages,"receipt-item"):"");
      }
    }
    return `<details class="receipt-shift"><summary>${receiptBusinessName(r)}<span>${signed(r.profit)}</span></summary>
      <dl>${receiptRow(r.sold+" "+b.unit+" sold",r.sales)}${items}</dl>
      ${r.waste?"<p>"+r.waste+" "+b.unit+(r.id==="cookies"?" burned":" spilled")+". Supplies for these are included in costs.</p>":""}
      ${r.id==="cookies"?"<p>"+cookieFeedback(r)+"</p>":""}
      ${b.model==="inventory"?"<dl>"+receiptRow("Cash spent today",-r.spend)+receiptRow("Cash change from this shift",r.cashChange)+receiptRow("Profit on items sold",r.profit)+"</dl>":""}
      ${b.model==="inventory" && r.operatingFee!=null && r.cashChange!==r.profit?"<p>Cash spent on stock: "+money(r.spend-(r.operatingFee??0)-(r.equipment??0)-(r.wages??0))+". Unsold items stay on your shelf.</p>":""}</details>`;
  }).join("");
  const h=entry.home;
  const personal=(h.income?receiptRow("Paycheck",h.income):"")+
    (h.weeklyCosts?receiptRow("Weekly home and food bills",-h.weeklyCosts):"")+
    (entry.townActions??[]).map(a=>receiptRow(a.label,a.amount)).join("")+
    (h.desk?receiptRow("Secondhand desk",-h.desk):"")+
    (h.surprise?receiptRow(h.surprise.name+(h.surprise.paid?" · paid from "+h.surprise.paid:""),-h.surprise.cost):"");
  showModal(`<article class="daily-receipt"><header><strong>Main Street Money</strong><h2 id="dialog-title" tabindex="-1" autofocus>Day ${entry.day} receipt</h2></header>
    <h3>Business profit &amp; loss</h3><dl>${receiptRow("Sales",sales)}${receiptRow("Startup costs (one time)",-totals.startup)}
    ${receiptRow("Daily running costs",-totals.daily)}
    ${totals.unspecified?receiptRow("Costs without a saved breakdown",-totals.unspecified):""}
    ${receiptRow(resultLabel,profit,"receipt-total "+(profit<0?"is-bad":profit>0?"is-good":""))}</dl>
    ${shifts.map(projectReceipt).join("")}
    ${shifts.length?shiftDetails:"<p>No business shifts today.</p>"}
    ${personal?"<h3>Home &amp; town</h3><dl>"+personal+"</dl>":""}
    <h3>End of day</h3><dl>${entry.savingsInterest?receiptRow("Interest earned in savings",entry.savingsInterest):""}
    ${entry.savings?receiptRow("Savings balance",entry.savings):""}${entry.billsOwed?receiptRow("Bills still owed",entry.billsOwed):""}
    ${receiptRow("Cash in your wallet",entry.cash,"receipt-total")}</dl>
    ${nightlyLearning(entry)}
    ${entry.day===state.day-1?shifts.filter(r=>["cookies","lemonade"].includes(r.id) && r.sold+(r.gifts??0)+r.leftover>0).map(r=>{
      const made=r.sold+(r.gifts??0)+r.leftover+(r.waste??0);
      return `<details><summary>Plan tomorrow’s ${r.id==="cookies"?"cookies":"lemonade"}</summary><p>You made ${made} and sold ${r.sold}. How many would you like to make on day ${state.day}?</p>${[...new Set([Math.max(1,r.sold),made])].map(q=>`<button class="secondary" data-batch-plan="${r.id}" data-qty="${q}">Plan ${q} ${businesses[r.id].unit}</button>`).join("")}<p role="status" data-plan-note="${r.id}">${state.batchPlan?.[r.id]?.day===state.day?"Planned: "+state.batchPlan[r.id].qty:""}</p></details>`;
    }).join(""):""}</article><button class="primary receipt-next" id="${waking?"wake-note":"dismiss"}">${waking?"Start day "+state.day:"Back to money log"}</button>`);
  byId("dialog-title").focus({preventScroll:true});
  byId("modal").scrollTop=0;
}

function trade(symbol, direction, quantity=1) {
  if(![1,-1].includes(direction) || !Number.isSafeInteger(quantity) || quantity<1)return;
  if (!Object.hasOwn(stocks, symbol)) return;
  const quote = state.prices[symbol];
  if (direction === 1 && spendable() < quote*quantity) return;
  if (direction === -1 && state.shares[symbol] < quantity) return;
  const qty=state.shares[symbol],avg=state.averageCost[symbol];
  if(direction===1 && (!qty || avg!=null))state.averageCost[symbol]=((avg??0)*qty+quote*quantity)/(qty+quantity);
  if(direction===-1 && qty===quantity)state.averageCost[symbol]=0;
  state.cash -= quote * direction * quantity;
  state.shares[symbol] += direction*quantity;
  const message = (direction === 1 ? "Bought" : "Sold") + " "+quantity+(quantity===1?" share":" shares")+" of " + symbol + " at " + money(quote);
  state.trades.push(message);
  save();
  render();
  announce(message + ".");
}

function renderScore() {
  byId("score").innerHTML = [
    ["DAY", String(state.day)],
    ["CASH", money(state.cash)], ...(state.savings?[["SAVINGS",money(state.savings)]]:[]), ["INVESTMENTS", money(holdings())], ["TOTAL VALUE", money(worth())],
  ].map(([label, value]) => '<div class="score-card"><div class="label">' + label + '</div><strong>' + value + '</strong></div>').join("");
}

function renderSidebar() {
  const latest = state.log[0];
  const scheduled = Object.entries(state.plans);
  byId("sidebar").innerHTML = `
    <section class="side-card goal"><h2>Your next money goal</h2><p class="muted">Reach ${money(state.goal)} in total value with at least ${money(RESERVE)} in cash and every bill paid.</p>
    <progress aria-label="Progress toward total value goal" max="${state.goal}" value="${Math.max(0, Math.min(state.goal, worth()))}"></progress>
    <div class="goal-meta"><span>${money(worth())}</span><span>${money(state.goal)}</span></div>
    ${state.goalsReached ? `<p class="milestone">${state.goalsReached} ${state.goalsReached === 1 ? "goal" : "goals"} reached</p>` : ""}</section>
    <section class="side-card"><span class="label">DAY ${state.day}</span><h2>Today’s bookings</h2>
    <p class="muted">${scheduled.length ? `${scheduled.length} ${scheduled.length === 1 ? "business" : "businesses"} booked. ${money(reserved())} set aside.` : "No business booked yet."}</p>
    ${scheduled.length ? `<ul class="schedule">${scheduled.map(([id, plan]) => `<li><span>${businesses[id].name}</span><strong>${plan.staff==="machine"?"Automatic wash":plan.staff === "worker" ? "Employee" : shiftReady(id, plan) ? "Ready" : (state.work[id] ?? 0) + " of 3 tasks"}</strong></li>`).join("")}</ul>` : ""}
    <button class="primary" id="close-day">End day ${state.day}</button></section>
    <section class="side-card"><span class="label">TOWN NEWS</span><h2>${latest?.title || "The market is open"}</h2>
    <p class="muted">${latest?.detail || "Set your plan, then close the day to see what customers and the stock market do."}</p></section>`;
}

function renderHome() {
  const selectedMeal = meals[state.meal];
  return `
    <h2 class="section-title">Home &amp; food</h2>
    <section class="plan meal-card"><h3>Today’s meals</h3>${ownerLimit()?`<strong>Meals ready · ${Math.max(0,ownerLimit()-ownerCount())} shift${Math.max(0,ownerLimit()-ownerCount())===1?"":"s"} available</strong>`:`<p>${mealMessage()}</p>${state.foodToday==="ordered"?'<button class="primary" data-meal-place="exit">Answer the door</button>':state.foodToday==="ingredients"?'<button class="primary" data-meal-place="stove">Go to the stove</button>':'<button class="primary" data-meal-place="fridge">Cook at home · 1 shift</button> <button class="secondary" data-meal-place="phone">Order today’s meals · $7 · 2 shifts</button>'}`}</section>
    <button class="secondary" data-career="planner">Home work planner</button>
    <p class="muted">You live in the ${currentHome().name.toLowerCase()}. Your part-time paycheck, rent, utilities and groceries settle every seventh day. ${payday() ? "That’s today." : "Next payday is day " + Math.ceil(state.day / 7) * 7 + "."}</p>
    <div class="plan home-budget"><h3>Upcoming household bills</h3>
    <dl><div><dt>Paycheck · take-home pay</dt><dd>${signed(PAYCHECK)}</dd></div><div><dt>Rent due</dt><dd>${money(housingBill().rent)}</dd></div><div><dt>Utilities</dt><dd>${money(housingBill().power)}</dd></div><div><dt>Food for the week</dt><dd>${money(selectedMeal.cost)}</dd></div>
    ${state.billsOwed ? `<div><dt>Unpaid bills carried over</dt><dd>${money(state.billsOwed)}</dd></div>` : ""}
    <div><dt>Paycheck left after planned bills</dt><dd>${signed(PAYCHECK - basics() - state.billsOwed)}</dd></div></dl>
    <p class="hint">Unexpected costs can come up. Money left after expenses stays in your cash balance.</p></div>
    ${state.expense?`<div class="plan"><h3>Apartment mail</h3><p>${state.expense.name} · ${money(state.expense.cost)} · ${state.expense.paid?"Paid":"Due tonight"}</p><button class="secondary" id="read-bill">Read bill</button></div>`:""}
    <button class="secondary" id="town-rentals">Explore town rentals</button>
    <div class="plan home-budget upgrade"><div><h3>Computer desk upgrade</h3><p class="hint">Your apartment comes with a computer for work and study. This optional purchase replaces its desk.</p></div>
    <button class="secondary" id="buy-desk" ${state.desk || spendable() < DESK ? "disabled" : ""}>${state.desk ? "Bought" : "Buy for " + money(DESK)}</button></div>`;
}

function shopPrice(id){
  const saved=state.shopPrices?.[id];
  return businesses[id].prices.includes(saved)?saved:businesses[id].standard;
}
function hiringHint(){
  const shifts=Math.max(0,HIRE_SHIFTS-state.ownerShifts);
  const cash=Math.max(0,HIRE_CASH-state.cash);
  const goals=[];
  if(shifts)goals.push("finish "+shifts+" more owner shift"+(shifts===1?"":"s"));
  if(cash)goals.push("save "+money(cash)+" more");
  return "To hire, "+goals.join(" and ")+"."+(shifts?" A full shift with a sale at any business counts when you sleep.":"");
}
function filterBusinesses(filter){
  shopFilter=filter;
    if(shopFilter==="owned" && !state.opened[selected] && !state.plans[selected]){
      const first=Object.keys(businesses).find(id=>state.opened[id] || state.plans[id]);
      if(first)selectBusiness(first);else shopFilter="all";
    }
    if (shopFilter === "tech" && !businesses[selected].tech) selectBusiness("web");
    if (shopFilter === "local" && businesses[selected].tech) selectBusiness("lemonade");
}
function renderBusiness() {
  const business = businesses[selected];
  const booking = state.plans[selected];
  const project = useClient ? clientFor(selected) : null;
  const plan = estimate(selected, price, staff, state.meal, useClient);
  const busy = ownerBusy(selected);
  const workerAllowed = !(project && selected==="web") && (canHire() || booking?.staff === "worker");
  const available = state.cash + (booking?.paid ?? 0) - reserved(state.meal, selected) - homeReserve();
  const buildingSite=project && selected==="web";
  const stage=state.siteJob?.stage??0;
  const count = buildingSite && stage<2 ? 0 : project?.units ?? dayDemand(selected,price,false);
  const forecast = businessOutcome(business, plan, price, count,buildingSite?plan.supplies:0);
  const overBudget = project && forecast.sales > project.budget;
  const service = business.model === "service";
  const maxWorkerProfit=businessOutcome(business,{...plan,wages:WORKER_PAY},price,project?.units??plan.capacity).profit;
  const breakEven = Math.ceil(service ? (plan.total - plan.supplies) / (price - business.cost) : plan.total / price);
  const isBooked = booking?.till || booking?.price === price && booking.staff === staff && Boolean(booking.client) === useClient;
  const visitorCount=service?count:Math.floor(count/10)*4+[0,1,1,1,2,2,3,3,3,3][count%10];
  const shops = Object.entries(businesses).filter(([id,item]) => shopFilter==="owned" ? state.opened[id] || state.plans[id] : shopFilter==="all" || Boolean(item.tech)===(shopFilter==="tech"));
  return `
    <h2 class="section-title">Business planner</h2>
    <div class="planner-selects"><label for="shop-filter">Show <select id="shop-filter">${[["owned","My businesses"],["all","All businesses"],["local","Local"],["tech","Tech"]].map(([id,label])=>`<option value="${id}" ${shopFilter===id?"selected":""} ${id==="owned" && !Object.keys(businesses).some(key=>state.opened[key] || state.plans[key])?"disabled":""}>${label}</option>`).join("")}</select></label>
    <label for="planner-business">Business <select id="planner-business">${shops.map(([id,item])=>`<option value="${id}" ${id===selected?"selected":""}>${item.name}${state.plans[id]?" · Booked":state.opened[id]?" · Owned":""}</option>`).join("")}</select></label></div>
    ${permitDue(selected)?startupPanel(selected):""}
    ${permitDue(selected) ? "" : blockedStartup(selected) ? startupPanel(selected) : booking?.till ? `<div class="plan"><h3>${business.name}</h3><p>${shiftCaption(selected,state.work[selected]??0)}</p><p>Prices are set for this shift.</p>${(state.work[selected]??0)<3?'<button class="primary" id="go-work">Return to work</button>':'<strong>Shift complete</strong>'}</div>` : `<div class="plan">
      <footer>${state.opened[selected] && !project && !booking && staff==="owner" ? `<button class="primary" data-visit-owned="${selected}">${premises[selected] && tier(selected)===1?"Go to my "+premises[selected].station.toLowerCase():"Go to "+venues[selected].name}</button><p class="hint">Free to visit. Open today for ${money(bookingFee(selected))}.</p>` : isBooked ? `<span class="booked-label" role="status">${business.name} booked</span>` : `<button class="primary" id="book" data-book="${selected}" ${overBudget || plan.total > available || (staff === "owner" && busy) || (staff === "worker" && !workerAllowed) ? "disabled" : ""}>${project && selected==="web" ? "Book website shift "+(stage+1)+" of 3" : project ? `Send quote &amp; book ${business.name}` : staff==="worker" ? "Assign worker for today" : staff==="machine" ? "Run automatic wash today" : booking ? `Update ${business.name} booking` : `Book ${business.name}`}</button>`}
      ${booking && !booking.till ? `<button class="secondary" id="cancel-booking" data-cancel="${selected}">Cancel ${business.name} booking</button>` : ""}</footer>
      ${booking ? (booking.staff === "owner" ? `<p class="hint">Customers pay at handoff. Any remaining costs come out at bedtime.</p><button class="primary" id="go-work">Return to work</button>` : '<p class="hint">The booked shift settles at bedtime.</p>') : ""}
      <div class="staff-picker"><label for="staff">Who works the shift? <select id="staff" ${!workerAllowed && !buildingSite?'aria-describedby="hiring-hint"':""}><option value="owner" ${staff === "owner" ? "selected" : ""} ${busy ? "disabled" : ""}>${busy ? (ownerLimit() ? "You · schedule full" : "You · prepare meals first") : "You · no wage"}</option>${selected==="car"?'<option value="machine" '+(staff==="machine"?"selected":"")+'>Automatic wash · $8 per shift</option>':""}<option value="worker" ${staff === "worker" ? "selected" : ""} ${workerAllowed ? "" : "disabled"}>Hire a worker · ${money(WORKER_PAY)}</option></select></label>${!workerAllowed && !buildingSite?'<p class="hint" id="hiring-hint"><strong>'+hiringHint()+'</strong></p>':""}<p class="hint">${!buildingSite && maxWorkerProfit<0?"Even a sellout with a worker would lose "+money(-maxWorkerProfit)+" this shift. ":""}${selected==="car"?"Automatic mode takes zero personal shifts. You pay $8 even if nobody comes. ":""}Workers earn ${money(HOURLY_WAGE)} an hour for ${SHIFT_HOURS} hours, even on a slow day.</p>${buildingSite ? "<p class='hint'>The client needs you for each review.</p>" : ""}</div>
      <div class="plan-top"><h3>${business.name}</h3>${project && selected==="web" ? "<strong>"+money(project.budget)+" website project</strong>" : `<label for="price">Price each <select id="price">${business.prices.map(value => '<option value="' + value + '"' + (value === price ? " selected" : "") + '>' + money(value) + '</option>').join("")}</select></label>`}</div>
      <p class="hint">${business.description}</p>
      ${business.tech ? `<div class="staff-picker project-box">${project ? `<h3>${project.name}</h3><p class="hint">${project.task}</p><p class="hint">${project.units} ${business.unit} ${selected==="web"?"across three personal shifts. Plan the site, connect the pages, then test and launch. Collect "+money(project.budget)+" at launch.":"at "+money(price)+" each. Budget "+money(project.budget)+"."}</p><button class="secondary" id="walk-ins">Switch to regular orders</button>` : '<p class="hint">Take regular orders or quote a project for a client.</p><button class="secondary" id="open-clients">See client projects</button>'}</div>` : ""}

      <details><summary>Costs and estimated profit</summary><dl><div><dt>Equipment · one time</dt><dd>${money(plan.setup)}</dd></div><div><dt>${dailyFeeNames[selected]} · per shift</dt><dd>${money(business.fixed)}</dd></div><div><dt>${service ? "Supplies budget for up to " : "Supplies for "}${plan.newUnits} ${business.unit}${plan.existing ? " · " + plan.existing + " carried over" : ""}</dt><dd>${money(plan.supplies)}</dd></div><div><dt>Worker wages</dt><dd>${money(plan.wages)}</dd></div>${selected==="car"?'<div><dt>Machine power and maintenance</dt><dd>'+money(plan.autoFee)+'</dd></div>':""}<div><dt>Total shift budget</dt><dd>${money(plan.total)}</dd></div></dl>
      <p class="hint">${tier(selected)===2?"Building rent of "+money(premises[selected].rent)+" is due at bedtime, even on a day off. The shift figures below exclude that rent. ":""}Pay ${money(bookingFee(selected) - (booking?.paid ?? 0))} when you book. This covers equipment and the daily fee.</p><div class="forecast"><h3>${buildingSite ? "This shift’s budget" : project ? "Quote breakdown" : "Typical day at this price"}</h3><p class="hint">${count} ${business.unit}${project?"":" across "+visitorCount+" customer orders"} · ${money(forecast.sales)} in sales · ${money(forecast.spend)} in cash costs</p><p class="hint">Business profit after costs <strong class="${forecast.profit < 0 ? "is-bad" : "is-good"}">${signed(forecast.profit)}</strong>${forecast.cashChange !== forecast.profit ? ` · Cash change ${signed(forecast.cashChange)}` : ""}</p>
      ${forecast.profit < 0 && plan.wages ? '<p class="hint">Try working the shift yourself to save on wages.</p>' : ""}
      ${plan.setup && !buildingSite ? `<p class="hint">At the same sales, profit after this one-time equipment purchase would be ${signed(forecast.profit + plan.setup)} on a later day.</p>` : ""}</div>
      ${project ? (overBudget ? '<p class="hint is-bad">This quote is above the client’s budget. Try a lower price per item.</p>' : "") : `<p class="hint">Sell <strong>${breakEven} ${business.unit}</strong> to earn back today’s cash costs${breakEven > plan.capacity ? " (above today’s capacity)" : ""}. Town news changes actual sales.</p>`}
      </details>
      ${plan.total > available && !isBooked ? `<p class="hint is-bad">You have ${money(Math.max(0, available))} available for this business after your other set-asides.</p>` : ""}
    </div>`}
    <p class="muted">${shiftStatus()}</p>
    ${state.shopBill?actionButton(businesses[state.shopBill.id].name+" bill · "+money(state.shopBill.cost),"read-shop-bill"):""}
    <details><summary>Planning tools</summary><button class="secondary" data-career="planner">Home work planner</button><button class="secondary" data-town-tab="clients">Client projects</button>${!ownerLimit()?'<button class="secondary" id="visit-home">Go home to prepare meals</button>':""}</details>
    ${premisesPanel(selected)}
`;
}

function renderClients() {
  return `<h2 class="section-title">Client projects</h2><p class="muted">Local shops post tech jobs each day. Quote a price within the client’s budget and get paid when you deliver. A project takes that business’s shift.</p>
  <div class="market">${Object.keys(clientProjects).map(id => {
    const project = clientFor(id);
    const booked = state.plans[id]?.client;
    const returning = state.clientsServed[project.name] > 0;
    return `<article class="stock client-card"><div><span class="symbol">${businesses[id].name}</span><h3>${project.name}</h3><p>${project.task}</p></div><div class="quote"><strong>${money(project.budget)}</strong><span class="trade-info">${id==="web"?"Pays on delivery":"Budget"}</span></div>
    <div class="trade"><span class="trade-info">${id==="web" ? (booked?"Website shift booked":"Website shift "+((state.siteJob?.stage??0)+1)+" of 3") : returning ? "Returning client" : "Due today"}</span><button class="secondary" id="project-${id}" data-project="${id}">${booked ? "View booking" : id==="web"?"Plan "+money(project.budget)+" website job":"Plan a quote"}</button></div></article>`;
  }).join("")}</div>`;
}

function holdingStats(symbol){
  const qty=state.shares[symbol];if(!qty)return "";
  const avg=state.averageCost[symbol],price=state.prices[symbol];
  const known=Number.isFinite(avg) && avg>0;
  const delta=known?Math.round((price-avg)*qty):0;
  const result=delta>0?"Gain":delta<0?"Loss":"Break even";
  return `<section class="holding" aria-label="Your ${symbol} shares"><strong>You own ${qty} ${qty===1?"share":"shares"} worth ${money(qty*price)}</strong>
    <dl><div><dt>Average cost per share</dt><dd>${known?money(avg):"Unknown"}</dd></div>
    <div><dt>Current price per share</dt><dd>${money(price)}</dd></div>
    <div><dt>Gain or loss on your shares</dt><dd class="${known && delta<0?"is-bad":"is-good"}">${known?result+" "+money(Math.abs(delta))+" ("+(Math.abs(price-avg)*100/avg).toFixed(1)+"%)":"Unknown"}</dd></div></dl>
    ${known?"":"<small>Your saved trade history is missing a purchase price.</small>"}</section>`;

}
function renderMarket(){
  const symbols=Object.keys(stocks),owned=symbols.filter(k=>state.shares[k]);
  function card(k){
    const stock=stocks[k],quote=state.prices[k];
    return `<article class="stock"><div><span class="symbol">${k}</span><h3>${stock.name}</h3></div><div class="quote"><strong>${money(quote)}</strong><small>per share</small><small>${state.log.length?(state.changes[k]>0?"+":"")+(state.changes[k]*100).toFixed(1)+"% last close":"Opening price"}</small></div>
      ${holdingStats(k)}<details class="investment-chart"><summary>${stock.name} · View chart</summary><p>${stock.description} Each candle is one simulated hour. The dotted gold line marks your average cost when known. * marks days before your game started.</p>${stockChart(k)}</details>
      <div class="trade"><span class="trade-info">Next price tomorrow morning</span><div class="trade-actions"><button class="secondary" data-trade="1" data-symbol="${k}" ${spendable()<quote?"disabled":""}>Buy</button><button class="secondary" data-trade="-1" data-symbol="${k}" ${!state.shares[k]?"disabled":""}>Sell</button></div></div></article>`;
  }
  const others=symbols.filter(k=>!state.shares[k]);
  return `<h2 class="section-title">Your investments</h2><p>Available to invest: <strong>${money(spendable())}</strong></p>
    ${owned.length?'<div class="market">'+owned.map(card).join("")+'</div>':'<p>You don’t own shares yet. Open a company’s chart or preview your first purchase below.</p>'}
    ${others.length?'<h3>Market listings</h3><div class="market">'+others.map(card).join("")+'</div>':""}`;
}

function tradeList(trades) {
  return trades.length ? '<ul class="history">' + trades.map(trade => '<li>' + trade + '</li>').join("") + '</ul>' : "";
}

function renderLedger() {
  return `<div class="ledger-heading"><h2 class="section-title">Your money log</h2></div>
  ${state.log.length ? state.log.map(entry => `<article class="ledger"><h3>${entry.legacy ? "Week" : "Day"} ${entry.day} · ${entry.title}</h3><p><strong>Business profit / loss · ${signed(dailyFinance(entry).profit)}</strong></p>${entry.legacy?"":'<button class="'+(entry===state.log[0]?"primary":"secondary")+'" data-receipt-day="'+entry.day+'">View receipt</button>'}
    <p class="muted">${entry.detail}</p>
    ${entry.completedGoal ? `<p class="is-good">You reached your ${money(entry.completedGoal)} money goal.</p>` : ""}
    ${entry.businesses.length ? entry.businesses.map(result => `<details class="business-result" ${entry === state.log[0] ? "open" : ""}><summary>${receiptBusinessName(result)} · ${result.helper ? "You + Lee" : result.wages ? "Worker" : "You"}</summary>
    <p>${result.client ? `Completed <strong>${result.sold} ${businesses[result.id].unit}</strong> for ${result.client}.` : `Sold <strong>${result.sold} ${businesses[result.id].unit}</strong>.`}${result.extraWanted ? " Customers wanted "+result.extraWanted+" more "+businesses[result.id].unit+" after you sold out." : ""}${result.leftover ? ` ${result.leftover} ${businesses[result.id].unit} ${businesses[result.id].model === "inventory" ? "carried over" : "went unsold and were written off"}.` : ""}</p>
    <dl><div><dt>Sales</dt><dd>${money(result.sales)}</dd></div><div><dt>Worker wages</dt><dd>${money(result.wages)}</dd></div><div><dt>Total cash spent · includes wages</dt><dd>${money(result.spend)}</dd></div><div><dt>Business profit</dt><dd class="${result.profit < 0 ? "is-bad" : "is-good"}">${signed(result.profit)}</dd></div>${result.profit !== result.cashChange ? `<div><dt>Cash change · includes inventory purchases</dt><dd>${signed(result.cashChange)}</dd></div>` : ""}</dl>${projectReceipt(result)}</details>`).join("") : "<p>No business was open.</p>"}
    <dl>${entry.cashBeforeClose !== undefined ? `<div><dt>Cash change from closing the day</dt><dd>${signed(entry.cash - entry.cashBeforeClose)}</dd></div>` : ""}<div><dt>Change in investments you held</dt><dd>${signed(entry.portfolioMove)}</dd></div><div><dt>Interest added to savings</dt><dd>${money(entry.savingsInterest??0)}</dd></div><div><dt>Closing cash / total value</dt><dd>${money(entry.cash)} / ${money(entry.worth)}</dd></div></dl>
    ${entry.missed?.length ? `<p class="muted">Unfinished shifts: ${entry.missed.join(", ")}.</p>` : ""}
    <details ${entry === state.log[0] ? "open" : ""}><summary>Home and town spending</summary><dl>${entry.home.weeklyCosts || entry.legacy ? `<div><dt>Paycheck</dt><dd>${signed(PAYCHECK)}</dd></div><div><dt>Housing and utilities</dt><dd>${signed(-(entry.home.housing?.rent??HOUSING) - (entry.home.housing?.power??UTILITIES))}</dd></div><div><dt>Food · ${meals[entry.home.meal].name}</dt><dd>${signed(-meals[entry.home.meal].cost)}</dd></div>` : ""}
    ${(entry.townActions ?? []).map(action => `<div><dt>${action.label}</dt><dd>${signed(action.amount)}</dd></div>`).join("")}
    ${entry.home.surprise ? `<div><dt>${entry.home.surprise.name}</dt><dd>${signed(-entry.home.surprise.cost)}</dd></div>` : ""}
    ${entry.home.desk ? `<div><dt>Secondhand desk</dt><dd>${signed(-entry.home.desk)}</dd></div>` : ""}
    <div><dt>Home and town cash change</dt><dd>${signed(entry.home.net)}</dd></div></dl>
    ${entry.billsOwed ? `<p class="is-bad">Unpaid bills: ${money(entry.billsOwed)}. They carry into tomorrow.</p>` : ""}</details>
    ${entry.trades.length ? "<details><summary>Trades made that day</summary>" + tradeList(entry.trades) + "</details>" : ""}</article>`).join("") : '<p class="ledger">Finish day 1 to see your first report.</p>'}
  ${state.trades.length ? '<article class="ledger"><h3>Today’s trades</h3>' + tradeList(state.trades) + '</article>' : ""}
<button class="secondary" id="results">All-time summary</button>`;
}

const renderers = { town: () => renderTown(), home: renderHome, business: renderBusiness, clients: renderClients, market: renderMarket, ledger: renderLedger };

function render() {
  const activeId = document.activeElement?.id;
  document.querySelector("main").dataset.view = tab;
  renderScore();
  renderSidebar();
  document.querySelectorAll("[data-tab]").forEach(button => {
    const active = button.dataset.tab === tab;
    button.setAttribute("aria-selected", active);
    button.tabIndex = active ? 0 : -1;
  });
  byId("panel").setAttribute("aria-labelledby", "tab-" + tab);
  byId("panel").innerHTML = tab === "town" ? "" : renderers[tab]();
  byId("scene").inert = tab !== "town";
  byId("scene").innerHTML = renderTown();
  mountTown();
  if (activeId && !byId("modal").open) {
    const next = byId(activeId);
    if (next && !next.disabled) next.focus({ preventScroll: true });
    else if (activeId === "book") byId("biz-" + selected)?.focus({ preventScroll: true });
    else if (activeId === "buy-desk") byId("tab-home").focus({ preventScroll: true });
    else if (/^(buy|sell)-/.test(activeId)) {
      const alternative = byId(activeId.replace(/^(buy|sell)/, word => word === "buy" ? "sell" : "buy"));
      if (alternative && !alternative.disabled) alternative.focus({ preventScroll: true });
      else byId("tab-market").focus({ preventScroll: true });
    }
  }
}

function announce(message) {
  clearTimeout(toastTimer);
  byId("notice").textContent = message;
  toastTimer = setTimeout(() => { byId("notice").textContent = ""; }, 3200);
}

function showModal(html) {
  const modal=byId("modal"),content=byId("modal-content");
  content.innerHTML=html;
  const station=content.querySelector("[data-mini], [data-bike], [data-roll-section], .site-puzzle, .station-view, .wash-board, .packing-board, .pour-scene");
  modal.classList.toggle("station-dialog",Boolean(station));
  modal.setAttribute("aria-labelledby","dialog-title");
  if(!modal.open)modal.showModal();
  if(station)modal.scrollTop=0;
}

function showHelp() {
  showModal(`<h2 id="dialog-title">How to play</h2><p>You start with ${money(START)}. Play as many days as you like. Your first money goal is ${money(FIRST_GOAL)} and the next target rises as you grow.</p>
    <ol><li><strong>Town.</strong> Tap a place to walk there, or use WASD or the arrows and press E to talk. Visit the grocer, garden, bakery, and bank.</li><li><strong>Home &amp; food.</strong> Prepare tomorrow’s meals before bed to keep both shifts tomorrow, or cook in the morning and work or study in the afternoon. Order by phone and pick up a $7 delivery for two shifts. Your paycheck and regular household bills settle every seventh day.</li>
    <li><strong>Business planner.</strong> Compare costs, schedule workers and buy shops. To work at home, tap your mixing bowl, lemon squeezer or bead tray. Walk to each station in order. Finish three owner shifts and keep $100 cash to hire employees. They earn wages even if sales are slow.</li>
    <li><strong>Clients.</strong> Quote tech projects for local shops. A quote within budget books the shift, and your client pays when you deliver the project.</li>
    <li><strong>Stock market.</strong> Buy a share, sell one you own, or hold cash. Your total value includes cash, savings and investments and subtracts unpaid bills.</li>
    <li><strong>Finish the day.</strong> Go home and sleep to see your results in the money log. Sales are what customers pay. Profit is what remains after costs.</li></ol>
    <p>Prices and events are simulated in U.S. dollars. The game skips taxes and trading fees.</p>
    <div class="actions"><button class="primary" id="dismiss">Back to game</button><button class="secondary" data-tutorial="${state.tutorial==="skipped"?"guided":"skipped"}">${state.tutorial==="skipped"?"Turn on guidance":"Skip tutorial"}</button><button class="secondary" id="confirm-reset">Start over</button></div>`);
}

function showResults() {
  const { wages, profit, market, household } = state.totals;
  const projects = Object.values(state.clientsServed).reduce((total, count) => total + count, 0);
  showModal(`<h2 id="dialog-title">All-time summary</h2>
    <p>Days played: <strong>${state.day - 1}</strong>. Money goals reached: <strong>${state.goalsReached}</strong>. Client projects completed: <strong>${projects}</strong>.</p>
    <p>Current total value: <strong>${money(worth())}</strong>. Cash: <strong>${money(state.cash)}</strong>. Unpaid bills: <strong>${money(state.billsOwed)}</strong>.</p>
    <p>Business profit after ${money(wages)} in wages: <strong>${signed(profit)}</strong>. Investment gain or loss: <strong>${signed(market)}</strong>.</p>
    <p>Paychecks minus household spending: <strong>${signed(household)}</strong>.</p>
    <div class="actions"><button class="primary" id="dismiss">Keep playing</button></div>`);
}

function selectBusiness(id, client = state.plans[id]?.client ?? false) {
  selected = id;
  useClient = client;
  price = state.plans[id]?.price ?? (client?businesses[id].standard:shopPrice(id));
  staff = client && id==="web" ? "owner" : state.plans[id]?.staff ?? (ownerBusy(id) && id==="car" && state.opened.car?"machine":ownerBusy(id) && canHire() ? "worker" : "owner");
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if(button.dataset.batchPlan){
    const id=button.dataset.batchPlan,qty=Number(button.dataset.qty);
    if(!["cookies","lemonade"].includes(id)||!Number.isSafeInteger(qty)||qty<1)return;
    (state.batchPlan??={})[id]={day:state.day,qty};save();
    document.querySelector('[data-plan-note="'+id+'"]').textContent="Planned: "+qty+". You can change your mind at the counter.";return;
  }
  if(button.dataset.reviewPick!==undefined){
    const panel=button.closest("[data-money-review]");
    const entry=state.log.find(item=>item.day===Number(panel.dataset.day));
    const index=Number(panel.dataset.moneyReview),q=entry?.review?.[index];
    if(!q || entry.reviewDone?.includes(index))return;
    const correct=Number(button.dataset.reviewPick)===q.correct;
    panel.querySelector(".quiz-feedback").textContent=correct?"Correct! "+q.why:"Try again. "+q.hint;
    if(correct){
      (entry.reviewDone??=[]).push(index);
      panel.querySelector(".quiz-answers").hidden=true;
      save();
    }
    return;
  }
  if(button.dataset.quizChoice!==undefined){
    const panel=button.closest("[data-quiz-day]");
    const entry=state.log.find(item=>item.day===Number(panel?.dataset.quizDay));
    if(!entry || entry.quizSolved)return;
    const q=receiptQuestion(entry);
    const correct=Number(button.dataset.quizChoice)===q.correct;
    panel.querySelector(".quiz-feedback").textContent=correct?"Correct! "+q.why:"Try again. "+q.hint;
    if(correct){
      entry.quizSolved=true;
      panel.querySelector(".quiz-answers").hidden=true;
      save();
    }
    return;
  }
  if(button.dataset.receiptDay){
    const entry=state.log.find(item=>item.day===Number(button.dataset.receiptDay));
    if(entry)showDailyReceipt(entry);
    return;
  }
  if (button.id === "back-map") openTown();
  else if (button.dataset.tab) {
    openTownTab(button.dataset.tab);
  } else if (button.dataset.mealPlace){
    if(!inApartment() || jobsite)resetAvatar();
    openTown();
    const place=places().find(item=>item.id===button.dataset.mealPlace);
    if(place)walkTo(place.x,place.y,place);
  } else if (button.id==="visit-home"){
    resetAvatar();openTown();
  } else if (button.id === "buy-desk") {
    if (state.desk || spendable() < DESK) return;
    state.desk = true;
    state.deskToday = DESK;
    state.cash -= DESK;
    save();
    render();
    announce("You bought the secondhand desk for " + money(DESK) + ".");
  } else if (button.dataset.business) {
    selectBusiness(button.dataset.business);
    render();
  } else if (button.dataset.project) {
    shopFilter = "tech";
    selectBusiness(button.dataset.project, true);
    tab = "business";
    render();
    byId("price")?.focus();
  } else if (button.id === "open-clients") {
    tab = "clients";
    render();
    byId("project-" + selected).focus();
  } else if (button.id === "walk-ins") {
    useClient = false;
    render();
    byId("open-clients").focus();
  } else if (button.dataset.trade) {
    tradeTicket(button.dataset.symbol, Number(button.dataset.trade));
  } else if (button.dataset.visitOwned) {
    const id=button.dataset.visitOwned;
    if(id!==selected || !state.opened[id] || state.plans[id] || blockedStartup(id))return;
    if(premises[id] && tier(id)===1){resetAvatar();openTown();homeBusiness(id);return;}
    enterJob(id);quickOffer(id);
  } else if (button.dataset.book) {
    const id = button.dataset.book;
    if ((staff==="machine" && (id!=="car" || !state.opened.car)) || blockedStartup(id) || state.plans[id]?.till || id !== selected || (staff === "owner" && ownerBusy(id)) || (staff === "worker" && !canHire() && state.plans[id]?.staff !== "worker")) return;
    const project = useClient ? clientFor(id) : null;
    if (project && id==="web" && staff!=="owner")return;
    if (project && id!=="web" && price * project.units > project.budget) return;
    if (estimate(id, price, staff, state.meal, useClient).total + reserved(state.meal, id) + homeReserve() > state.cash + (state.plans[id]?.paid ?? 0)) return;
    if(staff==="owner" && kitchenConflict(id)){resetAvatar();openTown();kitchenCupboard();return;}
    const prior = state.plans[id];
    if (prior && (prior.staff !== staff || Boolean(prior.client) !== useClient)) delete state.work[id];
    bookShift(id, { price, staff, client: useClient });
    if (staff === "owner") {
      enterJob(id,false,insideHome && ["web","design"].includes(id));
      if(button.dataset.atEquipment && homeShift(id)){
        [avatar.x,avatar.y]=homeWorktables[id];
        if(!pendingPickup(id))stationAction({id:"station0"});
      }
    } else openTown();
    announce(project ? project.name + " accepted your quote for " + businesses[id].name + "." : businesses[id].name + " booked for day " + state.day + ".");
  } else if (button.dataset.cancel) {
    const id = button.dataset.cancel;
    if (id !== selected || !state.plans[id] || state.plans[id].till) return;
    state.cash += state.plans[id].paid ?? 0;
    delete state.plans[id];
    delete state.work[id];
    if (id === "cookies") delete state.ovenReady;
    save();
    render();
    byId("book")?.focus();
    announce(businesses[id].name + " booking canceled.");
  } else if (button.id === "go-work") enterJob(selected);
  else if (button.id === "close-day") confirmSleep();
  else if (button.id === "wake-note"){delete state.bedtimeScene;save();openTown();morningReveal();}
  else if (button.id === "help") showHelp();
  else if (button.id === "results") showResults();
  else if (button.id === "dismiss") byId("modal").close();
  else if (button.id === "confirm-reset") {
    showModal('<h2 id="dialog-title">Start a new game?</h2><p>Your current progress will be replaced.</p><div class="actions"><button class="secondary" id="dismiss">Keep playing</button><button class="primary" id="reset">Start new game</button></div>');
  } else if (button.id === "reset") resetRun();
});

function resetRun() {
  state = newRun();
  deliverExpense();
  recordPrices();
  resetAvatar(true);
  selected = "lemonade";
  price = businesses.lemonade.standard;
  staff = "owner";
  useClient = false;
  shopFilter = "all";
  tab = "town";
  save();
  byId("modal").close();
  render();
  byId("tab-town").focus();morningReveal();
}

byId("panel").addEventListener("change", event => {
  if (event.target.id === "planner-business") selectBusiness(event.target.value);
  else if (event.target.id === "shop-filter") filterBusinesses(event.target.value);
  else if (event.target.id === "price") {
    price=Number(event.target.value);
    if(state.opened[selected] && !useClient && businesses[selected].prices.includes(price)){
      (state.shopPrices??={})[selected]=price;save();
    }
  }
  else if (event.target.id === "staff") staff = event.target.value;
  else return;
  render();
});

document.querySelector(".tabs").addEventListener("keydown", event => {
  const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  const items = Object.keys(renderers);
  const index = items.indexOf(tab);
  const count = items.length;
  const next = { ArrowLeft: (index + count - 1) % count, ArrowRight: (index + 1) % count, Home: 0, End: count - 1 };
  tab = items[next[event.key]];
  render();
  byId("tab-" + tab).focus();
});

byId("modal").addEventListener("cancel",event=>{if(state.bedtimeScene)event.preventDefault();});
function startGame() {
  save();

  render();
}
