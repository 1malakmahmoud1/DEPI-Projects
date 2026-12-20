async function refreshDirection(){
 const status=document.getElementById('direction-status'), body=document.getElementById('direction-results');
 try {
 const [a,b]=await Promise.all(['direction-data.json','forecast-data.json'].map(async u=>{const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error(u);return r.json()}));
 if(a.latest.length!==8 || a.forecast_date!==b.forecast_date)throw Error('Forecast dates differ');
 const pct=x=>(100*x).toFixed(2)+'%';
 body.replaceChildren();
 for(const r of a.latest){const v=b.latest.find(x=>x.market===r.market&&x.variant===r.variant);const tr=body.insertRow();for(const x of [r.market,r.variant,r.direction,pct(r.probability_up),v?v.volatility.toFixed(2)+'%':'Unavailable',pct(r.accuracy),pct(r.majority_accuracy),pct(r.balanced_accuracy),r.roc_auc.toFixed(3)])tr.insertCell().textContent=x;}
 status.textContent=a.forecast_date+' · '+a.status+' · Weak test performance; research only';
 }catch(e){body.replaceChildren();status.textContent='Direction snapshot not included. Publish direction-data.json from the local project.';}
}
refreshDirection();setInterval(refreshDirection,60000);
