/* Оформление и «живость» сайта: скины, частицы, параллакс, раскрытие панелей, появление блоков */
(function(){
var SKINS=[["night","Ночь Кровавой Луны","#a3232a"],["parch","Пергамент и звёзды","#c9a35f"],["dawn","Светлое королевство","#f3ecde"]];
var body=document.body,theme='';
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- скины ---------- */
function setSkin(k,save){
  if(!SKINS.some(function(s){return s[0]===k;}))k='night';
  body.setAttribute('data-skin',k);
  Array.prototype.forEach.call(document.querySelectorAll('#skinpick button'),function(b){b.classList.toggle('on',b.getAttribute('data-k')===k);b.setAttribute('aria-pressed',b.getAttribute('data-k')===k);});
  if(save){try{localStorage.setItem('kl-skin',k);}catch(e){}}
  setupParticles();
}
var pick=document.getElementById('skinpick');
SKINS.forEach(function(s){
  var b=document.createElement('button');b.type='button';b.setAttribute('data-k',s[0]);b.title=s[1];
  b.innerHTML='<i style="background:'+s[2]+'"></i><span>'+s[1]+'</span>';
  b.onclick=function(){setSkin(s[0],true);};pick.appendChild(b);
});

/* ---------- частицы ---------- */
var cv=document.getElementById('fx'),cx=cv.getContext('2d'),W=0,H=0,P=[],cfg=null,raf=0;
function size(){var d=Math.min(window.devicePixelRatio||1,2);W=cv.width=innerWidth*d;H=cv.height=innerHeight*d;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';cv.d=d;}
function kind(){
  var sk=body.getAttribute('data-skin');
  if(sk==='dawn')return {n:34,c:'255,255,255',c2:'214,176,94',vy:[.12,.4],vx:[-.15,.15],r:[1.5,4],a:[.35,.85],glow:1,drift:1,rise:false};
  if(sk==='parch')return {n:46,c:'240,200,120',c2:'255,235,190',vy:[-.35,-.1],vx:[-.1,.1],r:[.8,2.2],a:[.25,.8],glow:1,drift:1,rise:true};
  if(theme==='sever')return {n:110,c:'235,246,255',c2:'200,230,250',vy:[.5,1.4],vx:[-.35,.15],r:[1,3.2],a:[.4,.9],glow:0,drift:1,rise:false};
  if(theme==='vostok')return {n:50,c:'190,240,200',c2:'230,250,180',vy:[-.25,-.05],vx:[-.2,.2],r:[1,2.6],a:[.25,.85],glow:1,drift:1,rise:true};
  return {n:70,c:'255,150,70',c2:'255,210,120',vy:[-.9,-.25],vx:[-.25,.25],r:[.8,2.4],a:[.3,.95],glow:1,drift:1,rise:true};
}
function rnd(a,b){return a+Math.random()*(b-a);}
function make(first){
  var p={x:rnd(0,W),y:cfg.rise?(first?rnd(0,H):H+10):(first?rnd(0,H):-10),r:rnd(cfg.r[0],cfg.r[1])*cv.d,a:rnd(cfg.a[0],cfg.a[1]),vy:rnd(cfg.vy[0],cfg.vy[1])*cv.d,vx:rnd(cfg.vx[0],cfg.vx[1])*cv.d,ph:rnd(0,6.28),col:Math.random()<.5?cfg.c:cfg.c2};
  return p;
}
function setupParticles(){
  cfg=kind();size();P=[];var n=Math.round(cfg.n*Math.min(1,innerWidth/1200+.35));for(var i=0;i<n;i++)P.push(make(true));
  cancelAnimationFrame(raf);
  if(reduce){draw();return;}
  loop();
}
function draw(){
  cx.clearRect(0,0,W,H);
  for(var i=0;i<P.length;i++){var p=P[i];
    var tw=cfg.glow?.65+.35*Math.sin(p.ph):1;
    if(cfg.glow){var g=cx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*4);g.addColorStop(0,'rgba('+p.col+','+(p.a*tw)+')');g.addColorStop(1,'rgba('+p.col+',0)');cx.fillStyle=g;cx.beginPath();cx.arc(p.x,p.y,p.r*4,0,6.283);cx.fill();}
    else{cx.fillStyle='rgba('+p.col+','+p.a+')';cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.283);cx.fill();}
  }
}
function loop(){
  for(var i=0;i<P.length;i++){var p=P[i];p.ph+=.03;p.x+=p.vx+Math.sin(p.ph*.7)*.3*cv.d;p.y+=p.vy;
    if(p.y>H+12||p.y<-12||p.x<-12||p.x>W+12){P[i]=make(false);}}
  draw();raf=requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange',function(){if(document.hidden)cancelAnimationFrame(raf);else if(!reduce){cancelAnimationFrame(raf);loop();}});
var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(setupParticles,200);});

