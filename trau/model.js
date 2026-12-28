// Dữ liệu giả định để so sánh kịch bản, không phải đặc tính thiết bị.
export const routes = [
  // góc, nước (cm), ma sát, cản nền, sức chịu (kPa), vật cản (m)
  [0,0,.46,.09,48,.06],
  [0,35,.40,.11,70,.14],
  [18,0,.62,.06,100,.08],
  [8,0,.53,.10,80,.18]
]
export function solve({route,mass,slope,water,target,rain,adaptive}) {
  const [,,mu,rolling,capacity,obstacle]=routes[route]
  const angle=slope*Math.PI/180, depth=water/100
  const normal=mass*9.81*Math.cos(angle)
  const area=adaptive?.065:.035
  const pressure=normal/(3000*area)
  const limit=capacity*(rain?.72:1)
  const grip=mu*(rain?.62:1)
  const pull=Math.min(5200,grip*normal)
  const load=mass*9.81*Math.sin(angle)+normal*rolling
  const clearance=adaptive?.24:.12
  const requested=target/(adaptive?1+depth*1.5+Math.abs(slope)/25+obstacle*2:1)
  // ρ = 1000 kg/m³, Cd = 1, bề rộng ngập quy đổi 0,6 m
  const drag=300*depth*requested**2
  const margin=pull-Math.abs(load+drag)
  const reason=depth>.65?'Nước quá sâu. Giảm xuống tối đa 65 cm.':
    pressure>limit?'Nguy cơ lún. Giảm tải hoặc mở rộng móng bằng bước thích nghi.':
    margin<=0?'Thiếu lực kéo hoặc hãm. Giảm dốc, tải hoặc vận tốc.':
    clearance<obstacle?'Dễ vấp vật cản. Chọn bước thích nghi.':''
  return {pressure,limit,grip,pull,load,drag,margin,area,clearance,reason,speed:reason?0:requested}
}
// Hệ số giả định cho sáu bề mặt, thứ tự theo ids trong lidar.js.
routes.push([0,0,.78,.025,500,.02],[0,0,.57,.07,140,.09],
  [0,0,.48,.09,90,.08],[0,0,.66,.08,170,.15],
  [0,0,.68,.09,120,.12],[0,0,.55,.08,125,.1])
