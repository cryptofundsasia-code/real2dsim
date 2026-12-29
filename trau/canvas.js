// Chiếu cùng mô hình trâu và tọa độ LiDAR trên CPU khi thiếu WebGL 2.
import * as T from '../site/vendor/three/three.module.min.js'
export function canvasView(){
  const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d',{willReadFrequently:true})
  let W,H,scale,depth,pixels,colors,previous,cloudColors
  const setSize=(w,h)=>{
    scale=Math.min(1,1240/w)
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
  function render(world,cam,bot,root,data,p,t,inspection){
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
    if(inspection){
      const gradient=ctx.createRadialGradient(W*.5,H*.79,0,W*.5,H*.79,H*.72)
      gradient.addColorStop(0,'#36404a');gradient.addColorStop(1,'#070910')
      ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H)
    }else if(data){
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
    // Bộ đệm độ sâu tránh hiện xuyên vỏ máy. Nội suy ánh sáng ở từng đỉnh.
    const frame=ctx.getImageData(0,0,W,H),out=frame.data
    depth.fill(Infinity)
    const transform=new T.Matrix4(),normalMatrix=new T.Matrix3()
    const light=new T.Vector3(.47,.82,.33).normalize()
    const dir=cam.position.clone().sub(bot.getWorldPosition(new T.Vector3())).normalize()
    const half=dir.clone().add(light).normalize(),normal=new T.Vector3(),vertex=new T.Vector3()
    const vbuf=new Float32Array(4*2048)
    bot.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh)return
      const {attributes:{position,normal:n},index}=o.geometry,m=o.material
      const color=m.color.getHex(),red=color>>16,green=color>>8&255,blue=color&255
      const hide=m.userData.hide,led=m.emissive.b>0,gloss=1-m.roughness
      transform.multiplyMatrices(matrix,o.matrixWorld)
      normalMatrix.getNormalMatrix(o.matrixWorld)
      const v=position.count*4>vbuf.length?new Float32Array(position.count*4):vbuf
      for(let i=0;i<position.count;i++){
        vertex.fromBufferAttribute(position,i).applyMatrix4(transform)
        normal.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix)
        const k=i*4
        v[k]=(vertex.x+1)*W*.5;v[k+1]=(1-vertex.y)*H*.5;v[k+2]=vertex.z
        const rim=(1-Math.abs(normal.dot(dir)))**3
        const spec=Math.max(0,normal.dot(half))**(10+gloss*57)
        v[k+3]=led?1.1:.54+.72*Math.max(0,normal.dot(light))+.16*normal.y+rim*.92+spec*(.65+gloss*2)
      }
      for(let i=0;i<index.count;i+=3){
        const a=index.array[i]*4,b=index.array[i+1]*4,c=index.array[i+2]*4
        const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1]
        const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,area=ux*vy-uy*vx
        if(area>=-.001||v[a+2]>1||v[b+2]>1||v[c+2]>1)continue
        const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)))
        const bottom=Math.min(H-1,Math.floor(Math.max(ay,by,cy)))
        const inv=1/area
        for(let y=Math.max(0,Math.ceil(Math.min(ay,by,cy)));y<=bottom;y++){
          for(let x=left;x<=right;x++){
            const l=((x-ax)*vy-(y-ay)*vx)*inv,r=((y-ay)*ux-(x-ax)*uy)*inv,h=1-l-r
            if(l<0||r<0||h<0)continue
            const j=y*W+x,z=h*v[a+2]+l*v[b+2]+r*v[c+2]
            if(z>=depth[j])continue
            depth[j]=z
            const f=h*v[a+3]+l*v[b+3]+r*v[c+3]
            const grain=hide?((Math.imul(x*71237^y*11377,1597334677)>>>28)-7)*.79:0
            out[4*j]=red*f+grain;out[4*j+1]=green*f+grain;out[4*j+2]=blue*f+grain;out[4*j+3]=255
          }
        }
      }
    })
    ctx.putImageData(frame,0,0)
    if(!inspection&&p.water){
      const level=project(new T.Vector3(0,p.water/100,0).applyMatrix4(bot.matrixWorld))
      ctx.fillStyle='#409dab88';ctx.fillRect(0,level.y,W,H)
    }
    if(!inspection&&p.rain)for(let i=0;i<140;i++){
      ctx.fillStyle='#e5f5ff99';ctx.fillRect(i*223%W,(i*117+t*420)%H,1,10)
    }
  }
  return {domElement,setSize,render,shadowMap:{},setPixelRatio(){},cpu:true}
}
