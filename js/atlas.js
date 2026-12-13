/* Снег в пустыне: атлас мира. Карта — это сайт; страницы — раскрывающийся кодекс. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s);};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function t(s){s=String(s);var w=s.indexOf('✦')===0;return {h:esc(s).replace(/✦ ?/g,'<span class="wm">✦</span> '),w:w};}
function cell(s){var x=t(s);return '<span class="'+(x.w?'wiki':'')+'">'+x.h+'</span>';}
function ul(a){return '<ul>'+a.map(function(s){var x=t(s);return '<li'+(x.w?' class="wiki"':'')+'>'+x.h+'</li>';}).join('')+'</ul>';}
function block(b){
  if(typeof b==='string'){var x=t(b);return '<p'+(x.w?' class="wiki"':'')+'>'+x.h+'</p>';}
  if(Array.isArray(b))return ul(b);
  if(b.ul)return ul(b.ul);
  if(b.note)return '<div class="note">'+t(b.note).h+'</div>';
  if(b.words)return '<dl class="words">'+b.words.map(function(w){var x=t(w[0]);return '<div'+(x.w?' class="wiki"':'')+'><dt>'+x.h+'</dt><dd>'+cell(w[1])+(w[2]?'<small>'+cell(w[2])+'</small>':'')+'</dd></div>';}).join('')+'</dl>';
  if(b.h){var head=b.h.every(function(x){return !x;})?'':'<thead><tr>'+b.h.map(function(x){return '<th>'+t(x).h+'</th>';}).join('')+'</tr></thead>';
    return '<div class="tw"><table>'+head+'<tbody>'+b.r.map(function(r){var wr=String(r[0]).indexOf('✦')===0;return '<tr'+(wr?' class="wiki"':'')+'>'+r.map(function(c){return '<td>'+t(c).h+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>';}
  return '';
}
var GLYPH={
 sever:'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M32 5V59M8.6 18.5L55.4 45.5M8.6 45.5L55.4 18.5"/><path d="M32 15l-6-6M32 15l6-6M32 49l-6 6M32 49l6 6"/><circle cx="32" cy="32" r="4"/></svg>',
 yug:(function(){var r='';for(var i=0;i<12;i++){var a=i*Math.PI/6,x1=32+Math.cos(a)*16,y1=32+Math.sin(a)*16,x2=32+Math.cos(a)*(i%2?24:29),y2=32+Math.sin(a)*(i%2?24:29);r+='M'+x1.toFixed(1)+' '+y1.toFixed(1)+'L'+x2.toFixed(1)+' '+y2.toFixed(1);}return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="32" cy="32" r="10"/><path d="'+r+'"/></svg>';})(),
 zapad:'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 36Q32 14 60 36M12 40Q32 24 52 40M32 24V12M28 12h8"/><path d="M16 42V56M48 42V56M32 40V56M10 56H54"/></svg>',
 vostok:'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3"><circle cx="32" cy="23" r="14"/><circle cx="22" cy="41" r="14"/><circle cx="42" cy="41" r="14"/></svg>',
 isapir:'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 54V30L32 8l22 22v24M22 54V38h20v16M32 8v-4"/></svg>'
};
var LANDCOL={sever:'#bfe3f5',yug:'#f0b84e',zapad:'#d9573f',vostok:'#9fd1ab',isapir:'#e8c27a'};
/* [тип, название, подпись, x%, y%, страница] */
var PINS=[
 ['land','Север','Вельмарк',47,12.5,'sever'],['land','Юг','Кадар-Ашфар',58,70,'yug'],['land','Запад','Харгун',13,50,'zapad'],['land','Восток','Эйрвен',84,30,'vostok'],['land','Исапир','на границе двух земель',51.8,40,'isapir'],
 ['city','Фростхолл','замок дома Салхейм',47,14.3,'sever'],['city','Манагард','столица Вельмарка',47,20.5,'sever'],['city','Захерра','столица Юга, дворец Касбор',50.5,52.2,'yug'],['city','Яньмэй','западный город кланов',17.5,44,'zapad'],['city','Эйрдун','главный порт Востока',88,59.8,'vostok']];
var FOCUS={sever:[47,16,1.8],yug:[52,60,1.6],zapad:[18,46,1.7],vostok:[84,40,1.8],isapir:[51.8,40,2.1]};

