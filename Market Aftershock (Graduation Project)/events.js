'use strict';
(()=>{
const E=[
{id:'brexit',name:'Brexit referendum',short:'Brexit vote',date:'2016-06-23',type:'Political transition',origin:'Additional context',desc:'The United Kingdom voted to leave the European Union in a national referendum.',channel:'The result introduced uncertainty around European trade arrangements, currency exposure and policy.',source:'UK Government',url:'https://www.gov.uk/government/topical-events/eu-referendum'},
{id:'trade',name:'US–China tariff escalation',short:'US–China tariffs',date:'2018-07-06',type:'Trade policy',origin:'Additional context',desc:'The United States implemented additional Section 301 tariffs on a group of Chinese imports.',channel:'Trade barriers can affect growth expectations, corporate margins, commodity demand and currency movements.',source:'US Trade Representative',url:'https://ustr.gov/about-us/policy-offices/press-office/press-releases/2018/july/ustr-releases-product-exclusion'},
{id:'saudi',name:'Saudi oil supply disruption',short:'Saudi oil disruption',date:'2019-09-14',type:'Energy disruption',origin:'Notebook event',desc:'Attacks on major Saudi oil facilities generated concern about an interruption in oil production and regional stability.',channel:'Energy supply uncertainty is particularly relevant to Brent prices and inflation expectations. Compare oil with equities, gold and the dollar.',source:'UN Special Envoy',url:'https://osesgy.unmissions.org/en/speeches-and-statements/statement-special-envoy-yemen-attacks-against-oil-facilities-kingdom'},
{id:'pandemic',name:'WHO pandemic announcement',short:'COVID-19 pandemic',date:'2020-03-11',type:'Global health shock',origin:'Notebook event',desc:'The World Health Organization characterized COVID-19 as a pandemic.',channel:'Widespread uncertainty about economic activity and public-health responses makes this period useful for comparing equities, commodities and safe-haven behavior.',source:'World Health Organization',url:'https://www.who.int/news-room/speeches/item/who-director-general-s-opening-remarks-at-the-media-briefing-on-covid-19---11-march-2020'},
{id:'ukraine',name:'Russian invasion of Ukraine',short:'Ukraine invasion',date:'2022-02-24',type:'Geopolitical conflict',origin:'Notebook event',desc:'Russia launched a full-scale invasion of Ukraine, creating a major international security crisis.',channel:'Energy supply, sanctions, commodity trade and global risk sentiment were relevant market channels during this period.',source:'United Nations',url:'https://www.un.org/sg/en/content/sg/statements/2022-02-24/statement-the-secretary-general-ukraine'},
{id:'sanctions',name:'EU sixth sanctions package',short:'EU oil sanctions',date:'2022-06-03',type:'Sanctions policy',origin:'Additional context',desc:'The European Union adopted a further sanctions package targeting Russia and Belarus, including restrictions on Russian oil imports.',channel:'The policy is relevant to oil supply and trade flows, with possible links to inflation expectations, currencies and equity risk.',source:'Council of the EU',url:'https://www.consilium.europa.eu/en/press/press-releases/2022/06/03/russia-s-aggression-against-ukraine-eu-adopts-sixth-package-of-sanctions/pdf/'},
{id:'reciprocal',name:'US reciprocal tariff announcement',short:'US tariff announcement',date:'2025-04-02',type:'Trade policy',origin:'Additional context',desc:'The US administration announced a reciprocal tariff policy through an executive order.',channel:'The announcement is relevant to global trade-policy uncertainty, expected input costs and growth assumptions.',source:'White House executive order',url:'https://www.whitehouse.gov/wp-content/uploads/2025/04/eo-14257.pdf'}
];


let currentPage = 1;
let hasMore = false;
let apiEvents = [];
let requestId = 0;
const A=[{id:'gold',name:'Gold',color:'#efc75a'},{id:'sp500',name:'S&P 500',color:'#76b5f4'},{id:'brent',name:'Brent Oil',color:'#ed965f'},{id:'usd',name:'US Dollar',color:'#62cd87'}];
const $=id=>document.getElementById(id), day=86400000, ms=s=>Date.parse(s+'T00:00:00Z'),date=n=>new Date(n).toISOString().slice(0,10),pretty=s=>new Date(ms(s)).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}),fmt=n=>Number.isFinite(n)?n.toFixed(2):'—',pct=n=>Number.isFinite(n)?(n>0?'+':'')+n.toFixed(2)+'%':'—',tc=n=>n>0?'up':n<0?'down':'neutral',sum=a=>a.reduce((t,v)=>t+v,0),mean=a=>a.length?sum(a)/a.length:NaN;
let selected=E.at(-1),range='90',market,gpr,common=[],rows=[],gp=[],baseline,from,to,hoverDay=null,plot=null,volSeries={},active=new Set(A.map(a=>a.id));
function sessionZero(e){const i=common.findIndex(r=>r.date>=e.date);return i<0?common.length:i}
function selectEvent(id, focus = true) {
    selected = [...E, ...apiEvents]
        .find(e => e.id === id) || selected;

    if (focus && range === 'ALL') {
        range = '90';
    }

    refresh();
}
function windowData() {

    const first = ms(common[0].date);
    const last = ms(common.at(-1).date);

    if (range === 'ALL') {

        from = first;
        to = last;

    } else {

        const half = Math.floor(Number(range) / 2);

        const center = Math.max(
            first,
            Math.min(last, ms(selected.date))
        );

        from = Math.max(first, center - half * day);
        to = Math.min(last, center + half * day);
    }

    rows = common.filter(
        r => ms(r.date) >= from && ms(r.date) <= to
    );

    const i = sessionZero(selected);

    baseline = range === 'ALL'
        ? rows[0]
        : common[i - 1];

    if (!baseline) {
        baseline = rows[0];
    }

    gp = gpr.filter(
        r => ms(r[0]) >= from && ms(r[0]) <= to
    );
}
function updateControls(){$('event-select').value=selected.id;$('event-toolbar-date').textContent=pretty(selected.date);$('event-range-label').textContent=pretty(date(from))+' – '+pretty(date(to));$('linked-baseline').textContent='Rebased price index · 100 on '+pretty(baseline.date)+(range==='ALL'?' (first shared session)':' (last shared session before selected event)');document.querySelectorAll('[data-event-range]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.eventRange===range)));document.querySelectorAll('[data-event-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.eventId===selected.id)));document.querySelectorAll('[data-linked-asset]').forEach(b=>b.setAttribute('aria-pressed',String(active.has(b.dataset.linkedAsset))));$('joined-event-tags').innerHTML=E.filter(e=>ms(e.date)>=from&&ms(e.date)<=to).map(e=>'<button data-event-tag="'+e.id+'" aria-pressed="'+(e.id===selected.id)+'">'+e.short+' · '+pretty(e.date)+'</button>').join('')||'<span class="chart-disclaimer">No curated events in this window.</span>';document.querySelectorAll('[data-event-tag]').forEach(b=>b.onclick=()=>selectEvent(b.dataset.eventTag,true))}
function phaseReturns() {

    let i = sessionZero(selected);

    let phases = [
        [-10, -1],
        [0, 4],
        [5, 14]
    ];

    return A.map(a => ({
        asset: a,

        returns: phases.map(([l, h]) => {

            if (i < 0) return NaN;

            let start = common[i + l - 1];
            let end = common[i + h];

            return start && end
                ? (end[a.id] / start[a.id] - 1) * 100
                : NaN;
        })
    }));
}
function updateEvent(){let i=sessionZero(selected),phases=phaseReturns();$('insight-event').textContent=selected.name;$('insight-event-date').textContent=pretty(selected.date);$('insight-historical').innerHTML=phases.map(p=>'<div class="evidence-row"><span><i class="row-symbol" style="background:'+p.asset.color+'"></i>'+p.asset.name+'</span><strong class="'+tc(p.returns[1])+'">'+pct(p.returns[1])+'</strong></div>').join('');$('e-title').textContent=selected.name;$('e-type').textContent=selected.type;$('e-origin').textContent=selected.origin;$('e-date').textContent=pretty(selected.date);$('e-description').textContent=selected.desc;$('e-channel').textContent=selected.channel;$('e-source').textContent=selected.source+' · official source';$('e-source').href=selected.url;$('event-session-date').textContent =
    i < common.length
        ? 'First shared session: ' + pretty(common[i].date)
          + ' · ' + selected.short
        : 'Awaiting shared session · latest available: '+pretty(common.at(-1).date);
$('event-phase-table').innerHTML=phases.map(p=>'<tr><td><i class="row-symbol" style="background:'+p.asset.color+'"></i>'+p.asset.name+'</td>'+p.returns.map((n,k)=>'<td class="'+tc(n)+'">'+(Number.isFinite(n)?pct(n):k>0&&i+(k===1?4:14)>=common.length?'Pending':'—')+'</td>').join('')+'</tr>').join('');
let vals=phases.filter(p=>Number.isFinite(p.returns[1])).sort((a,b)=>b.returns[1]-a.returns[1]);$('e-observation').textContent=vals.length?'In the first five shared sessions, '+vals[0].asset.name+' had the highest observed return ('+pct(vals[0].returns[1])+') and '+vals.at(-1).asset.name+' the lowest ('+pct(vals.at(-1).returns[1])+').':'Insufficient observations around this event.';
}
function initUI(){$('event-select').innerHTML=[...E].reverse().map(e=>'<option value="'+e.id+'">'+pretty(e.date)+' · '+e.name+'</option>').join('');$('event-select').onchange=()=>selectEvent($('event-select').value,true);$('event-list').innerHTML=E.map(e=>'<button class="event-list-item" data-event-id="'+e.id+'" aria-pressed="'+(e.id===selected.id)+'"><i></i><span><strong>'+e.name+'</strong><small>'+pretty(e.date)+' · '+e.type+'</small></span></button>').join('');document.querySelectorAll('[data-event-id]').forEach(b=>b.onclick=()=>selectEvent(b.dataset.eventId,true));$('linked-legend').innerHTML=A.map(a=>'<button style="--c:'+a.color+'" data-linked-asset="'+a.id+'" aria-pressed="true"><i></i>'+a.name+'</button>').join('');document.querySelectorAll('[data-linked-asset]').forEach(b=>b.onclick=()=>{let id=b.dataset.linkedAsset;if(active.has(id)){if(active.size===1)return;active.delete(id)}else active.add(id);updateControls();draw()})}
async function loadEvents(page = 1) {
 const q=$('event-search').value.trim().toLowerCase(), d=$('event-date-filter').value, t=$('event-type-filter').value.trim().toLowerCase();
 const matches=E.filter(e=>(!q||[e.name,e.desc,e.channel,e.type].join(' ').toLowerCase().includes(q))&&(!d||e.date===d)&&(!t||e.type.toLowerCase().includes(t)));
 $('event-list').replaceChildren();
 for(const e of matches){const b=document.createElement('button');b.className='event-list-item';b.textContent=e.name+' · '+pretty(e.date);b.onclick=()=>selectEvent(e.id);$('event-list').append(b);}
 $('event-load-status').textContent=matches.length+' curated events · published snapshot';
 $('event-page').textContent='Page 1';$('event-prev').disabled=true;$('event-next').disabled=true;
}
$('event-search-btn').onclick = () => loadEvents(1);

