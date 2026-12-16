// One clock for the pressure cues. Use poster units (850 × 1190).
function pressureRig(hands){
 const limit=x=>Math.max(0,Math.min(1,x)),ease=x=>limit(x)**2*(3-2*limit(x));
 const states=hands.map(()=>({previous:0,stamp:-Infinity}));
 let depth=0,last=null;
 return (t,ms,options)=>{
  const dt=last===null?0:Math.min(70,ms-last);last=ms;
  let load=0,impact=0,pull=0;
  const poses=hands.map(({start,end,ax,bearing},i)=>{
   const u=limit((t-start)/(end-start)),s=states[i],side=ax>856?-1:1;
   if(s.previous<.76 && u>=.76 && options.grip)s.stamp=ms;
   if(u<.65||!options.grip)s.stamp=-Infinity;
   s.previous=u;
   const age=limit((ms-s.stamp)/510);
   const press=ease(age/.31)*(1-ease((age-.31)/.69))*ease((u-.65)/.11);
   const contact=ease((u-.45)/.55);
   impact+=press;load+=contact;pull+=side*press;
   // Extend from the wrist, open slightly, then draw the fingers inward.
   const reach=options.grip?ease(u/.84):ease(u);
   const spread=options.grip?Math.sin(Math.PI*ease((u-.34)/.59)):0;
   return {along:reach*(1+.035*spread-.043*press),
    across:Math.sqrt(reach)*(1.3-.3*reach)*(1+.077*spread-.085*press),
    turn:side*(.038*spread+.029*press),bearing};
  });
  const weight=load/hands.length;
  depth+=(weight-depth)*(1-Math.exp(-dt/155));
  const sink=options.sink?1:0;
  const wave=Math.sin(ms*2*Math.PI/7200);
  const x=sink*(2.2*Math.sin(ms*.0016)*Math.sin(Math.PI*depth)+pull*1.6);
  const y=3.332*wave*(1-.79*sink*depth)+sink*(-15+38*depth+Math.min(4,impact*2.6));
  const flutter=options.lines?Math.min(.86,.43*weight+.43*Math.min(1,impact)):0;
  const key=[0,1,2,1,0,2,0,1,2,0,2,1][Math.floor(ms/100)%12];
  return {x,y,poses,flutter,key};
 };
}
