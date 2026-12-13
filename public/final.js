// UI helpers. Dynamic titles and private notes are inserted as text only.
const drawer=$('#drawer'),content=$('#content');
const titleOf=c=>c.querySelector('h2').textContent;
const names=new Map(pins.map(p=>[p.dataset.id,p.title]));
const covers=artworks.filter((a,i)=>i<5||a.group===1);
const pressed=b=>b.getAttribute('aria-pressed')==='true';
const toggle=(b,value=!pressed(b))=>b.setAttribute('aria-pressed',value);
const randomOne=list=>list[Math.floor(Math.random()*list.length)];
const glide=el=>el.scrollIntoView({behavior:reduce.matches?'instant':'smooth',block:'start'});
function make(tag,label,box=content,cls=''){
 const el=document.createElement(tag);
 el.className=cls;el.textContent=label;box.append(el);return el;
}
function action(label,fn,box=content,cls=''){
 const b=make('button',label,box,cls);b.onclick=fn;return b;
}
let noticeTimer;
function notify(text){
 const bar=$('#status');
 bar.hidden=false;bar.textContent=text;
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>bar.hidden=true,2200);
}
function panel(title,type){
 $('#drawerTitle').textContent=title;drawer.dataset.type=type;
 content.replaceChildren();
 if(!drawer.open)drawer.showModal();
 drawer.scrollTop=0;
}
$('#quit').onclick=()=>drawer.close();
for(const d of all('dialog'))d.addEventListener('click',e=>{
 if(e.target!==d)return;
 const r=d.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
});
function refreshPage(){
 $('#mapBar').hidden=page!=='map';
 $('#features').hidden=page!=='map'&&page!=='saved';
 $('#kind').hidden=page!=='saved';
 $('#cast').hidden=page==='saved';
 if(page==='gallery')$('#art').after($('#cast'));else $('#art').before($('#cast'));
 resetExtra();
 if(drawer.open)drawer.close();
}
const day=new Date();
const dayNumber=Math.floor(Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/86400000);
const today=cards[dayNumber%cards.length];
$('#daily b').textContent=titleOf(today);
$('#daily').onclick=()=>previewCard(today);
function updateExtras(){
 $('#passport b').textContent=cards.filter(found).length+' / '+cards.length+' keşif';
 for(const c of all('article')){
    const note=c.querySelector('.note'), has=!!prefs['note-'+key(c)];
    toggle(note,has);note.title=has?'Notu düzenle':'Not yaz';
    note.setAttribute('aria-label',note.title);
    c.classList.toggle('found',found(c));
 }
 renderTrail();
}
const extraFilters=['finished','annotated','mine'];
function resetExtra(){
 for(const id of extraFilters)toggle($('#'+id),false);
 $('#order').value=$('#kind').value='';
}
function extraMatch(c){
 return (!pressed($('#finished'))||found(c))&&(!pressed($('#annotated'))||prefs['note-'+key(c)])&&
 (!pressed($('#mine'))||c.dataset.personal==='1')&&(page!=='saved'||!$('#kind').value||$('#kind').value===c.dataset.type);
}
function sortCards(){
 const method=$('#order').value, sorted=cards.slice();
 if(method==='abc')sorted.sort((a,b)=>titleOf(a).localeCompare(titleOf(b),'tr'));
 if(method==='region')sorted.sort((a,b)=>(names.get(a.dataset.id)||'Leonida').localeCompare(names.get(b.dataset.id)||'Leonida','tr'));
 if(method==='recent')sorted.sort((a,b)=>(prefs['time-'+key(b)]||0)-(prefs['time-'+key(a)]||0));
 sorted.forEach((c,i)=>c.style.order=i);
}
$('#order').onchange=$('#kind').onchange=renderCards;
for(const id of extraFilters)$('#'+id).onclick=e=>{
 toggle(e.currentTarget);if(id==='finished')$('#pending').checked=false;renderCards();
};
$('#pending').onchange=()=>{toggle($('#finished'),false);renderCards()};
function compact(){
 $('#cards').classList.toggle('compact',!!prefs.compact);
 toggle($('#compact'),!!prefs.compact);
}
$('#compact').onclick=()=>{prefs.compact=!prefs.compact;save();compact()};
compact();
$('#suggest').onclick=()=>previewCard(randomOne(cards.filter(c=>!c.hidden)));
document.addEventListener('click',e=>{
 const b=e.target.closest('.note');if(!b)return;
 const c=b.closest('article'), id='note-'+key(c);
 panel('Keşif notu','notes');
 make('h3',titleOf(c));
 const area=make('textarea','');area.rows=6;area.maxLength=800;
 area.placeholder='Buraya nasıl geldin? Neyi tekrar denemek istersin?';
 area.value=prefs[id]||'';
 const counter=make('small','');
 area.oninput=()=>counter.textContent=area.value.length+' / 800 · Bu tarayıcıda saklanır';
 area.oninput();
 const bar=make('div','',content,'flow');
 action('Kaydet',()=>{
    prefs[id]=area.value.trim();save();drawer.close();updateExtras();renderCards();notify('Not güncellendi');
 },bar,'primary');
 if(prefs[id])action('Metni temizle',()=>{area.value='';area.oninput();area.focus()},bar);
 area.focus();
});

