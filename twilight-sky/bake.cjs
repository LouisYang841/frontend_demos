const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
const W=4096,H=W/2,P=Math.PI,K=W/(2*P),C=createCanvas(W,H),ctx=C.getContext('2d'),im=ctx.createImageData(W,H)
let state=3721
function rand(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
const mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,x){let t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
// 在随机格点间平滑插值。坐标每隔 256 格循环。
let grid
function noise(x,y){
 let i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j)
 let a=i&255,b=(i+1)&255,c=(j&255)*256,d=((j+1)&255)*256
 return mix(mix(grid[c+a],grid[c+b],u),mix(grid[d+a],grid[d+b],u),v)
}
// 每次旋转并放大约两倍，避免各层都对齐网格。
function fbm(x,y,n){
 let s=0,w=.46
 for(let k=0;k<n;k++){
  s+=w*(noise(x,y)-.5)
  let t=1.64*x+1.23*y+17
  y=1.64*y-1.23*x+32;x=t;w*=.56
 }
 return .5+s
}
grid=Float32Array.from({length:65536},rand)
let pal=[[249,147,141],[237,146,176],[170,139,189],[113,97,153],[69,74,128],[35,45,94],[11,23,59]]
for(let y=0;y<=H/2;y++){
 let h=(H/2-y)/K,r=Math.cos(h)
 for(let x=0;x<W;x++){
 let a=(x-W/2)/K,u=Math.sin(a)*r,v=Math.cos(a)*r,b=Math.sin(h)
 let warp=fbm(2*u+v,b*5-v,5)-.5
 let w=fbm(3*u+v*2,b*17+v+warp*1.6,7)
 let d=fbm(6*u+3*v+warp,b*13-v*3+warp,8)
 let z=Math.min(5.999,Math.max(0,h*5.25+.24*(w-.5)+.65*(1-v))),k=Math.floor(z)
 let glow=Math.exp(-3*(1-v)-h*5)
 let cover=smooth(.50,.72,d+.08-.19*b)
 let grain=(rand()-.5)*5
 for(let c=0;c<3;c++){
 let base=mix(pal[k][c],pal[k+1][c],z-k)+[20,42,13][c]*glow+(w-.5)*(52-30*b)
 let shade=[25,24,59][c]+[148,60,88][c]*Math.exp(-h*3.2)+30*(w-.5)
 im.data[(y*W+x)*4+c]=base+grain
 }
 im.data[(y*W+x)*4+3]=255
 }}
const out=createCanvas(W,1024),o=out.getContext('2d')
o.putImageData(im,0,0)
fs.writeFileSync(__dirname + '/dusk.jpg',out.toBuffer('image/jpeg',94))
for(let i=0;i<5400;i++){
 let x=rand()*W,h=Math.asin(rand()),y=H/2-h*K,t=rand()**8
 if(h>1.55)continue;ctx.fillStyle='#fffaff'
 for(let j of [3,1]){
 ctx.globalAlpha=smooth(.45,.85,h)*(.32+.68*rand())/(j*j*j)
 ctx.beginPath();ctx.ellipse(x,y,(.44+t*1.22)*j/Math.cos(h),(.44+t*1.22)*j,0,0,7);ctx.fill()
 }}
ctx.globalAlpha=1
let mx=3050,my=634,g=ctx.createRadialGradient(mx,my,12,mx,my,100)
g.addColorStop(0,'#fff7da55');g.addColorStop(1,'#ffeafa00');ctx.fillStyle=g;ctx.fillRect(mx-100,my-100,200,200)
ctx.save();ctx.translate(mx,my);ctx.scale(1.1,1);ctx.rotate(-.6);ctx.fillStyle='#fffae6'
ctx.beginPath();ctx.arc(0,0,19,-1.23,1.23,true);ctx.arc(13,0,19,Math.PI-1.23,Math.PI+1.23);ctx.fill();ctx.restore()
for(let layer=0;layer<4;layer++){
 ctx.fillStyle=['#955573','#593e65','#342b4d','#16182f'][layer]
 for(let x=0;x<W;x++){
 let a=x/K,u=Math.sin(a)*5,v=Math.cos(a)*5
 let peak=fbm(u+layer*22,v,8)
 let height=Math.max(0,(130-layer*30)*(peak+.06)+10*Math.cos(a*3+layer)+rand()*layer)
 ctx.fillRect(x,1024-Math.round(height),1,150)
 }}
for(let i=0;i<360;i++){
 let x=rand()*W;ctx.fillStyle=rand()<.5?'#ffbc8199':'#ffe6c655';ctx.fillRect(x,1018+rand()*5,rand()*3,1)
}

o.clearRect(0,0,W,1024)
o.drawImage(C,0,0)
fs.writeFileSync(__dirname + '/shore.png',out.toBuffer('image/png'))
