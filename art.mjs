function canvas(w,h=w){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el.getContext('2d')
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
