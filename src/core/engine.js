export const AREA='按面积(㎡)', EACH='按件/套/项'
export const titles={
 PRICE_MISMATCH:'单价偏差', SUBTOTAL_ERROR:'小计错误', AREA_ERROR:'面积错误', TAX_ERROR:'税额错误',
 TOTAL_ERROR:'含税总计错误', UPPERCASE_MISMATCH:'大写不符', MISSING_POINT:'点位漏项', UNMAPPED_POINT:'点位错配',
 DUPLICATE_ITEM:'重复计费', UNIT_MISMATCH:'单位不符', INVALID_VALUE:'数值或字段无效', SPEC_ANOMALY:'规格或价格异常'
}
const S=1000000n
const div=(a,b)=> (a+b/2n)/b
function decimal(x){
 const m=/^(\d{0,14})(?:\.(\d{0,6}))?$/.exec(String(x??'').trim())
 return m&&(m[1]||m[2])?BigInt(m[1]||0)*S+BigInt((m[2]||'').padEnd(6,'0')):-1n
}
const positive=x=>decimal(x)>0n?decimal(x):0n
function safe(x){
 if(x>9007199254740991n) throw Error('金额或面积超出安全范围，请核对数字')
 return Number(x)
}
export const cents=x=>decimal(x)<0n?-1:safe(div(decimal(x)*100n,S))
export const money=n=>(n<0?'-':'')+String(BigInt(Math.abs(n))/100n)+'.'+String(Math.abs(n)%100).padStart(2,'0')
export const delta=n=>(n>0?'+':'')+money(n)
export const validRate=x=>decimal(x)>=0n&&decimal(x)<=100n*S
export function amountCentsToChineseUppercase(cents){
 if(!Number.isSafeInteger(cents)||cents<0)throw Error('金额必须为非负整数分')
 const digits='零壹贰叁肆伍陆柒捌玖', groups=['','万','亿','万亿']
 const str=money(cents).split('.')[0]
 let result='',zero=false,used=false
 for(let i=0;i<str.length;i++){
  const pos=str.length-i-1,n=+str[i]
  if(n){
   if(zero&&result)result+='零'
   result+=digits[n]+['','拾','佰','仟'][pos%4]
   zero=false;used=true
  }else zero=true
  if(pos%4===0&&used){result+=groups[Math.floor(pos/4)];used=false}
 }
 const j=Math.floor(cents%100/10),f=cents%10
 return (result||'零')+'元'+(j?digits[j]+'角':f&&result?'零':'')+(f?digits[f]+'分':'整')
}
export function line(r){
 const area=r.mode===AREA?div(positive(r.length)*positive(r.width)*100n,S*S):0n
 const price=Math.max(0,cents(r.price))
 const subtotal=div((r.mode===AREA?area:100n)*positive(r.qty)*positive(r.price),S*S)
 return {area:safe(area),subtotal:safe(subtotal),price}
}
export function totals(d){
 const lines=d.rows.map(line)
 const base=lines.reduce((s,r)=>s+BigInt(r.subtotal),0n)
 const area=lines.reduce((s,r,i)=>s+BigInt(r.area)*positive(d.rows[i].qty),0n)
 if(!validRate(d.rate))throw Error('税率应为 0 至 100 的数字')
 const rate=decimal(d.rate)
 const net=d.inclusive?div(base*100n*S,100n*S+rate):base
 const total=d.inclusive?base:base+div(net*rate,100n*S)
 return {lines,area:safe(div(area,S)),net:safe(net),tax:safe(total-net),total:safe(total),upper:amountCentsToChineseUppercase(safe(total))}
}
export function sync(d){
 const t=totals(d)
 Object.assign(d,{tax:money(t.tax),total:money(t.total),upper:t.upper})
 return d
}
export function fill(r){
 const t=line(r)
 return Object.assign(r,{area:r.mode===AREA?money(t.area):'',subtotal:money(t.subtotal)})
}
const standard=(d,item)=>d.prices.find(p=>p.item===item)
export function makeRow(d,p){
 const s=standard(d,p.item)
 let n=d.rows.length+1
 while(d.rows.some(r=>String(r.id)===String(n)))n++
 return fill({...p,id:n,unit:s?.unit||'',price:s?.price??'',mode:s?.mode||EACH,note:''})
}
export function audit(d){
 const t=totals(d), issues=[],seen=new Set()
 function add(code,i,key,detail,fix,point){
  issues.push({code,i,key,detail,fix,point})
 }
 d.rows.forEach((r,i)=>{
  const a=t.lines[i],s=standard(d,r.item)
  const p=d.points.find(p=>p.pid===r.pid&&p.item===r.item)
  const change=(k,v)=>()=>{
   r[k]=v
   if(['qty','price','length','width','area','mode'].includes(k))r.subtotal=money(line(r).subtotal)
  }
  const issue=(code,k,detail,v)=>add(code,i,k,detail,v==null?null:change(k,v))
  if(!d.single&&(!p||p.name!==r.name)){
   const match=p||d.points.find(x=>x.item===r.item&&x.name===r.name)
   issue('UNMAPPED_POINT',p?'name':'pid',p?'登记名称为 '+p.name:'清单未登记该点位与物料组合',p?p.name:match?.pid)
  }
  const k=JSON.stringify([r.pid||r.name,r.item])
  if(seen.has(k))add('DUPLICATE_ITEM',i,'item','同点位同物料重复，涉及 ¥'+money(a.subtotal),()=>d.rows.splice(i,1))
  seen.add(k)
  if(d.single?!r.item:!s)issue('INVALID_VALUE','item',d.single?'缺少物料名称':'未找到物料指导价，请核对名称')
  if(!String(r.id??'').trim())issue('INVALID_VALUE','id','缺少编号',i+1)
  if(s&&r.unit!==s.unit)issue('UNIT_MISMATCH','unit','标准单位为 '+s.unit,s.unit)
  if(s&&r.mode!==s.mode)issue('UNIT_MISMATCH','mode','计价方式应为 '+s.mode,s.mode)
  const fields={qty:'数量',price:'单价',...(r.mode===AREA?{length:'长',width:'宽',area:'申报面积'}:{}),subtotal:'申报小计'}
  for(const [key,label] of Object.entries(fields)){
   const v=decimal(r[key])
   const suggestion=key==='price'?s?.price:key==='area'?money(a.area):key==='subtotal'?money(a.subtotal):p?.[key]
   if(v<=0n||(['area','subtotal','price'].includes(key)&&cents(r[key])<=0))
    issue('INVALID_VALUE',key,label+'须为正数，最多 6 位小数',suggestion)
   else if(['width','length'].includes(key)&&v>50n*S)
    issue('SPEC_ANOMALY',key,label+'超过 50 m，请复核',decimal(suggestion)<=50n*S?suggestion:null)
   else if(['qty','length','width'].includes(key)&&decimal(p?.[key])>0n&&decimal(p[key])!==v)
    issue('SPEC_ANOMALY',key,label+'与点位清单不符，登记值 '+p[key],p[key])
  }
  if(s){
   const ref=cents(s.price),diff=a.price-ref
   if(ref<=0)issue('INVALID_VALUE','item','标准价格表指导价无效')
   else if(diff){
    const percentage=div(BigInt(Math.abs(diff))*10000n,BigInt(ref)).toString().padStart(3,'0').replace(/(..)$/,'.$1')
    issue('PRICE_MISMATCH','price','指导价 ¥'+money(ref)+'，差额 '+delta(diff)+' 元（'+percentage+'%）',s.price)
    if(BigInt(Math.abs(diff))*10n>BigInt(ref)*3n)issue('SPEC_ANOMALY','price','单价偏离指导价超过 30%',s.price)
   }
  }
  function compare(key,code,unit){
   const value=cents(r[key])
   if(value!==a[key])issue(code,key,'应为 '+money(a[key])+unit+(value<0?'，申报无效':'，差 '+delta(value-a[key])+unit),money(a[key]))
  }
  if(r.mode===AREA)compare('area','AREA_ERROR',' ㎡')
  compare('subtotal','SUBTOTAL_ERROR',' 元')
 })
 d.points.forEach(p=>{
  if(!seen.has(JSON.stringify([p.pid,p.item]))){
   const row=makeRow({...d,rows:[]},p)
   add('MISSING_POINT',-1,'pid',p.item+' · '+(standard(d,p.item)?'预计漏算 ¥'+row.subtotal:'缺指导价'),()=>d.rows.push(makeRow(d,p)),p)
  }
 })
 for(const key of ['tax','total','upper']){
  const expected=key==='upper'?t.upper:money(t[key]),v=key==='upper'?String(d[key]).replace(/正$/,'整').replace(/角$/,'角整'):cents(d[key])
  if(v!==t[key])add({tax:'TAX_ERROR',total:'TOTAL_ERROR',upper:'UPPERCASE_MISMATCH'}[key],-1,key,
   '应为 '+expected+(key==='upper'||v<0?'':' 元，差 '+delta(v-t[key])+' 元'),()=>{d[key]=expected})
 }
 return {...t,issues}
}
export function fixAll(d){
 for(let pass=0;pass<5;pass++){
  const before=JSON.stringify(d)
  const issues=audit(d).issues
  // Restore a mistyped point before evaluating missing lines, avoiding duplicate inserts.
  const mappings=issues.filter(e=>e.code==='UNMAPPED_POINT'&&e.fix)
  for(const e of (mappings.length?mappings:issues).reverse())e.fix?.()
  if(JSON.stringify(d)===before)break
 }
 return d
}
