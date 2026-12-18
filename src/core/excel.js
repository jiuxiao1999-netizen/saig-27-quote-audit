import * as X from 'xlsx'
import Style from 'xlsx-js-style'
import {AREA,EACH,audit,titles,money,sync} from './engine.js'
import {blank} from './demo.js'
export const columns={
 rows:{id:'编号',pid:'点位编号',name:'点位名称',item:'物料名称',mode:'计价方式',length:'规格长(m)',width:'规格宽(m)',area:'申报面积(㎡)',qty:'数量',unit:'单位',price:'申报单价(元)',subtotal:'申报小计(元)',note:'备注'},
 points:{pid:'点位编号',name:'点位名称',item:'应配物料',length:'规格长(m)',width:'规格宽(m)',qty:'数量'},
 prices:{item:'物料名称',mode:'计价方式',unit:'标准单位',price:'指导价(元)'}
}
const sheets={prices:'标准价格表',points:'活动点位清单',rows:'活动报价单'}
const numeric=['length','width','area','qty','price','subtotal']
const number=v=>/^\d+(\.\d+)?$/.test(v)&&String(v).length<16?Number(v):String(v??'')
const matrix=(d,k)=>[Object.values(columns[k]),...d[k].map(r=>Object.keys(columns[k]).map(f=>numeric.includes(f)?number(r[f]):String(r[f]??'')))]
function add(book,name,rows,red=()=>false,headers=[0]){
 const w=X.utils.aoa_to_sheet(rows)
 w['!cols']=Array.from({length:Math.max(...rows.map(r=>r.length))},(_,j)=>({wch:Math.min(65,Math.max(14,...rows.map(r=>String(r[j]??'').length*1.8+3)))}))
 w['!rows']=rows.map(()=>({hpt:29}))
 rows.forEach((r,i)=>r.forEach((v,j)=>{
  const cell=w[X.utils.encode_cell({r:i,c:j})]
  if(!cell)return
  const head=headers.includes(i),bad=red(i,j)
  cell.s={font:{name:'Microsoft YaHei',sz:11,bold:head||!!bad,color:{rgb:head?'FFFFFF':bad?'BC243C':'1B3842'}},
    fill:{patternType:'solid',fgColor:{rgb:head?'09584F':bad?'FFE1E1':i%2?'F0F7F6':'FFFFFF'}},
    alignment:{vertical:'center',wrapText:true},numFmt:typeof v==='number'?'#,##0.00####':'General'}
  if(typeof bad==='string')cell.c=[{a:'蜂鸟核价卫士',t:bad}]
 }))
 X.utils.book_append_sheet(book,w,name)
}
const write=book=>Style.write(book,{type:'array',bookType:'xlsx',compression:true})
export function workbook(d){
 const b=X.utils.book_new()
 for(const k of Object.keys(sheets)){
  const rows=matrix(d,k)
  if(k==='rows')rows.push([],['税率',d.rate+'%'],['报价口径',d.inclusive?'含税报价':'不含税报价'],['申报税额',number(d.tax)],['申报含税总计',number(d.total)],['人工填报大写金额',d.upper])
  add(b,sheets[k],rows)
 }
 return write(b)
}
const aliases=new Map([
 ...['名称','品名','项目名称'].map(h=>[h,'物料名称']),
 ...['金额','合价','总价'].map(h=>[h,'小计']),
 ['长度','长'],['宽度','宽'],['点位','点位名称']
])
const clean=s=>String(s??'').trim().replace(/\s|[（(].*?[)）]|申报|规格|标准/g,'').replace('应配物料','物料名称').replace('指导价','单价')
const norm=s=>aliases.get(clean(s))??clean(s)
export function parse(data){
 if(data.byteLength>15000000)throw Error('请选择小于 15 MB 的报价文件')
 const book=X.read(data,{type:'array',sheetRows:5010,cellNF:true,cellHTML:false,bookVBA:false})
 const d=blank(),single=book.SheetNames.length===1
 if(single)d.single=true
 const meta={}
 for(const [k,title] of Object.entries(sheets)){
  if(single&&k!=='rows')continue
  const sheet=book.Sheets[single?book.SheetNames[0]:title]
  if(!sheet)throw Error('缺少工作表「'+title+'」')
  const range=X.utils.decode_range(sheet['!fullref']||sheet['!ref']||'A1')
  if(range.e.c>100||range.e.r>5000)throw Error('表格超出 5000 行或 100 列，请拆分')
  const rows=X.utils.sheet_to_json(sheet,{header:1,defval:'',blankrows:true})
  const start=rows.findIndex(r=>r.some(c=>norm(c)==='物料名称')&&(k!=='rows'||r.some(c=>['单价','小计'].includes(norm(c)))))
  if(k==='rows'&&start<0)throw Error(title+' 需包含物料名称（名称/品名/项目名称）及单价或金额列')
  if(start<0)throw Error(title+' 缺少物料名称列')
  const header=rows[start].map(norm)
  const map=Object.entries(columns[k]).map(([key,h])=>[key,header.indexOf(norm(h))])
  for(const [i,values] of rows.entries()){
   if(i===start||values.every(v=>v===''))continue
   const label=String(values[0]).replace(/[（(].*?[)）]/g,'').trim()
   if(k==='rows'&&['税率','报价口径','申报税额','申报含税总计','人工填报大写金额'].includes(label)){
    const cell=sheet[X.utils.encode_cell({r:range.s.r+i,c:range.s.c+1})]
    meta[label]=label==='税率'&&typeof cell?.v==='number'&&cell.z?.includes('%')
     ? Number((cell.v*100).toFixed(6)) : values[1]
    continue
   }
   if(i<start)continue
   const r=Object.fromEntries(map.map(([key,j])=>[key,String(values[j]??'').trim()]))
   if(single&&!header.includes('编号'))r.id=d.rows.length+1
   if(!r.mode&&single&&(r.area||r.length&&r.width))r.mode=AREA
   if(k!=='points'&&(!r.mode||/面积|㎡/.test(r.mode)))r.mode=r.mode||r.unit==='㎡'?AREA:EACH
   if(k!=='points'&&/件/.test(r.mode))r.mode=EACH
   d[k].push(r)
  }
 }
 if('税率'in meta){
  const v=meta.税率
  d.rate=String(v).trim().replace(/[%％]$/,'').trim()
 }
 if(meta.报价口径)d.inclusive=String(meta.报价口径).startsWith('含税')
 sync(d)
 for(const [key,h] of Object.entries({tax:'申报税额',total:'申报含税总计',upper:'人工填报大写金额'}))if(h in meta)d[key]=String(meta[h])
 audit(d)
 return d
}
export function report(d){
 const b=X.utils.book_new(),t=audit(d),list=t.issues
 const summary=[['核算项目','系统核算','人工申报','审核结果'],['报价口径',d.inclusive?'含税报价':'不含税报价'],['税率',d.rate+'%'],['不含税合计',number(money(t.net))]]
 for(const [key,title] of Object.entries({tax:'税额',total:'含税总计',upper:'人民币大写'}))summary.push([title,key==='upper'?t.upper:number(money(t[key])),number(d[key]),list.find(e=>e.i<0&&e.key===key)?.detail||'一致'])
 summary.push(['错漏条数',String(list.length)])
 add(b,'核算汇总与大小写核对',summary,(i,j)=>j>=2&&summary[i][3]&&i>0&&summary[i][3]!=='一致')
 const detail=matrix(d,'rows')
 detail.forEach((row,i)=>{
  const l=t.lines[i-1]
  row.push(...(i?[l.area?number(money(l.area)):'',number(money(l.subtotal)),list.filter(e=>e.i===i-1).map(e=>titles[e.code]+' '+e.detail).join(' / ')]:['核算面积','核算小计','差异说明']))
 })
 add(b,'报价明细对比(含标红差异说明)',detail,(i,j)=>i>0&&(j===15?detail[i][15]:list.find(e=>e.i===i-1&&e.key===Object.keys(columns.rows)[j])?.detail))
 add(b,'漏项与错漏审计清单',[['规则','点位编号','点位名称','物料名称','原因与差额'],...list.map(e=>{
  const r=e.point||d.rows[e.i]||{}
  return [titles[e.code],r.pid||'',r.name||'',r.item||'',e.detail]
 })],(i,j)=>i>0&&j===0)
 add(b,'标准价格表与点位清单',[...matrix(d,'prices'),[],...matrix(d,'points')],undefined,[0,d.prices.length+2])
 return write(b)
}
