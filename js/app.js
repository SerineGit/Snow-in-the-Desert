(function(){
var APP=document.getElementById('app'), NAV=document.getElementById('nav');
var NAVITEMS=[["#/","Главная"],["#/p/mir","Мир и вера"],["#/map","Карта"],["#/lands","Земли"],["#/p/volki","Волки"],["#/p/metki","Метки"],["#/p/yazyki","Языки и слова"],["#/p/dengi","Календарь и деньги"],["#/chars","Персонажи"],["#/gallery","Галерея"]];
var LANDS=[["sever","Север","Вельмарк"],["yug","Юг","Кадар-Ашфар"],["zapad","Запад","Харгун"],["vostok","Восток","Эйрвен"],["isapir","Исапир","общий престол"]];

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function t(s){ // текст с метками ✦
  s=String(s); var w=s.indexOf('✦')===0;
  var h=esc(s).replace(/✦ ?/g,'<span class="wm">✦</span> ');
  return {h:h,w:w};
}
function cell(s){var x=t(s);return '<span class="'+(x.w?'wiki':'')+'">'+x.h+'</span>';}
function ul(a){return '<ul>'+a.map(function(s){var x=t(s);return '<li'+(x.w?' class="wiki"':'')+'>'+x.h+'</li>';}).join('')+'</ul>';}
function block(b){
  if(typeof b==='string'){var x=t(b);return '<p'+(x.w?' class="wiki"':'')+'>'+x.h+'</p>';}
  if(Array.isArray(b))return ul(b);
  if(b.ul)return ul(b.ul);
  if(b.note)return '<div class="note">'+t(b.note).h+'</div>';
  if(b.words)return '<dl class="words">'+b.words.map(function(w){var x=t(w[0]);return '<div'+(x.w?' class="wiki"':'')+'><dt>'+x.h+'</dt><dd>'+cell(w[1])+(w[2]?'<small>'+cell(w[2])+'</small>':'')+'</dd></div>';}).join('')+'</dl>';
  if(b.h){var head=b.h.every(function(x){return !x;})?'':'<thead><tr>'+b.h.map(function(x){return '<th>'+t(x).h+'</th>';}).join('')+'</tr></thead>';
    return '<table>'+head+'<tbody>'+b.r.map(function(r){var wr=String(r[0]).indexOf('✦')===0;return '<tr'+(wr?' class="wiki"':'')+'>'+r.map(function(c){return '<td>'+t(c).h+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';}
  return '';
}
function page(id){
  var p=PAGES[id]; if(!p) return notFound();
  var h='<h1>'+esc(p.title)+'</h1><p class="lead">'+t(p.lead).h+'</p>';
  if(p.sections.length>3){h+='<p>'+p.sections.map(function(s,i){return '<a href="javascript:void(0)" data-jump="s'+i+'">'+esc(s.t)+'</a>';}).join(' · ')+'</p>';}
  p.sections.forEach(function(s,i){h+='<h2 id="s'+i+'">'+esc(s.t)+'</h2>'+s.b.map(block).join('');});
  return h;
}
function notFound(){return '<h1>Такой страницы нет</h1><p><a href="#/">На главную</a></p>';}

function imgBox(cls,base,label){
  var exts=SITE.imageExtensions,i=0,box=document.createElement('div');box.className=cls;
  var ini='<div class="ini">'+esc(label.charAt(0))+'</div>';box.innerHTML=ini;
  var im=new Image();im.alt=label;im.loading='lazy';
  im.onload=function(){box.innerHTML='';box.appendChild(im);};
  im.onerror=function(){i++;if(i<exts.length)im.src=base+'.'+exts[i];};
  im.src=base+'.'+exts[0];return box;
}
function charImg(c){return 'assets/img/characters/'+c.id;}

function home(){
  var h='<section class="hero"><div class="moon"></div><h1>Снег в пустыне</h1><p>Энциклопедия мира романа: четыре земли, одна богиня, волки, истинные пары, чужие языки и слова, которые легко перепутать.</p></section>';
  h+='<div class="grid">';
  NAVITEMS.slice(1).forEach(function(n){var d={"Мир и вера":"Ниссара, четверо детей, Лунные Врата, обряды","Карта":"Карта мира книги","Земли":"Север, Юг, Запад, Восток, Исапир","Волки":"Альфы, беты, омеги, дары, серебро","Метки":"Нить, Зов, метки и «якорь»","Языки и слова":"Словарь выдуманных слов","Календарь и деньги":"Луны, дни недели, монеты","Персонажи":"Кто есть кто","Галерея":"Иллюстрации к миру"}[n[1]]||'';
    h+='<a class="tile" href="'+n[0]+'"><b>'+n[1]+'</b><span>'+d+'</span></a>';});
  return h+'</div>';
}
function lands(){
  var h='<h1>Земли</h1><p class="lead">Четыре земли по сторонам света и город на границе двух из них.</p><div class="grid">';
  LANDS.forEach(function(l){h+='<a class="tile" href="#/p/'+l[0]+'"><b>'+l[1]+'</b><span>'+l[2]+'</span></a>';});
  return h+'</div>';
}
function mapPage(){
  return '<h1>Карта мира</h1><p class="lead">Нажмите на карту, чтобы открыть её в полном размере.</p><div class="map-wrap"><a href="assets/img/map/world-map.jpg" target="_blank" rel="noopener"><img src="assets/img/map/world-map-small.jpg" alt="Карта мира книги"></a></div>'
   +'<p><a href="assets/img/map/world-map.jpg" target="_blank" rel="noopener">Открыть карту в большом размере</a></p>';
}
var curGroup='all';
function chars(){
  var h='<h1>Персонажи</h1><p class="lead">Кто есть кто в мире книги: внешность, запах, волк, дар, манера.</p><div class="chips" id="chips"></div><div class="cards" id="cards"></div>';
  APP.innerHTML=h;
  var chips=document.getElementById('chips'),cards=document.getElementById('cards');
  var gs=[['all','Все']].concat(Object.keys(GROUPS).map(function(k){return [k,GROUPS[k]];}));
  function draw(){
    chips.innerHTML=gs.map(function(g){return '<button class="chip'+(g[0]===curGroup?' on':'')+'" data-g="'+g[0]+'">'+g[1]+'</button>';}).join('');
    cards.innerHTML='';
    CHARS.filter(function(c){return curGroup==='all'||c.group===curGroup;}).forEach(function(c){
      var a=document.createElement('a');a.className='card';a.href='#/c/'+c.id;
      a.appendChild(imgBox('ph',charImg(c),c.name));
      var cap=document.createElement('div');cap.className='cap';cap.innerHTML='<b>'+esc(c.name)+'</b><span>'+esc(c.role)+'</span>';a.appendChild(cap);cards.appendChild(a);});
  }
  chips.onclick=function(e){var g=e.target.getAttribute('data-g');if(g){curGroup=g;draw();}};
  draw();
}
function charPage(id){
  var c=CHARS.filter(function(x){return x.id===id;})[0]; if(!c){APP.innerHTML=notFound();return;}
  var h='<a class="back" href="#/chars">← Все персонажи</a><div class="char"><div><div id="portrait"></div>';
  if(c.facts&&c.facts.length)h+='<table class="facts"><tbody>'+c.facts.map(function(f){return '<tr><td>'+esc(f[0])+'</td><td>'+t(f[1]).h+'</td></tr>';}).join('')+'</tbody></table>';
  h+='</div><div><h1>'+esc(c.name)+'</h1><p class="lead">'+esc(c.role)+' · '+GROUPS[c.group]+'</p>';
  c.sections.forEach(function(s){h+='<h2>'+esc(s[0])+'</h2>'+block(s[1]);});
  h+='</div></div>';
  APP.innerHTML=h;
  document.getElementById('portrait').replaceWith(imgBox('ph',charImg(c),c.name));
}
var adultOk=false;
function gallery(){
  var G=window.GALLERY||[],norm=G.filter(function(g){return !g.adult;}),adult=G.filter(function(g){return g.adult;});
  var h='<h1>Галерея</h1><p class="lead">Иллюстрации к миру книги. Нажмите на картинку, чтобы открыть её крупно.</p>';
  if(!G.length)h+='<p>Картинки скоро появятся.</p>';
  h+='<div class="gal" id="gal"></div>';
  if(adult.length)h+='<h2>18+</h2><div class="note">Раздел содержит откровенные изображения и скрыт по умолчанию. Нажимая кнопку, вы подтверждаете, что вам есть 18 лет.</div><p><button class="chip" id="adultBtn">'+(adultOk?'Скрыть 18+':'Мне есть 18, показать')+'</button></p><div class="gal" id="galA"></div>';
  APP.innerHTML=h;
  function fill(el,list){list.forEach(function(g){var a=document.createElement('a');a.href=g.src;a.className='gi';a.title=g.title;var im=new Image();im.src=g.thumb;im.alt=g.title;im.loading='lazy';a.appendChild(im);var c=document.createElement('span');c.textContent=g.title;a.appendChild(c);a.onclick=function(e){e.preventDefault();lightbox(g);};el.appendChild(a);});}
  fill(document.getElementById('gal'),norm);
  var ga=document.getElementById('galA');
  function drawA(){ga.innerHTML='';if(adultOk)fill(ga,adult);var b=document.getElementById('adultBtn');if(b)b.textContent=adultOk?'Скрыть 18+':'Мне есть 18, показать';}
  var b=document.getElementById('adultBtn');if(b)b.onclick=function(){adultOk=!adultOk;drawA();};
}
function lightbox(g){
  var d=document.createElement('div');d.className='lb';d.innerHTML='<img src="'+g.src+'" alt=""><p>'+esc(g.title)+'</p>';
  d.onclick=function(){d.remove();};document.body.appendChild(d);
}
function strip(h){return String(h).replace(/<[^>]+>/g,' ');}
function search(q){
  q=q.trim().toLowerCase();
  if(q.length<2){APP.innerHTML='<h1>Поиск</h1><p>Введите хотя бы два символа.</p>';return;}
  var res=[];
  function flat(b){if(typeof b==='string')return b;if(Array.isArray(b))return b.join(' ');if(b.ul)return b.ul.join(' ');if(b.note)return b.note;if(b.words)return b.words.map(function(w){return w.join(' ');}).join(' ');if(b.h)return b.h.join(' ')+' '+b.r.map(function(r){return r.join(' ');}).join(' ');return '';}
  Object.keys(PAGES).forEach(function(id){PAGES[id].sections.forEach(function(s){var tx=s.t+' '+s.b.map(flat).join(' ');var i=tx.toLowerCase().indexOf(q);if(i>=0)res.push({href:'#/p/'+id,title:PAGES[id].title+' → '+s.t,snip:tx.substr(Math.max(0,i-60),170),i:i});});});
  CHARS.forEach(function(c){var tx=c.name+' '+c.role+' '+c.sections.map(function(s){return s[0]+' '+flat(s[1]);}).join(' ')+' '+(c.facts||[]).map(function(f){return f.join(' ');}).join(' ');var i=tx.toLowerCase().indexOf(q);if(i>=0)res.push({href:'#/c/'+c.id,title:'Персонаж: '+c.name,snip:tx.substr(Math.max(0,i-60),170)});});
  var h='<h1>Поиск: «'+esc(q)+'»</h1>';
  if(!res.length)h+='<p>Ничего не найдено.</p>';
  h+='<div class="results">'+res.map(function(r){var s=esc(r.snip.replace(/✦/g,''));var re=new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'ig');return '<a href="'+r.href+'"><b>'+esc(r.title)+'</b><small>…'+s.replace(re,function(m){return '<mark>'+m+'</mark>';})+'…</small></a>';}).join('')+'</div>';
  APP.innerHTML=h;
}
function route(){
  var hash=location.hash||'#/';NAV.classList.remove('open');
  var m=hash.match(/^#\/(\w+)?\/?(.*)$/)||[];var r=m[1]||'',a=decodeURIComponent(m[2]||'');
  window.scrollTo(0,0);
  if(r==='')APP.innerHTML=home();
  else if(r==='p')APP.innerHTML=page(a);
  else if(r==='map')APP.innerHTML=mapPage();
  else if(r==='lands')APP.innerHTML=lands();
  else if(r==='chars')chars();
  else if(r==='c')charPage(a);
  else if(r==='gallery')gallery();
  else if(r==='s')search(a);
  else APP.innerHTML=notFound();
  Array.prototype.forEach.call(NAV.children,function(el,i){var h=NAVITEMS[i][0];el.className=(h===hash||(h==='#/lands'&&/^#\/p\/(sever|yug|zapad|vostok|isapir)/.test(hash))||(h==='#/chars'&&/^#\/c\//.test(hash)))?'on':'';});
}
NAV.innerHTML=NAVITEMS.map(function(n){return '<a href="'+n[0]+'">'+n[1]+'</a>';}).join('');
document.getElementById('burger').onclick=function(){NAV.classList.toggle('open');};
document.getElementById('searchForm').onsubmit=function(e){e.preventDefault();var v=document.getElementById('q').value;location.hash='#/s/'+encodeURIComponent(v);};
APP.addEventListener('click',function(e){var j=e.target.getAttribute&&e.target.getAttribute('data-jump');if(j){var el=document.getElementById(j);if(el)el.scrollIntoView();}});
var wt=document.getElementById('wikiToggle');
function applyWiki(){document.body.classList.toggle('hide-wiki',!wt.checked);try{localStorage.setItem('kl-wiki',wt.checked?'1':'0');}catch(e){}}
var saved=null;try{saved=localStorage.getItem('kl-wiki');}catch(e){}
wt.checked=saved===null?SITE.showWikiAdditionsByDefault:saved==='1';applyWiki();wt.onchange=applyWiki;
window.addEventListener('hashchange',route);route();
})();
