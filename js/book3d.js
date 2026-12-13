import * as THREE from './vendor/three.module.min.js';

const $=(s,r)=>(r||document).querySelector(s);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

/* размеры мира (условные единицы) */
const W=3.4,H=3.6,CT=.07,PT=.5,BY=.1;
const MW=4.4,MH=MW*2544/3792,PW=MW/4;
const FOV=40,TANH=Math.tan(FOV*Math.PI/360);
const qs=new URLSearchParams(location.search);
const STATIC=qs.has('static');

/* ---------- запуск и запасной вариант ---------- */
let renderer;
try{
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});
  if(!renderer.getContext())throw new Error('no gl');
}catch(e){location.replace('atlas.html');throw e;}
if(qs.has('lite')){location.replace('atlas.html');}

const gl=$('#gl');
renderer.domElement.id='gl';gl.replaceWith(renderer.domElement);
const canvas=renderer.domElement;
renderer.setClearColor(0x0b0705,1);
let DPR=Math.min(window.devicePixelRatio||1,matchMedia('(max-width:900px)').matches?1.75:2);
renderer.setPixelRatio(DPR);

const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0x0b0705,15,34);
const camera=new THREE.PerspectiveCamera(FOV,1,.1,80);
const camFinal=new THREE.PerspectiveCamera(FOV,1,.1,80);
camera.up.set(0,1,0);camFinal.up.set(0,1,0);

/* ---------- загрузка картинок ---------- */
const loader=new THREE.TextureLoader();
const loadImg=src=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src;});
function tex(img,opts){const t=new THREE.Texture(img);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;if(opts)Object.assign(t,opts);return t;}
function cnv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}

/* ---------- сборка сцены ---------- */
let book,coverPivot,blockG,leftStack,spineG,flipLayer,shadowBook,shadowMap;
let mapG,mapPanels=[],mapLabelMat,seal,mapHit,bookHit,tabMeshes=[],tabsG,ribbons=[],runeG,hoverTab=-1;
let dust,candle;
let pageTexA,pageTexL;

