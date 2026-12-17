const c=require('@napi-rs/canvas').createCanvas(256,256),ctx=c.getContext('2d'),m=ctx.createImageData(256,256)
let seed=3721
const grid=Uint8Array.from({length:65536},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24})
for(let i=0;i<65536;i++){
 m.data[i*4]=grid[i]
 m.data[i*4+1]=grid[(((i>>8)+17)&255)*256+((i+37)&255)]
 m.data[i*4+3]=255
}
ctx.putImageData(m,0,0)
require('fs').writeFileSync(__dirname + '/noise.png',c.toBuffer('image/png'))
