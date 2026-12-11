const assert=require('node:assert/strict');
const fs=require('node:fs');
const init=require('./docs/vendor/sql-wasm.js');
const {investigate}=require('./docs/agent.js');
(async()=>{
 const SQL=await init();
 for(const outcome of ['lag','channel','partial']){
  const db=new SQL.Database(fs.readFileSync('docs/'+outcome+'.sqlite'));
  const report=investigate(sql=>{
   const result=db.exec(sql)[0];
   return result?result.values.map(row=>Object.fromEntries(result.columns.map((key,i)=>[key,row[i]]))):[];
  });
  assert.equal(report.outcome,outcome);
  assert.deepEqual(report.steps[0].rows.map(x=>x.pct),[42,{lag:28,channel:34,partial:36}[outcome]]);
  assert.equal(report.steps.at(-1).key,outcome==='channel'?'segments':'gaps');
  db.close();
  console.log(outcome,'OK');
 }
})().catch(error=>{console.error(error);process.exitCode=1});