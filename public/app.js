
/* Tema globală Autoplaza — sincronizată și cu calculatorul */
(()=>{
 const key='autoplaza-theme',root=document.documentElement,btn=document.getElementById('appTheme'),meta=document.getElementById('appThemeColor');
 let theme='dark';
 try{theme=localStorage.getItem(key)||'dark'}catch(e){}
 if(theme!=='light'&&theme!=='dark')theme='dark';
 function apply(){
  root.setAttribute('data-theme',theme);
  if(meta)meta.setAttribute('content',theme==='light'?'#f2f4f6':'#111820');
  if(btn){btn.textContent=theme==='light'?'☾ Temă întunecată':'☼ Temă deschisă';btn.setAttribute('aria-label',theme==='light'?'Activează tema întunecată':'Activează tema luminoasă');}
 }
 if(btn)btn.addEventListener('click',()=>{
  theme=theme==='dark'?'light':'dark';
  try{localStorage.setItem(key,theme)}catch(e){}
  apply();
 });
 apply();
})();

const $=i=>document.getElementById(i),E=v=>String(v??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');

let db,cars=[],arh=false,selectedIds=new Set(),mileageFilter='all';

const say=t=>$('msg').textContent=t;
async function exportFile(filename,data,mime){
  const blob=new Blob([data],{type:mime});
  const file=new File([blob],filename,{type:mime});
  if(typeof File!=='undefined' && navigator.share && navigator.canShare && navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:filename});return true}
    catch(e){if(e.name==='AbortError')return false}
  }
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;a.style.display='none';document.body.appendChild(a);
  a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  return true;
}

const eur=n=>Number(n).toLocaleString('ro-RO')+' €';
const price=c=>c.promo?(c.pret?`<s>${eur(c.pret)}</s>`:'')+eur(c.promo):c.pret?eur(c.pret):'Fără preț';
let storageMode='memory';
const LOCAL_KEY='stoc-botanica-cars-v1';
function put(arr){
  if(storageMode==='idb'&&db)return new Promise((ok,no)=>{
    try{const x=db.transaction('cars','readwrite');arr.forEach(c=>x.objectStore('cars').put(c));x.oncomplete=ok;x.onerror=x.onabort=no}
    catch(e){no(e)}
  });
  try{
    const old=JSON.parse(localStorage.getItem(LOCAL_KEY)||'[]');
    const map=new Map(old.map(c=>[c.id,c]));
    arr.forEach(c=>map.set(c.id,c));
    localStorage.setItem(LOCAL_KEY,JSON.stringify([...map.values()]));
    storageMode='local';
    return Promise.resolve();
  }catch(e){
    storageMode='memory';
    return Promise.resolve();
  }
}
async function uploadPendingPhotos(items){const prepared=[];for(const original of items){const c={...original};if(c.fotoPendingUpload&&String(c.foto||'').startsWith('data:image/')){if(!navigator.onLine){prepared.push(c);continue}const r=await fetch('/api/photos/upload',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({carId:c.id,photo:c.foto}),cache:'no-store'});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Nu am putut încărca fotografia în cloud.');c.foto=d.url;delete c.fotoPendingUpload}prepared.push(c)}return prepared}
async function save(arr){try{const ready=await uploadPendingPhotos(arr);await put(ready);ready.forEach(c=>{const i=cars.findIndex(a=>a.id===c.id);i<0?cars.push(c):cars[i]=c});draw();if(!$('cl').hidden)panel();close_();say('Salvat. Fotografiile noi sunt în Supabase Storage.');if(ready.length)syncToCloud(ready)}catch(err){alertBox(err.message||'Nu s-a putut salva. Exportă stocul și reîncarcă pagina.')}}
function open_(h){$('box').innerHTML='<div id="overlayBackBar"><button type="button" id="overlayBack">← Înapoi</button></div>'+h;$('sh').style.display='block';$('sh').scrollTop=0;$('overlayBack').onclick=close_}
function close_(){$('sh').style.display='none'}
function ask(text,yes){open_(`<h1>Confirmi?</h1><p>${text}</p><div class="r"><button id="no">Anulează</button><button class="p" id="ok">Confirmă</button></div>`);$('no').onclick=close_;$('ok').onclick=yes}
function alertBox(t){open_(`<p>${E(t)}</p><button id="no">Închide</button>`);$('no').onclick=close_}

function cardHtml(c,withCheck=true,warn=''){
  const isSel=selectedIds.has(c.id);
  const badges=[];
  if(c.km==='0')badges.push('<span class="badge new">NOUĂ</span>');
  if(c.promo&&c.pret)badges.push('<span class="badge promo">PROMO</span>');
  if(c.pachet)badges.push(`<span class="badge trim">${E(c.pachet)}</span>`);
  if(c.an)badges.push(`<span class="badge">${E(c.an)}</span>`);
  if(c.motor)badges.push(`<span class="badge">${E(c.motor)}</span>`);
  if(c.cutie)badges.push(`<span class="badge">${E(c.cutie)}</span>`);
  if(c.km&&c.km!=='0')badges.push(`<span class="badge">${Number(c.km).toLocaleString('ro-RO')} km</span>`);
  return `<div class="car ${isSel?'sel':''}" data-id="${E(c.id)}">
    ${withCheck?`<input type="checkbox" data-s="${E(c.id)}" ${isSel?'checked':''} aria-label="Selectează">`:''}
    ${c.foto?`<img src="${E(c.foto)}" alt="">`:'<div class="ph">Fără foto</div>'}
    <div class="car-body" data-o="${E(c.id)}">
      <div class="car-title">${E(c.marca)} ${E(c.model)}</div>
      <div class="badges">${badges.join('')||'<span class="badge">Detalii în fișă</span>'}</div>
      <button type="button" data-summary="${E(c.id)}" class="p" style="margin-top:9px;padding:9px 12px;width:auto;font-size:13px">📄 Fișa mașinii</button>
      ${warn?`<span class="warn-txt">De verificat: ${E(warn)}</span>`:''}
    </div>
    <div class="car-price" data-o="${E(c.id)}">
      <div class="pr">${c.vandut?'Vândut: '+eur(c.vandut.pret):price(c)}</div>
      ${c.vandut?`<small style="color:var(--m)">${E(c.vandut.data)}</small>`:''}
    </div>
  </div>`;
}

function stickyBarHtml(titleText,showBack=true){
  const n=selectedIds.size;
  return `<div class="sticky-bar">
    <div class="sticky-left">
      ${showBack?`<button type="button" data-back>← Înapoi</button>`:''}
      <span class="sticky-title">${n?`${n} selectate`:E(titleText)}</span>
    </div>
    <div class="sticky-right">
      <button type="button" class="${n>=2?'p':''}" data-cmp>⚖️ Compară (${n})</button>
      ${n?`<button type="button" class="btn-ghost" data-clr>↺ Resetează</button>`:''}
    </div>
  </div>`;
}

function draw(){
  const w=$('q').value.toLowerCase().split(/\s+/).filter(Boolean);
  const kmOf=c=>{const raw=String(c.km??'').trim();if(!raw)return null;const n=Number(raw.replace(/[^\d]/g,''));return Number.isFinite(n)?n:null};
  const l=cars.filter(c=>{
    if(!!c.vandut!==arh||!w.every(x=>F.map(f=>c[f[0]]).join(' ').toLowerCase().includes(x)))return false;
    if(mileageFilter==='all')return true;
    const km=kmOf(c);if(km===null)return false;
    if(mileageFilter==='new')return km===0;
    if(mileageFilter==='low')return km>0&&km<=50000;
    if(mileageFilter==='used')return km>50000;
    return true;
  });
  document.querySelectorAll('[data-mileage]').forEach(b=>{const active=b.dataset.mileage===mileageFilter;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));});
  const header=!arh&&l.length?stickyBarHtml(`${l.length} automobile în stoc`,false):'';
  $('list').innerHTML=header+(l.length?`<div class="cars-grid">${l.map(c=>cardHtml(c,!arh)).join('')}</div>`:`<p>${cars.length?'Nimic găsit pentru filtrele selectate.':'Stocul e gol. Adaugă primul automobil.'}</p>`);
}

function shrink(f){return new Promise((ok,no)=>{if(!f)return no(new Error('Nu a fost selectată fotografia.'));const i=new Image,u=URL.createObjectURL(f);i.onload=()=>{try{const k=Math.min(1,1200/Math.max(i.width,i.height)),v=document.createElement('canvas');v.width=Math.round(i.width*k);v.height=Math.round(i.height*k);const ctx=v.getContext('2d');ctx.drawImage(i,0,0,v.width,v.height);let out=v.toDataURL('image/webp',.78);if(!out.startsWith('data:image/webp'))out=v.toDataURL('image/jpeg',.76);if(out.length>510000){for(const q of [.68,.58,.48]){out=v.toDataURL(out.startsWith('data:image/webp')?'image/webp':'image/jpeg',q);if(out.length<=510000)break}}URL.revokeObjectURL(u);if(out.length>510000)return no(new Error('Fotografia este prea mare după comprimare.'));ok(out)}catch(err){URL.revokeObjectURL(u);no(err)}};i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('Imaginea nu poate fi citită.'))};i.src=u})}

function getModelsForBrand(brand){
  const clean=String(brand||'').trim();
  const key=Object.keys(AUTO_CATALOG).find(b=>b.toLowerCase()===clean.toLowerCase());
  return key?AUTO_CATALOG[key]:[];
}

function getTrimsForBrand(brand){
  const clean=String(brand||'').trim();
  const key=Object.keys(BRAND_TRIMS).find(b=>b.toLowerCase()===clean.toLowerCase());
  return key?BRAND_TRIMS[key]:DEFAULT_TRIMS;
}

function renderTrimChips(brand,currentTrim){
  const trims=getTrimsForBrand(brand);
  const active=(currentTrim||'').trim();
  return trims.map(t=>`<button type="button" data-trim="${E(t)}" class="${active.toLowerCase()===t.toLowerCase()?'on':''}">${E(t)}</button>`).join('');
}

function renderModelOptions(brand,currentModel){
  const models=getModelsForBrand(brand);
  if(currentModel && !models.some(m=>m.toLowerCase()===String(currentModel).toLowerCase()))models.unshift(currentModel);
  return '<option value="">Selectează modelul…</option>'+models.map(m=>`<option value="${E(m)}" ${m===currentModel?'selected':''}>${E(m)}</option>`).join('');
}

