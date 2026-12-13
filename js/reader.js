/* Читалка: содержимое страниц раскрытой книги (HTML поверх 3D-сцены).
   Данные берутся из window.PAGES, CHARS, GROUPS, GALLERY. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s);};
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
function flat(b){if(typeof b==='string')return b;if(Array.isArray(b))return b.join(' ');if(b.ul)return b.ul.join(' ');if(b.note)return b.note;if(b.words)return b.words.map(function(w){return w.join(' ');}).join(' ');if(b.h)return b.h.join(' ')+' '+b.r.map(function(r){return r.join(' ');}).join(' ');return '';}

var TABS=[
 {id:'mir',short:'Мир',title:'Общие сведения',type:'page',page:'mir',c:'#8f2a31'},
 {id:'lands',short:'Земли',title:'Земли',type:'lands',c:'#b07a2c'},
 {id:'volki',short:'Волки',title:'Волки',type:'page',page:'volki',c:'#37676a'},
 {id:'metki',short:'Метки',title:'Метки',type:'page',page:'metki',c:'#6b3a62'},
 {id:'yazyki',short:'Слова',title:'Языки и слова',type:'page',page:'yazyki',c:'#66763a'},
 {id:'dengi',short:'Время',title:'Деньги и календарь',type:'page',page:'dengi',c:'#4f5b6e'},
 {id:'chars',short:'Герои',title:'Персонажи',type:'chars',c:'#9c4c28'},
 {id:'gallery',short:'Галерея',title:'Галерея',type:'gallery',c:'#2f477a'},
 {id:'map',short:'Карта',title:'Карта мира',type:'map',c:'#2b5a3a'}
];
var LANDS=['sever','yug','zapad','vostok','isapir'];
var LANDNAME={sever:['Север','Вельмарк'],yug:['Юг','Кадар-Ашфар'],zapad:['Запад','Харгун'],vostok:['Восток','Эйрвен'],isapir:['Исапир','на границе двух земель']};
var hooks={},root,L,R,tabsEl,cardsEl,cardsBox;
var st={tab:0,pid:'mir',sec:0,grp:'all',q:'',adult:false};
var busy=false,cards=[];

function mob(){return document.body.classList.contains('mob');}

/* ---------- картинки ---------- */
function imgFor(base,label,cls){
  var ex=['jpg'],i=0,box=document.createElement('div');box.className=cls;box.innerHTML='<div class="ini">'+esc(label.charAt(0))+'</div>';
  var im=new Image();im.alt=label;im.decoding='async';im.onload=function(){box.innerHTML='';box.appendChild(im);};im.onerror=function(){i++;if(i<ex.length)im.src=base+'.'+ex[i];};im.src=base+'.'+ex[0];return box;
}

/* ---------- сборка ---------- */
function mount(opts){
  hooks=opts||{};
  root=$('#reader');cardsEl=$('#cards');
  root.innerHTML='<div class="leaf L"><div class="lin" id="lin"></div></div><div class="leaf R"><div class="rin" id="rin"></div></div><nav class="tabs" id="tabs" aria-label="Закладки"></nav>';
  L=$('#lin');R=$('#rin');tabsEl=$('#tabs');
  cardsEl.innerHTML='<div class="cback"></div><div class="cbox"></div>';cardsBox=$('.cbox',cardsEl);
  $('.cback',cardsEl).onclick=popCard;
  tabsEl.innerHTML=TABS.map(function(T,i){return '<button class="tab" data-t="'+i+'" style="--c:'+T.c+'" aria-label="'+esc(T.title)+'"><span>'+esc(T.short)+'</span></button>';}).join('');
  root.addEventListener('click',onClick);
  root.addEventListener('input',function(e){if(e.target.id==='cq'){st.q=e.target.value;drawCharList();}});
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){if(cards.length){popCard();e.stopPropagation();}}
  },true);
  try{if(localStorage.getItem('kl-wiki')==='0')document.body.classList.add('hide-wiki');}catch(x){}
}
function markTabs(){[].forEach.call(tabsEl.children,function(b,i){b.classList.toggle('on',i===st.tab);b.setAttribute('aria-current',i===st.tab?'true':'false');});}

