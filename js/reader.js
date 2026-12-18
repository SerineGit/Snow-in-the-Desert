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
  if(b.h){
    var hd=b.h;
    return '<div class="rows">'+b.r.map(function(r){
      var wr=String(r[0]).indexOf('✦')===0,lines='';
      for(var j=1;j<r.length;j++){if(r[j]==='')continue;lines+='<div class="rl">'+(hd[j]?'<i>'+esc(hd[j])+'</i> ':'')+cell(r[j])+'</div>';}
      return '<div class="row'+(wr?' wiki':'')+'"><b>'+t(r[0]).h+(hd[0]&&!/^\s*$/.test(hd[0])?'':'')+'</b>'+lines+'</div>';
    }).join('')+'</div>';
  }
  return '';
}
function flat(b){if(typeof b==='string')return b;if(Array.isArray(b))return b.join(' ');if(b.ul)return b.ul.join(' ');if(b.note)return b.note;if(b.words)return b.words.map(function(w){return w.join(' ');}).join(' ');if(b.h)return b.h.join(' ')+' '+b.r.map(function(r){return r.join(' ');}).join(' ');return '';}

var TABS=[
 {id:'mir',short:'Мир',title:'Общие сведения',type:'page',page:'mir',c:'#8f2a31'},
 {id:'mify',short:'Мифы',title:'Мифы и вера',type:'page',page:'mify',c:'#7a4a8a'},
 {id:'lands',short:'Земли',title:'Земли',type:'lands',c:'#b07a2c'},
 {id:'omega',short:'Омегаверс',title:'Омегаверс',type:'page',page:'omega',c:'#37676a'},
 {id:'dengi',short:'Время',title:'Хронология',type:'page',page:'dengi',c:'#4f5b6e'},
 {id:'chars',short:'Герои',title:'Персонажи',type:'chars',c:'#9c4c28'},
 {id:'gallery',short:'Галерея',title:'Галерея',type:'gallery',c:'#2f477a'},
 {id:'map',short:'Карта',title:'Карта мира',type:'map',c:'#2b5a3a'}
];
function LT(){for(var i=0;i<TABS.length;i++)if(TABS[i].id==='lands')return i;return 0;}
var LANDS=['sever','yug','zapad','vostok','isapir'];
var LANDNAME={sever:['Север','Вельмарк'],yug:['Юг','Кадар-Ашфар'],zapad:['Запад','Харгун'],vostok:['Восток','Эйрвен'],isapir:['Исапир','на границе двух земель']};
var hooks={},root,fv,fi,cardsEl,cardsBox,tabsEl;
var st={tab:0,pid:'mir',grp:'all',adult:false,sp:0,spreads:1,pages:1,cols:2};
var busy=false,cards=[],turned=false;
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
  root.innerHTML='<div class="rh L" id="rhL"></div><div class="rh R" id="rhR"></div><div class="fv" id="fv"><div class="fi" id="fi"></div></div><div class="fo L" id="foL"></div><div class="fo R" id="foR"></div><div class="pt" id="pt" aria-hidden="true"></div><div class="turnhint" id="turnhint" aria-hidden="true"></div><button class="curl l" id="curlL" aria-label="Предыдущая страница"><i></i></button><button class="curl r" id="curlR" aria-label="Следующая страница"><i></i></button><nav class="tabs" id="tabs" aria-label="Закладки"></nav>';
  fv=$('#fv');fi=$('#fi');tabsEl=$('#tabs');
  cardsEl.innerHTML='<div class="cback"></div><div class="cbox"></div>';cardsBox=$('.cbox',cardsEl);
  $('.cback',cardsEl).onclick=popCard;
  tabsEl.innerHTML=TABS.map(function(T,i){return '<button class="tab" data-t="'+i+'" style="--c:'+T.c+'" aria-label="'+esc(T.title)+'"><span>'+esc(T.short)+'</span></button>';}).join('');
  root.addEventListener('click',onClick);
  $('#curlR').onclick=function(){turn(1);};$('#curlL').onclick=function(){turn(-1);};
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){if(cards.length){popCard();e.stopPropagation();}return;}
    if(!root.classList.contains('on')||cards.length||searchOpen()||e.target.tagName==='INPUT')return;
    if(e.key==='ArrowRight'||e.key==='PageDown')turn(1);
    if(e.key==='ArrowLeft'||e.key==='PageUp')turn(-1);
  },true);
  var sx=0,sy=0;
  root.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:true});
  root.addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4)turn(dx<0?1:-1);},{passive:true});
  try{if(localStorage.getItem('kl-wiki')==='0')document.body.classList.add('hide-wiki');}catch(x){}
  var wb=$('#wikiBtn');if(wb){wb.onclick=function(){var h=document.body.classList.toggle('hide-wiki');try{localStorage.setItem('kl-wiki',h?'0':'1');}catch(x){}wb.setAttribute('aria-pressed',h?'false':'true');paginate(true);};wb.setAttribute('aria-pressed',document.body.classList.contains('hide-wiki')?'false':'true');}
}
function markTabs(){[].forEach.call(tabsEl.children,function(b,i){b.classList.toggle('on',i===st.tab);b.setAttribute('aria-current',i===st.tab?'true':'false');});}

