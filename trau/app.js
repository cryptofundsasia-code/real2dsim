import {routes,solve} from './model.js'
import {scene} from './scene.js'
const $=id=>document.getElementById(id)
const fmt=(n,d=1)=>n.toFixed(d).replace('.',',')
const sliders=[
  ['mass','Khối lượng',400,1500,10,650,'kg'],
  ['target','Vận tốc đặt',.2,2,.1,1,'m/s'],
  ['slope','Độ dốc',0,35,1,0,'°'],
  ['water','Độ sâu nước',0,90,5,0,'cm']
]
for(const [id,name,min,max,step,v] of sliders){
  $('ranges').insertAdjacentHTML('beforeend',`<label for="${id}" id="l${id}">${name}<output id="o${id}"></output></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}">`)
}
let view
try{view=scene($('world'));$('loading').remove()}
catch(err){$('loading').textContent='Không dựng được cảnh 3D. Hãy bật WebGL 2 và tải lại trang.';throw err}
let running=false,x=0,t=0,log=[],p,m
function update(){
  const route=$('terrain').selectedIndex
  p={route,rain:!!$('weather').selectedIndex,adaptive:!$('mode').selectedIndex}
  for(const [id,,,,,,unit] of sliders){
    p[id]=+$(id).value
    $('o'+id).textContent=fmt(p[id],id==='target'?1:0)+' '+unit
    $(id).hidden=$('l'+id).hidden=id==='water'?route!==1:id==='slope'&&route===1
  }
  m=solve(p)
  if(m.reason)running=false
  $('place').textContent=$('terrain').selectedOptions[0].text
  $('note').className=m.reason?'warn':''
  $('note').textContent=m.reason||`Dự trữ lực kéo ${fmt(m.margin,0)} N. ${p.adaptive?'Móng mở rộng, tự giảm tốc theo địa hình.':'Móng hẹp, giữ vận tốc đặt.'}`
  const items={'Hệ số ma sát':fmt(m.grip,2),'Diện tích mỗi móng':fmt(m.area*1e4,0)+' cm²','Độ nâng chân':fmt(m.clearance*100,0)+' cm','Ngưỡng nền':fmt(m.limit,1)+' kPa','Lực kéo tối đa':fmt(m.pull,0)+' N','Cản nền và dốc':fmt(m.load,0)+' N','Cản nước dự kiến':fmt(m.drag,1)+' N'}
  $('numbers').innerHTML=Object.entries(items).map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')
  view.configure(p)
  last=-1
  status()
}
function status(){
  $('state').textContent=m.reason?'Vượt ngưỡng':x>=50?'Hoàn thành':running?'Đang đi':t?'Tạm dừng':'Sẵn sàng'
  $('start').textContent=running?'Ⅱ　Tạm dừng':x>=50?'▶　Chạy lại':t?'▶　Tiếp tục':'▶　Bắt đầu'
  $('start').disabled=!!m.reason
  $('start').style.opacity=m.reason?.5:1
}
function reset(){running=false;x=t=0;log=[];last=-1;status()}
$('terrain').onchange=()=>{
  const [s,w]=routes[$('terrain').selectedIndex]
  $('slope').value=s;$('water').value=w
  reset();update()
}
document.querySelectorAll('input,#weather,#mode').forEach(e=>e.oninput=update)
$('start').onclick=()=>{if(x>=50)reset();running=!running;status()}
$('reset').onclick=reset
$('camera').onclick=view.home
$('help').onclick=()=>$('info').showModal()
$('details').onclick=()=>$('tech').showModal()
window.onkeydown=e=>{if(e.code==='Space'&&!document.querySelector('dialog[open]')&&!e.target.matches('button,select')){e.preventDefault();if(!e.repeat)$('start').click()}}
function sample(){
  return [t.toFixed(2),x.toFixed(3),$('place').textContent,p.mass,p.slope,p.water,+p.rain,+p.adaptive,p.target,running?m.speed.toFixed(3):0,m.pressure.toFixed(2),m.margin.toFixed(1),$('state').textContent].join(';')
}
$('csv').onclick=()=>{
  const a=document.createElement('a')
  a.download='trau-viet.csv'
  a.href=URL.createObjectURL(new Blob(['\uFEFF',['Giây;Mét;Địa hình;kg;Độ dốc;Nước cm;Mưa;Thích nghi;Đặt m/s;Mô phỏng m/s;kPa;Dự trữ N;Trạng thái',...log,sample()].join('\n')],{type:'text/csv'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

let prev=performance.now(),last=-1
update()
function frame(now){
  const dt=Math.min(.1,(now-prev)/1000);prev=now
  if(running){
    const step=Math.min(50-x,dt*m.speed)
    x+=step;t+=step/m.speed
    if(x>=50){running=false;status()}
    if(t>=log.length*.5)log.push(sample())
  }
  if(last===-1||running&&now-last>80||!running&&last!==-2){
    for(const [id,value,unit,d] of [['distance',x,'m',1],['time',t,'s',1],['speed',running?m.speed:0,'m/s',2],['pressure',m.pressure,'kPa',1]])
      $(id).innerHTML=fmt(value,d)+' <small>'+unit+'</small>'
    last=running?now:-2
  }
  view.draw(x,t,m)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
