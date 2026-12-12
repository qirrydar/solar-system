import {drawSystem,localZoom} from './systems.mjs'
import {groups,host} from './moons.mjs'
import {bodies} from './catalog.mjs'
import {AU,mu} from './gravity.mjs'
import {corona} from './art.mjs?v=solar3'
const {cos,sin,hypot,PI}=Math
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=v=>v.map(x=>x/hypot(...v))
const overview=[0,106,166,237,304,432,548,670,780,35,879,362,1050,925,970]
const sizes=[52,6,11,15,10,38,31,20,19,4,6,4,5,4,4]
const glow=corona()
const belt=Array.from({length:3900},()=>[Math.random()*PI*2,328+Math.random()*68,(Math.random()-.5)*23,Math.random()*1.5+.25])
export function setup(view,meshes,system,drawSky){
 const [paths,models,space]=['paths','models','space'].map(id=>document.getElementById(id))
 const overlay=space.getContext('2d'),underlay=paths.getContext('2d')
 let w,h,scale,hits=[]
 function resize(){
  w=innerWidth;h=innerHeight
  const d=Math.min(devicePixelRatio,2)
  for(const c of [paths,space]){
   c.width=w*d;c.height=h*d;c.getContext('2d').scale(d,d)
  }
  models.width=w*d;models.height=h*d

 }
 resize();addEventListener('resize',resize)
 function draw(){
  let ctx=underlay
  overlay.clearRect(0,0,w,h)
  ctx.clearRect(0,0,w,h);hits=[]
  const {yaw,pitch,roll,zoom,real,focus,selected}=view
  const mobile=w<=800
  scale=Math.min(mobile?w/800:w/1540,h/940)
  const f=scale*zoom
  const pos=system.b.map((v,i)=>Array.from(v,(x,k)=>x-system.b[i===9?3:0][k]))
  const factor=i=>real?24/AU:i?overview[i]/(bodies[i][3]*AU):0
  const coords=pos.map((v,i)=>v.slice(0,3).map(x=>x*factor(i)))
  for(let k=0;k<3;k++)coords[9][k]+=coords[3][k]
  const [ox,oy,oz]=coords[host(focus)===3?focus:host(focus)]
  const cx=w*(mobile||selected<0?.5:.596)+view.x,cy=h*(mobile&&selected>=0?.405:.515)+view.y
  const camera=[[cos(yaw),sin(yaw),0],[-sin(yaw),cos(yaw),0],[0,0,1]].flatMap(([a,b,z])=>{
   const up=b*sin(pitch)+z*cos(pitch)
   return [a*cos(roll)+up*sin(roll),up*cos(roll)-a*sin(roll),z*sin(pitch)-b*cos(pitch)]
  })
  drawSky(camera,w,h,view.x,view.y)
  if(host(focus)>=3&&focus!==9&&groups[host(focus)]?.length){
   drawSystem({view,system,w,h,cx,cy,camera,underlay,overlay,meshes,hits})
   return
  }
  function project([x,y,z]){
   x-=ox;y-=oy;z-=oz
   const a=x*cos(yaw)-y*sin(yaw),b=x*sin(yaw)+y*cos(yaw)
   const d=-b*sin(pitch)-z*cos(pitch)
   return [cx+f*(a*cos(roll)-d*sin(roll)),cy+f*(d*cos(roll)+a*sin(roll)),z*sin(pitch)-b*cos(pitch)]
  }
  const visible=i=>i<10||view.dwarfs||selected===i
  if(view.orbits)for(let i=1;i<pos.length;i++){
   if(!visible(i)||i===9&&!real&&zoom<2)continue
   const r=pos[i].slice(0,3),v=pos[i].slice(3),L=cross(r,v),a=unit(r),b=unit(cross(L,r))
   const gm=mu[i]+mu[i===9?3:0],p=hypot(...L)**2/gm
   const e=cross(v,L).map((x,k)=>x/gm-a[k])
   const o=i===9?coords[3]:coords[0]
   ctx.beginPath()
   for(let j=0;j<=360;j++){
    const t=j*PI/180,u=a.map((x,k)=>x*cos(t)+b[k]*sin(t))
    const dist=p*factor(i)/(1+u.reduce((s,x,k)=>s+x*e[k],0))
    const [x,y]=project(u.map((x,k)=>x*dist+o[k]))
    ctx.lineTo(x,y)
   }
   ctx.lineWidth=i===selected?1.45:1
   ctx.strokeStyle=i===selected?'#a99affce':'#a2add049';ctx.stroke()
  }
  if(view.belt&&!real){
   ctx.fillStyle='#cec9c576'
   for(const [a,r,z,s] of belt){
    const t=a+system.t*.004*(360/r)**1.5
    const [x,y]=project([cos(t)*r,sin(t)*r,z])
    ctx.fillRect(x,y,s*scale,s*scale)
   }
  }
  const points=coords.map((p,i)=>[...project(p),i]).sort((a,b)=>a[2]-b[2])
  const labels=[],items=[]
  ctx=overlay
  const [sx,sy,sz]=points.find(p=>p[3]===0)
  const sunRadius=sizes[0]*f**.65
  for(const [x,y,z,i] of points){
   if(!visible(i))continue
   let r=real?bodies[i][2]*24/AU*f:sizes[i]*scale**.65*zoom**.65
   if(!real&&i&&i!==focus&&z>sz){
    const t=Math.min(1,Math.max(0,(hypot(x-sx,y-sy)-sunRadius)/(r*1.55)))
    const transit=Math.min(r,Math.max(1.4,sunRadius*bodies[i][2]/bodies[0][2]))
    r=transit+(r-transit)*t*t*(3-2*t)
   }
   if(x<-3*r-70||y<-3*r-40||x>w+3*r+70||y>h+3*r+40)continue
   if(i===0&&r>.1){
    underlay.save();underlay.translate(x,y)
    underlay.rotate(roll+yaw*.24+system.t*.13)
    underlay.drawImage(glow,-r*4,-r*4,r*8,r*8)
    underlay.restore()
   }
   const rh=i===6?r*1.65:r
   if(r>.15){
    const light=i?unit([0,1,2].map(k=>system.b[0][k]-system.b[i][k])):[0,0,1]
    items.push({i,x,y,z:z*f,r,light})
   }
   if((i===selected||view.hover===i)&&r<75){
    ctx.strokeStyle='#c2abff';ctx.lineWidth=1.6;ctx.beginPath()
    ctx.arc(x,y,r+7,0,2*PI);ctx.stroke()
   }
   if(i===9&&zoom<1.6&&selected!==9){hits.push([x,y,Math.max(4,r),i]);continue}
   hits.push([x,y,Math.max(12,r+6),i])
   if(view.labels||i===selected)labels.push([x,y+(i===1&&y<cy?-1:1)*(Math.max(rh,4)+(i===selected?23:17)),i])
  }
  meshes.render(items,camera,w,h,system.t)
  for(const [x,y,i] of labels){
   if(items.some(p=>p.i!==i&&hypot(x-p.x,y-p.y)<p.r+12))continue
   const active=i===selected
   ctx.font=(active?'600 ':'500 ')+(mobile?11:14)+'px Segoe UI, sans-serif'
   ctx.textAlign='center';ctx.textBaseline='middle'
   const name=bodies[i][0],width=ctx.measureText(name).width+22
   if(active){
    ctx.fillStyle='#ad96ff';ctx.beginPath();ctx.roundRect(x-width/2,y-13,width,26,13);ctx.fill()
   }else{ctx.shadowColor='#03040a';ctx.shadowBlur=5}
   ctx.fillStyle=active?'#151128':'#e0e0ed';ctx.fillText(name,x,y);ctx.shadowBlur=0
   hits.push([x,y,width/2,i,true])
  }
 }
 return {draw,hit:(x,y)=>hits.findLast(([a,b,r,i,label])=>label?Math.abs(x-a)<r&&Math.abs(y-b)<13:hypot(x-a,y-b)<r)?.[3]??-1,
 closeZoom:i=>{
  if(host(i)>=3&&i!==9&&groups[host(i)]?.length)return localZoom(i,view.real)
  const radius=Math.min(innerWidth*.19,innerHeight*.22)/(i===6?1.85:1)
  return view.real?radius*AU/(24*bodies[i][2]*scale):(radius/sizes[i])**(1/.65)/scale
 }}
}