async function build(){
  const [imgCover,imgTable,imgParch,imgMap,imgPR,imgPL]=await Promise.all([
    loadImg('assets/img/book/cover.jpg'),loadImg('assets/img/book/table.jpg'),loadImg('assets/img/parchment.jpg'),loadImg('assets/img/map/world-map-small.jpg'),loadImg('assets/img/book/page-r.jpg'),loadImg('assets/img/book/page-l.jpg')]);
  try{await Promise.race([Promise.all([document.fonts.load('700 120px CormorantUC','Снег в пустыне'),document.fonts.load('700 120px CormorantD','Карта мира'),document.fonts.load('40px "Alegreya SC"','Карта')]),new Promise(r=>setTimeout(r,2500))]);}catch(e){}

  /* стол */
  const tw=40,th=tw*imgTable.height/imgTable.width;
  const table=new THREE.Mesh(new THREE.PlaneGeometry(tw,th),new THREE.MeshBasicMaterial({map:tex(imgTable),color:0xf2e4d0}));
  table.rotation.x=-Math.PI/2;scene.add(table);

  /* свет */
  scene.add(new THREE.HemisphereLight(0xffe0b0,0x150b06,1.15));
  candle=new THREE.PointLight(0xffb866,60,0,2);candle.position.set(-2.6,4.2,1.4);scene.add(candle);
  const key=new THREE.DirectionalLight(0xfff0d8,.9);key.position.set(2,6,4);scene.add(key);

  /* страницы: пергамент с тенью у корешка */
  function pageTex(mirror){
    const CW=1536,CH=1620,c=cnv(CW,CH),x=c.getContext('2d');
    x.drawImage(imgParch,imgParch.width*.04,imgParch.height*.04,imgParch.width*.92,imgParch.height*.92,0,0,CW,CH);
    x.fillStyle='rgba(120,84,40,.08)';x.fillRect(0,0,CW,CH);
    const v=x.createRadialGradient(CW/2,CH/2,CW*.3,CW/2,CH/2,CW*.78);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(70,40,14,.34)');x.fillStyle=v;x.fillRect(0,0,CW,CH);
    /* золотисто-коричневая рамка с уголками; у корешка линий нет */
    const gx=mirror?CW:0,ox=mirror?0:CW;
    function line(x1,y1,x2,y2,lw,a){x.strokeStyle='rgba(120,78,30,'+a+')';x.lineWidth=lw;x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke();}
    [[.040,3,.6],[.052,1.4,.45]].forEach(([f,lw,a])=>{
      const L=CW*f,T=CH*f,R=CW-CW*f,B=CH-CH*f;
      const xo=mirror?L:R, xg=mirror?CW:0;
      line(xg,T,xo,T,lw,a);line(xg,B,xo,B,lw,a);line(xo,T,xo,B,lw,a);
    });
    const dirx=mirror?1:-1; /* внутрь страницы от внешнего края */
    [[CH*.040],[CH-CH*.040]].forEach(([yy],k)=>{
      const xx=mirror?CW*.040:CW-CW*.040,dy=k?-1:1;
      x.strokeStyle='rgba(120,78,30,.6)';x.lineWidth=2;
      x.beginPath();x.arc(xx,yy,CW*.028,0,Math.PI*2);x.stroke();
      x.beginPath();x.arc(xx-(mirror?-1:1)*CW*.0,yy,3,0,6.3);x.fillStyle='rgba(120,78,30,.7)';x.fill();
      x.beginPath();x.moveTo(xx,yy+dy*CW*.028);x.quadraticCurveTo(xx-dirx*CW*.0,yy+dy*CW*.09,xx+(mirror?1:-1)*0+dirx*-CW*.0,yy+dy*CW*.1);x.stroke();
    });
    const g=x.createLinearGradient(gx,0,mirror?CW-CW*.2:CW*.2,0);g.addColorStop(0,'rgba(40,22,8,.55)');g.addColorStop(1,'rgba(40,22,8,0)');x.fillStyle=g;x.fillRect(0,0,CW,CH);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
  }
  pageTexA=tex(imgPR);pageTexL=tex(imgPL);pageTexA.anisotropy=8;pageTexL.anisotropy=8;
  const pageTop=new THREE.MeshBasicMaterial({map:pageTexA});
  const pageTopL=new THREE.MeshBasicMaterial({map:pageTexL});
  /* обрез страниц */
  const eg=cnv(64,256),ex=eg.getContext('2d');ex.fillStyle='#e6d5ae';ex.fillRect(0,0,64,256);
  for(let i=0;i<256;i+=3){ex.fillStyle='rgba(120,90,50,'+(.1+Math.random()*.2)+')';ex.fillRect(0,i,64,1);}
  const edgeTex=new THREE.CanvasTexture(eg);edgeTex.colorSpace=THREE.SRGBColorSpace;
  const pageEdge=new THREE.MeshStandardMaterial({map:edgeTex,roughness:.9});

  /* обложка с названием */
  const cc=cnv(1024,1088),cx=cc.getContext('2d');
  cx.drawImage(imgCover,0,0,1024,1088);
  function gold(txt,size,y,font){
    cx.font='700 '+size+'px '+font;cx.textAlign='center';cx.textBaseline='middle';
    cx.fillStyle='rgba(0,0,0,.55)';cx.fillText(txt,516+2,y+3);
    const g=cx.createLinearGradient(0,y-size/2,0,y+size/2);g.addColorStop(0,'#f6dd96');g.addColorStop(.5,'#d9a944');g.addColorStop(1,'#8f6420');
    cx.fillStyle=g;cx.fillText(txt,516,y);
  }
  gold('Снег',185,440,'CormorantUC');
  gold('в пустыне',108,580,'CormorantUC');
  const coverTex=new THREE.CanvasTexture(cc);coverTex.colorSpace=THREE.SRGBColorSpace;coverTex.anisotropy=8;

  const leather=new THREE.MeshStandardMaterial({color:0x141d36,roughness:.7,metalness:.05});
  const coverTop=new THREE.MeshStandardMaterial({map:coverTex,roughness:.5,metalness:.15,emissive:0xffffff,emissiveMap:coverTex,emissiveIntensity:.55});
  const endpaper=new THREE.MeshStandardMaterial({color:0x6d5636,roughness:.9});

  book=new THREE.Group();book.position.y=BY;scene.add(book);
  /* задняя крышка */
  const back=new THREE.Mesh(new THREE.BoxGeometry(W,CT,H),[leather,leather,leather,leather,leather,leather]);back.position.y=CT/2;book.add(back);
  /* блок страниц */
  blockG=new THREE.Group();blockG.position.y=CT;book.add(blockG);
  const block=new THREE.Mesh(new THREE.BoxGeometry(W-.08,PT,H-.1),[pageEdge,pageEdge,pageTop,pageEdge,pageEdge,pageEdge]);block.position.y=PT/2;blockG.add(block);
  /* передняя крышка на шарнире */
  coverPivot=new THREE.Group();coverPivot.position.set(-W/2,CT+PT,0);book.add(coverPivot);
  const cover=new THREE.Mesh(new THREE.BoxGeometry(W,CT,H),[leather,leather,coverTop,endpaper,leather,leather]);cover.position.set(W/2,CT/2,0);coverPivot.add(cover);
  /* левая стопка страниц (едет вместе с крышкой) */
  leftStack=new THREE.Mesh(new THREE.BoxGeometry(W-.08,PT/2,H-.1),[pageEdge,pageEdge,pageEdge,pageTopL,pageEdge,pageEdge]);
  leftStack.position.set(W/2,0,0);coverPivot.add(leftStack);
  /* корешок */
  spineG=new THREE.Group();spineG.position.set(-W/2-.03,0,0);book.add(spineG);
  const spine=new THREE.Mesh(new THREE.BoxGeometry(.12,1,H),leather);spine.position.y=.5;spineG.add(spine);
  const bandM=new THREE.MeshStandardMaterial({color:0xc79a3e,roughness:.4,metalness:.5});
  [-1.2,-.4,.4,1.2].forEach(z=>{const b=new THREE.Mesh(new THREE.BoxGeometry(.14,1.002,.07),bandM);b.position.set(0,.5,z);spineG.add(b);});
  /* слой для перелистываемых страниц */
  flipLayer=new THREE.Group();book.add(flipLayer);
  /* невидимая коробка для клика */
  bookHit=new THREE.Mesh(new THREE.BoxGeometry(W,.7,H),new THREE.MeshBasicMaterial({visible:false}));bookHit.position.y=.3;book.add(bookHit);

  /* тень под книгой */
  function blob(w,h,a){const c=cnv(256,256),x=c.getContext('2d');const g=x.createRadialGradient(128,128,40,128,128,128);g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(.6,'rgba(0,0,0,'+a*.55+')');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,256,256);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.004;scene.add(m);return m;}
  shadowBook=blob(W*1.7,H*1.6,.75);
  shadowMap=blob(PW*2.4,MH*1.5,.55);

  /* ---------- карта ---------- */
  mapG=new THREE.Group();scene.add(mapG);
  const backMat=new THREE.MeshBasicMaterial({color:0xcdb98f,side:THREE.FrontSide});
  let parent=mapG;
  for(let k=0;k<4;k++){
    const piv=new THREE.Group();piv.position.x=k?PW:0;parent.add(piv);
    const mt=tex(imgMap);mt.repeat.set(.25,1);mt.offset.set(k*.25,0);
    const top=new THREE.Mesh(new THREE.PlaneGeometry(PW,MH),new THREE.MeshBasicMaterial({map:mt,color:0xe6dcc6}));top.rotation.x=-Math.PI/2;top.position.set(PW/2,.003,0);piv.add(top);
    const bk=new THREE.Mesh(new THREE.PlaneGeometry(PW,MH),backMat);bk.rotation.x=Math.PI/2;bk.position.set(PW/2,-.003,0);piv.add(bk);
    mapPanels.push(piv);parent=piv;
  }
  /* ярлык на сложенной карте */
  const lc=cnv(512,1400),lx=lc.getContext('2d');
  lx.drawImage(imgParch,0,0,imgParch.width,imgParch.height,0,0,512,1400);
  lx.fillStyle='rgba(90,60,25,.18)';lx.fillRect(0,0,512,1400);
  lx.strokeStyle='#6b4a1e';lx.lineWidth=7;lx.strokeRect(26,26,460,1348);lx.lineWidth=2;lx.strokeRect(44,44,424,1312);
  lx.save();lx.translate(256,700);lx.rotate(-Math.PI/2);lx.fillStyle='#3a2810';lx.textAlign='center';lx.textBaseline='middle';
  lx.font='700 190px CormorantD';lx.fillText('Карта мира',0,-30);lx.font='56px "Alegreya SC", Georgia, serif';lx.fillStyle='#6b4a1e';lx.fillText('нажмите, чтобы развернуть',0,120);lx.restore();
  const lt=new THREE.CanvasTexture(lc);lt.colorSpace=THREE.SRGBColorSpace;lt.anisotropy=4;
  mapLabelMat=new THREE.MeshBasicMaterial({map:lt,transparent:true,color:0xf0e4cc});
  const label=new THREE.Mesh(new THREE.PlaneGeometry(PW*.96,MH*.97),mapLabelMat);label.rotation.x=-Math.PI/2;label.position.set(PW/2,.01,0);mapPanels[0].add(label);
  /* сургучная печать */
  const sealM=new THREE.MeshStandardMaterial({color:0x8a1a22,roughness:.35,metalness:.1});
  seal=new THREE.Group();
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(.2,.22,.05,28),sealM);disc.position.y=.03;seal.add(disc);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.17,.018,8,28),sealM);ring.rotation.x=Math.PI/2;ring.position.y=.058;seal.add(ring);
  const moon=new THREE.Mesh(new THREE.TorusGeometry(.08,.02,8,20,Math.PI*1.4),new THREE.MeshStandardMaterial({color:0x5e1016,roughness:.5}));moon.rotation.x=Math.PI/2;moon.rotation.z=.6;moon.position.y=.06;seal.add(moon);
  seal.position.set(PW/2,.1,.9);mapG.add(seal);
  mapHit=new THREE.Mesh(new THREE.BoxGeometry(PW,.2,MH),new THREE.MeshBasicMaterial({visible:false}));mapHit.position.set(PW/2,.08,0);mapG.add(mapHit);

  /* ---------- закладки-язычки, торчащие из страниц ---------- */
  tabMeshes=[];tabsG=new THREE.Group();book.add(tabsG);
  const TL=.66,TWD=.3,TH=.026,nT=Reader.TABS.length;
  Reader.TABS.forEach((T,i)=>{
    const c=cnv(320,120),x=c.getContext('2d');
    x.fillStyle=T.c;x.fillRect(0,0,320,120);
    const lg=x.createLinearGradient(0,0,0,120);lg.addColorStop(0,'rgba(255,255,255,.28)');lg.addColorStop(.45,'rgba(255,255,255,0)');lg.addColorStop(1,'rgba(0,0,0,.38)');x.fillStyle=lg;x.fillRect(0,0,320,120);
    for(let k=0;k<500;k++){x.fillStyle='rgba(0,0,0,'+Math.random()*.06+')';x.fillRect(Math.random()*320,Math.random()*120,2,2);}
    x.strokeStyle='#e8c97c';x.lineWidth=3;x.strokeRect(9,9,302,102);x.lineWidth=1;x.strokeRect(15,15,290,90);
    x.font='500 50px "Alegreya SC", Georgia, serif';x.textAlign='center';x.textBaseline='middle';
    x.fillStyle='rgba(0,0,0,.55)';x.fillText(T.short,162,64);x.fillStyle='#f8ebc8';x.fillText(T.short,160,61);
    const tt=new THREE.CanvasTexture(c);tt.colorSpace=THREE.SRGBColorSpace;tt.anisotropy=8;
    const side=new THREE.MeshStandardMaterial({color:T.c,roughness:.6});
    const top=new THREE.MeshStandardMaterial({map:tt,roughness:.55,emissive:0xffffff,emissiveMap:tt,emissiveIntensity:.3});
    const m=new THREE.Mesh(new THREE.BoxGeometry(TL,TH,TWD),[side,side,top,side,side,side]);
    m.userData={i,bx:W/2-.04-.14+TL/2,by:CT+PT*.3,z:-H/2+.36+i*(H-.72)/(nT-1),ext:0,lift:0};
    m.position.set(m.userData.bx,m.userData.by,m.userData.z);
    tabsG.add(m);tabMeshes.push(m);
  });
  /* шёлковые ленты-закладки */
  ribbons=[];
  function ribbon(color,bx){
    const z0=-H/2+.1,z1=H/2+.62,len=z1-z0,seg=28;
    const geo=new THREE.PlaneGeometry(.08,len,1,seg);geo.rotateX(-Math.PI/2);
    const top=CT+PT*.5+.005,a=geo.attributes.position;
    for(let j=0;j<a.count;j++){
      const z=a.getZ(j)+len/2+z0; /* мировая z в координатах книги */
      let y=top;if(z>H/2-.12){const d=z-(H/2-.12);y=top-Math.min(d*d*3.4,top-BY*0-.03);}
      a.setY(j,y);a.setZ(j,z);
      if(a.getZ(j)>=z1-1e-3)a.setX(j,0);
    }
    geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.28,metalness:.1,side:THREE.DoubleSide,emissive:color,emissiveIntensity:.12}));
    m.position.x=bx;m.visible=false;book.add(m);ribbons.push(m);
  }
  ribbon(0x8f1d2a,-W/2+.11);ribbon(0x1d3a6a,-W/2-.12);
  /* магическое кольцо рун на столе */
  const rc=cnv(1024,1024),rg=rc.getContext('2d');
  rg.translate(512,512);rg.strokeStyle='rgba(255,214,140,.95)';rg.fillStyle='rgba(255,214,140,.95)';
  [[486,3],[474,1.3],[392,1.6],[384,3],[300,1.2]].forEach(([r,lw])=>{rg.lineWidth=lw;rg.beginPath();rg.arc(0,0,r,0,7);rg.stroke();});
  let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<60;i++){rg.save();rg.rotate(i*Math.PI/30);rg.lineWidth=i%5===0?3:1.4;rg.beginPath();rg.moveTo(0,-474);rg.lineTo(0,-(i%5===0?452:462));rg.stroke();rg.restore();}
  for(let i=0;i<24;i++){
    rg.save();rg.rotate(i*Math.PI/12);rg.translate(0,-428);rg.lineWidth=2.2;rg.lineCap='round';rg.lineJoin='round';
    rg.beginPath();let px=0,py=-16;rg.moveTo(px,py);const n=3+Math.floor(rnd()*3);
    for(let k=0;k<n;k++){px=(rnd()-.5)*26;py=-16+(k+1)*(32/n);rg.lineTo(px,py);}
    rg.stroke();if(rnd()>.5){rg.beginPath();rg.moveTo(-9,-4+rnd()*8);rg.lineTo(10,-4+rnd()*8);rg.stroke();}
    rg.restore();
  }
  rg.lineWidth=1.4;for(let i=0;i<12;i++){rg.save();rg.rotate(i*Math.PI/6);rg.beginPath();rg.moveTo(0,-300);rg.lineTo(0,-392);rg.stroke();rg.beginPath();rg.arc(0,-346,10,0,7);rg.stroke();rg.restore();}
  runeG=new THREE.Group();runeG.position.y=.009;scene.add(runeG);
  const runeM=new THREE.Mesh(new THREE.PlaneGeometry(11,11),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(rc),transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending}));
  runeM.rotation.x=-Math.PI/2;runeG.add(runeM);runeG.userData.m=runeM;

  /* пылинки */
  const N=mobileLite()?60:130,pos=new Float32Array(N*3);
  for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*14;pos[i*3+1]=.3+Math.random()*5;pos[i*3+2]=(Math.random()-.5)*10;}
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const sc=cnv(32,32),sx=sc.getContext('2d'),sg=sx.createRadialGradient(16,16,0,16,16,16);sg.addColorStop(0,'rgba(255,220,160,1)');sg.addColorStop(1,'rgba(255,200,120,0)');sx.fillStyle=sg;sx.fillRect(0,0,32,32);
  dust=new THREE.Points(dg,new THREE.PointsMaterial({map:new THREE.CanvasTexture(sc),size:.09,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));
  dust.userData.base=pos.slice();scene.add(dust);
}
function mobileLite(){return matchMedia('(max-width:900px)').matches;}