/* ---------- виды ---------- */
function toc(P){return '<ol class="toc">'+P.sections.map(function(s,i){return '<li><button data-s="'+i+'" class="'+(i===st.sec?'on':'')+'">'+esc(s.t)+'</button></li>';}).join('')+'</ol>';}
function wikiToggle(){return '<label class="wt"><input type="checkbox" id="wikiT"'+(document.body.classList.contains('hide-wiki')?'':' checked')+'> показывать пометки <span class="wm">✦</span></label>';}
function orn(){return '<div class="orn" aria-hidden="true"><i></i><b>✦</b><i></i></div>';}

function leftPage(){
  var T=TABS[st.tab],h='';
  if(T.type==='page'||(T.type==='lands'&&st.pid&&st.pid!=='lands')){
    var P=window.PAGES[st.pid];if(!P){L.innerHTML='';return;}
    var land=LANDS.indexOf(st.pid)>=0;
    if(land)h+='<div class="lart"><img src="assets/img/lands/'+st.pid+'.jpg" alt=""></div>';
    h+='<h1>'+esc(P.title)+'</h1><p class="lead">'+t(P.lead).h+'</p>'+orn()+toc(P);
    if(land)h+='<button class="back" data-back="1">‹ Все земли</button>';
    h+=wikiToggle();
  }else if(T.type==='lands'){
    h='<h1>Земли</h1><p class="lead">Четыре земли и город-граница между ними. Откройте любую, чтобы прочитать о ней подробно.</p>'+orn()+'<button class="back" data-map="1">Показать на карте ›</button>'+wikiToggle();
  }else if(T.type==='chars'){
    var counts={all:CHARS.length};CHARS.forEach(function(c){counts[c.group]=(counts[c.group]||0)+1;});
    h='<h1>Персонажи</h1><p class="lead">Нажмите на имя, и страница с досье ляжет поверх книги.</p>'+orn()+'<input id="cq" class="cq" type="search" placeholder="Найти по имени" value="'+esc(st.q)+'" autocomplete="off"><div class="grp">'+
      [['all','Все']].concat(Object.keys(GROUPS).map(function(k){return [k,GROUPS[k]];})).map(function(g){return '<button data-g="'+g[0]+'" class="'+(st.grp===g[0]?'on':'')+'">'+esc(g[1])+' <small>'+(counts[g[0]]||0)+'</small></button>';}).join('')+'</div>';
  }else if(T.type==='gallery'){
    h='<h1>Галерея</h1><p class="lead">Иллюстрации к миру книги. Нажмите на картинку, чтобы открыть её крупно.</p>'+orn();
    var ad=(window.GALLERY||[]).filter(function(g){return g.adult;}).length;
    if(ad)h+='<div class="adgate"><b>18+</b><p>Откровенные изображения скрыты. Кнопка ниже подтверждает, что вам есть 18 лет.</p><button class="chipb" id="adB">'+(st.adult?'Скрыть 18+':'Мне есть 18, показать')+'</button></div>';
  }
  L.innerHTML=h;L.scrollTop=0;
}
function rightPage(){
  var T=TABS[st.tab],h='';
  if(T.type==='page'||(T.type==='lands'&&st.pid&&st.pid!=='lands')){
    var P=window.PAGES[st.pid];if(!P){R.innerHTML='';return;}
    var s=P.sections[st.sec]||{t:'',b:[]},n=P.sections.length;
    h='<h2>'+esc(s.t)+'</h2>'+s.b.map(block).join('')+'<div class="pager"><button data-pg="-1"'+(st.sec<=0?' disabled':'')+' aria-label="Назад">‹</button><span>'+(st.sec+1)+' из '+n+'</span><button data-pg="1"'+(st.sec>=n-1?' disabled':'')+' aria-label="Дальше">›</button></div>';
  }else if(T.type==='lands'){
    h='<div class="landlist">'+LANDS.map(function(id){return '<button class="lc" data-land="'+id+'"><img src="assets/img/lands/'+id+'.jpg" alt="" loading="lazy"><span><b>'+LANDNAME[id][0]+'</b><small>'+LANDNAME[id][1]+'</small></span></button>';}).join('')+'</div>';
  }else if(T.type==='chars'){
    h='<div class="clist" id="clist"></div>';
  }else if(T.type==='gallery'){
    h='<div class="gmas" id="gmas"></div>';
  }
  R.innerHTML=h;R.scrollTop=0;
  if(T.type==='chars')drawCharList();
  if(T.type==='gallery')drawGallery();
}
function drawCharList(){
  var box=$('#clist');if(!box)return;
  var q=st.q.trim().toLowerCase();
  var list=CHARS.filter(function(c){return (st.grp==='all'||c.group===st.grp)&&(!q||(c.name+' '+c.role).toLowerCase().indexOf(q)>=0);});
  box.innerHTML='';
  if(!list.length){box.innerHTML='<p class="muted">Никого не нашлось. Попробуйте другое имя.</p>';return;}
  list.forEach(function(c){
    var b=document.createElement('button');b.className='crow';b.setAttribute('data-c',c.id);
    b.appendChild(imgFor('assets/img/characters/'+c.id,c.name,'cav'));
    var s=document.createElement('span');s.innerHTML='<b>'+esc(c.name)+'</b><small>'+esc(c.role)+'</small>';b.appendChild(s);box.appendChild(b);
  });
}
function drawGallery(){
  var box=$('#gmas');if(!box)return;var G=window.GALLERY||[];
  var list=G.filter(function(g){return st.adult||!g.adult;});
  box.innerHTML='';
  list.forEach(function(g){var a=document.createElement('a');a.href=g.src;var im=new Image();im.src=g.thumb;im.alt=g.title||'Иллюстрация';im.loading='lazy';a.appendChild(im);a.onclick=function(e){e.preventDefault();lightbox(g);};box.appendChild(a);});
}
function lightbox(g){var d=document.createElement('div');d.className='lb';d.innerHTML='<img src="'+g.src+'" alt=""><button aria-label="Закрыть">×</button>';d.onclick=function(){d.remove();};document.body.appendChild(d);}

