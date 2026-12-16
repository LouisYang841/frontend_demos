// White-on-blue adaptation of the gallery's jellyfish.html density grid and ripple train.
const asciiWater=(()=>{
 const view=document.querySelector('.viewport'),cv=document.querySelector('#asciiSea'),ctx=cv.getContext('2d');
 const buttons=[...document.querySelectorAll('#waterOptions button')];
 const hash=(a,b,c)=>{const s=Math.sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return s-Math.floor(s)};
 const glyphs='.:+*',waves=[],trail=[];
 // Ripple rings travel ~50% farther before fading; the drag wake lingers and spreads more.
 const RING_SPEED=1.3,RING_LIFE=1.15;
 const TRAIL_LIFE=1.85,TRAIL_SPREAD=1.4;
 let W,H,cw,ch,cols,rows,D,particles,mode=0,originX,originY,sx,sy,down;
 function choose(n){
  mode=n;buttons.forEach((b,i)=>b.setAttribute('aria-pressed',n===i));
  if(n===0)document.querySelector('#sea').getContext('2d').clearRect(0,0,850,1190);
  cv.hidden=n===2;waves.length=trail.length=0;down=null;
  try{localStorage.setItem('blue.water',n)}catch{}
 }
 try{mode=Number(localStorage.getItem('blue.water'))||0}catch{}
 choose(mode);buttons.forEach((b,i)=>b.onclick=()=>choose(i));
 const sprites=new Map();
 function glyph(c,x,y){
  const g=sprites.get(c);
  if(g)ctx.drawImage(g,x-8,y-9,16,18);
 }
 function resize(){
  W=view.clientWidth;H=view.clientHeight;
  const dpr=Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  cw=W<600?7:8;ch=W<600?11:13;cols=Math.ceil(W/cw);rows=Math.ceil(H/ch);
  D=new Float32Array(cols*rows);
  particles=Array.from({length:Math.round(W*H/2400)},(_,i)=>({x:hash(i,1,3)*W,y:hash(i,4,2)*(H+20),v:3+hash(i,1,5)*9,ph:hash(i,2,6)*6.28,c:'.:·+*'[i%5]}));
  ctx.font=`${ch-1}px JetBrains,monospace`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';
  for(const c of '.:·+*'){
   const tile=document.createElement('canvas');tile.width=16*dpr;tile.height=18*dpr;
   const pen=tile.getContext('2d');pen.scale(dpr,dpr);pen.font=ctx.font;
   pen.textAlign='center';pen.textBaseline='middle';pen.fillStyle='#fff';pen.fillText(c,8,9);
   sprites.set(c,tile);
  }
 }
 new ResizeObserver(resize).observe(view);resize();document.fonts.ready.then(resize);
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
  waves.push({u:hand.ax*850/1713,v:hand.ay*1190/2400,t0,sp:Math.min(110,Math.max(67,W*.17))*RING_SPEED,strength:p>last?.77:.56});
  if(waves.length>16)waves.shift();
 }
 // Sample in screen space, not page space: inertia must not generate new wakes.
 function stroke(p,x,y,now){
  const dx=x-p.x,dy=y-p.y,dist=Math.hypot(dx,dy);
  if(dist<(p.moving?4:8))return;
  const dt=Math.max(1,now-p.time),power=Math.min(1,dist/dt/1.45);
  const n=Math.min(160,Math.ceil(dist/5));
  for(let j=1;j<=n;j++){
   const f=j/n;
   trail.push({x:p.x+dx*f,y:p.y+dy*f,nx:-dy/dist,ny:dx/dist,power,t:(now-Math.min(75,dt)*(1-f))/1000});
  }
  if(trail.length>360)trail.splice(0,trail.length-360);
  Object.assign(p,{moving:true,x,y,time:now,power});
 }
 function drawTrail(t){
  while(trail.length&&t-trail[0].t>TRAIL_LIFE)trail.shift();
  for(const p of trail){
   const age=Math.max(0,t-p.t),energy=(.65+.35*p.power)*(1-age/TRAIL_LIFE);
   if(age<.25)put(p.x,p.y,.57*energy*(1-age/.25));
   for(const side of [-1,1]){
    const jitter=hash(p.x,p.y,side)*3;
    for(let k=0;k<2;k++){
     const a=age-k*.15;if(a<0)continue;
     const spread=side*(5+jitter+(36+56*p.power)*TRAIL_SPREAD*Math.pow(a,.8));
     put(p.x+p.nx*spread,p.y+p.ny*spread,.65*energy*(1-k*.48));
    }
   }
  }
 }
 function draw(ms){
  if(mode===2)return;
  const t=ms*.001;
  ctx.clearRect(0,0,W,H);
  for(const p of particles){
   ctx.globalAlpha=.09+.38*(.5+.5*Math.sin(t*1.32+p.ph))**2;
   glyph(p.c,p.x+Math.sin(t*.4+p.ph)*8,H+10-((p.y+p.v*t)%(H+20)));
  }
  for(let i=waves.length-1;i>=0;i--){
   const rp=waves[i],age=t-rp.t0;if(age>3.2*RING_LIFE){waves.splice(i,1);continue}
   const hand=rp.u!==undefined,life=(hand?1.6:2.6)*RING_LIFE;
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
  drawTrail(t);
  for(let i=0;i<D.length;i++){
   const d=D[i];if(d<.055)continue;
   const col=i%cols,row=Math.floor(i/cols),h=hash(col,row,Math.floor(t*3));
   const c=d>.53&&h>.7?3:d>.41?2:d>.26?1:0;
   ctx.globalAlpha=Math.min(1,d*2.05);glyph(glyphs[c],(col+.5)*cw,(row+.5)*ch);
  }
  ctx.globalAlpha=1;
 }
 function start(e,id,touch){
  down=null;
  if(mode===2||e.target.closest('.label')||view.closest('.zoom'))return;
  const r=view.getBoundingClientRect();
  down={id,touch,x:e.clientX-r.left,y:e.clientY-r.top,time:performance.now(),scroll:scrollY,zone:!!e.target.closest('.zone')};
 }
 function move(e){
  const r=view.getBoundingClientRect();
  stroke(down,e.clientX-r.left,e.clientY-r.top,performance.now());
 }
 function finish(e){
  move(e);const p=down;down=null;
  if(!p.moving&&(p.zone||Math.abs(scrollY-p.scroll)>3))return;
  if(p.moving&&performance.now()-p.time>220)return;
  const t0=performance.now()/1000;
  waves.push({x:p.x,y:p.y,t0,sp:(p.moving?85:Math.min(210,Math.max(118,Math.min(W,H)*.29)))*RING_SPEED,strength:p.moving?.42+.22*p.power:1});
  if(waves.length>16)waves.shift();
 }
 // Chrome cancels pointer events on native pan. Passive touch events keep following
 // the actual fingertip without intercepting the document's scroll gesture.
 const passive={passive:true};
 view.addEventListener('touchstart',e=>{
  if(e.touches.length!==1){down=null;return}
  const finger=e.touches[0];start(finger,finger.identifier,true);
 },passive);
 view.addEventListener('touchmove',e=>{
  if(!down?.touch||e.touches.length!==1)return;
  const finger=e.touches[0];if(finger.identifier===down.id)move(finger);
 },passive);
 view.addEventListener('touchend',e=>{
  if(!down?.touch)return;
  for(const finger of e.changedTouches)if(finger.identifier===down.id){finish(finger);break}
 },passive);
 view.addEventListener('touchcancel',()=>down=null,passive);
 view.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||!e.isPrimary||e.button!==0)return;
  start(e,e.pointerId,false);
 },passive);
 const matches=e=>down&&!down.touch&&e.pointerId===down.id;
 window.addEventListener('pointermove',e=>{if(matches(e))move(e)},passive);
 window.addEventListener('pointerup',e=>{if(matches(e))finish(e)},passive);
 window.addEventListener('pointercancel',e=>{if(matches(e))down=null},passive);
 return {begin,edge,draw,wrist,reset:()=>choose(0),get mode(){return mode}};
})();
