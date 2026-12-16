'use strict';
const $=s=>document.querySelector(s), root=$('main').classList, poster=$('.poster'), drift=$('.drift');
const marks=$('.marks'), notes=$('#notes'), zones=[...document.querySelectorAll('.zone')];
const frames=[...marks.querySelectorAll('rect')];
const drawOrder=[0,3,4,5,1,2]; // Existing label IDs in the editor.
frames.forEach((rect,i)=>{
 const {x,y,width,height}=rect.getBBox();
 Object.assign(zones[i].style,{left:x/8.5+'%',top:y/11.9+'%',width:width/8.5+'%',height:height/11.9+'%'});
});
const sea=$('#sea').getContext('2d');
const clamp=n=>Math.min(1,Math.max(0,n)), smooth=n=>clamp(n)**2*(3-2*clamp(n));
const hands=[...document.querySelectorAll('.hand')].map(img=>{
 // Source origin, fixed wrist in full-resolution coordinates, reach direction, scroll interval.
 const [x,y,ax,ay,bearing,start,end]=img.dataset.cue.split(' ').map(Number);
 return {img,x,y,ax,ay,bearing:bearing*Math.PI/180,start,end};
});
// Nearby wrist cue and the portion of its reach used by each annotation.
// Face and eye share the last hand. The torso follows two separate contacts.
const cues=[
 ['hand20',.39,.86],['hand30',.32,.93],['hand41',.24,.86],
 ['hand50',.19,.76],['hand20',.57,1],['hand40',.39,.98]
].map(([id,from,to])=>{
 const {start,end}=hands.find(h=>h.img.dataset.layer===id);
 return [start+(end-start)*from,(to-from)*(end-start)];
});
notes.style.opacity=1;
function annotate(t){
 zones.forEach((zone,i)=>{
  const [start,duration]=cues[i],p=(t-start)/duration;
  const box=smooth(p/.46),tag=$('#brackets').children[i],label=notes.children[i];
  frames[i].style.setProperty('--ink',box);
  if(tag){
   tag.style.setProperty('--ink',box);
   tag.style.opacity=box;
   $('#leaders').children[i].style.setProperty('--ink',smooth((p-.27)/.42));
   label.style.opacity=smooth((p-.49)/.32);
   label.style.setProperty('--detail',smooth((p-.68)/.32));
  }
  zone.tabIndex=t>=.86&&!root.contains('clean')&&!root.contains('editing')?0:-1;
 });
}
let ready=false,progress=-1,dirty=true;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const settings={grip:true,lines:true,sink:true},rig=pressureRig(hands);
const strokes=[...document.querySelectorAll('.strokeFrame')];
let inkReady=false,lastStroke=-1;
Promise.all(strokes.map(el=>el.decode())).then(()=>inkReady=true).catch(()=>{});
function anchorHands(){
 for(const {img,x,y,ax,ay} of hands){
  Object.assign(img.style,{left:x/1713*100+'%',top:y/2400*100+'%',
   width:img.naturalWidth/1713*100+'%',height:img.naturalHeight/2400*100+'%',
   transformOrigin:(ax-x)/img.naturalWidth*100+'% '+(ay-y)/img.naturalHeight*100+'%'});
 }
}
// Keep six small textured layers. Only change their transforms, not the full poster bitmap.
function drawHands(poses){
 hands.forEach((h,i)=>{
  const {along,across,turn}=poses[i];
  if(h.along===along&&h.across===across&&h.turn===turn)return;
  if(Boolean(h.along)!==Boolean(along))h.img.style.visibility=along?'visible':'hidden';
  h.along=along;h.across=across;h.turn=turn;
  if(along)h.img.style.transform=`rotate(${h.bearing+turn}rad) scale(${along},${across}) rotate(${-h.bearing}rad)`;
 });
}
// Water depends only on the traced body and elapsed time, never scroll or hand positions.
// arc length, outward travel, period, curvature smoothing, peak opacity, frequency
const hair=[58,15,3200,4,.49,.105],shoulder=[113,25,4450,6,.48,.054],
 arm=[91,19,3650,5,.51,.076],fingers=[35,10,2190,3,.43,.17],
 torso=[142,29,5300,8,.42,.043],lower=[165,34,5850,10,.46,.035];