function consumptionNumber(value){const n=Number(String(value||'').replace(',','.'));return Number.isFinite(n)?n:0}
function roundConsumption(n){return (Math.round(n*10)/10).toFixed(1)}
function estimateLocalConsumption(car){
  const motor=String(car.motor||'').toLowerCase(),fuel=String(car.combustibil||'').toLowerCase();
  const phev=/plug.?in|phev/.test(fuel)||/phev|plug.?in/.test(motor);
  const hybrid=/hibrid|hybrid/.test(fuel)||/full hybrid|hev/.test(motor);
  const electric=/electric|ev|\bev\b/.test(fuel)||/^electric/i.test(motor);
  const displacementMatch=motor.match(/(?:^|\D)([0-6])(?:[.,](\d))\s*(?:l|tdi|tsi|tce|dci|hdi|cdti|d| бензин|diesel)?/i);
  let litres=displacementMatch?Number(displacementMatch[1]+'.'+(displacementMatch[2]||'0')):1.8;
  if(!litres||litres<0.7||litres>6)litres=1.8;
  const suv=/suv|crossover|x[1-9]|q[1-9]|tucson|sportage|kadjar|kuga|duster|rav4|xc/i.test(String(car.model||'')+' '+String(car.caroserie||''));
  const awd=/4x4|4wd|awd|all.?wheel/i.test(String(car.tractiune||''));
  const automatic=/automat/i.test(String(car.cutie||''));
  const age=car.an?Math.max(0,Math.min(1.2,(new Date().getFullYear()-Number(car.an))*0.025)):0.2;
  const body=(suv?0.7:0)+(awd?0.5:0)+(automatic?0.25:0)+age;
  if(electric)return {consum_electric:roundConsumption(18.5+(suv?2.5:0)+(awd?1.5:0))};
  if(phev){
    const empty=roundConsumption((litres<=1.6?5.8:litres<=2?6.8:8.2)+(suv?0.8:0)+(awd?0.6:0)+(automatic?0.2:0)+age);
    const charged=roundConsumption(2.0+(suv?0.6:0)+(awd?0.4:0));
    return {consum_plin:charged,consum_gol:empty,consum_electric:roundConsumption(19+(suv?2:0)+(awd?1:0))};
  }
  if(hybrid){
    const mixed=4.8+(suv?0.7:0)+(awd?0.5:0)+age;
    return {consum_urban:roundConsumption(mixed-0.1),consum_extraurban:roundConsumption(mixed+0.5),consum_mixt:roundConsumption(mixed)};
  }
  const diesel=/diesel|dci|tdi|hdi|cdti|blue.?dci|crdi|d-4d/i.test(fuel+' '+motor);
  let mixed=(diesel?4.4:5.7)+Math.max(0,litres-1.4)*(diesel?1.05:1.25)+body;
  const urban=mixed+(diesel?1.5:2.0),extra=mixed-(diesel?0.9:1.0);
  return {consum_urban:roundConsumption(urban),consum_extraurban:roundConsumption(extra),consum_mixt:roundConsumption(mixed)};
}
function refreshConsumptionFields(){
  const fuel=String($('f_combustibil')?.value||'').toLowerCase(),motor=String($('f_motor_manual')?.value||$('f_motor')?.value||'').toLowerCase();
  const phev=/plug.?in|phev/.test(fuel)||/phev|plug.?in/.test(motor);
  const electric=/electric|ev/.test(fuel)||/^electric/i.test(motor);
  document.querySelectorAll('[data-consumption-field]').forEach(el=>{
    const k=el.dataset.consumptionField;
    el.hidden=phev?!['consum_plin','consum_gol','consum_electric'].includes(k):electric?k!=='consum_electric':['consum_plin','consum_gol','consum_electric'].includes(k);
  });
}
function applyLocalConsumption(force=false){
  const status=$('consumptionStatus');
  const car={marca:$('f_marca')?.value,model:$('f_model')?.value,motor:$('f_motor_manual')?.value.trim()||$('f_motor')?.value,combustibil:$('f_combustibil')?.value,caroserie:$('f_caroserie')?.value,tractiune:$('f_tractiune')?.value,cutie:$('f_cutie')?.value,an:$('f_an')?.value};
  if(!car.motor||!car.combustibil){if(status)status.textContent='Selectează motorul și combustibilul pentru estimare.';return}
  const values=estimateLocalConsumption(car);
  let filled=0;
  Object.entries(values).forEach(([k,v])=>{
    const input=$('f_'+k);
    if(input&&(force||!input.value.trim())){input.value=v;filled++}
  });
  refreshConsumptionFields();
  if(status)status.textContent=filled?'Au fost completate '+filled+' valori orientative. Corectează-le dacă ai date reale diferite.':'Valorile existente au fost păstrate. Apasă din nou pentru a le suprascrie cu estimarea locală.';
}
function normalizeMotor(value){
  return String(value||'').trim().replace(/\\s+/g,' ').toLowerCase();
}
function isGenericMotor(value){
  const v=normalizeMotor(value);
  return !v || (/diesel/.test(v)&&/(benzina|benzină|petrol)/.test(v)&&/[\\/|]/.test(v));
}
function explicitMotorPower(value){
  const m=String(value||'').match(/(?:^|\\D)(\\d{2,4})\\s*(?:cp|hp|bhp)(?:\\D|$)/i);
  return m?String(Number(m[1])):'';
}
function motorPowerFromStock(brand,model,motor){
  const powers=[...new Set(cars.filter(c=>
    String(c.marca||'').toLowerCase()===String(brand||'').toLowerCase() &&
    String(c.model||'').toLowerCase()===String(model||'').toLowerCase() &&
    normalizeMotor(c.motor)===normalizeMotor(motor) && String(c.cp||'').trim()
  ).map(c=>String(c.cp).replace(/\\D/g,'' )).filter(Boolean))];
  return powers.length===1?powers[0]:'';
}
// Catalog tehnic offline pentru motorizări uzuale (în principal generații 2015+).
// CP reprezintă puterea versiunii uzuale; pot exista diferențe după an și piață.
const MOTOR_CATALOG = {
  "nissan|qashqai":[["1.2 DIG-T",115],["1.3 DIG-T",140],["1.3 DIG-T",160],["1.5 dCi",110],["1.5 Blue dCi",115],["1.6 dCi",130]],
  "nissan|x-trail":[["1.6 dCi",130],["1.7 dCi",150],["2.0 dCi",177],["1.3 DIG-T",160],["1.5 e-POWER",204]],
  "renault|kadjar":[["1.2 TCe",130],["1.3 TCe",140],["1.3 TCe",160],["1.5 dCi",110],["1.5 Blue dCi",115],["1.6 dCi",130],["1.7 Blue dCi",150]],
  "renault|megane":[["1.2 TCe",130],["1.3 TCe",115],["1.3 TCe",140],["1.3 TCe",160],["1.5 dCi",110],["1.5 Blue dCi",115],["1.6 dCi",130],["1.6 E-TECH PHEV",160]],
  "renault|talisman":[["1.3 TCe",160],["1.6 TCe",150],["1.6 TCe",200],["1.5 dCi",110],["1.6 dCi",130],["2.0 Blue dCi",160]],
  "renault|scenic":[["1.2 TCe",130],["1.3 TCe",140],["1.3 TCe",160],["1.5 dCi",110],["1.6 dCi",130]],
  "ford|kuga":[["1.5 EcoBoost",150],["1.5 EcoBoost",182],["1.5 TDCi",120],["2.0 TDCi",150],["2.0 TDCi",180],["2.0 EcoBlue",150],["2.0 EcoBlue",190],["2.5 PHEV",225]],
  "ford|focus":[["1.0 EcoBoost",100],["1.0 EcoBoost",125],["1.5 EcoBoost",150],["1.5 TDCi",120],["2.0 TDCi",150]],
  "peugeot|3008":[["1.2 PureTech",130],["1.6 THP",165],["1.6 PureTech",180],["1.5 BlueHDi",130],["2.0 BlueHDi",150],["2.0 BlueHDi",180],["1.6 Hybrid",225],["1.6 Hybrid4",300]],
  "peugeot|5008":[["1.2 PureTech",130],["1.6 THP",165],["1.5 BlueHDi",130],["2.0 BlueHDi",150],["2.0 BlueHDi",180]],
  "peugeot|308":[["1.2 PureTech",110],["1.2 PureTech",130],["1.6 THP",165],["1.5 BlueHDi",100],["1.5 BlueHDi",130],["2.0 BlueHDi",150],["1.6 Hybrid",180],["1.6 Hybrid",225]],
  "peugeot|2008":[["1.2 PureTech",100],["1.2 PureTech",130],["1.5 BlueHDi",100],["1.5 BlueHDi",110],["1.5 BlueHDi",130],["e-2008 electric",136]],
  "opel|grandland x":[["1.2 Turbo",130],["1.6 Turbo",180],["1.5 Diesel",130],["2.0 Diesel",177],["1.6 Hybrid",225],["1.6 Hybrid4",300]],
  "citroën|c5 aircross":[["1.2 PureTech",130],["1.6 PureTech",180],["1.5 BlueHDi",130],["2.0 BlueHDi",180],["1.6 Hybrid",225]],
  "hyundai|tucson":[["1.6 GDi",132],["1.6 T-GDi",177],["1.6 T-GDi",180],["1.6 CRDi",136],["1.6 CRDi",136],["2.0 CRDi",185],["1.6 Hybrid",230],["1.6 Plug-in Hybrid",265]],
  "hyundai|santa fe":[["2.2 CRDi",200],["2.2 CRDi",202],["2.4 GDi",188],["2.5 T-GDi",281],["1.6 Hybrid",230],["1.6 Plug-in Hybrid",265]],
  "kia|sportage":[["1.6 GDi",132],["1.6 T-GDi",177],["1.6 CRDi",115],["1.6 CRDi",136],["2.0 CRDi",185],["1.6 T-GDi Hybrid",230],["1.6 T-GDi PHEV",265]],
  "kia|sorento":[["2.2 CRDi",200],["2.2 CRDi",202],["2.4 GDi",188],["3.3 GDi",290],["1.6 T-GDi Hybrid",230],["1.6 T-GDi PHEV",265]],
  "dacia|duster":[["1.0 TCe",90],["1.0 TCe",100],["1.2 TCe",125],["1.3 TCe",130],["1.3 TCe",150],["1.5 dCi",110],["1.5 Blue dCi",115],["1.6 SCe",115],["1.6 Hybrid",140]],
  "volvo|xc60":[["2.0 D4",190],["2.0 D5",235],["2.0 B4 Diesel",197],["2.0 B5 Diesel",235],["2.0 T5",250],["2.0 T6",310],["T8 Plug-in Hybrid",390],["T8 Plug-in Hybrid",407]],
  "volvo|xc90":[["2.0 D4",190],["2.0 D5",235],["2.0 B5 Diesel",235],["2.0 T5",250],["2.0 T6",310],["T8 Plug-in Hybrid",390],["T8 Plug-in Hybrid",455]],
  "volvo|xc40":[["1.5 T3",163],["2.0 T4",190],["2.0 T5",247],["2.0 D3",150],["2.0 D4",190],["T5 Plug-in Hybrid",262]],
  "volvo|s90":[["2.0 D4",190],["2.0 D5",235],["2.0 B5",250],["2.0 T5",250],["2.0 T6",310],["T8 Plug-in Hybrid",390]],
  "bmw|3 series":[["2.0 318d",150],["2.0 320d",190],["2.0 330d",265],["2.0 320i",184],["2.0 330i",258],["3.0 330d",265],["3.0 340i",326],["330e Plug-in Hybrid",292]],
  "bmw|5 series":[["2.0 520d",190],["2.0 525d",231],["2.0 530i",252],["3.0 530d",265],["3.0 540i",340],["530e Plug-in Hybrid",292]],
  "bmw|x1":[["1.5 18i",136],["2.0 20i",192],["2.0 25i",231],["1.5 18d",150],["2.0 20d",190],["2.0 25d",231]],
  "bmw|x3":[["2.0 20i",184],["2.0 30i",252],["3.0 M40i",360],["2.0 18d",150],["2.0 20d",190],["3.0 30d",265],["xDrive30e Plug-in Hybrid",292]],
  "bmw|x5":[["2.0 25d",231],["3.0 30d",265],["3.0 40d",340],["3.0 40i",340],["4.4 50i",462],["45e Plug-in Hybrid",394]],
  "audi|a4":[["1.4 TFSI",150],["2.0 TFSI",190],["2.0 TFSI",252],["2.0 TDI",150],["2.0 TDI",190],["3.0 TDI",218]],
  "audi|a6":[["2.0 TFSI",190],["2.0 TFSI",245],["2.0 TDI",204],["3.0 TDI",218],["3.0 TDI",286]],
  "audi|q5":[["2.0 TFSI",190],["2.0 TFSI",252],["2.0 TDI",150],["2.0 TDI",190],["3.0 TDI",286],["50 TFSI e PHEV",299]],
  "volkswagen|tiguan":[["1.4 TSI",150],["1.5 TSI",150],["2.0 TSI",180],["2.0 TSI",220],["2.0 TDI",150],["2.0 TDI",190],["2.0 TDI",240],["1.4 eHybrid",245]],
  "škoda|kodiaq":[["1.4 TSI",150],["1.5 TSI",150],["2.0 TSI",190],["2.0 TSI",245],["2.0 TDI",150],["2.0 TDI",190]],
  "toyota|rav4":[["2.0 Valvematic",152],["2.5 Hybrid",218],["2.5 Hybrid AWD",222],["2.5 Plug-in Hybrid",306]],
  "toyota|corolla":[["1.2 Turbo",116],["1.6 Valvematic",132],["1.8 Hybrid",122],["1.8 Hybrid",140],["2.0 Hybrid",184]],
  "toyota|c-hr":[["1.2 Turbo",116],["1.8 Hybrid",122],["2.0 Hybrid",184]],
  "honda|cr-v":[["1.5 VTEC Turbo",173],["1.5 VTEC Turbo",193],["2.0 i-MMD Hybrid",184]],
  "mercedes-benz|c-class":[["C 180",156],["C 200",184],["C 220d",170],["C 300",258],["C 300e Plug-in Hybrid",320]],
  "mercedes-benz|glc":[["GLC 200",197],["GLC 250",211],["GLC 300",258],["GLC 220d",170],["GLC 250d",204],["GLC 300d",245],["GLC 300e Plug-in Hybrid",320]],
  "mercedes-benz|gle":[["GLE 250d",204],["GLE 300d",245],["GLE 350d",258],["GLE 400d",330],["GLE 450",367],["GLE 350de Plug-in Hybrid",320]],
  "land rover|evoque (range rover evoque)":[["2.0 Si4",240],["2.0 TD4",150],["2.0 TD4",180],["2.0 SD4",240],["1.5 P300e Plug-in Hybrid",309]],
  "porsche|cayenne":[["3.0 V6",340],["2.9 V6",440],["4.0 V8",550],["3.0 E-Hybrid",462],["4.0 Turbo E-Hybrid",739]]
};