/* ============ карта: масштаб и перетаскивание ============ */
var map=$('#map'),world=$('#world'),ar=3792/2544,V={s:1,x:0,y:0},VW=0,VH=0,WB=0,HB=0,SMAX=4.2;
var img=new Image();img.src='assets/img/map/world-map.jpg';img.alt='Карта мира';img.draggable=false;
world.appendChild(img);
PINS.forEach(function(p,i){
  var a=document.createElement('a');a.href='#/p/'+p[5];a.className='pin '+p[0]+' k-'+p[5];a.style.left=p[3]+'%';a.style.top=p[4]+'%';
  a.style.setProperty('--c',LANDCOL[p[5]]);
  a.innerHTML=p[0]==='land'?'<i>'+GLYPH[p[5]]+'</i><b>'+p[1]+'</b><em>'+p[2]+'</em>':'<i></i><b>'+p[1]+'</b><em>'+p[2]+'</em>';
  world.appendChild(a);
});
function layout(){
  VW=innerWidth;VH=innerHeight;WB=Math.max(VW,VH*ar);HB=WB/ar;
  world.style.width=WB+'px';world.style.height=HB+'px';
  apply();
}
function clamp(){
  V.s=Math.max(1,Math.min(SMAX,V.s));
  V.x=Math.min(0,Math.max(VW-WB*V.s,V.x));V.y=Math.min(0,Math.max(VH-HB*V.s,V.y));
}
function apply(){
  clamp();
  world.style.transform='translate3d('+V.x+'px,'+V.y+'px,0) scale('+V.s+')';
  world.style.setProperty('--inv',(1/V.s).toFixed(4));
  world.classList.toggle('z1',V.s>=1.45);world.classList.toggle('z2',V.s>=2.3);
}
function glide(on){world.classList.toggle('glide',!!on);}
var glideT=0;
function focusAt(px,py,s,cx,cy){ /* px,py — % карты; cx,cy — куда на экране поставить */
  V.s=s;V.x=cx-px/100*WB*s;V.y=cy-py/100*HB*s;
  glide(true);apply();clearTimeout(glideT);glideT=setTimeout(function(){glide(false);},1300);
}
function freeCenter(){ /* центр свободной от кодекса области */
  if(!codexOpen)return [VW/2,VH/2];
  if(VW<=820)return [VW/2,VH*.2];
  var cw=Math.min(600,VW*.46);return [(VW-cw)/2,VH/2];
}
function goHome(){V.s=1;V.x=(VW-WB)/2;V.y=(VH-HB)/2;glide(true);apply();clearTimeout(glideT);glideT=setTimeout(function(){glide(false);},1300);}
function goLand(id){var f=FOCUS[id];if(!f)return;var c=freeCenter();focusAt(f[0],f[1],f[2],c[0],c[1]);}

var ptrs={},drag=null,moved=0,pinch0=null;
map.addEventListener('pointerdown',function(e){
  if(e.target.closest('.pin'))moved=0;
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};glide(false);
  if(Object.keys(ptrs).length===1){drag={x:e.clientX,y:e.clientY,vx:V.x,vy:V.y};moved=0;map.classList.add('grab');}
  else if(Object.keys(ptrs).length===2){var k=Object.keys(ptrs),a=ptrs[k[0]],b=ptrs[k[1]];pinch0={d:Math.hypot(a.x-b.x,a.y-b.y),s:V.s,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,x:V.x,y:V.y};drag=null;}
});
addEventListener('pointermove',function(e){
  if(!ptrs[e.pointerId])return;ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  if(pinch0&&Object.keys(ptrs).length>=2){var k=Object.keys(ptrs),a=ptrs[k[0]],b=ptrs[k[1]],d=Math.hypot(a.x-b.x,a.y-b.y);zoomTo(pinch0.s*d/pinch0.d,pinch0.cx,pinch0.cy,pinch0);return;}
  if(drag){var dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));V.x=drag.vx+dx;V.y=drag.vy+dy;apply();}
});
function up(e){delete ptrs[e.pointerId];if(Object.keys(ptrs).length<2)pinch0=null;if(!Object.keys(ptrs).length){drag=null;map.classList.remove('grab');}}
addEventListener('pointerup',up);addEventListener('pointercancel',up);
map.addEventListener('click',function(e){if(moved>6){e.preventDefault();e.stopPropagation();}},true);
function zoomTo(s,cx,cy,base){
  s=Math.max(1,Math.min(SMAX,s));var b=base||{s:V.s,x:V.x,y:V.y};
  var wx=(cx-b.x)/b.s,wy=(cy-b.y)/b.s;V.s=s;V.x=cx-wx*s;V.y=cy-wy*s;apply();
}
map.addEventListener('wheel',function(e){e.preventDefault();glide(false);zoomTo(V.s*Math.exp(-e.deltaY*.0016),e.clientX,e.clientY);},{passive:false});
map.addEventListener('dblclick',function(e){if(e.target.closest('.pin'))return;glide(true);zoomTo(V.s*1.7,e.clientX,e.clientY);setTimeout(function(){glide(false);},900);});
$('#zin').onclick=function(){glide(true);zoomTo(V.s*1.5,VW/2,VH/2);setTimeout(function(){glide(false);},700);};
$('#zout').onclick=function(){glide(true);zoomTo(V.s/1.5,VW/2,VH/2);setTimeout(function(){glide(false);},700);};
$('#zhome').onclick=function(){if(location.hash&&location.hash!=='#/')location.hash='#/';else goHome();};
addEventListener('resize',layout);

