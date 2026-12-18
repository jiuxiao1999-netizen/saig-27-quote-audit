import {AREA,EACH,makeRow,sync,fill,cents,money} from './engine.js'
const items=[
 ['主舞台','主舞台背景板',12,4.5,1,88],
 ['入口签到区','签到墙',6,2.5,1,96],
 ['舞台两翼','桁架喷绘',3.2,4.5,2,65],
 ['迎宾通道','道旗','','',16,75,'套'],
 ['园区路口','A字展板','','',6,120,'件'],
 ['分会场','KT板指引牌','','',8,45,'件'],
 ['主控台','灯光音响支架','','',2,680,'套'],
 ['贵宾入口','礼宾地毯',18,2,1,32],
 ['合影区','立体发光字','','',1,1580,'套'],
 ['展台区','展台围挡',8.5,1.2,4,56],
 ['咨询处','桌面立牌','','',10,22,'件'],
 ['出口','撤场清运','','',1,800,'项']
]
export function blank(){return sync({rows:[],points:[],prices:[],rate:'6',inclusive:false})}
export function demo(){
 const d=blank()
 items.forEach(([name,item,length,width,qty,price,unit='㎡'],i)=>{
  const p={pid:'P'+String(i+1).padStart(2,'0'),name,item,length,width,qty}
  d.points.push(p)
  d.prices.push({item,price,unit,mode:length?AREA:EACH})
  d.rows.push(makeRow(d,p))
 })
 return sync(d)
}
export function inject(random=true){
 const d=demo()
 function shuffle(list){
  if(random)for(let i=list.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
 }
 const codes=shuffle(['MISSING_POINT','PRICE_MISMATCH','AREA_ERROR','SUBTOTAL_ERROR','UPPERCASE_MISMATCH','UNIT_MISMATCH','TAX_ERROR','TOTAL_ERROR']).slice(0,5)
 const pool=shuffle([...d.rows])
 const take=(filter=()=>true)=>pool.splice(pool.findIndex(filter),1)[0]
 if(codes.includes('AREA_ERROR'))take(r=>r.mode===AREA).area='99.99'
 if(codes.includes('PRICE_MISMATCH')){
  const r=take()
  r.price=money(cents(r.price)+500)
  fill(r)
 }
 if(codes.includes('MISSING_POINT'))d.rows.splice(d.rows.indexOf(take()),1)
 if(codes.includes('SUBTOTAL_ERROR')){
  const r=take()
  r.subtotal=money(cents(r.subtotal)+8000)
 }
 if(codes.includes('UNIT_MISMATCH'))take().unit='米'
 sync(d)
 if(codes.includes('TAX_ERROR'))d.tax=money(cents(d.tax)+1200)
 if(codes.includes('TOTAL_ERROR'))d.total=money(cents(d.total)-3000)
 if(codes.includes('UPPERCASE_MISMATCH'))d.upper='玖'+d.upper.slice(1)
 return {d,codes}
}
export const names=['01_蜂鸟创意_活动报价合集_标准正确版.xlsx','02_蜂鸟创意_含5处预设错漏版.xlsx','03_蜂鸟创意_空白标准模板.xlsx']
