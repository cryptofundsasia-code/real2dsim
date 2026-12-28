// Dùng đúng các tệp tĩnh của trang gốc, không đưa máy chủ hoặc bộ dữ liệu vào bản chạy thử.
import {copyFile, mkdir, readdir} from 'node:fs/promises'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const dest='.build/trau-viet'
const files=[
  'index.html','.nojekyll','LICENSE-APACHE','NOTICE',
  ...['ui.css','app.js','scene.js','model.js'].map(name=>'trau/'+name),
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
