const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const view = $('#viewport');
const surface = $('#surface');
const pins = all('.pin');
const rows = all('.region');
const cards = all('article');
const lower = text => text.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
let page, selected, scale, x, y;
let prefs = {};
try {
    prefs = JSON.parse(localStorage.getItem('leonida.v1')) || {};
} catch {}
function save() {
    try { localStorage.setItem('leonida.v1', JSON.stringify(prefs)); } catch {}
}
const ratio = 7900 / 5775;
const minimum = () => Math.min(view.clientWidth, view.clientHeight / ratio);
function paint(smooth = false) {
    const clamp = (offset, size, space) => size < space ? (space-size)/2 : Math.min(0, Math.max(space-size, offset));
    x = clamp(x, scale, view.clientWidth);
    y = clamp(y, scale * ratio, view.clientHeight);
    surface.classList.toggle('smooth', smooth);
    surface.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale/1000 + ')';
    surface.style.setProperty('--inverse', 1000 / scale);
    $('#scaleText').textContent=Math.round(scale/minimum()*100)+'%';
    if (scale > 1950 && !$('#poster').dataset.full) {
        $('#poster').dataset.full = 'yes';
        const full = new Image();
        full.onload = () => $('#poster').src = full.src;
        full.onerror = () => delete $('#poster').dataset.full;
        full.decoding='async';
        full.src = 'img/zoom.jpg';
    }
}
function reset() {
    scale = minimum();
    x = y = 0;
    paint();
}
function zoom(factor, px = view.clientWidth/2, py = view.clientHeight/2, smooth = true) {
    const next = Math.max(minimum(), Math.min(6400, scale*factor));
    x = px - (px-x)*next/scale;
    y = py - (py-y)*next/scale;
    scale = next;
    paint(smooth);
}
$('#in').onclick = () => zoom(1.55);
$('#out').onclick = () => zoom(1/1.55);
$('#fit').onclick = () => {
    selected=null;$('#quick').hidden=true;
    rows.forEach(r=>{r.classList.remove('active');r.querySelector('.info').hidden=true});
    pins.forEach(p=>p.classList.remove('selected'));
    reset();
};
$('#pins').onclick = e => {
    const bare=surface.classList.toggle('bare'); decorate($('#pins'),bare?'pin':'hide',bare?'İşaretleri göster':'İşaretleri gizle');
};
$('#expand').onclick = () => {
    const large = view.classList.toggle('large');
    document.body.classList.toggle('locked',large);
    decorate($('#expand'),large?'close':'expand'); $('#expand').setAttribute('aria-label',large?'Kapat':'Tam ekran');
    $('#expand').title = large ? 'Kapat' : 'Tam ekran';
    if(selected)choose(selected);else reset();
};
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && view.classList.contains('large')) $('#expand').click();
});
view.onkeydown = e => {
    if (e.key === '+') zoom(1.5);
    if (e.key === '-') zoom(1/1.5);
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    x += (e.key === 'ArrowLeft' ? 70 : e.key === 'ArrowRight' ? -70 : 0);
    y += (e.key === 'ArrowUp' ? 70 : e.key === 'ArrowDown' ? -70 : 0);
    paint(true);
};
view.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = view.getBoundingClientRect();
    zoom(Math.exp(-e.deltaY*.002), e.clientX-rect.left, e.clientY-rect.top, false);
}, {passive:false});
const touches = new Map();
view.onpointerdown = e => {
    if (e.target.closest('button,a')) return;
    view.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,e);
};
view.onpointermove = e => {
    const old = touches.get(e.pointerId);
    if (!old) return;
    touches.set(e.pointerId,e);
    if (touches.size === 2) {
        const other = [...touches.values()].find(p => p !== e);
        const distance = p => Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY);
        const rect = view.getBoundingClientRect();
        zoom(distance(e)/Math.max(1,distance(old)), (e.clientX+other.clientX)/2-rect.left, (e.clientY+other.clientY)/2-rect.top,false);
    } else {
        x += e.clientX-old.clientX;
        y += e.clientY-old.clientY;
        paint();
    }
};
view.onpointerup = view.onpointercancel = e => touches.delete(e.pointerId);
function choose(id) {
    selected = id;
    clearRegionFilter();
    $('#regionSearch').value = '';
    $('#noRegion').hidden = true;
    if (surface.classList.contains('bare')) $('#pins').click();
    for (const row of rows) {
        row.hidden = false;
        row.classList.toggle('active', row.dataset.id === id);
        row.querySelector('.info').hidden = row.dataset.id !== id;
    }
    for (const pin of pins) pin.classList.toggle('selected',pin.dataset.id === id);
    const pin = $('.pin.selected');
    const matches=cards.filter(c=>c.dataset.id===id && c.dataset.type==='egg');
    $('#quick').hidden=!matches.length;
    $('#quick').textContent=pin.title+' · '+matches.length+' ipucu →';
    scale = Math.min(1900,Math.max(view.clientWidth*1.65,1550));
    x = view.clientWidth/2 - scale * parseFloat(pin.style.left)/100;
    y = view.clientHeight/2 - scale * ratio * parseFloat(pin.style.top)/100;
    paint(true);
    $('#regions').scrollTop = $('.region.active').offsetTop;

    if (innerWidth < 850 && !view.classList.contains('large')) view.scrollIntoView({block:'nearest'});
}
for (const pin of pins) pin.onclick = () => choose(pin.dataset.id);
for (const row of rows) row.querySelector('.row').onclick = () => choose(row.dataset.id);
$('#regionSearch').oninput = e => {
    for (const row of rows) row.hidden = !lower(row.querySelector('b').textContent).includes(lower(e.target.value));
    $('#noRegion').hidden = rows.some(row=>!row.hidden);
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const key = card => card.querySelector('[data-mark]').dataset.mark;
const saved = card => !!prefs['love-'+key(card)];
const found = card => !!prefs[key(card)];
const catalogState = {};
const pick = $('#pick');
let lastPick;
function renderCards(){
    const region = $('#filter').value;
    const query = lower($('#query').value);
    for(const card of cards){
        card.hidden = !(page==='saved' ? saved(card) : card.dataset.type===page) ||
            (page!=='secret' && region && card.dataset.id!==region) ||
            ($('#pending').checked && found(card)) || !extraMatch(card) || !lower(card.textContent+' '+(prefs['note-'+key(card)]||'')).includes(query);
    }
    sortCards();
    const visible = cards.filter(c=>!c.hidden);
    $('#suggest').disabled=!visible.length;
    $('#empty').hidden = !!visible.length;
    $('#empty').textContent = page==='saved' && !cards.some(saved) ? 'Kartlardaki ♡ simgesine dokunarak ilk keşfini listene ekle.' : 'Bu filtrelerle eşleşen keşif yok.';
    $('#result').classList.add('update');
    $('#result').onanimationend=()=>$('#result').classList.remove('update');
    $('#result').textContent = visible.length+' keşif  ·  '+visible.filter(found).length+' bulundu';
}
function progress(){
    updateExtras();
    $('#count').textContent = rows.filter(row=>prefs[row.dataset.id]).length+' / '+rows.length+' gezildi';
    const n=cards.filter(saved).length;
    if(Number($('#total').textContent)!==n){
        $('#total').textContent=n;
        $('#total').classList.add('changed');
        $('#total').onanimationend=()=>$('#total').classList.remove('changed');
    }
    const count = cards.filter(found).length;
    $('#meter span').textContent = count+' / '+cards.length+' keşif';
    $('progress').max=cards.length;
    $('progress').value=count;
    for(const row of rows){
        const list=cards.filter(c=>c.dataset.id===row.dataset.id && c.dataset.type==='egg');
        row.querySelector('small').textContent=(prefs[row.dataset.id]?'✓ Gezildi  ':'')+(list.length?list.filter(found).length+'/'+list.length+' ipucu':'');
    }
    for(const pin of pins) pin.classList.toggle('done',!!prefs[pin.dataset.id]);
    for(const b of all('[data-mark]')){
        const done=!!prefs[b.dataset.mark];
        b.setAttribute('aria-pressed',done);
        decorate(b,done?'check':'circle',b.closest('article')?'Buldum':'Gezdim');
    }
    for(const b of all('.heart')){
        const on=!!prefs['love-'+b.dataset.love];
        decorate(b,'heart');
        b.setAttribute('aria-pressed',on);
        b.title=on?'Listemden çıkar':'Listeme ekle';
        b.setAttribute('aria-label',b.title);
    }
}
function go(hash){
    if(pick.open) pick.close();
    if(location.hash===hash) route();
    else location.hash=hash;
}
document.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b)return;
    if(b.matches('[data-mark],.heart')){
        const id=b.dataset.mark||'love-'+b.dataset.love;
        prefs[id]=!prefs[id];
        if(b.matches('[data-mark]'))prefs['time-'+id]=prefs[id]?Date.now():0;
        notify(b.matches('.heart')?(prefs[id]?'Listene eklendi':'Listenden çıkarıldı'):(prefs[id]?'İlerleme kaydedildi':'İşaret kaldırıldı'));
        save();progress();renderCards();
        if(!reduce.matches)b.animate([{scale:1},{scale:1.15},{scale:1}],{duration:300});
    }
    if(b.matches('.related')){ delete catalogState.egg; go('#egg/'+selected); }
    if(b.matches('.locate'))go('#map/'+b.closest('article').dataset.id);
});
$('#query').oninput=$('#filter').onchange=$('#pending').onchange=renderCards;
$('#clear').onclick=()=>{
    resetExtra();
    $('#query').value=$('#filter').value='';
    $('#pending').checked=false;
    renderCards();
};
$('#spoilers').checked=!!prefs.spoilers;
function hints(){
    for(const detail of all('article details'))detail.open=$('#spoilers').checked;
}
$('#spoilers').onchange=()=>{
    prefs.spoilers=$('#spoilers').checked;
    save();hints();
};
function surprise(){
    const pool=cards.filter(c=>c!==lastPick);
    const fresh=pool.filter(c=>!found(c));
    const options=fresh.length?fresh:pool;
    lastPick=options[Math.floor(Math.random()*options.length)];
    previewCard(lastPick);
}
function previewCard(card){
    lastPick=card;
    const copy=card.cloneNode(true);
    copy.hidden=false;
    copy.querySelector('details').open=!!prefs.spoilers;
    $('#spot').replaceChildren(copy);
    if(!pick.open)pick.showModal();
    pick.scrollTop=0;
}
$('#shuffle').onclick=$('#again').onclick=surprise;
$('#dismiss').onclick=()=>pick.close();
for(const opt of all('#filter option'))if(opt.value)$('select[name=region]').add(opt.cloneNode(true));
$('#add').onclick=()=>{
    $('select[name=type]').value=page==='egg'?'egg':'secret';
    $('select[name=region]').value=(page!=='secret' && $('#filter').value)||selected||'vice';
    $('#editor').showModal();
};
$('#close').onclick=()=>$('#editor').close();

