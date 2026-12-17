const $=s=>document.querySelector(s),cv=$('canvas'),images=[],PI=Math.PI
const icon=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
for(const [id,d] of Object.entries({minus:'M5 12H19',plus:'M5 12H19M12 5V19',home:'M4 10a8 8 0 1 1 1 7M4 4v6h6',full:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',hide:'M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0'}))$('#'+id).innerHTML=icon(d)
const startYaw=innerWidth<innerHeight?.16:0;let yaw=startYaw,pitch=.55,zoom=1,auto=false,ready=false,dirty=true,last=0,draw
let windTime=0,rate=1
let time=0,moving=true,painted=-1
function motion(){
 const button=$('#motion')
 button.textContent=moving?'暂停动效':'开启动效'
 button.style.padding='0 13px'
 button.setAttribute('aria-pressed',String(moving))
}
$('#motion').onclick=()=>{moving=!moving;motion()}
motion()
$('#speed').onclick=()=>{
 rate=rate===1?4:rate===4?.5:1
 $('#speed').textContent='云速 '+rate+'×'
}
const gl=cv.getContext('webgl',{alpha:false,antialias:false})
function setup(){
 if(gl){
 const prog=gl.createProgram()
 function shader(type,src){
 let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 gl.attachShader(prog,s)}
 shader(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv; void main(){uv=p;gl_Position=vec4(p,0.,1.);}')
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;uniform vec4 view;uniform sampler2D base,cloud,shore;uniform float t,weather;
 // RG stores adjacent slices of a periodic 3D noise lattice.
 float field(vec3 p){
   vec3 cell=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   vec2 ij=cell.xy+vec2(37.,17.)*cell.z+f.xy;
   vec2 pair=texture2D(cloud,(ij+.5)/256.).rg;
   return mix(pair.r,pair.g,f.z);
 }
 // Intersect the viewing ray with a slightly curved atmospheric layer.
 float distanceAt(float y,float height){
   return 2.*height/(y+sqrt(y*y+.026*height));
 }
 float billows(vec3 p){
   float n=.53*field(p);
   p=p*2.08+vec3(13.,-7.,weather*.018);
   n+=.255*field(p);
   p=p*2.09+vec3(-weather*.022,8.,24.);
   n+=.133*field(p);
   return n+.082*field(p*2.17+vec3(7.,weather*.064,5.));
 }
 vec4 atmosphere(vec3 dir){
   float y=max(.001,dir.y);
   vec2 upper=dir.xz*distanceAt(y,2.7)-vec2(.013,.006)*weather;
   vec3 hp=vec3(upper*vec2(1.1,2.4),.009*weather+8.2);
   float high=billows(hp)+.28*(billows(hp*6.)-.5);
   float veil=smoothstep(.35,.75,high)*.65;
   vec3 sum=vec3(0.);
   float trans=1.;
   float distance0=distanceAt(y,1.);
   float stepD=(distanceAt(y,1.105)-distance0)/12.;
   vec2 wind=vec2(.008,-.003)*weather;
   float warm=(.74+.26*dir.z)*(1.-smoothstep(.28,.70,y));
   float band=smoothstep(.14,.33,y)*(1.-smoothstep(.52,.78,y));
   vec2 anchor=dir.xz*distanceAt(y,1.05)-wind;
   float mass=billows(vec3(anchor*1.26,4.32+.013*weather));
   float threshold=.506+.207*(1.-band)-.9*(mass-.5);
   for(int i=0;i<12;i++){
     float level=(float(i)+.5)/12.;
     vec2 p=dir.xz*(distance0+stepD*(float(i)+.5))-wind;
     vec3 q=vec3(p*6.4+vec2(4.6,7.9),level*1.05+weather*.021+11.);
     float n=billows(q)+.083*(field(q*15.)-.5);
     float density=n-threshold-.48*(level-.48)*(level-.48);
     if(density>0.){
       float a=1.-exp(-density*4.6);
       float edge=1.-smoothstep(.01,.18,density);
       float lit=clamp((1.-smoothstep(.095,.505,level))*.78+.22*edge,0.,1.);
       vec3 shade=mix(vec3(.09,.13,.29),vec3(.46,.202,.36),warm);
       vec3 sun=mix(vec3(.24,.27,.48),vec3(1.19,.595,.49),warm);
       vec3 col=mix(shade,sun,lit);
       sum+=trans*a*col;
       trans*=1.-a;
     }
   }
   vec3 mist=mix(vec3(.056,.095,.23),vec3(.82,.37,.51),warm);
   sum+=trans*veil*mist;
   float opacity=1.-trans*(1.-veil);
   return vec4(sum/max(.0001,opacity),opacity);
 }
 void main(){
 vec3 ray=normalize(vec3(uv*view.zw,1.0));
 float c=cos(view.y),s=sin(view.y);
 vec2 yz=mat2(c,-s,s,c)*ray.yz;
 float lon=atan(ray.x,yz.y)+view.x;
 float lat=asin(clamp(yz.x,-1.,1.));
 float h=abs(lat);
 float u=.5+lon/6.2831853;
 if(lat<0.0){
   float a=h*820.+sin(17.*lon+31.*h+t)*1.7;
   float ripple=sin(a+2.2*t)+.6*sin(h*1310.-t*1.6+sin(37.*lon+t))+.42*sin(h*2480.+t*2.7+cos(93.*lon-1.3*t));
   h+=ripple*min(.022,h*.19);
   u+=.0012*sin(550.*h+t*2.+17.*lon)*smoothstep(.0,.09,h);
 }
 float v=1.-h*.63661977;
 vec2 q=vec2(u,v);
 vec3 bg=texture2D(base,q).rgb;
 vec4 sky=texture2D(shore,q);
 float stars=smoothstep(.23,.42,h)*smoothstep(.045,.14,length(vec2(fract(u-.74463+.5)-.5,(v-.61914)*.25)));
 float pulse=sin(2.7*t+sin(lon*112.)*4.+h*240.)*.25+sin(t*1.6+lon*137.-h*143.)*.18;
 float angle=(u-.5)*6.2831853;
 vec4 cl=atmosphere(vec3(sin(angle)*cos(h),sin(h),cos(angle)*cos(h)));
 vec3 color=mix(bg,cl.rgb,cl.a);
 float occult=smoothstep(.19,.26,h)*cl.a;
 color=mix(color,sky.rgb,clamp(sky.a*(1.+pulse*stars)*(1.-occult),0.,1.));
 if(lat<0.)color=mix(vec3(.035,.055,.13),color*.66,exp(-abs(lat)*3.55));
 gl_FragColor=vec4(color,1.);
 }`)
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog)
 let p=gl.getAttribLocation(prog,'p'),v=gl.getUniformLocation(prog,'view')
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
 const weather=gl.getUniformLocation(prog,'weather')
 const clock=gl.getUniformLocation(prog,'t')
 images.forEach((img,i)=>{
 gl.activeTexture(gl.TEXTURE0+i)
 gl.uniform1i(gl.getUniformLocation(prog,['base','cloud','shore'][i]),i)
 let T=gl.TEXTURE_2D;gl.bindTexture(T,gl.createTexture());gl.texParameteri(T,gl.TEXTURE_WRAP_T,i===1?gl.REPEAT:gl.CLAMP_TO_EDGE)
 gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
 })
 draw=(x,y)=>{gl.uniform1f(clock,time);gl.uniform1f(weather,windTime);gl.viewport(0,0,cv.width,cv.height);gl.uniform4f(v,yaw,pitch,x,y);gl.drawArrays(gl.TRIANGLES,0,3)}
 }else{
 const ctx=cv.getContext('2d'),src=document.createElement('canvas');src.width=4096;src.height=2048
 let sc=src.getContext('2d'),pixels,stamp=-1
 src.height=1024
 // Reduced-resolution cloud deck for the Canvas fallback.
 const layer=document.createElement('canvas')
 layer.width=1024;layer.height=256
 const lc=layer.getContext('2d')
 lc.drawImage(images[1],0,0)
 const cells=lc.getImageData(0,0,256,256).data,deck=lc.createImageData(1024,256)
 function noise(x,y){
   let u=Math.floor(x),v=Math.floor(y),a=(u&255)*4,b=((u+1)&255)*4,c=(v&255)*1024,d=((v+1)&255)*1024
   x-=u;y-=v;x*=x*(3-2*x);y*=y*(3-2*y)
   return ((cells[a+c]*(1-x)+cells[b+c]*x)*(1-y)+(cells[a+d]*(1-x)+cells[b+d]*x)*y)/255
 }
 let dx=[],dz=[]
 for(let i=0;i<1024;i++){dx.push(Math.sin((i-512)*PI/512));dz.push(Math.cos((i-512)*PI/512))}
 const clamp=n=>Math.min(1,Math.max(0,n))
 function clouds(t){
   for(let j=0,k=0;j<256;j++){
     let h=(256-j)*PI/512,y=Math.sin(h),r=2.1*Math.cos(h)/(y+Math.sqrt(y*y+.0273))
     let limit=.49+.24*clamp(Math.max((.31-y)*5,(y-.51)*4))
     for(let i=0;i<1024;i++,k+=4){
       let x=r*dx[i]-.008*t,z=r*dz[i]+.003*t
       let large=noise(x*1.26+8,z*1.26+t*.009+4)
       let a=noise(x*6+4,z*6+7),b=noise(x*14+8,z*14-.02*t),c=noise(x*31+t*.04,z*31)
       let n=.55*a+.29*b+.16*c+.34*(large-.5)
       let warm=clamp((.71-y)*2.3)*(.78+.22*dz[i])
       let light=clamp(.6+(noise(x*6+4,z*6+7.38)-a)*2.3-(n-limit)*1.9)
       deck.data[k]=29+warm*(95+156*light)
       deck.data[k+1]=38+warm*(19+94*light)
       deck.data[k+2]=79+warm*(16+44*light)
       deck.data[k+3]=230*clamp((n-limit)*5)
     }
   }
   lc.putImageData(deck,0,0)
 }
 draw=(a,b)=>{
 if(stamp!==time){
 stamp=time
 sc.drawImage(images[0],0,0)
 sc.globalAlpha=.87+.13*Math.sin(time*2)
 sc.drawImage(images[2],0,0,4096,820,0,0,4096,820)
 clouds(windTime)
 sc.globalAlpha=1;sc.drawImage(layer,0,0,4096,1024)
 sc.globalAlpha=1;sc.drawImage(images[2],0,820,4096,204,0,820,4096,204)
 pixels=new Uint32Array(sc.getImageData(0,0,4096,1024).data.buffer)
 }
  let w=cv.width,h=cv.height,f=ctx.createImageData(w,h),to=new Uint32Array(f.data.buffer),s=Math.sin(pitch),c=Math.cos(pitch)
 for(let j=0,k=0;j<h;j++){
 let y=(1-2*j/h)*b,z=c-y*s,r=y*c+s
 for(let i=0;i<w;i++){
 let x=(2*i/w-1)*a,u=Math.floor(2048+(Math.atan2(x,z)+yaw)*2048/PI)&4095
 let v=Math.min(2047,Math.floor(1024-Math.atan2(r,Math.hypot(x,z))*2048/PI))
 if(v<1024)to[k++]=pixels[v*4096+u]
 else{
 let d=v-1024,sy=Math.max(0,1023-d+Math.round(Math.sin(d*1.43+time*2+Math.sin(u*.03))*Math.min(d*.25,13)))
 let col=pixels[sy*4096+u],f=.66*Math.exp(-d/180)
 to[k++]=0xff000000|((9+((col&255)-9)*f)|0)|((14+(((col>>8)&255)-14)*f)<<8)|((33+(((col>>16)&255)-33)*f)<<16)
 }
 }}ctx.putImageData(f,0,0)}
 }}
function resize(){
 let scale=Math.min(devicePixelRatio,(gl?1200:680)/Math.max(innerWidth,innerHeight))
 cv.width=Math.round(innerWidth*scale);cv.height=Math.round(innerHeight*scale);dirty=true
}
onresize=resize;resize()
function tick(t){
 if(moving){let dt=Math.min(200,t-last)*.001;time+=dt;windTime+=dt*rate;if(t-painted>=(gl?30:100))dirty=true}
 if(auto){yaw+=Math.min(60,t-last)*.000055;dirty=true}
 last=t
 if(ready&&dirty){
 let f=.59/zoom*Math.min(1.32,Math.max(1,1.6*innerHeight/innerWidth))
 draw(f*innerWidth/innerHeight,f);dirty=false;painted=t
 }
 requestAnimationFrame(tick)
}
function change(){
 pitch=Math.max(-PI/2,Math.min(PI/2,pitch));zoom=Math.max(.75,Math.min(3,zoom))
 $('output').value=Math.round(zoom*100)+'%';dirty=true
}
function spin(on){
 auto=on;$('#play').innerHTML=icon(on?'M8 5V19M16 5V19':'M6 4L19 12L6 20Z')+(on?'停止环视':'自动环视')
}
spin(false);change()
$('#home').onclick=()=>{spin(false);yaw=startYaw;pitch=.55;zoom=1;change()}
$('#play').onclick=()=>spin(!auto)
$('#plus').onclick=()=>{zoom+=.25;change()}
$('#minus').onclick=()=>{zoom-=.25;change()}
$('#hide').onclick=()=>{
 const h=document.body.classList.toggle('hidden'),label=h?'显示界面':'隐藏界面'
 $('#hide').title=label;$('#hide').setAttribute('aria-label',label)
}
if(!document.fullscreenEnabled)$('#full').style.display='none'
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
document.onfullscreenchange=()=>{$('#full').title=document.fullscreenElement?'退出全屏':'全屏'}
let pts=new Map()
const dist=()=>{let [a,b]=pts.values();return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);spin(false);$('p').style.opacity=0}
cv.onpointermove=e=>{
 let old=pts.get(e.pointerId);if(!old)return
 if(pts.size===2){let d=dist();pts.set(e.pointerId,e);zoom*=dist()/d}
 else{let f=1.35/innerHeight/zoom;yaw-=(e.clientX-old.clientX)*f;pitch+=(e.clientY-old.clientY)*f;pts.set(e.pointerId,e)}
 change()
}
cv.onlostpointercapture=cv.onpointerup=cv.onpointercancel=e=>pts.delete(e.pointerId)
cv.onwheel=e=>{e.preventDefault();zoom*=Math.exp(-e.deltaY*.001);change()}
onkeydown=e=>{
 if(e.key.startsWith('Arrow')){e.preventDefault();spin(false);yaw+=({ArrowRight:.08,ArrowLeft:-.08}[e.key]||0);pitch+=({ArrowUp:.08,ArrowDown:-.08}[e.key]||0);change()}
}
Promise.all(['dusk.jpg','noise.png','shore.png'].map((name,i)=>new Promise((resolve,reject)=>{
 let im=images[i]=new Image();im.onload=resolve;im.onerror=reject;im.src=name
}))).then(()=>{
 setup();ready=true;$('p').textContent=matchMedia('(pointer: coarse)').matches?'单指环顾 · 双指缩放':'拖动环顾 · 滚轮缩放';requestAnimationFrame(tick)
}).catch(e=>{console.error(e);$('p').textContent='全景加载失败，请刷新重试'})