function render(){markTabs();leftPage();rightPage();}
function fade(fn){
  root.classList.add('out');
  setTimeout(function(){fn();root.classList.remove('out');},170);
}

/* ---------- переходы ---------- */
function pageIndexOf(idx){return idx;}
function gotoTab(i,opts){
  opts=opts||{};
  var T=TABS[i];
  if(T.type==='map'){hooks.openMap&&hooks.openMap();return;}
  if(busy)return;
  var same=i===st.tab&&!opts.force;
  var from=st.tab;
  function apply(){
    st.tab=i;
    if(T.type==='page'){st.pid=T.page;st.sec=opts.sec||0;}
    else if(T.type==='lands'){st.pid=opts.pid||'lands';st.sec=opts.sec||0;}
    render();
  }
  if(same&&!opts.pid){return;}
  if(!hooks.flip||opts.instant){apply();return;}
  busy=true;root.classList.add('out');
  var d=i>from?1:-1,cnt=Math.min(3,Math.max(1,Math.abs(i-from)));
  hooks.flip(d,cnt).then(function(){apply();root.classList.remove('out');busy=false;});
}
function goPage(id,sec){
  var ti=-1;TABS.forEach(function(T,k){if(T.page===id)ti=k;});
  if(ti>=0){gotoTab(ti,{sec:sec||0,instant:!!hooks.noflip});return;}
  if(LANDS.indexOf(id)>=0){gotoTab(1,{pid:id,sec:sec||0,force:true,instant:!!hooks.noflip});}
}
function openChar(id,from){
  var ch=CHARS.filter(function(c){return c.id===id;})[0];if(!ch)return;
  if(cards.length&&cards[cards.length-1].id===id)return;
  addCard(ch,from);
}