/* ---------- содержимое главы ---------- */
function orn(){return '<div class="orn" aria-hidden="true"><i></i><b>✦</b><i></i></div>';}
function chapterHTML(){
  var T=TABS[st.tab],h='';
  if(T.type==='page'||(T.type==='lands'&&st.pid&&st.pid!=='lands')){
    var P=window.PAGES[st.pid];if(!P)return '';
    var land=LANDS.indexOf(st.pid)>=0;
    h+='<header class="chap">'+(land?'<button class="back" data-back="1">‹ Все земли</button>':'<div class="kick">Книга мира</div>')+'<h1>'+esc(P.title)+'</h1>'+orn()+'</header>';
    if(land)h+='<figure class="plate"><img src="assets/img/lands/'+st.pid+'.jpg" alt=""></figure>';
    h+='<p class="lead">'+t(P.lead).h+'</p>';
    if(P.sections.length>2)h+='<nav class="toc" aria-label="Оглавление"><div class="toch">Оглавление</div>'+P.sections.map(function(s,i){return '<div class="kw"><button data-jump="'+i+'"><span>'+esc(s.t)+'</span><i></i></button></div>';}).join('')+'</nav>';
    P.sections.forEach(function(s,i){h+='<h2 data-sec="'+i+'">'+esc(s.t)+(i>0&&P.sections.length>2?'<button class="tocb" data-top="1">к оглавлению ↑</button>':'')+'</h2>'+s.b.map(block).join('');});
    h+='<div class="fin" aria-hidden="true">❦</div>';
  }else if(T.type==='lands'){
    h='<header class="chap"><div class="kick">Книга мира</div><h1>Земли</h1>'+orn()+'</header><p class="lead">Четыре земли и город-граница между ними. Выберите любую, чтобы читать о ней подробно.</p><div class="landlist">'+
      LANDS.map(function(id){return '<div class="kw"><button class="lc" data-land="'+id+'"><img src="assets/img/lands/'+id+'.jpg" alt=""><span><b>'+LANDNAME[id][0]+'</b><small>'+LANDNAME[id][1]+'</small></span></button></div>';}).join('')+'</div>'+
      '<button class="back" data-map="1">Показать на карте ›</button>';
  }else if(T.type==='chars'){
    var counts={all:CHARS.length};CHARS.forEach(function(c){counts[c.group]=(counts[c.group]||0)+1;});
    h='<header class="chap"><div class="kick">Книга мира</div><h1>Персонажи</h1>'+orn()+'</header><p class="lead">Нажмите на имя, и страница с досье ляжет поверх книги.</p><div class="grp">'+
      [['all','Все']].concat(Object.keys(GROUPS).map(function(k){return [k,GROUPS[k]];})).map(function(g){return '<button data-g="'+g[0]+'" class="'+(st.grp===g[0]?'on':'')+'">'+esc(g[1])+' <small>'+(counts[g[0]]||0)+'</small></button>';}).join('')+'</div><div class="clist" id="clist"></div>';
  }else if(T.type==='gallery'){
    h='<header class="chap"><div class="kick">Книга мира</div><h1>Галерея</h1>'+orn()+'</header><p class="lead">Иллюстрации к миру книги. Нажмите на картинку, чтобы открыть её крупно.</p>';
    var ad=(window.GALLERY||[]).filter(function(g){return g.adult;}).length;
    if(ad)h+='<div class="adgate"><b>18+</b><p>Откровенные изображения скрыты. Кнопка подтверждает, что вам есть 18 лет.</p><button class="chipb" id="adB">'+(st.adult?'Скрыть 18+':'Мне есть 18, показать')+'</button></div>';
    h+='<nav class="toc" id="gtoc" aria-label="Оглавление"><div class="toch">Оглавление</div></nav><div class="gmas" id="gmas"></div>';
  }
  return h;
}
function fillLists(){
  var box=$('#clist',fi);
  if(box){
    var list=CHARS.filter(function(c){return st.grp==='all'||c.group===st.grp;});
    list.forEach(function(c){
      var b=document.createElement('button');b.className='crow';b.setAttribute('data-c',c.id);
      b.appendChild(imgFor('assets/img/characters/'+c.id,c.name,'cav'));
      var s=document.createElement('span');s.innerHTML='<b>'+esc(c.name)+'</b><small>'+esc(c.role)+'</small>';b.appendChild(s);var cw=document.createElement('div');cw.className='kw';cw.appendChild(b);box.appendChild(cw);
    });
  }
  var gm=$('#gmas',fi);
  if(gm){
    var SETS=[['nia','Ниа'],['amira','Амира'],['love','Нежность'],['covers','Обложки'],['chars','Персонажи'],['plot','События'],['adult','18+']];
    var n=0,n0=0;
    SETS.forEach(function(S){
      var list=(window.GALLERY||[]).filter(function(g){return (g.cat||(g.adult?'adult':'love'))===S[0]&&(st.adult||!g.adult);});
      if(!list.length&&S[0]!=='plot')return;
      var hd=document.createElement('div');hd.className='agh';hd.setAttribute('data-sec',n0);hd.appendChild(document.createTextNode(S[1]));
      if(n0>0){var tb=document.createElement('button');tb.className='tocb';tb.setAttribute('data-top','1');tb.textContent='к оглавлению ↑';hd.appendChild(tb);}
      gm.appendChild(hd);
      var gt=$('#gtoc',fi);if(gt){var jb=document.createElement('button');jb.setAttribute('data-jump',n0);jb.innerHTML='<span>'+S[1]+'</span><i></i>';var jw=document.createElement('div');jw.className='kw';jw.appendChild(jb);gt.appendChild(jw);}
      n0++;
      var set=document.createElement('div');set.className='gset';
      list.forEach(function(g){
        var a=document.createElement('a');a.href=g.src;a.className='ph p'+(n%4);
        a.style.setProperty('--r',((((n*37)%9)-4)*.55).toFixed(2)+'deg');n++;
        var im=new Image();im.src=g.thumb;im.alt=g.title||'Иллюстрация';im.decoding='async';a.appendChild(im);if(g.title){var cp=document.createElement('span');cp.className='cap';cp.textContent=g.title;a.appendChild(cp);}
        a.onclick=function(e){e.preventDefault();lightbox(g);};set.appendChild(a);
      });
      gm.appendChild(set);
      if(S[0]==='plot'){var hn=(window.GALLERY_HIDDEN&&window.GALLERY_HIDDEN.plot)||0;var pn=document.createElement('p');pn.className='lead';pn.textContent='Остальные картинки этого раздела скрыты, чтобы не раскрывать сюжет. Они будут появляться здесь по мере событий и раскрытия сюжета'+(hn?' (пока скрыто: '+hn+')':'')+'.';gm.appendChild(pn);}
    });
    if(!n0){var gt0=$('#gtoc',fi);if(gt0)gt0.remove();var em=document.createElement('p');em.className='lead';em.textContent='Иллюстрации появятся здесь позже.';gm.appendChild(em);}
  }
}
function lightbox(g){var d=document.createElement('div');d.className='lb';d.innerHTML='<img src="'+g.src+'" alt=""><button aria-label="Закрыть">×</button>'+(g.title?'<p>'+esc(g.title)+'</p>':'');d.onclick=function(){d.remove();};document.body.appendChild(d);}

