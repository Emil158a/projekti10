// Pick ideas: city hobbies, euro budget, time filter, and Premium couples mode
const $ = (s, r=document)=>r.querySelector(s);

/* --- translations kept brief (reuse previous English hardcoded for new fields) --- */
// For brevity, we reuse existing i18n infra from earlier versions, focusing on controls' labels already set in HTML.
// (The Language button keeps cycling; this version emphasizes functionality.)

function setNav(){
  const t=$('.nav-toggle'), m=$('#nav-menu');
  if(t&&m){ t.addEventListener('click', ()=>{ const o=m.classList.toggle('open'); t.setAttribute('aria-expanded', String(o)); }); }
  const themeBtn = $('#themeToggle');
  if(themeBtn){
    themeBtn.addEventListener('click', ()=>{
      const root = document.documentElement;
      const isDark = root.classList.toggle('dark');
      localStorage.setItem('theme_dark', String(isDark));
    });
    if(localStorage.getItem('theme_dark')==='true'){
      document.documentElement.classList.add('dark');
    }
  }
  const langBtn = $('#langToggle');
  if(langBtn){
    langBtn.addEventListener('click', ()=>{
      const order = ['en','fi','ru'];
      const current = localStorage.getItem('lang') || 'en';
      const idx = order.indexOf(current);
      const next = order[(idx+1)%order.length];
      localStorage.setItem('lang', next);
      // Minimal: no live text map for new fields; main site texts persist from earlier builds
    });
  }
}

/* --- City ideas (Finland) --- */
const cityIdeas = {
  "Helsinki":[
    {activity:"Walk the Esplanadi and grab a cocoa", type:"social", participants:2, eur:5, minutes:30},
    {activity:"Sunset at Eira beach", type:"relaxation", participants:1, eur:0, minutes:40},
    {activity:"Visit Oodi library creative space", type:"education", participants:1, eur:0, minutes:45}
  ],
  "Espoo":[
    {activity:"Walk Nuuksio marked trail (short loop)", type:"outdoor", participants:2, eur:0, minutes:60},
    {activity:"Matinkylä seaside bench talk", type:"social", participants:2, eur:0, minutes:25}
  ],
  "Tampere":[
    {activity:"Pyynikki donut + lake view", type:"fun", participants:2, eur:6, minutes:35},
    {activity:"Moomin Museum quick tour (check hours)", type:"education", participants:2, eur:12, minutes:50}
  ],
  "Turku":[
    {activity:"Aura riverside mini photo-walk", type:"recreational", participants:1, eur:0, minutes:25},
    {activity:"Turku Castle courtyard walk", type:"education", participants:2, eur:0, minutes:30}
  ],
  "Oulu":[
    {activity:"Nallikari beach stroll", type:"relaxation", participants:2, eur:0, minutes:40}
  ],
  "Jyväskylä":[
    {activity:"Harju stairs quick workout", type:"recreational", participants:1, eur:0, minutes:20}
  ],
  "Kuopio":[
    {activity:"Puijo tower hill path", type:"outdoor", participants:2, eur:0, minutes:45}
  ],
  "Lahti":[
    {activity:"Vesijärvi pier talk at sunset", type:"social", participants:2, eur:0, minutes:30}
  ],
  "Pori":[
    {activity:"Kirjurinluoto quick nature loop", type:"outdoor", participants:1, eur:0, minutes:35}
  ],
  "Seinäjoki":[
    {activity:"Lakeudenpuisto bench chat + coffee to-go", type:"social", participants:2, eur:4, minutes:30}
  ]
};

/* --- Premium couples ideas (local dataset) --- */
const premiumIdeas = [
  {activity:"Question jars: swap 5 thoughtful questions each", kind:"convo", stage:"new", eur:0, minutes:25},
  {activity:"Two truths & a dream plan", kind:"play", stage:"new", eur:0, minutes:20},
  {activity:"Blind snack tasting at home", kind:"play", stage:"growing", eur:8, minutes:30},
  {activity:"Cozy reading date + tea", kind:"cozy", stage:"growing", eur:5, minutes:40},
  {activity:"Sunset walk with shared playlist", kind:"outdoor", stage:"long", eur:0, minutes:45},
  {activity:"Theme-cook a 2-ingredient dinner", kind:"cozy", stage:"long", eur:10, minutes:60},
  {activity:"Story cubes: build a joint mini-story", kind:"convo", stage:"growing", eur:0, minutes:30},
  {activity:"Memory lane: recreate first photo together", kind:"play", stage:"long", eur:0, minutes:30}
];

