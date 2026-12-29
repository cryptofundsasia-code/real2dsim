import {ids,loadGround} from './lidar.js'
import {routes,solve} from './model.js?v=alloy2'
import {scene} from './scene.js?v=alloy2'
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
try{view=scene($('world'));$('loading').hidden=true}
catch(err){$('loading').textContent='Không dựng được cảnh 3D. Hãy bật WebGL 2 và tải lại trang.';throw err}
let data=null,end=50,controller,ready=false
const keys=['duong-ruong','suoi-can','doc-nui','duong-rung',...ids]
let running=false,x=0,t=0,log=[],p,m
function update(){
  const route=$('terrain').selectedIndex
  p={route,obstacle:routes[route][5],rain:!!$('weather').selectedIndex,adaptive:!$('mode').selectedIndex}
  for(const [id,,,,,,unit] of sliders){
    p[id]=+$(id).value
    $('o'+id).textContent=fmt(p[id],id==='target'?1:0)+' '+unit
    $(id).hidden=$('l'+id).hidden=id==='water'?route!==1:id==='slope'&&(route===1||route>=4)
  }
  if(data)p.slope=data.pose(x).slope*180/Math.PI
  m=solve(p)
  if(m.reason)running=false
  $('place').textContent=(data?'LiDAR · ':'Giả lập · ')+$('terrain').selectedOptions[0].text
  $('mission').textContent=data?'Chuyến đo '+data.g.mission+' · '+data.g.n.toLocaleString('vi-VN')+' điểm cảnh. '+data.g.note:''
  $('note').className=m.reason?'warn':''
  $('note').textContent=m.reason||`Dự trữ lực kéo ${fmt(m.margin,0)} N. ${p.adaptive?'Móng mở rộng, tự giảm tốc theo địa hình.':'Móng hẹp, giữ vận tốc đặt.'}`
  const items={'Hệ số ma sát':fmt(m.grip,2),'Diện tích mỗi móng':fmt(m.area*1e4,0)+' cm²','Độ nâng chân':fmt(m.clearance*100,0)+' cm','Ngưỡng nền':fmt(m.limit,1)+' kPa','Lực kéo tối đa':fmt(m.pull,0)+' N','Cản nền và dốc':fmt(m.load,0)+' N','Cản nước dự kiến':fmt(m.drag,1)+' N'}
  $('numbers').innerHTML=Object.entries(items).map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')
  view.configure(p)
  last=-1
  status()
}
function status(){
  $('state').textContent=m.reason?'Vượt ngưỡng':x>=end?'Hoàn thành':running?'Đang đi':t?'Tạm dừng':'Sẵn sàng'
  $('start').textContent=running?'Ⅱ　Tạm dừng':x>=end?'▶　Chạy lại':t?'▶　Tiếp tục':'▶　Bắt đầu'
  $('start').disabled=!!m.reason
  $('start').style.opacity=m.reason?.5:1
}
function reset(){running=false;x=t=0;log=[];last=-1;if(ready)update()}
async function selectRoute(){
  controller?.abort()
  controller=new AbortController()
  const signal=controller.signal
  const route=$('terrain').selectedIndex
  ready=false;reset();data=null
  $('progress').firstElementChild.style.width='0%'
  $('start').disabled=true
  $('credit').hidden=$('scan').hidden=route<4
  $('state').textContent='Đang tải'
  $('note').textContent='Đang đọc cao độ và điểm cảnh…'
  $('metrics').textContent='Lưới LiDAR · 5 cm'
  $('loading').hidden=false
  $('loading').textContent='Đang dựng địa hình…'
  try{
    const next=route>=4?await loadGround(keys[route],signal):null
    if(signal.aborted)return
    data=next
    end=data?.length||50
    view.setGround(data)
    layers()
    const [s,w]=routes[route]
    $('slope').value=s;$('water').value=w
    ready=true;update();view.home()
    $('loading').hidden=true
  }catch(err){
    if(signal.aborted)return
    ready=false
    $('state').textContent='Chưa tải được'
    $('loading').textContent='Không tải được địa hình. Hãy chọn tuyến khác hoặc tải lại trang.'
    $('note').textContent='Kiểm tra kết nối và thử lại.'
    console.error(err)
  }
}
function layers(){view.layers($('dots').checked,$('trace').checked)}
$('dots').onchange=$('trace').onchange=layers
$('terrain').onchange=()=>{
  history.replaceState(null,'','#'+keys[$('terrain').selectedIndex])
  selectRoute()
}
function fromHash(){
  const index=keys.indexOf(location.hash.slice(1))
  $('terrain').selectedIndex=index<0?4:index
  selectRoute()
}
window.onhashchange=fromHash
document.querySelectorAll('input[type=range],#weather,#mode').forEach(e=>e.oninput=()=>{if(ready)update()})
$('start').onclick=()=>{if(x>=end)reset();running=!running;status()}
$('reset').onclick=reset
$('studio').onclick=()=>{
  const active=$('studio').getAttribute('aria-pressed')!=='true'
  $('studio').setAttribute('aria-pressed',String(active))
  view.studio(active)
}
$('camera').onclick=view.home
$('profile').onclick=()=>view.camera([0,1.05,5.68])
$('above').onclick=()=>view.camera([0,6,.12])
function expand(){
  const active=document.body.classList.toggle('wide')
  if(active)document.querySelector('section').append($('actions'))
  else $('details').before($('actions'))
  $('expand').setAttribute('aria-pressed',String(active))
  $('expand').title=active?'Thu nhỏ khung nhìn':'Mở rộng khung nhìn'
  $('expand').setAttribute('aria-label',$('expand').title)
}
$('expand').onclick=expand
$('lesson').onclick=()=>{
  if(ready){running=false;update()}
  const mass=+$('mass').value,slope=ready?p.slope:0
  const pressures=[false,true].map(adaptive=>solve({route:0,mass,slope,adaptive,water:0,target:1,rain:false}))
  $('comparison').innerHTML='<b>'+mass+' kg · Độ dốc '+fmt(slope)+'°</b>'+pressures.map(q=>'<div>'+fmt(q.area*10000,0)+' cm² mỗi móng <b>'+fmt(q.pressure)+' kPa</b></div>').join('')
  $('study').showModal()
}
$('experiment').onclick=()=>{
  $('study').close()
  $('mass').value=650;$('weather').selectedIndex=0;$('mode').selectedIndex=0
  $('terrain').selectedIndex=0;$('terrain').onchange()
  $('mode').focus()
}
$('help').onclick=()=>$('info').showModal()
$('details').onclick=()=>{if(ready){running=false;update();$('tech').showModal()}}
window.onkeydown=e=>{
  if(e.key==='Escape'&&document.body.classList.contains('wide')&&!document.querySelector('dialog[open]'))expand()
  if(e.code==='Space'&&!document.querySelector('dialog[open]')&&!e.target.matches('button,select')){e.preventDefault();if(!e.repeat)$('start').click()}}