function renderMotorChoices(currentMotor=''){
  const brand=$('f_marca')?.value||'',model=$('f_model')?.value||'';
  const wrap=$('motor_choices'),select=$('f_motor');
  if(!wrap||!select)return;
  const matches=c=>String(c.marca||'').toLowerCase()===brand.toLowerCase()&&String(c.model||'').toLowerCase()===model.toLowerCase()&&String(c.motor||'').trim()&&!isGenericMotor(c.motor);
  const active=[...new Set(cars.filter(c=>!c.vandut&&matches(c)).map(c=>String(c.motor).trim()))].sort((a,b)=>a.localeCompare(b,'ro'));
  const archived=[...new Set(cars.filter(c=>c.vandut&&matches(c)).map(c=>String(c.motor).trim()))].sort((a,b)=>a.localeCompare(b,'ro'));
  const key=brand.toLowerCase()+'|'+model.toLowerCase();
  const catalog=(MOTOR_CATALOG[key]||[]).map(([name,cp])=>({name,cp:String(cp)}));
  const powerFor=name=>{
    const exact=catalog.find(x=>normalizeMotor(x.name)===normalizeMotor(name));
    if(exact)return exact.cp;
    const stock=motorPowerFromStock(brand,model,name);
    return explicitMotorPower(name)||stock||'';
  };
  const knownNames=[...catalog.map(x=>x.name),...archived];
  const known=[...new Map(knownNames.filter(v=>!active.some(a=>normalizeMotor(a)===normalizeMotor(v))).map(v=>[normalizeMotor(v),v])).values()];
  if(currentMotor&&!isGenericMotor(currentMotor)&&!active.some(v=>normalizeMotor(v)===normalizeMotor(currentMotor))&&!known.some(v=>normalizeMotor(v)===normalizeMotor(currentMotor)))known.unshift(currentMotor.trim());
  const option=v=>{
    const cp=powerFor(v);
    const label=cp?(`${v} — ${cp} CP`):v;
    return `<option value="${E(v)}" data-cp="${E(cp)}" ${normalizeMotor(v)===normalizeMotor(currentMotor)?'selected':''}>${E(label)}</option>`;
  };
  select.innerHTML='<option value="">Selectează motorizarea…</option>'+
    (active.length?`<optgroup label="DISPONIBILE LA AUTOPLAZA">${active.map(option).join('')}</optgroup>`:'')+
    (known.length?`<optgroup label="ALTE MOTORIZĂRI CUNOSCUTE">${known.map(option).join('')}</optgroup>`:'');
  wrap.innerHTML=active.length||known.length
    ?'<span style="font-size:12px;color:var(--m)">Întâi motorizările din stoc, apoi catalogul tehnic offline. CP se completează automat când varianta este identificată.</span>'
    :'<span style="font-size:12px;color:var(--m)">Catalogul offline nu conține încă variante pentru acest model. Poți introduce motorul manual.</span>';
}

