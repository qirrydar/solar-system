import {System,mu,limit} from './gravity.mjs'
import seed from './initial.json' with {type:'json'}
import ref from './reference.json' with {type:'json'}
import assert from 'node:assert/strict'
const sys=new System(seed)
assert.equal(seed.length,mu.length)
const maxima=[0,0]
for(let t=10;t<=limit;t+=10){
 sys.advance(10)
 for(let i=1;i<seed.length;i++){
  const c=i===9?3:0
  for(const offset of [0,3]){
   let err=0,len=0
   for(let k=offset;k<offset+3;k++){
    const v=ref[i][t/10][k]-ref[c][t/10][k]
    err+=(sys.b[i][k]-sys.b[c][k]-v)**2
    len+=v*v
   }
   const e=Math.sqrt(err/len)
   assert(e<0.05,JSON.stringify({t,i,offset,e}))
   maxima[offset/3]=Math.max(maxima[offset/3],e)
  }
 }
}
console.log('Maximum relative position and velocity errors (%)',maxima.map(x=>100*x))
