// The terminal shares the title's SVG, palette, opacity and position behind the figure.
const baseline=(()=>{
 const field=document.querySelector('#typeField'),title=field.querySelector('g');
 const stream=document.createElementNS(field.namespaceURI,'g');
 stream.setAttribute('aria-hidden','true');
 stream.style.cssText='font:500 19px JetBrains,monospace;letter-spacing:0;white-space:pre;stroke-width:.7';
 field.append(stream);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const lines=[
  '> BASELINE TEST   /   RESPONSE CHANNEL OPEN',
  'RECITE YOUR BASELINE.',
  'CELLS.',
  'WHEN YOU ARE HELD, DO YOU FEEL THE WEIGHT OF ANOTHER?',
  'HELD.',
  'WHICH OF THESE HANDS DID YOU REACH FOR FIRST?',
  'HANDS.',
  "WHAT'S IT LIKE TO HOLD THE HAND OF SOMEONE YOU LOVE?",
  'INTERLINKED.',
  'DO YOU REMEMBER THEIR OWNERS?',
  'OWNERS.',
  'IF I TAKE MY HAND AWAY, WHERE DOES THE WARMTH GO?',
  'AWAY.',
  'IF YOU CLOSE YOUR EYES, WHO SEES THROUGH THEM?',
  'EYES.',
  'DREADFULLY DISTINCT.',
  'DARK.',
  'CAN YOU RECOGNIZE A MEMORY THAT WAS GIVEN TO YOU?',
  'GIVEN.',
  'DO YOU REMEMBER A FACE BEFORE YOU HAD A NAME?',
  'A FACE.',
  'WHEN YOU ARE MADE TO BE LOVED, DO YOU REMEMBER BEING ALONE?',
  'ALONE.',
  'DO YOU DREAM ABOUT BEING INTERLINKED?',
  'INTERLINKED.',
  'IF NO ONE IS WATCHING, ARE YOU STILL HERE?',
  'HERE.',
  'WHEN YOU SAY I, WHO IS SPEAKING?',
  'I.',
  'WITHIN CELLS INTERLINKED.',
  '> RESPONSE RECORDED   /   REPEAT FROM THE BEGINNING'
 ];
 const rows=Array.from({length:48},(_,i)=>{
  const row=document.createElementNS(field.namespaceURI,'text');
  row.setAttribute('x',36);row.setAttribute('y',64+i*23);
  stream.append(row);return row;
 });
 let active=false,count=0,next=0;
 function print(n){
  // Fade with actual coverage, independent of pauses between bursts.
  if(count<rows.length)title.style.opacity=Math.max(0,1-(count+n)/rows.length);
  count+=n;
  const first=Math.max(0,count-rows.length);
  for(let i=0;i<Math.min(rows.length,count);i++){
   const k=first+i;
   rows[i].textContent=(k%0x100000).toString(16).toUpperCase().padStart(5,'0')+'  '+lines[k%lines.length];
  }
 }
 function toggle(on){
  if(on===active)return;
  active=on;
  title.style.transition=reduced.matches?'none':on?'opacity .16s linear':'opacity .24s';
  field.setAttribute('aria-label',on?'Baseline test':'You look lonely');
  if(on){
   count=0;next=performance.now()+80;
   for(const row of rows)row.textContent='';
   stream.style.transition='none';stream.style.opacity=1;
   // Paint the first burst over the title in this same frame.
   print(reduced.matches?rows.length:6);
  }else{
   title.style.opacity=1;
   stream.style.transition=reduced.matches?'none':'opacity .24s';
   stream.style.opacity=0;
  }
 }
 function tick(ms){
  if(!active||ms<next||field.dataset.tone==='3')return;
  if(reduced.matches){if(count<rows.length)print(rows.length-count);return}
  const batch=1+Math.floor(Math.random()*4);
  print(batch);
  next=ms+55+Math.random()*90+(Math.random()<.12?170:0);
 }
 return {toggle,tick};
})();
