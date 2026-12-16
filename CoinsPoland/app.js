/* Seminar slides and live presentation clock. */
(() => {
'use strict';
const $=s=>document.querySelector(s),A=window.Atlas,M=window.MAP_DATA,T=window.TERRITORY_DATA,D=window.CONTENT;
const C=A.colors,N=A.names,P=A.palette;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=s=>{s=Math.max(0,Math.floor(s));return`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};
const fmt=(v,n=2)=>Number(v).toLocaleString('en',{maximumFractionDigits:n,minimumFractionDigits:n});
const presenter=new URLSearchParams(location.search).has('presenter');
const S=window.PRESENTATION_STEPS;
function indexForHash(hash){const key=decodeURIComponent(hash.replace(/^#/,''));let i=S.findIndex(s=>s.key===key);if(i<0&&/^\d+(?:\/[^/]+)?$/.test(key))i=S.findIndex(s=>s.source===+key.split('/')[0]);return Math.max(0,i)}
let stepIndex=indexForHash(location.hash),current=S[stepIndex].source,state={},clockStart=0,clockBase=0,running=false,playingYears=false,lastYearTick=0;
let motion=matchMedia('(prefers-reduced-motion:reduce)').matches;
const defaults={1:{year:940},4:{year:940},5:{year:925},6:{year:800},7:{year:950,mode:'region'},8:{year:950,selected:'young20'},9:{year:850,mode:'before'},10:{year:950,selected:'young20'},11:{mode:'observed'},13:{year:900},15:{year:940},16:{year:940},17:{year:940},18:{mode:'netLand'},19:{mode:'viking'},22:{mode:'errors'},23:{mode:'baseline'}};
const chapters=[{id:1,name:'The question'},{id:4,name:'Evidence'},{id:12,name:'Coin circulation'},{id:18,name:'Territorial choice'},{id:26,name:'Conclusion'}];
function section(id){return[...chapters].reverse().find(c=>c.id<=id).name}
function eq(s,extra=''){return`<div class="equation ${extra}" data-tex="${escape(s)}"></div>`}
function math(){document.querySelectorAll('[data-tex]').forEach(el=>{try{katex.render(el.dataset.tex,el,{displayMode:!el.classList.contains('inline-equation'),throwOnError:true,strict:'ignore',trust:false});if(el.scrollWidth>el.clientWidth+3){const font=parseFloat(getComputedStyle(el).fontSize);el.style.fontSize=Math.max(14,font*el.clientWidth/el.scrollWidth)+'px';}}catch(e){el.textContent=el.dataset.tex;el.classList.add('math-error');console.error('Equation:',e.message)}})}
function paragraph(s){return`<p>${escape(s)}</p>`}
function slideTitle(slide){
 const s=D[slide.source-1];
 return slide.key==='2/paper'?s.paperTitle:s.title;
}
function opening(s){
 if(state.mode==='paper'){
  const claim=i=>`<li><p>${escape(s.paperBody[i]).replace('shaped the state','<em>shaped</em> the state')}</p><p class="support">${escape(s.paperDetails[i])}</p></li>`;
  return `<h1>${escape(s.paperTitle)}</h1><div class="paper-copy"><p>${escape(s.paperBody[0])}</p><p class="support">${escape(s.paperDetails[0])}</p>
   <ol>${claim(1)}${claim(2)}</ol><p class="paper-takeaway">${escape(s.paperTakeaway)}</p></div>`;
 }
 const challenge=t=>{const [issue,implication]=t.split(' → ');return `<li>${escape(issue)} <span class="implication">→ ${escape(implication)}</span></li>`};
 return `<h1>${escape(s.title)}</h1><div class="opening-questions"><p>${escape(s.body[0])}</p><p>${escape(s.body[1]).replace('shapes','<em>shapes</em>')}</p></div>
  <div class="note definition">${escape(s.body[2]).replace('Territorial state:','<strong>Territorial state:</strong>')}</div>
  <div class="empirical-challenges"><h2>Difficult to study empirically</h2><ul>${s.challenges.map(challenge).join('')}</ul></div>`;
}
function coinEvidence(s){
 const body=s.body.map(escape),[first,second]=s.headings.map(escape);
 const list=items=>`<ul>${items.map(item=>`<li>${item}</li>`).join('')}</ul>`;
 const title=`<h1>${escape(s.title)}</h1>`;
 if(s.id===5){
  const observations=body.slice(3,5).map(t=>t.replace(/\b(Where|when)\b/g,'<em>$1</em>'));
  return title+`<div class="coin-evidence data-evidence">
   <section><p><strong>${first}:</strong> ${body[0]}</p>${list(body.slice(1,3))}</section>
   <section><h2>${second}</h2>${list(observations)}
    <p class="dating">${body[5].replace('terminus post quem','<em>terminus post quem</em>')}</p>
   </section>
   <p class="extra-hoards">${escape(s.note)}</p>
   <section class="border-evidence"><h2>${escape(s.borderHeading)}</h2><p>${escape(s.borderDescription)}</p></section>
  </div>`;
 }
 const relation=t=>t.replaceAll('→','<span class="coin-arrow">→</span>');
 return title+`<div class="coin-evidence stagger">
  <ol class="hoard-readings">
   <li><h2>${first}</h2>${list(body.slice(0,2))}</li>
   <li><h2>${second}</h2>${list(body.slice(2,4).map(relation))}</li>
  </ol>
  <p class="historical-reading">${body[4]}</p>
  <p class="trade-definition">${escape(s.note)}</p>
 </div>`;
}
function bodyCopy(s){let body=s.body,notes=s.note,eqs=s.equations;
 switch(s.id){
 case 1:return`<h1 class="hero-title">Trade and the Origins<br>of the Territorial State</h1><div class="title-author"><p>Johannes Boehm</p><p class="title-affiliation">University of Geneva and CEPR</p></div><p class="title-date">18 December 2026</p>`;
 case 2:return opening(s);
 case 3:return `<h1>${escape(s.title)}</h1>`;
 case 4:{
  const title=escape(s.title).replace(/state formation|10th-century|Eastern Europe/g,term=>`<span>${term}</span>`);
  const paragraphs={chiefdoms:s.chiefdomBody,exchange:s.body,redirected:s.redirectedBody};
  const copy=paragraphs[state.mode].map(paragraph).join('')
   .replace('tribal chiefdoms','<em>tribal chiefdoms</em>')
   .replace('Slaves, furs, and other forest products','<span class="goods">Slaves, furs, and other forest products</span>')
   .replace('Islamic silver coins','<span class="silver">Islamic silver coins</span>')
   .replace('From around 925','<span class="silver">From around 925</span>');
  return `<h1>${title}</h1><div class="body stagger">${copy}</div>`+(state.mode==='exchange'?`<div class="note">${escape(s.note)}</div>`:'');
 }
 case 5:case 6:return coinEvidence(s);
 case 7:return regressionSpecifications(s);
 case 8:body=state.mode==='counts'?['State presence ↔ more hoards, coins.']:['State presence ↔ coins in hoards are younger (= higher exports).'];notes='StatePresent: 1 for Poland and Volga Bulgaria after 940; the 25-year coding begins in 950.';break;
 case 10:return`<h1>${escape(s.title)}</h1><ul class="body result-points"><li>IV supports causal interpretation from silver market access to silver flows/trade and state formation.</li><li>Exclusion restriction: changes in comparative advantage affect state formation only through silver flows</li></ul>${arrows(true)}`;
 case 11:return`<h1>${escape(s.title)}</h1><div class="body stagger">${s.body.map(paragraph).join('')}</div><blockquote class="historical-quote"><p>“Regarding the land of Mieszko, this is the largest of the Slavs’ lands. It is abundant with food—meat, honey and crops. He collects taxes in the form of [silver, by weight] and they are used to pay the monthly salaries of his men [warriors], each of whom receives a fixed number. He has three thousand armoured men and they are divided into military units. One hundred of them is equal to a thousand other [warriors]. He gives them clothing, horses, weapons and everything else they need.”</p><cite>Ibrahim ibn Yaqub, c. 965/966<br>Translation after Kowalski (2022)</cite></blockquote>`;
 case 12:return`<h1>${escape(s.title)}</h1><div class="body stagger"><p>Stock of coins in region <i>i</i> after flows in period <i>t</i>.</p><p>Inherited coins may be lost, melted, or converted into objects.</p><p>New minting enters at its origin; available coins are allocated across regions.</p></div>${eq(s.equations[0],'accounting-law')}${eq(s.equations[1])}<div class="note"><i>π</i><sub>ni</sub>(<i>t</i>) is the share of <i>n</i>’s available coins moving to <i>i</i>. Coin payments run opposite to goods; transfers may have other motives.</div>`;
 case 13:return`<h1>${escape(s.title)}</h1><div class="body stagger"><p>A coin type is a mint location × mint period, (<i>m</i>, <i>τ</i>).</p><div class="assumption"><h2>Fungibility assumption</h2><p>Every mint and vintage follows the same allocation shares.</p></div><p>The flow of each type is proportional to its available stock.</p></div>${eq(String.raw`\begin{aligned}S_{mi}(\tau,t)=\sum_n\big[&(1-\lambda_C)S_{mn}(\tau,t-1)\\&+\mathbf1\{n=m,\tau=t\}M_n(t)\big]\pi_{ni}(t).\end{aligned}`)}<div class="note">${escape(s.note)}</div>`;
 case 14:return samplingModel(s);
 case 16:return`<h1>${escape(s.title)}</h1><ul class="body result-points">${s.body.map(point=>`<li>${escape(point).replaceAll(' (','&nbsp;(')}</li>`).join('')}</ul>`;
 case 18:case 19:return territorialTerms(s);
 case 20:return rulerProblem(s);
 case 21:return estimation(s);
 case 22:return fitCopy(s);
 case 23:{const sc=T.scenarios.find(q=>q.id===state.mode)||T.scenarios[0];const change=sc.cellCount-T.scenarios[0].cellCount;body=[sc.description||'The fitted territory at the estimated parameters.',sc.cellCount.toLocaleString()+' cells · '+sc.areaKm2.toLocaleString()+' km²',state.mode==='baseline'?'Fitted baseline.':(change>0?'+':'')+change.toLocaleString()+' cells relative to the fitted baseline.'];notes='Other parameters, Gniezno, and river traffic remain fixed.';break;}
 case 24:body=['Land taxes are the largest source of revenue.','River tolls provide monetary revenue that can finance a paid force.'];notes='Tolls are 32% of positive revenues, before political and frontier costs.';break;
 case 25:body=[s.body[0],s.body[1]];notes='The toll rate is a calibration assumption.';break;
 case 26:return`<h1>${escape(s.title)}</h1><div class="coercion-copy">${s.intro.map(paragraph).join('')}<ul class="coercion-points">${s.body.map(t=>`<li>${escape(t)}</li>`).join('')}</ul></div>`;
 case 27:body=[];notes='';break;
 }
 return`<h1>${escape(s.title)}</h1><div class="body stagger">${body.map(paragraph).join('')}</div>${eqs.map(x=>eq(x)).join('')}${notes?`<div class="note">${escape(notes)}</div>`:''}${[8,10].includes(s.id)?arrows(s.id===10):''}`;
}
const inline=tex=>`<span class="inline-equation" data-tex="${escape(tex)}"></span>`;
function samplingModel(s){
 const [estimate,shares]=s.equations[2].split(String.raw`,\qquad `);
 return `<h1>${escape(s.title)}</h1>
  <section class="sampling-block">
   <h2><span>1.</span> ${escape(s.body[0])}</h2>
   ${eq(s.equations[0])}
   <ul><li>Assume a common hoard formation and discovery rate ${inline(String.raw`\psi`)} across regions and periods.</li></ul>
  </section>
  <section class="sampling-block">
   <h2><span>2.</span> ${escape(s.body[1])}</h2>
   ${eq(s.equations[1])}
   <ul>
    <li>${inline('H_i(t)')} is the vector of population type shares ${inline(shares)}. ${inline('N_h')} is the number of coins in hoard ${inline('h')}.</li>
    <li>Finite ${inline(String.raw`\kappa_H`)} allows coins within a hoard to be more similar than independent draws. ${inline(estimate)}.</li>
   </ul>
  </section>
  <ul class="sampling-points">
   <li>Estimate by maximum likelihood.</li>
   <li>Alternative model: identify coin stocks <i>S</i> from coin composition and multiplicative gravity in the flow matrix <i>π</i>. Similar results.</li>
  </ul>`;
}
function territorialTerms(s){
 const revenues=s.id===18,active=revenues?(state.mode==='tolls'?1:0):({viking:0,rival:1,defense:2}[state.mode]??0);
 const names=revenues?['Production tax','River tolls']:['Viking raids','Competition with Bohemia','Frontier defense'];
 const descriptions=revenues?['Revenue net of collection costs.','Payoff per unit of estimated river traffic.']:['Expected loss falls with travel time from the Baltic.','Cost declines with travel time from Prague.','Costly claimed-to-unclaimed edges; river-side discount.'];
 const formulas=revenues?s.equations.slice(1).map(f=>'+'+f):s.equations;
 const note=revenues?(active===0?'Production is normalized to one per cell; collection costs increase with return-travel time.':'Toll revenue is proportional to estimated river traffic; it is zero away from taxable rivers.'):(active===2?'<i>R</i><sub>ij</sub> = 1 when a river in held cell <i>i</i> does not cross into unheld neighbor <i>j</i>.':'κ is the common spatial decay scale for the two political threats.');
 return`<h1>${escape(s.title)}</h1>${revenues?`<p class="territory-setup">${escape(s.body[0])}</p>${eq(s.equations[0],'territory-constraint')}<p class="payoff-introduction">Components of the ruler’s payoff function <i>Π</i>:</p>`:''}<div class="territory-terms">${names.map((name,i)=>i>active?'':`<section class="territory-term ${i===active?'active':'retained'}"><h2>${name}</h2><p>${descriptions[i]}</p>${eq(formulas[i])}</section>`).join('')}</div><div class="note">${note}</div>`;
}
function rulerProblem(s){
 const objective=String.raw`\begin{aligned}\max_{\substack{x\in\{0,1\}^{|V|}\\x_c=1}}\Pi(x)={}&\sum_{i\in V}(1-\sigma\mathfrak t_{ci})x_i+\sum_{i\in V}\tau\Xi_{r(i)}x_i\\&-\sum_{i\in V}\omega e^{-\mathfrak t_i^{\mathrm{sea}}/\kappa}x_i\\&-\sum_{i\in V}\rho e^{-\mathfrak t_i^{\mathrm{Prague}}/\kappa}x_i\\&-\sum_{(i,j)\in E}\lambda e^{-\beta_R R_{ij}}x_i(1-x_j).\end{aligned}`;
 return`<h1>${escape(s.title)}</h1>${eq(objective,'full-objective')}<ul class="objective-points"><li>A combinatorial optimization problem: choose among ${eq(String.raw`2^{|V|-1}`,'inline-equation')} territories with Gniezno fixed.</li><li>With ${eq(String.raw`\lambda>0`,'inline-equation')}, the problem is <strong>graph-cut representable</strong>.</li></ul><div class="note">The state’s existence, capital, and upstream traffic are held fixed.</div>`;
}
function estimation(s){
 const withMath=line=>line.split('$').map((part,i)=>i%2?inline(part):escape(part)).join('');
 return `<h1>${escape(s.title)}</h1>
  <ul class="objective-points">${s.body.map(p=>`<li>${withMath(p)}</li>`).join('')}</ul>
  ${eq(s.equations[0],'estimation-objective')}`;
}
function regressionSpecifications(s){
 const specs=[
  ['Region × 25-year period','Number of hoards or log(1 + number of coins).',s.equations[0]],
  ['Hoard','Fraction of coins younger than 20 or 40 years.',String.raw`\begin{aligned}\mathrm{StatePresent}_h={}&\gamma\,\mathrm{YoungShare}_h+\psi(\mathrm{Size}_h)\\&+\alpha_{i(h)}+\alpha_{t(h)}+\varepsilon_h\end{aligned}`],
  ['Coin','Log age at deposit.',String.raw`\begin{aligned}\mathrm{StatePresent}_{h(c)}={}&\zeta\log(\mathrm{Age}_c)\\&+\alpha_{i(h(c))}+\alpha_{t(h(c))}+\varepsilon_c\end{aligned}`]
 ];
 return`<h1>${escape(s.title)}</h1><div class="specifications">${specs.map(([name,description,formula])=>`<section><h2>${name}</h2><p>${description}</p>${eq(formula)}</section>`).join('')}</div><div class="note">Region and period fixed effects throughout. 33 regions × 13 periods = 429 region-period observations; state presence begins in the 950 bin.<br>ψ: cubic in log hoard size. Coin-level SEs clustered by coin group; no mint fixed effects.</div>`;
}
function fitCopy(s){
 return`<h1>${escape(s.title)}</h1><div class="fit-estimates">${parameterTable()}<div class="fit-interpretations"><p>Land taxation breaks even at <strong>14 return-travel days</strong>.</p><p>A high-traffic river cell: <strong>7.1 gross land-plus-toll units</strong>, before collection and political costs.</p><p>Viking coastal cost: <strong>3.8</strong>; halves every <strong>2.3 travel days</strong>.</p><p>Frontier defense: <strong>1.9</strong> per land edge; <strong>39%</strong> on eligible river sides.</p></div></div><p class="fit-caveat">100-draw conditional IID cell-bootstrap percentile intervals; geography and upstream traffic held fixed. Seven estimates of ρ reach the upper bound of 5,000.</p>`;
}
function arrows(iv){return`<div class="causal ${iv?'causal-iv':''}"><span>State</span><span class="stacked-arrows"><i></i><i></i></span><span>Trade</span>${iv?'<span class="access-arrow">←</span><span class="access-label">Silver market access</span>':''}</div>`}
function results(iv=false){
 const coefficients=iv?['0.0173','0.0762','3.963','3.942','−0.476']:['0.0181','0.0166','0.120','0.141','−0.0191'];
 const errors=iv?['0.0016','0.028','1.42','0.94','0.11']:['0.0033','0.0087','0.027','0.028','0.0026'];
 const stars=iv?['**','*','**','**','**']:['**','+','**','**','**'];
 const labels=['# Hoards','log Number of Coins','Fraction of coins &lt; 20 y.o.','Fraction of coins &lt; 40 y.o.','Log coin age at deposit'];
 const colClass=i=>!iv&&((state.mode==='counts'&&i<2)||(state.mode==='composition'&&i>=2))?'focus-spec':'';
 const row=(label,values,cls='')=>`<tr class="${cls}"><th scope="row">${label}</th>${values.map((v,i)=>`<td class="${colClass(i)}">${v}</td>`).join('')}</tr>`;
 let html=`<table class="regression-table" aria-label="${iv?'IV':'OLS'} regression results, five specifications"><colgroup><col class="regressor">${'<col>'.repeat(5)}</colgroup><thead><tr><th></th><th colspan="2">Dep. var.: StatePresent<sub>it</sub></th><th colspan="3">Dep. var.: StatePresent<sub>h</sub></th></tr><tr><th></th>${coefficients.map((_,i)=>`<th class="${colClass(i)}">(${i+1})</th>`).join('')}</tr></thead><tbody>`;
 labels.forEach((label,j)=>{html+=row(label,coefficients.map((v,i)=>i===j?`${v}<sup>${stars[i]}</sup><span class="standard-error">(${errors[i]})</span>`:''),'coefficient-row')});
 html+=row('Hoard Size Controls',['','','Yes','Yes',''],'rule');
 html+=row('Region FE',Array(5).fill('Yes'),'rule');
 html+=row('25-year time interval FE',Array(5).fill('Yes'));
 html+=row('Unit of Observation',['Region × Time','Region × Time','Hoard','Hoard','Coin'],'rule units');
 if(iv)html+=row('First stage w. id. robust <i>F</i>',['4.044','7.376','12.05','13.11','55.04']);
 html+=row('<i>R</i>²',iv?['0.380','−0.845','−22.41','−20.39','−11.85']:['0.599','0.398','0.820','0.821','0.908'],'rule');
 html+=row('Observations',['429','429','911','911','105597']);
 html+='</tbody></table><p class="regression-significance"><sup>+</sup> p &lt; 0.10, <sup>*</sup> p &lt; 0.05, <sup>**</sup> p &lt; 0.01</p>';
 html+=`<p class="regression-inference">${iv?'Exposure-robust SEs from equivalent shock-level regressions (Borusyak, Hull, and Jaravel, 2022).':'SEs clustered by region in (1)–(2), by coin group in (5). Conventional SEs in (3)–(4).'}<br>Hoard-size controls: cubic in log hoard size. Log Number of Coins: log(1 + count).</p>`;
 return `<div class="regression-panel">${html}</div>`;
}
function chart(data){
 const traffic=current===17,wide=[16,17].includes(current),names=[...new Set(data.map(d=>d.region))],W=wide?850:480,H=wide?550:150,L=wide?64:43,R=wide?28:20,top=wide?35:10,B=wide?96:28,max=Math.ceil(Math.max(...data.map(d=>d.value))*2)/2,edge=v=>L+(v-800)/200*(W-L-R),x=v=>wide?edge(v+10):L+(v-800)/180*(W-L-R),y=v=>H-B-v/max*(H-B-top);
 let svg='';
 if(traffic)svg+=`<rect class="traffic-period-shading" x="${edge(920)}" y="${top}" width="${edge(1000)-edge(920)}" height="${H-B-top}" fill="#e5ba761f"/>`;
 const tickStep=max<=2?.5:Math.ceil(max/4*2)/2;for(let v=0;v<=max+1e-9;v+=tickStep){svg+=`<line class="grid" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-12}" y="${y(v)+5}" text-anchor="end">${fmt(v,1)}</text>`}
 if(wide){for(const v of [...new Set(data.map(d=>d.year))].sort((a,b)=>a-b))svg+=`<line class="grid" x1="${x(v)}" x2="${x(v)}" y1="${H-B}" y2="${H-B+7}"/><text class="period-tick" transform="translate(${x(v)},${H-B+21}) rotate(-35)" text-anchor="end">${v}–${v+19}</text>`;svg+=`<text class="period-axis-title" x="${(L+W-R)/2}" y="${H-5}" text-anchor="middle">20-year interval</text>`;}else for(const v of [800,860,920,980])svg+=`<text x="${x(v)}" y="${H-20}" text-anchor="middle">${v}</text>`;
 if(!wide)svg+=`<line x1="${x(state.year)}" x2="${x(state.year)}" y1="${top}" y2="${H-B}" stroke="#f2efe455" stroke-dasharray="3 5"/>`;
 names.forEach(n=>{const a=data.filter(d=>d.region===n).sort((a,b)=>a.year-b.year),col=P[n]||C.gold;svg+=`<path class="series-line" d="${a.map((d,j)=>(j?'L':'M')+x(d.year)+','+y(d.value)).join('')}" stroke="${col}"/>`;if(wide){a.forEach(q=>svg+=`<circle cx="${x(q.year)}" cy="${y(q.value)}" r="3.2" fill="${col}"/>`);}else{const q=a.find(d=>d.year===state.year);if(q)svg+=`<circle cx="${x(q.year)}" cy="${y(q.value)}" r="4" fill="${col}"/>`}});
 const display=n=>n==='Lower/Middle/Upper Vistula & Oder'?'Polish rivers (Vistula and Oder)':N[n]||n;
 return`<div class="chart-panel ${wide?'traffic-chart':''}"><h3>${traffic?'Estimated river traffic':'Estimated mint volumes '+inline(D[current-1].equations[0])} · normalized model units</h3><svg class="chart" role="img" aria-label="${traffic?'Estimated river traffic':'Estimated mint volumes'} in 20-year intervals from 800–819 to 980–999" viewBox="0 0 ${W} ${H}">${svg}</svg><div class="chart-legend">${names.map(n=>`<span><i class="legend-dot" style="background:${P[n]||C.gold}"></i>${escape(display(n))}</span>`).join('')}</div></div>`;
}
function pills(items){return items.map(([mode,label])=>`<button class="pill ${state.mode===mode?'active':''}" data-mode="${mode}" aria-pressed="${state.mode===mode}">${label}</button>`).join('')}
function yearControls(min=800,max=980,step=20){return`<div class="year-controls"><input type="range" min="${min}" max="${max}" step="${step}" value="${state.year}" id="yearRange" aria-label="Map year"><output for="yearRange">${state.year}–${state.year+step-1}</output></div>`}
function mapUI(keepControls=false){let heading='',sub='',controls='',legend='';switch(current){
 case 1:heading='';sub='';legend='';break;
 case 4:{
  heading=S[stepIndex].label;
  if(state.mode==='chiefdoms')break;
  legend='<span><i style="background:var(--blue)"></i>Rus and the Khazar Khaganate</span><span><i style="background:var(--teal)"></i>River network</span>';
  if(state.mode==='redirected')legend+='<span><i></i>Poland and Volga Bulgaria</span>';
  break;
 }
 case 5:case 6:
  if(current===5&&state.mode==='border')break;
  heading=`${state.year}–${state.year+24}`;
  sub=current===5?'Coin hoards by deposition date':'Young coins / all dated coins';
  controls=yearControls(725,1025,25);
  legend=current===5?'Coin-count symbols (sizes capped) · hover a hoard for details':'<span class="scale-legend">Share below 20 years <span class="ramp"></span> 0–100%</span>';
  break;
 case 7:heading='Regression regions';sub='33 regions in the region-period sample';controls=pills([['region','Region × period'],['hoard','Hoard'],['coin','Coin']]);legend='Regions based on proximity to river segments';break;
 case 8:heading='Observed hoards';sub=state.selected?.startsWith('young')?'Colour: share younger than '+(state.selected==='young40'?'40':'20')+' years':'All deposition dates · coin-count symbols (sizes capped)';legend='Descriptive map · pooled regression estimates';break;
 case 9:
  heading=state.mode==='before'?'800–874':'875–999';
  sub='Mint origins of observed coins';
  legend=`<span>Circle area: share of geolocated Islamic coins within each period</span><span><i style="background:var(--${state.mode==='before'?'blue':'gold'})"></i>Arrows: schematic silver routes</span>`;break;
 case 10:heading='Silver market access';sub='950–974 · fixed regional exposure';legend='<span class="scale-legend">Regional exposure <span class="ramp"></span> 0–0.06</span>';break;
 case 11:heading='c. 960';sub='Reconstructed Piast territory';legend='<i></i> Historical border <span><i style="background:var(--teal)"></i>River traffic</span>';break;
 case 13:heading='Mint-to-find links';sub='800–999 · all periods combined';legend='<span class="scale-legend">Earlier <span class="ramp coin-date-ramp"></span> Later</span><span>Colour: coin-weighted mean hoard TPQ · observed endpoints</span>';break;
 case 15:heading='Coin-flow model network';sub='13 interior and 4 peripheral regions';legend='Solid: estimated inter-regional flows · dashed: schematic onward route';break;
 case 16:heading=`${state.year}–${state.year+19}`;sub=current===16?'Estimated mint masses':'Estimated river traffic';controls=yearControls();legend=current===16?'Circle area reflects normalized mint mass':'Regional traffic totals · grey-purple: unavailable';break;
 case 18:heading=state.mode==='tolls'?'River tolls':'Land revenue';sub='10 × 10 km cells';controls=pills([['netLand','Production tax'],['tolls','River tolls']]);legend=state.mode==='tolls'?'<span class="scale-legend">Toll revenue <span class="ramp"></span> 0–7</span>':'<span><i style="background:var(--coral)"></i>Negative net land revenue</span><span class="scale-legend">Positive <span class="ramp"></span> 0–1</span>';break;
 case 19:heading={viking:'Baltic Sea',rival:'Bohemia',defense:'River frontiers'}[state.mode];sub={viking:'Viking raids',rival:'Competition from Prague',defense:'Discounted defense costs'}[state.mode];controls=pills([['viking','Viking threat'],['rival','Bohemian competition'],['defense','Frontier defense']]);legend=state.mode==='defense'?'<i></i> Eligible sides of the fitted frontier':'<span class="scale-legend">Expected cost <span class="ramp" style="background:linear-gradient(90deg,#233c45,var(--coral))"></span> low → high</span>';break;
 case 20:heading='Net local payoff';sub='4,235 land cells · Gniezno fixed';legend='<span><i style="height:7px;background:linear-gradient(90deg,#28333f,#875c56)"></i>Negative local payoff</span><span><i style="height:7px;background:linear-gradient(90deg,#2f4f4e,var(--gold))"></i>Positive local payoff</span><span>Historical border in gold</span>';break;
 case 23:{
  const sc=T.scenarios.find(s=>s.id===state.mode)||T.scenarios[0];
  heading=sc.label||sc.name;sub=sc.parameterLabel||'';
  legend=`<span><i></i>${sc.id==='baseline'?'Fitted':'Counterfactual'} border</span>
   <span><i style="background:repeating-linear-gradient(90deg,var(--ink) 0 5px,transparent 5px 9px);height:2px"></i>Historical border</span>
   <span><i style="background:${C.travel};height:2px"></i>River travel network</span>
   <span><i style="background:${C.traffic};height:5px"></i>Silver traffic</span>`;break;
 }
 case 27:heading='';legend='';break;
 }
 if(![5,6].includes(current))controls='';if([8,10,16,17,22].includes(current)){heading='';legend='';}
 $('#mapHeading').innerHTML=heading?`<div class="large">${escape(heading)}</div><div class="sub">${sub}</div>`:'';if(!keepControls){$('#mapControls').innerHTML=controls;}else{const r=$('#yearRange');if(r){r.value=state.year;const out=$('#mapControls output');if(out)out.textContent=state.year+'–'+(state.year+Number(r.step)-1);const play=$('#playYears');if(play){play.textContent=playingYears?'Ⅱ':'▷';play.setAttribute('aria-label',playingYears?'Pause years':'Play years');}}}$('#mapLegend').innerHTML=legend;
}
function applyState(patch){state={...state,...patch};if(patch.year!=null)state.year=Number(patch.year);render(false,Object.keys(patch).every(k=>k==='year'))}
function render(reset=true,keepControls=false){
 if(presenter)return;
 const s=D[current-1],slide=S[stepIndex];
 if(reset){state={id:current,year:940,mode:'',selected:'',paused:motion,...defaults[current],...slide.patch};playingYears=false}
 const cl=['linear-slides'];if(current===1)cl.push('hero');if([8,10].includes(current))cl.push('result-scene');if([16,17].includes(current))cl.push('traffic-scene');if(current===16)cl.push('mint-summary');if(current===7)cl.push('specification-scene');if([2,3,12,21,24,25,26].includes(current))cl.push('diagram-scene');if([7,12,13,18,19,20,21,16,17].includes(current))cl.push('compact-copy');if(current===11)cl.push('quote-scene');if(current===12)cl.push('accounting-scene');if([18,19].includes(current))cl.push('territory-build');if(current===20)cl.push('objective-scene');if(current===14)cl.push('sampling');if(current===26)cl.push('coercion-scene');if(current===27)cl.push('conclusion-scene');if(current===22)cl.push('fit-summary-scene');if(motion)cl.push('paused');$('#presentation').className=cl.join(' ');
 if(current===2)$('#presentation').classList.add(state.mode==='paper'?'paper-scene':'question-scene');
 if(current===3)$('#presentation').classList.add('literature-scene');
 if(current===21)$('#presentation').classList.add('estimation-scene');
 if(current===4)$('#presentation').classList.add('historic-states',state.mode);
 if(current===5)$('#presentation').classList.add('data-'+state.mode);
 const historicalDescription={
  chiefdoms:'The Rus in the north and the Khazar Khaganate north of the Caucasus. Novgorod, Kyiv and Bolgar are marked.',
  exchange:'Slaves and furs travel from Novgorod to the Khazar Khaganate. Silver coins travel back to Novgorod.',
  redirected:'Silver coins flow from Central Asia to Volga Bulgaria and onward to Poland. The state boundaries show Poland and Volga Bulgaria around 940.'
 };
 $('#atlas').setAttribute('aria-label',current===4?historicalDescription[state.mode]:'Interactive map of coin circulation and territorial choice');
 if(current===5||current===6)$('#presentation').classList.add('coin-evidence-scene');
 const copyHTML=bodyCopy(s);if($('#copy').innerHTML!==copyHTML){$('#copy').className=reset?'enter':'';$('#copy').innerHTML=copyHTML}
 let visual='';if([8,10].includes(current))visual=results(current===10);else if([16,17].includes(current))visual=chart(current===16?M.mintOutput:M.traffic);else if(current===22)visual=window.FitSummary.render();else visual=window.Visuals?.render(current,state)||'';
 $('#visual').classList.toggle('static-update',!reset);$('#visual').innerHTML=visual;
 $('#visual').querySelectorAll('.dv-controls').forEach(el=>el.remove());
 $('#visual').querySelectorAll('[data-action]').forEach(el=>{el.removeAttribute('role');el.removeAttribute('tabindex');el.removeAttribute('data-action')});
 mapUI(keepControls);math();A.update(state);$('#slideNumber').textContent=`${String(stepIndex+1).padStart(2,'0')} / ${S.length}`;$('#prev').disabled=stepIndex===0;$('#next').disabled=stepIndex===S.length-1;
 $('#chapterRail').innerHTML=chapters.map(c=>`<button data-go="${c.id}" class="${section(current)===c.name?'active':''}" aria-label="${c.name}"></button>`).join('');$('#progress').style.width=slide.start/1800*100+'%';$('#tooltip').classList.remove('show');
 bind();resize();sendState(true);document.title=`${String(stepIndex+1).padStart(2,'0')} · ${slideTitle(slide)}${slide.label?' · '+slide.label:''} · Johannes Boehm`;
}
function bind(){document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go));if($('#yearRange'))$('#yearRange').oninput=e=>applyState({year:+e.target.value});if($('#begin'))$('#begin').onclick=()=>move(1);window.Visuals?.bind(current,state,applyState)}
function goStep(index){
 stepIndex=Math.max(0,Math.min(S.length-1,index));
 const slide=S[stepIndex];
 current=slide.source;
 render();
 if($('#notes').open)updateNotes(slide);
 try{history.replaceState(null,'','#'+slide.key)}catch{/* Navigation also works with restricted local history. */}
 if(innerWidth<700)window.scrollTo({top:0,behavior:'smooth'});
}
function go(source){const i=S.findIndex(s=>s.source===source);goStep(i<0?0:i)}
function move(delta){goStep(stepIndex+delta)}
function openContents(){$('#contentsList').innerHTML=S.map((slide,i)=>{return`<button data-step="${i}" class="${i===stepIndex?'active':''}"><span class="num">${String(i+1).padStart(2,'0')}</span><span>${escape(slideTitle(slide))}${slide.label?'<em>'+escape(slide.label)+'</em>':''}</span><small>${time(slide.start)}</small></button>`}).join('');$('#contentsList').querySelectorAll('button').forEach(b=>b.onclick=()=>{goStep(+b.dataset.step);$('#contents').close()});$('#contents').showModal()}
function updateNotes(slide){
 $('#noteTiming').textContent=`${String(slide.number).padStart(2,'0')} / ${S.length} · ${time(slide.start)}–${time(slide.end)}${slide.label?' · '+slide.label:''}`;
 $('#noteTitle').textContent=slideTitle(slide);
 inlineNotes.show(slide);
 $('#notes').scrollTop=0;
}
function openNotes(){updateNotes(S[stepIndex]);$('#notes').showModal()}
function parameterTable(){
 const names={sigma:['σ','Collection-cost gradient'],omega:['ω','Viking cost at the coastline'],kappa_V:['κ','Common threat-decay scale'],tau_r:['τᵣ','Toll payoff per unit of traffic'],lam:['λ','Frontier cost per land edge'],beta_R:['βᴿ','River-side defense discount'],rho:['ρ','Bohemian cost at Prague']};
 return`<div class="parameter-panel"><table><thead><tr><th>Parameter</th><th>Estimate</th><th>95% interval</th></tr></thead><tbody>${T.confidenceIntervals.map(q=>`<tr><th scope="row"><span>${names[q.parameter][0]}</span> ${names[q.parameter][1]}</th><td>${fmt(q.estimate,q.parameter==='sigma'?3:2)}</td><td>[${fmt(q.lower,q.parameter==='sigma'?3:2)}, ${fmt(q.upper,q.parameter==='sigma'?3:2)}]</td></tr>`).join('')}</tbody></table><p>100-draw conditional IID cell-bootstrap percentile intervals. Geography and upstream traffic held fixed.</p><p>Seven estimates of ρ reach the upper bound of 5,000. The intervals exclude archaeological-boundary and upstream circulation uncertainty.</p></div>`;
}