// Profil local de echipare: se aplică instant, fără apel AI.
// Este orientativ, deoarece dotările diferă după an, generație și piață.
let lastTrimPresetTags=[];
function getLocalTrimEquipment(brand,model,trim,year){
  const t=String(trim||'').toLowerCase();
  const base=['ABS','ESP / controlul stabilității','Aer condiționat','Geamuri electrice','Oglinzi electrice','Închidere centralizată'];
  const mid=['Cruise control','Volan multifuncțional','Computer de bord','Senzor ploaie','Senzor lumină','Senzori parcare spate'];
  const high=['Climatizare 2 zone','Acces fără cheie (Keyless Go)','Navigație','Cameră marșarier','Faruri LED','Încălzire scaune față','Interior mixt piele/textil'];
  const sport=['Scaune sport / ergonomice AGR','Jante aliaj R18+','Faruri adaptive'];
  const premium=['Scaune reglabile electric','Memorie scaune','Portbagaj electric','Sistem audio premium','Trapă panoramică'];
  let result=[...base];
  if(/business|comfort|style|intens|n-connecta|active|ambition|trend|titanium|momentum|advantage|progressive|elegance|life|expression|dynamic|design|luxury|premium|plus/i.test(t))result.push(...mid);
  if(/tekna|initiale|intens|gt|allure|shine|ultimate|vignale|highline|r-line|sportline|inscription|r-design|m sport|s line|executive|flagship|excellence|ultra|hse|autobiography|opera|rivoli|luxury|premium/i.test(t))result.push(...high);
  if(/gt|gts|amg|m sport|r-line|r-dynamic|john cooper|sportline|f sport/i.test(t))result.push(...sport);
  if(/initiale|ultimate|vignale|autobiography|ultra|excellence|opera|flagship|turbo|gts/i.test(t))result.push(...premium);
  return [...new Set(result)].filter(x=>TAGS.includes(x));
}
function applyTrimPresetToCurrentForm(){
  const brand=$('f_marca')?.value||'',model=$('f_model')?.value||'',trim=$('f_pachet')?.value.trim()||'',year=$('f_an')?.value.trim()||'';
  const hidden=$('f_tags'),status=$('equipmentStatus');
  if(!hidden||!status||!brand||!model||!trim)return;
  const selected=new Set((hidden.value||'').split(', ').filter(Boolean));
  lastTrimPresetTags.forEach(tag=>selected.delete(tag));
  const suggested=getLocalTrimEquipment(brand,model,trim,year);
  lastTrimPresetTags=suggested;
  suggested.forEach(tag=>selected.add(tag));
  hidden.value=[...selected].join(', ');
  $('box').querySelectorAll('[data-tag]').forEach(b=>b.classList.toggle('on',selected.has(b.dataset.tag)));
  $('box').querySelectorAll('.equipment-group').forEach(group=>{
    const count=group.querySelectorAll('[data-tag].on').length;
    const total=group.querySelectorAll('[data-tag]').length;
    const counter=group.querySelector('.equipment-heading span');
    if(counter)counter.textContent=count+'/'+total;
  });
  status.textContent=suggested.length
    ? suggested.length+' dotări din profilul local au fost selectate instant. Profil orientativ — verifică fiecare dotare pe automobil.'
    : 'Nu există un profil local pentru acest pachet. Selectează manual dotările confirmate.';
  status.className='status '+(suggested.length?'ok':'');
}
// Identifică pachetul cel mai apropiat de dotările bifate — exclusiv local, fără AI.
function inferClosestTrimFromTags(){
  const brand=$('f_marca')?.value||'',model=$('f_model')?.value||'';
  const selected=[...new Set(($('f_tags')?.value||'').split(',').map(x=>x.trim()).filter(Boolean))];
  const status=$('equipmentStatus'),input=$('f_pachet'),chips=$('trim_chips');
  if(!brand||!model||selected.length<2||!input||!chips)return;
  const candidates=getTrimsForBrand(brand);
  let best=null;
  for(const trim of candidates){
    const profile=getLocalTrimEquipment(brand,model,trim,$('f_an')?.value||'');
    const overlap=selected.filter(tag=>profile.includes(tag)).length;
    const precision=overlap/Math.max(1,profile.length);
    const recall=overlap/Math.max(1,selected.length);
    const score=(2*precision*recall)/Math.max(0.0001,precision+recall);
    if(!best||score>best.score)best={trim,score,overlap,profile};
  }
  if(!best||best.overlap<2||best.score<0.22){
    if(status){status.textContent='Dotările sunt salvate. Nu există suficiente potriviri pentru a sugera un pachet cu încredere.';status.className='status';}
    return;
  }
  input.value=best.trim;
  chips.innerHTML=renderTrimChips(brand,best.trim);
  if(status){
    status.textContent='Pachet sugerat automat: '+best.trim+' (potrivire orientativă '+Math.round(best.score*100)+'%). Verifică echiparea reală — nivelurile diferă după an și piață.';
    status.className='status ok';
  }
}
function showCarSummary(c){
  const val=(v,unit='')=>v!==undefined&&v!==null&&String(v).trim()!==''?E(v)+unit:'—';
  const groupIcons={'Siguranță':'🛡️','Asistență la condus':'🚘','Parcare și camere':'📷','Scaune și interior':'💺','Confort și climatizare':'❄️','Multimedia și navigație':'📱','Exterior și iluminare':'💡'};
  const tagIcon=(t,group)=>{
    if(/încălzi|climat|aer condi|ventila|parbriz/i.test(t))return '❄️';
    if(/camer|senzori parcare|parktronic|parcare/i.test(t))return '📷';
    if(/scaun|piele|alcantara|velur|volan|plafon/i.test(t))return '💺';
    if(/faruri|led|matrix|iluminare/i.test(t))return '💡';
    if(/naviga|carplay|audio|head-up|computer/i.test(t))return '📱';
    if(/cruise|acc|distronic|bandă|coborâre|auto hold|start-stop/i.test(t))return '🚘';
    if(/abs|esp|frânare|unghi mort|alarmă|presiune|oboseală|indicatoare/i.test(t))return '🛡️';
    if(/trapă|portbagaj|cârlig|jante|geamuri fumurii/i.test(t))return '🚗';
    return groupIcons[group]||'✓';
  };
  const selectedCount=(c.tags||'').split(',').map(x=>x.trim()).filter(Boolean).length;
  const equipmentGroups=Object.entries(EQUIPMENT_GROUPS).map(([group,items])=>{
    const selected=items.filter(t=>(c.tags||'').split(',').some(x=>x.trim().toLowerCase()===t.toLowerCase()));
    return selected.length?'<section class="summary-equipment-group"><div class="summary-equipment-heading"><span class="summary-group-icon">'+(groupIcons[group]||'✦')+'</span><div><b>'+E(group)+'</b><small>'+selected.length+' dotări</small></div></div><div class="summary-equipment-grid">'+selected.map(t=>'<div class="summary-equipment-item"><span class="summary-item-icon">'+tagIcon(t,group)+'</span><span>'+E(t)+'</span></div>').join('')+'</div></section>':'';
  }).join('');
  const tags=(c.tags||'').split(',').map(x=>x.trim()).filter(Boolean);
  const strengths=[];
  if(c.caroserie)strengths.push('Caroserie '+c.caroserie+(c.caroserie.toLowerCase()==='suv'?' — poziție înaltă la volan și format practic.':' — tip de caroserie înregistrat în fișă.'));
  if(c.combustibil==='Plug-in hibrid')strengths.push('Sistem plug-in hybrid: poate rula electric când bateria este încărcată; autonomia electrică nu este introdusă în fișă.');
  else if(c.combustibil==='Electric')strengths.push('Propulsie complet electrică, fără consum de benzină sau motorină.');
  else if(c.combustibil==='Hibrid')strengths.push('Sistem hibrid, potrivit pentru utilizare mixtă; consumul afișat este estimativ dacă nu a fost confirmat.');
  if(c.cutie==='Automată')strengths.push('Cutie automată — confort sporit în traficul urban.');
  if(c.km!==''&&c.km!==undefined)strengths.push(c.km==='0'?'Kilometraj înregistrat: 0 km.':'Kilometraj înregistrat: '+Number(c.km).toLocaleString('ro-RO')+' km.');
  if(tags.length)strengths.push(tags.length+' dotări confirmate în fișă, prezentate pe categorii mai jos.');
  const consumption=c.combustibil==='Plug-in hibrid'
    ?[['Baterie plină — primii 100 km',val(c.consum_plin,' L/100 km')],['Baterie goală',val(c.consum_gol,' L/100 km')],['Consum electric',val(c.consum_electric,' kWh/100 km')]]
    :c.combustibil==='Electric'?[['Consum electric',val(c.consum_electric,' kWh/100 km')]]
    :[['Urban',val(c.consum_urban,' L/100 km')],['Extraurban',val(c.consum_extraurban,' L/100 km')],['Mixt',val(c.consum_mixt,' L/100 km')]];
  const consumptionRows=consumption.map(([k,v])=>'<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--l)"><span style="color:var(--m)">'+E(k)+'</span><b>'+v+'</b></div>').join('');
  const missing=[!c.an&&'anul',!c.motor&&'motorizarea',!c.cp&&'puterea',!c.km&&'kilometrajul',!c.tags&&'dotările confirmate',!consumption.some(([,v])=>v!=='—')&&'consumul'].filter(Boolean);
  const pitch=[c.marca,c.model,c.pachet,c.an].filter(Boolean).join(' ');
  open_('<div class="sticky-bar" style="margin:-16px -16px 12px;padding:12px 16px"><div class="sticky-left"><button id="summaryBack">← Înapoi la automobil</button></div><span class="sticky-title">Fișa de prezentare</span></div>'+
    (c.foto?'<img src="'+E(c.foto)+'" alt="" style="width:100%;max-height:210px;object-fit:cover;border-radius:12px">':'')+
    '<h1>'+E(pitch||'Automobil')+'</h1><p style="color:var(--a);font-size:20px;font-weight:750">'+E(price(c))+'</p>'+
    '<section style="background:var(--s);border:1px solid var(--l);border-radius:12px;padding:12px;margin:12px 0"><b>Date tehnice</b><div class="g" style="margin-top:8px">'+[['Motor',c.motor],['Putere',c.cp?c.cp+' CP':''],['Cutie',c.cutie],['Combustibil',c.combustibil],['Tracțiune',c.tractiune],['Caroserie',c.caroserie],['An',c.an],['Kilometraj',c.km?Number(c.km).toLocaleString('ro-RO')+' km':''],['Culoare',c.culoare],['VIN',c.vin]].map(([k,v])=>'<div><small style="color:var(--m)">'+E(k)+'</small><div style="font-weight:650">'+val(v)+'</div></div>').join('')+'</div></section>'+
    '<section style="background:var(--s);border:1px solid var(--l);border-radius:12px;padding:12px;margin:12px 0"><b>Consum înregistrat</b><p class="status">Valorile pot fi estimări. Verifică dacă sunt confirmate pentru automobilul concret.</p>'+consumptionRows+'</section>'+
    '<section style="background:var(--s);border:1px solid var(--l);border-radius:12px;padding:12px;margin:12px 0"><b>Puncte forte de prezentat</b>'+(strengths.length?'<ul>'+strengths.map(x=>'<li style="margin:7px 0">'+E(x)+'</li>').join('')+'</ul>':'<p class="status">Completează datele și dotările pentru a evidenția avantajele.</p>')+'</section>'+
    '<section class="summary-equipment-section"><div class="summary-equipment-top"><div><b>Dotări confirmate</b><small>Organizate pe categorii, pentru identificare rapidă</small></div><span class="summary-equipment-total">'+selectedCount+'</span></div>'+(equipmentGroups||'<p class="status">Nu sunt dotări confirmate înregistrate.</p>')+'</section>'+
    (c.dotari?'<section style="background:var(--s);border:1px solid var(--l);border-radius:12px;padding:12px;margin:12px 0"><b>Note despre automobil</b><p>'+E(c.dotari)+'</p></section>':'')+
    (missing.length?'<section style="border:1px solid rgba(230,160,160,.4);border-radius:12px;padding:12px;margin:12px 0"><b style="color:#e6a0a0">De completat / verificat</b><p style="font-size:13px;color:var(--m)">'+E(missing.join(', '))+'</p></section>':'')+
    '<div class="r"><button id="summaryEdit" class="p">Editează fișa</button></div>');
  $('summaryBack').onclick=()=>form(c);
  $('summaryEdit').onclick=()=>form(c);
}

