import {writeFile,mkdir,readFile} from 'node:fs/promises'
import {blank,demo,inject,names} from '../src/core/demo.js'
import {audit} from '../src/core/engine.js'
import {workbook,parse} from '../src/core/excel.js'
for(const [i,d] of [demo(),inject(false).d,blank()].entries()){
 const bytes=new Uint8Array(workbook(d))
 for(const folder of ['public/samples','deliverables/samples']){
  await mkdir(folder,{recursive:true})
  const path=folder+'/'+names[i]
  await writeFile(path,bytes)
  const restored=parse(await readFile(path))
  const n=audit(restored).issues.length
  if(!bytes.length||restored.rows.length!==d.rows.length||n!==[0,5,0][i])throw Error(path)
  console.log(path,bytes.length,'bytes',n,'issues')
 }
}
