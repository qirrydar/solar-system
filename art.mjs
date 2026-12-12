import {bodies} from './catalog.mjs'
const tau=2*Math.PI
function canvas(w,h=w){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el.getContext('2d')
}
async function pixels(name){
 const img=new Image()
 img.src='assets/'+name+'.jpg'
 await img.decode()
 const c=canvas(2048,1024)
 c.drawImage(img,0,0,2048,1024)
 return c.getImageData(0,0,2048,1024).data
}
// Orthographic ray/sphere intersection, equirectangular sampling and limb light.
export async function makeArt(){
 const clouds=await pixels('clouds')
 const textures=new Map()
 return Promise.all(bodies.map(async ([name,key],i)=>{
  if(!textures.has(key))textures.set(key,pixels('2k_'+key))
  const src=await textures.get(key)
  const n=768, c=canvas(n), im=c.createImageData(n,n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=(x+.5)*2/n-1,v=(y+.5)*2/n-1,z=Math.sqrt(1-u*u-v*v)
   if(!(z>=0))continue
   const lon=Math.atan2(u,z),lat=Math.asin(v)
   const a=4*((Math.floor(1024+lon*2048/tau+(i===3?150:0))&2047)+Math.floor(512+lat*2048/tau)*2048)
   const light=i===0?1.32+.15*z:.085+1.26*Math.pow(Math.max(0,.64*z-.67*u-.38*v),.64)
   const air=(1-z)**3
   const cloud=i===3?clouds[a]/290:0
   const b=4*(y*n+x)
   for(let j=0;j<3;j++){
    let color=src[a+j]
    if(i===3)color=(color*[.87,1.19,1.55][j]+[0,10,26][j])*(1-cloud)+255*cloud
    if(i===0)color=color*[1.45,.94,.46][j]
    if(i>=10)color*=[1.35,1.12,1][j]
    im.data[b+j]=color*light+air*(i===3?[45,116,230][j]:26)
   }
   im.data[b+3]=255
  }
  c.putImageData(im,0,0)
  if(i!==6)return c.canvas
  const rings=canvas(1800,920)
  rings.translate(900,460);rings.rotate(-.27)
  for(let half=0;half<2;half++){
   if(half)rings.drawImage(c.canvas,-384,-384)
   for(let r=430;r<864;r++){
    rings.strokeStyle='rgba(232,211,172,'+((r>748&&r<770?.05:r<520?.14:.47)+.10*Math.sin(r*2)+.09*Math.sin(r*.23))+')'
    rings.lineWidth=2;rings.beginPath();rings.ellipse(0,0,r,r*.27,0,half?0:Math.PI,half?Math.PI:tau);rings.stroke()
   }
  }
  return rings.canvas
 }))
}
export function stars(ctx,w,h){
 let seed=127
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 ctx.fillStyle='#04050d';ctx.fillRect(0,0,w,h)
 for(let i=0;i<220;i++){
  const x=rand()*w,y=h*(.84-.68*x/w+(rand()+rand()-1)*.52),r=(.03+.31*rand())*w
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,i%3?'#4236960b':'#22499610');g.addColorStop(1,'#14153000')
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 for(let i=0;i<w*h/170;i++){
  const x=rand()*w,y=rand()*h,r=.24+rand()**8*1.35
  ctx.globalAlpha=.12+rand()*.78
  ctx.fillStyle=i%4?'#dce1ff':'#8cb9ff'
  if(r>1.45){ctx.shadowBlur=6;ctx.shadowColor='#9facff'}
  ctx.fillRect(x,y,r,r);ctx.shadowBlur=0
 }
 ctx.globalAlpha=1
}
export function corona(){
 const c=canvas(900)
 c.translate(450,450)
 const grad=c.createRadialGradient(0,0,89,0,0,450)
 for(const [a,b] of [[0,'#fff6b8'],[.04,'#ffb32aee'],[.1,'#ff82168a'],[.28,'#ff620032'],[.6,'#fa440913'],[1,'#fc440000']])grad.addColorStop(a,b)
 c.fillStyle=grad;c.fillRect(-450,-450,900,900)
 for(let i=0;i<4500;i++){
  c.rotate(2.4);c.fillStyle='#ffae3209';c.fillRect(94,-1,4+Math.random()**5*70,2)
 }
 return c.canvas
}
