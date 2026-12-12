function canvas(w,h=w){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el.getContext('2d')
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