/* --- Fallback ideas and API --- */
const fallbackIdeas=[
  {activity:'Do a 10-minute stretch',type:'relaxation',participants:1, price:0, accessibility:0.1, eur:0, minutes:10},
  {activity:'Call a relative',type:'social',participants:2, price:0, accessibility:0.1, eur:0, minutes:15},
  {activity:'Clean five files on your desktop',type:'busywork',participants:1, price:0, accessibility:0.2, eur:0, minutes:10}
];

async function fetchJSON(url){
  const res=await fetch(url,{headers:{'Accept':'application/json'}, cache:'no-store'});
  if(!res.ok) throw new TypeError('Network '+res.status);
  return res.json();
}

/* --- Rendering helpers --- */
function euroBadge(v){ return `<span class="badge">€${v}</span>`; }
function timeBadge(m){ return `<span class="badge">${m} min</span>`; }
function renderCard(act){
  const cost = act.eur!=null ? euroBadge(act.eur) : '';
  const mins = act.minutes!=null ? timeBadge(act.minutes) : '';
  const id = act.key || Math.random().toString(36).slice(2,9);
  const cat = act.type ? `<span class="badge">category: ${act.type}</span>` : '';
  const part = act.participants ? `<span class="badge">${act.participants==1?'For one':act.participants==2?'For two':'For group'}</span>` : '';
  return `<div class="card activity" data-id="${id}" data-text="${act.activity.replace(/"/g,'&quot;')}">
    <h2>${act.activity}</h2>
    <div>${cat} ${part} ${cost} ${mins}</div>
    <div class="actions-row">
      <button class="btn tiny act-save">Save</button>
      <button class="btn tiny act-copy">Copy</button>
      <button class="btn tiny act-share">Share</button>
    </div>
  </div>`;
}

function attachCardActions(root){
  root.querySelectorAll('.act-save').forEach(btn=>{
    btn.addEventListener('click', (e)=>{
      const card = e.currentTarget.closest('.activity');
      saveFavorite(card.dataset.text);
    });
  });
  root.querySelectorAll('.act-copy').forEach(btn=>{
    btn.addEventListener('click', async (e)=>{
      const card = e.currentTarget.closest('.activity');
      try{ await navigator.clipboard.writeText(card.dataset.text); }catch{}
    });
  });
  root.querySelectorAll('.act-share').forEach(btn=>{
    btn.addEventListener('click', async (e)=>{
      const card = e.currentTarget.closest('.activity');
      const text = card.dataset.text;
      if(navigator.share){
        try{ await navigator.share({title:'Idea', text}); }catch{}
      }else{
        try{ await navigator.clipboard.writeText(text); }catch{}
      }
    });
  });
}

/* --- Storage & Stats reused --- */
function saveFavorite(txt){
  const key='ideas_favorites_v2';
  const list=JSON.parse(localStorage.getItem(key)||'[]');
  if(!list.includes(txt)) list.unshift(txt);
  localStorage.setItem(key, JSON.stringify(list.slice(0,50)));
  renderFavorites();
}
function renderFavorites(){
  const ul=$('#favList'); if(!ul) return;
  const key='ideas_favorites_v2'; const list=JSON.parse(localStorage.getItem(key)||'[]');
  ul.innerHTML=list.map(x=>`<li>${x}</li>`).join('');
  const c = $('#favCount'); if(c){ c.textContent = `Favorites saved: ${list.length}`; }
}
function saveHistoryText(txt){
  const key='ideas_history_v3';
  const list=JSON.parse(localStorage.getItem(key)||'[]');
  list.unshift({when:new Date().toISOString(), text:txt});
  localStorage.setItem(key, JSON.stringify(list.slice(0,5)));
  const ul=$('#historyList'); if(ul){ ul.innerHTML=list.map(x=>`<li>${x.text}</li>`).join(''); }
  increaseIdeasToday();
}
function todayKey(){ const d=new Date(); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; }
function readStats(){
  const k='ideas_stats_v1'; const s = JSON.parse(localStorage.getItem(k)||'{}');
  if(s.date!==todayKey()) return {date: todayKey(), count:0};
  return s;
}
function writeStats(s){
  localStorage.setItem('ideas_stats_v1', JSON.stringify(s));
  const el=$('#ideasToday'); if(el){ el.textContent = `Ideas generated today: ${s.count}`; }
}
function increaseIdeasToday(){ const s=readStats(); s.count+=1; writeStats(s); }
function resetStats(){ const s={date:todayKey(), count:0}; writeStats(s); }

