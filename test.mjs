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
import {readFileSync} from 'node:fs'
import {satellites,groups,initMoons,position} from './moons.mjs'
import catalog from './moons.json' with {type:'json'}
import checks from './moon-reference.json' with {type:'json'}
const buf=readFileSync(new URL('./assets/orbits.bin',import.meta.url))
initMoons(catalog,new Int16Array(buf.buffer,buf.byteOffset,buf.byteLength/2))
assert.deepEqual(groups.map(g=>g.length),[0,0,0,1,2,115,293,29,16,0,5,0,1,2,1])
assert.equal(new Set(satellites.map(m=>m.parent+'/'+m.name)).size,464)
assert.equal(checks.length,23)
let maximum=0
for(const [id,t,ref] of checks){
 const m=satellites.find(m=>m.id===id)
 const delta=position(m,t).map((x,i)=>x-ref[i])
 const error=Math.hypot(...delta)/Math.hypot(...ref)
 assert(error<.05,JSON.stringify({id,t,error}))
 maximum=Math.max(maximum,error)
}
for(const m of satellites){
 assert(m.P>0&&m.a>0&&m.e>=0&&m.e<1)
 for(const t of [0,1,235,788,1825.99,1826]){
  const d=Math.hypot(...position(m,t))
  assert(Number.isFinite(d)&&d>0,m.name)
  if(!m.track)assert(d>=m.a*(1-m.e)-.01&&d<=m.a*(1+m.e)+.01,m.name)
 }
}
console.log('465 satellites. Maximum error at 23 Horizons check points (%)',100*maximum)
