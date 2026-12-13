(function(){
var APP=document.getElementById('app'), NAV=document.getElementById('nav');
var NAVITEMS=[["#/","Главная"],["#/p/mir","Мир и вера"],["#/map","Карта"],["#/lands","Земли"],["#/p/volki","Волки"],["#/p/metki","Метки"],["#/p/yazyki","Слова"],["#/p/dengi","Календарь"],["#/chars","Персонажи"],["#/gallery","Галерея"]];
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
function setArt(el,url){var im=new Image();im.onload=function(){el.style.backgroundImage='url('+url+')';el.classList.add('on');};im.src=url;}
function page(id){
  var p=PAGES[id]; if(!p) return notFound();
  var art=['sever','yug','zapad','vostok','isapir'].indexOf(id)>=0;
  var h='<header class="banner"><div class="art" id="bArt"></div><div class="in"><h1>'+esc(p.title)+'</h1><p class="lead">'+t(p.lead).h+'</p></div></header>';
  h+='<div class="layout">';
  h+=(p.sections.length>2)?'<aside class="rail"><b>На странице</b>'+p.sections.map(function(s,i){return '<a href="javascript:void(0)" data-jump="s'+i+'">'+esc(s.t)+'</a>';}).join('')+'</aside>':'<span></span>';
  h+='<article class="prose">';
  p.sections.forEach(function(s,i){h+='<h2 id="s'+i+'">'+esc(s.t)+'</h2>'+s.b.map(block).join('');});
  h+='</article></div>';
  setTimeout(function(){var el=document.getElementById('bArt');if(el&&art)setArt(el,'assets/img/lands/'+id+'.jpg');},0);
  return h;
}
function notFound(){return '<h1>Такой страницы нет</h1><p><a href="#/">На главную</a></p>';}

function imgBox(cls,base,label){
  var exts=SITE.imageExtensions,i=0,box=document.createElement('div');box.className=cls;
  var ini='<div class="ini">'+esc(label.charAt(0))+'</div>';box.innerHTML=ini;
  var im=new Image();im.alt=label;im.decoding='async';
  im.onload=function(){box.innerHTML='';box.appendChild(im);};
  im.onerror=function(){i++;if(i<exts.length)im.src=base+'.'+exts[i];};
  im.src=base+'.'+exts[0];return box;
}
function charImg(c){return 'assets/img/characters/'+c.id;}

var CRES='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2.5a9.5 9.5 0 1 0 8.5 13.6A7.6 7.6 0 0 1 13 2.5z"/></svg>';
function orn(){return '<div class="orn">'+CRES+'</div>';}
var GLYPH={
 sever:'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M32 5V59M8.6 18.5L55.4 45.5M8.6 45.5L55.4 18.5"/><path d="M32 15l-6-6M32 15l6-6M32 49l-6 6M32 49l6 6M16 24l1-8M16 24l8 1M48 40l-1 8M48 40l-8-1M16 40l1 8M16 40l8-1M48 24l-1-8M48 24l-8 1"/><circle cx="32" cy="32" r="4"/></svg>',
 yug:(function(){var r='';for(var i=0;i<12;i++){var a=i*Math.PI/6,x1=32+Math.cos(a)*16,y1=32+Math.sin(a)*16,x2=32+Math.cos(a)*(i%2?24:29),y2=32+Math.sin(a)*(i%2?24:29);r+='M'+x1.toFixed(1)+' '+y1.toFixed(1)+'L'+x2.toFixed(1)+' '+y2.toFixed(1);}return '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="32" cy="32" r="10"/><path d="'+r+'"/></svg>';})(),
 zapad:'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 36Q32 14 60 36M12 40Q32 24 52 40M32 24V12M28 12h8"/><path d="M16 42V56M48 42V56M32 40V56M10 56H54"/></svg>',
 vostok:'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="32" cy="23" r="14"/><circle cx="22" cy="41" r="14"/><circle cx="42" cy="41" r="14"/></svg>'
};
function heroScene(){
  var stars='';[[110,90,1.6],[260,160,1.2],[420,70,1.8],[560,140,1.2],[700,60,1.5],[820,170,1],[930,80,1.4],[1260,70,1.6],[1390,150,1.2],[1500,60,1.8],[1560,190,1],[60,210,1.2],[340,230,1],[1180,200,1.1]].forEach(function(c){stars+='<circle cx="'+c[0]+'" cy="'+c[1]+'" r="'+c[2]+'" fill="#fff" opacity=".75"/>';});
  return '<svg class="scene" viewBox="0 0 1600 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>'
  +'<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060814"/><stop offset=".5" stop-color="#1c2552"/><stop offset=".78" stop-color="#5a3158"/><stop offset=".92" stop-color="#b3523a"/><stop offset="1" stop-color="#e08a4a"/></linearGradient>'
  +'<radialGradient id="mn" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="#ff9a86"/><stop offset=".55" stop-color="#b3261f"/><stop offset="1" stop-color="#4a0a10"/></radialGradient>'
  +'<radialGradient id="mg" r=".5"><stop offset="0" stop-color="#d03a30" stop-opacity=".45"/><stop offset="1" stop-color="#d03a30" stop-opacity="0"/></radialGradient>'
  +'<linearGradient id="d1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d99a45"/><stop offset="1" stop-color="#5a2d12"/></linearGradient>'
  +'<linearGradient id="d2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b06f33"/><stop offset="1" stop-color="#4a2410"/></linearGradient>'
  +'<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".78" stop-color="#0b0e1a" stop-opacity="0"/><stop offset="1" stop-color="#0b0e1a" stop-opacity=".85"/></linearGradient></defs>'
  +'<rect width="1600" height="800" fill="url(#sky)"/>'+stars
  +'<g class="moon-g"><circle cx="1130" cy="290" r="270" fill="url(#mg)"/><circle cx="1130" cy="290" r="132" fill="url(#mn)"/><circle cx="1178" cy="262" r="118" fill="#1a1530" opacity=".28"/></g>'
  +'<path d="M0 520L110 410L190 470L300 330L420 455L520 385L650 500L780 415L900 520L1010 455L1120 545L1600 545V800H0Z" fill="#33427a"/>'
  +'<path d="M300 330L268 382L292 372L306 392L324 368L346 384Z M110 410L88 446L108 440L122 454L136 436Z M780 415L752 462L774 454L790 472L808 450L826 462Z M520 385L498 424L518 418L532 434L548 414Z" fill="#dcebf6" opacity=".9"/>'
  +'<path d="M0 600L140 500L240 560L380 450L520 570L640 520L800 610L960 540L1100 620L1260 560L1420 640L1600 590V800H0Z" fill="#222d5c"/>'
  +'<path d="M380 450L350 500L376 490L392 510L412 486L436 500Z M140 500L118 536L140 530L152 544L170 526Z M960 540L932 580L956 574L972 590L990 572Z" fill="#c9deec" opacity=".85"/>'
  +'<path d="M0 650C200 595 380 610 560 655C760 705 900 610 1100 628C1300 646 1450 606 1600 646V800H0Z" fill="url(#d1)"/>'
  +'<path d="M0 650C200 595 380 610 560 655C760 705 900 610 1100 628C1300 646 1450 606 1600 646" fill="none" stroke="#e8f4fb" stroke-width="3" stroke-dasharray="46 34" opacity=".5"/>'
  +'<path d="M0 712C250 672 450 730 700 710C950 690 1200 750 1600 700V800H0Z" fill="url(#d2)"/>'
  +'<path d="M0 712C250 672 450 730 700 710C950 690 1200 750 1600 700" fill="none" stroke="#f0b84e" stroke-width="2" opacity=".55"/>'
  +'<path d="M0 770C300 742 600 790 900 760C1200 730 1400 780 1600 756V800H0Z" fill="#150a07"/>'
  +'<rect width="1600" height="800" fill="url(#fade)"/></svg>';
}
function home(){
  var h='<section class="hero">'+heroScene()+'<div class="art a-night" style="background-image:url(assets/img/hero.jpg)"></div><div class="art a-parch" style="background-image:url(assets/img/hero-astro.jpg)"></div><div class="art a-dawn" style="background-image:url(assets/img/hero-light.jpg)"></div><div class="in"><h1><span>Снег</span>в пустыне</h1><p>Энциклопедия мира романа: четыре земли, одна богиня, волки, истинные пары и слова, которых нет ни в одном другом языке.</p><div class="btns"><a class="btn solid" href="#/map">Открыть карту</a><a class="btn" href="#/lands">Земли мира</a></div></div></section>';
  h+=orn()+'<h2 class="sec-title rv">Земли мира</h2><p class="sec-sub rv">Четыре земли, одна богиня и город на границе. Наведи на землю, чтобы раскрыть её</p><div class="panels rv" id="panels">';
  [["sever","Север","Вельмарк","Дерево и камень, руны, меха и долгие зимы"],["yug","Юг","Кадар-Ашфар","Золотой огонь, пески, оазисы и Совет двенадцати"],["zapad","Запад","Харгун","Рисовые равнины, шёлк и степь с табунами"],["vostok","Восток","Эйрвен","Семь равных домов, туман и клятвы у камня"],["isapir","Исапир","общий престол","Город на границе двух земель, где Север встречает Юг"]].forEach(function(l,i){
    h+='<a class="pn pn-'+l[0]+(i===0?' act':'')+'" href="#/p/'+l[0]+'" style="background-image:url(assets/img/lands/'+l[0]+'.jpg)"><span class="vl">'+l[1]+'</span><div class="tx"><b>'+l[1]+'</b><em>'+l[2]+'</em><span>'+l[3]+'</span><u>Открыть страницу</u></div></a>';});
  h+='</div>'+orn()+'<h2 class="sec-title rv">Содержание</h2><p class="sec-sub rv">Всё, что известно о мире</p><div class="toc">';
  [["#/p/mir","Мир и вера","Ниссара, четверо детей, Лунные Врата"],["#/map","Карта","Карта мира книги"],["#/p/isapir","Исапир","город на границе двух земель"],["#/p/volki","Волки","альфы, беты, омеги, дары, серебро"],["#/p/metki","Метки","нить, Зов и якорь"],["#/p/yazyki","Языки и слова","словарь выдуманных слов"],["#/p/dengi","Календарь и деньги","луны, дни недели, монеты"],["#/chars","Персонажи","кто есть кто"],["#/gallery","Галерея","иллюстрации"]].forEach(function(r){h+='<a href="'+r[0]+'"><b>'+r[1]+'</b><i></i><span>'+r[2]+'</span></a>';});
  h+='</div>';
  return h;
}
function lands(){
  var h='<div class="pagehead"><h1>Земли</h1><p class="lead">Четыре земли по сторонам света и город на границе двух из них.</p></div><div class="flags">';
  [["sever","Север","Вельмарк"],["yug","Юг","Кадар-Ашфар"],["zapad","Запад","Харгун"],["vostok","Восток","Эйрвен"]].forEach(function(l){h+='<a class="flag f-'+l[0]+'" href="#/p/'+l[0]+'">'+GLYPH[l[0]]+'<b>'+l[1]+'</b><em>'+l[2]+'</em></a>';});
  return h+'</div><div class="toc"><a href="#/p/isapir"><b>Исапир</b><i></i><span>общий престол Севера и Юга</span></a></div>';
}
var PINS=[
 ["land","Вельмарк","Север",40.5,6.8,"sever"],["land","Кадар-Ашфар","Юг",75.5,73.8,"yug"],["land","Харгун","Запад",7.2,40,"zapad"],["land","Восточный союз","Восток",75.5,25.6,"vostok"],
 ["city","Фростхолл","замок дома Салхейм",47,14.3,"sever"],["city","Манагард","столица Вельмарка",40.5,21,"sever"],["city","Захерра","столица Юга, дворец Касбор",50.5,52.2,"yug"],["city","Яньмэй","западный город кланов",17.5,44,"zapad"],["city","Эйрдун","главный порт Востока",88,59.8,"vostok"]];
function mapPage(){
  var h='<div class="pagehead"><h1>Карта мира</h1><p class="lead">Наведи на метку, чтобы узнать место, нажми, чтобы открыть страницу земли. Саму карту можно открыть в полном размере.</p></div><div class="mapframe"><div class="mapwrap"><a class="full" href="assets/img/map/world-map.jpg" target="_blank" rel="noopener" title="Открыть карту в полном размере"><img src="assets/img/map/world-map-small.jpg" alt="Карта мира книги"></a>';
  PINS.forEach(function(p){h+='<a class="pin '+p[0]+'" style="left:'+p[3]+'%;top:'+p[4]+'%" href="#/p/'+p[5]+'"><i></i><span><b>'+p[1]+'</b><small>'+p[2]+'</small></span></a>';});
  return h+'</div></div>';
}
var curGroup='all';
function chars(){
  var h='<div class="pagehead"><h1>Персонажи</h1><p class="lead">Кто есть кто в мире книги: волк, запах, дар, манера.</p></div><div class="chips" id="chips"></div><div class="cards" id="cards"></div>';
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
  var h='<a class="back" href="#/chars">Все персонажи</a><div class="char"><div><div id="portrait"></div>';
  if(c.facts&&c.facts.length)h+='<table class="facts"><tbody>'+c.facts.map(function(f){return '<tr><td>'+esc(f[0])+'</td><td>'+t(f[1]).h+'</td></tr>';}).join('')+'</tbody></table>';
  h+='</div><div class="prose"><h1>'+esc(c.name)+'</h1><p class="lead">'+esc(c.role)+' · '+GROUPS[c.group]+'</p>';
  c.sections.forEach(function(s){h+='<h2 class="prose-h">'+esc(s[0])+'</h2>'+block(s[1]);});
  h+='</div></div>';
  APP.innerHTML=h;
  document.getElementById('portrait').replaceWith(imgBox('ph',charImg(c),c.name));
}
var adultOk=false;
function gallery(){
  var G=window.GALLERY||[],norm=G.filter(function(g){return !g.adult;}),adult=G.filter(function(g){return g.adult;});
  var h='<div class="pagehead"><h1>Галерея</h1><p class="lead">Иллюстрации к миру книги. Нажмите на картинку, чтобы открыть её крупно.</p></div>';
  if(!G.length)h+='<p>Картинки скоро появятся.</p>';
  h+='<div class="gal" id="gal"></div>';
  if(adult.length)h+='<div class="prose"><h2>18+</h2><div class="note">Раздел содержит откровенные изображения и скрыт по умолчанию. Нажимая кнопку, вы подтверждаете, что вам есть 18 лет.</div><p><button class="chip" id="adultBtn">'+(adultOk?'Скрыть 18+':'Мне есть 18, показать')+'</button></p></div><div class="gal" id="galA"></div>';
  APP.innerHTML=h;
  function fill(el,list){list.forEach(function(g){var a=document.createElement('a');a.href=g.src;a.className='gi';a.title=g.title;var im=new Image();im.src=g.thumb;im.alt=g.title||'Иллюстрация';im.loading='lazy';a.appendChild(im);if(g.title){var c=document.createElement('span');c.textContent=g.title;a.appendChild(c);}a.onclick=function(e){e.preventDefault();lightbox(g);};el.appendChild(a);});}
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
  var TH={sever:'sever',yug:'yug',zapad:'zapad',vostok:'vostok',isapir:'isapir'};var th='';if(r==='p')th=TH[a]||'';if(r==='c'){var cc=CHARS.filter(function(x){return x.id===a;})[0];if(cc)th={north:'sever',south:'yug',west:'zapad',east:'vostok'}[cc.group]||'';}document.body.setAttribute('data-theme',th);
  if(r==='')APP.innerHTML=home();
  else if(r==='p')APP.innerHTML=page(a);
  else if(r==='map')APP.innerHTML=mapPage();
  else if(r==='lands')APP.innerHTML=lands();
  else if(r==='chars')chars();
  else if(r==='c')charPage(a);
  else if(r==='gallery')gallery();
  else if(r==='s')search(a);
  else APP.innerHTML=notFound();
  if(window.FX)FX.after(th);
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