/* ---------- карточки досье ---------- */
function tornPath(){
  var p=[],n=26,j=function(){return (Math.random()*1.6).toFixed(2);},i;
  for(i=0;i<n;i++)p.push((i/n*100).toFixed(1)+'% '+j()+'%');
  for(i=0;i<n;i++)p.push((100-j())+'% '+(i/n*100).toFixed(1)+'%');
  for(i=0;i<n;i++)p.push((100-i/n*100).toFixed(1)+'% '+(100-j())+'%');
  for(i=0;i<n;i++)p.push(j()+'% '+(100-i/n*100).toFixed(1)+'%');
  return 'polygon('+p.join(',')+')';
}
function cardHTML(ch){
  var land={north:'sever',south:'yug',west:'zapad',east:'vostok'}[ch.group]||'';
  var facts=(ch.facts||[]).map(function(f){return '<div><dt>'+esc(f[0])+'</dt><dd>'+t(f[1]).h+'</dd></div>';}).join('');
  var secs=(ch.sections||[]).map(function(s){var b=block(s[1]);return b?'<section><h4>'+esc(s[0])+'</h4>'+b+'</section>':'';}).join('');
  return '<div class="cin"><div class="cport"><span class="ring"></span></div><h3>'+esc(ch.name)+'</h3><p class="crole">'+esc(ch.role)+'</p><p class="cgrp">'+esc(GROUPS[ch.group]||'')+'</p>'+orn()+(facts?'<dl class="cfacts">'+facts+'</dl>':'')+secs+'</div>'+
    '<span class="rib" aria-hidden="true"></span><span class="seal" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M40 8a25 25 0 1 0 17 43A20 20 0 0 1 40 8z" fill="currentColor"/></svg></span><button class="ccl" aria-label="Закрыть досье">×</button>';
}
function addCard(ch,fromEl){
  var el=document.createElement('article');el.className='card';el.setAttribute('aria-label','Досье: '+ch.name);
  el.innerHTML=cardHTML(ch);
  $('.cin',el).style.clipPath=tornPath();
  var port=$('.cport',el);port.insertBefore(imgFor('assets/img/characters/'+ch.id,ch.name,'pimg'),port.firstChild);
  var rot=(Math.random()*7-3.5),dx=(Math.random()*30-15),dy=(Math.random()*20-10);
  var c={id:ch.id,el:el,rot:rot,dx:dx,dy:dy};
  cards.push(c);cardsBox.appendChild(el);
  cardsEl.classList.add('on');document.body.classList.add('card-open');
  sizeCards();layoutCards(true);
  $('.ccl',el).onclick=popCard;
  var fin=el.style.transform,from='translate(0,0) scale(.3) rotate(-24deg)';
  try{
    var rb=cardsBox.getBoundingClientRect();
    if(fromEl&&fromEl.getBoundingClientRect){var r=fromEl.getBoundingClientRect();from='translate('+(r.left+r.width/2-rb.left-rb.width/2)+'px,'+(r.top+r.height/2-rb.top-rb.height/2)+'px) scale(.22) rotate(-22deg)';}
    else from='translate(0,'+(rb.height*.7)+'px) scale(.5) rotate(-14deg)';
  }catch(e){}
  if(el.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
    el.animate([{transform:from,opacity:0},{transform:fin,opacity:1}],{duration:720,easing:'cubic-bezier(.18,.9,.22,1)'});
  }
  var cl=$('.ccl',el);cl.focus&&cl.focus({preventScroll:true});
}
function sizeCards(){
  if(!cardsBox)return;
  var b=cardsEl.getBoundingClientRect(),w,h;
  if(mob()){w=Math.min(b.width*.94,460);h=b.height*.9;}
  else{w=Math.min(b.width*.44,440);h=Math.min(b.height*.94,720);}
  cardsBox.style.setProperty('--cw',w+'px');cardsBox.style.setProperty('--ch',h+'px');
}
function layoutCards(){
  var n=cards.length;
  cards.forEach(function(c,i){
    var d=n-1-i;
    c.el.style.transform='translate('+(c.dx-d*22)+'px,'+(c.dy-d*14)+'px) rotate('+(c.rot-d*1.5)+'deg) scale('+(1-d*.035)+')';
    c.el.style.filter='brightness('+(1-d*.16)+')';
    c.el.style.opacity=d>3?0:1;
    c.el.style.zIndex=i+1;
    c.el.classList.toggle('top',d===0);
    c.el.setAttribute('aria-hidden',d===0?'false':'true');
  });
}
function popCard(){
  var c=cards.pop();if(!c)return;
  var el=c.el;
  var done=function(){el.remove();};
  if(el.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
    var a=el.animate([{transform:el.style.transform,opacity:1},{transform:'translate('+(c.dx+260)+'px,'+(c.dy-120)+'px) rotate('+(c.rot+22)+'deg) scale(.9)',opacity:0}],{duration:460,easing:'ease-in',fill:'forwards'});
    a.onfinish=done;
  }else done();
  layoutCards();
  if(!cards.length){cardsEl.classList.remove('on');document.body.classList.remove('card-open');}
}
function clearCards(){while(cards.length){var c=cards.pop();c.el.remove();}cardsEl.classList.remove('on');document.body.classList.remove('card-open');}

