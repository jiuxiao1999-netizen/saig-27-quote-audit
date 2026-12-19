import {AREA,EACH,cents,audit,titles,money,fixAll,sync,validRate} from './core/engine.js'
import {demo,inject,blank,names} from './core/demo.js'
import {columns,parse,report,workbook} from './core/excel.js'
const $=id=>document.getElementById(id)
const themeKey='saig27_theme'
const themeButton=$('theme-toggle')
function applyTheme(theme){
 document.documentElement.dataset.theme=theme
 themeButton.textContent=theme==='dark'?'切换至浅色':'切换至深色'
}
let initialTheme='light'
try{if(localStorage.getItem(themeKey)==='dark')initialTheme='dark'}catch{}
applyTheme(initialTheme)
themeButton.onclick=()=>{
 const next=document.documentElement.dataset.theme==='dark'?'light':'dark'
 applyTheme(next)
 try{localStorage.setItem(themeKey,next)}catch{notify('浏览器存储不可用，主题仅本次生效')}
}
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const fmt=n=>money(n).replace(/\B(?=(\d{3})+\.)/g,',')
const KEY='蜂鸟核价卫士-v1'
let d=demo(),tab='rows',t,custom=false,timer,undo,stored=true
try{
 const str=localStorage.getItem(KEY)
 if(str){const previous=JSON.parse(str);audit(previous);d=previous}
}catch{stored=false}
function notify(msg){
 $('toast').textContent=msg
 $('toast').style.display='block'
 clearTimeout(timer)
 timer=setTimeout(()=>$('toast').style.display='none',3500)
}
function save(clear){
 try{
  if(clear)localStorage.removeItem(KEY)
  else localStorage.setItem(KEY,JSON.stringify(d))
  stored=true
 }catch{stored=false;notify('浏览器存储不可用，当前数据仅保留在内存')}
}
function update(action,clear=false){
 const old=structuredClone(d)
 try{
  action()
  audit(d)
  undo=clear?null:old
  save(clear)
 }catch(e){d=old;notify(e.message)}
 render()
}
function replace(next){
 update(()=>{d=next;tab='rows';custom=false});$('grid').scrollTo(0,0);$('panel').scrollTo(0,0)
}
function changeTax(key,value){
 update(()=>{
  const old=audit(d)
  d[key]=value
  const synced=sync({...d})
  for(const k of ['tax','total','upper'])if(!old.issues.some(e=>e.key===k))d[k]=synced[k]
 })
}
function diff(a,b){
 a=[...a];b=[...b]
 const m=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0))
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
  m[i][j]=a[i]===b[j]?1+m[i+1][j+1]:Math.max(m[i+1][j],m[i][j+1])
 let i=0,j=0,left='',right=''
 while(i<a.length||j<b.length){
  if(a[i]===b[j]){left+=esc(a[i++]);right+=esc(b[j++])}
  else if(i<a.length&&(j===b.length||m[i+1][j]>=m[i][j+1]))left+='<mark>'+esc(a[i++])+'</mark>'
  else right+='<mark>'+esc(b[j++])+'</mark>'
 }
 return [left,right]
}
function summary(){
 const active=document.activeElement
 $('status').textContent=(stored?'本地':'仅内存')+' · '+(d.single?'独立单表模式':'三表对照模式')
 $('net').className=!d.inclusive?'active':''
 $('gross').className=d.inclusive?'active':''
 custom=custom||!['3','6','9','13'].includes(String(d.rate))
 $('rate').value=custom?'custom':d.rate
 $('custom').hidden=!custom
 $('percent').value=d.rate
 const cards=[['物料明细',d.rows.length+' <small>行</small>','总面积　'+fmt(t.area)+' ㎡'],['不含税合计','¥ '+fmt(t.net),d.inclusive?'由含税总计反推':'按核算小计汇总'],['税额 · '+d.rate+'%','¥ '+fmt(t.tax),'tax'],['含税总计','¥ '+fmt(t.total),'total']]
 if(!$('cards').children.length)$('cards').innerHTML=cards.map(([, ,k],i)=>'<article><label></label><strong></strong><div>'+(i>=2?'<label>申报'+(i===2?'税额':'含税总计')+' <input inputmode="decimal" autocomplete="off" id="'+k+'"></label>':'')+'</div></article>').join('')
 cards.forEach(([title,value,k],i)=>{
  const el=$('cards').children[i]
  el.children[0].textContent=title
  el.children[1].innerHTML=value
  if(i<2)el.children[2].textContent=k
 })
 for(const k of ['tax','total','upper']){
  if(active!==$(k))$(k).value=d[k]
  $(k).classList.toggle('bad',t.issues.some(e=>e.key===k))
 }
 const match=!t.issues.some(e=>e.key==='upper')
 const [sys,human]=match?[t.upper,'']:diff(t.upper,d.upper.slice(0,128))
 $('upperSys').innerHTML=sys
 $('diff').innerHTML=match?'':'人工　'+(human||'<mark>缺失</mark>')
 $('match').textContent=match?'✓ 一致':'大写不符'
 $('match').className=match?'ok':'err'
 $('adopt').disabled=match
}
const tabs={rows:'活动报价单',points:'活动点位清单',prices:'标准价格表'}
const widths={id:32,pid:58,name:77,item:97,mode:95,length:53,width:53,area:67,qty:41,unit:36,price:76,subtotal:82,calc:84,note:65}
const numeric=['qty','length','width','subtotal','area','price']
function grid(){
 const el=$('grid'),{scrollTop,scrollLeft}=el
 $('tabs').innerHTML=Object.entries(tabs).filter(([k])=>!d.single||k==="rows").map(([k,v])=>'<button data-tab="'+k+'" class="'+(k===tab?'chosen':'')+'">'+v+' <span>'+d[k].length+'</span></button>').join('')
 const fields=Object.keys(columns[tab])
 const keys=tab==='rows'?[...fields.slice(0,-1),'calc','note']:fields
 const head=keys.map(k=>'<th style="width:'+(widths[k]||105)+'px">'+(columns[tab][k]||'核算小计(元)')+'</th>').join('')
 el.innerHTML='<table><thead><tr>'+head+(tab==='points'?'<th>覆盖状态</th>':'')+'<th style="width:42px">操作</th></tr></thead><tbody>'+d[tab].map((r,i)=>{
  const cells=keys.map(k=>{
   if(k==='calc')return '<td class="computed">'+fmt(t.lines[i].subtotal)+'</td>'
   const attr=' data-i="'+i+'" data-k="'+k+'" aria-label="第'+(i+1)+'行'+columns[tab][k]+'"'
   const v=esc(['price','subtotal','area'].includes(k)&&/^\d+(\.\d{1,2})?$/.test(r[k])?money(cents(r[k])):r[k])
   return '<td>'+(k==='mode'?'<select'+attr+'>'+[AREA,EACH].map(m=>'<option '+(r.mode===m?'selected':'')+'>'+m+'</option>').join('')+'</select>':'<input autocomplete="off" spellcheck="false" '+attr+' '+(numeric.includes(k)?'inputmode="decimal"':'')+' value="'+v+'">')+'</td>'
  }).join('')
  const miss=t.issues.findIndex(e=>e.point===r)
  return '<tr>'+cells+(tab==='points'?'<td>'+(miss<0?'<span class="ok">已覆盖</span>':'<button class="err" data-fix="'+miss+'">漏项 · 补齐</button>')+'</td>':'')+'<td><button data-del="'+i+'">删除</button></td></tr>'
 }).join('')+'</tbody></table>'+(d[tab].length?'':'<div class="empty">暂无数据，拖入 Excel 或新增一行</div>')
 el.scrollTop=scrollTop;el.scrollLeft=scrollLeft
 paint()
}
function paint(){
 if(tab==='points'){
  Array.from($('grid').querySelector('tbody').rows).forEach((row,i)=>{
   const miss=t.issues.findIndex(e=>e.point===d.points[i])
   row.cells[6].innerHTML=miss<0?'<span class="ok">已覆盖</span>':'<button class="err" data-fix="'+miss+'">漏项 · 补齐</button>'
  })
 }
 if(tab!=='rows')return
 const rows=$('grid').querySelector('tbody').rows
 for(const el of $('grid').querySelectorAll('.invalid')){el.className='';el.title=''}
 t.lines.forEach((l,i)=>rows[i].querySelector('.computed').textContent=fmt(l.subtotal))
 for(const e of t.issues)if(e.i>=0){
  const td=rows[e.i].querySelector('[data-k="'+e.key+'"]').parentElement
  td.className='invalid';td.title=titles[e.code]+' · '+e.detail
 }
}
function panel(){
 const list=t.issues
 $('count').textContent=list.length
 $('count').className=list.length?'err':'ok'
 $('fix').disabled=!list.length
 const el=$('panel'),scroll=el.scrollTop
 const stats=Object.entries(titles).map(([k,v])=>{
  const n=list.filter(e=>e.code===k).length
  return n?'<span>'+v+' '+n+'</span>':''
 }).join('')
 el.innerHTML=list.length?'<div class="stats">'+stats+'</div>'+list.map((e,i)=>{
  const p=e.point||d.rows[e.i]
  return '<div class="issue" data-go="'+i+'"><b>'+titles[e.code]+'</b><small>'+esc(p?p.pid+' · '+p.name:'核算汇总')+'</small><p>'+esc(e.detail)+'</p><button data-'+(e.fix?'fix':'go')+'="'+i+'">'+(!e.fix?'定位复核':e.point?'一键补齐到报价单':e.code==='DUPLICATE_ITEM'?'删除重复行':'单条修复')+' ↗</button></div>'
 }).join(''):'<div class="empty"><strong>✓</strong><h3>'+(d.rows.length?'未发现错漏':'等待导入报价单')+'</h3>'+(d.rows.length?d.single?'已完成表内核算':'12 类规则已检查 · '+d.points.length+' 项点位已覆盖':'可加载标准正确示例')+'</div>'
 el.scrollTop=scroll
}
function render(edit=false){
 t=audit(d);summary();panel()
 if(edit)paint();else grid()
 $('undo').disabled=!undo
}
function locate(e){
 let el
 if(e.i<0&&!e.point)el=$(e.key)
 else{
  tab=e.point?'points':'rows';grid()
  el=$('grid').querySelector('[data-i="'+(e.point?d.points.indexOf(e.point):e.i)+'"][data-k="'+e.key+'"]')
 }
 el.scrollIntoView({block:'center',inline:'center'})
 el.focus({preventScroll:true})
 el.closest('tr,article,.compare').animate([{background:'var(--highlight)'},{}],1200)
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button,[data-go]')
 if(!btn)return
 const {go,fix,del,tab:key}=btn.dataset
 if(key){tab=key;grid();$('grid').scrollTo(0,0)}
 if(go!=null)locate(t.issues[go])
 if(del!=null)update(()=>d[tab].splice(+del,1))
 if(fix!=null){
  const e=t.issues[fix]
  if(e.code==='DUPLICATE_ITEM'&&!confirm('删除此条重复计费记录？'))return
  update(()=>{
   e.fix()
   const next=sync({...d})
   for(const k of ['tax','total','upper'])if(!t.issues.some(x=>x.key===k))d[k]=next[k]
  })
 }
})
document.addEventListener('input',ev=>{
 const el=ev.target,{i,k}=el.dataset
 if(i==null&&!['tax','total','upper'].includes(el.id))return
 const obj=i!=null?d[tab][i]:d,key=k||el.id,old=obj[key]
 if(!el.dataset.editing){undo=structuredClone(d);el.dataset.editing='1'}
 obj[key]=el.value
 try{audit(d)}catch(e){obj[key]=old;el.value=old;notify(e.message)}
 save();render(true)
})
document.addEventListener('focusout',ev=>{delete ev.target.dataset.editing})
$('clear').onclick=()=>{
 if(confirm('清空当前报价、价格表和点位清单？此操作无法撤销。')){
  update(()=>{tab='rows';custom=false;d=blank()},true)
  if(stored)notify('已清空本地数据')
 }
}
$('load').onclick=()=>replace(demo())
$('inject').onclick=()=>{replace(inject().d);notify('已在标准示例中随机埋入 5 处错漏')}
$('undo').onclick=()=>{if(undo)replace(undo)}
$('adopt').onclick=()=>update(()=>d.upper=t.upper)
$('fix').onclick=()=>{
 if(t.issues.some(e=>e.code==='DUPLICATE_ITEM')&&!confirm('批量修复会删除重复计费行，确认继续？'))return
 update(()=>fixAll(d));notify(t.issues.length?'其余项目需人工复核':'已修复全部错漏')
}
$('net').onclick=()=>changeTax('inclusive',false)
$('gross').onclick=()=>changeTax('inclusive',true)
$('rate').onchange=e=>{
 custom=e.target.value==='custom'
 if(custom){summary();$('percent').select()}
 else changeTax('rate',e.target.value)
}
$('percent').onchange=e=>{
 if(validRate(e.target.value))changeTax('rate',e.target.value)
 else{notify('请输入 0 到 100 的税率');summary()}
}
$('add').onclick=()=>{
 update(()=>d[tab].push(Object.fromEntries(Object.keys(columns[tab]).map(k=>[k,k==='id'?d.rows.length+1:k==='mode'?EACH:k==='qty'?1:'']))))
 $('grid').querySelector('tbody tr:last-child input')?.focus()
}
async function openFile(f){
 try{
  if(!f)return
  if(!/\.xlsx$/i.test(f.name)||f.size>15000000)throw Error('请导入 15 MB 以内的 .xlsx 文件')
  replace(parse(await f.arrayBuffer()));notify('已导入 '+d.rows.length+' 行，检出 '+t.issues.length+' 项')
 }catch(e){notify('导入失败 · '+e.message)}
}
$('upload').onclick=()=>$('file').click()
$('file').onchange=e=>{openFile(e.target.files[0]);e.target.value=''}
window.ondragover=e=>{e.preventDefault();$('drop').style.display='grid'}
window.ondragleave=e=>{if(!e.relatedTarget)$('drop').style.display='none'}
window.ondrop=e=>{e.preventDefault();$('drop').style.display='none';openFile(e.dataTransfer.files[0])}
function download(bytes,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('export').onclick=()=>download(report(d),'蜂鸟创意_报价审核报告.xlsx')
names.forEach((name,i)=>{
 const b=document.createElement('button');b.textContent=name
 b.onclick=()=>{download(workbook([demo(),inject(false).d,blank()][i]),name);b.closest('details').open=false}
 $('samples').append(b)
})
render()