/* ============ кодекс ============ */
var codex=$('#codex'),cbody=$('#cbody'),cfoot=$('#cfoot'),codexOpen=false,cur=null,pageIdx=0;
function setOpen(o){
  codexOpen=o;codex.classList.toggle('open',o);codex.setAttribute('aria-hidden',!o);document.body.classList.toggle('cx-open',o);
}
function sectionsOf(c){
  if(c.kind==='page')return PAGES[c.id].sections.map(function(s){return {t:s.t,html:s.b.map(block).join('')};});
  var ch=c.ch,arr=[];
  if(ch.facts&&ch.facts.length)arr.push({t:'Досье',html:'<div class="tw"><table class="facts"><tbody>'+ch.facts.map(function(f){return '<tr><td>'+esc(f[0])+'</td><td>'+t(f[1]).h+'</td></tr>';}).join('')+'</tbody></table></div>'});
  ch.sections.forEach(function(s){var b=block(s[1]);if(b)arr.push({t:s[0],html:b});});
  return arr;
}
function openPage(id,idx){
  var p=PAGES[id];if(!p){return;}
  var land=/^(sever|yug|zapad|vostok|isapir)$/.test(id)?id:'';
  cur={kind:'page',id:id,land:land,title:p.title,lead:t(p.lead).h,secs:null};cur.secs=sectionsOf(cur);
  show(idx||0,true);setOpen(true);closeOverlays();
  if(land)goLand(land);else if(VW>820)glide(true),setTimeout(function(){glide(false);},1000);
  markDock(id);
}
function openChar(id){
  var ch=CHARS.filter(function(x){return x.id===id;})[0];if(!ch)return;
  var land={north:'sever',south:'yug',west:'zapad',east:'vostok'}[ch.group]||'';
  cur={kind:'char',id:id,ch:ch,land:land,title:ch.name,lead:esc(ch.role)+' · '+esc(GROUPS[ch.group]),secs:null};cur.secs=sectionsOf(cur);
  show(0,true);setOpen(true);closeOverlays();markDock('chars');
}
function imgFor(base,label,cls){
  var ex=SITE.imageExtensions,i=0,box=document.createElement('div');box.className=cls;box.innerHTML='<div class="ini">'+esc(label.charAt(0))+'</div>';
  var im=new Image();im.alt=label;im.onload=function(){box.innerHTML='';box.appendChild(im);};im.onerror=function(){i++;if(i<ex.length)im.src=base+'.'+ex[i];};im.src=base+'.'+ex[0];return box;
}
function show(i,fresh,dir){
  if(!cur)return;
  var n=cur.secs.length;pageIdx=Math.max(0,Math.min(n-1,i));
  var land=cur.land||'';
  if(fresh){
    cbody.innerHTML='<div class="chead"></div><div class="pgwrap"><article class="pg"></article><div class="sweep"></div></div>';
    var hd=$('.chead',cbody);
    var rib='<div class="ribbon" style="--c:'+(LANDCOL[land]||'#a3232a')+'">'+(land?GLYPH[land]:'<svg viewBox="0 0 64 64" fill="currentColor"><path d="M40 6a26 26 0 1 0 18 44A21 21 0 0 1 40 6z"/></svg>')+'</div>';
    hd.innerHTML=rib+'<div class="ttl"><h1>'+esc(cur.title)+'</h1><p>'+cur.lead+'</p></div>';
    if(cur.kind==='char'){var ph=imgFor('assets/img/characters/'+cur.ch.id,cur.ch.name,'cph');hd.insertBefore(ph,hd.firstChild);hd.classList.add('withph');}
    codex.scrollTop=0;
  }
  var pg=$('.pg',cbody),sec=cur.secs[pageIdx];
  pg.innerHTML=sec?'<h2>'+esc(sec.t)+'</h2>'+sec.html:'<p class="muted">Здесь пока пусто.</p>';
  pg.scrollTop=0;
  var wrap=$('.pgwrap',cbody);wrap.classList.remove('tn','tp');void wrap.offsetWidth;
  if(!fresh&&!reduce)wrap.classList.add(dir<0?'tp':'tn');
  /* нижняя панель: листать и оглавление */
  var toc=cur.secs.map(function(s,k){return '<button class="'+(k===pageIdx?'on':'')+'" data-p="'+k+'">'+esc(s.t)+'</button>';}).join('');
  cfoot.innerHTML='<button class="pv" aria-label="Назад"'+(pageIdx===0?' disabled':'')+'>‹</button><button class="tc" id="tcb" aria-expanded="false"><span>'+esc(sec?sec.t:'')+'</span><small>'+(pageIdx+1)+' из '+n+'</small></button><button class="nx" aria-label="Дальше"'+(pageIdx>=n-1?' disabled':'')+'>›</button><div class="toc" id="toc">'+toc+'<label class="wt"><input type="checkbox" id="wikiT"'+(document.body.classList.contains('hide-wiki')?'':' checked')+'> показывать пометки ✦</label></div>';
}
cfoot.addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('pv'))show(pageIdx-1,false,-1);
  else if(b.classList.contains('nx'))show(pageIdx+1,false,1);
  else if(b.id==='tcb'){var o=$('#toc').classList.toggle('open');b.setAttribute('aria-expanded',o);}
  else if(b.hasAttribute('data-p')){show(+b.getAttribute('data-p'),false,+b.getAttribute('data-p')<pageIdx?-1:1);}
});
cfoot.addEventListener('change',function(e){if(e.target.id==='wikiT'){document.body.classList.toggle('hide-wiki',!e.target.checked);try{localStorage.setItem('kl-wiki',e.target.checked?'1':'0');}catch(x){}}});
try{if(localStorage.getItem('kl-wiki')==='0')document.body.classList.add('hide-wiki');}catch(e){}
$('#cx').onclick=function(){location.hash='#/';};
/* свайп страниц */
(function(){var sx=0,sy=0;codex.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:true});
codex.addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.6&&cur){show(pageIdx+(dx<0?1:-1),false,dx<0?1:-1);}},{passive:true});})();
document.addEventListener('keydown',function(e){
  if(e.target.tagName==='INPUT')return;
  if(e.key==='Escape'){if(ovOpen())location.hash='#/';else if(codexOpen)location.hash='#/';}
  if(codexOpen&&cur&&!ovOpen()){if(e.key==='ArrowRight')show(pageIdx+1,false,1);if(e.key==='ArrowLeft')show(pageIdx-1,false,-1);}
  if(e.key==='/'){e.preventDefault();location.hash='#/s/';}
});