function form(c,o0=c.id?c:{}){
  lastTrimPresetTags=[];
  let foto=c.foto||'',fotoNoua=false;
  const brands=Object.keys(AUTO_CATALOG);
  const brandOptions='<option value="">Selectează marca…</option>'+brands.map(b=>`<option value="${E(b)}" ${b===c.marca?'selected':''}>${E(b)}</option>`).join('');

  const fieldsHtml=F.map(([k,n,o])=>{
    if(k.startsWith('consum_'))return '';
    if(k==='marca'){
      return `<label>${n}<select id="f_marca">${brandOptions}</select></label>`;
    }
    if(k==='model'){
      return `<label>${n}<select id="f_model" ${getModelsForBrand(c.marca).length?'':'disabled'}>${renderModelOptions(c.marca,c.model)}</select></label>`;
    }
    if(k==='motor'){
      return `<div class="span2"><label>${n}<select id="f_motor"><option value="">Selectează motorizarea…</option></select></label><div id="motor_choices" style="margin-top:7px"></div><label style="margin-top:8px">Altă motorizare (dacă nu apare în listă)<input id="f_motor_manual" value="" placeholder="Introdu manual doar dacă lipsește"></label></div>`;
    }
    if(k==='pachet'){
      return `<div class="span2"><label>${n}<input id="f_pachet" value="${E(c.pachet)}" placeholder="Selectează mai jos sau scrie echiparea…"></label><div class="w" id="trim_chips">${renderTrimChips(c.marca,c.pachet)}</div><p id="equipmentStatus" class="status" aria-live="polite">Alege pachetul pentru a aplica instant un profil local orientativ. Verifică dotările pe automobil.</p></div>`;
    }
    if(o==='c'){
      const selectedTags=(c[k]||'').split(', ').filter(Boolean);
      return `<div class="span2"><label>${n}</label><input type="hidden" id="f_${k}" value="${E(c[k])}"><div class="equipment-groups">${Object.entries(EQUIPMENT_GROUPS).map(([group,items])=>`<section class="equipment-group"><div class="equipment-heading">${E(group)} <span>${items.filter(t=>selectedTags.includes(t)).length}/${items.length}</span></div><div class="w">${items.map(t=>`<button type="button" data-tag="${E(t)}" class="${selectedTags.includes(t)?'on':''}">${E(t)}</button>`).join('')}</div></section>`).join('')}</div></div>`;
    }
    if(Array.isArray(o)){
      return `<label>${n}<select id="f_${k}"><option value=""></option>${o.map(v=>`<option ${c[k]===v?'selected':''}>${E(v)}</option>`).join('')}</select></label>`;
    }
    if(o==='t'){
      return `<label class="span2">${n}<textarea id="f_${k}" rows="5">${E(c[k])}</textarea></label>`;
    }
    return `<label>${n}<input id="f_${k}" value="${E(c[k])}" ${o?'inputmode="numeric"':''}></label>`;
  }).join('');

  const consumptionHtml=`
    <section class="span2" style="border:1px solid var(--l);border-radius:12px;padding:12px;margin-top:10px">
      <b>Consum real estimat — fără AI</b>
      <p class="status">Estimare orientativă după motor, combustibil și tipul mașinii. Completează sau corectează valorile după experiența reală.</p>
      <div class="g" style="margin-top:8px">
        <label data-consumption-field="consum_urban">Urban (L/100 km)<input id="f_consum_urban" inputmode="decimal" value="${E(c.consum_urban||'')}"></label>
        <label data-consumption-field="consum_extraurban">Extraurban (L/100 km)<input id="f_consum_extraurban" inputmode="decimal" value="${E(c.consum_extraurban||'')}"></label>
        <label data-consumption-field="consum_mixt">Mixt (L/100 km)<input id="f_consum_mixt" inputmode="decimal" value="${E(c.consum_mixt||'')}"></label>
        <label data-consumption-field="consum_plin">PHEV — baterie plină, primii 100 km (L/100 km)<input id="f_consum_plin" inputmode="decimal" value="${E(c.consum_plin||'')}"></label>
        <label data-consumption-field="consum_gol">PHEV — baterie goală (L/100 km)<input id="f_consum_gol" inputmode="decimal" value="${E(c.consum_gol||'')}"></label>
        <label data-consumption-field="consum_electric">Electric (kWh/100 km)<input id="f_consum_electric" inputmode="decimal" value="${E(c.consum_electric||'')}"></label>
      </div>
      <div class="r" style="margin-top:10px"><button type="button" id="estimateConsumption" class="p">Calculează / completează estimarea</button></div>
      <p id="consumptionStatus" class="status" aria-live="polite"></p>
    </section>`;
  open_(`<h1>${c.id?'Fișa automobilului':'Automobil nou'}</h1>
    ${c.id?'<button type="button" id="showCarSummary" class="p" style="margin:10px 0">📄 Fișa de prezentare</button>':''}
    <section class="vin-panel" style="border:1px solid var(--l);border-radius:14px;padding:12px;margin:12px 0">
      <b>Identificare automată după VIN</b>
      <p class="status">Introdu VIN-ul de 17 caractere. Datele găsite completează doar câmpurile goale și trebuie verificate.</p>
      <div class="r"><input id="vinLookup" maxlength="17" autocomplete="off" autocapitalize="characters" placeholder="VIN – 17 caractere" value="${E(c.vin)}"><button type="button" id="decodeVin" class="p" style="width:auto;white-space:nowrap">Decodifică</button></div>
      <p id="vinStatus" class="status" aria-live="polite"></p>
    </section>
    <img id="pv" alt="" ${foto?`src="${E(foto)}"`:'hidden'}>
    <label style="margin-bottom:10px">Fotografie<input id="f_foto" type="file" accept="image/*"></label>
    <div class="g">${fieldsHtml}</div>${consumptionHtml}
    <p id="er" class="pr"></p>
    <div class="r"><button id="no">Închide</button><button class="p" id="ok">Salvează</button></div>
    ${c.id?`<button id="sold" style="margin-top:8px">${c.vandut?'Readu în stoc':'Marchează vândut'}</button>`:''}
    ${c.id?'<button id="deleteCar" type="button" style="margin-top:8px;border-color:#a44;color:#e6a0a0">Șterge automobilul</button>':''}
    ${(c.istoric||[]).map(h=>`<label style="margin-top:6px">${E(h)}</label>`).join('')}`);

  $('no').onclick=close_;
  if(c.id)$('showCarSummary').onclick=()=>showCarSummary(c);

  $('decodeVin').onclick=async()=>{
    const vin=$('vinLookup').value.trim().toUpperCase();
    const status=$('vinStatus'),btn=$('decodeVin');
    if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)){
      status.textContent='VIN invalid: sunt necesare 17 caractere; literele I, O și Q nu se folosesc.';
      status.className='status bad';return;
    }
    btn.disabled=true;btn.textContent='Se verifică…';
    status.textContent='Se caută datele VIN…';status.className='status';
    try{
      const response=await fetch('/api/vin/'+encodeURIComponent(vin),{
        cache:'no-store',signal:AbortSignal.timeout(20000)
      });
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(result.error||'Decodificarea VIN a eșuat.');
      const d=result.data||{};
      const putIfEmpty=(field,value)=>{
        const el=$('f_'+field),v=String(value||'').trim();
        if(el&&v&&!el.value.trim()){el.value=v;return 1}
        return 0;
      };
      let count=0;
      count+=putIfEmpty('vin',vin);
      count+=putIfEmpty('marca',d.marca);
      count+=putIfEmpty('model',d.model);
      count+=putIfEmpty('an',d.an);
      count+=putIfEmpty('pachet',d.pachet);
      count+=putIfEmpty('motor',d.motor);
      count+=putIfEmpty('cp',d.cp);
      const normalize={
        combustibil:v=>{const x=v.toLowerCase();return /plug.?in|phev/.test(x)?'Plug-in hibrid':/hybrid/.test(x)?'Hibrid':/diesel/.test(x)?'Diesel':/electric/.test(x)?'Electric':/gasoline|petrol/.test(x)?'Benzină':/natural gas|cng|lpg/.test(x)?'Gaz':''},
        cutie:v=>/automat|automatic|cvt|dct|dual clutch/.test(v.toLowerCase())?'Automată':/manual/.test(v.toLowerCase())?'Manuală':'',
        caroserie:v=>{const x=v.toLowerCase();return /sport utility|suv|crossover/.test(x)?'SUV':/sedan/.test(x)?'Sedan':/hatchback/.test(x)?'Hatchback':/wagon|estate/.test(x)?'Universal':/coupe/.test(x)?'Coupe':/pickup/.test(x)?'Pickup':/van|minivan|multi-purpose/.test(x)?'Monovolum':''},
        tractiune:v=>{const x=v.toLowerCase();return /awd|4wd|4x4|all wheel|four wheel/.test(x)?'4x4':/rwd|rear wheel/.test(x)?'Spate':/fwd|front wheel/.test(x)?'Față':''}
      };
      for(const field of ['combustibil','cutie','caroserie','tractiune']){
        const value=d[field]?normalize[field](String(d[field])):'';
        count+=putIfEmpty(field,value);
      }
      const extra=[d.detalii?.serie&&'Serie: '+d.detalii.serie,d.detalii?.cilindri&&'Cilindri: '+d.detalii.cilindri,d.detalii?.taraAsamblare&&'Țara asamblării: '+d.detalii.taraAsamblare].filter(Boolean);
      if(extra.length){
        const notes=$('f_dotari');
        if(notes)notes.value=[notes.value,'Date VIN: '+extra.join('; ')].filter(Boolean).join('\n');
      }
      status.textContent='Identificare reușită. '+count+' câmpuri completate. '+(result.note||'Verifică datele înainte de salvare.');
      status.className='status ok';
    }catch(err){
      status.textContent=err.name==='TimeoutError'||err.name==='AbortError'
        ?'Decodificarea a expirat. Încearcă din nou.'
        :(err.message||'Nu am putut decodifica VIN-ul.');
      status.className='status bad';
    }finally{btn.disabled=false;btn.textContent='Decodifică'}
  };
  $('vinLookup').oninput=()=>{
    $('vinLookup').value=$('vinLookup').value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g,'').slice(0,17);
  };
  $('f_vin').oninput=()=>{$('vinLookup').value=$('f_vin').value.toUpperCase()};

  // Actualizare dinamica modele & pachete la alegerea marcii
  const marcaInput=$('f_marca');
  const modelSelect=$('f_model');
  const trimWrap=$('trim_chips');
  const pachetInput=$('f_pachet');

  marcaInput.addEventListener('change',()=>{
    const val=marcaInput.value;
    const modelSelect=$('f_model');
    modelSelect.innerHTML=renderModelOptions(val,'');
    modelSelect.disabled=!getModelsForBrand(val).length;
    trimWrap.innerHTML=renderTrimChips(val,pachetInput.value);
    $('f_motor').value='';
    renderMotorChoices('');
  });
  modelSelect.addEventListener('change',()=>{$('f_motor').value='';renderMotorChoices('')});
  renderMotorChoices(c.motor||'');
  if(c.motor&&c.cp)$('f_cp').value=c.cp;

  pachetInput.addEventListener('input',()=>{
    trimWrap.innerHTML=renderTrimChips(marcaInput.value,pachetInput.value);
  });
  pachetInput.addEventListener('change',()=>{if(pachetInput.value.trim())applyTrimPresetToCurrentForm()});
  modelSelect.addEventListener('change',()=>{if(pachetInput.value.trim())applyTrimPresetToCurrentForm()});
  $('f_an').addEventListener('change',()=>{if(pachetInput.value.trim())applyTrimPresetToCurrentForm()});
  $('f_motor').addEventListener('change',()=>{
    const opt=$('f_motor').selectedOptions[0];
    const cp=opt?.dataset?.cp||explicitMotorPower($('f_motor').value)||motorPowerFromStock($('f_marca').value,$('f_model').value,$('f_motor').value);
    $('f_motor_manual').value='';
    $('f_cp').value=cp||'';
  });
  $('f_motor_manual').addEventListener('input',()=>{
    $('f_motor').value='';
    const cp=explicitMotorPower($('f_motor_manual').value);
    if(cp)$('f_cp').value=cp;
  });

  $('estimateConsumption').onclick=()=>applyLocalConsumption(true);
  ['f_motor','f_motor_manual','f_combustibil','f_caroserie','f_tractiune','f_cutie','f_an'].forEach(id=>{
    $(id)?.addEventListener('change',()=>{refreshConsumptionFields();applyLocalConsumption(false)});
  });
  refreshConsumptionFields();
  if(!c.consum_urban&&!c.consum_mixt&&!c.consum_plin&&!c.consum_gol&&!c.consum_electric)applyLocalConsumption(false);
  $('f_foto').onchange=async e=>{try{foto=await shrink(e.target.files[0]);fotoNoua=true;$('pv').src=foto;$('pv').hidden=false;$('er').textContent='Fotografie comprimată. Se va încărca în cloud la salvare.'}catch(err){$('er').textContent=err.message||'Poza nu a putut fi citită.'}};
  $('ok').onclick=()=>{
    const n={...c,id:c.id||Date.now().toString(36)+Math.random().toString(36).slice(2,8),foto,mod:Date.now()};if(fotoNoua)n.fotoPendingUpload=true;
    for(const[k,,o]of F){let v=$('f_'+k).value.trim();if(k==='motor'&&$('f_motor_manual')?.value.trim())v=$('f_motor_manual').value.trim();if(o==='n')v=v.replace(/\D/g,'');if(o==='d')v=v.replace(',','.').replace(/[^0-9.]/g,'');n[k]=k==='vin'?v.toUpperCase():v}
    if(!n.marca||!n.model)return $('er').textContent='Completează marca și modelul.';
    if(n.vin&&cars.some(a=>a.id!==n.id&&a.vin===n.vin))return $('er').textContent='Există deja un automobil cu acest VIN.';
    const d=F.filter(([k])=>(o0[k]||'')!==n[k]).map(([k,t])=>`${t}: ${o0[k]?E(o0[k])+' → ':''}${E(n[k])||'(gol)'}`);
    if(foto!==(c.foto||''))d.push('Fotografie nouă');
    if(c.id)n.istoric=[...(c.istoric||[]),...['pret','promo'].filter(k=>(o0[k]||'')!==n[k]).map(k=>`${new Date().toLocaleDateString('ro-RO')}: ${k} ${o0[k]||'-'} → ${n[k]||'-'}`)];
    d.length?ask(d.join('<br>'),()=>save([n])):close_();
  };
  if(c.id)$('sold').onclick=()=>{
    if(c.vandut)return ask('Automobilul revine în stocul activ.',()=>save([{...c,vandut:null,mod:Date.now()}]));
    open_(`<h1>Vânzare</h1><label>Preț final €<input id="sp" inputmode="numeric" value="${E(c.promo||c.pret)}"></label><label>Data<input id="sd" type="date" value="${new Date().toLocaleDateString('sv')}"></label><div class="r"><button id="no">Anulează</button><button class="p" id="ok">Confirmă vânzarea</button></div>`);
    $('no').onclick=close_;$('ok').onclick=()=>save([{...c,vandut:{pret:$('sp').value.replace(/\D/g,''),data:$('sd').value},mod:Date.now()}]);
  };
  if(c.id)$('deleteCar').onclick=()=>ask('Ștergi definitiv acest automobil? Acțiunea îl elimină din stocul comun și din arhivă.',()=>deleteCars([c.id]));
}

