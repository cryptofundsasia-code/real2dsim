// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Long Ngo
import * as T from '../site/vendor/three/three.module.min.js'
const V=T.Vector3,pi=Math.PI
// Mặt cắt thay đổi dọc đường cong. Dùng cùng hình học cho WebGL và Canvas.
function sweep(rows,steps,sides,up=new V(0,1,0),ridges=0){
  const path=new T.CatmullRomCurve3(rows.map(r=>new V(...r)))
  const radii=new T.CatmullRomCurve3(rows.map(r=>new V(r[3],r[4]??r[3],0)))
  const pos=[],uv=[],faces=[]
  let normal=up
  for(let i=0;i<=steps;i++){
    const f=i/steps,center=path.getPoint(f),axis=path.getTangent(f),r=radii.getPoint(f)
    const side=new V().crossVectors(axis,normal).normalize()
    normal=new V().crossVectors(side,axis).normalize()
    for(let j=0;j<=sides;j++){
      const a=2*pi*j/sides,grain=1+ridges*Math.sin(f*122)*(1-f)
      const v=center.clone().addScaledVector(normal,r.x*Math.cos(a)*grain).addScaledVector(side,r.y*Math.sin(a)*grain)
      pos.push(v.x,v.y,v.z);uv.push(f,j/sides)
      const k=i*(sides+1)+j
      if(i&&j)faces.push(k-sides-2,k-sides-1,k,k-sides-2,k,k-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(faces);g.computeVertexNormals()
  const n=g.attributes.normal
  for(let i=0;i<=steps;i++){
    const k=i*(sides+1),v=new V().fromBufferAttribute(n,k).add(new V().fromBufferAttribute(n,k+sides)).normalize()
    n.setXYZ(k,v.x,v.y,v.z);n.setXYZ(k+sides,v.x,v.y,v.z)
  }
  return g
}
function grainMap(){
  const values=new Uint8Array(256*256)
  let seed=119
  for(let i=0;i<values.length;i++){
    seed=seed*16807%2147483647
    values[i]=Math.floor(seed/2147483647*190+32)
  }
  const tex=new T.DataTexture(values,256,256,T.RedFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(4,5)
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
}
export function buffalo(bot,body,group){
  const mat=(color,metalness=.22,roughness=.5)=>new T.MeshStandardMaterial({color,metalness,roughness})
  const leather=mat(0x23262a,.04,.77),trim=mat(0x838d98,.53,.32),rubber=mat(0x101317,.1,.81)
  const panel=mat(0x323841,.46,.35),black=mat(0x14191e,.38,.29),horn=mat(0x45474a,.27,.41),steel=mat(0xc4cbd3,.65,.24)
  const lamp=mat(0x69dbff);lamp.emissive.set(0x32c4ff)
  leather.bumpMap=grainMap();leather.bumpScale=.004;leather.userData.hide=true
  const ball=new T.SphereGeometry(.5,18,12),box=new T.BoxGeometry(),disc=new T.CylinderGeometry(.5,.5,1,24)
  function mesh(parent,geo,m,x=0,y=0,z=0,w=1,h=1,d=1){
    const o=new T.Mesh(geo,m);o.castShadow=o.receiveShadow=true
    o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
  }
  const oval=(g,m,...args)=>mesh(g,ball,m,...args)
  function hub(g,m,x,y,z,w,h){
    const a=mesh(g,disc,m,x,y,z,w,h,w);a.rotation.x=pi/2;return a
  }
  const shell=(g,m,...args)=>mesh(g,sweep(...args),m)
  shell(body,leather,[[-1.16,1.19,0,.005],[-1.07,1.18,0,.32,.31],[-.76,1.17,0,.49,.51],[-.3,1.12,0,.52,.55],[.12,1.13,0,.55,.56],[.54,1.22,0,.56,.54],[.79,1.27,0,.48,.45],[1.08,1.27,0,.29,.3],[1.26,1.25,0,.01]],40,32)
  // Gáy, ốp lưng và đuôi
  oval(body,leather,.87,1.29,0,.92,.83,.79).rotation.z=-.15
  oval(body,panel,-.13,1.605,0,1.43,.18,.6)
  oval(body,black,-.13,1.63,0,1.36,.153,.55)
  for(let i=0;i<7;i++)mesh(body,box,trim,-.45+.09*i,1.705-Math.abs(3-i)*.004,0,.027,.012,.285)
  const tail=group(body,-1.03,1.38)
  shell(tail,leather,[[0,0,0,.055],[-.16,-.15,0,.037],[-.23,-.54,0,.028],[-.28,-.9,.05,.018]],14,8,new V(0,0,1))
  oval(tail,rubber,-.28,-.92,.05,.09,.29,.1)
  const head=group(body,1.21,1.35)
  shell(head,leather,[[-.32,.01,0,.02],[-.21,.04,0,.31,.31],[.01,.02,0,.38,.392],[.23,-.04,0,.32,.325],[.4,-.19,0,.235,.242],[.57,-.27,0,.17,.225],[.69,-.29,0,.008]],26,24)
  oval(head,black,.53,-.36,0,.41,.232,.487)
  oval(head,rubber,.608,-.267,0,.34,.233,.527)
  oval(head,panel,.105,.258,0,.434,.225,.6).rotation.z=-.34
  const legs=[]
  for(const s of [-1,1]){
    // Sừng cong ra ngoài rồi thu vào phía sau, vòng kim loại ở chân sừng.
    const arc=[[0,.185,.244,.143],[-.065,.202,.49,.123],[-.17,.266,.724,.095],[-.34,.411,.917,.066],[-.52,.585,.956,.041],[-.637,.71,.876,.019],[-.68,.804,.764,.001]].map(([x,y,z,r])=>[x,y,z*s,r])
    shell(head,horn,arc,68,14,new V(0,1,0),.052)
    for(let j=0;j<3;j++)hub(head,j===1?black:trim,-.024-j*.009,.196,s*(.357+j*.032),.297-j*.008,.032).rotation.y=-s*.22
    oval(head,leather,-.105,-.038,s*.466,.2,.148,.492).rotation.x=s*.35
    oval(head,rubber,-.028,-.045,s*.492,.074,.089,.344).rotation.x=s*.35
    oval(head,black,.239,.036,s*.273,.226,.146,.122).rotation.y=s*.59
    oval(head,lamp,.273,.031,s*.311,.115,.042,.042).rotation.y=s*.59
    oval(head,panel,.205,.115,s*.263,.296,.093,.116).rotation.z=-.18
    oval(head,black,.732,-.248,s*.13,.062,.081,.103)
    oval(head,trim,.382,-.164,s*.231,.29,.027,.034).rotation.z=-.64
    // Ốp sườn có gân và khe tản nhiệt
    oval(body,trim,-.067,1.209,s*.524,1.04,.454,.133)
    oval(body,black,-.067,1.209,s*.54,1.005,.424,.134)
    oval(body,leather,-.067,1.216,s*.557,.927,.362,.112)
    for(let i=0;i<5;i++)mesh(body,box,panel,-.28+i*.071,1.215,s*.612,.039,.179,.021).rotation.z=-.36
    mesh(body,box,lamp,.166,1.232,s*.61,.121,.016,.013)
    for(const f of [-1,1]){
      const x=f*.67,z=s*.395
      oval(body,leather,x,1.182,z,.636,.853,.409)
      hub(body,black,x,1.08,s*.538,.438,.16)
      hub(body,trim,x,1.08,s*.619,.373,.025)
      hub(body,panel,x,1.08,s*.64,.333,.027)
      hub(body,rubber,x,1.08,s*.66,.205,.019)
      hub(body,trim,x,1.08,s*.677,.13,.017)
      for(let i=0;i<6;i++)hub(body,steel,x+.143*Math.cos(i*pi/3),1.08+.143*Math.sin(i*pi/3),s*.659,.024,.012)
      const foot=group(bot)
      for(const k of [-1,1]){
        oval(foot,rubber,.014,.067,k*.059,.317,.158,.112)
        oval(foot,panel,.009,.096,k*.059,.297,.109,.116)
      }
      hub(foot,trim,0,.158,0,.122,.193)
      const top=group(bot),low=group(bot),joint=group(bot)
      const piston=(g,m,y,r1,r2,h)=>mesh(g,new T.CylinderGeometry(r1,r2,h,16),m,0,y,0)
      piston(top,black,0,.149,.098,1)
      piston(top,leather,.071,.166,.119,.73)
      piston(top,trim,-.3,.122,.119,.049)
      piston(low,steel,0,.062,.054,1)
      piston(low,panel,.167,.102,.082,.62)
      piston(low,trim,-.147,.086,.086,.061)
      piston(low,rubber,-.428,.075,.082,.185)
      for(let j=0;j<3;j++)piston(low,black,-.34-j*.055,.085,.085,.027)
      hub(joint,black,0,0,0,.242,.261)
      hub(joint,trim,0,0,s*.133,.201,.026)
      hub(joint,panel,0,0,s*.153,.157,.023)
      hub(joint,steel,0,0,s*.17,.059,.018)
      legs.push({x,z,f,s,phase:(f===1?0:.25)+(s===1?.5:0),foot,top,low,joint})
    }
  }
  function weather(p){
    leather.roughness=p.rain?.31:.77
    leather.color.set(p.rain?0x171d24:0x23262a)
    rubber.color.set(p.water?0x18242a:p.route===0?0x362e26:0x101317)
  }
  return {head,tail,legs,weather}
}
