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
for(const [route,[slope,water]] of routes.entries()){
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