/* ---------- перелистывание ---------- */
const flips=[];
function startFlip(dir,delay,done){
  const w=W-.1,seg=16;
  const geo=new THREE.PlaneGeometry(w,H-.1,seg,1);geo.rotateX(-Math.PI/2);geo.translate(w/2,0,0);
  const base=geo.attributes.position.array.slice();
  const m1=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:pageTexA,side:THREE.FrontSide}));
  const m2=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:pageTexA,color:0xeee6d6,side:THREE.BackSide}));
  const g=new THREE.Group();g.add(m1,m2);g.visible=false;flipLayer.add(g);
  flips.push({g,geo,base,dir,t0:performance.now()+delay,dur:STATIC?10:900,done,w});
}
function updateFlips(now){
  for(let i=flips.length-1;i>=0;i--){
    const f=flips[i];let p=(now-f.t0)/f.dur;
    if(p<0){continue;}
    f.g.visible=true;
    p=clamp(p,0,1);const e=ease(p),t=f.dir>0?e:1-e,th=Math.PI*t;
    const top=CT+PT*.5+.006+i*.002;
    f.g.position.set(-W/2+.05,top,0);
    const a=f.geo.attributes.position,b=f.base,bend=.28*Math.sin(Math.PI*t);
    for(let j=0;j<a.count;j++){
      const x=b[j*3],u=x/f.w,y=bend*Math.sin(Math.PI*u)*.9*u;
      const c=Math.cos(th),s=Math.sin(th);
      a.array[j*3]=x*c-y*s;a.array[j*3+1]=x*s+y*c;a.array[j*3+2]=b[j*3+2];
    }
    a.needsUpdate=true;
    if(p>=1){flipLayer.remove(f.g);f.geo.dispose();flips.splice(i,1);f.done&&f.done();}
  }
}
function flip(dir,count){
  return new Promise(res=>{
    if(S.mode!=='reading'){res();return;}
    count=count||1;let left=count;
    for(let i=0;i<count;i++)startFlip(dir,i*(STATIC?0:170),()=>{if(--left===0)setTimeout(res,60);});
  });
}

