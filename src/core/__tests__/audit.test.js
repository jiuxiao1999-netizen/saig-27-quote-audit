import {test,expect} from 'bun:test'
import {AREA,EACH,amountCentsToChineseUppercase as upper,totals,line,audit,fixAll,titles,cents,money} from '../engine.js'
import {blank,demo,inject} from '../demo.js'
import {parse,report,workbook} from '../excel.js'
import * as X from 'xlsx'
for(const [length,width,qty,price,area,subtotal] of [
 [3,4,2,10,1200,24000],[1.005,1,1,100,101,10100],[2.005,3,1,100,602,60200],
 [1.004,1,2,1.25,100,250],[0.1,0.1,1,0.5,1,1],[0.01,0.49,1,1,0,0],
 [0.01,0.5,1,1,1,1],[3.2,4.5,2,65,1440,187200],[8.5,1.2,4,56,1020,228480],
 [1,0.25,5,0.02,25,3],[2,2,1.5,0.1,400,60],[0.5,1,1,0.03,50,2]
])test('面积 '+[length,width,qty,price],()=>expect(line({mode:AREA,length,width,qty,price})).toMatchObject({area,subtotal}))
for(const [price,qty,subtotal] of [[0.1,3,30],[0.01,50,50],[2.675,2,535],[19.99,5,9995],[0.05,0.5,3],[120,6,72000]])
 test('件 '+[price,qty],()=>expect(line({mode:EACH,length:30,width:2,price,qty})).toMatchObject({area:0,subtotal}))
for(const [price,rate,inclusive,net,tax,total] of [
 [100,3,false,10000,300,10300],[100,6,false,10000,600,10600],[100,9,false,10000,900,10900],[100,13,false,10000,1300,11300],
 [103,3,true,10000,300,10300],[106,6,true,10000,600,10600],[109,9,true,10000,900,10900],[113,13,true,10000,1300,11300],
 [0.05,10,false,5,1,6],[100,6,true,9434,566,10000],[100,13,true,8850,1150,10000],[100,0,true,10000,0,10000],
 [100,7.125,false,10000,713,10713],[107.5,7.5,true,10000,750,10750],[0.01,100,true,1,0,1]
])test('税 '+[price,rate,inclusive],()=>expect(totals({rows:[{mode:EACH,qty:1,price}],rate,inclusive})).toMatchObject({net,tax,total}))
for(const [value,expected] of [
 [0,'零元整'],[0.05,'零元伍分'],[0.5,'零元伍角整'],[10,'壹拾元整'],[100.1,'壹佰元壹角整'],[1001,'壹仟零壹元整'],
 [10000,'壹万元整'],[100050.08,'壹拾万零伍拾元零捌分'],[100000001.01,'壹亿零壹元零壹分'],[1000000,'壹佰万元整'],
 [100010001,'壹亿零壹万零壹元整'],[1000000000000,'壹万亿元整'],[987654321.99,'玖亿捌仟柒佰陆拾伍万肆仟叁佰贰拾壹元玖角玖分']
])test('大写 '+value,()=>expect(upper(cents(value))).toBe(expected))
test('50 轮埋错逐类匹配与全量修复',()=>{
 let hits=0
 for(let round=0;round<50;round++){
  const {d,codes}=inject()
  const found=audit(d).issues.map(x=>x.code)
  hits+=codes.filter(k=>found.includes(k)).length
  expect(found.sort()).toEqual(codes.sort())
  expect(audit(fixAll(d)).issues).toHaveLength(0)
 }
 console.log('detected',hits,'/ 250',hits/250*100+'%')
})
test('全部 12 类规则均可触发',()=>{
 const d=demo()
 Object.assign(d.rows[0],{price:400,length:51,qty:-2,unit:'件'})
 d.rows[1].pid='unknown'
 d.rows.push({...d.rows[2]})
 d.tax=d.total=d.upper=''
 expect([...new Set(audit(d).issues.map(x=>x.code))].sort()).toEqual(Object.keys(titles).sort())
})
test('指南标准样例',()=>{
 const t=audit(demo())
 expect(t).toMatchObject({area:17460,net:1774080,tax:106445,total:1880525,issues:[]})
})
test('数量修改不覆盖原始申报',()=>{
 const d=demo();d.rows[0].qty=3
 expect(audit(d).issues.map(e=>e.code)).toEqual(['SPEC_ANOMALY','SUBTOTAL_ERROR','TAX_ERROR','TOTAL_ERROR','UPPERCASE_MISMATCH'])
 expect(d.rows[0].subtotal).toBe('4752.00')
})
test('合计与金额上限',()=>{
 expect(money(cents('90071992547409.91'))).toBe('90071992547409.91')
 expect(()=>cents('90071992547409.92')).toThrow()
})
for(const [d,n] of [[demo(),0],[inject(false).d,5],[blank(),0]])test('合集往返 '+d.rows.length,()=>{
 const restored=parse(workbook(d))
 expect(restored.rows.length).toBe(d.rows.length)
 expect(audit(restored).issues.length).toBe(n)
 expect(totals(restored)).toEqual(totals(d))
})
test('单表独立核算标准样例',()=>{
 const b=X.read(workbook(demo()))
 b.SheetNames=['活动报价单']
 expect(audit(parse(X.write(b,{type:'array',bookType:'xlsx'}),demo())).issues.length).toBe(0)
})
test('四表审核报告与红色错误标注',()=>{
 const b=X.read(report(inject(false).d),{cellStyles:true})
 expect(b.SheetNames).toEqual(['核算汇总与大小写核对','报价明细对比(含标红差异说明)','漏项与错漏审计清单','标准价格表与点位清单'])
 const cell=b.Sheets[b.SheetNames[1]].H2
 expect(cell.s.fgColor.rgb).toBe('FFE1E1')
 expect(cell.c[0].t).toContain('54.00')
 expect(X.utils.sheet_to_json(b.Sheets[b.SheetNames[2]])).toHaveLength(5)
})
test('数量和小计同步修改仍能对照点位检出',()=>{
 const d=demo()
 d.rows[0].qty=2
 d.rows[0].subtotal='9504.00'
 expect(audit(d).issues[0]).toMatchObject({code:'SPEC_ANOMALY',key:'qty'})
 expect(audit(fixAll(d)).issues).toHaveLength(0)
})
test('点位编号错误先校准再补缺，不插入重复报价',()=>{
 const d=demo()
 d.rows[0].pid='P99'
 expect(audit(fixAll(d)).issues).toHaveLength(0)
 expect(d.rows.length).toBe(12)
})