/* ============ док ============ */
var DOCK=[['lands','Земли'],['mir','Мир и вера'],['volki','Волки'],['metki','Метки'],['yazyki','Слова'],['dengi','Календарь'],['chars','Персонажи'],['gallery','Галерея'],['search','Поиск']];
var dock=$('#dock'),landpop=$('#landpop');
dock.innerHTML=DOCK.map(function(d){return '<button data-d="'+d[0]+'">'+d[1]+'</button>';}).join('');
landpop.innerHTML=PINS.filter(function(p){return p[0]==='land';}).map(function(p){return '<a href="#/p/'+p[5]+'" style="--c:'+LANDCOL[p[5]]+'"><i>'+GLYPH[p[5]]+'</i><b>'+p[1]+'</b><small>'+p[2]+'</small></a>';}).join('');
dock.addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;var d=b.getAttribute('data-d');
  if(d==='lands'){landpop.classList.toggle('open');return;}
  landpop.classList.remove('open');
  location.hash=({chars:'#/hall',gallery:'#/gallery',search:'#/s/'}[d])||('#/p/'+d);
});
landpop.addEventListener('click',function(){landpop.classList.remove('open');});
function markDock(id){
  var lands=/^(sever|yug|zapad|vostok|isapir)$/.test(id);
  Array.prototype.forEach.call(dock.children,function(b){var d=b.getAttribute('data-d');b.classList.toggle('on',d===id||(lands&&d==='lands'));});
}