// Map, itinerary and regional filters
let stops=Array.isArray(prefs.stops)?prefs.stops.filter(id=>names.has(id)):[];
let undoStops;
const tours=[
 ['Kıyı turu',['vice','beach','keys']],
 ['Batıdan kuzeye',['port','grayson','ambrosia']],
 ['Bataklıklar ve adalar',['grass','hamlet','keys']]
];
function renderTrail(){
 $('#trail polyline').setAttribute('points',stops.map(id=>{
   const p=pins.find(pin=>pin.dataset.id===id);
   return parseFloat(p.style.left)+','+parseFloat(p.style.top);
 }).join(' '));
 for(const p of pins){
   const n=stops.indexOf(p.dataset.id);
   if(n>=0)p.dataset.stop=n+1;else delete p.dataset.stop;
 }
 for(const r of rows){
    const on=stops.includes(r.dataset.id);
    const b=r.querySelector('.stop');b.textContent=on?'Rotadan çıkar':'Rotaya ekle';toggle(b,on);
 }
 $('#plan b').textContent=stops.length?stops.length+' durak · '+stops.filter(id=>prefs[id]).length+' gezildi':'Rota oluştur';
 $('#nextStop').hidden=!stops.some(id=>!prefs[id]);
 $('#routeButton').childNodes[1].textContent=stops.length?'Rotam ('+stops.length+')':'Rotam';
 filterRows();
}
function storeStops(next){
 undoStops=stops;stops=next;prefs.stops=stops;save();renderTrail();
}
function flipStop(id){
 storeStops(stops.includes(id)?stops.filter(v=>v!==id):[...stops,id]);
}
for(const row of rows)row.querySelector('.stop').onclick=()=>{
 flipStop(row.dataset.id);notify(stops.includes(row.dataset.id)?'Rotaya eklendi':'Rotadan çıkarıldı');
};
function visit(id){
 drawer.close();go('#map/'+id);
}
function plan(){
 panel('Gezi planı','plan');
 make('p','Çizgi, bölge merkezlerini seçtiğin sırayla birleştirir. Yol tarifi içermez.');
 make('small','Hazır rotalar');
 const presets=make('div','',content,'flow');
 for(const [name,ids] of tours)action(name,()=>{storeStops([...ids]);plan()},presets);
 make('small','Durak ekle veya çıkar');
 const choices=make('div','',content,'flow');
 for(const [id,name] of names)toggle(action(name,()=>{flipStop(id);plan()},choices),stops.includes(id));
 if(stops.length){
    make('h3',stops.filter(id=>prefs[id]).length+' / '+stops.length+' durak gezildi');
    stops.forEach((id,i)=>{
      const line=make('div','',content,'leg');
      action((i+1)+'. '+names.get(id)+(prefs[id]?' ✓':''),()=>visit(id),line);
      for(const d of [-1,1]){
        const b=action('',()=>{
            const next=[...stops];[next[i],next[i+d]]=[next[i+d],next[i]];storeStops(next);plan();
        },line);
        decorate(b,d===1?'down':'up');b.disabled=!stops[i+d];b.setAttribute('aria-label',names.get(id)+(d===1?' aşağı':' yukarı'));
      }
    });
 }
 const tools=make('div','',content,'flow');
 if(stops.length){
    action('Haritada göster',()=>{
       drawer.close();if(surface.classList.contains('bare'))$('#pins').click();
       clearRegionFilter();$('#fit').click();
       if(page!=='map'||location.hash!=='#map'){
         window.addEventListener('hashchange',()=>glide($('#mapBar')),{once:true});go('#map');
       }else glide($('#mapBar'));
    },tools,'primary');
    if(stops.length>1)action('Ters çevir',()=>{storeStops([...stops].reverse());plan()},tools);
    action('Rotayı temizle',()=>{storeStops([]);plan()},tools);
 }
 if(undoStops)action('Geri al',()=>{const prev=undoStops;storeStops(prev);undoStops=null;plan()},tools);
}
$('#plan').onclick=$('#routeButton').onclick=plan;
$('#nextStop').onclick=()=>visit(stops.find(id=>!prefs[id]));
$('#newRegion').onclick=()=>{
 const rest=pins.filter(p=>p.dataset.id!==selected);
 const fresh=rest.filter(p=>!prefs[p.dataset.id]);
 visit(randomOne(fresh.length?fresh:rest).dataset.id);
};
function clearRegionFilter(){
 toggle($('#visitedOnly'),false);$('#regionSearch').value='';filterRows();
}
function filterRows(){
 const q=lower($('#regionSearch').value);
 rows.forEach((r,i)=>{
    const id=r.dataset.id;
    r.hidden=(pressed($('#visitedOnly'))&&!!prefs[id])||!lower(names.get(id)+' '+r.querySelector('.row>span').textContent).includes(q);
    pins[i].hidden=r.hidden;
 });
 $('#noRegion').hidden=rows.some(r=>!r.hidden);
}
$('#regionSearch').placeholder='Bölge veya kare ara · G7';
$('#regionSearch').oninput=filterRows;
$('#visitedOnly').onclick=()=>{toggle($('#visitedOnly'));filterRows()};
function labels(){
 surface.classList.toggle('named',!!prefs.labels);toggle($('#labels'),!!prefs.labels);
}
$('#labels').onclick=()=>{prefs.labels=!prefs.labels;save();labels()};
labels();
view.ondblclick=e=>{
 if(e.target.closest('a,button'))return;
 const r=view.getBoundingClientRect();zoom(1.8,e.clientX-r.left,e.clientY-r.top);
};
$('#fit').addEventListener('click',clearRegionFilter);
$('nav a[href="#map"]').addEventListener('click',clearRegionFilter);