$('add').onclick=()=>form({});
$('q').oninput=()=>{if(!$('q').hidden&&$('list').hidden)view('s');draw()};
document.querySelectorAll('[data-mileage]').forEach(b=>b.onclick=()=>{mileageFilter=b.dataset.mileage||'all';draw()});
for(const[i,v]of[['t1',false],['t2',true]])$(i).onclick=()=>{arh=v;$('t1').className=v?'':'on';$('t2').className=v?'on':'';draw()};
$('exp').onclick=async()=>{try{const ok=await exportFile('stoc-botanica-'+new Date().toLocaleDateString('sv')+'.json',JSON.stringify({v:1,cars},null,2),'application/json');if(ok)say('Backup pregătit.')}catch{say('Exportul nu s-a finalizat.')}};
$('imp').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
try{const inc=JSON.parse(await f.text()).cars;let nou=0,up=0;const out=[];
for(const c of inc){if(!c.id||!c.marca)throw 0;const a=cars.find(a=>a.id===c.id)||(c.vin&&cars.find(a=>a.vin===c.vin));if(!a){nou++;out.push(c)}else if(c.mod>a.mod){up++;out.push({...c,id:a.id})}}
ask(`${nou} automobile noi, ${up} actualizate cu versiunea mai nouă, ${inc.length-out.length} neschimbate.`,()=>save(out))}catch{alertBox('Fișierul nu este un backup valid.')}};
function startLocalStorage(){
  db=null;storageMode='local';
  try{
    const raw=localStorage.getItem(LOCAL_KEY);
    if(raw){cars=JSON.parse(raw)||[]}
    else{cars=DEFAULT_CARS.slice();localStorage.setItem(LOCAL_KEY,JSON.stringify(cars))}
  }catch(e){
    storageMode='memory';cars=DEFAULT_CARS.slice();
    say('Stoc temporar în memorie. Pentru salvare stabilă deschide aplicația prin HTTPS.');
  }
  draw();
}
function mergeStock(primary,secondary){return StockSync.mergeStock(primary,secondary)}
const DELETED_KEY='stoc-botanica-deleted-v1';
function getDeletedIds(){try{return [...new Set((JSON.parse(localStorage.getItem(DELETED_KEY)||'[]')||[]).map(String))]}catch{return []}}
function setDeletedIds(ids){try{localStorage.setItem(DELETED_KEY,JSON.stringify([...new Set(ids.map(String))]))}catch(e){}}
async function removeLocalCars(ids){
 const remove=new Set(ids.map(String));cars=cars.filter(c=>!remove.has(String(c.id)));
 try{const old=JSON.parse(localStorage.getItem(LOCAL_KEY)||'[]');localStorage.setItem(LOCAL_KEY,JSON.stringify(old.filter(c=>!remove.has(String(c.id)))))}catch(e){}
 if(storageMode==='idb'&&db)await new Promise((resolve,reject)=>{try{const tx=db.transaction('cars','readwrite'),store=tx.objectStore('cars');ids.forEach(id=>store.delete(String(id)));tx.oncomplete=resolve;tx.onerror=tx.onabort=reject}catch(err){reject(err)}}).catch(()=>{});
}
async function flushDeletedCars(){
 const ids=getDeletedIds();if(!ids.length||!navigator.onLine)return true;
 const r=await fetch('/api/cars',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids}),cache:'no-store'}),d=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(d.error||'Nu am putut șterge automobilele din stocul comun.');
 setDeletedIds(getDeletedIds().filter(id=>!ids.includes(id)));return true;
}
async function deleteCars(ids){
 const unique=[...new Set(ids.map(String))];setDeletedIds([...getDeletedIds(),...unique]);await removeLocalCars(unique);
 unique.forEach(id=>selectedIds.delete(id));draw();refreshActiveViews();close_();
 try{await flushDeletedCars();say('Automobil șters din stocul local și comun.');$('syncStatus').textContent='Stoc sincronizat cu Supabase';$('syncStatus').className='status ok'}
 catch(e){say('Șters local. Ștergerea din cloud este în așteptare și se va relua la reconectare.');$('syncStatus').textContent='Ștergere în așteptare';$('syncStatus').className='status bad'}
}
let cloudBusy=false;
async function syncToCloud(items){
 if(!navigator.onLine||!items.length)return false;
 try{
  const ready=await uploadPendingPhotos(items);ready.forEach(c=>{const i=cars.findIndex(a=>a.id===c.id);if(i>=0)cars[i]=c});
  if(ready.some(c=>!c.fotoPendingUpload))await put(ready);
  const r=await fetch('/api/cars',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({cars:ready}),cache:'no-store'}),d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||'Sincronizare indisponibilă');
  $('syncStatus').textContent='Stoc sincronizat cu Supabase';$('syncStatus').className='status ok';return true;
 }catch(e){$('syncStatus').textContent='Salvat local (offline)';$('syncStatus').className='status bad';return false}
}
async function syncWithCloud(){
 if(cloudBusy||!navigator.onLine)return;cloudBusy=true;
 try{
  await flushDeletedCars();
  const r=await fetch('/api/cars',{cache:'no-store'}),d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||'Supabase indisponibil');
  const remote=Array.isArray(d.cars)?d.cars:[],remoteDeleted=Array.isArray(d.deletedIds)?d.deletedIds.map(String):[];
  const blockedIds=[...new Set([...getDeletedIds(),...remoteDeleted])];
  if(remoteDeleted.length)await removeLocalCars(remoteDeleted);
  let local=StockSync.withoutDeleted(cars,blockedIds);
  const changed=StockSync.getChangedCars(local,remote);
  if(changed.length){if(!await syncToCloud(changed))throw new Error('Nu am putut trimite modificările locale.');local=StockSync.withoutDeleted(cars,blockedIds);}
  cars=StockSync.withoutDeleted(mergeStock(remote,local),blockedIds);
  await put(cars);draw();if(!$('cl').hidden)panel();
  $('syncStatus').textContent='Stoc sincronizat cu Supabase';$('syncStatus').className='status ok';
 }catch(e){$('syncStatus').textContent=getDeletedIds().length?'Ștergere în așteptare':'Stoc local (sincronizare necesară)';$('syncStatus').className='status bad'}
 finally{cloudBusy=false}
}
function startIndexedDB(){
  try{
    if(!window.indexedDB){syncWithCloud();return;}
    const r=indexedDB.open('stoc-botanica',1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('cars'))r.result.createObjectStore('cars',{keyPath:'id'})};
    r.onsuccess=()=>{
      db=r.result;
      const tx=db.transaction('cars','readonly'),g=tx.objectStore('cars').getAll();
      g.onsuccess=()=>{
        const fromDb=Array.isArray(g.result)?g.result:[];
        const local=Array.isArray(cars)?cars:[];
        const merged=mergeStock(fromDb,local);
        cars=merged;
        storageMode='idb';
        try{localStorage.setItem(LOCAL_KEY,JSON.stringify(cars))}catch(e){}
        const write=db.transaction('cars','readwrite'),store=write.objectStore('cars');
        merged.forEach(c=>store.put(c));
        write.oncomplete=()=>{draw();syncWithCloud()};
        write.onerror=()=>{draw();syncWithCloud()};
        if(!merged.length)draw();
      };
      g.onerror=()=>{db=null;storageMode='local';draw()};
      try{navigator.storage?.persist?.()}catch(e){}
    };
    r.onerror=()=>{db=null;storageMode='local';syncWithCloud()};
    r.onblocked=()=>{db=null;storageMode='local';syncWithCloud()};
  }catch(e){db=null;storageMode='local';syncWithCloud()}
}
startLocalStorage();
startIndexedDB();

let hist=[],lastChatResults=null;
const view=v=>{
  const ch=v==='c',k=v==='k';arh=v==='a';
  for(const[i,x]of[['t0','c'],['t3','k'],['t1','s'],['t2','a']])$(i).className=v===x?'on':'';
  for(const i of['chat','cin'])$(i).hidden=!ch;
  $('cl').hidden=!k;
  for(const i of['list','io','add'])$(i).hidden=ch||k;
  $('q').hidden=k;
  $('mileageFilters').hidden=ch||k;
  draw();
  if(k)panel();
};
$('t0').onclick=()=>view('c');$('t1').onclick=()=>view('s');$('t2').onclick=()=>view('a');$('home').onclick=()=>view('c');
$('b5').onclick=()=>{window.location.href='/calculator.html'};
const log=h=>{const d=document.createElement('div');d.innerHTML=h;$('log').append(d);d.scrollIntoView({block:'nearest'});return d};
const pr=c=>+(c.promo||c.pret)||0,act=()=>cars.filter(c=>!c.vandut);

function renderResultsBlock(container,l,title,showBack=true){
  lastChatResults={container,l,title,showBack};
  container.innerHTML=(l.length?stickyBarHtml(title,showBack):'')+`<p style="color:var(--m);font-size:13px;margin:6px 0">${E(title)}</p>`+`<div class="cars-grid">${l.map(([c,w])=>cardHtml(c,true,w)).join('')}</div>`;
}

function results(l,title,box){
  if(box){renderResultsBlock(box,l,title,false);return}
  const d=document.createElement('div');
  $('log').append(d);
  renderResultsBlock(d,l,title,true);
  d.scrollIntoView({block:'nearest'});
}

function refreshActiveViews(){
  if(!$('list').hidden)draw();
  if(!$('cl').hidden)panel();
  if(lastChatResults && document.body.contains(lastChatResults.container)){
    renderResultsBlock(lastChatResults.container,lastChatResults.l,lastChatResults.title,lastChatResults.showBack);
  }
}

function handleListInteraction(e){
  if('back'in e.target.dataset){
    const block=e.target.closest('div')?.parentNode;
    if(block && $('log').contains(block)){block.remove();lastChatResults=null;}
    else{window.scrollTo({top:0,behavior:'smooth'});}
    return;
  }
  if('cmp'in e.target.dataset){
    return compare([...selectedIds]);
  }
  if('clr'in e.target.dataset){
    selectedIds.clear();
    refreshActiveViews();
    return;
  }
  const summary=e.target.closest('[data-summary]');
  if(summary){
    const car=cars.find(c=>c.id===summary.dataset.summary);
    if(car)showCarSummary(car);
    return;
  }
  const cb=e.target.closest('input[data-s]');
  if(cb){
    const id=cb.dataset.s;
    cb.checked?selectedIds.add(id):selectedIds.delete(id);
    refreshActiveViews();
    return;
  }
  const o=e.target.closest('[data-o]')||e.target.closest('.car');
  if(o){
    const id=o.dataset.o||o.dataset.id;
    const car=cars.find(c=>c.id===id);
    if(car)form(car);
  }
}
$('log').onclick=handleListInteraction;
$('list').onclick=handleListInteraction;
$('res').onclick=handleListInteraction;