$('event-clear-btn').onclick = () => {

    $('event-search').value = '';
    $('event-date-filter').value = '';
    $('event-type-filter').value = '';

    loadEvents(1);
};

$('event-next').onclick = () => {

    if (hasMore) {
        loadEvents(currentPage + 1);
    }
};

$('event-prev').onclick = () => {

    if (currentPage > 1) {
        loadEvents(currentPage - 1);
    }
};

$('event-search').addEventListener('keydown', e => {

    if (e.key === 'Enter') {
        loadEvents(1);
    }
});
function setup(c){let w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio||1,2);c.width=Math.round(w*d);c.height=Math.round(h*d);let x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);return{x,w,h}}
function nice(n){if(!(n>0))return 1;let p=10**Math.floor(Math.log10(n)),q=n/p;return(q<=1?1:q<=2?2:q<=2.5?2.5:q<=5?5:10)*p}
function nearest(a,t,fn){let lo=0,hi=a.length-1;if(hi<0)return null;while(lo<hi){let m=(lo+hi)>>1;if(ms(fn(a[m]))<t)lo=m+1;else hi=m}if(lo&&Math.abs(ms(fn(a[lo-1]))-t)<Math.abs(ms(fn(a[lo]))-t))lo--;return a[lo]}
function chart(id,type){let c=$(id),{x,w,h}=setup(c);if(!w||!h||!rows.length)return;let left=62,right=w-13,top=type==='market'?33:11,bottom=h-(type==='market'?10:31),px=t=>left+(t-from)/(to-from||day)*(right-left),vals=type==='market'?A.filter(a=>active.has(a.id)).flatMap(a=>rows.map(r=>r[a.id]/baseline[a.id]*100)):gp.filter(r=>Number.isFinite(r[1])).map(r=>r[1]);if(!vals.length)return;let mn=Math.min(...vals),mx=Math.max(...vals),step=nice((mx-mn||1)/(type==='market'?5:3)),lo=type==='gpr'?0:Math.floor(mn/step)*step,hi=Math.ceil(mx/step)*step;if(type==='market'&&range!=='ALL'){lo=Math.min(lo,100);hi=Math.max(hi,100)}if(lo===hi)hi+=step;if(type==='gpr')step=nice(hi/3);let py=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);plot={left,right,from,to,px,w};x.font='12px Arial';x.strokeStyle='#8da4bf44';x.lineWidth=1;x.textBaseline='middle';x.textAlign='right';for(let v=lo;v<=hi+step*.0001;v+=step){let y=py(v);x.beginPath();x.moveTo(left,y);x.lineTo(right,y);x.strokeStyle='#8da4bf44';x.stroke();x.fillStyle='#d6dbe2';x.fillText(v.toLocaleString('en-US',{maximumFractionDigits:1}),left-8,y)}
let nt=w<450?3:6;for(let i=0;i<=nt;i++){let t=from+(to-from)*i/nt,xx=px(t);x.strokeStyle='#8da4bf25';x.beginPath();x.moveTo(xx,top);x.lineTo(xx,bottom);x.stroke();if(type==='gpr'){x.textBaseline='top';x.textAlign=i===0?'left':i===nt?'right':'center';x.fillStyle='#d6dbe2';x.fillText(new Date(t).toLocaleDateString('en-GB',range==='ALL'?{month:'short',year:'2-digit',timeZone:'UTC'}:{day:'numeric',month:'short',timeZone:'UTC'}),xx,bottom+8)}}
if(type==='market'&&lo<=100&&hi>=100){x.setLineDash([4,4]);x.strokeStyle='#dfebf080';x.beginPath();x.moveTo(left,py(100));x.lineTo(right,py(100));x.stroke();x.setLineDash([])}
let events=E.filter(e=>ms(e.date)>=from&&ms(e.date)<=to);for(let e of events){let xx=px(ms(e.date)),sel=e.id===selected.id;x.save();x.strokeStyle=sel?'#e6b766e0':'#bc955180';x.lineWidth=sel?1.8:1;x.setLineDash([5,5]);x.beginPath();x.moveTo(xx,top);x.lineTo(xx,bottom);x.stroke();x.setLineDash([]);if(type==='market'){x.fillStyle=sel?'#e6b766':'#a98c60';x.beginPath();x.moveTo(xx-4,top-1);x.lineTo(xx+4,top-1);x.lineTo(xx,top+6);x.closePath();x.fill();if(sel){x.font='bold 11px Arial';x.textAlign='center';x.textBaseline='bottom';let label=e.short,tw=x.measureText(label).width;let xpos=Math.max(left+tw/2+5,Math.min(right-tw/2-5,xx));x.fillText(label,xpos,top-8)}}x.restore()}
x.save();x.beginPath();x.rect(left,top,right-left,bottom-top);x.clip();
if(type==='market'){for(let a of A.filter(a=>active.has(a.id))){x.beginPath();rows.forEach((r,i)=>i?x.lineTo(px(ms(r.date)),py(r[a.id]/baseline[a.id]*100)):x.moveTo(px(ms(r.date)),py(r[a.id]/baseline[a.id]*100)));x.strokeStyle=a.color;x.lineWidth=1.9;x.lineJoin='round';x.stroke()}}else{let pen=false;x.beginPath();for(let r of gp){if(!Number.isFinite(r[1])){pen=false;continue}let xx=px(ms(r[0])),yy=py(r[1]);pen?x.lineTo(xx,yy):x.moveTo(xx,yy);pen=true}x.strokeStyle='#e6b766';x.lineWidth=1.6;x.stroke()}
x.restore();if(hoverDay!=null){let xx=px(hoverDay);x.setLineDash([3,4]);x.strokeStyle='#c9d9ee8a';x.beginPath();x.moveTo(xx,top);x.lineTo(xx,bottom);x.stroke();x.setLineDash([]);if(type==='market'){let r=nearest(rows,hoverDay,a=>a.date);for(let a of A.filter(a=>active.has(a.id))){x.fillStyle=a.color;x.beginPath();x.arc(px(ms(r.date)),py(r[a.id]/baseline[a.id]*100),3.5,0,Math.PI*2);x.fill()}}else{let g=gp.find(r=>ms(r[0])===hoverDay);if(g&&Number.isFinite(g[1])){x.beginPath();x.arc(xx,py(g[1]),3.5,0,Math.PI*2);x.fillStyle='#e6b766';x.fill()}}}
}
function renderTooltip(){let tip=$('joined-tooltip');if(hoverDay==null||!plot){tip.hidden=true;return}let r=nearest(rows,hoverDay,r=>r.date),g=gp.find(r=>ms(r[0])===hoverDay),event=E.find(e=>ms(e.date)===hoverDay);tip.innerHTML='<strong>'+pretty(date(hoverDay))+(event?' · '+event.short:'')+'</strong><div class="chart-disclaimer">Nearest shared session: '+pretty(r.date)+'</div>'+A.filter(a=>active.has(a.id)).map(a=>'<div class="tooltip-row"><span style="color:'+a.color+'">'+a.name+'</span><b>'+fmt(r[a.id]/baseline[a.id]*100)+'</b></div>').join('')+'<div class="tooltip-row"><span>GPR</span><b>'+(g&&Number.isFinite(g[1])?fmt(g[1]):'Missing')+'</b></div>';tip.hidden=false;let xx=plot.px(hoverDay);tip.style.left=Math.max(0,Math.min(plot.w-tip.offsetWidth-3,xx+10))+'px';tip.style.top='42px'}
function draw(){if(!market)return;chart('joined-chart','market');chart('joined-gpr','gpr');renderTooltip()}
function corr(a,b){let ma=mean(a),mb=mean(b),den=Math.sqrt(sum(a.map(v=>(v-ma)**2))*sum(b.map(v=>(v-mb)**2)));return den?sum(a.map((v,i)=>(v-ma)*(b[i]-mb)))/den:NaN}
const corrPhases=[{title:'Before the event',label:'−10 to −1',start:-10,end:-1},{title:'Initial response',label:'0 to +4',start:0,end:4},{title:'After the event',label:'+5 to +14',start:5,end:14}];
const corrShort={gold:'Gold',sp500:'S&P',brent:'Brent',usd:'USD'};
function phaseCorrelation(i,phase){
 const samples=[];
 if(i>=0)for(let k=i+phase.start;k<=i+phase.end;k++){
   const cur=common[k],prev=common[k-1];
   if(!cur||!prev)continue;
   const r=Object.fromEntries(A.map(a=>[a.id,cur[a.id]/prev[a.id]-1]));
   if(A.every(a=>Number.isFinite(r[a.id])))samples.push({date:cur.date,...r});
 }
 const values=A.map(a=>A.map(b=>samples.length>=3?corr(samples.map(r=>r[a.id]),samples.map(r=>r[b.id])):NaN));
 return {samples,values,expected:phase.end-phase.start+1};
}
function matrix(){
 const results=corrPhases.map(p=>phaseCorrelation(sessionZero(selected),p));
 $('correlation-event-label').textContent=selected.name+' · '+pretty(selected.date)+' · fixed event-study windows';
 $('phase-corr-grid').innerHTML=results.map((r,k)=>{
   const p=corrPhases[k],n=r.samples.length,dates=n?pretty(r.samples[0].date)+' – '+pretty(r.samples.at(-1).date):'No matched returns';
   return '<section class="phase-corr-card"><div class="phase-corr-heading"><h4>'+p.title+'</h4><span>'+p.label+'</span></div><div class="phase-corr-meta"><span>'+dates+'</span><strong>'+n+'/'+r.expected+' sessions</strong></div><div class="phase-corr-scroll"><table class="phase-corr-matrix" aria-label="'+p.title+' return correlation matrix"><thead><tr><th scope="col">Asset</th>'+A.map(a=>'<th scope="col" style="color:'+a.color+'" title="'+a.name+'">'+corrShort[a.id]+'</th>').join('')+'</tr></thead><tbody>'+A.map((a,i)=>'<tr><th scope="row" style="color:'+a.color+'" title="'+a.name+'">'+corrShort[a.id]+'</th>'+A.map((b,j)=>{
     const v=r.values[i][j],valid=Number.isFinite(v),color=v>=0?'82,178,126':'220,105,107',alpha=valid&&i!==j?Math.abs(v)*.56:.06;
     const display=valid?(Math.abs(v)<.005?'0.00':fmt(Math.max(-1,Math.min(1,v)))):'—';
     return '<td style="background:rgba('+color+','+alpha.toFixed(2)+')" title="'+a.name+' / '+b.name+' · '+display+' · '+n+' returns">'+display+'</td>';
   }).join('')+'</tr>').join('')+'</tbody></table></div><p class="phase-corr-warning">'+(n<r.expected?'Incomplete window · interpret cautiously':k===1?'Only five returns · highly sensitive to individual observations':'Ten returns · short sample')+'</p></section>';
 }).join('');
 let shifts=[];
 for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){
    const before=results[0].values[i][j],after=results[2].values[i][j];
    if(Number.isFinite(before)&&Number.isFinite(after))shifts.push({i,j,before,after,delta:after-before});
 }
 shifts.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));const s=shifts[0];
 $('corr-shift').textContent=s?A[s.i].name+' & '+A[s.j].name:'Insufficient paired returns';
 $('corr-shift-detail').textContent=s?'r: '+fmt(s.before)+' → '+fmt(s.after)+' ('+(s.delta>0?'+':'')+fmt(s.delta)+ ' change). Short-window observation, not a causal effect.':'Both before and after need valid correlations.';
}
function intCount(v){return v.toLocaleString('en-US')}
function meanGpr(a,b){return mean(gpr.filter(r=>ms(r[0])>=a&&ms(r[0])<=b&&Number.isFinite(r[1])).map(r=>r[1]))}
function riskContext(){
 let observed=gp.filter(r=>Number.isFinite(r[1])),peak=observed.reduce((p,r)=>!p||r[1]>p[1]?r:p,null),on=gpr.find(r=>r[0]===selected.date);
 $('linked-gpr-mean').textContent=fmt(mean(observed.map(r=>r[1])));$('linked-gpr-peak').textContent=fmt(peak?.[1]);$('linked-gpr-peak-date').textContent=peak?pretty(peak[0]):'No recorded values';$('linked-gpr-event').textContent=fmt(on?.[1]);
 const t=ms(selected.date);$('e-gpr-before').textContent=fmt(meanGpr(t-10*day,t-day));$('e-gpr-after').textContent=fmt(meanGpr(t,t+4*day));
 let map=new Map(observed.map(r=>[r[0],r[1]]));
 $('risk-sensitivity-table').innerHTML=A.map(a=>{let window=volSeries[a.id].filter(r=>ms(r[0])>=from&&ms(r[0])<=to),paired=window.filter(r=>map.has(r[0])),r=corr(paired.map(v=>map.get(v[0])),paired.map(v=>v[1]));return '<tr><td><i class="row-symbol" style="background:'+a.color+'"></i>'+a.name+'</td><td>'+fmt(mean(window.map(v=>v[1])))+'%</td><td>'+fmt(r)+'</td><td>'+intCount(paired.length)+'</td></tr>'}).join('');
}
function makeVol(){for(let a of A){let prices=market[a.id],vol=[];for(let i=20;i<prices.length;i++){let returns=prices.slice(i-19,i+1).map((r,j)=>r[1]/prices[i-20+j][1]-1),m=mean(returns);let v=Math.sqrt(sum(returns.map(r=>(r-m)**2))/19)*Math.sqrt(252)*100;if(Number.isFinite(v))vol.push([prices[i][0],v])}volSeries[a.id]=vol}}
function headGpr(){const a=gpr.filter(r=>Number.isFinite(r[1])).slice(-30),v=a.at(-1),p=a.at(-2);if(!v)return;$('hero-gpr-value').textContent=fmt(v[1]);$('hero-gpr-date').textContent=pretty(v[0]);$('bridge-gpr').textContent=fmt(v[1]);$('bridge-date').textContent='Index points · '+pretty(v[0]);$('bridge-change').textContent=(v[1]-p[1]>0?'+':'')+fmt(v[1]-p[1])+' pts vs previous observation';for(let id of ['hero-gpr-spark','bridge-spark']){let {x,w,h}=setup($(id));let vals=a.map(r=>r[1]),lo=Math.min(...vals),hi=Math.max(...vals),pts=vals.map((v,i)=>[i/(vals.length-1)*w,3+(hi-v)/(hi-lo||1)*(h-6)]);x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.strokeStyle='#e6b766';x.lineWidth=1.5;x.stroke()}}
function refresh(){if(!market)return;hoverDay=null;windowData();updateControls();updateEvent();matrix();riskContext();draw()}
document.querySelectorAll('[data-event-range]').forEach(b=>b.onclick=()=>{range=b.dataset.eventRange;refresh()});
for(let id of ['joined-chart','joined-gpr']){let c=$(id);c.addEventListener('pointermove',e=>{if(!plot)return;let q=e.clientX-c.getBoundingClientRect().left;hoverDay=q<plot.left||q>plot.right?null:Math.round((plot.from+(q-plot.left)/(plot.right-plot.left)*(plot.to-plot.from))/day)*day;draw()});c.addEventListener('pointerleave',()=>{hoverDay=null;draw()});c.addEventListener('keydown',e=>{if(!plot||!['ArrowLeft','ArrowRight','Escape'].includes(e.key))return;e.preventDefault();hoverDay=e.key==='Escape'?null:Math.max(from,Math.min(to,(hoverDay??ms(selected.date))+(e.key==='ArrowLeft'?-day:day)));draw()})}
$('linked-export').onclick=()=>{if(!market)return;let map=new Map(gp.map(r=>[r[0],r[1]])),out=['date,gold_index,sp500_index,brent_index,usd_index,gpr_index,baseline_date'];for(let r of rows)out.push([r.date,...A.map(a=>(r[a.id]/baseline[a.id]*100).toFixed(6)),map.get(r.date)??'',baseline.date].join(','));let url=URL.createObjectURL(new Blob([out.join('\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='market-aftershock-linked-'+selected.id+'-'+range+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
new ResizeObserver(()=>{draw();if(gpr)headGpr()}).observe($('event-impact'));
Promise.all([fetch('market-data.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Market data unavailable');return r.json()}),fetch('risk-data.json').then(r=>{if(!r.ok)throw Error('Risk data unavailable');return r.json()})]).then(([m,g])=>{market=m.series;gpr=g.gpr;let maps=Object.fromEntries(A.map(a=>[a.id,new Map(market[a.id])]));common=market.gold.filter(r=>A.every(a=>maps[a.id].has(r[0]))).map(([d])=>({date:d,...Object.fromEntries(A.map(a=>[a.id,maps[a.id].get(d)]))}));if(!common.length)throw Error('No common price dates');makeVol();headGpr();initUI();refresh();loadEvents(1)}).catch(e=>{console.error(e);$('event-error').hidden=false})
})();
