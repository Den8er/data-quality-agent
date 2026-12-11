const ru=new URLSearchParams(location.search).get("lang")==="ru";
document.documentElement.lang=ru?"ru":"en";
const tr=(en,rus)=>ru?rus:en;
const el=id=>document.getElementById(id);
const title=tr("Why did application approval fall?","Почему снизилась доля одобренных заявок?");
el("intro").textContent=title+" "+tr("Investigate synthetic snapshots with a rule-based agent running SQLite in your browser.","Исследуйте синтетические снимки данных. Агент выбирает проверки по правилам и выполняет SQL в браузере.");
el("label").textContent=tr("Dataset","Набор данных");
el("run").textContent=tr("Investigate →","Расследовать →");
document.querySelector("#raw summary").textContent=tr("Inspect all source records","Открыть все исходные записи");
function table(rows){
  if(!rows.length)return "∅";
  const columns=Object.keys(rows[0]);
  return '<div class="scroll"><table><tr>'+columns.map(c=>'<th>'+c+'</th>').join('')+'</tr>'+rows.map(row=>'<tr>'+columns.map(c=>'<td>'+(row[c]??'NULL')+'</td>').join('')+'</tr>').join('')+'</table></div>';
}
let engine;
async function render(){
  el("run").disabled=el("case").disabled=true;
  let db;
  try{
    el("raw").hidden=true;
    el("raw").open=false;
    el("result").textContent=tr("Running SQL checks…","Выполняются SQL-проверки…");
    if(!engine) engine=initSqlJs({locateFile:file=>"vendor/"+file});
    const SQL=await engine;
    const response=await fetch(el("case").value+".sqlite?v=2");
    if(!response.ok)throw Error(response.status);
    db=new SQL.Database(new Uint8Array(await response.arrayBuffer()));
    const query=sql=>{const data=db.exec(sql)[0];return data?data.values.map(row=>Object.fromEntries(data.columns.map((c,i)=>[c,row[i]]))):[]};
    const {steps,outcome,falling}=investigate(query);
    const rates=steps[0].rows;
    const audit=steps[1]?.rows[0];
    const messages={
      lag:tr("Approved applications missing from the report","Одобренные заявки пропущены в отчёте")+" · "+audit?.omitted_approvals,
      partial:tr("Insufficient evidence. Missing source decisions","Недостаточно данных. Неизвестных решений в источнике")+" · "+audit?.unknown,
      channel:tr("Confirmed decline by channel","Подтверждено снижение по каналу")+" · "+falling?.map(x=>x.channel).join(", "),
      steady:tr("No decline detected","Снижение не обнаружено")
    };
    el("result").innerHTML='<article><div class="metric">'+rates.map(r=>r.pct+'%').join(' → ')+'</div><h2>'+messages[outcome]+'</h2></article>'+steps.map(({key,rows},i)=>(i===steps.length-1?'<details open><summary>':'<details><summary>')+String(i+1).padStart(2,'0')+' / '+checks[key][ru?1:0]+' · SQL</summary><pre>'+checks[key][2]+'</pre>'+table(rows)+'</details>').join('');
    el("raw").hidden=false;
    el("source").innerHTML=table(query("SELECT a.id,period,channel,decision,r.approved AS reported_approval"+joined+" ORDER BY period,a.id"));
  }catch(error){engine=null;el("result").textContent=tr("Could not load dataset","Не удалось загрузить данные")+": "+error.message;el("source").replaceChildren()}
  finally{db?.close();el("run").disabled=el("case").disabled=false}
}
function ready() {
  el("result").textContent=tr("Choose a dataset and start the investigation. Open any check to inspect its SQL and results.","Выберите набор и нажмите «Расследовать». Каждый шаг можно раскрыть, чтобы посмотреть SQL и результат.");
  el("raw").hidden=true;
  el("raw").open=false;
  el("source").textContent="";
}
el("run").onclick=render;
el("case").onchange=render;
ready();