function compare(ids){
  const l=cars.filter(c=>ids.includes(c.id));
  if(l.length<2)return alertBox('Bifează cel puțin două automobile pentru comparație.');
  const equipment=c=>[...new Set(String(c.tags||'').split(',').map(x=>x.trim()).filter(Boolean))];
  const allEquipment=l.map(equipment);
  const uniqueEquipment=allEquipment.map((items,i)=>items.filter(item=>!allEquipment.some((other,j)=>j!==i&&other.some(x=>x.toLowerCase()===item.toLowerCase()))));
  const differenceHtml=l.map((c,i)=>{
    const items=uniqueEquipment[i];
    return `<section style="padding:12px 0;border-bottom:1px solid var(--l)"><b>${E(c.marca)} ${E(c.model)} ${c.an?'('+E(c.an)+')':''}</b><div style="font-size:12px;color:var(--m);margin:4px 0 8px">Dotări confirmate pe care celelalte automobile nu le au în fișă</div>${items.length?`<div class="w">${items.map(t=>`<span class="badge new" style="display:inline-block;margin:3px">${E(t)}</span>`).join('')}</div>`:'<span style="font-size:13px;color:var(--m)">Nicio dotare exclusivă în datele înregistrate.</span>'}</section>`;
  }).join('');
  const common=allEquipment.length?allEquipment[0].filter(t=>allEquipment.slice(1).every(items=>items.some(x=>x.toLowerCase()===t.toLowerCase()))):[];
  open_(`<div class="sticky-bar" style="margin:-16px -16px 12px;padding:12px 16px"><div class="sticky-left"><button id="no">← Înapoi</button><span class="sticky-title">Comparație (${l.length})</span></div></div>
    <h3 style="margin:10px 0 4px">Ce are fiecare în plus</h3>
    <p style="font-size:12px;color:var(--m);margin:0">Diferențele sunt calculate din dotările confirmate salvate în fișele automobilelor.</p>
    ${differenceHtml}
    <section style="padding:12px 0;border-bottom:1px solid var(--l)"><b>Dotări comune</b><div style="margin-top:7px">${common.length?common.map(t=>`<span class="badge" style="display:inline-block;margin:3px">${E(t)}</span>`).join(''):'<span style="font-size:13px;color:var(--m)">Nu sunt dotări comune înregistrate.</span>'}</div></section>
    <h3 style="margin:16px 0 8px">Comparație tehnică</h3>
    <div style="overflow-x:auto"><table><tr><th>Specificație</th>${l.map(c=>`<th>${E(c.marca)} ${E(c.model)}</th>`).join('')}</tr>${F.slice(2).filter(([k])=>k!=='tags').map(([k,t])=>`<tr class="${new Set(l.map(c=>c[k]||'')).size>1?'dif':''}"><th>${t}</th>${l.map(c=>`<td>${E(c[k]||'-')}</td>`).join('')}</tr>`).join('')}</table></div>`);
  $('no').onclick=close_;
}

function normalizeSearchText(value){
  return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
}
function parseQuickStockSearch(query){
  const q=normalizeSearchText(query);
  if(!q || /\b(compara|comparatie|vinde|vand|adauga|modifica|fisa|dotari|consum|recomanda|client|istoric)\b/.test(q))return null;
  const filters=[];
  const add=test=>filters.push(test);
  let recognized=false;
  const bodyTerms=[['SUV',/\b(suv|crossover)\b/],['Sedan',/\b(sedan|berlina)\b/],['Hatchback',/\b(hatchback|compacta)\b/],['Universal',/\b(universal|break|wagon)\b/],['Coupe',/\bcoupe\b/],['Monovolum',/\b(monovolum|minivan)\b/],['Pickup',/\bpick.?up\b/]];
  for(const [value,re] of bodyTerms)if(re.test(q)){add(c=>normalizeSearchText(c.caroserie)===normalizeSearchText(value));recognized=true;break;}
  if(/\b(diesel|motorina)\b/.test(q)){add(c=>normalizeSearchText(c.combustibil).includes('diesel')||/\b(diesel|dci|tdi|hdi|crdi|tdci|blue dci|d-4d)\b/i.test(String(c.motor||'')));recognized=true;}
  else if(/\b(benzina|petrol)\b/.test(q)){add(c=>normalizeSearchText(c.combustibil).includes('benzina')||/\b(tsi|tce|tfsi|ecoboost|puretech|gdi)\b/i.test(String(c.motor||'')));recognized=true;}
  if(/\b(automata|automat|automatic)\b/.test(q)){add(c=>normalizeSearchText(c.cutie).includes('automat'));recognized=true;}
  else if(/\b(manuala|manual)\b/.test(q)){add(c=>normalizeSearchText(c.cutie).includes('manual'));recognized=true;}
  const priceMatch=q.match(/\b(sub|maxim|max|pana la)\s*(?:de\s*)?(\d[\d\s.,]*)\s*(?:€|euro|eur)?/);
  if(priceMatch){
    const amount=Number(priceMatch[2].replace(/[^\d]/g,''));
    if(amount>0){add(c=>{const p=Number(c.promo||c.pret)||0;return p>0&&p<=amount;});recognized=true;}
  }
  const yearMatch=q.match(/\b(20(?:1[0-9]|2[0-9]))\b/);
  if(yearMatch){const year=Number(yearMatch[1]);add(c=>Number(c.an)>=year);recognized=true;}
  const brands=Object.keys(AUTO_CATALOG).sort((a,b)=>b.length-a.length);
  const brand=brands.find(name=>q.includes(normalizeSearchText(name)));
  if(brand){add(c=>normalizeSearchText(c.marca)===normalizeSearchText(brand));recognized=true;}
  const models=[...new Set(Object.values(AUTO_CATALOG).flat())].sort((a,b)=>b.length-a.length);
  const model=models.find(name=>q.includes(normalizeSearchText(name)));
  if(model){add(c=>normalizeSearchText(c.model).includes(normalizeSearchText(model)));recognized=true;}
  if(!recognized)return null;
  const found=act().filter(c=>filters.every(test=>test(c)));
  return {found,description:found.length?'Am găsit '+found.length+' automobile potrivite în stocul activ.':'Nu am găsit automobile care să corespundă tuturor criteriilor.'};
}
function buildAIStock(){
  const excluded=new Set(['foto','vin','istoric','mod']);
  return act().map(car=>Object.fromEntries(
    Object.entries(car).filter(([key,value])=>
      !excluded.has(key) && !key.startsWith('consum_') &&
      value!=='' && value!==null && value!==undefined
    )
  ));
}