/* ---------- разбивка на страницы ---------- */
var geo={pitch:0,cw:0,gap:0};
function relayout(){ /* размеры полей по размеру разворота, вызывается и при изменении окна */
  if(!root)return;
  var b=root.getBoundingClientRect();if(!b.width)return;
  var cols=mob()?1:2;st.cols=cols;
  var w=b.width,h=b.height,leaf=cols===2?w/2:w;
  var mo=cols===2?leaf*.125:leaf*.1,mi=cols===2?leaf*.105:leaf*.1,mt=h*(cols===2?.125:.09),mb=h*(cols===2?.14:.11);
  var fw=cols===2?w-2*mo:w-2*mo,fh=h-mt-mb;
  var gap=cols===2?2*mi:0;
  root.style.setProperty('--mo',mo+'px');root.style.setProperty('--mi',mi+'px');root.style.setProperty('--mt',mt+'px');root.style.setProperty('--mb',mb+'px');
  root.style.setProperty('--fh',fh+'px');root.style.setProperty('--fw',fw+'px');
  var cw=(fw-(cols-1)*gap)/cols;
  fv.style.cssText='left:'+mo+'px;top:'+mt+'px;width:'+fw+'px;height:'+fh+'px';
  fi.style.cssText='height:'+fh+'px;width:'+fw+'px;column-count:'+cols+';column-gap:'+gap+'px';
  geo={cw:cw,gap:gap,pitch:cw+gap};
}
function paginate(keep,sec){
  relayout();
  fi.innerHTML=chapterHTML();fillLists();
  markTabs();
  var run=function(){
    var n=Math.max(1,Math.round((fi.scrollWidth+geo.gap)/geo.pitch));
    st.pages=n;st.spreads=Math.ceil(n/st.cols);
    if(sec>0){var hd=fi.querySelector('[data-sec="'+sec+'"]');if(hd){st.sp=Math.floor(Math.floor(hd.offsetLeft/geo.pitch)/st.cols);}}
    if(st.sp==='last')st.sp=st.spreads-1;
    if(!keep&&!(sec>0))st.sp=st.sp==='last'?st.spreads-1:st.sp;
    st.sp=Math.max(0,Math.min(st.spreads-1,st.sp));
    applySp();
  };
  run();
}
function applySp(noInk){
  fi.style.transform='translateX('+(-st.sp*st.cols*geo.pitch)+'px)';
  var T=TABS[st.tab],P=window.PAGES[st.pid],title=(T.type==='page'||(T.type==='lands'&&P&&st.pid!=='lands'))&&P?P.title:T.title;
  var a=st.sp*st.cols+1,b=a+1;
  $('#rhL').textContent='Снег в пустыне';$('#rhR').textContent=title;
  $('#foL').textContent=st.cols===2?'· '+a+' ·':'';$('#foR').textContent=(st.cols===2?(b<=st.pages?'· '+b+' ·':''):'· '+a+' из '+st.pages+' ·');
  $('#curlL').style.display=(st.sp>0||prevTab()>=0)?'block':'none';
  $('#curlR').style.display=(st.sp<st.spreads-1||nextTab()>=0)?'block':'none';
  fv.classList.remove('in');if(!noInk){void fv.offsetWidth;fv.classList.add('in');}
  var th=$('#turnhint');if(th){var more=st.sp<st.spreads-1||nextTab()>=0;var show=more&&!turned&&st.spreads>1;th.textContent=mob()?'Проведите пальцем или нажмите на уголок, чтобы перевернуть страницу':'Нажмите на уголок страницы или стрелку на клавиатуре, чтобы перевернуть страницу';th.classList.toggle('on',show);root.classList.toggle('hinting',show);}
}
function nextTab(){for(var i=st.tab+1;i<TABS.length;i++)if(TABS[i].type!=='map')return i;return -1;}
function prevTab(){for(var i=st.tab-1;i>=0;i--)if(TABS[i].type!=='map')return i;return -1;}

