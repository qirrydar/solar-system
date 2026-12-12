// Transparent, deterministic corona. The photosphere itself is a WebGL mesh.
export function corona(){
 const el=document.createElement('canvas')
 el.width=el.height=1600
 const c=el.getContext('2d')
 c.translate(800,800)
 const grad=c.createRadialGradient(0,0,196,0,0,800)
 for(const [a,b] of [[0,'#fff8c6'],[.012,'#ffb744ea'],[.038,'#ff832891'],[.095,'#ff661248'],[.27,'#f85c0f1f'],[.62,'#fe490810'],[1,'#ff4a0000']])grad.addColorStop(a,b)
 c.fillStyle=grad;c.fillRect(-800,-800,1600,1600)
 let seed=814
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 c.globalCompositeOperation='lighter'
 for(let i=0;i<320;i++){
  c.rotate(rand()*Math.PI*2)
  const length=8+rand()**3*120,bend=rand()*22-11
  for(let j=0;j<36;j++){
   const y=rand()*16-8
   c.strokeStyle='rgba(255,123,36,'+(.008+rand()*.023)+')'
   c.lineWidth=.5+rand()*1.7
   c.beginPath();c.moveTo(196,y)
   c.quadraticCurveTo(203,y+bend*.3,201+length*rand()**2,y+bend)
   c.stroke()
  }
 }
 for(let i=0;i<27;i++){
  c.rotate(rand()*Math.PI*2)
  const height=7+rand()**3*54,width=5+rand()*height*.7
  for(let j=0;j<95;j++){
   const h=height*(.45+rand()*.6),w=width*(.4+rand()*.7)
   c.beginPath();c.moveTo(196,-w*.75)
   c.bezierCurveTo(200+h,-w*2,200+h*.8,w,196,w)
   c.lineWidth=.35+rand()
   c.strokeStyle='rgba(255,113,35,'+(.009+rand()*.047)+')';c.stroke()
  }
 }
 return el
}