/* --- Random idea on Home --- */
async function safeRandom(){
  try{
    const res=await fetchJSON('https://www.boredapi.com/api/activity?_='+Date.now());
    if(!res||!res.activity) throw 0;
    return {...res, eur:Math.round((res.price||0)*100), minutes: [10,15,20,30,45][Math.floor(Math.random()*5)], participants: res.participants, type: res.type};
  }catch(_){
    return fallbackIdeas[Math.floor(Math.random()*fallbackIdeas.length)];
  }
}

function onIndex(){
  const btn=$('#randomBtn'), cardWrap=$('#activityCard');
  const saveBtn=$('#saveFav'), copyBtn=$('#copyIdea'), shareBtn=$('#shareIdea');
  if(btn&&cardWrap){
    btn.addEventListener('click', async ()=>{
      cardWrap.setAttribute('aria-busy','true');
      cardWrap.innerHTML=`<p class="muted"><span class="spinner"></span>Picking ideas…</p>`;
      const act=await safeRandom();
      cardWrap.innerHTML = renderCard(act);
      attachCardActions(cardWrap);
      saveHistoryText(act.activity);
      cardWrap.setAttribute('aria-busy','false');
    });
  }
  if(saveBtn){ saveBtn.addEventListener('click',()=>{ const txt=cardWrap.querySelector('.activity')?.dataset.text; if(txt) saveFavorite(txt); }); }
  if(copyBtn){ copyBtn.addEventListener('click', async ()=>{ const txt=cardWrap.querySelector('.activity')?.dataset.text; if(txt) try{ await navigator.clipboard.writeText(txt); }catch{} }); }
  if(shareBtn){ shareBtn.addEventListener('click', async ()=>{ const txt=cardWrap.querySelector('.activity')?.dataset.text; if(!txt) return; if(navigator.share){ try{ await navigator.share({title:'Idea', text:txt}); }catch{} } else { try{ await navigator.clipboard.writeText(txt); }catch{} } }); }
  renderFavorites(); writeStats(readStats());
  const clearFav=$('#clearFav'); if(clearFav){ clearFav.addEventListener('click', ()=>{ localStorage.setItem('ideas_favorites_v2','[]'); renderFavorites(); }); }
  const exportBtn=$('#exportFav'); if(exportBtn){ exportBtn.addEventListener('click', exportFavorites); }
  const reset=$('#resetStats'); if(reset){ reset.addEventListener('click', resetStats); }
}

/* --- Premium lock logic --- */
function setupPremium(){
  const lockEl = $('#premiumLock');
  const fields = $('#premiumFields');
  const unlocked = localStorage.getItem('premium_unlocked')==='true';
  if(unlocked){
    lockEl.innerHTML = '<strong>Premium is active.</strong> You can filter couples ideas.';
    fields.style.display='grid';
    fields.style.gridTemplateColumns='1fr 1fr';
    fields.style.gap='.8rem';
  }else{
    const btn = document.createElement('button');
    btn.className='btn tiny';
    btn.textContent='Unlock Premium (demo)';
    btn.addEventListener('click', (e)=>{
      e.preventDefault();
      localStorage.setItem('premium_unlocked','true');
      setupPremium();
    });
    lockEl.textContent='Premium features are locked. ';
    lockEl.appendChild(btn);
    fields.style.display='none';
  }
}