/* ---------- события ---------- */
function onClick(e){
  var b=e.target.closest('button,a');if(!b)return;
  if(b.classList.contains('tab')){gotoTab(+b.getAttribute('data-t'));return;}
  if(b.hasAttribute('data-s')){var s=+b.getAttribute('data-s');if(s!==st.sec)fade(function(){st.sec=s;leftPage();rightPage();});return;}
  if(b.hasAttribute('data-pg')){var P=PAGES[st.pid],n=st.sec+(+b.getAttribute('data-pg'));if(n>=0&&n<P.sections.length)fade(function(){st.sec=n;leftPage();rightPage();});return;}
  if(b.hasAttribute('data-land')){gotoTab(1,{pid:b.getAttribute('data-land'),force:true});return;}
  if(b.hasAttribute('data-back')){gotoTab(1,{pid:'lands',force:true,instant:true});return;}
  if(b.hasAttribute('data-map')){hooks.openMap&&hooks.openMap();return;}
  if(b.hasAttribute('data-g')){st.grp=b.getAttribute('data-g');var q=st.q;leftPage();drawCharList();var cq=$('#cq');if(cq&&q)cq.value=q;return;}
  if(b.hasAttribute('data-c')){openChar(b.getAttribute('data-c'),b);return;}
  if(b.id==='adB'){st.adult=!st.adult;b.textContent=st.adult?'Скрыть 18+':'Мне есть 18, показать';drawGallery();return;}
}
document.addEventListener('change',function(e){
  if(e.target.id==='wikiT'){document.body.classList.toggle('hide-wiki',!e.target.checked);try{localStorage.setItem('kl-wiki',e.target.checked?'1':'0');}catch(x){}}
});

/* ---------- поиск ---------- */
var srch;
function buildIndex(){
  var ix=[];
  Object.keys(PAGES).forEach(function(id){var P=PAGES[id];P.sections.forEach(function(s,i){ix.push({k:'p',id:id,sec:i,title:P.title,sub:s.t,txt:(s.t+' '+s.b.map(flat).join(' '))});});});
  CHARS.forEach(function(c){ix.push({k:'c',id:c.id,title:c.name,sub:c.role,txt:c.name+' '+c.role+' '+(c.facts||[]).map(function(f){return f.join(' ');}).join(' ')+' '+(c.sections||[]).map(function(s){return s[0]+' '+flat(s[1]);}).join(' ')});});
  ix.forEach(function(r){r.low=r.txt.replace(/✦/g,'').toLowerCase();});
  return ix;
}
var IX;
function openSearch(){
  srch=$('#srch');if(!IX)IX=buildIndex();
  srch.classList.add('open');srch.setAttribute('aria-hidden','false');
  srch.innerHTML='<div class="sbox"><button class="sx" aria-label="Закрыть поиск">×</button><input id="sq" type="search" placeholder="Найти слово, имя, место" autocomplete="off"><div id="sres" class="sres"><p class="muted">Начните вводить: ищется по всей книге мира.</p></div></div>';
  var inp=$('#sq'),res=$('#sres');inp.focus();
  srch.onclick=function(e){if(e.target===srch||e.target.closest('.sx'))closeSearch();var b=e.target.closest('[data-i]');if(b){var r=IX[+b.getAttribute('data-i')];closeSearch();hooks.navigate&&hooks.navigate(r);}};
  inp.oninput=function(){
    var q=inp.value.trim().toLowerCase();if(q.length<2){res.innerHTML='<p class="muted">Введите хотя бы две буквы.</p>';return;}
    var out=[];for(var i=0;i<IX.length&&out.length<40;i++){var r=IX[i],p=r.low.indexOf(q);if(p<0)continue;
      var a=Math.max(0,p-40),sn=r.txt.replace(/✦/g,'').slice(a,p+80);out.push('<button data-i="'+i+'"><b>'+esc(r.title)+(r.k==='p'?' · '+esc(r.sub):'')+'</b><span>'+(a?'…':'')+esc(sn)+'…</span></button>');}
    res.innerHTML=out.length?out.join(''):'<p class="muted">Ничего не найдено. Попробуйте другое слово.</p>';
  };
}
function closeSearch(){if(!srch)return;srch.classList.remove('open');srch.setAttribute('aria-hidden','true');srch.innerHTML='';}
function searchOpen(){return srch&&srch.classList.contains('open');}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&searchOpen()){closeSearch();e.stopPropagation();}},true);

window.Reader={mount:mount,render:render,goPage:goPage,openChar:openChar,openSearch:openSearch,closeSearch:closeSearch,searchOpen:searchOpen,clearCards:clearCards,sizeCards:sizeCards,hasCards:function(){return cards.length>0;},popCard:popCard,TABS:TABS,state:st,gotoTab:gotoTab};
})();
