// Dùng đúng các tệp tĩnh của trang gốc, không đưa máy chủ hoặc dữ liệu không dùng vào bản chạy thử.
import {copyFile, mkdir, readdir} from 'node:fs/promises'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const dest='.build/trau-viet'
const files=[
  'index.html','.nojekyll','LICENSE','LICENSE-GROUNDS','LICENSE-MIT','LICENSE-APACHE','NOTICE',
  ...['ui.css','app.js','scene.js','model.js','canvas.js','lidar.js','buffalo.js'].map(name=>'trau/'+name),
  ...['ground','obstacles','robot','lang','dae'].map(n=>'site/lib/'+n+'.js'),
  ...(await readdir('site/data')).filter(n=>/\.(bin\.gz|jpg|json)$/.test(n)&&!n.includes('props')).map(n=>'site/data/'+n),
  ...['three.core.min.js','three.module.min.js','OrbitControls.js','LICENSE.txt'].map(name=>'site/vendor/three/'+name),
  ...(await readdir('site/fonts')).filter(name=>/\.(woff2|txt)$/.test(name)).map(name=>'site/fonts/'+name)
]
for(const file of files){
  const out=dest+'/'+file
  await mkdir(dirname(out),{recursive:true})
  await copyFile(file,out)
}
console.log('Trâu Việt · '+files.length+' tệp trong '+dest)
if(process.argv.includes('--serve')){
  process.env.SITE_DIR=dest
  await import('../server/dev.mjs')
}
