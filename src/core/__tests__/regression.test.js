import {test,expect} from 'bun:test'
import * as X from 'xlsx'
import {parse} from '../excel.js'
import {demo} from '../demo.js'
import {audit,fixAll,line,money} from '../engine.js'
function single(rows,z){
 const b=X.utils.book_new(),s=X.utils.aoa_to_sheet(rows)
 if(z)s.B4.z=z
 X.utils.book_append_sheet(b,s,'报价')
 return parse(X.write(b,{type:'array',bookType:'xlsx'}),demo())
}
for(const [i,sum] of ['金额','合价','总价','申报小计','小计'].entries())test('单表别名及隔离 '+sum,()=>{
 const j=i%4
 const d=single([[['名称','品名','物料名称','项目名称'][j],['单价','单价(元)','申报单价','申报单价(元)'][j],sum,['长','长度','规格长','规格长(m)'][j],['宽','宽度','规格宽','规格宽(m)'][j],['面积','申报面积','申报面积(㎡)'][i%3],'数量','单位',i?'点位':'点位名称','点位编号','计价方式','备注'],
 ['海报',3,11,2,2,4,1,'㎡','门口','P01','面积','打样']])
 expect(d).toMatchObject({single:true,points:[],prices:[]})
 expect(d.rows[0]).toMatchObject({name:'门口',pid:'P01',item:'海报',note:'打样',unit:'㎡'})
 expect(audit(d).issues.map(e=>e.code)).toEqual(['SUBTOTAL_ERROR'])
 expect(fixAll(d).rows).toHaveLength(1)
 expect(audit(d).issues).toHaveLength(0)
})
for(const h of [['名称','数量'],['单价','金额']])test('拒绝缺列 '+h,()=>expect(()=>single([h])).toThrow(/物料名称.*单价或金额/))
for(const [v,z,rate] of [[0.5,'0.00','0.5'],[0.06,'0%','6'],['6%',null,'6'],[0.06,null,'0.06']])test('税率 '+v+' '+z,()=>{
 expect(single([['品名','数量','单价','金额'],['灯',1,100,100],[],['税率',v]],z).rate).toBe(rate)
})
test('单价乘完舍入及独立重复检查',()=>{
 const d=single([['品名','数量','单价','金额'],['灯',16,75.004,1200]])
 expect(audit(d).lines[0].subtotal).toBe(120006)
 expect(audit(d).issues[0].detail).toContain('-0.06')
 d.rows.push({...d.rows[0]})
 expect(audit(d).issues.some(e=>e.code==='DUPLICATE_ITEM')).toBe(true)
})
for(const [price,upper,ok] of [[0.1,'零元壹角',true],[0.1,'零元壹角正',true],[0.1,'零元壹角整',true],[1,'壹元正',true],[1,'壹元',false],[0.01,'零元壹分整',false],[0.01,'零元壹分正',false]])test('大写变体 '+upper,()=>{
 const d=single([['名称','数量','单价','金额'],['灯',1,price,price],['税率',0]])
 d.upper=upper
 expect(audit(d).issues.some(e=>e.code==='UPPERCASE_MISMATCH')).toBe(!ok)
})
for(const key of ['qty','length','width','price','area'])test('单修联动 '+key,()=>{
 const d=demo(),r=d.rows[0]
 r[key]=2;r.subtotal='1'
 audit(d).issues.find(e=>e.key===key).fix()
 expect(r.subtotal).toBe('4752.00')
 expect(r.subtotal).toBe(money(line(r).subtotal))
})
