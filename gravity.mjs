export const mu=[132712440041.2794,22031.868551,324858.592,398600.435507,42828.375816,126712764.1,37940584.8418,5794556.4,6836527.10058,4902.800118,975.5,62.63,1108,267,207]
export const epoch=Date.UTC(2026,0,1), limit=1826, AU=149597870.7
// Pairwise Newtonian acceleration in km/s², integrated with velocity Verlet.
export class System {
 constructor(seed){
  this.seed=seed
  this.reset()
 }
 reset(){
  this.b=this.seed.map(row=>Float64Array.from(row))
  this.a=this.b.map(()=>new Float64Array(3))
  this.t=0
  this.gravity()
 }
 gravity(){
  const {a,b}=this
  for(const v of a)v.fill(0)
  for(let i=0;i<b.length;i++)for(let j=0;j<i;j++){
   const x=b[j][0]-b[i][0],y=b[j][1]-b[i][1],z=b[j][2]-b[i][2]
   const r2=x*x+y*y+z*z, f=1/(r2*Math.sqrt(r2))
   for(let k=0;k<3;k++){
    const d=(b[j][k]-b[i][k])*f
    a[i][k]+=mu[j]*d
    a[j][k]-=mu[i]*d
   }
  }
 }
 advance(days){
  const n=Math.ceil(Math.abs(days)*48), h=days*86400/n
  const {a,b}=this
  for(let s=0;s<n;s++){
   for(let i=0;i<b.length;i++)for(let k=0;k<3;k++){
    b[i][k+3]+=a[i][k]*h/2
    b[i][k]+=b[i][k+3]*h
   }
   this.gravity()
   for(let i=0;i<b.length;i++)for(let k=0;k<3;k++)b[i][k+3]+=a[i][k]*h/2
  }
  this.t+=days
 }
}
