import {moon,groups,host,nameOf,position,ellipse} from './moons.mjs'
import {bodies} from './catalog.mjs'

const length=Math.hypot
const unit=v=>v.map(x=>x/length(...v))
const overviewRadius=m=>m.r?Math.min(.34,.055+.195*Math.sqrt(m.r/2650)):.029
export function localZoom(i,real){
 const m=moon(i)
 if(!m)return i===3?(real?.073:.63):i>=10?.7:1
 return real&&m.r?2.5*bodies[m.parent][2]/m.r:real?.55*bodies[m.parent][2]/m.a:2.5/overviewRadius(m)
}

// Planet-centred scene. Keep planet-relative vectors in km until projection.
export function drawSystem({view,system,w,h,cx,cy,camera,underlay,overlay,meshes,hits}){
 const {focus,selected,real,zoom,hover}=view
 const parent=host(focus),R=bodies[parent][2],t=system.t
 const compact=w<=800
 const scale=Math.min(h*.087,w*(compact?.095:.057))*zoom
 const planet=system.b[parent],sun=system.b[0]
 const light=unit([0,1,2].map(j=>sun[j]-planet[j]))
 const coords=new Map([[parent,[0,0,0]]])
 const earth=parent===3
 const stretch=m=>real?1/R:(1.35+Math.log2(m.a/R)*1.13)/m.a
 for(const i of groups[parent]){
  const m=moon(i)
  if(i===9){
   coords.set(i,Array.from(system.b[9].slice(0,3),(x,j)=>(x-planet[j])*(real?1/R:5/384400)))
  }else coords.set(i,position(m,t).map(x=>x*stretch(m)))
 }
 const origin=coords.get(focus)
 function project(p){
  const x=(p[0]-origin[0])*scale,y=(p[1]-origin[1])*scale,z=(p[2]-origin[2])*scale
  const comp=k=>x*camera[k]+y*camera[k+3]+z*camera[k+6]
  return [cx+comp(0),cy-comp(1),comp(2)]
 }
 const items=[],labels=[]
 for(const [i,p] of coords){
  const m=moon(i)
  const [x,y,z]=project(p)
  const active=i===selected||i===hover
  const prominent=!m||m.r>=150||groups[parent].length<=5
  const r=scale*(i===9?1737.4/R:!m?1:real?(m.r||0)/R:overviewRadius(m))
  if(earth&&i===9&&view.orbits){
   const b=system.b[9],v=Array.from(b.slice(3),(x,j)=>x-planet[j+3])
   const [a,d,c]=p,[l,k,n]=v
   const normal=unit([d*n-c*k,c*l-a*n,a*k-d*l])
   const [u,f,g]=normal,side=[f*c-g*d,g*a-u*c,u*d-f*a]
   const distance=length(a,d,c),gm=403503.2356
   const L=length(d*n-c*k,c*l-a*n,a*k-d*l)/(real?1/R:5/384400)
   const semilatus=L*L/gm
   const ex=semilatus*(real?1/R:5/384400)/distance-1
   const ey=-(a*l+d*k+c*n)/distance*L/gm
   underlay.beginPath()
   for(let j=0;j<=180;j++){
    const ca=Math.cos(j*Math.PI/90),sa=Math.sin(j*Math.PI/90)
    const factor=(1+ex)/(1+ex*ca+ey*sa)
    const [x,y]=project(p.map((v,k)=>(ca*v+sa*side[k])*factor))
    underlay.lineTo(x,y)
   }
   underlay.strokeStyle='#a2add080';underlay.stroke()
  }
  if(m&&view.orbits&&(active||prominent)&&scale*m.a*stretch(m)<w*80){
   underlay.beginPath()
   const start=Math.min(t,1826-m.P)
   for(let j=0;j<=128;j++){
    const v=m.track?position(m,start+j*m.P/128):ellipse(m,Math.PI*j/64)
    const [a,b]=project(v.map(c=>c*stretch(m)))
    underlay.lineTo(a,b)
   }
   underlay.strokeStyle=active?'#ba9affb0':'#a2add04a'
   underlay.lineWidth=active?1.5:1;underlay.stroke()
  }
  if(x<-2.5*r-60||y<-2.5*r-60||x>w+2.5*r+60||y>h+2.5*r+60)continue
  if(r>=.45)items.push({i:m?12:i,x,y,z,r,light,satellite:m})
  const hitRadius=Math.max(m?6:14,r+3)
  labels.push({i,x,y,z,r,hitRadius,active,prominent})
 }
 meshes.render(items,camera,w,h,t)
 labels.sort((a,b)=>a.z-b.z)
 const placed=[]
 for(const o of labels){
  const {i,x,y,z,r,active,hitRadius}=o
  if(labels.some(a=>a.z>z&&length(x-a.x,y-a.y)+r<a.r))continue
  hits.push([x,y,hitRadius,i])
  if(r<.45||active){
   overlay.beginPath();overlay.arc(x,y,r+(active?6:2),0,Math.PI*2)
   overlay.strokeStyle=active?'#b59aff':'#abbbea99';overlay.lineWidth=active?1.65:1;overlay.stroke()
  }
 }
 for(const o of labels.sort((a,b)=>Number(b.active)-Number(a.active)||b.r-a.r)){
  const {i,x,y,r,active,prominent}=o
  if(!active&&(!view.labels||!prominent||!hits.some(h=>h[3]===i)))continue
  const label=nameOf(i),ty=y+(i===6?1.55:1)*r+21
  overlay.font='500 '+(compact?11:14)+'px Segoe UI,sans-serif'
  const width=overlay.measureText(label).width+18
  if(!active&&placed.some(([a,b,c])=>Math.abs(a-x)<(c+width)/2&&Math.abs(b-ty)<26))continue
  placed.push([x,ty,width])
  overlay.fillStyle=active?'#b59aff':'#090a17b0';overlay.beginPath()
  overlay.roundRect(x-width/2,ty-12,width,24,12);overlay.fill()
  overlay.textAlign='center';overlay.textBaseline='middle'
  overlay.fillStyle=active?'#110d22':'#eef0ff';overlay.fillText(label,x,ty)
  hits.push([x,ty,width/2,i,true])
 }
}