/* ============ оверлеи: зал портретов, галерея, поиск ============ */
var OVS={hall:$('#hall'),gal:$('#gal'),srch:$('#srch')};
function ovOpen(){return Object.keys(OVS).some(function(k){return OVS[k].classList.contains('open');});}
function closeOverlays(except){Object.keys(OVS).forEach(function(k){if(k!==except){OVS[k].classList.remove('open');OVS[k].setAttribute('aria-hidden','true');}});}
function openOv(k){closeOverlays(k);OVS[k].classList.add('open');OVS[k].setAttribute('aria-hidden','false');document.body.classList.add('ov-open');}
function hall(){
  var el=OVS.hall,grp='all';
  function draw(){
    var list=CHARS.filter(function(c){return grp==='all'||c.group===grp;});
    var chips=[['all','Все']].concat(Object.keys(GROUPS).map(function(k){return [k,GROUPS[k]];})).map(function(g){return '<button class="chip'+(g[0]===grp?' on':'')+'" data-g="'+g[0]+'">'+g[1]+'</button>';}).join('');
    el.innerHTML='<button class="ovx" aria-label="Закрыть">×</button><div class="ovh"><h2>Зал портретов</h2><div class="chips">'+chips+'</div></div><div class="deck" id="deck"></div><p class="hint">Листайте вбок или колесом мыши. Нажмите на портрет, чтобы открыть досье.</p>';
    var deck=$('#deck',el);
    list.forEach(function(c){
      var a=document.createElement('a');a.className='tcard';a.href='#/c/'+c.id;
      a.appendChild(imgFor('assets/img/characters/'+c.id,c.name,'tph'));
      var cap=document.createElement('div');cap.className='tcap';cap.innerHTML='<b>'+esc(c.name)+'</b><span>'+esc(c.role)+'</span>';a.appendChild(cap);deck.appendChild(a);
    });
    deck.addEventListener('wheel',function(e){if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){deck.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});
  }
  draw();
  el.onclick=function(e){var g=e.target.getAttribute&&e.target.getAttribute('data-g');if(g){grp=g;draw();}if(e.target.closest('.ovx'))location.hash='#/';};
  openOv('hall');markDock('chars');setOpen(false);
}
var adultOk=false;
function gallery(){
  var el=OVS.gal,G=window.GALLERY||[],norm=G.filter(function(g){return !g.adult;}),adult=G.filter(function(g){return g.adult;});
  el.innerHTML='<button class="ovx" aria-label="Закрыть">×</button><div class="ovh"><h2>Галерея</h2><p>Иллюстрации к миру книги. Нажмите на картинку, чтобы открыть её крупно.</p></div><div class="mas" id="mas"></div>'+(adult.length?'<div class="adult"><h3>18+</h3><p>Здесь откровенные изображения, они скрыты по умолчанию. Нажимая кнопку, вы подтверждаете, что вам есть 18 лет.</p><button class="chip" id="adB"></button><div class="mas" id="masA"></div></div>':'');
  function fill(c,list){c.innerHTML='';list.forEach(function(g){var a=document.createElement('a');a.href=g.src;var im=new Image();im.src=g.thumb;im.alt=g.title||'Иллюстрация';im.loading='lazy';a.appendChild(im);a.onclick=function(e){e.preventDefault();lb(g);};c.appendChild(a);});}
  fill($('#mas',el),norm);
  function ad(){var b=$('#adB',el);if(!b)return;b.textContent=adultOk?'Скрыть 18+':'Мне есть 18, показать';var c=$('#masA',el);c.innerHTML='';if(adultOk)fill(c,adult);}
  ad();var b=$('#adB',el);if(b)b.onclick=function(){adultOk=!adultOk;ad();};
  el.onclick=function(e){if(e.target.closest('.ovx'))location.hash='#/';};
  openOv('gal');setOpen(false);markDock('gallery');
}
function lb(g){var d=document.createElement('div');d.className='lb';d.innerHTML='<img src="'+g.src+'" alt=""><button aria-label="Закрыть">×</button>';d.onclick=function(){d.remove();};document.body.appendChild(d);}
function flat(b){if(typeof b==='string')return b;if(Array.isArray(b))return b.join(' ');if(b.ul)return b.ul.join(' ');if(b.note)return b.note;if(b.words)return b.words.map(function(w){return w.join(' ');}).join(' ');if(b.h)return b.h.join(' ')+' '+b.r.map(function(r){return r.join(' ');}).join(' ');return '';}
function search(q){
  var el=OVS.srch;
  el.innerHTML='<button class="ovx" aria-label="Закрыть">×</button><div class="sbox"><input id="sq" type="search" placeholder="Поиск по миру…" autocomplete="off" value="'+esc(q)+'"><div class="res" id="res"></div></div>';
  var inp=$('#sq',el);
  function run(){
    var s=inp.value.trim().toLowerCase(),res=[];
    if(s.length<2){$('#res',el).innerHTML='<p class="muted">Введите хотя бы два символа.</p>';return;}
    Object.keys(PAGES).forEach(function(id){PAGES[id].sections.forEach(function(sc,si){var tx=sc.t+' '+sc.b.map(flat).join(' ');var i=tx.toLowerCase().indexOf(s);if(i>=0)res.push({href:'#/p/'+id+'/'+si,title:PAGES[id].title+' → '+sc.t,snip:tx.substr(Math.max(0,i-60),170)});});});
    CHARS.forEach(function(c){var tx=c.name+' '+c.role+' '+c.sections.map(function(x){return x[0]+' '+flat(x[1]);}).join(' ')+' '+(c.facts||[]).map(function(f){return f.join(' ');}).join(' ');var i=tx.toLowerCase().indexOf(s);if(i>=0)res.push({href:'#/c/'+c.id,title:'Персонаж: '+c.name,snip:tx.substr(Math.max(0,i-60),170)});});
    var re=new RegExp(esc(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'ig');
    $('#res',el).innerHTML=res.length?res.slice(0,60).map(function(r){return '<a href="'+r.href+'"><b>'+esc(r.title)+'</b><small>…'+esc(r.snip.replace(/✦/g,'')).replace(re,function(m){return '<mark>'+m+'</mark>';})+'…</small></a>';}).join(''):'<p class="muted">Ничего не найдено.</p>';
  }
  inp.oninput=run;run();
  el.onclick=function(e){if(e.target.closest('.ovx')||e.target.closest('.res a'))if(e.target.closest('.ovx'))location.hash='#/';};
  openOv('srch');setOpen(false);setTimeout(function(){inp.focus();},50);markDock('search');
}

/* ============ маршруты ============ */
function route(){
  var hash=location.hash||'#/';var m=hash.match(/^#\/(\w+)?\/?([^\/]*)\/?(.*)$/)||[];var r=m[1]||'',a=decodeURIComponent(m[2]||''),b=m[3]||'';
  document.body.classList.remove('ov-open');landpop.classList.remove('open');
  if(r==='p'&&PAGES[a]){openPage(a,b===''?0:+b||0);}
  else if(r==='c'){openChar(a);}
  else if(r==='hall'){hall();document.body.classList.add('ov-open');}
  else if(r==='gallery'){gallery();document.body.classList.add('ov-open');}
  else if(r==='s'){search(a);document.body.classList.add('ov-open');}
  else{closeOverlays();setOpen(false);cur=null;markDock('');setTheme('');if(!firstRoute||!splashOn)goHome();}
  if(r==='p'&&PAGES[a])setTheme(/^(sever|yug|zapad|vostok|isapir)$/.test(a)?a:'');
  else if(r==='c'&&cur&&cur.land)setTheme(cur.land);
  firstRoute=false;
}
var firstRoute=true,splashOn=true;

/* ============ частицы ============ */
var cv=$('#fx'),cx=cv.getContext('2d'),W=0,H=0,P=[],theme='',raf=0,D=1;
function setTheme(th){if(th!==theme){theme=th;pset();}}
function kind(){
  if(theme==='sever')return {n:100,c:'235,246,255',c2:'200,230,250',vy:[.5,1.3],vx:[-.3,.15],r:[1,3],a:[.4,.9],glow:0,rise:false};
  if(theme==='vostok')return {n:48,c:'190,240,200',c2:'230,250,180',vy:[-.25,-.05],vx:[-.2,.2],r:[1,2.6],a:[.25,.85],glow:1,rise:true};
  if(theme==='zapad')return {n:50,c:'255,170,190',c2:'255,210,220',vy:[.15,.5],vx:[-.4,.1],r:[1.5,3.4],a:[.35,.85],glow:1,rise:false};
  return {n:60,c:'255,170,80',c2:'255,215,130',vy:[-.8,-.2],vx:[-.25,.25],r:[.8,2.3],a:[.3,.95],glow:1,rise:true};
}
function rnd(a,b){return a+Math.random()*(b-a);}
function mk(first,c){return {x:rnd(0,W),y:c.rise?(first?rnd(0,H):H+10):(first?rnd(0,H):-10),r:rnd(c.r[0],c.r[1])*D,a:rnd(c.a[0],c.a[1]),vy:rnd(c.vy[0],c.vy[1])*D,vx:rnd(c.vx[0],c.vx[1])*D,ph:rnd(0,6.28),col:Math.random()<.5?c.c:c.c2};}
var cfg=kind();
function pset(){
  D=Math.min(devicePixelRatio||1,2);W=cv.width=innerWidth*D;H=cv.height=innerHeight*D;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';
  cfg=kind();P=[];var n=Math.round(cfg.n*Math.min(1,innerWidth/1200+.35));for(var i=0;i<n;i++)P.push(mk(true,cfg));
  cancelAnimationFrame(raf);if(reduce){draw();return;}loop();
}
function draw(){cx.clearRect(0,0,W,H);for(var i=0;i<P.length;i++){var p=P[i],tw=cfg.glow?.65+.35*Math.sin(p.ph):1;
  if(cfg.glow){var g=cx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*4);g.addColorStop(0,'rgba('+p.col+','+(p.a*tw)+')');g.addColorStop(1,'rgba('+p.col+',0)');cx.fillStyle=g;cx.beginPath();cx.arc(p.x,p.y,p.r*4,0,6.283);cx.fill();}
  else{cx.fillStyle='rgba('+p.col+','+p.a+')';cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.283);cx.fill();}}}