/* ---------- параллакс героя и наклон карточек ---------- */
document.addEventListener('pointermove',function(e){
  if(reduce||e.pointerType!=='mouse')return;
  var hero=document.querySelector('.hero');
  if(hero){var x=(e.clientX/innerWidth-.5)*2,y=(e.clientY/innerHeight-.5)*2;hero.style.setProperty('--px',x.toFixed(3));hero.style.setProperty('--py',y.toFixed(3));}
  var c=e.target.closest&&e.target.closest('.card .ph, .char .ph');
  if(c){var r=c.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;c.style.transform='perspective(700px) rotateY('+(dx*10)+'deg) rotateX('+(-dy*10)+'deg) translateY(-4px)';}
});
document.addEventListener('pointerout',function(e){var c=e.target.closest&&e.target.closest('.card .ph, .char .ph');if(c)c.style.transform='';});
addEventListener('scroll',function(){var s=Math.min(scrollY,900);var h=document.querySelector('.hero');if(h&&!reduce)h.style.setProperty('--sy',s);},{passive:true});

/* ---------- панели земель ---------- */
document.addEventListener('pointerenter',function(e){
  if(e.pointerType!=='mouse'||!e.target.classList||!e.target.classList.contains('pn'))return;act(e.target);
},true);
document.addEventListener('click',function(e){
  var pn=e.target.closest&&e.target.closest('.pn');if(!pn)return;
  if(!pn.classList.contains('act')){e.preventDefault();act(pn);}
});
function act(pn){Array.prototype.forEach.call(pn.parentNode.children,function(c){c.classList.toggle('act',c===pn);});}

/* ---------- появление блоков ---------- */
var pend=[],tk=false;
function check(){tk=false;var h=innerHeight*.94;pend=pend.filter(function(el){var r=el.getBoundingClientRect();if(r.top<h){el.classList.add('vis');return false;}return true;});}
function sched(){if(!tk){tk=true;setTimeout(check,30);}}
addEventListener('scroll',sched,{passive:true});addEventListener('resize',sched);
window.FX={after:function(th){
  var nt=th||'';if(nt!==theme){theme=nt;setupParticles();}
  var sel='.rv,.orn,.card,.gi,.prose h2,.toc a,.mapframe,.char .facts';
  pend=[];
  Array.prototype.forEach.call(document.querySelectorAll(sel),function(el,i){
    if(reduce){el.classList.add('vis');return;}
    el.classList.add('rv');el.style.transitionDelay=Math.min((i%8)*45,300)+'ms';pend.push(el);
  });
  check();setTimeout(sched,120);setTimeout(sched,700);setTimeout(sched,1500);
}};
if(/static/.test(location.search))body.classList.add('static');
var sv=null;try{sv=localStorage.getItem('kl-skin');}catch(e){}
var q=(location.search.match(/skin=(\w+)/)||[])[1];
setSkin(q||sv||'night',false);
})();
