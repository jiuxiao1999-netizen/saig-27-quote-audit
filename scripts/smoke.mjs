import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {names} from '../src/core/demo.js'
import * as X from 'xlsx'
import {readFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const context=await browser.newContext({offline:true,viewport:{width:1440,height:900}})
 const page=await context.newPage(),errors=[],requests=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.on('request',r=>{if(!r.url().startsWith('file:'))requests.push(r.url())})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('dialog',d=>d.accept())
 page.setDefaultTimeout(4000)
 await page.goto(pathToFileURL(resolve('dist/index.html')).href)
 const count=async n=>assert.equal(await page.textContent('#count'),String(n))
 await count(0)
 await page.click('#inject')
 await count(5)
 const layout=await page.evaluate(()=>{
  const grid=document.querySelector('#grid'),table=grid.querySelector('table')
  const toast=document.querySelector('#toast').getBoundingClientRect()
  const right=grid.getBoundingClientRect().left+grid.clientWidth
  return {width:table.getBoundingClientRect().width,overflow:grid.scrollWidth-grid.clientWidth,
   visible:['[data-k="price"]','[data-k="subtotal"]','.computed','[data-del]'].every(sel=>{
    const box=grid.querySelector(sel).getBoundingClientRect()
    return box.width>0&&box.right<=right&&box.bottom<=innerHeight
   }),toastClear:toast.height>0&&toast.bottom<grid.getBoundingClientRect().top}
 })
 console.log(layout)
 assert.ok(layout.width<=1020&&layout.overflow===0&&layout.visible&&layout.toastClear)
 await page.click('#fix')
 await count(0)
 await page.setInputFiles('#file','public/samples/'+names[1])
 await page.waitForSelector('.issue')
 await count(5)
 await page.click('.issue p')
 await page.click('#panel [data-fix]')
 await count(4)
 await page.click('#undo')
 await count(5)
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#export')])
 assert.equal(X.read(await readFile(await download.path())).SheetNames.length,4)
 await page.click('#fix')
 await count(0)
 await page.click('#gross')
 await page.selectOption('#rate','custom')
 await page.fill('#percent','7.5')
 await page.keyboard.press('Tab')
 await count(0)
 for(const [key,val] of Object.entries({qty:'123',unit:'米',price:'100',area:'55',subtotal:'100'}))await page.fill('[data-i="0"][data-k="'+key+'"]',val)
 await page.fill('#upper','壹元整')
 await page.reload()
 assert.ok(+await page.textContent('#count')>=5)
 const external=X.utils.book_new()
 X.utils.book_append_sheet(external,X.utils.aoa_to_sheet([['名称','单价','数量','金额'],['灯',75.004,16,1200]]),'外部报价')
 await page.setInputFiles('#file',{name:'单表.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:X.write(external,{bookType:'xlsx',type:'buffer'})})
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('独立单表模式'))
 await count(1)
 await page.click('#fix')
 await count(0)
 assert.equal(await page.locator('tbody tr').count(),1)
 assert.equal(await page.inputValue('[data-k="subtotal"]'),'1200.06')
 await page.click('#load')
 await page.fill('[data-i="0"][data-k="qty"]','2')
 await page.fill('[data-i="0"][data-k="subtotal"]','9504')
 await page.click('#panel [data-fix]')
 await count(0)
 assert.equal(await page.inputValue('[data-i="0"][data-k="subtotal"]'),'4752.00')
 await page.click('#clear')
 assert.equal(await page.evaluate(()=>localStorage.length),0)
 assert.equal(await page.locator('tbody tr').count(),0)
 console.log({errors,requests})
 assert.deepEqual(errors,[])
 assert.deepEqual(requests,[])
}finally{await browser.close()}
