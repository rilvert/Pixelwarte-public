'use strict';
const $ = (s, root=document) => root.querySelector(s);
const all = (s, root=document) => Array.from(root.querySelectorAll(s));
const icons = {
  studio:'<rect x="3" y="4" width="18" height="15" rx="2"/><path d="M3 9h18m-12 0v10"/>',
  pulse:'<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  plug:'<path d="m8 3 4 4m4-4 4 4m-4-3-7 7m9-5-7 7m-4-4 7 7-3 3a5 5 0 0 1-7-7l3-3Zm-3 12 3-3"/>',
  bell:'<path d="M5 16h14l-2-3V9a5 5 0 0 0-10 0v4l-2 3Zm5 3c1 2 3 2 4 0"/>',
  gpt:'<g fill="none" stroke-width="1.9"><path id="petal" d="m12 7 4 2v5l-4 2-4-2V9l7-4c3-2 6 1 5 4"/><path d="m17 5-2-2c-3-2-6-1-7 2-4-1-7 3-5 7-2 4 1 8 5 8 2 3 6 3 9 0 4 0 6-4 4-7 2-3 0-7-3-8"/></g>',
  claude:'<g stroke="#dda586" stroke-width="2"><path d="m12 2 .4 20M2 12l20 .2M5 5l14 14M5 19 19 5M8 3l8 18M3 8l18 8M3 16l18-8M8 21l8-18"/></g>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="3.3"/>', play:'<path d="m7 4 13 8-13 8z"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 2c2 1 3 3 3 6"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
  office:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3m-4 0h8"/>',
  library:'<path d="M3 4c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2zM12 6v14"/>',
  cats:'<circle cx="4.5" cy="10" r="1.7"/><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="19.5" cy="10" r="1.7"/><path d="M7 16c1-2 3-4 5-4s4 2 5 4c3 4-2 5-5 3-3 2-8 1-5-3Z"/>',
  cafe:'<path d="M4 9h13v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9Zm13 1h2a2 2 0 0 1 0 4h-2M3 21h16M8 6V3m5 3V3"/>',
  palette:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 17.5h7m-3.5-3.5v7"/>',
  magic:'<path d="M12 2v8m-4-4h8m2 5v5m-2.5-2.5h5M3 18l9-9 3 3-9 9z"/>',
  sea:'<path d="M9.5 21 11 9h2l1.5 12M9 9h6m-4.5 0V6h3v3M10 6l2-2 2 2M8.5 7.5 3 6m12.5 1.5L21 6M5 21h14"/>',
  train:'<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14M9 13.5h.01M15 13.5h.01M8 21l2-4m6 4-2-4"/>',
  sound:'<path d="M11 5 6 9H3v6h3l5 4zm4 4a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  muted:'<path d="M11 5 6 9H3v6h3l5 4zm5 5 5 5m0-5-5 5"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  camp:'<path d="M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8Z"/><path d="m4 21 16-3M4 18l16 3"/>',
  tavern:'<path d="M5 8h10v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8Zm10 3h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2M5 8c0-3 2-4 5-4s5 1 5 4M8 12v6m4-6v6"/>',
  tower:'<path d="M3 20h18M7 20l4-15c.5-2 2.5-2 3 0l1 4 3-1-2 3 1 9"/><path d="M10 14h4"/>',
  guild:'<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Z"/><path d="M12 8v8m-3-4h6"/>',
  mine:'<path d="m12 3 6 6-6 12-6-12 6-6Zm-6 6h12m-8-6 2 6 2-6"/>',
  open:'<path d="M14 4h6v6m0-6-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
};
function icon(id){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[id]+'</svg>'}
all('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
const classicThemes={office:'Nachtbüro',library:'Bibliothek',cats:'Katzenstube',cafe:'Regencafé',magic:'Magierwerkstatt'};
// Zweites Design "Kiesel" (kiesel.js): eigene Welten und Figuren, umschaltbar, das klassische bleibt unverändert.
const kieselThemes={office:'Dachatelier',library:'Lesesaal',cats:'Sonnenkatzen',cafe:'Sonnenterrasse',magic:'Sternwarte',train:'Panoramawagen'};
// Drittes Design "Abenteuer" (abenteuer.js): Rollenspiel-Helden mit Sticker-Rand und eigenen Welten.
const abenteuerThemes={camp:'Lagerfeuer',tavern:'Taverne',tower:'Magierturm',guild:'Gildenhalle',mine:'Kristallmine'};
// Viertes Design "Klassisch neu" (klassikneu.js): die klassischen Welten neu gemalt, warmes Licht, neue Figuren.
const neuThemes={office:'Abendbüro',library:'Bibliothek',cats:'Katzencafé',cafe:'Kaffeebar',magic:'Magierstube',sea:'Leuchtturmbucht'};
const designs={classic:'Klassisch',neu:'Klassisch neu',kiesel:'Kiesel',abenteuer:'Abenteuer'};
const designArt={classic:()=>window.PixelArt,neu:()=>window.KlassikNeuArt,kiesel:()=>window.KieselArt,abenteuer:()=>window.AbenteuerArt};
const designThemes={classic:classicThemes,neu:neuThemes,kiesel:kieselThemes,abenteuer:abenteuerThemes};
let design='classic';
try{const saved=localStorage.getItem('pixelwarte.design');if(Object.hasOwn(designs,saved))design=saved}catch{}
if(!designArt[design]())design='classic';
const Art=()=>designArt[design]()||PixelArt;
let themes=designThemes[design];
const figureStyle='classic';
const labels={work:'Arbeitet',rest:'Pause',input:'Rückfrage',open:'Offen',done:'Fertig'};
const providers={gpt:'Codex',claude:'Claude'};
const views=['gpt','claude','split'];
const seed=[
 ['Nova','Entwicklung','Prüft die Komponenten im Frontend.','work'],
 ['Atlas','Recherche','Vergleicht die Ergebnisse der Quellensuche.','work'],
 ['Juno','Design','Stimmt die Farbpalette für das Interface ab.','input'],
 ['Milo','Code-Review','Hat die letzte Codeprüfung abgeschlossen.','rest'],
 ['Pip','Qualitätssicherung','Testet die Navigation im neuen Layout.','work'],
 ['Sora','Dokumentation','Hat die Projektnotizen aktualisiert.','rest'],
 ['Ada','Architektur','Skizziert die Schnittstellen für den neuen Dienst.','work'],
 ['Finn','Analyse','Sortiert die Ergebnisse der Auswertung.','work'],
 ['Lumi','Redaktion','Hat die Textfassung abgegeben.','rest'],
 ['Remy','Integration','Prüft die Verbindung zum Testdienst.','work']
];
const demo=seed.map(([name,role,task,status],index)=>({id:'demo-'+index,index,provider:index<6?'gpt':'claude',name,role,task,status,question:index===2?'Soll ich die violette Farbpalette für die Bibliothek übernehmen?':'',next:Date.now()+(24+index*6+Math.random()*18)*1000}));
let data=demo,provider='gpt',theme='office',source='demo',providerInfo={},lastSuccess=0,connectionError=false;
try{theme=localStorage.getItem('pixelwarte.theme')||theme}catch{}
if(!Object.hasOwn(themes,theme))theme=Object.keys(themes)[0];
try{const saved=localStorage.getItem('pixelwarte.view');if(views.includes(saved))provider=saved}catch{}
let expanded=false,selectedId=null,events=[],positions=[],elapsed=0,lastFrame=0,prevClock=0,lastPaint='';
let drag=null; // laufendes Umsetzen per Drag & Drop (siehe "Plätze umsetzen")
const bridge=window.webkit?.messageHandlers?.pixelwarte;
const local=Boolean(bridge);
const staticLabels=all('[data-l10n]').map(element=>[element,null,element.textContent]);
for(const attr of ['aria-label','title']){
 for(const element of all('[data-l10n-'+attr+']'))staticLabels.push([element,attr,element.getAttribute(attr)]);
}
function renderLanguage(){
 const language=PixelLocale.language;
 document.documentElement.lang=language;
 $('#language').value=language;
 for(const [element,attr,label] of staticLabels){
  if(attr)element.setAttribute(attr,t(label));
  else element.textContent=t(label);
 }
 updateNumberFormats();
 renderAtmo();
 renderSound();
 renderPause();
 renderExpandButton();
 renderCards();
 render();
 if(expanded)fitExpanded();
 if(bridge)void bridge.postMessage({op:'language',language}).then(syncAttention).catch(()=>{});
}
const sourceNames={codexEvents:'Codex / Work · Sitzungen',claudeEvents:'Claude Code · Sitzungen',gpt:'Codex-Terminal',claude:'Claude-Terminal',codex:'Codex / Work · Fenster',chatgpt:'ChatGPT · Fenster',claudeApp:'Claude · Fenster'};
let savedSources={};
try{savedSources=JSON.parse(localStorage.getItem('pixelwarte.connections')||'{}')||{}}catch{}
const sourceSettings={live:savedSources.live??local,sources:{
 codexEvents:savedSources.gptApps!==false,claudeEvents:savedSources.claudeApp!==false,
 gpt:savedSources.terminal===true,claude:savedSources.terminal===true,
 codex:savedSources.gptApps!==false&&savedSources.windows!==false,
 chatgpt:savedSources.gptApps!==false&&savedSources.windows!==false,
 claudeApp:savedSources.claudeApp!==false&&savedSources.windows!==false
}};
for(const key of Object.keys(sourceNames)){
 if(typeof savedSources.sources?.[key]==='boolean')sourceSettings.sources[key]=savedSources.sources[key];
}
let sourceDetails={},accessGranted=false,lastConnectError='';
const persistSources=()=>{try{localStorage.setItem('pixelwarte.connections',JSON.stringify(sourceSettings))}catch{}};
function enabledSources(){
 return Object.keys(sourceNames).filter(key=>sourceSettings.sources[key]);
}
async function syncEventSources(){
 if(!bridge)return;
 const sources=[];
 if(sourceSettings.sources.codexEvents)sources.push('codex');
 if(sourceSettings.sources.claudeEvents)sources.push('claude');
 try{
  if(await bridge.postMessage({op:'event-sources',sources})===true)return;
 }catch{}
 const message=$('#connectMsg');
 if(message)message.textContent=t('Die Auswahl ist sichtbar, konnte aber nicht an den Ereignisempfänger übergeben werden.');
}
const autoLive=local && sourceSettings.live;
const dialog=$('#dialog'),content=$('#dialogContent'),scene=$('#scene');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const ageNames = ['Jung','Erwachsen','Reif','Senior'];
let formatTokens,formatPercent;
function updateNumberFormats(){
 formatTokens=new Intl.NumberFormat(PixelLocale.locale).format;
 formatPercent=new Intl.NumberFormat(PixelLocale.locale,{style:'percent',maximumFractionDigits:1}).format;
}
let prefs = {};
try { prefs = JSON.parse(localStorage.getItem('pixelwarte.team') || '{}') || {} } catch {}
prefs.aliases ||= {};
prefs.hidden ||= {};
prefs.appearances ||= {};
prefs.cats ||= {}; // gewählte Katzenart pro Design und Agent: 'design:id' -> Index in catAppearances
prefs.fish ||= {}; // gewählter Fisch in der Leuchtturmbucht pro Design und Agent: 'design:id' -> Index in fishAppearances
const IDLE_OPTIONS=[[5,'5 Minuten'],[15,'15 Minuten'],[30,'30 Minuten'],[60,'1 Stunde'],[120,'2 Stunden'],[240,'4 Stunden'],[480,'8 Stunden'],[720,'12 Stunden'],[1440,'1 Tag'],[0,'Immer anzeigen']];
prefs.idleMinutes = IDLE_OPTIONS.some(([k])=>k===prefs.idleMinutes) ? prefs.idleMinutes : 15;
const LIST_DAYS = [1,2,3,7,14];
prefs.listDays = LIST_DAYS.includes(prefs.listDays) ? prefs.listDays : 1;
prefs.statusSound = prefs.statusSound!==false;
let paused=typeof prefs.animationPaused==='boolean' ? prefs.animationPaused : matchMedia('(prefers-reduced-motion:reduce)').matches;
const idleSince = new Map();
const contextSeeds = [11500,45500,72600,132000,29800,3800,182000,60800,17700,5200];
function savePrefs(){
  try { localStorage.setItem('pixelwarte.team',JSON.stringify(prefs)) }
  catch { announce(t('Für diese Ansicht übernommen. Der Browser konnte die Änderung nicht dauerhaft speichern.')) }
}
// Notizen und Todos pro Agent, gespeichert unter pixelwarte.notes: id -> {text, todos:[{t,done}]}
let notes={};
try{notes=JSON.parse(localStorage.getItem('pixelwarte.notes')||'{}')||{}}catch{}
const noteOf=id=>{const n=notes[id];return {text:typeof n?.text==='string'?n.text:'',todos:Array.isArray(n?.todos)?n.todos.filter(t=>t&&typeof t.t==='string').map(t=>({t:t.t,done:!!t.done})):[]}};
function saveNote(id,n){
  if(!n.text.trim()&&!n.todos.length)delete notes[id];else notes[id]=n;
  try{localStorage.setItem('pixelwarte.notes',JSON.stringify(notes))}catch{announce(t('Die Notiz konnte nicht dauerhaft gespeichert werden.'))}
}
function noteBadge(id){const n=noteOf(id),open=n.todos.filter(t=>!t.done).length;return open?' · <span class="todoNote">☐ '+esc(t('{count} offen',{count:open}))+'</span>':n.text.trim()?` · <span class="todoNote">✎ ${t('Notiz')}</span>`:''}
function notesHTML(id){
  return `<section class="agentNotes">
    <h3>${t('Todos')} <span class="todoCount" id="todoCount"></span></h3>
    <ul class="todoList" id="todoList"></ul>
    <form id="todoForm"><div class="nameEdit">
      <input id="todoInput" maxlength="200" autocomplete="off" placeholder="${t('Neues Todo …')}" aria-label="${t('Neues Todo')}">
      <button class="btn" type="submit">${t('Hinzufügen')}</button>
    </div></form>
    <h3><label for="noteText">${t('Notizen')}</label></h3>
    <textarea id="noteText" rows="4" maxlength="5000" placeholder="${t('Notizen zu diesem Agenten …')}">${esc(noteOf(id).text)}</textarea>
    <p class="hint">${t('Wird automatisch auf diesem Mac gespeichert.')}</p>
  </section>`;
}
function setupNotes(id){
  const list=$('#todoList');if(!list)return;
  const draw=focusIndex=>{
    const n=noteOf(id),done=n.todos.filter(t=>t.done).length;
    $('#todoCount').textContent=n.todos.length?t('{done}/{count} erledigt',{done,count:n.todos.length}):'';
    list.innerHTML=n.todos.length?n.todos.map((item,i)=>'<li class="todoItem'+(item.done?' done':'')+'"><label><input type="checkbox" data-todo="'+i+'"'+(item.done?' checked':'')+'><span>'+esc(item.t)+'</span></label><button type="button" class="todoDel" data-todo-del="'+i+'" aria-label="'+esc(t('Todo löschen: {name}',{name:item.t}))+`" title="${t('Löschen')}">×</button></li>`).join(''):`<li class="todoEmpty hint">${t('Noch keine Todos.')}</li>`;
    if(focusIndex!==undefined)list.querySelector('[data-todo="'+focusIndex+'"]')?.focus();
  };
  const change=(fn,focusIndex)=>{const n=noteOf(id);fn(n);saveNote(id,n);draw(focusIndex);render()};
  list.onchange=e=>{const i=Number(e.target.dataset.todo);if(Number.isInteger(i))change(n=>{if(n.todos[i])n.todos[i].done=e.target.checked},i)};
  list.onclick=e=>{const b=e.target.closest('[data-todo-del]');if(!b)return;change(n=>n.todos.splice(Number(b.dataset.todoDel),1));$('#todoInput').focus();announce(t('Todo gelöscht.'))};
  $('#todoForm').onsubmit=e=>{e.preventDefault();const input=$('#todoInput'),value=input.value.trim();if(!value){input.focus();return}change(n=>n.todos.push({t:value,done:false}));input.value='';input.focus();announce(t('Todo hinzugefügt.'))};
  const text=$('#noteText');
  text.oninput=()=>{const n=noteOf(id);n.text=text.value;saveNote(id,n)};
  text.onchange=()=>render();
  draw();
}
function playStatusTone(changes){
 if(!prefs.statusSound||!bridge)return;
 const status=['input','done','work','rest','open'].find(s=>changes.includes(s));
 if(status==='input'&&source==='local')return; // Native attention panel owns the input tone.
 if(status)void bridge.postMessage({op:'status-tone',status}).catch(()=>{});
}
function renderSound(){
 const button=$('#statusSound');
 button.innerHTML=icon(prefs.statusSound?'sound':'muted');
 button.setAttribute('aria-pressed',String(prefs.statusSound));
 button.title=prefs.statusSound?t('Statustöne ausschalten'):t('Statustöne einschalten');
}
function contextPressure(tokens,limit){
  return Number.isFinite(tokens) && tokens>=0 && Number.isFinite(limit) && limit>0
    ? Math.min(1,tokens/limit) : null;
}
function ageStage(pressure){
  if(pressure==null)return null;
  if(pressure>=0.9)return 3;
  if(pressure>=0.75)return 2;
  return pressure>=0.5?1:0;
}
function decorate(a){
  a.contextPressure=contextPressure(a.contextTokens,a.contextLimit);
  a.ageStage=ageStage(a.contextPressure);
  if(a.status!=='rest') idleSince.delete(a.id);
  else if(!idleSince.has(a.id)){const t=Date.parse(a.updatedAt);idleSince.set(a.id,Number.isFinite(t)?Math.min(t,Date.now()):Date.now())}
  return a;
}
function applyWindowInput(agent){
  const cue=agent.windowInput;
  if(!cue || !sourceSettings.sources[cue.sourceKey] || (agent.status==='input'&&agent.inputConfirmed===true))return agent;
  return {...agent,beforeWindow:agent,status:'input',inputConfirmed:true,task:cue.task,question:cue.task};
}
demo.forEach((a,i)=>{a.contextTokens=contextSeeds[i];a.contextLimit=200000;decorate(a)});
demo[0].helpers=[{id:'demo-h0',name:'Unteragent · Tests',status:'work'},{id:'demo-h1',name:'Unteragent · Suche',status:'rest'}];
demo[demo.length-1].helpers=[{id:'demo-h2',name:'Unteragent · Prüfung',status:'work'}];
function originalName(a){
  if(a.id.startsWith('demo-h'))return t(a.name);
  if(a.hasTitle===false&&a.name.startsWith('Unteragent · '))return t('Unteragent')+a.name.slice('Unteragent'.length);
  return a.name;
}
const nameOf = a => prefs.aliases[a.id] || originalName(a);
function roleOf(a){
 const suffix=' · Fenster';
 return a.estimated&&a.role?.endsWith(suffix)
   ? t('{app} · Fenster',{app:a.role.slice(0,-suffix.length)})
   : t(a.role);
}
// Unteragenten sitzen nicht selbst im Raum, sondern hängen als Helfer an ihrem Hauptagenten.
const isSub = a => Boolean(a?.parentId) || /Unteragent$/.test(a?.role||'');
const helperCount = n => t(n===1?'{count} Unteragent':'{count} Unteragenten',{count:n});
const helperKey = a => (a?.helpers||[]).map(h=>h.id+':'+h.status).join('|');
let appearances=Art().appearances;
let catLooks=Art().catAppearances||[];
const catKey=id=>design+':'+id;
const manualCat=id=>{const v=prefs.cats[catKey(id)];return Number.isInteger(v)&&v>=0&&v<catLooks.length?v:undefined};
let fishLooks=Art().fishAppearances||[];
const manualFish=id=>{const v=prefs.fish[catKey(id)];return Number.isInteger(v)&&v>=0&&v<fishLooks.length?v:undefined};
// Welten mit Tieren statt Figuren: Katzen (cats) oder Fische (sea, Leuchtturmbucht in Klassisch neu).
const petKind=()=>theme==='cats'?'cats':theme==='sea'&&fishLooks.length?'fish':null;
// Automatische Fische: möglichst verschiedene Arten (shape) gleichzeitig, pro Agent gemerkt.
const autoFish=new Map();
try{for(const [id,v] of JSON.parse(localStorage.getItem('pixelwarte.fishLooks')||'[]').slice(-256))if(typeof id==='string'&&Number.isInteger(v))autoFish.set(id,v)}catch{}
function assignFish(agents){
  const n=fishLooks.length,shape=i=>fishLooks[i]?.shape,used=new Set(),shapes=new Set();
  if(!n)return;
  for(const a of agents){const m=manualFish(a.id);if(m!==undefined){used.add(m);shapes.add(shape(m))}}
  let changed=false;
  for(const a of agents){
    if(manualFish(a.id)!==undefined)continue;
    const prev=autoFish.get(a.id);
    if(Number.isInteger(prev)&&prev>=0&&prev<n&&!used.has(prev)&&!shapes.has(shape(prev))){used.add(prev);shapes.add(shape(prev));continue}
    const start=(manualLook(a.id)??automaticLooks.get(a.id)??preferredLook(a.id))%n;
    const free=fishLooks.map((_,o)=>(start+o)%n).filter(i=>!used.has(i));
    const pick=free.find(i=>!shapes.has(shape(i)))??free[0]??start;
    if(pick!==prev){autoFish.delete(a.id);autoFish.set(a.id,pick);changed=true}
    used.add(pick);shapes.add(shape(pick));
  }
  if(changed){while(autoFish.size>256)autoFish.delete(autoFish.keys().next().value);try{localStorage.setItem('pixelwarte.fishLooks',JSON.stringify([...autoFish]))}catch{}}
}
const automaticLooks=new Map();
const validLook=value=>Number.isInteger(value)&&value>=0&&value<appearances.length;
try{
  const stored=JSON.parse(localStorage.getItem('pixelwarte.appearances')||'[]');
  for(const entry of stored.slice(-256)){
    if(Array.isArray(entry)&&typeof entry[0]==='string'&&validLook(entry[1]))automaticLooks.set(entry[0],entry[1]);
  }
}catch{}
function preferredLook(id){
  let hash=2166136261;
  for(let i=0;i<id.length;i++)hash=Math.imul(hash^id.charCodeAt(i),16777619);
  return (hash>>>0)%appearances.length;
}
const manualLook=id=>validLook(prefs.appearances[id])?prefs.appearances[id]:undefined;
function assignAppearances(agents){
  const used=new Set(agents.map(a=>manualLook(a.id)).filter(validLook));
  const styles=new Set([...used].map(index=>appearances[index].shape));
  const waiting=[];
  for(const a of agents){
    if(manualLook(a.id)!==undefined)continue;
    const saved=automaticLooks.get(a.id);
    if(!validLook(saved)||used.has(saved)){waiting.push(a.id);continue;}
    used.add(saved);
    styles.add(appearances[saved].shape);
  }
  for(const id of waiting){
    const start=preferredLook(id);
    const candidates=appearances.map((_,offset)=>(start+offset)%appearances.length).filter(index=>!used.has(index));
    const choice=candidates.find(index=>!styles.has(appearances[index].shape))??candidates[0]??start;
    used.add(choice);
    styles.add(appearances[choice].shape);
    automaticLooks.delete(id);
    automaticLooks.set(id,choice);
  }
  if(waiting.length){
    while(automaticLooks.size>256)automaticLooks.delete(automaticLooks.keys().next().value);
    try{localStorage.setItem('pixelwarte.appearances',JSON.stringify([...automaticLooks]))}catch{}
  }
}
const figureIndex=a=>{
  if(theme==='cats')return manualCat(a.id)??a.index;
  const look=manualLook(a.id)??automaticLooks.get(a.id)??preferredLook(a.id);
  // In der Leuchtturmbucht wird aus der Figur ein Fisch (gleiche Figur, gleicher Fisch), ausser er ist von Hand gewählt.
  return petKind()==='fish'?(manualFish(a.id)??autoFish.get(a.id)??look%fishLooks.length):look;
};
const waitingCompletions = new Map();
const observedCompletions = new Map();
const observingSince = Date.now() / 1000;
try {
  const saved = JSON.parse(localStorage.getItem('pixelwarte.completions') || '[]');
  for (const agent of saved) {
    if (Object.hasOwn(providers,agent.provider) && Object.hasOwn(sourceNames,agent.sourceKey) && typeof agent.id==='string') {
      waitingCompletions.set(agent.id,agent);
    }
  }
} catch {}
function saveCompletions(){
  const records=[...waitingCompletions.values()].filter(a=>a.sourceKey).map(({markedAt,...record})=>record);
  try{localStorage.setItem('pixelwarte.completions',JSON.stringify(records))}catch{}
}
function markFinished(a){
  waitingCompletions.set(a.id,{
    id:a.id, index:a.index, name:a.name, hasTitle:a.hasTitle, role:a.role, estimated:a.estimated, provider:a.provider, sourceKey:a.sourceKey,
    status:'rest', task:'Hat die letzte Aufgabe abgeschlossen.', markedAt:Date.now()
  });
  saveCompletions();
  pushEvent({...a,status:'done'},'hat die Aufgabe abgeschlossen.');
  announce(t('{name} ist fertig.',{name:nameOf(a)}));
}
// Agenten ohne Aktivität seit prefs.listDays Tagen verschwinden ganz (Szene, Liste, Sichtbarkeit).
function lastActive(a){const t=Date.parse(a.updatedAt);return Number.isFinite(t)?t:(Number.isFinite(a.markedAt)?a.markedAt:Date.now())}
const expired=a=>a.status!=='work'&&a.status!=='input'&&Date.now()-lastActive(a)>prefs.listDays*864e5;
function teamAgents(){
  if(source==='demo')return data;
  const live=new Set(data.map(a=>a.id));
  const retained=[...waitingCompletions.values()].filter(a=>sourceSettings.sources[a.sourceKey]&&!live.has(a.id)&&!isSub(a));
  return [...data,...retained].filter(a=>!expired(a));
}
const inView = a => provider==='split' || a.provider===provider;
const displayStatus = a => waitingCompletions.has(a.id) && a.status!=='input' ? 'done' : a.status;
const inScene = a => displayStatus(a)!=='open'; // nur Figuren, die in der Szene sitzen
function hiddenReason(a){
  if(prefs.hidden[a.id]) return t('Manuell ausgeblendet');
  if(displayStatus(a)==='rest' && prefs.idleMinutes && Date.now()-(idleSince.get(a.id)??Date.now()) >= prefs.idleMinutes*60000) return t('Längere Pause');
  return '';
}
// Ausgeblendete Agenten wieder zeigen: manuelles Ausblenden aufheben, Pausen-Uhr neu starten.
function showAgent(id){
  const a=teamAgents().find(agent=>agent.id===id);
  delete prefs.hidden[id];
  if(idleSince.has(id))idleSince.set(id,Date.now());
  savePrefs();
  render();
  announce(t('{name} wieder eingeblendet.',{name:a?nameOf(a):t('Agent')}));
}
// Sitzung in Claude bzw. Codex öffnen. Die URL baut die native App (op 'open-session'), hier nur Quelle + UUID.
function openTarget(a){
  if(!bridge||!a)return null;
  const k=a.sourceKey;
  if(k==='claudeEvents')return {source:'claude',target:a.openId||'',app:'Claude'};
  if(k==='codexEvents')return {source:'codex',target:a.openId||'',app:'Codex'};
  if(k==='claudeApp')return {source:'claudeApp',target:'',app:'Claude'};
  if(k==='codex')return {source:'codex',target:'',app:'Codex'};
  if(k==='chatgpt')return {source:'chatgpt',target:'',app:'ChatGPT'};
  return null;
}
function openButton(a,cls,text){
  const target=openTarget(a);
  if(!target)return '';
  const label=t('In {app} öffnen',{app:target.app});
  return '<button type="button" class="'+cls+'" data-open-agent="'+esc(a.id)+'" aria-label="'+esc(nameOf(a)+' – '+label)+'" title="'+esc(label)+'">'+icon('open')+(text?esc(label):'')+'</button>';
}
async function openSession(id){
  const a=teamAgents().find(agent=>agent.id===id)||data.find(agent=>agent.id===id);
  const target=openTarget(a);
  if(!target)return;
  try{
    const r=await bridge.postMessage({op:'open-session',source:target.source,target:target.target});
    if(r?.ok&&dialog.open&&selectedId===id)dialog.close();
    const values={app:target.app,name:nameOf(a)};
    announce(t(!r?.ok?'{app} konnte nicht geöffnet werden.':r.exact?'{name} wird in {app} geöffnet.':'{app} geöffnet. Die Sitzung selbst wurde nicht gefunden.',values));
  }catch{announce(t('Diese Pixelwarte-Version kann Sitzungen noch nicht öffnen.'))}
}
const teamLimit=10;
const sharedLimit=5;
const seatLimits={gpt:teamLimit,claude:teamLimit,'shared-gpt':sharedLimit,'shared-claude':sharedLimit};
const seats=Object.fromEntries(Object.keys(seatLimits).map(key=>[key,new Map()]));
const seatMemory=Object.fromEntries(Object.keys(seatLimits).map(key=>[key,new Map()]));
const seatGroup = (room,shared) => shared?'shared-'+room:room;
try{
  const saved=JSON.parse(localStorage.getItem('pixelwarte.seats')||'{}');
  for(const room of Object.keys(seats)){
    for(const entry of (Array.isArray(saved?.[room])?saved[room].slice(-128):[])){
      if(!Array.isArray(entry))continue;
      const [id,seat]=entry;
      if(typeof id==='string'&&Number.isInteger(seat)&&seat>=0&&seat<seatLimits[room])seatMemory[room].set(id,seat);
    }
  }
}catch{}
function selectTeam(eligible,shared){
  const rank={input:0,done:1,work:2,rest:3,open:4};
  const ranked=[...eligible].sort((a,b)=>rank[displayStatus(a)]-rank[displayStatus(b)]
    || Number(seats[seatGroup(b.provider,shared)].has(b.id))-Number(seats[seatGroup(a.provider,shared)].has(a.id)));
  return shared
    ? Object.keys(providers).flatMap(room=>ranked.filter(a=>a.provider===room).slice(0,sharedLimit))
    : ranked.slice(0,teamLimit);
}
function visibleTeam(chosen=selectTeam(teamAgents().filter(a=>!hiddenReason(a)),provider==='split')){
  let remembered=false;
  for(const room of Object.keys(providers)){
    const key=seatGroup(room,provider==='split');
    const assignments=seats[key];
    const roomAgents=chosen.filter(a=>a.provider===room);
    const ids=new Set(roomAgents.map(a=>a.id));
    for(const id of assignments.keys())if(!ids.has(id))assignments.delete(id);
    const previous=seatMemory[key];
    const used=new Set(assignments.values());
    for(const a of roomAgents){
      const wanted=previous.get(a.id);
      if(assignments.has(a.id)||wanted===undefined||used.has(wanted))continue;
      assignments.set(a.id,wanted);
      used.add(wanted);
    }
    const free=Array.from({length:seatLimits[key]},(_,i)=>i).filter(i=>!used.has(i));
    for(const a of roomAgents){
      if(!assignments.has(a.id)){
        const seat=free.shift();
        assignments.set(a.id,seat);
        previous.delete(a.id);
        previous.set(a.id,seat);
        if(previous.size>128)previous.delete(previous.keys().next().value);
        remembered=true;
      }
      a.seat=assignments.get(a.id);
    }
  }
  if(remembered)saveSeats();
  return chosen.sort((a,b)=>a.seat-b.seat);
}
function saveSeats(){
  const saved=Object.fromEntries(Object.entries(seatMemory).map(([key,memory])=>[key,[...memory]]));
  try{localStorage.setItem('pixelwarte.seats',JSON.stringify(saved))}catch{}
}
const active=()=>visibleTeam().filter(inView);

function pushEvent(a,message,at=Date.now(),details){
 const alias=prefs.aliases[a.id];
 events.unshift({at,id:a.id,name:alias||a.name,hasTitle:alias?true:a.hasTitle,provider:a.provider,status:a.status,message,details});
 events.length=Math.min(events.length,80);
}
function seedHistory(){events=[];pushEvent(demo[0],'arbeitet am Frontend.',Date.now()-101000);pushEvent(demo[3],'macht eine Pause.',Date.now()-54000);pushEvent(demo[2],'braucht deine Eingabe.',Date.now()-17000)}
seedHistory();
function announce(s){$('#announce').textContent=s}
function badge(status,estimated=false){return '<span class="badge '+status+'"><i class="statusDot '+status+'"></i>'+t(labels[status])+(estimated&&status!=='open'?' ~':'')+'</span>'}
const dismissFinishLabel=a=>t('{name}, Fertigmeldung ausblenden',{name:nameOf(a)});
function member(a){
 const finished=waitingCompletions.has(a.id);
 const status=finished&&a.status==='rest'?'':badge(a.status,a.estimated&&a.inputConfirmed!==true);
 const completion=finished?'<button type="button" class="finishedTag" data-dismiss-finish="'+esc(a.id)+
   '" aria-label="'+esc(dismissFinishLabel(a))+`" title="${t('Fertigmeldung ausblenden')}">✓ ${t('Fertig')}</button>`:'';
 return '<div class="agentEntry'+(a.status==='rest'&&!finished?' restingAgent':'')+'"><button type="button" data-id="'+esc(a.id)+'" class="agentRow"><span class="portrait"><canvas data-avatar="'+figureIndex(a)+'" data-age="'+(a.ageStage??'')+'" width="32" height="32"></canvas></span><span class="agentText"><strong>'+esc(nameOf(a))+'</strong><small>'+esc(roleOf(a))+(a.helpers?.length?' · <span class="helperNote">+'+esc(helperCount(a.helpers.length))+'</span>':'')+noteBadge(a.id)+'</small></span>'+status+'</button>'+completion+openButton(a,'openAgent',false)+'</div>';
}
// Ausgeblendete Agenten bleiben unten in der Liste, grau, mit Knopf zum Einblenden.
function hiddenMember(a){
 const reason=prefs.hidden[a.id]?t('Ausgeblendet'):t('Längere Pause · ausgeblendet');
 return '<div class="agentEntry hiddenAgent"><button type="button" data-id="'+esc(a.id)+`" class="agentRow" title="${t('Ausgeblendet · Details öffnen')}"><span class="portrait"><canvas data-avatar="`+figureIndex(a)+'" data-age="'+(a.ageStage??'')+'" width="32" height="32"></canvas></span><span class="agentText"><strong>'+esc(nameOf(a))+'</strong><small>'+esc(roleOf(a))+' · '+esc(reason)+noteBadge(a.id)+'</small></span></button><button type="button" class="showAgent" data-show-agent="'+esc(a.id)+'" aria-label="'+esc(t('{name} einblenden',{name:nameOf(a)}))+`" title="${t('Wieder in der Szene zeigen')}">${t('Einblenden')}</button></div>`;
}
function portraits(root){all('[data-avatar]',root).forEach(c=>Art().avatar(c,Number(c.dataset.avatar),c.dataset.age===''?null:Number(c.dataset.age),theme,figureStyle))}
function eventsHTML(rows){
 if(!rows.length)return `<p class="empty">${t('Hier erscheinen die nächsten Statuswechsel.')}</p>`;
 return rows.map(event=>{
  const time=new Date(event.at).toLocaleTimeString(PixelLocale.locale,{hour:'2-digit',minute:'2-digit'});
  const values=event.details?{age:t(ageNames[event.details.ageStage])}:undefined;
  return `<div class="event"><time>${time}</time><i class="statusDot ${event.status}"></i>
    <p><b>${esc(nameOf(event))}</b> ${esc(t(event.message,values))}</p><span class="providerTag">${providers[event.provider]}</span></div>`;
 }).join('');
}
// Nur neu schreiben, wenn sich der Inhalt geändert hat (spart Layout und verhindert Aufblitzen der Scrollbalken).
function setHTML(el,html){
 if(!el||el._html===html)return false;
 el._html=html;el.innerHTML=html;
 return true;
}
function setText(el,value){const text=String(value);if(el.textContent!==text)el.textContent=text}
function renderFeed(){const filtered=events.filter(inView);setHTML($('#feed'),eventsHTML(filtered.slice(0,3)))}
function paintThumbnails(){all('#cards .themeCard').forEach(b=>Art().thumbnail($('canvas',b),b.dataset.theme,figureStyle))}
function renderCards(){const cards=$('#cards');cards.classList.toggle('six',Object.keys(themes).length>5);renderDesign();cards.innerHTML=Object.entries(themes).map(([key,title])=>'<button data-theme="'+key+'" aria-pressed="'+(key===theme)+'" class="themeCard '+(key===theme?'chosen':'')+'"><div class="thumb"><canvas width="480" height="165"></canvas></div><div class="cardCaption">'+icon(key)+'<span class="cardName">'+esc(t(title))+'</span>'+(key===theme?'<span class="check">'+icon('check')+'</span>':'')+'</div></button>').join('');paintThumbnails()}
function connectionMode(){
 if(source==='demo')return t('Demo läuft');
 if(connectionError)return t('Abruf fehlgeschlagen');
 if(!enabledSources().length)return t('Alle Quellen deaktiviert');
 const windows=data.some(a=>a.estimated);
 const sessions=data.some(a=>!a.estimated);
 if(sessions)return windows?t('Sitzungen + Fenster'):t('Live · Sitzungen');
 if(windows)return t('Fenster · geschätzt');
 return Object.values(sourceDetails).some(info=>info.available||info.configured)?t('Wartet auf Sitzungen'):t('Keine Quelle verbunden');
}
function render(){
 const shared=provider==='split';
 const team=teamAgents();
 const eligible=team.filter(a=>!hiddenReason(a));
 const singleTeam=selectTeam(eligible,false), sharedTeam=selectTeam(eligible,true);
 const visible=visibleTeam(shared?sharedTeam:singleTeam);
 const rows=visible.filter(inView), inputs=data.filter(a=>a.status==='input');
 const rooms=new Set(visible.map(a=>a.provider)).size;
 const drawn=new Set(rows.map(a=>a.id));
 const roster=[...rows,...eligible.filter(a=>inView(a)&&!drawn.has(a.id)&&waitingCompletions.has(a.id))];
 if(theme!=='cats')assignAppearances(roster);
 if(petKind()==='fish')assignFish(roster);
 const count=visible.length;
 const workspaces=t(rooms===1?'{count} Arbeitsbereich':'{count} Arbeitsbereichen',{count:rooms});
 const summary=shared
   ? t(count===1?'{count} Agent im gemeinsamen Büro':'{count} Agenten im gemeinsamen Büro',{count})
   : t(count===1?'{count} Agent in {rooms}':'{count} Agenten in {rooms}',{count,rooms:workspaces});
 setText($('#summary'),summary);
 setText($('#modeText'),connectionMode());
 $('.mode i').style.background=source==='demo'?'var(--purple)':connectionError?'var(--amber)':'var(--lime)';
 setText($('#noticeText'),inputs.length?t(inputs.length===1?'{count} Rückfrage':'{count} Rückfragen',{count:inputs.length}):t('Keine Rückfragen'));
 $('#notice').classList.toggle('none',!inputs.length);
 all('.provider').forEach(b=>{
   const view=b.dataset.provider,selected=view===provider;
   b.classList.toggle('selected',selected);
   if(b.getAttribute('aria-selected')!==String(selected)){
     b.setAttribute('aria-selected',selected);
     b.tabIndex=selected?0:-1;
   }
   setText($('.count',b),(view==='split'?sharedTeam:singleTeam.filter(a=>a.provider===view)).filter(inScene).length);
 });
 $('#layout').classList.toggle('shared',shared);
 if($('#officeTeams').hidden===shared)$('#officeTeams').hidden=!shared;
 setText($('#sceneTitle'),t(themes[theme]));
 setText($('#rosterCount'),String(roster.length).padStart(2,'0'));
 const list=$('#agentList');
 const hiddenAgents=team.filter(a=>inView(a)&&!isSub(a)&&hiddenReason(a));
 const roomRows=room=>{
   const agents=roster.filter(a=>a.provider===room);
   const hiddenRows=hiddenAgents.filter(a=>a.provider===room).map(hiddenMember).join('');
   if(agents.length)return agents.map(member).join('')+hiddenRows;
   const info=providerInfo[room];
   const empty=source==='local'&&info?.available===false ? (info.messages?.map(sourceMessage).join(' · ') || sourceMessage(info.message))
     : data.some(a=>a.provider===room)?t('Alle Figuren in diesem Arbeitsbereich sind ausgeblendet.')
     :t('Keine laufende Sitzung in diesem Arbeitsbereich.');
   return '<p class="empty">'+esc(empty)+'</p>'+hiddenRows;
 };
 const rosterHTML=shared?'<div class="rosterTeams">'+Object.entries(providers).map(([room,title])=>
   '<section><h3 class="teamLabel">'+title+'</h3>'+roomRows(room)+'</section>').join('')+'</div>'
   :roomRows(provider);
 if(setHTML(list,rosterHTML))portraits(list);
 const statuses={work:'bei der Arbeit',rest:'in Pause',input:'Rückfragen',done:'fertig',open:'offen'};
 setHTML($('#statusBar'),Object.entries(statuses).map(([state,label])=>{
   const count=rows.filter(a=>{
     const finished=waitingCompletions.has(a.id);
     return state==='done'?finished:a.status===state&&(state!=='rest'||!finished);
   }).length;
   if(!count&&(state==='done'||state==='open'))return '';
   return '<span class="legend"><i class="statusDot '+state+'"></i>'+(state==='input'?t(count===1?'{count} Rückfrage':'{count} Rückfragen',{count}):count+' '+t(label))+'</span>';
 }).join(''));
 const sceneLabel=t(shared?'{theme} mit Codex links und Claude rechts, je fünf Plätze':'{theme} mit zehn Plätzen für {provider}',
   {theme:t(themes[theme]),provider:providers[provider]});
 if(scene.getAttribute('aria-label')!==sceneLabel)scene.setAttribute('aria-label',sceneLabel);
 lastPaint='';
 paint(rows);
 renderFeed();
}
let stillSceneKey='';
function paint(rows=active()){
 if(drag?.active)rows=rows.filter(a=>a.id!==drag.id); // hochgehobene Figur sitzt gerade nirgends
 const figuresToDraw=rows.map(a=>({
   id:a.id,provider:a.provider,seat:a.seat,index:figureIndex(a),ageStage:a.ageStage,helpers:a.helpers,
   status:a.status==='open'&&waitingCompletions.has(a.id)?'rest':a.status,
   dim:a.status==='rest'&&!waitingCompletions.has(a.id)
 }));
 // Ein neuer Abruf allein erfordert im Standbild kein neues Canvas-Bild.
 const sceneKey=paused ? JSON.stringify([PixelLocale.language,design,theme,provider,window.PixelStretch?.get(),atmo?.settings,
   selectedId,figuresToDraw,rows.map(a=>[nameOf(a),a.status,waitingCompletions.has(a.id)])]) : '';
 if(paused&&sceneKey===stillSceneKey)return;
 positions=Art().draw(scene,theme,figuresToDraw,elapsed,selectedId,provider==='split',figureStyle);
 stillSceneKey=sceneKey;
 const layer=$('#figures');
 const now=Date.now();
 const figures=positions.map(p=>{
   const agent=rows.find(a=>a.id===p.id);
   const finish=waitingCompletions.get(agent.id);
   return {p,agent,finish,celebrating:!paused&&now-finish?.markedAt<950};
 });
 const key=JSON.stringify(figures.map(({p,agent,finish,celebrating})=>
   [p.id,Math.round(p.x*1200),Math.round(p.y*500),agent.status,Boolean(finish),celebrating,agent.helpers?.length||0]));
 if(key===lastPaint)return;
 lastPaint=key;
 if(Array.from(layer.children).map(b=>b.dataset.figureId).join('|')!==positions.map(p=>p.id).join('|')){
   layer.replaceChildren(...positions.map(p=>{
     const figure=document.createElement('div');
     figure.className='sceneFigure';
     figure.setAttribute('data-figure-id',p.id);
     const b=document.createElement('button');
     b.type='button';
     b.setAttribute('data-id',p.id);
     const name=document.createElement('span');
     name.className='figureName';
     b.append(name);
     const mark=document.createElement('button');
     mark.type='button';
     mark.className='finishMark';
     mark.setAttribute('data-dismiss-finish',p.id);
     const symbol=document.createElement('span');
     symbol.textContent='✓';
     symbol.setAttribute('aria-hidden','true');
     mark.append(symbol);
     figure.append(b,mark);
     return figure;
   }));
 }
 figures.forEach(({p,agent,finish,celebrating},i)=>{
   const figure=layer.children[i];
   const [b,mark]=figure.children;
   figure.className='sceneFigure'+(finish?' finished':agent.status==='rest'?' resting':'');
   b.className='hit'+(agent.status==='input'?' needs':'');
   figure.style.left=p.x*100+'%';
   figure.style.top=p.y*100+'%';
   b.firstChild.textContent=nameOf(agent);
   const state=finish&&agent.status!=='rest'?t(labels[agent.status])+', '+t('Fertig'):t(labels[displayStatus(agent)]);
   b.setAttribute('aria-label',t(agent.helpers?.length?'{name}, {state}, mit {helpers}, Details öffnen':'{name}, {state}, Details öffnen',
     {name:nameOf(agent),state,helpers:helperCount(agent.helpers?.length||0)}));
   mark.hidden=!finish;
   mark.title=t('Fertigmeldung ausblenden');
   mark.className=celebrating?'finishMark celebrate':'finishMark';
   mark.setAttribute('aria-label',dismissFinishLabel(agent));
 });
}
// Sparsam: ca. 8 Bilder/s per Timer statt requestAnimationFrame im Bildschirmtakt.
// Bei Pause oder verdecktem Fenster läuft gar keine Schleife; startFrames() setzt sie fort.
const FRAME_MS=125;
let frameTimer=0;
function frame(){
 frameTimer=0;
 if(paused||document.hidden){prevClock=0;return}
 const t=performance.now();
 if(!prevClock)prevClock=t;
 elapsed+=Math.min((t-prevClock)/1000,.3);
 prevClock=t;
 paint();
 frameTimer=setTimeout(frame,FRAME_MS);
}
function startFrames(){
 if(frameTimer||paused||document.hidden)return;
 prevClock=0;
 frameTimer=setTimeout(frame,0);
}
document.addEventListener('visibilitychange',startFrames);
function renderPause(){
 const b=$('#pause');
 b.innerHTML=icon(paused?'play':'pause');
 b.title=paused?t('Animation fortsetzen'):t('Animation anhalten · nur Statuswechsel anzeigen');
 b.setAttribute('aria-label',b.title);
 b.setAttribute('aria-pressed',String(paused));
 document.body.classList.toggle('animationPaused',paused);
}
function setProvider(p){provider=p;try{localStorage.setItem('pixelwarte.view',p)}catch{}render()}
$('.providers').onclick=e=>{const b=e.target.closest('.provider');if(b)setProvider(b.dataset.provider)};
$('.providers').onkeydown=e=>{
 const step={ArrowLeft:-1,ArrowRight:1}[e.key];
 if(step===undefined&&e.key!=='Home'&&e.key!=='End')return;
 e.preventDefault();
 const index=e.key==='Home'?0:e.key==='End'?views.length-1:(views.indexOf(provider)+step+views.length)%views.length;
 setProvider(views[index]);
 $('.provider.selected').focus();
};
$('#cards').onclick=e=>{const b=e.target.closest('.themeCard');if(!b)return;theme=b.dataset.theme;try{localStorage.setItem('pixelwarte.theme',theme)}catch{}renderCards();render();portraits($('#agentList'));$('#cards [data-theme="'+theme+'"]').focus();announce(t('Pixelwelt {theme}',{theme:t(themes[theme])}))};
function renderDesign(){
 const box=$('#designSwitch');if(!box)return;
 box.innerHTML=Object.entries(designs).map(([key,title])=>'<button type="button" role="radio" data-design="'+key+'" aria-checked="'+(key===design)+'" class="designBtn'+(key===design?' chosen':'')+'"'+(!designArt[key]()?' disabled':'')+'>'+esc(t(title))+'</button>').join('');
}
function setDesign(next){
 if(!Object.hasOwn(designs,next)||next===design||!designArt[next]())return;
 try{localStorage.setItem('pixelwarte.theme.'+design,theme)}catch{}
 design=next;
 try{localStorage.setItem('pixelwarte.design',design)}catch{}
 themes=designThemes[design];
 try{const saved=localStorage.getItem('pixelwarte.theme.'+design);if(Object.hasOwn(themes,saved))theme=saved}catch{}
 if(!Object.hasOwn(themes,theme))theme=Object.keys(themes)[0];
 try{localStorage.setItem('pixelwarte.theme',theme)}catch{}
 appearances=Art().appearances;
 catLooks=Art().catAppearances||[];
 fishLooks=Art().fishAppearances||[];
 lastPaint='';renderCards();render();portraits($('#agentList'));
 if(dialog.open&&selectedId)detail(selectedId);
 $('#designSwitch [data-design="'+design+'"]')?.focus();
 announce(t('Design {design}, Pixelwelt {theme}',{design:t(designs[design]),theme:t(themes[theme])}));
}
$('#designSwitch').onclick=e=>{const b=e.target.closest('[data-design]');if(b)setDesign(b.dataset.design)};
// Tageszeit und Wetter (atmo.js) gelten für alle Designs. Leer = so, wie die Welt gezeichnet ist.
const atmo=window.PixelAtmo;
const timeOptions={auto:'Automatisch',...atmo?.TIMES};
let atmoPrefs={time:'',weather:''};
try{const saved=JSON.parse(localStorage.getItem('pixelwarte.atmo')||'{}');atmoPrefs={time:String(saved.time||''),weather:String(saved.weather||'')}}catch{}
function localTimeOfDay(){
 const hour=new Date().getHours();
 if(hour<6||hour>=20)return 'abend';
 if(hour<8||hour>=18)return 'daemmerung';
 return 'tag';
}
function applyAtmo(){
 if(!atmo)return false;
 const {time,weather}=atmo.settings;
 atmo.set(atmoPrefs.time==='auto'?localTimeOfDay():atmoPrefs.time,atmoPrefs.weather);
 return time!==atmo.settings.time||weather!==atmo.settings.weather;
}
function refreshAtmo(){
 if(!applyAtmo())return;
 paintThumbnails();
 paint();
}
function syncAutoTime(){
 if(!paused&&atmoPrefs.time==='auto'&&!document.hidden)refreshAtmo();
}
function renderAtmo(){
 for(const [id,list,key] of [['#timeSelect',timeOptions,'time'],['#weatherSelect',atmo?.WEATHERS,'weather']]){
   const select=$(id);if(!select)continue;
   select.disabled=!atmo;
   select.innerHTML=`<option value="">${t('Original')}</option>`+Object.entries(list||{}).map(([value,label])=>'<option value="'+value+'">'+esc(t(label))+'</option>').join('');
   select.value=Object.hasOwn(list||{},atmoPrefs[key])?atmoPrefs[key]:'';
 }
}
function setAtmo(key,value){
 atmoPrefs={...atmoPrefs,[key]:value};
 try{localStorage.setItem('pixelwarte.atmo',JSON.stringify(atmoPrefs))}catch{}
 refreshAtmo();
 const setting=(key==='time'?timeOptions:atmo?.WEATHERS)?.[value]||'wie gezeichnet';
 announce(t(key==='time'?'Tageszeit: {setting}':'Wetter: {setting}',{setting:t(setting)}));
}
$('#timeSelect').onchange=e=>setAtmo('time',e.target.value);
$('#weatherSelect').onchange=e=>setAtmo('weather',e.target.value);
applyAtmo();
document.addEventListener('visibilitychange',syncAutoTime);
window.addEventListener('focus',syncAutoTime);
$('#pause').onclick=()=>{
 paused=!paused;
 prefs.animationPaused=paused;
 savePrefs();
 clearTimeout(frameTimer);
 frameTimer=0;
 stillSceneKey='';
 renderPause();
 if(!paused&&atmoPrefs.time==='auto'&&applyAtmo())paintThumbnails();
 paint();
 startFrames();
};
$('#statusSound').onclick=()=>{
 prefs.statusSound=!prefs.statusSound;
 if(!prefs.statusSound&&bridge)void bridge.postMessage({op:'status-tone-stop'}).catch(()=>{});
 savePrefs();
 renderSound();
 announce(prefs.statusSound?t('Statustöne eingeschaltet.'):t('Statustöne ausgeschaltet.'));
};
// Vollbild innerhalb des bestehenden Fensters, wie bei Krono Fensterplatz.
// Der Szenenknopf verändert weder das macOS-Fenster noch den Browser-Vollbildmodus.
// Höhere Welten (stretch.js): Im normalen Fenster 2:1. Im Vollbild wird die Welt so hoch,
// dass sie den verfügbaren Fensterinhalt füllt; die Bedien- und Statusleisten bleiben sichtbar.
function setSceneHeight(h){
 const st=window.PixelStretch;
 if(!st)return;
 if(st.set(h)){lastPaint='';paint()}
 $('#stage').style.setProperty('--figH',(25*165/st.get()).toFixed(2)+'%'); // Klickfläche bleibt figurengross
}
function fitExpanded(){
 const panel=$('#scenePanel'),stage=$('#stage');
 const st=window.PixelStretch,W0=480;
 if(!expanded){panel.style.removeProperty('--stageW');setSceneHeight(st?.DEFAULT);return}
 let used=0;
 for(const el of panel.children){
   if(el===stage||el.hidden)continue;
   const s=getComputedStyle(el);if(s.display==='none')continue;
   used+=el.offsetHeight+(el.id==='officeTeams'?0:parseFloat(s.marginTop)+parseFloat(s.marginBottom));
 }
 const ps=getComputedStyle(panel),ss=getComputedStyle(stage);
 const borderX=parseFloat(ss.borderLeftWidth)+parseFloat(ss.borderRightWidth),borderY=parseFloat(ss.borderTopWidth)+parseFloat(ss.borderBottomWidth);
 const availW=panel.clientWidth-parseFloat(ps.paddingLeft)-parseFloat(ps.paddingRight);
 const availH=panel.clientHeight-parseFloat(ps.paddingTop)-parseFloat(ps.paddingBottom)-used-6;
 if(st&&availW>borderX&&availH>borderY)setSceneHeight(W0*(availH-borderY)/(availW-borderX));
 const H0=st?st.get():165;
 const w=Math.floor(Math.max(120,Math.min(availW,(availH-borderY)*W0/H0+borderX)));
 panel.style.setProperty('--stageW',w+'px');
}
function renderExpandButton(){
 const b=$('#expand');
 b.title=t(expanded?'Szenenansicht verkleinern (Esc)':'Szene im Fenster vergrößern');
 b.setAttribute('aria-label',b.title);
 b.setAttribute('aria-pressed',String(expanded));
}
function setExpanded(val){
 expanded=val;$('#scenePanel').classList.toggle('expanded',val);
 document.body.classList.toggle('sceneExpanded',val);
 all('.topbar, .headline, .providers, .themes, .roster, .activity').forEach(el=>el.inert=val);
 renderExpandButton();
 if(!dialog.open)$('#expand').focus({preventScroll:true});
 fitExpanded();requestAnimationFrame(fitExpanded);
 lastPaint='';
}
window.addEventListener('resize',()=>{if(expanded)fitExpanded()});
$('#expand').onclick=()=>setExpanded(!expanded);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&expanded){e.preventDefault();setExpanded(false)}});
function openDialog(label,html){$('#dialogLabel').textContent=label;content.innerHTML=html;if(!dialog.open)dialog.showModal();portraits(content)}
$('#close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
dialog.addEventListener('close',()=>{selectedId=null;paint()});
function setupAppearancePicker(agent,reopen,scroll){
 const picker=$('#appearancePicker');
 if(!picker)return;
 const grid=$('#appearanceGrid');
 const automatic=$('#automaticAppearance');
 // In der Katzenwelt wählt man die Katzenart, in der Leuchtturmbucht den Fisch, sonst die Figur.
 const kind=petKind(),cats=kind==='cats',fish=kind==='fish';
 const list=()=>cats?catLooks:fish?fishLooks:appearances;
 const current=()=>cats?manualCat(agent.id):fish?manualFish(agent.id):manualLook(agent.id);
 const update=()=>{
   const manual=current();
   $('#appearanceName').textContent=manual===undefined?t('Automatisch'):t(list()[manual].name);
   automatic.setAttribute('aria-pressed',String(manual===undefined));
   for(const button of all('[data-appearance]',grid)){
     button.setAttribute('aria-pressed',String(Number(button.dataset.appearance)===manual));
   }
 };
 function choose(index){
   const store=cats?prefs.cats:fish?prefs.fish:prefs.appearances, key=cats||fish?catKey(agent.id):agent.id;
   if(index===undefined)delete store[key];
   else store[key]=index;
   savePrefs();
   render();
   refreshContext(agent);
   update();
   announce(index===undefined?t('Aussehen wird automatisch ausgewählt.'):t('{name} ausgewählt.',{name:t(list()[index].name)}));
 }
 const populate=()=>{
   if(!picker.open||grid.children.length)return;
   grid.innerHTML=list().map(({name,description},index)=>{
     const title=t(name), hint=t(description);
     return `<button type="button" data-appearance="${index}" class="appearanceChoice" title="${esc(hint)}" aria-label="${esc(title+' · '+hint)}">
       <canvas width="26" height="26" data-avatar="${index}" data-age="" aria-hidden="true"></canvas><span>${esc(title)}</span>
     </button>`;
   }).join('');
   for(const button of all('[data-appearance]',grid))button.onclick=()=>choose(Number(button.dataset.appearance));
   portraits(grid);
   update();
 };
 automatic.onclick=()=>choose();
 picker.ontoggle=populate;
 if(reopen){picker.open=true;populate();grid.scrollTop=scroll}
 update();
}
function detail(id,a=teamAgents().find(agent=>agent.id===id)){
 if(!a)return;
 const reopen=selectedId===id&&$('#appearancePicker')?.open===true;
 const scroll=reopen?$('#appearanceGrid').scrollTop:0;
 selectedId=id;let q='';
 if(a.status==='input'){q='<div class="question"><p>'+esc(t(a.question||'Diese Sitzung wartet auf deine Eingabe.'))+'</p></div>'+(source==='demo'?`<form id="replyForm"><label for="reply">${t('Deine Demo-Antwort')}</label><textarea id="reply" rows="2" maxlength="500" placeholder="${t('Antwort eingeben …')}" required></textarea><button class="btn primary" type="submit">${t('Antwort übernehmen')}</button></form>`:`<p>${t('Antworten und Freigaben erfolgen in der ursprünglichen Sitzung.')}</p>`)}
 openDialog(providers[a.provider]+' / '+t('AGENT'),'<div class="dialogAgent"><span class="portrait"><canvas data-avatar="'+figureIndex(a)+'" data-age="'+(a.ageStage??'')+'" width="32" height="32"></canvas></span><div><h2>'+esc(nameOf(a))+'</h2><p>'+esc(roleOf(a))+'</p></div></div><div class="dialogLine">'+badge(a.status,a.estimated&&a.inputConfirmed!==true)+openButton(a,'btn primary openSession',true)+`</div><h3>${t('Aktuelle Aufgabe')}</h3><p>`+esc(t(a.task||'Wartet auf die nächste Aufgabe.'))+'</p>'+(a.estimated&&a.inputConfirmed!==true?`<p class="hint">${t('Status aus dem sichtbaren Fenster geschätzt.')}</p>`:'')+q
  +(a.helpers?.length?'<h3>'+esc(helperCount(a.helpers.length))+'</h3><div class="helperList">'+a.helpers.map(h=>'<div class="helperRow"><span>'+esc(originalName(h))+'</span>'+badge(h.status)+'</div>').join('')+'</div>':'')+notesHTML(id));
 setupNotes(id);

 content.insertAdjacentHTML('beforeend',`<div class="detailSetup"><h3>${t('Kontext bis zur Komprimierung')}</h3><p id="contextLabel"></p><div id="contextMeter" class="contextMeter" aria-hidden="true"><i></i></div><p class="hint" id="contextHint"></p><form id="aliasForm"><label for="alias">${t('Name der Figur')}</label><div class="nameEdit"><input id="alias" maxlength="32" autocomplete="off" placeholder="`+esc(originalName(a))+'" value="'+esc(prefs.aliases[a.id]||'')+`"><button class="btn" type="submit">${t('Speichern')}</button></div></form><button id="toggleHidden" class="textBtn">`+(prefs.hidden[id]?t('Wieder einblenden'):t('Figur ausblenden'))+'</button></div>');
 if(theme!=='cats'||catLooks.length){
   const kind=petKind(),cats=kind==='cats',fish=kind==='fish';
   content.insertAdjacentHTML('beforeend','<details class="appearancePicker" id="appearancePicker"><summary>'+t(cats?'Katze auswählen':fish?'Fisch auswählen':'Figur auswählen')+` <span id="appearanceName"></span></summary><button type="button" class="btn" id="automaticAppearance">${t('Automatisch')}</button><div class="appearanceGrid" id="appearanceGrid" aria-label="` +t(cats?'Katzenarten':fish?'Fischarten':'Figurenvorlagen')+'"></div></details>');
   setupAppearancePicker(a,reopen,scroll);
 }
 refreshContext(a);
 $('#aliasForm').onsubmit=e=>{e.preventDefault();const name=$('#alias').value.trim();if(name)prefs.aliases[id]=name;else delete prefs.aliases[id];savePrefs();render();detail(id,a);announce(t('Figurname gespeichert.'))};
 $('#toggleHidden').onclick=()=>{if(prefs.hidden[id])delete prefs.hidden[id];else prefs.hidden[id]=true;savePrefs();dialog.close();render()};
 const form=$('#replyForm');if(form)form.onsubmit=e=>{e.preventDefault();if(!$('#reply').value.trim()){ $('#reply').focus();return }a.status='work';decorate(a);a.question='';a.task='Setzt die Aufgabe mit deiner Rückmeldung fort.';a.next=Date.now()+60000;pushEvent(a,'arbeitet nach deiner Rückmeldung weiter.');playStatusTone(['work']);dialog.close();render();announce(t('{name} arbeitet weiter.',{name:nameOf(a)}))};
 paint()
}
function refreshContext(a){
 const label=$('#contextLabel');
 if(!label)return;
 const meter=$('#contextMeter');
 const hint=$('#contextHint');
 const known=a.contextPressure!=null;
 const estimated=a.contextLimitEstimated?t('ca. '):'';
 meter.hidden=!known;
 if(known){
   const remaining=1-a.contextPressure;
   label.textContent=estimated+t('{percent} frei · {age}',{percent:formatPercent(remaining),age:t(ageNames[a.ageStage])});
   $('i',meter).style.width=(remaining*100)+'%';
   const remainingTokens=Math.max(0,a.contextLimit-a.contextTokens);
   hint.textContent=estimated+t('{remaining} Tokens bis zur Komprimierung. {used} belegt.',{remaining:formatTokens(remainingTokens),used:formatTokens(a.contextTokens)});
 }else{
   label.textContent=t('Verbleibender Kontext unbekannt');
   hint.textContent=a.contextCompactionDisabled?t('Automatische Komprimierung ist deaktiviert.')
     :Number.isFinite(a.contextTokens)?t('{used} Tokens belegt. Es fehlt die Komprimierungsgrenze dieser Sitzung.',{used:formatTokens(a.contextTokens)})
     :t('Die Quelle liefert gerade keine Kontextdaten.');
 }
 const portrait=$('.dialogAgent canvas',content);
 if(portrait)Art().avatar(portrait,figureIndex(a),a.ageStage,theme,figureStyle);
}
function chooseAgent(e){
 const reveal=e.target.closest('[data-show-agent]');
 if(reveal){showAgent(reveal.dataset.showAgent);return}
 const opener=e.target.closest('[data-open-agent]');
 if(opener){const id=opener.dataset.openAgent;openSession(id);if(waitingCompletions.delete(id)){saveCompletions();render()}return}
 const finish=e.target.closest('[data-dismiss-finish]');
 if(finish){
   const id=finish.dataset.dismissFinish;
   const root=e.currentTarget;
   const restoreFocus=document.activeElement===finish;
   if(!waitingCompletions.delete(id))return;
   saveCompletions();
   render();
   if(restoreFocus){
     const next=all('[data-id]',root).find(b=>b.dataset.id===id);
     const fallback=root===$('#figures')?$('#pause'):root===$('#agentList')?$('#visibility'):$('#close');
     (next??fallback).focus();
   }
   announce(t('Fertigmeldung ausgeblendet.'));
   return;
 }
 const b=e.target.closest('[data-id]');
 if(!b)return;
 // Wer den Agenten öffnet, hat die Fertigmeldung gesehen: Haken verschwindet.
 const id=b.dataset.id,a=teamAgents().find(agent=>agent.id===id);
 if(waitingCompletions.delete(id)){saveCompletions();render()}
 detail(id,a);
}
$('#agentList').onclick=chooseAgent;$('#figures').onclick=chooseAgent;content.addEventListener('click',chooseAgent);

// ---------- Plätze umsetzen: Figur ziehen und auf einem freien Platz ablegen oder mit einer anderen tauschen ----------
// Die Platzpositionen liefert ein unsichtbarer Probelauf der Zeichenfunktion mit Platzhaltern auf allen Plätzen.
// So passt es zu jedem Design und jeder Welt, ohne die Grafikdateien anzufassen.
const slotCache=new Map();
function seatSlots(){
 const shared=provider==='split';
 const key=design+'|'+theme+'|'+provider+'|'+(window.PixelStretch?.get()||165); // Höhe der Welt gehört dazu
 if(slotCache.has(key))return slotCache.get(key);
 const rooms=shared?Object.keys(providers):[provider];
 const dummies=rooms.flatMap(room=>Array.from({length:seatLimits[seatGroup(room,shared)]},(_,seat)=>
   ({id:'slot|'+room+'|'+seat,index:0,status:'work',seat,provider:room,ageStage:null})));
 let spots=[];
 try{spots=Art().draw(document.createElement('canvas'),theme,dummies,0,null,shared,figureStyle)||[]}catch{}
 const slots=spots.map(p=>{const [,room,seat]=p.id.split('|');return {room,seat:Number(seat),x:p.x,y:p.y}});
 if(slots.length)slotCache.set(key,slots);
 return slots;
}
function moveSeat(id,to){
 const agent=active().find(a=>a.id===id);
 if(!agent)return false;
 const key=seatGroup(agent.provider,provider==='split');
 const assignments=seats[key],memory=seatMemory[key];
 const from=assignments.get(id);
 if(from===undefined||from===to||!(to>=0&&to<seatLimits[key]))return false;
 const other=[...assignments].find(([otherId,seat])=>seat===to&&otherId!==id)?.[0];
 const remember=(agentId,seat)=>{assignments.set(agentId,seat);memory.delete(agentId);memory.set(agentId,seat)};
 remember(id,to);
 if(other!==undefined)remember(other,from);
 while(memory.size>128)memory.delete(memory.keys().next().value);
 saveSeats();
 render();
 const partner=other!==undefined&&teamAgents().find(a=>a.id===other);
 announce(partner?t('{first} und {second} haben die Plätze getauscht.',{first:nameOf(agent),second:nameOf(partner)}):t('{name} hat den Platz gewechselt.',{name:nameOf(agent)}));
 return true;
}
const stageEl=$('#stage');
const slotLayer=document.createElement('div');
slotLayer.className='seatSlots';slotLayer.id='seatSlots';slotLayer.setAttribute('aria-hidden','true');
stageEl.append(slotLayer);
let swallowClick=false;
function slotLabel(slot,target){
 if(slot.seat===drag.from)return target?t('Zurück'):'↩';
 const occupant=drag.occupants.get(slot.seat);
 if(occupant)return target?t('Tauschen mit {name}',{name:nameOf(occupant)}):'⇄';
 return target?t('Hierhin setzen'):'+';
}
function startDrag(){
 const agent=active().find(a=>a.id===drag.id);
 if(!agent){drag=null;return}
 const shared=provider==='split';
 drag.active=true;
 drag.room=agent.provider;
 drag.from=agent.seat;
 // Möglich sind nur Plätze im eigenen Bereich (im gemeinsamen Büro: Codex links, Claude rechts).
 drag.slots=seatSlots().filter(s=>s.room===agent.provider);
 drag.occupants=new Map(active().filter(a=>a.provider===agent.provider&&a.id!==agent.id).map(a=>[a.seat,a]));
 drag.target=null;
 const shade=shared?Object.keys(providers).filter(room=>room!==agent.provider).map(room=>{
   const el=document.createElement('div');
   el.className='seatShade '+(room==='gpt'?'left':'right');
   const note=document.createElement('b');
   note.textContent=t('Nur {provider}-Figuren',{provider:providers[room]});
   el.append(note);
   return el;
 }):[];
 slotLayer.replaceChildren(...shade,...drag.slots.map(slot=>{
   const el=document.createElement('div');
   el.className='seatSlot '+(slot.seat===drag.from?'origin':drag.occupants.has(slot.seat)?'swap':'free');
   el.style.left=slot.x*100+'%';
   el.style.top=slot.y*100+'%';
   const label=document.createElement('span');
   label.textContent=slotLabel(slot,false);
   el.append(label);
   slot.el=el;
   return el;
 }));
 const ghost=document.createElement('div');
 ghost.className='seatGhost';
 const portrait=document.createElement('canvas');
 portrait.width=32;portrait.height=32;
 try{Art().avatar(portrait,figureIndex(agent),agent.ageStage??null,theme,figureStyle)}catch{}
 const name=document.createElement('span');
 name.textContent=nameOf(agent);
 ghost.append(portrait,name);
 document.body.append(ghost); // Auch die vergrößerte Szene bleibt im normalen Dokument.
 drag.ghost=ghost;
 stageEl.classList.add('dragging');
 document.body.classList.add('seatDragging');
 lastPaint='';paint();
}
function moveDrag(x,y){
 drag.ghost.style.left=x+'px';
 drag.ghost.style.top=y+'px';
 const r=stageEl.getBoundingClientRect();
 let best=null,bestDistance=Infinity;
 for(const slot of drag.slots){
   // Mitte des Platzrahmens (7 % breit, 25 % hoch, 20 % über dem Ankerpunkt)
   const d=Math.hypot(r.left+slot.x*r.width-x,r.top+(slot.y+.075)*r.height-y);
   if(d<bestDistance){bestDistance=d;best=slot}
 }
 const target=bestDistance<=Math.max(36,r.width*.075)?best:null;
 if(target===drag.target)return;
 if(drag.target){drag.target.el.classList.remove('target');$('span',drag.target.el).textContent=slotLabel(drag.target,false)}
 drag.target=target;
 if(target){
   target.el.classList.add('target');
   const label=$('span',target.el);
   label.textContent=slotLabel(target,true);
   label.style.removeProperty('--label-shift');
   const rect=label.getBoundingClientRect();
   const shift=Math.max(0,r.left+4-rect.left)-Math.max(0,rect.right-r.right+4);
   if(shift)label.style.setProperty('--label-shift',(shift*label.offsetWidth/rect.width)+'px');
 }
}
function endDrag(drop){
 const current=drag;
 drag=null;
 if(!current?.active)return;
 current.ghost?.remove();
 slotLayer.replaceChildren();
 stageEl.classList.remove('dragging');
 document.body.classList.remove('seatDragging');
 if(drop){swallowClick=true;setTimeout(()=>{swallowClick=false},0)} // nur der Klick direkt nach dem Loslassen
 if(drop&&current.target&&current.target.seat!==current.from&&moveSeat(current.id,current.target.seat))return;
 lastPaint='';paint();
}
$('#figures').addEventListener('pointerdown',e=>{
 if(e.button!==0||drag||e.target.closest('[data-dismiss-finish]'))return;
 const hit=e.target.closest('.hit[data-id]');
 if(!hit)return;
 drag={id:hit.dataset.id,x:e.clientX,y:e.clientY,active:false};
});
window.addEventListener('pointermove',e=>{
 if(!drag)return;
 if(!drag.active){
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
   startDrag();
   if(!drag)return;
 }
 e.preventDefault();
 moveDrag(e.clientX,e.clientY);
});
window.addEventListener('pointerup',()=>{if(drag)endDrag(true)});
window.addEventListener('pointercancel',()=>{if(drag)endDrag(false)});
window.addEventListener('blur',()=>{if(drag)endDrag(false)});
// Escape bricht das Umsetzen ab (und verkleinert dabei nicht gleich die Szene).
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag?.active){e.preventDefault();e.stopImmediatePropagation();endDrag(false)}},true);
// Nach dem Ablegen kein Detailfenster öffnen.
document.addEventListener('click',e=>{if(swallowClick){swallowClick=false;e.preventDefault();e.stopPropagation()}},true);
$('#notice').onclick=()=>{const list=data.filter(a=>a.status==='input');if(list.length===1){detail(list[0].id);return}openDialog(t('POSTEINGANG'),`<h2>${t('Offene Rückfragen')}</h2>`+(list.length?'<div class="dialogList">'+list.map(member).join('')+'</div>':`<p>${t('Alle Agenten haben gerade, was sie brauchen.')}</p>`))};
function log(){openDialog(t('VERLAUF'),`<h2>${t('Aktivität')}</h2><div class="logList">`+eventsHTML(events)+'</div>')}
$('#navLog').onclick=log;$('#showLog').onclick=log;$('#navStudio').onclick=()=>($('#scroller')||window).scrollTo({top:0,behavior:'smooth'});
function simulate(){
 if(source!=='demo'||document.hidden)return;
 const now=Date.now();
 let changed=false;
 const statusChanges=[];
 for(const a of demo){
   if(a.status==='work'){
     a.contextTokens+=400+(a.index%4)*210;
     const old=a.ageStage;
     decorate(a);
     if(old!==a.ageStage){pushEvent(a,'hat die Altersstufe „{age}“ erreicht.',now,{ageStage:a.ageStage});changed=true}
     if(a.id===selectedId)refreshContext(a);
   }
   if(a.next>now||a.status==='input'||a.id===selectedId)continue;
   a.next=now+(47+Math.random()*71)*1000;
   if(a.status==='rest'){
     a.status='work';
     if(waitingCompletions.delete(a.id))saveCompletions();
     a.task=['Sichtet neue Projektdateien.','Bearbeitet die nächste Aufgabe.','Vergleicht zwei Lösungsvarianten.'][a.index%3];
     pushEvent(a,'hat die Arbeit aufgenommen.');
   }else if(!demo.some(x=>x.status==='input')&&Math.random()<.24){
     a.status='input';
     a.question='Soll ich mit dem aktuellen Entwurf weiterarbeiten?';
     a.task='Wartet auf die Freigabe des Entwurfs.';
     pushEvent(a,'braucht deine Eingabe.');
     announce(t('{name} braucht deine Eingabe.',{name:nameOf(a)}));
   }else{
     a.status='rest';
     a.task='Hat die Aufgabe abgeschlossen und macht eine Pause.';
     markFinished(a);
   }
   statusChanges.push(a.status==='rest'?'done':a.status);
   decorate(a);
   changed=true;
 }
 if(changed)render();
 playStatusTone(statusChanges);
}
async function syncAttention(){
 if(!bridge)return;
 const agents=source==='local'&&sourceSettings.live?data.filter(a=>a.status==='input'&&a.inputConfirmed===true&&!a.ended):[];
 try{await bridge.postMessage({op:'input-alerts',sound:prefs.statusSound,
  agents:agents.map(a=>({id:a.id,name:nameOf(a),since:a.inputSince||0}))})}catch{}
}
window.pixelwarteOpenAttention=()=>{
 const agents=data.filter(a=>a.status==='input'&&a.inputConfirmed===true);
 if(agents.length===1&&openTarget(agents[0])){void openSession(agents[0].id);return}
 void bridge?.postMessage({op:'show-inputs'});
 $('#notice').onclick();
};
let pollBusy=false,epoch=0,pollAgain=false;
async function pollLive(first=false){
 if(!local)return false;
 if(pollBusy){pollAgain=true;return false}
 const enabled=enabledSources();
 if(!enabled.length){source='local';data=[];void syncAttention();sourceDetails={};providerInfo={};connectionError=false;render();return true}
 pollBusy=true;const gen=epoch;
 try{const payload=await bridge.postMessage({op:'snapshot',sources:enabled,retentionDays:prefs.listDays});if(!Array.isArray(payload.agents)||payload.connected!==true)throw Error();if(gen!==epoch)return false;
 const incoming=payload.agents.filter(a=>enabled.includes(a.sourceKey)&&Object.hasOwn(providers,a.provider)&&Object.hasOwn(labels,a.status)).map((a,i)=>({...a,
  status:a.status==='input'&&a.inputConfirmed!==true?(a.estimated?'open':'work'):a.status,
  index:Number.isFinite(a.index)?Math.abs(Math.floor(a.index))%10000:i,id:String(a.id),name:String(a.name||providers[a.provider])
 })).map(applyWindowInput)
  // Sitzungen ohne klaren Status (nur geöffnet, veraltet) sind keine aktiven Agenten: nicht zählen, nicht listen.
  .filter(a=>a.status!=='open').sort((a,b)=>a.index-b.index||a.id.localeCompare(b.id));
 // Rückfragen von Unteragenten am Hauptagenten melden; ohne Hauptagenten einzeln erhalten.
 const helpers=incoming.filter(a=>isSub(a)&&!a.ended);
 const reported=incoming.filter(a=>!isSub(a)||a.status==='input'&&!incoming.some(p=>p.id===a.parentId&&!p.ended)).map(a=>{
  const children=helpers.filter(h=>h.parentId===a.id);
  const needsInput=children.find(h=>h.status==='input');
  return {...a,...(needsInput&&a.status!=='input'?{status:'input',inputConfirmed:true,inputSince:needsInput.inputSince,
    question:'Ein Unteragent braucht deine Eingabe in dieser Sitzung.'}:{}),
    helpers:children.map(({id,name,status,hasTitle})=>({id,name,status,hasTitle}))};
 });
 const next=reported.filter(a=>!a.ended);
 const before=source==='local'?data:[];if(first||source!=='local')events=[];
 const statusChanges=[];
 for(const a of reported){
   const old=before.find(x=>x.id===a.id);
   if(a.status==='input'&&a.inputConfirmed===true&&(!old||old.status!=='input'||old.inputSince!==a.inputSince))statusChanges.push('input');
   const completed=Number.isFinite(a.completedAt)&&a.completedAt>(observedCompletions.get(a.id)??observingSince);
   const settled=!a.completionTracked&&old?.status==='work'&&a.status==='rest';
   if(completed)observedCompletions.set(a.id,a.completedAt);
   if(completed||settled)markFinished(a);
   // Arbeitet der Agent wieder (oder fragt nach), verschwindet die Fertigmeldung von selbst.
   else if((a.status==='work'||a.status==='input')&&waitingCompletions.delete(a.id))saveCompletions();
   if(!first&&(old||completed)){
     if(completed||settled)statusChanges.push('done');
     if(old&&!a.ended&&old.status!==a.status)statusChanges.push(a.status);
   }
   if(!a.ended&&(!old||old.status!==a.status)&&(!(completed||settled)||a.status!=='rest')){
     pushEvent(a,{work:'ist bei der Arbeit.',rest:'macht eine Pause.',input:'braucht deine Eingabe.'}[a.status]);
     if(a.status==='input')announce(t('{name} braucht deine Eingabe.',{name:nameOf(a)}));
   }
 }
 for(const a of before)if(!next.some(n=>n.id===a.id))pushEvent(a,payload.providers?.[a.provider]?.available===false?'ist derzeit nicht erreichbar.':'wird nicht mehr als offene Sitzung gemeldet.');
 if(first&&provider!=='split'&&!next.some(inView)&&next.length&&!teamAgents().some(inView))provider=next[0].provider;
 source='local';connectionError=false;sourceDetails=payload.sources||{};accessGranted=payload.trusted===true;lastConnectError='';providerInfo=payload.providers||{};lastSuccess=Date.now();
 for(const a of next)decorate(a);
 for(const a of before)if(!next.some(n=>n.id===a.id))idleSince.delete(a.id);
 data=next;render();refreshSourceReport();
 await syncAttention();
 playStatusTone(statusChanges);
 if(selectedId && $('#contextLabel')){
   const a=next.find(n=>n.id===selectedId);
   if(a)refreshContext(a);
 }
 if(dialog.open&&selectedId){
   const old=before.find(a=>a.id===selectedId),fresh=next.find(a=>a.id===selectedId);
   if(!fresh&&old&&!waitingCompletions.has(selectedId))dialog.close();
   else if(fresh&&(old?.status!==fresh.status||old?.task!==fresh.task||helperKey(old)!==helperKey(fresh))&&!['alias','noteText','todoInput'].includes(document.activeElement?.id))detail(selectedId);
 }
 return true
 }catch{if(gen===epoch){lastConnectError='Die lokalen Quellen konnten nicht gelesen werden.';if(source==='local'){connectionError=true;render()}}return false}
 finally{pollBusy=false;if(pollAgain){pollAgain=false;if(sourceSettings.live)void pollLive()}}
}
function visibility(){
 const current=teamAgents().filter(inView);
 const visible=visibleTeam();
 const rows=current.map(a=>{
   const reason=hiddenReason(a)||(visible.includes(a)?t('Sichtbar'):t('Anzeigelimit erreicht'));
   const on=!prefs.hidden[a.id];
   return '<label class="visRow"><span><strong>'+esc(nameOf(a))+'</strong><small>'+(provider==='split'?providers[a.provider]+' · ':'')+reason+'</small></span><input type="checkbox" aria-label="'+esc(t('{name} zulassen',{name:nameOf(a)}))+'" data-allow="'+esc(a.id)+'" '+(on?'checked':'')+'></label>';
 }).join('');
 const idle=IDLE_OPTIONS.map(([minutes,label])=>
   `<option value="${minutes}" ${prefs.idleMinutes===minutes?'selected':''}>${t(label)}</option>`).join('');
 const inactive=LIST_DAYS.map(days=>
   `<option value="${days}" ${prefs.listDays===days?'selected':''}>${t(days===1?'{count} Tag ohne Aktivität':'{count} Tagen ohne Aktivität',{count:days})}</option>`).join('');
 openDialog('TEAM / '+(providers[provider]??t('GEMEINSAM')),`
   <h2>${t('Sichtbarkeit')}</h2>
   <label for="idleLimit">${t('Pausierende Figuren ausblenden nach')}</label><select id="idleLimit">${idle}</select>
   <p class="hint">${t('Figuren behalten ihren Platz, solange er verfügbar ist. Rückfragen und ungelesene Abschlüsse haben Vorrang.')}</p>
   <label for="listDays">${t('Inaktive Agenten aus der Liste entfernen nach')}</label><select id="listDays">${inactive}</select>
   <h3>${t('Figuren einzeln anzeigen')}</h3>${rows}
   <p class="hint">${t('Manuell ausgeblendete Figuren bleiben verborgen. Ihre Rückfragen erscheinen weiterhin in der Benachrichtigung.')}</p>`);
 $('#idleLimit').onchange=e=>{prefs.idleMinutes=Number(e.target.value);savePrefs();render();visibility()};
 $('#listDays').onchange=e=>{prefs.listDays=Number(e.target.value);savePrefs();render();visibility();void pollLive()};
 all('[data-allow]',content).forEach(b=>b.onchange=()=>{if(b.checked)delete prefs.hidden[b.dataset.allow];else prefs.hidden[b.dataset.allow]=true;savePrefs();render();visibility()});
}
$('#visibility').onclick=visibility;
function sourceMessage(message){
 if(!message)return '';
 const translated=t(message);
 if(PixelLocale.language==='de'||translated!==message)return translated;
 for(const [pattern,label,key] of [
  [/^(\d+) Fenster verbunden$/,'{count} Fenster verbunden','count'],
  [/^(\d+) Sitzungen · Statusmeldungen empfangen$/,'{count} Sitzungen · Statusmeldungen empfangen','count'],
  [/^Konfiguration ist keine reguläre Datei: (.*)$/s,'Konfiguration ist keine reguläre Datei: {path}','path'],
  [/^Konfiguration nicht lesbar: (.*)$/s,'Konfiguration nicht lesbar: {path}','path'],
  [/^Ungültige Hook-Liste: (.*)$/s,'Ungültige Hook-Liste: {event}','event'],
  [/^Konfiguration konnte nicht gespeichert werden: (.*)$/s,'Konfiguration konnte nicht gespeichert werden: {path}','path']
 ]){
  const match=message.match(pattern);
  if(match)return t(label,{[key]:match[1]});
 }
 return message;
}
function sourceStatus(key){
 if(!sourceSettings.sources[key])return t('Deaktiviert');
 if(!sourceSettings.live)return t('Demobetrieb');
 return sourceMessage(sourceDetails[key]?.message)||(connectionError?t('Abruf fehlgeschlagen'):t('Wird geprüft …'));
}
function refreshSourceReport(){
 const report=$('#sourcesReport');
 if(!report)return;
 for(const item of all('[data-source-status]',report)){
  const status=sourceStatus(item.dataset.sourceStatus);
  if(item.textContent!==status)item.textContent=status;
 }
}
async function configureHooks(install){
 const selected=[];
 if(!install||sourceSettings.sources.codexEvents)selected.push('codex');
 if(!install||sourceSettings.sources.claudeEvents)selected.push('claude');
 const message=$('#connectMsg'),button=$(install?'#setupHooks':'#removeHooks');
 if(!selected.length){message.textContent=t('Wähle Codex / Work oder Claude Code.');return}
 if(!bridge){message.textContent=t('Öffne Pixelwarte.app auf deinem Mac.');return}
 button.disabled=true;
 try{
   const result=await bridge.postMessage({op:'hooks',sources:selected,install});
   const report=result.error?sourceMessage(result.error):selected.map(key=>sourceMessage(result[key]?.message)).filter(Boolean).join(' ');
   if(install&&selected.some(key=>result[key]?.ok)&&$('#useLive'))await $('#useLive').onclick();
   if($('#connectMsg')===message)message.textContent=report;
 }catch{message.textContent=t('Die Ereignisanbindung konnte nicht geändert werden.')}
 finally{button.disabled=false}
}
function changeSource(key,enabled){
 sourceSettings.sources[key]=enabled;
 persistSources();
 delete sourceDetails[key];
 if(key==='codexEvents'||key==='claudeEvents')void syncEventSources();
 if(sourceSettings.live){
   epoch++;
   for(const a of data)if(a.sourceKey===key)idleSince.delete(a.id);
   data=data.filter(a=>a.sourceKey!==key).map(a=>a.beforeWindow?.windowInput?.sourceKey===key?decorate(a.beforeWindow):a);
   providerInfo={};
   if(!enabled)announce(t('{name} deaktiviert.',{name:t(sourceNames[key])}));
   render();void syncAttention();
   void pollLive().then(refreshSourceReport);
 }
 refreshSourceReport();
}
function showSource(){
 const rows=Object.entries(sourceNames).map(([key,title])=>'<label class="visRow"><span><strong>'+esc(t(title))+'</strong><small data-source-status="'+key+'">'+esc(sourceStatus(key))+'</small></span><input type="checkbox" aria-label="'+esc(t(title))+'" data-source="'+key+'" '+(sourceSettings.sources[key]?'checked':'')+'></label>').join('');
 openDialog('PIXELWARTE',`
   <h2>${t('Verbindungen')}</h2>
   <div id="sourcesReport" role="group" aria-label="${t('Quellen und ihr Status')}">${rows}</div>
   <p class="hint">${t('Schalter gelten sofort. Nach dem Einschalten wartet Pixelwarte auf neue Sitzungsmeldungen. Installierte Hooks bleiben eingerichtet.')}</p>
   <div class="dialogButtons">
     <button id="setupHooks" class="btn primary">${t('Ereignisse einrichten')}</button>
     <button id="useLive" class="btn">${t(sourceSettings.live?'Erneut prüfen':'Verbinden')}</button>
   </div>
   <div class="dialogButtons">
     <button id="grant" class="btn">${t('Bedienungshilfen…')}</button>
     <button id="removeHooks" class="btn">${t('Ereignisse entfernen')}</button>
   </div>
   <p class="hint" id="connectMsg" role="status">${esc(t(lastConnectError))}</p>
   <button id="useDemo" class="btn">${t('Demobetrieb')}</button>`);
 all('[data-source]',content).forEach(input=>input.onchange=()=>changeSource(input.dataset.source,input.checked));
 $('#setupHooks').onclick=()=>configureHooks(true);
 $('#removeHooks').onclick=()=>configureHooks(false);
 $('#grant').onclick=async()=>{
   const message=$('#connectMsg');
   if(!bridge){message.textContent=t('Öffne Pixelwarte.app auf deinem Mac.');return}
   try{
     await bridge.postMessage({op:'permission'});
     message.textContent=t('Aktiviere Pixelwarte in den Systemeinstellungen. Kehre dann zurück und klicke auf Verbinden.');
   }catch{message.textContent=t('Öffne Systemeinstellungen → Datenschutz & Sicherheit → Bedienungshilfen.')}
 };
 $('#useLive').onclick=async()=>{
   if(!bridge){$('#connectMsg').textContent=t('Öffne Pixelwarte.app auf deinem Mac.');return}
   if(pollBusy){$('#connectMsg').textContent=t('Statusabfrage läuft. Bitte kurz warten.');return}
   sourceSettings.live=true;persistSources();
   const btn=$('#useLive');btn.disabled=true;btn.textContent=t('Suche läuft …');
   const ok=await pollLive(source!=='local');
   if(dialog.open && $('#sourcesReport')){refreshSourceReport();$('#connectMsg').textContent=ok?(enabledSources().length?t('Die Quellen werden automatisch erneut geprüft.'):t('Alle Quellen sind deaktiviert.')):t(lastConnectError);btn.disabled=false;btn.textContent=t('Erneut prüfen')}
 };
 $('#useDemo').onclick=()=>{epoch++;sourceSettings.live=false;persistSources();source='demo';void syncAttention();data=demo;connectionError=false;sourceDetails={};seedHistory();render();dialog.close()};
}
$('#connect').onclick=showSource;
$('#language').onchange=e=>{
 PixelLocale.setLanguage(e.target.value);
 announce('');
 renderLanguage();
};
setSceneHeight(window.PixelStretch?.DEFAULT);renderLanguage();startFrames();
void syncEventSources();
if(autoLive){source='local';data=[];events=[];render();pollLive(true)}
setInterval(async()=>{
 if(document.hidden)return;
 syncAutoTime();
 if(source==='local'){
   await pollLive();
   if(dialog.open)refreshSourceReport();
 }else simulate();
},4000);
