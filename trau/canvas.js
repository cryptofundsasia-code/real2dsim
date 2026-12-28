// Chiếu cùng mô hình trâu và tọa độ LiDAR trên CPU khi thiếu WebGL 2.
import * as T from '../site/vendor/three/three.module.min.js'
export function canvasView(){
  const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d')
  let W,H,scale,depth,pixels,colors,previous,cloudColors
  const setSize=(w,h)=>{
    scale=Math.min(1,980/w)
    W=domElement.width=Math.round(w*scale);H=domElement.height=Math.round(h*scale)
    depth=new Float32Array(W*H);pixels=ctx.createImageData(W,H)
  }
  function prepare(data,root){
    const {nx,ny}=data.g
    const tmp=document.createElement('canvas');tmp.width=nx;tmp.height=ny
    const tc=tmp.getContext('2d')
    tc.translate(0,ny);tc.scale(1,-1);tc.drawImage(data.img,0,0,nx,ny)
    colors=new Uint32Array(tc.getImageData(0,0,nx,ny).data.buffer)
    const rgb=root.children[1].geometry.attributes.color
    cloudColors=new Uint32Array(rgb.count)
    const col=new T.Color()
    for(let i=0;i<rgb.count;i++){
      const v=col.fromBufferAttribute(rgb,i).getHex()
      cloudColors[i]=0xff000000|((v&255)<<16)|(v&65280)|(v>>16)
    }
    previous=data
  }
  function render(world,cam,bot,root,data,p,t){
    if(!W||!H)return
    cam.updateMatrixWorld();world.updateMatrixWorld()
    const matrix=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    const a=matrix.elements
    const project=v=>{v.applyMatrix4(matrix);v.x=(v.x+1)*W/2;v.y=(1-v.y)*H/2;return v}
    const path=(pts,color,width=0)=>{
      ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y)
      for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y)
      ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=width||.6
      if(!width){ctx.closePath();ctx.fill()}
      ctx.stroke()
    }
    if(data){
      if(data!==previous)prepare(data,root)
      const buf=new Uint32Array(pixels.data.buffer)
      buf.fill(p.rain?0xffc2bcab:0xffeae3da);depth.fill(Infinity)
      function splat(coords,paint,state,stride,size){
        for(let i=0;i<paint.length;i+=stride){
          if(state&&!state[i])continue
          const x=coords[i*3],y=coords[i*3+1],z=coords[i*3+2]
          const d=a[3]*x+a[7]*y+a[11]*z+a[15]
          if(d<.65)continue
          const u=Math.round((1+(a[0]*x+a[4]*y+a[8]*z+a[12])/d)*W*.5)
          const v=Math.round((1-(a[1]*x+a[5]*y+a[9]*z+a[13])/d)*H*.5)
          if(u<0||v<0||u>=W||v>=H)continue
          const r=Math.min(14,Math.ceil(H*size/d)),ry=state?Math.ceil(r*.65):r
          for(let row=Math.max(0,v-ry);row<=Math.min(H-1,v+ry);row++){
            const end=row*W+Math.min(W-1,u+r)
            for(let k=row*W+Math.max(0,u-r);k<=end;k++){
              if(depth[k]>d){depth[k]=d;buf[k]=paint[i]}
            }
          }
        }
      }
      splat(root.children[0].geometry.attributes.position.array,colors,data.g.state,1,.052)
      if(root.children[1].visible)splat(root.children[1].geometry.attributes.position.array,cloudColors,null,2,.062)
      ctx.putImageData(pixels,0,0)
      if(root.children[2].visible){
        let last
        for(let s=0;s<=data.length;s+=.07){
          const q=data.point(s),v=project(new T.Vector3(q.x,q.h+.04,-q.y))
          if(last&&v.z<1&&last.z<1)path([last,v],'#ff9826',3)
          last=v
        }
      }
    }else{
      previous=colors=cloudColors=null
      ctx.fillStyle=p.rain?'#afc7ce':'#cfe4ed';ctx.fillRect(0,0,W,H)
      ctx.fillStyle=p.route===1?'#65949b':'#93af61';ctx.fillRect(0,H*.34,W,H)
      const point=(x,z)=>project(new T.Vector3(x,0,z).applyMatrix4(bot.parent.matrixWorld))
      for(let j=-30;j<75;j++){
        const pts=[point(j,-1.5),point(j+1,-1.5),point(j+1,1.5),point(j,1.5)]
        if(pts.every(v=>v.z<1))path(pts,j%2?'#b89b71':'#c1a27b')
      }
    }
    const shade=[]
    for(let j=0;j<30;j++)shade.push(project(new T.Vector3(1.3*Math.cos(j*.21),0,.66*Math.sin(j*.21)).applyMatrix4(bot.matrixWorld)))
    path(shade,'#14292744')
    const faces=[],light=new T.Vector3(4,9,5).normalize(),u=new T.Vector3(),v=new T.Vector3()
    for(const child of bot.children){
      if(child.isInstancedMesh)continue
      child.traverse(o=>{
        if(!o.isMesh||o.isInstancedMesh)return
        const geo=o.geometry,attr=geo.attributes.position,idx=geo.index
        const vertices=Array.from({length:attr.count},(_,i)=>new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld))
        const screen=vertices.map(q=>project(q.clone()))
        for(let i=0;i<(idx?.count||attr.count);i+=3){
          const [j,k,l]=idx?[idx.getX(i),idx.getX(i+1),idx.getX(i+2)]:[i,i+1,i+2]
          const A=screen[j],B=screen[k],C=screen[l]
          if((B.x-A.x)*(C.y-A.y)>(C.x-A.x)*(B.y-A.y))continue
          const dot=u.subVectors(vertices[k],vertices[j]).cross(v.subVectors(vertices[l],vertices[j])).normalize().dot(light)
          const color=o.material.color.clone().multiplyScalar(.52+.75*Math.max(0,dot)).getStyle()
          faces.push({pts:[A,B,C],d:A.z+B.z+C.z,color})
        }
      })
    }
    faces.sort((l,r)=>r.d-l.d)
    for(const f of faces)path(f.pts,f.color)
    if(p.water){
      const level=project(new T.Vector3(0,p.water/100,0).applyMatrix4(bot.matrixWorld))
      ctx.fillStyle='#409dab88';ctx.fillRect(0,level.y,W,H)
    }
    if(p.rain)for(let i=0;i<140;i++){
      ctx.fillStyle='#e5f5ff99';ctx.fillRect(i*223%W,(i*117+t*420)%H,1,10)
    }
  }
  return {domElement,setSize,render,shadowMap:{},setPixelRatio(){},cpu:true}
}
