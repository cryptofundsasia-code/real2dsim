// GrandTour, Robotic Systems Lab, ETH Zurich. Trích đoạn real2Dsim, CC BY-SA 4.0.
import {decode,gunzip,height,stateAt} from '../site/lib/ground.js'
import * as T from '../site/vendor/three/three.module.min.js'
export const ids=['duong-nhua','cong-truong','loi-la-rung','loi-da','doc-rung','bai-go-rung']
export function track(g){
  // Loại dịch chuyển nhỏ lúc đứng yên. Giữ hướng trục x, y của phép đo.
  const path=[{x:g.walk[0][1],y:g.walk[0][2],d:0}]
  for(const [,x,y] of g.walk){
    const last=path.at(-1),step=Math.hypot(x-last.x,y-last.y)
    if(step>.15)path.push({x,y,d:last.d+step})
  }
  const length=path.at(-1).d
  function point(d){
    d=Math.max(0,Math.min(length,d))
    let i=1
    while(path[i].d<d)i++
    const a=path[i-1],b=path[i],f=(d-a.d)/(b.d-a.d)
    const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f
    return {x,y,h:height(g,x,y)}
  }
  function pose(d){
    const a=point(d-.65),b=point(d+.65),o=point(d)
    const yaw=Math.atan2(b.y-a.y,b.x-a.x)
    const slope=Math.atan2(b.h-a.h,Math.hypot(b.x-a.x,b.y-a.y))
    function foot(forward,right){
      const x=o.x+forward*Math.cos(yaw)+right*Math.sin(yaw)
      const y=o.y+forward*Math.sin(yaw)-right*Math.cos(yaw)
      return stateAt(g,x,y)?height(g,x,y)-o.h:forward*Math.tan(slope)
    }
    return {...o,yaw,slope,foot}
  }
  return {g,length,point,pose}
}
export async function loadGround(id,signal){
  if(!ids.includes(id))throw Error('Tuyến không hợp lệ')
  async function get(ext){
    const res=await fetch('site/data/'+id+'.'+ext,{signal})
    if(!res.ok)throw Error(String(res.status))
    return res
  }
  const [meta,bin,jpg]=await Promise.all([get('json'),get('bin.gz'),get('jpg')])
  const raw=new Uint8Array(await bin.arrayBuffer())
  const g=decode(await meta.json(),raw[0]===31&&raw[1]===139?await gunzip(raw):raw)
  const img=new Image(),url=URL.createObjectURL(await jpg.blob())
  try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
  return {...track(g),img}
}
export function terrain(data){
  const {g,img,point,length}=data
  const {nx,ny,cell,state,scene:{p,c,n,cls}}=g
  const root=new T.Group(),xyz=new Float32Array(nx*ny*3),uv=new Float32Array(nx*ny*2),indices=[]
  for(let k=0;k<nx*ny;k++){
    const i=k%nx,j=Math.floor(k/nx)
    xyz[3*k]=g.x0+(i+.5)*cell;xyz[3*k+1]=g.z[k];xyz[3*k+2]=-g.y0-(j+.5)*cell
    uv[2*k]=(i+.5)/nx;uv[2*k+1]=(j+.5)/ny
    if(i&&j&&state[k]&&state[k-1]&&state[k-nx]&&state[k-nx-1])
      indices.push(k-nx-1,k-nx,k,k-nx-1,k,k-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  const map=new T.Texture(img);map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
  const surface=new T.Mesh(geo,new T.MeshLambertMaterial({map}))
  surface.receiveShadow=true
  const pos=new Float32Array(n*3),rgb=new Float32Array(n*3),color=new T.Color()
  const pale=[0x9ca8a0,0x849778,0xbab4aa,0xb0a9a1]
  for(let i=0;i<n;i++){
    pos[i*3]=p[i]/100;pos[i*3+1]=p[2*n+i]/100;pos[i*3+2]=-p[n+i]/100
    if(cls[i]>=8)color.setRGB(c[i]/255,c[n+i]/255,c[2*n+i]/255,T.SRGBColorSpace)
    else color.setHex(pale[cls[i]&3])
    color.toArray(rgb,3*i)
  }
  const cloud=new T.BufferGeometry()
  cloud.setAttribute('position',new T.BufferAttribute(pos,3))
  cloud.setAttribute('color',new T.BufferAttribute(rgb,3))
  const dots=new T.Points(cloud,new T.PointsMaterial({vertexColors:true,size:.25,transparent:true,opacity:.92}))
  const line=[]
  for(let d=0;d<length;d+=.06){
    const q=point(d)
    line.push(new T.Vector3(q.x,q.h+.05,-q.y))
  }
  const trace=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line),line.length,.018,5,false),new T.MeshBasicMaterial({color:0xff8d32}))
  root.add(surface,dots,trace)
  return root
}
