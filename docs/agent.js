// The policy sees query results only. Scenario names never enter the investigation.
const joined = " FROM applications a LEFT JOIN reported r ON r.id=a.id";
const checks = {
  metric: ["Reported conversion","Конверсия в отчёте","SELECT period, COUNT(*) AS applications, SUM(COALESCE(approved,0)) AS approvals, ROUND(100.0*SUM(COALESCE(approved,0))/COUNT(*),1) AS pct"+joined+" GROUP BY period ORDER BY period"],
  audit: ["Source reconciliation","Сверка с источником","SELECT SUM(r.id IS NULL) AS missing, SUM(decision='unknown') AS unknown, SUM(r.id IS NULL AND decision='approved') AS omitted_approvals"+joined+" WHERE period='current'"],
  gaps: ["Missing report records","Пропуски в отчёте","SELECT a.id, channel, decision, r.approved AS reported_approval"+joined+" WHERE period='current' AND r.id IS NULL ORDER BY a.id"],
  segments: ["Conversion by channel","Конверсия по каналам","SELECT channel, period, COUNT(*) AS applications, SUM(decision='approved') AS approvals, ROUND(100.0*SUM(decision='approved')/COUNT(*),1) AS pct FROM applications GROUP BY channel,period ORDER BY channel,period"]
};
function investigate(query) {
  const steps=[];
  function run(key) {
    const rows=query(checks[key][2]);
    steps.push({key,rows});
    return rows;
  }
  const rates=run("metric");
  if(rates.length!==2 || rates[1].pct>=rates[0].pct) return {steps,outcome:"steady"};
  const audit=run("audit")[0];
  if(audit.missing || audit.unknown){
    run("gaps");
    const explained=audit.omitted_approvals*100/rates[1].applications;
    const full=!audit.unknown && Math.abs(rates[1].pct+explained-rates[0].pct)<0.05;
    return {steps,outcome:full?"lag":"partial"};
  }
  const segments=run("segments");
  const falling=segments.filter(row=>row.period==="current" && segments.some(base=>base.period==="baseline" && base.channel===row.channel && base.pct>row.pct));
  return {steps,outcome:"channel",falling};
}
if(typeof module!=="undefined") module.exports={investigate,checks};