/* --- Build list using API + city + premium datasets --- */
async function buildList(type, who, kw, city, maxEur, timeMin, count, advanced){
  const out=[];

  // 1) Premium couples ideas (if unlocked and fields chosen)
  if(localStorage.getItem('premium_unlocked')==='true'){
    const stage = $('#relStage')?.value || '';
    const kind = $('#dateKind')?.value || '';
    const premium = premiumIdeas.filter(x=>
      (stage? x.stage===stage : true) &&
      (kind? x.kind===kind : true) &&
      (maxEur!=null? x.eur<=maxEur : true) &&
      (timeMin!=null? x.minutes<=timeMin : true)
    );
    out.push(...premium);
  }

  // 2) City ideas (if city selected)
  if(city && cityIdeas[city]){
    const cityList = cityIdeas[city].filter(x=>
      (who==='group'? x.participants>=3 : who==='2'? x.participants===2 : x.participants===1) &&
      (maxEur!=null? x.eur<=maxEur : true) &&
      (timeMin!=null? x.minutes<=timeMin : true) &&
      (kw? x.activity.toLowerCase().includes(kw.toLowerCase()) : true)
    );
    out.push(...cityList);
  }

  // 3) API ideas (mapped price→€ approx and random minutes)
  const filters = {};
  if(type && type!=='quick') filters.type = type;
  if(who==='1' || who==='2') filters.participants = who;
  if(advanced){
    filters.maxprice = advanced.maxprice;
    filters.minaccessibility = advanced.minaccessibility;
    filters.maxaccessibility = advanced.maxaccessibility;
  }
  const tries=Math.max(count*3,12);
  for(let i=0;i<tries && out.length<count;i++){
    let act;
    try{
      const p=new URLSearchParams(filters); p.set('_',Date.now()+i);
      act=await fetchJSON('https://www.boredapi.com/api/activity?'+p.toString());
      if(!act||!act.activity) throw 0;
      const eur = Math.round((act.price||0)*100);
      const minutes = [10,15,20,30,45,60][Math.floor(Math.random()*6)];
      act = {activity:act.activity, type:act.type, participants:act.participants, eur, minutes};
      // time/budget/keyword post-filter
      if(maxEur!=null && eur>maxEur) continue;
      if(timeMin!=null && minutes>timeMin) continue;
      if(kw && !act.activity.toLowerCase().includes(kw.toLowerCase())) continue;
      if(who==='group' && act.participants<3) continue;
      out.push(act);
    }catch(_){
      // fallback
      const fb = fallbackIdeas[Math.floor(Math.random()*fallbackIdeas.length)];
      if(maxEur!=null && fb.eur>maxEur) continue;
      if(timeMin!=null && fb.minutes>timeMin) continue;
      if(kw && !fb.activity.toLowerCase().includes(kw.toLowerCase())) continue;
      out.push(fb);
    }
  }

  // 4) Quick local ideas as last resort
  if(out.length===0 && type==='quick'){
    const quick = ['Drink water','Plan a 1-minute meal','Do 10 deep breaths','Wipe your phone screen'];
    out.push(...quick.map(q=>({activity:q, type:'quick', participants:1, eur:0, minutes:5})));
  }

  // Unique by text
  const seen=new Set(); const unique=out.filter(x=>{const k=x.activity.toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true;});
  return unique.slice(0, count);
}

function onActivities(){
  const form=$('#filters'), results=$('#results');
  if(!form||!results) return;

  // bind euro output
  const eur=$('#eur'), eurOut=$('#eurOut'); if(eur&&eurOut){ eur.addEventListener('input',()=>eurOut.textContent=`${eur.value}€`); eurOut.textContent=`${eur.value}€`; }
  const maxprice=$('#maxprice'), maxpriceOut=$('#maxpriceOut'); if(maxprice&&maxpriceOut){ maxprice.addEventListener('input',()=>maxpriceOut.textContent=maxprice.value); }

  $('#clearBtn').addEventListener('click',()=>{ form.reset(); results.innerHTML=''; localStorage.removeItem('premium_unlocked'); setupPremium(); if(eurOut){ eurOut.textContent='20€'; } if(maxpriceOut){ maxpriceOut.textContent='0.7'; } });

  setupPremium();

  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    results.innerHTML=`<div class="card"><p class="muted"><span class="spinner"></span>Finding ideas…</p></div>`;
    const type = $('#type').value;
    const city = $('#city').value;
    const who = (document.querySelector('input[name="who"]:checked')||{}).value || '1';
    const kw = ($('#keyword')?.value || '').trim();
    const timeMin = parseInt($('#time').value || '30', 10);
    const maxEur = parseInt($('#eur').value || '20', 10);
    const count = Math.max(1, Math.min(12, parseInt($('#count').value || '6', 10)));

    let advanced=null;
    const details=document.querySelector('details');
    if(details && details.open){
      advanced = {
        maxprice: $('#maxprice').value,
        minaccessibility: $('#minaccessibility').value,
        maxaccessibility: $('#maxaccessibility').value
      };
    }

    const items = await buildList(type, who, kw, city, maxEur, timeMin, count, advanced);
    results.innerHTML='';
    if(!items.length){ results.innerHTML=`<div class="card"><p>No results. Try another city, lower budget or more time.</p></div>`; return; }
    const frag=document.createElement('div');
    frag.innerHTML=items.map(renderCard).join('');
    results.append(...frag.children);
    attachCardActions(results);
    items.forEach(x=>saveHistoryText(x.activity));
  });
}

document.addEventListener('DOMContentLoaded', ()=>{
  setNav(); onIndex(); onActivities();
});