function loop(){for(var i=0;i<P.length;i++){var p=P[i];p.ph+=.03;p.x+=p.vx+Math.sin(p.ph*.7)*.3*D;p.y+=p.vy;if(p.y>H+12||p.y<-12||p.x<-12||p.x>W+12)P[i]=mk(false,cfg);}draw();raf=requestAnimationFrame(loop);}
document.addEventListener('visibilitychange',function(){if(document.hidden)cancelAnimationFrame(raf);else if(!reduce){cancelAnimationFrame(raf);loop();}});
var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(pset,250);});

/* ============ заставка ============ */
var splash=$('#splash');
function enter(instant){
  splashOn=false;
  if(instant){splash.remove();return;}
  /* камера входит в мир: начинаем с крупного плана севера и отъезжаем */
  V.s=2.2;V.x=VW/2-.47*WB*2.2;V.y=VH*.25-.1*HB*2.2;apply();
  splash.classList.add('out');
  setTimeout(function(){goHome();},120);
  setTimeout(function(){splash.remove();},1600);
}
$('#go').onclick=function(){enter(false);};
if(/static/.test(location.search))document.body.classList.add('static');
layout();pset();
img.onload=function(){world.classList.add('ready');};
if(img.complete)world.classList.add('ready');
window.addEventListener('hashchange',route);
if((location.hash&&location.hash!=='#/'&&location.hash!=='')||/skip/.test(location.search)){enter(true);}
else{V.s=1;V.x=(VW-WB)/2;V.y=(VH-HB)/2;apply();}
route();
})();