/* ---------- состояние ---------- */
const S={mode:'intro',map:0,mapT:0,P:0,Pt:0,ready:false};
const spacer=$('#spacer');
let aspect=1,VW=1,VH=1,isMob=false;

function scrollMax(){return Math.max(1,spacer.offsetHeight-innerHeight);}
function readTarget(){if(S.manual)return;S.Pt=S.mode==='intro'?clamp(scrollY/scrollMax(),0,1):S.Pt;}

/* позиции камеры */
function zf(){return aspect<1?Math.pow(1/aspect,.72):1;}
function fitDist(hw,hh,m){return Math.max(hh/(m*TANH),hw/(m*TANH*aspect));}
function bookCam(P,out){
  const z=zf();
  const dBook=fitDist(W+.4,H/2,.9)+.55;
  const A={o:new THREE.Vector3(0,7.4*z,6.6*z),t:new THREE.Vector3(0,0,-.5)};
  const B={o:new THREE.Vector3(0,5.8*z,3.8*z),t:new THREE.Vector3(.2,0,-.3)};
  const C={o:new THREE.Vector3(.3,dBook,.06),t:new THREE.Vector3(.3,.3,0)};
  const a=sstep(0,.5,P),b=sstep(.42,1,P);
  const o=A.o.clone().lerp(B.o,a).lerp(C.o,b),t=A.t.clone().lerp(B.t,a).lerp(C.t,b);
  out.o=o;out.t=t;
}
function mapCam(out){
  const d=fitDist(MW/2,MH/2,.9)+.3;
  out.o=new THREE.Vector3(0,d,.3);out.t=new THREE.Vector3(0,0,0);
}
function placeFinalCam(){
  const o={};bookCam(1,o);camFinal.aspect=aspect;camFinal.updateProjectionMatrix();camFinal.position.copy(o.o);camFinal.lookAt(o.t);camFinal.updateMatrixWorld(true);
}
function project(cam,x,y,z){const v=new THREE.Vector3(x,y,z).project(cam);return {x:(v.x+1)/2*VW,y:(1-v.y)/2*VH};}
function layoutReader(){
  const reader=$('#reader'),cards=$('#cards'),mv=$('#mapview');
  if(isMob){['left','top','width','height'].forEach(k=>{reader.style[k]='';cards.style[k]='';mv.style[k]='';});window.Reader&&Reader.sizeCards();window.Reader&&Reader.relayout&&Reader.relayout();return;}
  placeFinalCam();
  const y=BY+CT+PT*.5;
  const a=project(camFinal,-W+.02,y,-H/2+.05),b=project(camFinal,W-.02,y,H/2-.05);
  const x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y),w=Math.abs(b.x-a.x),h=Math.abs(b.y-a.y);
  [reader,cards].forEach(el=>{el.style.left=x0+'px';el.style.top=y0+'px';el.style.width=w+'px';el.style.height=h+'px';});
  reader.style.setProperty('--u',clamp(w/2/640,.62,1.25).toFixed(3));
  /* вид карты */
  const o={};mapCam(o);const c2=camFinal.clone();c2.position.copy(o.o);c2.lookAt(o.t);c2.updateMatrixWorld(true);c2.updateProjectionMatrix();
  const m1=project(c2,-MW/2,0,-MH/2),m2=project(c2,MW/2,0,MH/2);
  mv.style.left=Math.min(m1.x,m2.x)+'px';mv.style.top=Math.min(m1.y,m2.y)+'px';mv.style.width=Math.abs(m2.x-m1.x)+'px';mv.style.height=Math.abs(m2.y-m1.y)+'px';
  window.Reader&&Reader.sizeCards();window.Reader&&Reader.relayout&&Reader.relayout();
}
function resize(){
  VW=innerWidth;VH=innerHeight;aspect=VW/VH;
  isMob=VW<820||VH<520;document.body.classList.toggle('mob',isMob);
  renderer.setSize(VW,VH,false);canvas.style.width=VW+'px';canvas.style.height=VH+'px';
  camera.aspect=aspect;camera.updateProjectionMatrix();
  layoutReader();
}
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(resize,120);});
addEventListener('orientationchange',()=>setTimeout(resize,300));

