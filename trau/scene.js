import {terrain} from './lidar.js'
import {canvasView} from './canvas.js'
import * as T from '../site/vendor/three/three.module.min.js'
import {OrbitControls} from '../site/vendor/three/OrbitControls.js'
const V=T.Vector3, pi=Math.PI
export function scene(host){
  let renderer
  try{const canvas=document.createElement("canvas"); const context=canvas.getContext("webgl2",{antialias:true}); renderer=context?new T.WebGLRenderer({canvas,context}):canvasView()}catch{renderer=canvasView()}
  let data=null,root=null,dirty=true,prior=-1
  function setGround(next){
    if(root){
      world.remove(root)
      for(const o of root.children){
        o.material.map?.dispose();o.material.dispose();o.geometry.dispose()
      }
    }
    data=next
    root=data?terrain(data):null
    ground.visible=!data
    if(root){world.add(root,bot)}else ground.add(bot)
    dirty=true
  }
  function layers(points,line){
    if(!root)return
    root.children[1].visible=points
    root.children[2].visible=line
    dirty=true
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
  host.append(renderer.domElement)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const world=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.04,160)
  const orbit=new OrbitControls(cam,renderer.domElement)
  orbit.addEventListener('change',()=>{dirty=true})
  orbit.enablePan=false;orbit.maxPolarAngle=1.49;orbit.minDistance=2;orbit.maxDistance=14
  const sun=new T.DirectionalLight(0xffecd1,2.25)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:30})
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0004;sun.shadow.normalBias=.012
  world.add(sun,sun.target,new T.HemisphereLight(0xfffcef,0xabb9c2,1.75))
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
  }
  const ground=group(world),bot=group(ground),body=group(bot)
  const box=new T.BoxGeometry(),oval=new T.IcosahedronGeometry(.5,1),rock=new T.DodecahedronGeometry(.5),tube=new T.CylinderGeometry(.5,.5,1,12)
  const black=0x18272c,iron=0x455961,orange=0xed7625,silver=0xbccac7
  const mats=new Map()
  function part(g,shape,c,x,y,z,w,h,d){
    if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,metalness:.33,roughness:.48}))
    const o=new T.Mesh(shape,mats.get(c));g.add(o)
    o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;return o
  }
  function span(o,a,b){
    const v=b.clone().sub(a)
    o.position.lerpVectors(a,b,.5);o.scale.y=v.length()+.01
    o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize())
  }
  function rod(g,a,b,d,end,c){
    span(part(g,new T.CylinderGeometry(end,d,1,10),c,0,0,0,1,1,1),new V(...a),new V(...b))
  }
  part(body,oval,iron,-.12,1.09,0,2.12,.97,1.02)
  part(body,oval,black,.52,1.23,0,1.11,1.04,1.07)
  part(body,box,orange,-.12,1.54,0,1.12,.095,.56)
  for(let i=0;i<8;i++)part(body,box,black,-.58+i*.1,1.595,0,.052,.03,.4)
  rod(body,[-1,1.24,0],[-1.27,.58,0],.04,.025,black)
  part(body,oval,black,-1.27,.51,0,.12,.27,.12)
  const head=group(body,1.14,1.31)
  part(head,oval,iron,0,0,0,.79,.77,.75)
  part(head,oval,black,.32,-.2,0,.6,.43,.58)
  part(head,oval,iron,.51,-.25,0,.34,.28,.52)
  part(head,box,orange,.32,.1,0,.13,.055,.38)
  const legs=[]
  for(const s of [-1,1]){
    part(head,oval,black,.644,-.22,s*.113,.065,.063,.082)
    part(head,oval,0x6dfff5,.281,.026,s*.228,.105,.064,.089)
    part(head,oval,black,-.16,.014,s*.4,.28,.11,.41).rotation.x=s*.3
    const horn=[[0,.2,.23],[-.04,.27,.54],[-.22,.37,.81],[-.44,.56,.96],[-.59,.78,.93],[-.67,.91,.82]]
    for(let j=1;j<horn.length;j++){
      const point=i=>[horn[i][0],horn[i][1],s*horn[i][2]]
      rod(head,point(j-1),point(j),.145-.024*j,j===5?.003:.121-.024*j,j===1?orange:0xd6d4bf)
    }
    part(body,box,black,-.13,1.15,s*.477,.83,.4,.086)
    part(body,box,orange,-.13,1.17,s*.525,.74,.26,.035)
    for(let i=0;i<4;i++)part(body,box,black,-.38+i*.095,1.17,s*.55,.044,.17,.02).rotation.z=-.3
    for(const f of [-1,1]){
      const x=f*.67,z=s*.395
      const axle=(g,d,c)=>{const o=part(g,tube,c,x,1.08,z,d,.27,d);o.rotation.x=pi/2;return o}
      axle(body,.46,iron);axle(body,.325,black).position.z+=s*.045
      axle(body,.21,orange).position.z+=s*.057
      const foot=group(bot)
      for(const k of [-1,1])part(foot,box,black,0,.071,k*.062,.285,.142,.108)
      legs.push({x,z,f,phase:(f===1?0:.25)+(s===1?.5:0),foot,
        top:part(bot,box,iron,0,0,0,.23,1,.19),low:part(bot,tube,silver,0,0,0,.14,1,.14),
        joint:axle(bot,.24,black),cap:axle(bot,.14,orange),s})
    }
  }
  // Gom vật thể lặp lại để giảm số lệnh vẽ trên điện thoại.
  const batches=new Map(),dummy=new T.Object3D()
  function add(g,c,x,y,z,w,h,d,a=0){
    if(!batches.has(g))batches.set(g,[])
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,a,0);dummy.updateMatrix()
    batches.get(g).push([dummy.matrix.clone(),new T.Color(c)])
  }
  let seed=23
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const cone=new T.ConeGeometry(.5,1,7)
  for(let i=0;i<90;i++){
    const a=i*2.4,r=30+rand()*25,h=7+rand()*22
    add(rock,0x618b76,25+Math.cos(a)*r*1.75,-3,Math.sin(a)*r,24,h,21,a)
  }
  const woods=group(ground),fields=group(ground),stones=group(ground)
  function flush(parent){
    for(const [g,list] of batches){
      const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial({flatShading:true}),list.length)
      list.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)})
      parent.add(mesh);mesh.receiveShadow=true
    }
    batches.clear()
  }
  function tree(x,z,h){
    add(tube,0x624838,x,h*.31,z,.12*h,h*.63,.12*h)
    for(let i=0;i<4;i++)add(rock,[0x386442,0x527634,0x7a993f,0x62883c][i],x+Math.cos(i*2)*h*.16,h*(.61+i*.083),z+Math.sin(i*2)*h*.16,h*.57,h*.5,h*.52,i)
  }
  for(let i=0;i<210;i++)tree(rand()*100-25,(rand()>.5?1:-1)*(10+rand()*18),2+rand()*6)
  add(box,0x839641,25,-.19,0,140,.31,100)
  for(let i=0;i<1800;i++){
    const x=rand()*72-10,z=(rand()>.5?1:-1)*(1.38+rand()*.84)
    add(cone,i%2?0x839326:0xadba42,x,.085,z,.13,rand()*.42,.13)
    if(i%4===0)add(rock,0xbf9c6b,x,0,rand()*2.7-1.35,.025+rand()*.09,.022,.055)
  }
  flush(ground)
  for(const s of [-1,1]){
    for(let j=0;j<23;j++){
      add(box,[0xb6be44,0xc5c851,0x95b73d][j%3],25,.03,s*(2.3+j*.34),90,.16,.30)
      for(let i=0;i<145;i++)add(cone,i%3?0xb2c73e:0xe2c449,i*.48-8,.15,s*(2.3+j*.34),.57,.22+rand()*.32,.48)
    }
    for(let i=0;i<8;i++)tree(i*9-6,s*(6+rand()*4),3+rand()*2)
  }
  flush(fields)
  for(let i=0;i<260;i++)tree(rand()*78-12,(i%2?1:-1)*(2.6+rand()*9),3+rand()*6)
  flush(woods)
  for(let i=0;i<320;i++)add(rock,0x79796b,rand()*70-10,0,(i%2?1:-1)*(1.5+rand()*2),.3+rand(),rand()*.86,.74)
  flush(stones)
  const road=part(ground,box,0xd4ae77,25,-.1,0,96,.2,2.95)
  const water=part(ground,box,0x409ea7,25,0,0,96,.01,4)
  water.material.transparent=true;water.material.opacity=.63;water.castShadow=false
  const hurdles=group(ground)
  for(let i=0;i<42;i++)add(rock,0x746145,2+i*1.2,0,0,.22,2,1.54)
  flush(hurdles)
  const drops=group(bot)
  for(let i=0;i<620;i++)add(box,0xbadceb,rand()*10-5,rand()*9-1,rand()*10-5,.007,.15,.007)
  flush(drops)
  let current,theta=0
  function configure(p){
    dirty=true;current=p;theta=p.slope*pi/180;ground.rotation.z=theta
    fields.visible=p.route===0;woods.visible=p.route===3;stones.visible=[1,2].includes(p.route)
    hurdles.scale.y=p.obstacle
    road.material.color.set([0xd4ae77,0x737a66,0xae845a,0x99774a][p.route])
    water.visible=p.water>0;water.position.y=p.water/100
    drops.visible=p.rain
    world.background=new T.Color(p.rain?0xabbcc2:0xc3e3ea)
    world.fog=new T.FogExp2(world.background,p.rain?.061:.034)
    sun.intensity=p.rain?.75:2.25
  }
  function home(){
    cam.position.copy(orbit.target).add(new V(3.4,2.25,4.95).multiplyScalar(Math.max(1,1.14/cam.aspect)))
    orbit.update()
  }
  new ResizeObserver(()=>{
    dirty=true;renderer.setSize(host.clientWidth,host.clientHeight,false)
    cam.aspect=host.clientWidth/host.clientHeight;cam.updateProjectionMatrix();home()
  }).observe(host)
  function draw(x,t,m){
    if(!dirty&&prior===x)return
    prior=x
    const pose=data?.pose(x)
    if(pose)bot.position.set(pose.x,pose.h,-pose.y)
    else bot.position.set(x,0,0)
    bot.rotation.y=pose?.yaw||0
    body.rotation.z=pose?.slope||0
    drops.position.y=-(t*5%2)
    body.position.y=x?.023*Math.sin(x*4*pi):0
    head.rotation.z=-.06+body.position.y
    for(const l of legs){
      const u=(x+l.phase)%1, swing=Math.max(0,(u-.75)*4)
      const dx=u<.75?.375-u:-.375+.75*swing
      const offset=x+dx+l.x-2
      const edge=Math.abs(offset-Math.round(offset/1.2)*1.2)
      const support=offset<-.26?0:hurdles.scale.y*Math.max(0,Math.min(1,(.26-edge)/.11))
      const rise=m.clearance*Math.sin(pi*swing)
      const lift=pose?pose.foot(l.x+dx,l.z)+rise:Math.max(support,rise)
      const hip=new V(l.x,1.08,l.z).applyQuaternion(body.quaternion).add(body.position)
      const ankle=new V(l.x+dx,.14+lift,l.z)
      const knee=hip.clone().lerp(ankle,.5)
      knee.x-=l.f*(.17+lift*.7)
      span(l.top,hip,knee);span(l.low,knee,ankle)
      l.joint.position.copy(knee);l.cap.position.copy(knee);l.cap.position.z+=l.s*.02
      l.foot.position.set(ankle.x,lift,l.z);l.foot.scale.z=current.adaptive?1.06:.57
    }
    const target=new V(.23,.98,0).applyQuaternion(bot.quaternion).add(bot.position).applyQuaternion(bot.parent.quaternion)
    cam.position.sub(orbit.target).add(target);orbit.target.copy(target);orbit.update()
    sun.position.copy(target).add(new V(4,9,5));sun.target.position.copy(target)
    if(renderer.cpu)renderer.render(world,cam,bot,root,data,current,t)
    else renderer.render(world,cam)
    dirty=false
  }
  return {configure,draw,home,setGround,layers,cpu:renderer.cpu}
}