async function send(){
  const t=$('ci').value.trim();
  if(!t||$('go').disabled)return;
  $('ci').value='';
  log(`<div class="me">${E(t)}</div>`);
  $('go').disabled=true;
  const quick=parseQuickStockSearch(t);
  if(quick){
    results(quick.found.map(c=>[c]),quick.description);
    $('go').disabled=false;
    return;
  }
  const wait=log('<small style="color:var(--m)">Gemini analizează stocul…</small>');
  const vin=(t.match(/\b[A-HJ-NPR-Z0-9]{17}\b/i)||[])[0];
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),35000);
  try{
    if(location.protocol==='file:')throw new Error('Gemini nu poate funcționa din fișierul HTML local. Deschide aplicația prin linkul HTTPS al serverului.');
    const response=await fetch('/api/chat',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      signal:controller.signal,
      body:JSON.stringify({
        message:t,
        stock:buildAIStock(),
        history:hist.slice(-8)
      })
    });
    const payload=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(payload.error||'Serverul AI nu a răspuns.');
    const r=payload.result||{};
    hist=[...hist,t,String(r.text||'')].slice(-8);
    const c=cars.find(x=>x.id===r.id);
    const p={...(r.campuri||{})};
    if(vin)p.vin=vin.toUpperCase();
    if(r.verifica)p.dotari=[p.dotari??c?.dotari,'NEVERIFICAT: '+r.verifica].filter(Boolean).join(' ');
    if(r.a==='cauta'){
      const ids=Array.isArray(r.ids)?r.ids:[];
      results(ids.map(i=>[cars.find(x=>x.id===i)]).filter(x=>x[0]),r.text||'Rezultate din stoc.');
    }else{
      log(`<p>${E(r.text||'Am procesat cererea.')}</p>`);
      if(r.a==='adauga')form(p);
      if(r.a==='modifica'&&c)form({...c,...p},c);
      if(r.a==='vinde'&&c){form(c);$('sold').click()}
    }
  }catch(err){
    const message = err.name==='AbortError'
      ? 'Conexiunea cu serverul AI a expirat. Serverul nu a răspuns în timp util; încearcă din nou.'
      : (err.message || 'Nu am primit răspuns. Verifică legătura cu serverul.');
    log(`<p style="color:#e6a0a0">${E(message)}</p>`);
  }finally{
    clearTimeout(timer);
    wait.remove();
    $('go').disabled=false;
  }
}
$('go').onclick=send;$('ci').onkeydown=e=>{if(e.key==='Enter')send()};
document.querySelectorAll('[data-prompt]').forEach(btn=>btn.addEventListener('click',()=>{const input=$('ci');input.value=btn.dataset.prompt;input.focus();if(window.matchMedia('(max-width: 620px)').matches)window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'});}));
$('b1').onclick=()=>$('ci').focus();$('b2').onclick=()=>view('k');$('b3').onclick=()=>form({});$('b4').onclick=()=>results(act().map(c=>[c]),'Selectează automobilele de comparat');
$('csv').onclick=async()=>{const q=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};const rows=[['ID',...F.map(f=>f[1]),'Stare'],...cars.map(c=>[c.id,...F.map(f=>c[f[0]]),c.vandut?'Vândut':'Activ'])];try{const ok=await exportFile('stoc-botanica.csv','\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n'),'text/csv;charset=utf-8');if(ok)say('Fișier Excel pregătit.')}catch{say('Exportul nu s-a finalizat.')}};
const on=new Set,has=(c,t)=>String(c.tags||'').split(',').some(x=>x.trim().toLowerCase()===t.toLowerCase()),eq=(v,x)=>v?v===x:null,max=n=>c=>pr(c)?pr(c)<=n:null;
const clientState={budget:17500,custom:'',profile:'Familie',adjustments:new Set()};
const clientCompareIds=new Set();
const CLIENT_PROFILES=['Familie','Oraș, econom','Drumuri lungi','Drumuri rele','Confort','7 locuri'];
const CLIENT_ADJUSTMENTS=['Automată','Diesel','7 locuri'];
const normalizeClient=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function clientHas(c,terms){
  const source=normalizeClient(c.tags||'');
  return terms.some(term=>source.includes(normalizeClient(term)));
}
function clientSevenSeats(c){
  return Number(c.locuri)>=7 || /\b7\s*(?:locuri|places|seats)\b/i.test(String(c.tags||''));
}
function clientScore(c,profile){
  const score=(condition,points=1)=>condition?points:0;
  const suv=normalizeClient(c.caroserie)==='suv',van=/monovolum|minivan/.test(normalizeClient(c.caroserie));
  const auto=normalizeClient(c.cutie).includes('automat');
  const diesel=normalizeClient(c.combustibil).includes('diesel')||/\b(diesel|tdi|dci|hdi|crdi|tdci)\b/i.test(String(c.motor||''));
  const year=Number(c.an)||0,km=Number(String(c.km||'').replace(/[^\d]/g,''))||0;
  const hasCam=clientHas(c,['camera','camera marsarier','camera 360']),hasSensors=clientHas(c,['senzori parcare','senzori']);
  const cruise=clientHas(c,['cruise control','pilot automat','tempomat']),heated=clientHas(c,['scaune incalzite','incalzire scaune']);
  const leather=clientHas(c,['piele','tapiterie piele']),climate=clientHas(c,['climatronic','climatizare automata']);
  const panoramic=clientHas(c,['panoramic','trapa panoramica']);
  const displacement=String(c.motor||'').match(/(?:^|\D)([0-6])(?:[.,](\d))?/);
  const smallEngine=displacement?Number(displacement[1]+'.'+(displacement[2]||'0'))<=1.8:false;
  switch(profile){
    case 'Familie':return score(suv||van,2)+score(clientSevenSeats(c),3)+score(hasCam)+score(year>=2018,year?Math.min(2,1+(year-2018)/4):0);
    case 'Oraș, econom':return score(['Hibrid','Plug-in hibrid','Electric'].includes(c.combustibil),3)+score(smallEngine,2)+score(auto)+score(hasSensors);
    case 'Drumuri lungi':return score(diesel,2)+score(auto)+score(cruise)+score(km>0&&km<=120000,km?2:0);
    case 'Drumuri rele':return score(/4x4|awd|4wd/i.test(String(c.tractiune||'')),3)+score(suv,2);
    case 'Confort':return score(heated)+score(leather)+score(climate)+score(panoramic)+score(auto);
    case '7 locuri':return score(clientSevenSeats(c),5)+score(year>=2018,year?Math.min(2,1+(year-2018)/4):0)+score(km>0&&km<=120000,km?2:0);
    default:return 0;
  }
}
function clientReasons(c){
  const reasons=[];
  if(c.cutie==='Automată')reasons.push('automată');
  if(c.combustibil==='Diesel')reasons.push('diesel');
  if(clientSevenSeats(c))reasons.push('7 locuri');
  if(c.caroserie==='SUV')reasons.push('SUV');
  if(clientHas(c,['camera marsarier','camera 360','camera']))reasons.push('cameră');
  if(clientHas(c,['senzori parcare','senzori']))reasons.push('senzori');
  if(clientHas(c,['cruise control','pilot automat','tempomat']))reasons.push('cruise control');
  if(clientHas(c,['scaune incalzite','incalzire scaune']))reasons.push('scaune încălzite');
  if(clientHas(c,['piele','tapiterie piele']))reasons.push('piele');
  if(clientHas(c,['climatronic','climatizare automata']))reasons.push('climatronic');
  if(clientHas(c,['panoramic','trapa panoramica']))reasons.push('panoramic');
  if(c.an)reasons.push(String(c.an));
  return reasons;
}
function clientMissing(c){
  return [['an',c.an],['rulaj',c.km],['combustibil',c.combustibil],['cutie',c.cutie],['caroserie',c.caroserie],['preț',pr(c)],['dotări confirmate',c.tags]].filter(([,v])=>v===undefined||v===null||String(v).trim()==='').map(([k])=>k);
}
function clientFilter(stock,budget,adjustments,profile){
  return stock.filter(c=>{
    const p=pr(c);
    if(!p||p>budget)return false;
    if(adjustments.has('Automată')&&normalizeClient(c.cutie)!=='automata')return false;
    if(adjustments.has('Diesel')&&!(normalizeClient(c.combustibil).includes('diesel')||/\b(diesel|tdi|dci|hdi|crdi|tdci)\b/i.test(String(c.motor||''))))return false;
    if(adjustments.has('7 locuri')&&!clientSevenSeats(c))return false;
    if(profile==='7 locuri'&&!clientSevenSeats(c))return false;
    return true;
  });
}
function renderClientCard(c,kind,score){
  const reasons=clientReasons(c),missing=clientMissing(c),p=pr(c);
  const image=c.foto?'<img class="client-result-photo" src="'+E(c.foto)+'" alt="">':'<div class="client-result-photo client-photo-empty">Fără fotografie</div>';
  return '<article class="client-result-card">'+image+'<div class="client-result-content"><div class="client-result-label">'+E(kind)+(score!==undefined?' · '+score.toFixed(0)+' puncte':'')+'</div><h3>'+E([c.marca,c.model].filter(Boolean).join(' '))+'</h3><div class="client-result-meta">'+E(c.an||'An neverificat')+' · '+(c.km!==''&&c.km!==undefined?Number(c.km).toLocaleString('ro-RO')+' km':'Rulaj neverificat')+'</div><div class="client-result-price">'+E(eur(p))+'</div><p><b>De ce:</b> '+E(reasons.length?reasons.join(', '):'se încadrează în buget și ajustări')+'</p><p class="client-result-missing"><b>De verificat:</b> '+E(missing.length?missing.join(', '):'fișa are câmpurile principale completate')+'</p><div class="client-result-actions"><button type="button" data-client-sheet="'+E(c.id)+'">Fișa</button><button type="button" data-client-share="'+E(c.id)+'">Trimite</button><button type="button" data-client-compare="'+E(c.id)+'">Compară</button></div></div></article>';
}
function panel(){
  const budget=Number(clientState.custom)||clientState.budget;
  $('chips').innerHTML='<section class="client-budget"><h2>1. Buget</h2><div class="client-budget-options">'+[13000,17500,25000].map(n=>'<button type="button" data-budget="'+n+'" class="'+(clientState.budget===n&&!clientState.custom?'on':'')+'">'+eur(n)+'</button>').join('')+'</div><label>Alt buget (€)<input id="clientCustomBudget" type="number" min="1" step="500" placeholder="Introdu bugetul" value="'+E(clientState.custom)+'"></label></section><section><h2>2. Profilul clientului</h2><div class="client-profiles">'+CLIENT_PROFILES.map(p=>'<button type="button" data-profile="'+E(p)+'" class="'+(clientState.profile===p?'on':'')+'">'+E(p)+'</button>').join('')+'</div></section><section><h2>3. Ajustări · opțional</h2><div class="client-adjustments">'+CLIENT_ADJUSTMENTS.map(a=>'<button type="button" data-adjust="'+E(a)+'" class="'+(clientState.adjustments.has(a)?'on':'')+'">'+E(a)+'</button>').join('')+'</div></section><button type="button" id="clientReset" class="btn-ghost">Resetează selecția</button>';
  const stock=act(),filtered=clientFilter(stock,budget,clientState.adjustments,clientState.profile);
  const ranked=filtered.map(c=>({c,score:clientScore(c,clientState.profile)})).sort((a,b)=>b.score-a.score||pr(a.c)-pr(b.c));
  const cheapest=[...filtered].sort((a,b)=>pr(a)-pr(b))[0],best=ranked[0];
  const upgrade=budget>0?clientFilter(stock,budget*1.1,clientState.adjustments,clientState.profile).filter(c=>pr(c)>budget).map(c=>({c,score:clientScore(c,clientState.profile)})).filter(x=>best&&x.score>=best.score+2).sort((a,b)=>b.score-a.score||pr(a.c)-pr(b.c))[0]:null;
  const unique=new Set(),cards=[];
  if(cheapest){cards.push(renderClientCard(cheapest,'Cea mai avantajoasă',clientScore(cheapest,clientState.profile)));unique.add(cheapest.id);}
  if(best&&!unique.has(best.c.id)){cards.push(renderClientCard(best.c,'Cea mai potrivită',best.score));unique.add(best.c.id);}
  if(upgrade&&!unique.has(upgrade.c.id))cards.push(renderClientCard(upgrade.c,'Un pas mai sus',upgrade.score));
  let empty='';
  if(!filtered.length){
    const relax=CLIENT_ADJUSTMENTS.filter(a=>clientState.adjustments.has(a)).map(a=>{const next=new Set(clientState.adjustments);next.delete(a);return {label:a,count:clientFilter(stock,budget,next,clientState.profile).length};}).sort((a,b)=>b.count-a.count);
    const higher=clientFilter(stock,budget*1.1,clientState.adjustments,clientState.profile).length;
    empty='<div class="client-empty"><b>Nu am găsit automobile potrivite.</b><p>'+(relax.length?'Poți relaxa un criteriu:':'Verifică bugetul sau completează mai multe fișe.')+'</p>'+relax.map(x=>'<button type="button" data-relax="'+E(x.label)+'">Fără '+E(x.label.toLowerCase())+': '+x.count+' rezultate</button>').join('')+(higher?'<p>Cu un buget cu 10% mai mare: '+higher+' rezultate.</p>':'')+'</div>';
  }
  $('res').innerHTML='<div class="client-results-heading"><h2>4. Recomandări</h2><span>'+filtered.length+' automobile în criterii</span></div>'+(cards.join('')||empty);
}
$('chips').onclick=e=>{
  const b=e.target.closest('[data-budget]');if(b){clientState.budget=Number(b.dataset.budget);clientState.custom='';panel();return;}
  const p=e.target.closest('[data-profile]');if(p){clientState.profile=p.dataset.profile;panel();return;}
  const a=e.target.closest('[data-adjust]');if(a){const v=a.dataset.adjust;clientState.adjustments.has(v)?clientState.adjustments.delete(v):clientState.adjustments.add(v);panel();return;}
  const relax=e.target.closest('[data-relax]');if(relax){clientState.adjustments.delete(relax.dataset.relax);panel();return;}
  if(e.target.closest('#clientReset')){clientState.budget=17500;clientState.custom='';clientState.profile='Familie';clientState.adjustments.clear();panel();}
};
$('chips').onchange=e=>{if(e.target.id==='clientCustomBudget'){clientState.custom=e.target.value;panel();}};
$('res').onclick=async e=>{
  const sheet=e.target.closest('[data-client-sheet]');if(sheet){const c=cars.find(x=>x.id===sheet.dataset.clientSheet);if(c)showCarSummary(c);return;}
  const share=e.target.closest('[data-client-share]');if(share){
    const c=cars.find(x=>x.id===share.dataset.clientShare);if(!c)return;
    const message=[c.marca,c.model,c.an,eur(pr(c)),c.motor,c.cutie,c.combustibil].filter(Boolean).join(' · ');
    try{if(navigator.share)await navigator.share({title:'Recomandare Autoplaza',text:message});else if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(message);say('Detaliile au fost copiate.');}else alertBox(message);}catch(err){if(err.name!=='AbortError')alertBox('Nu am putut deschide meniul de partajare.');}
    return;
  }
  const cmp=e.target.closest('[data-client-compare]');if(cmp){
    const id=cmp.dataset.clientCompare;clientCompareIds.add(id);
    if(clientCompareIds.size>=2){compare([...clientCompareIds]);clientCompareIds.clear();}
    else say('Automobil selectat. Alege „Compară” la încă un automobil pentru comparație.');
  }
};
$('t3').onclick=()=>view('k');

$('box').onclick=e=>{
  if(e.target.dataset.trim){
    const val=e.target.dataset.trim;
    const inp=$('f_pachet');
    if(inp){
      inp.value=(inp.value.trim()===val)?'':val;
      $('trim_chips').innerHTML=renderTrimChips($('f_marca')?.value,inp.value);
      if(inp.value.trim()) applyTrimPresetToCurrentForm();
    }
    return;
  }
  const tagButton=e.target.closest('[data-tag]');
  if(!tagButton)return;
  tagButton.classList.toggle('on');
  $('f_tags').value=[...$('box').querySelectorAll('[data-tag].on')].map(b=>b.dataset.tag).join(', ');
  $('box').querySelectorAll('.equipment-group').forEach(group=>{
    const count=group.querySelectorAll('[data-tag].on').length;
    const total=group.querySelectorAll('[data-tag]').length;
    const counter=group.querySelector('.equipment-heading span');
    if(counter)counter.textContent=count+'/'+total;
  });
  inferClosestTrimFromTags();
};

view('c');
async function checkAI(){
  const el=$('aiStatus');
  if(location.protocol==='file:'){
    el.textContent='Deschis local (fără AI)';
    el.className='status bad';
    return;
  }
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),7000);
  try{
    const response=await fetch('/api/health',{cache:'no-store',signal:controller.signal});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Server indisponibil');
    el.textContent=data.aiConfigured?'Gemini AI conectat':'Cheia Gemini lipsește';
    el.className='status '+(data.aiConfigured?'ok':'bad');
  }catch(err){
    el.textContent='AI deconectat';
    el.className='status bad';
  }finally{clearTimeout(timer)}
}
window.addEventListener('online',syncWithCloud);
checkAI();
window.addEventListener('error',e=>{
  const el=$('aiStatus');
  if(el){el.textContent='Eroare JS: '+String(e.message||'reîncarcă pagina').slice(0,100);el.className='status bad'}
});
window.addEventListener('unhandledrejection',e=>{
  const el=$('aiStatus');
  if(el){el.textContent='Eroare: '+String(e.reason?.message||e.reason||'necunoscută').slice(0,100);el.className='status bad'}
});