// Artwork and screenshots are grouped by Rockstar's original media filenames.
const groups=['Çizimler','Karakterler','Kartpostallar','Oyun içi'];
const artworks=[
 ['Jason_and_Lucia_01','Jason ve Lucia'],['Jason_Lucia_Rooftop','Şehrin üzerinde'],['Jason_and_Lucia_Beach','Gün batımı'],['Jason_and_Lucia_Motel','Motel'],['Jason_and_Lucia_02','İskele'],['Official_Cover_Art','Kapak çizimi']
].map(([file,name])=>({file:file+'_landscape',name,group:0}));
for(const name of ['Real Dimez','Cal Hampton','Boobie Ike','DreQuan Priest','Raul Bautista','Brian Heder'])
    artworks.push({file:name.replaceAll(' ','_')+'_landscape',name,group:1});
for(const [name,region] of [['Vice City','vice'],['Leonida Keys','keys'],['Grassrivers','grass'],['Port Gellhorn','port'],['Ambrosia','ambrosia'],['Mount Kalaga National Park',null]])
    artworks.push({file:name.replaceAll(' ','_')+'_Postcard_landscape',name,region,group:2});
for(const [file,name,region] of [
 ['Vice_City_27','Vice City geceleri','vice'],['Vice_City_05','Sahilde','beach'],['Vice_City_09','Şehir turu','vice'],
 ['Leonida_Keys_04','Suyun altında','keys'],['Grassrivers_04','Bataklıkta','grass'],['Port_Gellhorn_06','Port Gellhorn','port'],
 ['Ambrosia_04','Ambrosia','ambrosia'],['Mount_Kalaga_National_Park_05','Mount Kalaga'],['Jason_Duval_02','Jason Duval'],
 ['Jason_and_Lucia_20','Gece yolculuğu'],['Jason_and_Lucia_16','Günün son ışıkları'],['Vice_City_07','Dans pisti','vice']
])artworks.push({file,name,region,group:3});
const paths={
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
 note:'M13 4H4v16h16v-8M9 15l1-4L19 2l3 3-9 9Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 play:'M6 3l14 9-14 9Z',pause:'M8 4v16M16 4v16',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',up:'M5 12l7-7 7 7M12 5v15',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',close:'M6 6l12 12M18 6 6 18',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',arrow:'M4 12h16M13 5l7 7-7 7',
 expand:'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7',
 fit:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M9 12h6m-3-3v6',
 shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-7q1-2 4-2h2m-3-3 3 3-3 3',
 heart:'M12 21S2 14 2 8.5C2 3 9 1 12 6c3-5 10-3 10 2.5C22 14 12 21 12 21Z',
 check:'M4 12l5 5L20 6',circle:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
 map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15',
 pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 hide:'M3 3l18 18M9 5q7-2 13 7l-3 4M5 8l-3 4q5 8 13 6',
 photo:'M3 5h18v14H3ZM3 16l6-6 5 5 3-3 4 4M16 9h.1',
 external:'M6 18 18 6M7 6h11v11'
};
const icon=name=>'<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>';
function decorate(b,name,label=''){
 b.innerHTML=icon(name);
 if(label)b.append(document.createTextNode(label));
}
for(const b of all('[data-icon]'))decorate(b,b.dataset.icon,b.textContent);
for(const [id,name] of Object.entries({in:'plus',out:'minus',fit:'fit',expand:'expand',dismiss:'close',close:'close'})){
 const b=$('#'+id); if(b.title)b.setAttribute('aria-label',b.title);decorate(b,name);
}
for(const b of all('.locate'))decorate(b,'map','Bölgeye git');
decorate($('#pins'),'hide','İşaretleri gizle');
decorate($('#original'),'external','Orijinal harita');
const light=$('#light');
let currentArt, lightList, group=-1, scene=0,revision=0;
let portraitMode=false;
function showArt(item,list,vertical=false){
 portraitMode=vertical;
 currentArt=item;lightList=list;
 const url=vertical?portrait(item).replace('img/','img/original/'):'img/original/'+item.file+'.jpg';
 const big=$('#fullArt');
 big.src=vertical?portrait(item):'img/'+item.file+'.jpg';big.alt=item.name;
 const hd=new Image();
 hd.onload=()=>{if(currentArt===item && light.open)big.src=url};
 hd.src=url;
 $('#artIndex').textContent=groups[item.group]+'  /  '+(list.indexOf(item)+1)+' – '+list.length;
 $('#artName').textContent=item.name;
 $('#native').href=url;
 $('#download').href=url;syncLike();
 $('#toMap').hidden=!item.region;
 $('#toMap').href='#map/'+item.region;
 if(!light.open)light.showModal();
 if(!reduce.matches)big.animate([{opacity:.45,transform:'scale(.975)'},{opacity:1,transform:'none'}],{duration:450});
}
function step(delta){
 showArt(lightList[(lightList.indexOf(currentArt)+delta+lightList.length)%lightList.length],lightList,portraitMode);
}
$('#exitLight').onclick=()=>light.close();
$('#toMap').onclick=e=>{e.preventDefault();light.close();go($('#toMap').hash)};
$('#prevArt').onclick=()=>step(-1);
$('#nextArt').onclick=()=>step(1);
light.onkeydown=e=>{if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)};
let startX;
$('#fullArt').ontouchstart=e=>startX=e.touches[0].clientX;
$('#fullArt').ontouchend=e=>{
 const diff=startX-e.changedTouches[0].clientX;
 if(Math.abs(diff)>65)step(Math.sign(diff));
};
function collection(){
 const complete=page==='gallery';
 $('#tabs').hidden=!complete;$('#more').hidden=complete;
 $('#artTitle').textContent=complete?'Görsel arşivi':'Leonida’dan kartpostallar';
 $('#artFilters').hidden=!complete;
 $('#collection').classList.toggle('portraits',complete&&pressed($('#portraitGrid')));
 const list=artworks.filter(a=>complete?(group===-1||a.group===group)&&artMatch(a):a.group===2);
 galleryResults=list;
 $('#artCount').textContent=list.length?list.length+' görsel':'Eşleşme yok';
 $('#slideShow').disabled=!list.length;
 $('#collection').replaceChildren();
 all('#tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',group===i-1));
 for(const [i,a] of list.entries()){
    const tile=document.createElement('button');
    tile.className='tile';tile.style.setProperty('--i',i%6);
    tile.innerHTML='<img loading="lazy" alt="" src="'+(complete&&pressed($('#portraitGrid'))?portrait(a):'img/'+a.file+'.jpg')+'"><span>'+a.name+icon('expand')+'</span>';
    tile.onclick=()=>showArt(a,list,complete&&pressed($('#portraitGrid')));
    $('#collection').append(tile);
 }
}
['Tümü',...groups].forEach((str,i)=>{
 const b=document.createElement('button');
 b.textContent=str;b.onclick=()=>{group=i-1;collection()};$('#tabs').append(b);
});
function panorama(index){
 scene=(index+covers.length)%covers.length;
 const item=covers[scene],token=++revision;
 const img=new Image();
 img.onload=()=>{
    if(token!==revision)return;
    const current=$('.live'),next=$('.scene:not(.live)');
    next.style.backgroundImage='url('+img.src+')';
    next.dataset.scene=scene;next.classList.toggle('portraitScene',scene>4);
    next.classList.add('live');current.classList.remove('live');
    $('#destination').innerHTML='<b>'+String(scene+1).padStart(2,'0')+'</b><i style="--n:'+((scene+1)*5/covers.length)+'"></i>'+covers.length;
    $('#destination').setAttribute('aria-label',item.name+' çizimini aç');
    $('#destination').onclick=()=>showArt(item,covers);
 };
 img.src='img/'+item.file+'.jpg';
}
$('#prev').onclick=()=>panorama(scene-1);
$('#next').onclick=()=>panorama(scene+1);
$('#jump').onclick=()=>$('#art').scrollIntoView({behavior:reduce.matches?'instant':'smooth'});
function slideTo(a){
 if(!a)return;
 $('#slider').style.transform='translateX('+a.offsetLeft+'px)';
 $('#slider').style.width=a.offsetWidth+'px';
}
const restoreNav=()=>slideTo($('nav .current'));
for(const a of all('nav a')){
 a.onpointerenter=a.onfocus=()=>slideTo(a);
 a.onblur=restoreNav;
}
$('nav').onpointerleave=restoreNav;
new ResizeObserver(restoreNav).observe($('nav'));
document.addEventListener('scroll',()=>$('header').classList.toggle('scrolled',scrollY>36),{passive:true});
const hover=matchMedia('(hover:hover)');
document.addEventListener('pointermove',e=>{
 if(!hover.matches||reduce.matches)return;
 const el=e.target.closest('article,.tile,.row,#shuffle,.hero');
 if(!el)return;
 const rect=el.getBoundingClientRect();
 el.style.setProperty('--mx',e.clientX-rect.left+'px');
 el.style.setProperty('--my',e.clientY-rect.top+'px');
});
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('button:not(.pin),nav a');
 if(!b||reduce.matches)return;
 const ripple=document.createElement('i'),r=b.getBoundingClientRect();
 ripple.className='ripple';ripple.style.left=e.clientX-r.left+'px';ripple.style.top=e.clientY-r.top+'px';
 b.append(ripple);ripple.onanimationend=()=>ripple.remove();
});
function route(){
    if(view.classList.contains('large'))$('#expand').click();
    if(pick.open)pick.close();
    if(page && page!=='map')catalogState[page]={q:$('#query').value,r:$('#filter').value,p:$('#pending').checked};
    const [target,id]=location.hash.slice(1).split('/');
    page=['secret','egg','saved','gallery'].includes(target)?target:'map';
    const region=rows.some(row=>row.dataset.id===id)?id:'';
    all('nav a').forEach(a=>{
        const active=a.hash==='#'+page;
        a.classList.toggle('current',active);
        if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    $('#atlas').hidden=page!=='map';
    $('#catalog').hidden=page==='map'||page==='gallery';
    $('#sectionTitle').hidden=page==='gallery';
    $('#sectionName').textContent={map:'Tam harita',secret:'Gizli özellikler',egg:'Easter egg’ler',saved:'Listem'}[page]||'';
    $('#jump').hidden=page!=='map';
    document.body.dataset.page=page;
    refreshPage();
    if(light.open)light.close();
    collection();restoreNav();
    panorama({map:0,secret:1,egg:2,saved:3,gallery:4}[page]);
    const headline=$('h1');
    headline.innerHTML={map:'Leonida<br><em>Atlası</em>',secret:'Gizli<br><em>özellikler</em>',egg:'Easter<br><em>egg’ler</em>',saved:'Keşif<br><em>listem</em>',gallery:'Leonida<br><em>galerisi</em>'}[page];
    if(!reduce.matches)headline.animate([{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'none'}],{duration:510});
    
    $('#filter').hidden=page==='secret';
    const state=catalogState[page]||{};
    const restore=region && region===state.r && target==='egg';
    $('#query').value=region && !restore?'':state.q||'';
    $('#filter').value=region||state.r||'';
    $('#pending').checked=(!region || restore) && !!state.p;
    $('#intro').textContent={
        map:'Vice City sokaklarından Leonida Keys kıyılarına, sekiz bölgeyi keşfet.',gallery:'Rockstar Games’in çizimleri, kartpostalları ve oyun içi görüntüleri',
        secret:'Direksiyon başında ve sokakta gözden kaçan kontrolleri keşfet.',
        egg:'Film göndermelerini ve şehrin sakladığı sırları takip et.',
        saved:'Bir sonraki gezine sakladığın keşifler burada.'
    }[page];
    if(page==='map'){
        if(region)choose(region);
        else if(selected)choose(selected);
        else reset();
    }else renderCards();
    const block=page==='map'?$('#atlas'):page==='gallery'?$('#art'):$('#catalog');
    if(!reduce.matches)block.animate([{opacity:.25,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:390});
    window.scrollTo({top:region?block.offsetTop-$('header').offsetHeight-16:0,behavior:reduce.matches?'instant':'smooth'});
}
for(const a of all('nav a,.brand,#meter,#more'))a.onclick=e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    if(a.hash==='#gallery')group=-1;
    if(a.hash==='#map'){
        selected=null;$('#quick').hidden=true;$('#regions').scrollTop=0;
        rows.forEach(r=>{r.hidden=false;r.classList.remove('active');r.querySelector('.info').hidden=true});
        pins.forEach(p=>p.classList.remove('selected'));
        $('#regionSearch').value='';$('#noRegion').hidden=true;
    }else{
        if(page===a.hash.slice(1))$('#clear').click();
        delete catalogState[a.hash.slice(1)];
    }
    go(a.hash);
};
window.onhashchange=route;
let oldWidth=innerWidth;
window.onresize=()=>{restoreNav();if(page==='map' && oldWidth!==innerWidth){if(selected)choose(selected);else reset();}oldWidth=innerWidth};
cards.forEach((c,i)=>c.style.setProperty('--i',i%3));
rows.forEach((r,i)=>r.style.setProperty('--i',i));
// final.js starts the atlas after installing the extra controls.
