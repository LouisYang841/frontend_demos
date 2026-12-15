'use strict';
const $=s=>document.querySelector(s), root=$('main').classList, poster=$('.poster'), drift=$('.drift');
const marks=$('.marks'), notes=$('#notes'), zones=[...document.querySelectorAll('.zone')];
const frames=[...marks.querySelectorAll('rect')];
const drawOrder=[0,3,4,5,1,2];
frames.forEach((rect,i)=>{
 const {x,y,width,height}=rect.getBBox();
 Object.assign(zones[i].style,{left:x/8.5+'%',top:y/11.9+'%',width:width/8.5+'%',height:height/11.9+'%'});
});
const sea=$('#sea').getContext('2d'), ink=$('#embrace').getContext('2d');
const clamp=n=>Math.min(1,Math.max(0,n)), smooth=n=>clamp(n)**2*(3-2*clamp(n));
const hands=[...document.querySelectorAll('.hand')].map(img=>{
 // Source origin, fixed wrist in full-resolution coordinates, reach direction, scroll interval.
 const [x,y,ax,ay,bearing,start,end]=img.dataset.cue.split(' ').map(Number);
 return {img,x,y,ax,ay,bearing:bearing*Math.PI/180,start,end};
});
let ready=false,progress=-1,dirty=true,lastWave=-100;
function drawHands(t){
 ink.clearRect(0,0,1713,2400);
 for(const hand of hands){
  const {img,x,y,ax,ay,bearing,start,end}=hand;
  const p=smooth((t-start)/(end-start));
  if(!p)continue;
  // Compress along the forearm, never translate the wrist. At full extension this is identity.
  ink.save();
  ink.translate(ax,ay);
  if(p<1){
   ink.rotate(bearing);
   ink.scale(p,Math.sqrt(p)*(1.3-.3*p));
   ink.rotate(-bearing);
  }
  ink.drawImage(img,x-ax,y-ay);
  ink.restore();
 }
 // No part of a cropped wrist can be seen over open water, even above a ripple.
 ink.globalCompositeOperation='destination-in';
 ink.drawImage($('#hero'),0,0);
 ink.globalCompositeOperation='source-over';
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
   sea.beginPath();let px,py;
   for(let i=begin;i<end;i++){
    const {x,y,nx,ny,s}=pts[i];
    const d=1+travel*(age+.07*Math.sin(s*freq+seed*12-age*6)+.05*Math.sin(Math.PI*i/pts.length));
    const u=x+nx*d,v=y+ny*d;
    if(i===begin)sea.moveTo(u,v);else sea.quadraticCurveTo(px,py,(px+u)/2,(py+v)/2);
    px=u;py=v;
   }
   sea.stroke();
  }
 }
}
function water(ms){
 const cycle=ms/18000,phase=cycle*Math.PI*2;
 drift.style.transform=`translate(${.37*Math.sin(phase*2)}%,${.91*Math.sin(phase*3)+.24*Math.sin(phase*6)}%) rotate(${.67*Math.sin(phase*2)}deg)`;
 sea.clearRect(0,0,850,1190);
 surface(ms);
}
function render(t){
 progress=t;
 const preview=root.contains('editing');
 if(ready)drawHands(preview?1:t);
 const reveal=preview?1:clamp((t-.73)/.25);
 const fade=preview?1:root.contains('clean')?0:smooth((t-.60)/.34);
 const field=$('#typeField');
 field.style.setProperty('--paper',.9-.68*fade);
 field.style.setProperty('--outline',.92-.57*fade);
 zones.forEach((el,i)=>{const a=smooth((reveal-drawOrder[i]*.06)/.48);frames[i].style.setProperty('--ink',a);$('#brackets').children[i]?.style.setProperty('--ink',a);el.tabIndex=reveal>.75?0:-1});
 marks.style.setProperty('--ink',smooth((reveal-.24)/.58));notes.style.opacity=smooth((reveal-.52)/.48);
 root.toggle('still',reveal>.75);
 const stage=t<.04?0:t<.42?1:t<.82?2:3;
 $('#chapter').textContent=`0${stage+1} / 04`;
 $('#phase').textContent=reveal>.75&&!root.contains('clean')?'轻点画框放大':['向下滚动','探出水面','渐渐抱紧','向上滚动松开'][stage];
 $('#progress').style.transform=`scaleX(${t})`;
 $('output').value=Math.round(t*100)+'%';
}
function resetZoom(){if(root.contains('zoom')){root.remove('zoom');poster.removeAttribute('style');render(progress)}}
$('.viewport').onclick=e=>{
 if(root.contains('zoom'))return resetZoom();
 if(!e.target.matches('.zone'))return;
 const b=e.target,z=b.offsetWidth/poster.offsetWidth>.19?2.3:3.2;
 const shift=p=>Math.min((z-1)/2,Math.max((1-z)/2,(.5-p)*z))*100+'%';
 poster.style.setProperty('--x',shift((b.offsetLeft+b.offsetWidth/2)/poster.offsetWidth));
 poster.style.setProperty('--y',shift((b.offsetTop+b.offsetHeight/2)/poster.offsetHeight));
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
  if(t!==progress){resetZoom();render(t)}
 }
 if(ms-lastWave>=32){lastWave=ms;water(ms)}
 requestAnimationFrame(tick);
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.scrollTo(0,0);
window.addEventListener('scroll',()=>dirty=true,{passive:true});
window.addEventListener('resize',()=>dirty=true);
render(0);requestAnimationFrame(tick);
Promise.all([$('#hero'),...hands.map(h=>h.img)].map(img=>img.decode())).then(()=>{ready=true;render(progress)}).catch(()=>{$('#phase').textContent='素材加载失败，请刷新'});