/* ---------- кадр ---------- */
const clock={last:performance.now()};
const cam1={},cam2={};
function frame(now){
  const dt=Math.min(.1,(now-clock.last)/1000);clock.last=now;
  readTarget();
  if(STATIC){S.P=S.Pt;S.map=S.mapT;}
  else{
    S.P+=(S.Pt-S.P)*(1-Math.exp(-dt*5.5));if(Math.abs(S.Pt-S.P)<.0004)S.P=S.Pt;
    S.map+=clamp(S.mapT-S.map,-dt*.75,dt*.75);
  }
  const P=S.P,oe=sstep(.45,.88,P),em=ease(clamp(S.map,0,1));

  /* книга */
  const bt=performance.now()/1000;
  const idle=(1-sstep(0,.5,P))*(Math.sin(bt*.6)*.012);
  book.rotation.y=lerp(-.2,0,sstep(0,.5,P))+idle;
  book.position.x=oe*W/2-em*12;
  book.position.y=BY+Math.sin(bt*.9)*.004*(1-oe);
  coverPivot.rotation.z=Math.PI*oe;
  coverPivot.position.y=CT+PT*(1-sstep(.15,1,oe));
  blockG.scale.y=1-.5*oe;
  leftStack.scale.y=Math.max(.001,oe);leftStack.position.y=-PT/4*oe;
  const sh=CT*2+PT-(CT+PT*.5)*sstep(.1,1,oe)+CT*0;
  const spH=CT+PT*(1-.5*oe)+CT*(1-sstep(.2,.9,oe));
  spineG.scale.y=spH;spineG.children.forEach((c,i)=>{c.position.y=.5;});
  spineG.visible=oe<.55;
  /* закладки и ленты */
  const slide=sstep(.8,1,oe),act=window.Reader?Reader.state.tab:0;
  tabMeshes.forEach((m,i)=>{const u=m.userData,te=(i===act?.13:0)+(i===hoverTab?.07:0);u.ext+=(te-u.ext)*Math.min(1,dt*10);u.lift+=((i===hoverTab?.012:0)-u.lift)*Math.min(1,dt*10);m.position.set(u.bx+u.ext-(1-slide)*.8,u.by+u.lift,u.z);m.visible=oe>.7&&S.mode!=='map';});
  ribbons.forEach(r=>{r.visible=oe>.92;});
  runeG.rotation.y+=dt*.04;runeG.userData.m.material.opacity=(.3+Math.sin(bt*.8)*.06)*(1-sstep(.25,.75,P))*(1-em);
  shadowBook.position.x=book.position.x;shadowBook.scale.set(1+oe*.9,1,1);

  /* карта */
  const k=sstep(.3,1,em);
  const fx=lerp(1.5,-MW/2,k),fz=lerp(1.55,0,k),fr=lerp(.62,0,k);
  mapG.position.set(fx,.004,fz);mapG.rotation.y=fr;
  const mt=k;
  mapPanels.forEach((pv,i)=>{
    if(i===0)return;
    const t=clamp(mt*1.5-(i-1)*.22,0,1),e=ease(t),sgn=i%2?1:-1;
    pv.rotation.z=sgn*Math.PI*(1-e)*1;
    pv.position.y=sgn*.02*(1-e)+0;
  });
  mapLabelMat.opacity=1-sstep(.05,.45,mt);
  seal.visible=mt<.5;seal.scale.setScalar(1-sstep(0,.4,mt));
  seal.position.y=.1;
  mapHit.visible=true;
  shadowMap.position.set(fx+lerp(PW/2,MW/2,k),.004,fz);shadowMap.rotation.z=-fr;shadowMap.scale.set(lerp(1,3.4,k),lerp(1,1.6,k),1);
  /* мерцание печати при наведении */
  const hov=hover==="map"?1:0;seal.position.y=.1+hov*.05+Math.sin(bt*3)*.006*hov;

  /* камера */
  bookCam(P,cam1);mapCam(cam2);
  const o=cam1.o.clone().lerp(cam2.o,em),t=cam1.t.clone().lerp(cam2.t,em);
  camera.position.copy(o);camera.lookAt(t);

  /* свеча и пыль */
  candle.intensity=58+Math.sin(bt*7.3)*4+Math.sin(bt*13.1)*2.5;
  const pa=dust.geometry.attributes.position,bs=dust.userData.base;
  for(let i=0;i<pa.count;i++){pa.array[i*3]=bs[i*3]+Math.sin(bt*.2+i)*.35;pa.array[i*3+1]=bs[i*3+1]+Math.sin(bt*.3+i*1.7)*.25;}
  pa.needsUpdate=true;

  updateFlips(now);
  renderer.render(scene,camera);

  /* UI */
  ui(P,em);
}