function elapsed(){return clockBase+(running?(performance.now()-clockStart)/1000:0)}
function clock(){
 if(running){clockBase=elapsed();running=false}
 else{if(clockBase>=1800)clockBase=0;running=true;clockStart=performance.now()}
 $('#clockBtn').textContent=running?'Pause clock':'Start clock';
 sendState(true);
}
function tick(){
 requestAnimationFrame(tick);
 const seconds=Math.min(1800,elapsed());
 $('#elapsed').textContent=time(seconds);
 if(running)$('#progress').style.width=seconds/18+'%';
 if(running&&seconds>=1800){clockBase=1800;running=false;$('#clockBtn').textContent='Finished'}
 sendState();
}
function resize(){if(presenter)return;if(innerWidth<=700&&innerHeight>innerWidth){Object.assign($('#presentation').style,{transform:'none',left:'0',top:'0'});$('#atlas').style.top=($('#copy').offsetTop+$('#copy').offsetHeight-50)+'px';return}$('#atlas').style.top='';const scale=Math.min(innerWidth/1600,innerHeight/900);Object.assign($('#presentation').style,{transform:`scale(${scale})`,left:(innerWidth-1600*scale)/2+'px',top:(innerHeight-900*scale)/2+'px'});}
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});}
if(presenter){
 window.Presenter.show({steps:S,initial:stepIndex,slideTitle,time});
 return;
}
const inlineNotes=window.SpeakerNotes.mount($('#notes'),$('#noteText'));
const presenterLink=window.Presenter.connect(
 ()=>({stepIndex,time:elapsed(),running}),
 command=>{
  if(command==='prev')move(-1);
  if(command==='next')move(1);
  if(command==='first')goStep(0);
  if(command==='last')goStep(S.length-1);
  if(command==='clock')clock();
 });
