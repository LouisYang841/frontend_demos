(()=>{
 const data=[
  ['脸部',.055,.075,'99.8%','FACE_PRESET #01','"Everything you want to see."','',1,'Drift in blue.','漂浮在蓝色里。'],
  ['手部',.055,.755,'LOCAL','HAND_ASSET // USER_UPLOAD','"My_Daughter.obj" ♥','',1,'A hand remembers.','手还记得。'],
  ['腹部',.67,.485,'ACTIVE','BIO-REALISM PACK','• Uterus_Plugin [Installed]','• Menstruation_Sim [Toggle: ON]',0,'Under the surface.','水面之下。'],
  ['腿部',.685,.875,'98.0%','LOWER_LIMB // 98% MATCH','Fetish_Tag #04 ("so hot")','',1,'Stay a little longer.','再停留一会儿。'],
  ['左眼',.675,.145,'SCRAPED','EYEBALL // SOURCE: SCRAPED','From [Unknown_Artist].','Status: Safe. No need to worry about it.',2,'Eyes closed.','闭上双眼。'],
  ['胸部',.055,.335,'DLC','CHEST_MODULE','Physics_AI_Plugin (Paid DLC)','',0,'Breathe slowly.','慢慢呼吸。']
 ];
 const modes={box:['框线','HUD','细框','四角','虚框','无框'],line:['引线','直角','斜折','直线','曲线','关闭'],place:['定位','参考','外沿','紧凑'],copy:['文案','原版','短句','中文','仅编号'],font:['字体','混排','等宽','手写','系统'],size:['字号','小','标准','大','特大'],tone:['配色','冰白','荧光','青蓝','暖橙'],weight:['粗细','细','标准','加粗'],tag:['状态','显示','隐藏']};
 const base=()=>({box:0,line:0,place:0,copy:0,font:0,size:1,tone:0,weight:1,tag:0});
 const storage='blue.hud.v2';let configs=data.map(base),selected=-1,drag=null;
 try{const saved=JSON.parse(localStorage.getItem(storage));if(saved?.length===6)configs=saved}catch{}
 const save=()=>{try{localStorage.setItem(storage,JSON.stringify(configs))}catch{}};
 const panel=$('#studio'),leaders=$('#leaders'),brackets=$('#brackets');
 const tones=[...document.querySelectorAll('#typeOptions button')];
 function typeTone(n){
  $('#typeField').dataset.tone=n;
  tones.forEach((button,i)=>button.setAttribute('aria-pressed',i===n));
  try{localStorage.setItem('blue.type',n)}catch{}
 }
 let initial=0;try{initial=Number(localStorage.getItem('blue.type'))||0}catch{}
 typeTone(initial);tones.forEach((button,i)=>button.onclick=()=>typeTone(i));
 function svg(parent,name,attrs,content){const el=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(content!==undefined)el.textContent=content;parent.append(el);return el}
 const labels=data.map((a,i)=>svg(notes,'g',{class:'label','data-i':i}));
 const wires=data.map(()=>svg(leaders,'path',{pathLength:1,fill:'none'}));
 const accents=data.map(()=>svg(brackets,'g',{}));
 const fit=(v,a,b)=>Math.min(Math.max(a,v),b);
 function paint(i){
  const c=configs[i],d=data[i],rect=frames[i],g=labels[i],wire=wires[i],deco=accents[i];
  const {x,y,width:w,height:h}=rect.getBBox(),r=x+w,b=y+h;
  const [color,key]=[['#fff','#bfdbfe'],['#deff76','#e6ffa8'],['#8efbff','#cbffff'],['#ffd09b','#fff1d6']][c.tone];
  const thickness=[.72,1,1.75][c.weight],scale=[.85,1,1.21,1.43][c.size];
  rect.style.stroke=color;rect.style.strokeWidth=thickness*(c.box===1?1.35:1);rect.style.strokeOpacity=c.box===2||c.box===4?0:.82;
  rect.style.strokeDasharray=c.box===3?'.012 .008':'';
  deco.replaceChildren();deco.style.color=color;
  if(c.box===0||c.box===2){const k=c.box===0?10:17;
   const corners=svg(deco,'path',{d:`M${x} ${y+k}v${-k}h${k} M${r-k} ${y}h${k}v${k} M${x} ${b-k}v${k}h${k} M${r-k} ${b}h${k}v${-k}`,stroke:color});
   corners.style.strokeWidth=2.25*thickness;
  }
  if(!c.tag)svg(deco,'text',{x:x+3,y:y-4,class:'tag'},d[3]);
  const content=c.copy===0?[d[4],d[5],d[6]]:c.copy===1?[d[4],d[8]]:c.copy===2?[d[0]+' / 0'+(drawOrder[i]+1),d[9]]:[d[4]];
  g.replaceChildren();g.style.color=color;g.classList.toggle('selected',selected===i);
  const left=d[1]<.5,avail=left?258:252;
  let cursor=0;
  content.forEach((str,j)=>{
   const value=c.custom?.[j]??str;if(!value)return;
   const hand=c.font===2||(c.font===0&&j>0&&d[7]===j),size=(hand?[18,23,20]:[11.5,12.4,11.5])[j]*scale;
   const family=c.font===3?'system-ui,sans-serif':hand?'Caveat,cursive':'JetBrains,monospace';
   const opts={x:0,class:j?'value':'key'};
   const text=svg(g,'text',opts,value);
   Object.assign(text.style,{fontFamily:family,fontSize:size+'px',fontWeight:hand?700:j?400:600,fill:j?color:key,opacity:j===2?.87:1});
   const length=text.getComputedTextLength();
   if(length>avail&&value.includes(' ')){
    const words=value.split(' ');let line='';text.textContent='';
    for(const word of words){const part=line?line+' '+word:word;
     if(line&&part.length*length/value.length>avail){svg(text,'tspan',{x:0,y:cursor+size*.88},line);cursor+=size*1.08;line=word}else line=part}
    svg(text,'tspan',{x:0,y:cursor+size*.88},line);
   }else{text.setAttribute('y',cursor+size*.88);if(length>avail){text.setAttribute('textLength',avail);text.setAttribute('lengthAdjust','spacingAndGlyphs')}}
   cursor+=size*(hand?1.12:1.43);
  });
  const bounds=g.getBBox(),width=Math.max(1,bounds.width),height=Math.max(15,cursor);
  let lx=d[1]*850,ly=d[2]*1190;
  if(c.place===1){lx=left?16:834-width;ly+=i%2?20:-14}
  if(c.place===2){lx=left?x-width-28:r+28;ly=i===1?b+38:y+14}
  if(c.pos)[lx,ly]=c.pos;
  lx=fit(lx,8,842-width);ly=fit(ly,8,1182-height);
  g.setAttribute('transform',`translate(${lx} ${ly})`);g.dataset.x=lx;g.dataset.y=ly;
  const isLeft=lx+width/2<x+w/2,tx=isLeft?lx+width+7:lx-8,ty=ly+9;
  let sx=isLeft?x:r,sy=fit(ty,y+10,b-10),path='';
  const down=ly>b+10&&lx<r&&lx+width>x,up=ly+height<y-10&&lx<r&&lx+width>x;
  if(down||up){sx=x+w*.55;sy=down?b:y}
  const ex=down||up?fit(sx,lx+8,lx+width-8):tx,ey=down?ly-8:up?ly+height+4:ty;
  if(c.line!==0&&!down&&!up)sy=fit(ty+(c.line===2?16:27),y+10,b-10);
  const mx=(sx+ex)/2,my=(sy+ey)/2;
  if(c.line===0)path=down||up?`V${my}H${ex}V${ey}`:`H${mx}V${ey}H${ex}`;
  if(c.line===1)path=down||up?`L${ex-14} ${my}L${ex} ${ey}`:`L${mx} ${ey}H${ex}`;
  if(c.line===2)path=`L${ex} ${ey}`;
  if(c.line===3)path=down||up?`Q${mx+24} ${my} ${ex} ${ey}`:`C${mx} ${sy} ${mx} ${ey} ${ex} ${ey}`;
  wire.setAttribute('d',`M${sx} ${sy}${path}`);wire.style.stroke=color;wire.style.strokeWidth=thickness;
 }
 function redraw(){data.forEach((_,i)=>paint(i))}
 function btn(parent,title,active,fn){const b=document.createElement('button');b.textContent=title;b.setAttribute('aria-pressed',active);b.onclick=fn;parent.append(b)}
 function controls(){
  const targets=$('#targets'),choices=$('#choices');targets.replaceChildren();choices.replaceChildren();
  const ids=selected<0?[0,1,2,3,4,5]:[selected];
  for(const i of [-1,0,4,5,2,1,3])btn(targets,i<0?'全部':data[i][0],i===selected,()=>{selected=i;controls();redraw()});
  for(const [field,[title,...items]] of Object.entries(modes)){
   const row=document.createElement('div');row.className='options';const strong=document.createElement('strong');strong.textContent=title;row.append(strong);choices.append(row);
   items.forEach((item,n)=>btn(row,item,ids.every(i=>configs[i][field]===n&&!(field==='place'&&configs[i].pos)),()=>{
    for(const i of ids){configs[i][field]=n;if(field==='place')delete configs[i].pos;if(field==='copy')delete configs[i].custom;paint(i)}save();controls();
   }));
  }
  if(selected>=0){const i=selected;['标题','正文','附注'].forEach((title,j)=>{
   const row=document.createElement('label');row.className='options';row.textContent=title;const input=document.createElement('input');input.maxLength=85;input.placeholder=data[i][4+j]||'输入附注';input.value=configs[i].custom?.[j]??data[i][4+j];
   input.oninput=()=>{configs[i].copy=0;(configs[i].custom??={})[j]=input.value;paint(i);save()};row.append(input);choices.append(row);
  })}
 }
 function open(on){
  resetZoom();panel.hidden=!on;root.toggle('editing',on);$('#styleToggle').setAttribute('aria-expanded',on);
  if(on){controls();panel.scrollTop=0;redraw()}
  render(progress);
 }
 $('#styleToggle').onclick=()=>open(true);$('#done').onclick=()=>open(false);
 $('#reset').onclick=()=>{if(selected<0){configs=data.map(base);typeTone(0);asciiWater.reset()}else configs[selected]=base();save();controls();redraw()};
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)open(false)});
 const coords=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(marks.getScreenCTM().inverse());
 labels.forEach((g,i)=>{
  g.onpointerdown=e=>{if(panel.hidden)return;const p=coords(e);g.setPointerCapture(e.pointerId);drag={i,x:p.x-Number(g.dataset.x),y:p.y-Number(g.dataset.y)};selected=i;controls();redraw()};
  g.onpointermove=e=>{if(drag?.i!==i)return;const p=coords(e);configs[i].pos=[p.x-drag.x,p.y-drag.y];paint(i)};
  g.onlostpointercapture=()=>{drag=null;save();controls()};
 });
 redraw();render(progress);document.fonts.ready.then(redraw);
})();