/* ---------- интерфейс ---------- */
const introEl=$('#intro'),hintEl=$('#hint'),readerEl=$('#reader'),cardsEl=$('#cards'),mapView=$('#mapview'),closeBtn=$('#closeBook'),topbar=$('#topbar');
let lastShown='';
function ui(P,em){
  introEl.style.opacity=clamp(1-P*5,0,1);introEl.style.visibility=P>.22?'hidden':'visible';
  hintEl.style.opacity=clamp(1-P*6,0,1);
  if(S.mode==='intro'&&P>=.997&&S.map<.01)enterReading();
  const showReader=S.mode==='reading'&&S.map<.01&&P>.995;
  readerEl.classList.toggle('on',showReader);
  if(showReader&&!wasReader&&window.Reader&&readerReady)Reader.render();
  wasReader=showReader;
  const showMapV=S.map>.985&&S.mode==='map';
  if(showMapV&&!mapView.classList.contains('on')){mapView.classList.add('on');window.__mapReset&&window.__mapReset();}
  else if(!showMapV)mapView.classList.remove('on');
  document.body.dataset.mode=S.mode;
}
let pendingNav=null,wasReader=false;
function enterReading(){
  if(S.mode!=='intro')return;
  S.mode='reading';S.Pt=1;
  document.documentElement.classList.add('lock');
  if(!readerReady){readerReady=true;Reader.mount({flip,openMap,navigate,noflip:false});}
  if(pendingNav){const f=pendingNav;pendingNav=null;setTimeout(f,350);}
}
let readerReady=false;
function openBook(){
  if(S.mode==='reading')return;
  if(S.mode==='map')return;
  scrollTo({top:scrollMax(),behavior:STATIC?'auto':'smooth'});
}
function closeBook(){
  if(S.mode!=='reading')return;
  Reader.clearCards();Reader.closeSearch();
  S.mode='intro';document.documentElement.classList.remove('lock');
  scrollTo({top:scrollMax()*.62,behavior:'auto'});S.Pt=.62;
}
let backTo='intro';
function openMap(){
  if(S.mode==='map')return;
  backTo=S.mode;Reader.clearCards&&Reader.clearCards();
  S.mode='map';S.mapT=1;document.documentElement.classList.add('lock');
  $('#mapview').classList.remove('detail');setTimeout(()=>window.__mapReset&&window.__mapReset(),50);
}
function closeMap(){
  if(S.mode!=='map')return;
  S.mapT=0;S.mode=backTo;
  if(backTo==='intro')document.documentElement.classList.remove('lock');
  mapView.classList.remove('on');
}
/* вызов страницы из поиска и карты */
function navigate(r){
  const go=()=>{if(r.k==='p')Reader.goPage(r.id,r.sec);else Reader.openChar(r.id);};
  withBook(go);
}
function withBook(fn){
  if(S.mode==='map')closeMap();
  if(S.mode==='reading'){fn();return;}
  pendingNav=fn;
  if(S.mode==='intro'){
    if(S.P>=.997)enterReading();else openBook();
  }
}

