(()=>{
 const play=$('#play'),mode=$('#compare'),panel=$('#tuning'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const materials=[...document.querySelectorAll('#handModes button')];
 function selectMaterial(selected){
  const level=Number(selected.dataset.ink);
  $('#paper').setAttribute('mask',level===1?'none':'url(#holes)');
  $('#blueHands').setAttribute('opacity',level);
  for(const button of materials)button.setAttribute('aria-pressed',String(button===selected));
 }
 materials.forEach(button=>button.onclick=()=>selectMaterial(button));
 const switches=[...panel.querySelectorAll('input')];
 let enabled=!reduce.matches,playing=false,last=0;
 function sync(){
  mode.textContent=enabled?'试作':'原版';
  mode.setAttribute('aria-pressed',String(enabled));
  for(const el of switches)settings[el.id]=enabled&&el.checked;
 }
 function stop(){playing=false;play.textContent='播放';last=0}
 function toggle(){
  if(playing)return stop();
  if(progress>.995)window.scrollTo(0,0);
  playing=true;play.textContent='暂停';last=0;
 }
 advancePlayback=function playFrame(ms){
  if(playing&&ready){
   const page=document.documentElement,max=Math.max(1,page.scrollHeight-page.clientHeight);
   if(!last){last=ms;playFrame.t=scrollY/Math.max(1,max)}
   playFrame.t+=Math.min(80,ms-last)/13000;last=ms;
   window.scrollTo(0,Math.round(max*Math.min(1,playFrame.t)));
   if(playFrame.t>=1)stop();
   return Math.min(1,playFrame.t);
  }
  return null;
 };
 mode.onclick=()=>{enabled=!enabled;sync()};
 panel.onchange=()=>{enabled=true;sync()};
 $('#options').onclick=()=>{panel.hidden=!panel.hidden;$('#options').setAttribute('aria-expanded',!panel.hidden)};
 play.onclick=toggle;
 $('#rewind').onclick=()=>{stop();window.scrollTo(0,0);toggle()};
 for(const event of ['wheel','touchstart','pointerdown'])window.addEventListener(event,e=>{if(!e.target.closest('#review,#handModes'))stop()},{passive:true});
 window.addEventListener('keydown',e=>{
  if(!isDebug()||e.target.matches('button,input,textarea')||root.contains('editing'))return;
  if(e.key===' '){e.preventDefault();toggle()}
  else if(e.key.toLowerCase()==='a')mode.click();
  else stop();
 });
 const isDebug=()=>location.hash==='#debug';
 function updateDebug(){
  const show=isDebug();
  document.documentElement.classList.toggle('debug',show);
  if(!show){
   stop();
   enabled=!reduce.matches;
   switches.forEach(el=>el.checked=true);
   panel.hidden=true;$('#options').setAttribute('aria-expanded','false');
   selectMaterial(materials.find(el=>el.dataset.ink==='0'));
  }
  sync();
 }
 window.addEventListener('hashchange',updateDebug);
 reduce.addEventListener('change',()=>{enabled=!reduce.matches;sync()});
 updateDebug();
})();