function sendState(force=false){presenterLink.send(force)}
function openPresenter(){presenterLink.open()}
$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1);$('#contentsBtn').onclick=openContents;$('#notesBtn').onclick=openNotes;$('#fullscreenBtn').onclick=fullscreen;$('#clockBtn').onclick=clock;$('#motionBtn').onclick=()=>{motion=!motion;$('#motionBtn').setAttribute('aria-pressed',String(motion));$('#motionBtn').setAttribute('aria-label',motion?'Resume visual motion':'Pause visual motion');$('#motionBtn').textContent=motion?'▷':'Ⅱ';state.paused=motion;$('#presentation').classList.toggle('paused',motion);A.update(state);window.Visuals?.bind(current,state,applyState)};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$('#'+b.dataset.close).close());document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}));
document.addEventListener('keydown',e=>{
 if(e.key.toLowerCase()==='p'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat){
  e.preventDefault();openPresenter();return;
 }
 if(e.ctrlKey||e.metaKey||e.altKey||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
 const dialog=document.querySelector('dialog[open]');
 if(dialog&&(dialog.id!=='notes'||!['ArrowLeft','ArrowRight'].includes(e.key)))return;
 if(e.key===' '&&e.target.closest('button,a,[role=button]'))return;
 if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();move(1)}
 else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();move(-1)}
 else if(e.key==='Home')goStep(0);
 else if(e.key==='End')goStep(S.length-1);
 else if(e.key.toLowerCase()==='o')openContents();
 else if(e.key.toLowerCase()==='n')openNotes();
 else if(e.key.toLowerCase()==='f')fullscreen();
});
let touch=null;$('#presentation').addEventListener('touchstart',e=>{if(e.target.closest('button,input'))return;touch=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});$('#presentation').addEventListener('touchend',e=>{if(!touch)return;const dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1];if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1);touch=null},{passive:true});
$('#presentation').addEventListener('pointermove',e=>{if(e.pointerType==='touch'||innerWidth<700)return;const r=$('#presentation').getBoundingClientRect(),x=(e.clientX-r.left)*1600/r.width,y=(e.clientY-r.top)*900/r.height;const tooltip=$('#tooltip');if(e.target.closest('button,input,#copy,#visual,.transport,.masthead')){tooltip.classList.remove('show');return}const tip=A.hitAt(x,y);if(tip){tooltip.innerHTML=tip;tooltip.style.left=Math.min(1245,x+20)+'px';tooltip.style.top=Math.min(720,y+15)+'px';tooltip.classList.add('show')}else tooltip.classList.remove('show')});$('#presentation').addEventListener('pointerleave',()=>$('#tooltip').classList.remove('show'));
window.addEventListener('resize',resize);window.addEventListener('hashchange',()=>{const i=indexForHash(location.hash);if(i!==stepIndex)goStep(i)});resize();render();requestAnimationFrame(tick);
})();