/* ---------- мышь и касания по сцене ---------- */
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();
let hover='';
function pick(e){
  const r=canvas.getBoundingClientRect();ptr.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(ptr,camera);
  if(S.mode==='map')return '';
  if(S.mode==='reading'&&!isMob&&readerEl.classList.contains('on')&&!Reader.hasCards()){const ht=ray.intersectObjects(tabMeshes,false);if(ht.length)return 'tab'+ht[0].object.userData.i;}
  const hm=ray.intersectObject(mapHit,false);
  if(hm.length)return 'map';
  if(S.mode==='intro'){const hb=ray.intersectObject(bookHit,false);if(hb.length)return 'book';}
  return '';
}
canvas.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return;
  hover=S.ready?pick(e):'';hoverTab=hover.indexOf('tab')===0?+hover.slice(3):-1;canvas.style.cursor=hover?'pointer':'';
});
let down=null;
canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,t:performance.now()};});
canvas.addEventListener('pointerup',e=>{
  if(!down||!S.ready)return;
  const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;
  if(moved>8)return;
  const h=pick(e);
  if(h.indexOf('tab')===0)Reader.gotoTab(+h.slice(3));
  else if(h==='map')openMap();
  else if(h==='book')openBook();
});

/* ---------- карта-вид (HTML) ---------- */
const PINS=[
 ['land','Север','Вельмарк',47,12.5,'sever'],['land','Юг','Кадар-Ашфар',58,70,'yug'],['land','Запад','Харгун',13,50,'zapad'],['land','Восток','Эйрвен',84,30,'vostok'],['land','Исапир','на границе двух земель',51.8,40,'isapir'],
 ['city','Фростхолл','замок дома Салхейм',47,14.3,'sever'],['city','Манагард','столица Вельмарка',47,20.5,'sever'],['city','Захерра','столица Юга, дворец Касбор',50.5,52.2,'yug'],['city','Яньмэй','западный город кланов',17.5,44,'zapad'],['city','Эйрдун','главный порт Востока',88,59.8,'vostok']];