// Progress dashboard
function passport(){
 panel('Pasaportum','passport');
 const total=cards.filter(found).length;
 const banner=make('div','',content,'stamp');
 make('small','LEONIDA',banner);make('b','%'+Math.round(100*total/cards.length),banner);
 make('span',total+' keşif tamamlandı',banner);
 const visited=rows.filter(r=>prefs[r.dataset.id]).length;
 const stats=[['Bölgeler',visited,rows.length]];
 for(const type of ['secret','egg']){
   const pool=cards.filter(c=>c.dataset.type===type);
   stats.push([type==='egg'?'Easter egg’ler':'Gizli özellikler',pool.filter(found).length,pool.length]);
 }
 for(const [label,n,max] of stats){
    const block=make('div','',content,'stat');
    make('span',label+' · '+n+' / '+max,block);
    const meter=make('progress','',block);meter.max=max;meter.value=n;meter.setAttribute('aria-label',label);
 }
 make('h3','Rozetler');
 const badges=make('div','',content,'flow');
 for(const [label,earned] of [['İlk keşif',total>0],['On keşif',total>=10],['Tüm bölgeler',visited===rows.length],['Koleksiyoncu',cards.filter(saved).length>=5],['Tüm keşifler',total===cards.length]]){
    make('span',(earned?'✓ ':'○ ')+label,badges,earned?'won':'lockedBadge');
 }
 const recent=cards.filter(c=>found(c)&&prefs['time-'+key(c)]).sort((a,b)=>prefs['time-'+key(b)]-prefs['time-'+key(a)]).slice(0,4);
 if(recent.length){
    make('h3','Son keşifler');
    for(const c of recent)action(titleOf(c)+' · '+new Date(prefs['time-'+key(c)]).toLocaleDateString('tr-TR'),()=>{drawer.close();previewCard(c)});
 }
 const remaining=cards.filter(c=>!found(c));
 if(remaining.length)action('Sıradaki keşfi öner',()=>{drawer.close();previewCard(randomOne(remaining))},content,'primary');
 action('Keşif günlüğünü indir',()=>{
   const lines=['Leonida Atlası',...stats.map(([name,n,max])=>name+' '+n+'/'+max),'Rotam · '+stops.map(id=>names.get(id)).join(' → '),''];
   for(const c of cards)lines.push((found(c)?'✓ ':'○ ')+titleOf(c)+(saved(c)?' ♥':'')+' · '+(names.get(c.dataset.id)||'Leonida'),prefs['note-'+key(c)]||'');
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
   a.download='Leonida-gunlugum.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 });
}
$('#passport').onclick=passport;
$('#meter').onclick=e=>{e.preventDefault();passport()};
// Full-screen artwork and character portraits
let galleryResults=[],timer;
function artMatch(a){
 return (!pressed($('#portraitGrid'))||covers.includes(a))&&(!pressed($('#artOnly'))||prefs['art-'+a.file])&&lower(a.name+' '+groups[a.group]+' '+a.file.replaceAll('_',' ')).includes(lower($('#artSearch').value));
}
function syncLike(){
 toggle($('#artLike'),!!prefs['art-'+currentArt.file]);
 $('#artLike').title=pressed($('#artLike'))?'Beğeniden çıkar':'Beğen';
 $('#artLike').setAttribute('aria-label',$('#artLike').title);
}
$('#artLike').onclick=()=>{
 const id='art-'+currentArt.file;prefs[id]=!prefs[id];save();syncLike();collection();
};
$('#portraitGrid').onclick=()=>{toggle($('#portraitGrid'));group=-1;collection()};
$('#artOnly').onclick=()=>{toggle($('#artOnly'));collection()};
$('#artSearch').oninput=collection;
function play(enabled){
 clearInterval(timer);timer=null;
 if(enabled)timer=setInterval(()=>{if(light.open)step(1)},5200);
 decorate($('#auto'),enabled?'pause':'play');
 $('#auto').setAttribute('aria-label',enabled?'Duraklat':'Slayt gösterisi başlat');
 $('#auto').title=$('#auto').getAttribute('aria-label');
}
$('#auto').onclick=()=>play(!timer);
$('#slideShow').onclick=()=>{showArt(galleryResults[0],galleryResults,pressed($('#portraitGrid')));play(true)};
light.addEventListener('close',()=>play(false));
light.addEventListener('keydown',e=>{
 if(e.key==='Home')showArt(lightList[0],lightList,portraitMode);
 if(e.key==='End')showArt(lightList.at(-1),lightList,portraitMode);
});
const portrait=a=>'img/'+a.file.replace('_landscape','_portrait')+'.jpg';
function faces(shuffle){
 const people=artworks.filter(a=>a.group===1);
 if(shuffle)for(let i=people.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[people[i],people[j]]=[people[j],people[i]];
 }
 $('#faces').replaceChildren();
 people.forEach((a,i)=>{
   const b=action('',()=>showArt(a,people,true),$('#faces'),'face');
   b.style.setProperty('--i',i);
   const img=make('img','',b);img.loading='lazy';img.alt='';img.src=portrait(a);
   make('span',a.name,b);
 });
}
faces(false);$('#mixCast').onclick=()=>faces(true);
for(const [i,a] of [artworks[6],artworks[7],artworks[8]].entries()){
 const b=all('#features button')[i];
 b.style.setProperty('--pic','url('+portrait(a)+')');
 b.appendChild(document.createRange().createContextualFragment(icon('arrow')));
}
function searchAtlas(){
 panel('Leonida’da ara','search');
 const input=make('input','');
 input.type='search';input.placeholder='Bölge, keşif, karakter veya görsel…';
 input.setAttribute('aria-label','Tüm sitede ara');
 const hint=make('small',''),results=make('div','',content,'matches');
 const items=[
    ...pins.map(p=>[p.title,'Harita',()=>visit(p.dataset.id)]),
    ...cards.map(c=>[titleOf(c),c.dataset.type==='secret'?'Özellik':'Easter egg',()=>previewCard(c)]),
    ...artworks.map(a=>[a.name,groups[a.group],()=>showArt(a,artworks)])
 ];
 input.oninput=()=>{
    const q=lower(input.value);
    const list=items.filter(([name,cat])=>lower(name+' '+cat).includes(q));
    results.replaceChildren();
    hint.textContent=list.length+' sonuç · İlkini açmak için Enter';
    for(const [name,cat,fn] of list){
       const b=action(name,()=>{drawer.close();fn()},results);make('small',cat,b);
    }
 };
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();results.querySelector('button')?.click()}};
 input.oninput();input.focus();
}
$('#find').onclick=searchAtlas;
document.addEventListener('keydown',e=>{
 if($('dialog[open]')||e.target.matches('input,textarea,select,[contenteditable]'))return;
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'||e.key==='/'&&!e.metaKey){
    e.preventDefault();searchAtlas();
 }
});
const palettes=[['vice','Vice City','#ffab64','#ff4398','#9564ff'],['ocean','Okyanus','#44ffc8','#28bfff','#785bff'],['sunset','Gün batımı','#ffe262','#ff763d','#ff3895'],['night','Gece kulübü','#d393ff','#ff4fd5','#4c8bff']];
function applyTheme(){
 const palette=palettes.find(a=>a[0]===prefs.palette)||palettes[0];
 document.body.dataset.palette=palette[0];
 for(const [i,k] of ['a','b','c'].entries())document.body.style.setProperty('--'+k,palette[i+2]);
 document.body.classList.toggle('calm',!!prefs.calm);
}
function appearance(){
 panel('Görünüm','color');
 make('p','Renk paleti');
 for(const [id,name,a,b,c] of palettes){
    const btn=action(name,()=>{prefs.palette=id;save();applyTheme();appearance()},content,'palette');
    btn.style.setProperty('--colors','linear-gradient(100deg,'+[a,b,c].join(',')+')');
    toggle(btn,document.body.dataset.palette===id);
 }
 const motion=action('Sabit renkler',()=>{prefs.calm=!prefs.calm;save();applyTheme();toggle(motion,!!prefs.calm)});
 toggle(motion,!!prefs.calm);
 make('p','Sabit renkler, başlık ve arka plandaki sürekli renk hareketini durdurur.');
}
$('#colors').onclick=appearance;
function scrollMeter(){
 const fraction=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight);
 $('#reading').style.transform='scaleX('+Math.min(1,fraction)+')';
 $('#top').hidden=scrollY<innerHeight*.7||view.classList.contains('large');
}
window.addEventListener('scroll',scrollMeter,{passive:true});
$('#top').onclick=()=>window.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'});
applyTheme();progress();hints();route();scrollMeter();