function sample(){
  return [t.toFixed(2),x.toFixed(3),$('place').textContent,p.mass,p.slope,p.water,+p.rain,+p.adaptive,p.target,running?m.speed.toFixed(3):0,m.pressure.toFixed(2),m.margin.toFixed(1),$('state').textContent].join(';')
}
$('csv').onclick=()=>{
  if(!ready)return
  const a=document.createElement('a')
  a.download='trau-viet.csv'
  a.href=URL.createObjectURL(new Blob(['\uFEFF',['Giây;Mét;Địa hình;kg;Độ dốc;Nước cm;Mưa;Thích nghi;Đặt m/s;Mô phỏng m/s;kPa;Dự trữ N;Trạng thái',...log,sample()].join('\n')],{type:'text/csv'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

let prev=performance.now(),last=-1
fromHash()
function frame(now){
  const dt=Math.min(.1,(now-prev)/1000);prev=now
  if(!ready){requestAnimationFrame(frame);return}
  if(running){
    const step=Math.min(end-x,dt*m.speed)
    x+=step;t+=step/m.speed
    if(data){
      p.slope=data.pose(x).slope*180/Math.PI
      m=solve(p)
      if(m.reason){running=false;update()}
    }
    if(x>=end){running=false;status()}
    if(t>=log.length*.5)log.push(sample())
  }
  if(last===-1||running&&now-last>80||!running&&last!==-2){
    if(data){
      $('metrics').textContent=fmt(end,2)+' m · Dốc '+fmt(p.slope)+'° · Lưới 5 cm'
      if(running)$('note').textContent='Dự trữ lực kéo '+fmt(m.margin,0)+' N. '+(p.adaptive?'Tự giảm tốc theo độ dốc.':'Giữ vận tốc đặt.')
    }
    $('progress').firstElementChild.style.width=(100*x/end)+'%'
    for(const [id,value,unit,d] of [['distance',x,'m',1],['time',t,'s',1],['speed',running?m.speed:0,'m/s',2],['pressure',m.pressure,'kPa',1]])
      $(id).innerHTML=fmt(value,d)+' <small>'+unit+'</small>'
    last=running?now:-2
  }
  view.draw(x,t,m)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
