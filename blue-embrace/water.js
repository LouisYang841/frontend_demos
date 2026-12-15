// White-on-blue adaptation of the gallery's jellyfish.html density grid and ripple train.
const asciiWater=(()=>{
 const view=document.querySelector('.viewport'),cv=document.querySelector('#asciiSea'),ctx=cv.getContext('2d');
 const buttons=[...document.querySelectorAll('#waterOptions button')];
 const hash=(a,b,c)=>{const s=Math.sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return s-Math.floor(s)};
 const glyphs='.:+*',waves=[];
 let W,H,cw,ch,cols,rows,D,particles,mode=0,originX,originY,sx,sy,down;
 function choose(n){
  mode=n;buttons.forEach((b,i)=>b.setAttribute('aria-pressed',n===i));
  cv.hidden=n===2;waves.length=0;
  try{localStorage.setItem('blue.water',n)}catch{}
 }
 try{mode=Number(localStorage.getItem('blue.water'))||0}catch{}
 choose(mode);buttons.forEach((b,i)=>b.onclick=()=>choose(i));
 function resize(){
  W=view.clientWidth;H=view.clientHeight;
  const dpr=Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  cw=W<600?7:8;ch=W<600?11:13;cols=Math.ceil(W/cw);rows=Math.ceil(H/ch);
  D=new Float32Array(cols*rows);
  particles=Array.from({length:Math.round(W*H/2400)},(_,i)=>({x:hash(i,1,3)*W,y:hash(i,4,2)*(H+20),v:3+hash(i,1,5)*9,ph:hash(i,2,6)*6.28,c:'.:·+*'[i%5]}));
  ctx.font=`${ch-1}px JetBrains,monospace`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';
 }
 new ResizeObserver(resize).observe(view);resize();
 function put(x,y,d){
  if(x<0||y<0||x>=W||y>=H)return;
  const i=Math.floor(y/ch)*cols+Math.floor(x/cw);
  if(d>D[i])D[i]=d;
 }
 function begin(drift){
  if(mode===2)return;
  const a=view.getBoundingClientRect(),b=drift.getBoundingClientRect();
  originX=b.left-a.left;originY=b.top-a.top;sx=b.width/850;sy=b.height/1190;
  D.fill(0);
 }
 function edge(x,y,d){put(originX+x*sx,originY+y*sy,d*1.65)}
 // Emit only on motion through the water. Keep each wave attached to the submerged wrist.
 function wrist(hand,p){
  const last=hand.lastReach;hand.lastReach=p;
  if(mode===2||last==null||last===p)return;
  const t0=performance.now()/1000;
  if(t0-(hand.lastSplash??-1)<.32)return;
  const crossed=[.045,.43,.86].some(v=>(last<v)!==(p<v));
  if(!crossed)return;
  hand.lastSplash=t0;
  waves.push({u:hand.ax*850/1713,v:hand.ay*1190/2400,t0,sp:Math.min(110,Math.max(67,W*.17)),strength:p>last?.77:.56});
  if(waves.length>16)waves.shift();
 }
 function draw(ms){
  if(mode===2)return;
  const t=ms*.001;
  ctx.clearRect(0,0,W,H);
  for(const p of particles){
   ctx.globalAlpha=.09+.38*(.5+.5*Math.sin(t*1.32+p.ph))**2;
   ctx.fillText(p.c,p.x+Math.sin(t*.4+p.ph)*8,H+10-((p.y+p.v*t)%(H+20)));
  }
  for(let i=waves.length-1;i>=0;i--){
   const rp=waves[i],age=t-rp.t0;if(age>3.2){waves.splice(i,1);continue}
   const hand=rp.u!==undefined,life=hand?1.6:2.6;
   const x=hand?originX+rp.u*sx:rp.x,y=hand?originY+rp.v*sy:rp.y;
   for(let q=0;q<(hand?2:3);q++){
    const a=age-q*.28;if(a<=0||a>=life)continue;
    const rad=a*rp.sp,al=(1-a/life)*(1-q*.25)*(rp.strength??1),n=Math.min(500,Math.ceil(6.283*rad/(cw*.7)));
    for(let m=0;m<n;m++){
     if(hash(m,q,Math.floor(t*6))>.88)continue;
     const an=m/n*6.283;put(x+Math.cos(an)*rad,y+Math.sin(an)*rad*.82,.62*al);
    }
   }
  }
  for(let i=0;i<D.length;i++){
   const d=D[i];if(d<.055)continue;
   const col=i%cols,row=Math.floor(i/cols),h=hash(col,row,Math.floor(t*3));
   const c=d>.53&&h>.7?3:d>.41?2:d>.26?1:0;
   ctx.globalAlpha=Math.min(1,d*2.05);ctx.fillText(glyphs[c],(col+.5)*cw,(row+.5)*ch);
  }
  ctx.globalAlpha=1;
 }
 // Wait until release so a scroll or label drag never initiates a ripple.
 view.addEventListener('pointerdown',e=>{
  down=null;
  if(!e.isPrimary||e.button!==0||mode===2||e.target.closest('.zone,.label')||view.closest('.zoom'))return;
  down={id:e.pointerId,x:e.clientX,y:e.clientY,scroll:scrollY};
 },{passive:true});
 view.addEventListener('pointercancel',()=>down=null);
 view.addEventListener('pointerup',e=>{
  const p=down;down=null;
  if(!p||p.id!==e.pointerId||Math.hypot(e.clientX-p.x,e.clientY-p.y)>9||Math.abs(scrollY-p.scroll)>3)return;
  const r=view.getBoundingClientRect();
  waves.push({x:e.clientX-r.left,y:e.clientY-r.top,t0:performance.now()/1000,sp:Math.min(210,Math.max(118,Math.min(W,H)*.29))});
  if(waves.length>16)waves.shift();
 },{passive:true});
 return {begin,edge,draw,wrist,reset:()=>choose(0),get mode(){return mode}};
})();