/* ---------- листание ---------- */
function turn(dir){
  if(busy||cards.length)return;
  turned=true;var th=$('#turnhint');if(th)th.classList.remove('on');root.classList.remove('hinting');
  var n=st.sp+dir;
  if(n<0){var p=prevTab();if(p>=0)gotoTab(p,{last:true});return;}
  if(n>=st.spreads){var q=nextTab();if(q>=0)gotoTab(q);return;}
  busy=true;
  var swap=function(){st.sp=n;applySp();root.classList.remove('out');busy=false;};
  if(!mob()&&st.cols===2&&$('#pt')&&document.body.animate){pageTurn(dir,n);return;}
  root.classList.add('out');
  if(mob()||!hooks.flip){setTimeout(swap,230);}
  else hooks.flip(dir,1).then(swap);
}
/* настоящий переворот листа: лист с лицом и оборотом поворачивается вокруг корешка */
function cl(n){var c=n.cloneNode(true);c.removeAttribute('id');c.classList.remove('in');[].forEach.call(c.querySelectorAll('[id]'),function(e){e.removeAttribute('id');});return c;}
function snap(){return {fv:cl(fv),rhL:cl($('#rhL')),rhR:cl($('#rhR')),foL:cl($('#foL')),foR:cl($('#foR'))};}
function div(c,kids){var d=document.createElement('div');d.className=c;(kids||[]).forEach(function(k){d.appendChild(k);});return d;}
function pageTurn(dir,n){
  var pt=$('#pt');pt.innerHTML='';
  var o1=snap(),o2=snap();
  st.sp=n;applySp(true);
  var nw=snap();
  var cov=dir>0?div('cov l',[o1.fv,o1.rhL,o1.foL]):div('cov r',[o1.fv,o1.rhR,o1.foR]);
  var F=dir>0?o2:nw,B=dir>0?nw:o2;
  var shF=div('sh f'),shB=div('sh b');
  var front=div('fc',[div('clp r',[div('stg',[F.fv,F.rhR,F.foR]),shF])]);
  var back=div('fc b',[div('clp l',[div('stg',[B.fv,B.rhL,B.foL]),shB])]);
  var lf=div('lf',[front,back]);
  var csR=div('cs r'),csL=div('cs l');
  pt.appendChild(cov);pt.appendChild(csR);pt.appendChild(csL);pt.appendChild(lf);
  var ST=/static/.test(location.search),D=ST?1:950,E='cubic-bezier(.55,.05,.3,1)';
  var a=dir>0?0:-180,b=dir>0?-180:0,mid='translateZ(46px) rotateY(-90deg)';
  var kf=[{transform:'rotateY('+a+'deg)'},{transform:mid,offset:.5},{transform:'rotateY('+b+'deg)'}];
  if(dir<0)kf=[{transform:'rotateY(-180deg)'},{transform:mid,offset:.5},{transform:'rotateY(0deg)'}];
  var o=function(el,frames){return el.animate(frames,{duration:D,easing:E,fill:'both'});};
  var up=dir>0;
  o(shF,up?[{opacity:0},{opacity:.0,offset:.1},{opacity:1}]:[{opacity:1},{opacity:0,offset:.9},{opacity:0}]);
  o(shB,up?[{opacity:1},{opacity:0,offset:.9},{opacity:0}]:[{opacity:0},{opacity:0,offset:.1},{opacity:1}]);
  o(csR,up?[{opacity:0},{opacity:.85,offset:.3},{opacity:0}]:[{opacity:0},{opacity:.85,offset:.7},{opacity:0}]);
  o(csL,up?[{opacity:0},{opacity:.85,offset:.7},{opacity:0}]:[{opacity:0},{opacity:.85,offset:.3},{opacity:0}]);
  var an=o(lf,kf);
  var done=function(){pt.innerHTML='';busy=false;};
  an.onfinish=done;an.oncancel=done;
}
function gotoTab(i,opts){
  opts=opts||{};
  var T=TABS[i];
  if(T.type==='map'){hooks.openMap&&hooks.openMap();return;}
  if(busy)return;
  var same=i===st.tab&&!opts.force;
  var from=st.tab;
  function apply(){
    st.tab=i;
    if(T.type==='page'){st.pid=T.page;}
    else if(T.type==='lands'){st.pid=opts.pid||'lands';}
    st.sp=opts.last?'last':0;
    paginate(false,opts.sec||0);
  }
  if(same&&!opts.pid&&!opts.sec){return;}
  if(!hooks.flip||opts.instant||mob()){root.classList.add('out');setTimeout(function(){apply();root.classList.remove('out');},mob()?200:0);return;}
  busy=true;root.classList.add('out');
  var d=i>from?1:(i<from?-1:1),cnt=Math.min(3,Math.max(1,Math.abs(i-from)));
  hooks.flip(d,cnt).then(function(){apply();root.classList.remove('out');busy=false;});
}
function render(){paginate(false);}
function goPage(id,sec){
  var ti=-1;TABS.forEach(function(T,k){if(T.page===id)ti=k;});
  if(ti>=0){gotoTab(ti,{sec:sec||0,force:true,instant:!!hooks.noflip});return;}
  if(LANDS.indexOf(id)>=0){gotoTab(LT(),{pid:id,sec:sec||0,force:true});}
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
var ICON={
 crown:'<path d="M4 18h16l1-10-5 4-4-7-4 7-5-4z"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
 moon:'<path d="M15 4a8.5 8.5 0 1 0 5 14A7 7 0 0 1 15 4z"/>',
 people:'<circle cx="8.5" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 19c0-4 3-6 5.5-6S14 15 14 19M14 19c0-3 1.5-5 3.5-5S21 16 21 19"/>',
 flower:'<path d="M12 3c2 3 2 5 0 7-2-2-2-4 0-7zM12 21c-2-3-2-5 0-7 2 2 2 4 0 7zM3 12c3-2 5-2 7 0-2 2-4 2-7 0zM21 12c-3 2-5 2-7 0 2-2 4-2 7 0z"/>',
 star:'<path d="M12 3l2.5 6 6.5.6-5 4.3 1.6 6.4L12 17l-5.6 3.3L8 14.2 3 9.6 9.5 9z"/>',
 flag:'<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
 paw:'<path d="M12 14c-3 0-5 2-5 4s2 2 5 2 5 0 5-2-2-4-5-4zM6 10.5a1.7 2.3 0 1 0 .01 0M10 7a1.7 2.3 0 1 0 .01 0M14 7a1.7 2.3 0 1 0 .01 0M18 10.5a1.7 2.3 0 1 0 .01 0"/>',
 gem:'<path d="M12 3l7 9-7 9-7-9z"/>'
};
function iconFor(k){
  var m={'Титулы':'crown','Возраст':'clock','Кто':'moon','Мама звала':'star','Амира зовёт':'star','Родители':'people','Отец':'people','Дочь':'people','Дом':'people','Запах':'flower','Малый дар':'star','Дар':'star','Земля':'flag','Волк':'paw','Волки':'paw'};
  var n=m[k]||'gem';
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[n]+'</svg>';
}
function laurel(){
  var out='<svg class="laurel" viewBox="0 0 100 128" aria-hidden="true"><g fill="#cda650" stroke="#6a4a1c" stroke-width=".3">',n=16,cx=50,cy=64,rx=45,ry=57;
  [-1,1].forEach(function(side){
    for(var k=0;k<n;k++){
      var th=Math.PI*(.1+.82*k/(n-1)),x=cx+side*rx*Math.sin(th),y=cy+ry*Math.cos(th);
      var tg=Math.atan2(-ry*Math.sin(th),side*rx*Math.cos(th))*180/Math.PI;
      var tilt=(k%2?1:-1)*side*32;
      out+='<ellipse cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" rx="6.4" ry="2.4" transform="rotate('+(tg+tilt).toFixed(0)+' '+x.toFixed(1)+' '+y.toFixed(1)+')"/>';
    }
  });
  return out+'<circle cx="50" cy="126" r="2.4"/></g></svg>';
}
function firstSentence(ch){
  var s=(ch.sections&&ch.sections[0])?ch.sections[0][1]:'';
  if(Array.isArray(s))s=s[0];if(s&&typeof s==='object')return '';
  s=String(s||'').replace(/✦ ?/g,'');
  var m=s.match(/^[^.!?]{12,}[.!?]/);var q=m?m[0]:s;
  return q.length>150?q.slice(0,147).replace(/\s+\S*$/,'')+'…':q;
}
function cardHTML(ch){
  var fl=(ch.facts||[]);
  var facts=fl.slice(0,5).map(function(f){return '<div><dt>'+esc(f[0])+'</dt><dd><span>'+t(f[1]).h.replace(/<span class="wm">✦<\/span> ?/g,'')+'</span></dd></div>';}).join('');
  var secs=(ch.sections||[]).map(function(s){var b=block(s[1]);return b?'<section><h4>'+esc(s[0])+'</h4>'+b+'</section>':'';}).join('');
  var rest=fl.slice(5).map(function(f){return '<section><h4>'+esc(f[0])+'</h4><p>'+t(f[1]).h+'</p></section>';}).join('');
  var q=firstSentence(ch);
  return '<div class="cflip"><div class="face front"><div class="fimg"></div><div class="pslot"></div>'+
    '<dl class="cfacts">'+facts+'</dl>'+
    (q?'<blockquote class="quote"><span>'+esc(q)+'</span></blockquote>':'')+
    '<div class="nm"><h3>'+esc(ch.name)+'</h3><p class="crole">'+esc(ch.role)+'</p><button class="readb" data-flip="1">Читать досье ›</button></div></div>'+
    '<div class="face rear"><div class="paper"><div class="backp"><h3>'+esc(ch.name)+'</h3><p class="crole">'+esc(GROUPS[ch.group]||'')+'</p><div class="bscroll">'+(secs||'<p class="muted">Подробностей пока нет.</p>')+rest+'</div><div class="cfoot"><button class="readb" data-flip="1">‹ К лицевой стороне</button></div></div></div></div></div>'+
    '<button class="ccl" aria-label="Закрыть досье">×</button>';
}
function addCard(ch,fromEl){
  var el=document.createElement('article');el.className='card t-'+ch.group;el.setAttribute('aria-label','Досье: '+ch.name);
  el.innerHTML=cardHTML(ch);
  $('.pslot',el).appendChild(imgFor('assets/img/characters/'+ch.id,ch.name,'pimg'));
  var rot=(Math.random()*5-2.5),dx=(Math.random()*24-12),dy=(Math.random()*16-8);
  var c={id:ch.id,el:el,rot:rot,dx:dx,dy:dy};
  cards.push(c);cardsBox.appendChild(el);
  cardsEl.classList.add('on');document.body.classList.add('card-open');
  sizeCards();layoutCards(true);
  $('.ccl',el).onclick=popCard;
  el.addEventListener('click',function(e){var b=e.target.closest('[data-flip]');if(b)el.classList.toggle('flipped');});
  var fin=el.style.transform,from='translate(0,0) scale(.3) rotate(-24deg)';
  try{
    var rb=cardsBox.getBoundingClientRect();
    if(fromEl&&fromEl.getBoundingClientRect){var r=fromEl.getBoundingClientRect();from='translate('+(r.left+r.width/2-rb.left-rb.width/2)+'px,'+(r.top+r.height/2-rb.top-rb.height/2)+'px) scale(.2) rotate(-22deg)';}
    else from='translate(0,'+(rb.height*.7)+'px) scale(.5) rotate(-14deg)';
  }catch(e){}
  if(el.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
    el.animate([{transform:from,opacity:0},{transform:fin,opacity:1}],{duration:800,easing:'cubic-bezier(.18,.9,.22,1)'});
  }
}
function sizeCards(){
  if(!cardsBox)return;
  var b=cardsEl.getBoundingClientRect(),w,h,vw=window.innerWidth,vh=window.innerHeight;
  if(mob()){h=Math.min(vh*.9,vw*.96/.75);w=h*.75;}
  else{h=Math.min(vh*.9,880);w=Math.min(h*.75,vw*.8);h=w/.75;}
  cardsBox.style.setProperty('--cw',w+'px');cardsBox.style.setProperty('--ch',h+'px');
}
function layoutCards(){
  var n=cards.length;
  cards.forEach(function(c,i){
    var d=n-1-i;
    c.el.style.transform='translate('+(c.dx-d*24)+'px,'+(c.dy-d*16)+'px) rotate('+(c.rot-d*1.6)+'deg) scale('+(1-d*.035)+')';
    c.el.style.filter='drop-shadow(0 18px 28px rgba(0,0,0,.65)) brightness('+(1-d*.16)+')';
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
  if(b.hasAttribute('data-land')){gotoTab(LT(),{pid:b.getAttribute('data-land'),force:true});return;}
  if(b.hasAttribute('data-back')){gotoTab(LT(),{pid:'lands',force:true,instant:true});return;}
  if(b.hasAttribute('data-map')){hooks.openMap&&hooks.openMap();return;}
  if(b.hasAttribute('data-jump')){var j=+b.getAttribute('data-jump');if(j>0)paginate(false,j);else{st.sp=0;paginate(false);}return;}
  if(b.hasAttribute('data-top')){st.sp=0;paginate(false);return;}
  if(b.hasAttribute('data-g')){st.grp=b.getAttribute('data-g');st.sp=0;paginate(false);return;}
  if(b.hasAttribute('data-c')){openChar(b.getAttribute('data-c'),b);return;}
  if(b.id==='adB'){st.adult=!st.adult;paginate(true);return;}
}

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


window.Reader={mount:mount,render:render,relayout:function(){if(root&&root.classList.contains('on')){var sp=st.sp;paginate(true);}},goPage:goPage,openChar:openChar,openSearch:openSearch,closeSearch:closeSearch,searchOpen:searchOpen,clearCards:clearCards,sizeCards:sizeCards,hasCards:function(){return cards.length>0;},popCard:popCard,TABS:TABS,state:st,gotoTab:gotoTab,turn:turn};
})();
