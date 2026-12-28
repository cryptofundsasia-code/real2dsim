import assert from 'node:assert/strict'
import {solve,routes} from './model.js'
const base={mass:650,route:0,slope:0,water:0,adaptive:true,target:1,rain:false}
const test=options=>solve({...base,...options})
assert.ok(Math.abs(test({}).pressure-32.7)<1e-8)
assert.equal(test({mass:1500}).speed,0)
assert.equal(test({route:1,water:70}).speed,0)
assert.ok(test({route:1,water:35}).drag>0)
assert.equal(test({route:2,slope:20,rain:true}).speed,0)
assert.equal(test({route:3,adaptive:false}).speed,0)
for(const [route,[slope,water]] of routes.slice(0,4).entries()){
  assert.ok(test({route,slope,water}).speed>0)
  for(let mass=400;mass<=1500;mass+=10)
    for(const rain of [false,true])for(const adaptive of [false,true]){
      const r=test({route,mass,slope,water,rain,adaptive})
      assert.ok(r.speed>=0&&r.speed<=1)
      assert.equal(!!r.reason,r.speed===0)
      assert.ok(r.speed===0||r.margin>0&&r.pressure<=r.limit)
    }
}
console.log('Đạt kiểm thử bốn tuyến và 1.776 tổ hợp khối lượng, mưa, kiểu bước.')
import {readFileSync} from 'node:fs'
import {decode,gunzip,stateAt} from '../site/lib/ground.js'
import {track,ids,terrain} from './lidar.js'
for(const [i,id] of ids.entries()){
  const base='site/data/'+id
  const g=decode(JSON.parse(readFileSync(base+'.json')),await gunzip(readFileSync(base+'.bin.gz')))
  const data=track(g),group=terrain(data)
  assert.equal(group.children[1].geometry.attributes.position.count,g.n)
  assert.ok(group.children[0].geometry.index.count>1000)
  let min=90,max=-90,stops=0
  for(let d=0;d<data.length;d+=.05){
    const q=data.pose(d),s=q.slope*180/Math.PI
    assert.ok(stateAt(g,q.x,q.y)>0&&Number.isFinite(q.foot(.67,.395)))
    min=Math.min(min,s);max=Math.max(max,s)
    if(test({route:i+4,slope:s}).reason)stops++
  }
  console.log(id,data.length.toFixed(2),min.toFixed(1),max.toFixed(1),stops)
}