function region(x,y){
 if(y<370)return hair;
 if(y<530)return shoulder;
 if(y>715&&(x<215||x>645))return fingers;
 if(x<296||x>570){if(y<830)return arm}
 return y>930?lower:torso;
}
const point=i=>outline[(i+outline.length)%outline.length];
const smoothed=outline.map(([x,y],i)=>{
 const r=region(x,y)[3];let a=0,b=0;
 for(let j=-r;j<=r;j++){const p=point(i+j),k=r+1-Math.abs(j);a+=p[0]*k;b+=p[1]*k}
 return [a/(r+1)**2,b/(r+1)**2];
});
const curve=i=>smoothed[(i+outline.length)%outline.length];
const ripples=[];
for(let i=0;i<outline.length;){
 const [len,travel,period,r,alpha,freq]=region(...outline[i]);
 const pts=[];let s=0;
 for(let j=i;j<i+90&&s<len;j++){
  const [x,y]=curve(j),a=curve(j-r),b=curve(j+r),dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1;
  pts.push({x,y,nx:dy/m,ny:-dx/m,s});
  const next=curve(j+1);s+=Math.hypot(next[0]-x,next[1]-y);
 }
 ripples.push({pts,travel,period:period*(1+.12*Math.sin(i)),alpha,freq,seed:(i*.618)%1});
 i+=Math.max(3,Math.round(pts.length*1.12));
}
function surface(ms){
 sea.lineCap='round';sea.lineJoin='round';
 for(const {pts,travel,period,alpha,freq,seed} of ripples){
  for(let k=0;k<2;k++){
   const age=(ms/period+seed+k*.46)%1;
   const light=Math.sin(age*Math.PI)*(1-age)**.7;
   if(light<.045)continue;
   sea.strokeStyle=k?'#8edfff':'#ddfaff';sea.globalAlpha=light*alpha*(k?.67:1);
   sea.lineWidth=(1.25+travel*.033)*(1-age*.52);
   const begin=Math.floor(pts.length*age*.28),end=Math.ceil(pts.length*(.78+age*.22));
   if(asciiWater.mode!==0)sea.beginPath();let px,py;
   for(let i=begin;i<end;i++){
    const {x,y,nx,ny,s}=pts[i];
    const d=1+travel*(age+.07*Math.sin(s*freq+seed*12-age*6)+.05*Math.sin(Math.PI*i/pts.length));
    const u=x+nx*d,v=y+ny*d;
    if(asciiWater.mode!==2)asciiWater.edge(u,v,sea.globalAlpha);
    if(asciiWater.mode!==0){if(i===begin)sea.moveTo(u,v);else sea.quadraticCurveTo(px,py,(px+u)/2,(py+v)/2);}
    px=u;py=v;
   }
   if(asciiWater.mode!==0)sea.stroke();
  }
 }
}
function animateScene(ms){
 const editing=root.contains('editing'),zoom=root.contains('zoom');
 const pose=rig(editing?1:progress,ms,editing||reducedMotion.matches?{}:settings);
 if(ready)drawHands(pose.poses);
 const factor=zoom?0:1;
 drift.style.transform=`translate(${factor*pose.x/8.5}%,${factor*pose.y/11.9}%)`;
 // The only stepped animation is the interior ink.
 const slot=inkReady&&!zoom&&pose.flutter>0?Math.floor(ms/100):-1;
 if(slot!==lastStroke){
  lastStroke=slot;
  strokes.forEach((c,i)=>c.style.opacity=slot>=0&&i===pose.key?pose.flutter:0);
 }
 if(asciiWater.mode!==0)sea.clearRect(0,0,850,1190);
 asciiWater.begin(drift);
 surface(ms);
 asciiWater.draw(ms);
}
function render(t,emit=false){
 progress=t;
 const preview=root.contains('editing');
 for(const h of hands){
  const reach=smooth((t-h.start)/(h.end-h.start));
  if(emit&&!preview)asciiWater.wrist(h,reach);else h.lastReach=reach;
 }
 annotate(preview?1:t);
 baseline.toggle(t>=.92);
 root.toggle('still',t>=.86&&!preview);
 const stage=t<.04?0:t<.42?1:t<.82?2:3;
 $('#chapter').textContent=`0${stage+1} / 04`;
 $('#phase').textContent=root.contains('still')&&!root.contains('clean')?'轻点画框放大':['向下滚动','探出水面','渐渐抱紧','向上滚动松开'][stage];
 $('#progress').style.transform=`scaleX(${t})`;
 $('output').value=Math.round(t*100)+'%';
}
function resetZoom(){if(root.contains('zoom')){root.remove('zoom');poster.removeAttribute('style');render(progress)}}
$('.viewport').onclick=e=>{
 if(root.contains('zoom'))return resetZoom();
 if(!e.target.matches('.zone'))return;
 // Fit the frame and its caption together, including custom label positions.
 const i=zones.indexOf(e.target),frame=frames[i].getBBox(),label=notes.children[i];
 const bounds=label.getBBox(),x=+label.dataset.x+bounds.x,y=+label.dataset.y+bounds.y;
 const left=Math.min(frame.x,x),right=Math.max(frame.x+frame.width,x+bounds.width);
 const top=Math.min(frame.y-16,y),bottom=Math.max(frame.y+frame.height,y+bounds.height);
 const view=$('.viewport'),vw=view.clientWidth/poster.offsetWidth,vh=view.clientHeight/poster.offsetHeight;
 const z=Math.min(frame.width>161.5?2.3:3.2,vw*850/(right-left+48),vh*1190/(bottom-top+56));
 poster.style.setProperty('--x',(.5-(left+right)/1700)*z*100+'%');
 poster.style.setProperty('--y',(.5-(top+bottom)/2380)*z*100+'%');
 poster.style.setProperty('--z',z);root.add('zoom');$('#phase').textContent='轻点返回全图';
};
$('#mark').onclick=()=>{
 resetZoom();const clean=root.toggle('clean');$('#mark span').textContent=clean?'显示标注':'隐藏标注';$('#mark').setAttribute('aria-pressed',!clean);render(progress);
};
window.onkeydown=e=>{if(e.key==='Escape')resetZoom()};
function tick(ms){
 if(dirty){
  dirty=false;
  const page=document.documentElement;
  const t=clamp(scrollY/Math.max(1,page.scrollHeight-page.clientHeight));
  if(t!==progress){resetZoom();render(t,true)}
 }
 animateScene(ms);baseline.tick(ms);
 requestAnimationFrame(tick);
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.scrollTo(0,0);
window.addEventListener('scroll',()=>dirty=true,{passive:true});
window.addEventListener('resize',()=>dirty=true);
render(0);requestAnimationFrame(tick);
Promise.all([$('#hero'),...hands.map(h=>h.img)].map(img=>img.decode())).then(()=>{anchorHands();ready=true;render(progress)}).catch(()=>{$('#phase').textContent='素材加载失败，请刷新'});