const MV={s:1,x:0,y:0};
function buildMapView(){
  const box=$('#mapview');
  box.innerHTML='<div class="mvp"><div class="mvw" id="mvw"><img src="assets/img/map/world-map.jpg" alt="Карта мира" draggable="false"></div></div><div class="mvpop" id="mvpop"></div><div class="mvz"><button id="mz1" aria-label="Приблизить">+</button><button id="mz2" aria-label="Отдалить">−</button><button id="mz0" aria-label="Вся карта">◎</button></div><button class="mvx" id="mvx">‹ К книге</button>';
  const w=$('#mvw');
  PINS.forEach((p,i)=>{
    const b=document.createElement('button');b.className='pin '+p[0];b.style.left=p[3]+'%';b.style.top=p[4]+'%';b.setAttribute('data-i',i);
    b.innerHTML='<i></i><span>'+p[1]+'</span>';w.appendChild(b);
  });
  const vp=$('.mvp',box),pop=$('#mvpop');
  const AR=3792/2544;
  const dims=()=>{const vw=vp.clientWidth,vh=vp.clientHeight,bw=vw,bh=vw/AR;return {vw,vh,bw,bh,smin:Math.max(1,vh/bh)};};
  function apply(reset){
    const d=dims();w.style.width=d.bw+'px';w.style.height=d.bh+'px';
    if(reset){MV.s=d.smin;MV.x=(d.vw-d.bw*MV.s)/2;MV.y=(d.vh-d.bh*MV.s)/2;}
    MV.s=clamp(MV.s,d.smin,d.smin*5);
    const cw=d.bw*MV.s,ch=d.bh*MV.s;
    MV.x=cw<=d.vw?(d.vw-cw)/2:clamp(MV.x,d.vw-cw,0);
    MV.y=ch<=d.vh?(d.vh-ch)/2:clamp(MV.y,d.vh-ch,0);
    w.style.transform='translate('+MV.x+'px,'+MV.y+'px) scale('+MV.s+')';w.style.setProperty('--inv',1/MV.s);
  }
  function zoomAt(f,cx,cy){const d=dims(),ns=clamp(MV.s*f,d.smin,d.smin*5),k=ns/MV.s;MV.x=cx-(cx-MV.x)*k;MV.y=cy-(cy-MV.y)*k;MV.s=ns;apply();}
  const bounds=()=>({w:vp.clientWidth,h:vp.clientHeight});
  $('#mz1').onclick=()=>{const b=bounds();zoomAt(1.5,b.w/2,b.h/2);};
  $('#mz2').onclick=()=>{const b=bounds();zoomAt(1/1.5,b.w/2,b.h/2);};
  $('#mz0').onclick=()=>{apply(true);pop.classList.remove('on');};
  $('#mvx').onclick=closeMap;
  vp.addEventListener('wheel',e=>{e.preventDefault();const r=vp.getBoundingClientRect();zoomAt(e.deltaY<0?1.2:1/1.2,e.clientX-r.left,e.clientY-r.top);},{passive:false});
  vp.addEventListener('dragstart',e=>e.preventDefault());
  const P={};let drag=null,pinch=null,moved=0;
  vp.addEventListener('pointerdown',e=>{P[e.pointerId]=e;moved=0;if(Object.keys(P).length===1)drag={x:e.clientX,y:e.clientY,ox:MV.x,oy:MV.y};else{const k=Object.keys(P).map(i=>P[i]);pinch={d:Math.hypot(k[0].clientX-k[1].clientX,k[0].clientY-k[1].clientY),s:MV.s};drag=null;}});
  vp.addEventListener('pointermove',e=>{if(!P[e.pointerId])return;P[e.pointerId]=e;const k=Object.keys(P).map(i=>P[i]);
    if(k.length>=2&&pinch){const d=Math.hypot(k[0].clientX-k[1].clientX,k[0].clientY-k[1].clientY),r=vp.getBoundingClientRect();zoomAt((pinch.s*d/pinch.d)/MV.s,(k[0].clientX+k[1].clientX)/2-r.left,(k[0].clientY+k[1].clientY)/2-r.top);moved=99;}
    else if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved=Math.max(moved,Math.hypot(dx,dy));if(moved>4){if(!drag.cap){drag.cap=1;try{vp.setPointerCapture(e.pointerId);}catch(_){}}MV.x=drag.ox+dx;MV.y=drag.oy+dy;apply();}}});
  const up=e=>{delete P[e.pointerId];if(Object.keys(P).length<2)pinch=null;if(!Object.keys(P).length)drag=null;};
  vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
  w.addEventListener('click',e=>{
    if(moved>6)return;
    const b=e.target.closest('.pin');if(!b)return;const p=PINS[+b.getAttribute('data-i')];
    pop.innerHTML='<b>'+p[1]+'</b><small>'+p[2]+'</small><button id="mvgo">Читать о месте ›</button>';pop.classList.add('on');
    $('#mvgo').onclick=()=>{pop.classList.remove('on');navigate({k:'p',id:p[5],sec:0});};
  });
  vp.addEventListener('click',e=>{if(!e.target.closest('.pin')&&moved<6)pop.classList.remove('on');});
  window.__mapReset=()=>apply(true);apply(true);addEventListener('resize',()=>setTimeout(()=>apply(true),200));
}

/* ---------- кнопки и клавиши ---------- */
$('#openBtn').onclick=openBook;
closeBtn.onclick=closeBook;
$('#searchBtn').onclick=()=>{withBook(()=>{});setTimeout(()=>Reader.openSearch(),S.mode==='reading'?0:900);};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!Reader.hasCards()&&!Reader.searchOpen()){if(S.mode==='map')closeMap();else if(S.mode==='reading')closeBook();}
  if(e.key==='/'&&e.target.tagName!=='INPUT'){e.preventDefault();$('#searchBtn').click();}
  if((e.key==='Enter'||e.key===' ')&&S.mode==='intro'&&document.activeElement===document.body){/* прокрутка пробелом работает сама */}
});

/* ---------- старт ---------- */
(async function(){
  try{
    await build();
    buildMapView();
    resize();
    /* переход по ссылке #/p/mir, #/c/nia */
    const m=location.hash.match(/^#\/(p|c)\/([\w-]+)(?:\/(\d+))?/);
    if(m){const r=m[1]==='p'?{k:'p',id:m[2],sec:+m[3]||0}:{k:'c',id:m[2]};setTimeout(()=>{withBook(()=>navigate(r));},500);}
    S.ready=true;
    document.body.classList.add('ready');
    const ld=$('#loading');ld.classList.add('gone');setTimeout(()=>ld.remove(),900);
    if(STATIC){renderer.setAnimationLoop(null);}
    renderer.setAnimationLoop(t=>frame(t));
    window.__book={S,frame:()=>frame(performance.now()),openBook,openMap,closeMap,closeBook,enterReading,set:p=>{S.manual=true;S.Pt=p;S.P=p;},render:()=>renderer.render(scene,camera)};
  }catch(err){
    console.error(err);
    const ld=$('#loading');if(ld)ld.innerHTML='<p>Не удалось собрать 3D-сцену. <a href="atlas.html">Открыть обычный вид</a></p>';
    setTimeout(()=>location.replace('atlas.html'),2500);
  }
})();
