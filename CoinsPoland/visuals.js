/* Native diagrams for the Dauphine talk. All numerical illustrations are labelled. */
(function () {
  'use strict';
  const C = { ink: '#f2efe4', muted: '#9baeb8', gold: '#e5ba76', teal: '#83c7c5', coral: '#d98f7b', blue: '#98b8e2', sea: '#080f18', panel: '#10202c', line: '#9baeb83b' };
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const style = `<style>
.dv{width:100%;height:100%;display:flex;flex-direction:column;min-height:0;color:var(--ink);position:relative}
.dv svg{display:block;width:100%;flex:1;min-height:0;overflow:visible;font-family:Fira,Arial,sans-serif}
.dv svg text{fill:${C.ink};font-family:Fira,Arial,sans-serif;font-weight:400}
.dv .dv-muted{fill:${C.muted}}.dv .dv-serif{font-family:Pagella,Georgia,serif}.dv .dv-gold{fill:${C.gold}}
.dv-controls{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin:0 0 12px;min-height:40px}
.dv-controls button{font-size:16px;padding:9px 15px;border:1px solid ${C.line};border-radius:22px;background:#0b1723d9;white-space:nowrap}
.dv-controls button[aria-pressed=true]{border-color:${C.gold};color:${C.gold};background:#e5ba7610}
.dv-controls .dv-control-gap{flex:1}.dv-label{font-size:14px;letter-spacing:.09em;text-transform:uppercase;color:${C.muted}}
.dv-foot{font-size:16px;line-height:1.45;color:${C.muted};margin:10px 0 0;min-height:24px}
.dv-silver-question{font-size:30px;line-height:1.25;color:${C.teal};margin:0 0 7px;padding-left:1.1em}
.dv-equation{font-size:22px;color:${C.gold};margin:6px 0 0}.dv-equation .katex-display{margin:0}
.dv-flow{stroke-dasharray:7 9;animation:dvDash 2.8s linear infinite}.dv-enter{animation:dvFade .65s both}
@keyframes dvDash{to{stroke-dashoffset:-64}}@keyframes dvFade{from{opacity:0}to{opacity:1}}
.dv svg [role=button]{cursor:pointer;outline:none}.dv svg [role=button]:focus-visible rect,.dv svg [role=button]:hover rect{stroke:${C.ink};stroke-width:2}
.dv-frozen *{animation-play-state:paused!important}
@media(prefers-reduced-motion:reduce){.dv *{animation:none!important}}
@media(max-width:700px) and (orientation:portrait){.dv{min-height:340px}.dv svg{min-height:340px}.dv-controls button{font-size:13px;padding:8px 10px}.dv-controls{gap:6px}.dv-foot{font-size:13px}.dv-silver-question{font-size:24px}.dv-equation{font-size:15px}}
</style>`;
  function shell(id, state, inside, klass = '') {
    return `${style}<div class="dv ${klass} ${state.paused ? 'dv-frozen' : ''}" data-visual-owner="${id}">${inside}</div>`;
  }
  function svg(id, title, inner, height = 600, width = 840) {
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="dv-title-${id}" preserveAspectRatio="xMidYMid meet"><title id="dv-title-${id}">${esc(title)}</title><defs><marker id="dv-arrow-${id}" markerWidth="9" markerHeight="9" refX="9" refY="4.5" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0,0 L9,4.5 L0,9" fill="${C.muted}"/></marker><marker id="dv-gold-${id}" markerWidth="10" markerHeight="10" refX="10" refY="5" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0,0 L10,5 L0,10" fill="${C.gold}"/></marker></defs>${inner}</svg>`;
  }
  function text(x, y, value, size = 23, fill = C.ink, anchor = 'start', cls = '') {
    const lines = Array.isArray(value) ? value : [value];
    return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" style="fill:${fill}" class="${cls}">${lines.map((line, i) => `<tspan x="${x}" dy="${i ? size * 1.28 : 0}">${esc(line)}</tspan>`).join('')}</text>`;
  }
  function subscriptLabel(x,y,base,sub,suffix,size=23,fill=C.ink,anchor='middle') {
    return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" style="fill:${fill}" class="dv-serif"><tspan font-style="italic">${esc(base)}</tspan><tspan baseline-shift="sub" font-size="${size*.7}" font-style="italic">${esc(sub)}</tspan><tspan baseline-shift="baseline">${esc(suffix)}</tspan></text>`;
  }
  function box(x, y, w, h, color = C.line, fill = C.panel) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${fill}" stroke="${color}"/>`;
  }
  function arrow(id, d, gold = false, extra = '') {
    return `<path d="${d}" fill="none" stroke="${gold ? C.gold : C.muted}" stroke-width="2.2" marker-end="url(#dv-${gold ? 'gold' : 'arrow'}-${id})" ${extra}/>`;
  }
  function movingCoin(path, color, delay = 0, duration = 5, radius = 4.3) {
    return `<circle r="${radius}" fill="${color}" stroke="${C.sea}" stroke-width="1"><animateMotion dur="${duration}s" begin="${-delay}s" repeatCount="indefinite" path="${path}"/></circle>`;
  }
  function modeButton(mode, label, active) {
    return `<button type="button" data-action="visual-mode" data-mode="${mode}" aria-pressed="${active}">${label}</button>`;
  }
  function selectButton(key, label, active) {
    return `<button type="button" data-action="visual-select" data-selected="${key}" aria-pressed="${active}">${label}</button>`;
  }
  function coin(x, y, color, letter = '', r = 10) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#080f184d" stroke-width="2"/>${letter ? text(x, y + 3.4, letter, 9, C.sea, 'middle') : ''}`;
  }

  function mechanism(id,state) {
    if(state.mode==='question')return '';
    const source=window.CONTENT[1];
    const branch=(cx,first,second,color,delay)=>{
      const d=`M400 112 V135 Q400 150 ${400+(cx<400?-15:15)} 150 H${cx+(cx<400?15:-15)} Q${cx} 150 ${cx} 165 V194`;
      const connector=`M${cx} 295 V362`;
      return `<g class="dv-enter" style="animation-delay:${delay}s">`+
        arrow(id,d,false,`style="stroke:${color}"`)+
        text(cx,236,first,29,C.ink,'middle','dv-serif')+
        arrow(id,connector,false,`style="stroke:${color}"`)+
        box(cx-181,374,362,122,color+'99',color+'0b')+
        text(cx,423,second,31,color,'middle','dv-serif')+'</g>';
    };
    let out=box(147,22,506,90,C.gold+'8c','#1d2527')+
      text(400,78,'Trade creates a tax base',34,C.gold,'middle','dv-serif');
    out+=branch(200,['Silver revenues','pay warriors'],['Territorial states','emerge'],C.gold,.12);
    out+=branch(600,['Rulers can tax trade','along rivers'],['Trade shapes','their borders'],C.teal,.3);
    out+=text(400,551,source.paperNote,21,C.muted,'middle');
    return shell(id,state,svg(id,'Trade creates a tax base. Silver revenues pay warriors, allowing territorial states to emerge. The geography of taxable river trade shapes their borders.',out,584,800),'dv-mechanism');
  }

  function literature(id,state) {
    const source=window.CONTENT[2];
    const overview=source.body[0].split(/(?<=\)), /).map((ref,i,list)=>`<span>${esc(ref)}${i+1<list.length?',':''}</span>`).join(' ');
    const rows=source.body.slice(1).map((entry,i)=>{
      const split=entry.indexOf(': ');
      return `<li><p><strong>${esc(entry.slice(0,split))}</strong>${esc(entry.slice(split))}</p>
        <p class="paper-difference"><span>Key difference</span> ${esc(source.differences[i])}</p></li>`;
    }).join('');
    return shell(id,state,`<p class="lit-overview">${overview}</p><ul>${rows}</ul>`,'dv-literature');
  }

  function accounting(id,state) {
    let out = text(20,31,'COIN-FLOW ACCOUNTING',16,C.muted);
    out += box(20,75,230,165) + text(135,108,['Inherited stock'],24,C.ink,'middle');
    for(let i=0;i<8;i++) out += coin(62+(i%4)*48,152+Math.floor(i/4)*43,C.teal,'',12);
    out += subscriptLabel(135,225,'S','n','(t − 1)',24);
    out += box(20,355,230,150,C.gold+'77') + text(135,390,'New minting',24,C.gold,'middle');
    for(let i=0;i<4;i++) out += coin(68+i*44,438,C.gold,'',13);
    out += subscriptLabel(135,482,'M','n','(t)',24,C.gold);
    out += box(300,235,185,118,C.gold+'66','#1b292d') + text(392,276,['Available','coins in n'],25,C.ink,'middle');
    const incoming=['M252 167 C284 167 270 262 295 275','M252 426 C284 426 270 331 295 314'];
    incoming.forEach((d,i)=> {out+=arrow(id,d,i===1);out+=movingCoin(d,i?C.gold:C.teal,i*1.3,4.8);});
    out += subscriptLabel(304,204,'(1 − λ','C',')',23,C.teal,'start');
    const dest=[{y:75,name:'Region i',sub:'ni'},{y:257,name:'Region j',sub:'nj'},{y:439,name:'Region k',sub:'nk'}];
    dest.forEach((n,i)=> {
      const d=`M490 294 C540 294 531 ${n.y+43} 577 ${n.y+43}`;
      out+=arrow(id,d,true);
      out+=subscriptLabel(540,n.y+25,'π',n.sub,'(t)',20,C.gold);
      out+=box(582,n.y,235,88,C.teal+'66')+text(700,n.y+37,n.name,25,C.ink,'middle')+text(700,n.y+64,'Stock after flows',16,C.muted,'middle');
      out+=movingCoin(d,[C.teal,C.gold,C.teal][i],i*1.4,5.3);
    });
    return shell(id,state,svg(id,'Inherited stock S_n(t−1) is multiplied by the survival fraction 1−λ_C. New minting M_n(t) is added in full. Available coins in n are allocated to destinations using π_ni(t), π_nj(t), and π_nk(t).',out));
  }

  function maxFlow(id,state) {
    // Pipe width encodes capacity. The water inside each pipe encodes actual flow.
    const pipes=[
      {from:'s',to:'A',flow:4,capacity:4,d:'M90 275 V198 Q90 130 158 130 H420',x:258,y:130},
      {from:'s',to:'B',flow:2,capacity:3,d:'M90 275 V352 Q90 420 158 420 H420',x:258,y:420},
      {from:'A',to:'B',flow:1,capacity:1,d:'M420 130 V420',x:420,y:275},
      {from:'A',to:'t',flow:3,capacity:3,d:'M420 130 H682 Q750 130 750 198 V275',x:582,y:130},
      {from:'B',to:'t',flow:3,capacity:3,d:'M420 420 H682 Q750 420 750 352 V275',x:582,y:420}
    ];
    function pair(x,y,a,b,size) {
      return text(x-12,y,a,size,C.teal,'end')+text(x,y,'/',size-4,C.muted,'middle')+text(x+12,y,b,size,C.ink);
    }
    let out=pair(420,34,'Flow','Capacity',23);
    for(const {from,to,flow,capacity,d,x,y} of pipes) {
      const vertical=x===420;
      out+=`<g data-pipe="${from}-${to}" data-flow="${flow}" data-capacity="${capacity}" fill="none">
        <path d="${d}" stroke="#718493" stroke-width="${capacity*10+8}"/>
        <path d="${d}" stroke="#172b39" stroke-width="${capacity*10+5}"/>
        <path d="${d}" stroke="#287979" stroke-width="${flow*10}"/>
        <path d="${d}" class="dv-flow" stroke="#9de3dc" stroke-width="3" stroke-linecap="round"/>
        <path transform="translate(${x} ${y}) rotate(${vertical?90:0})" d="M-9 -10 L2 0 L-9 10 L-3 10 L8 0 L-3 -10 Z" fill="${C.ink}"/>
      </g>`;
      out+=pair(vertical?x+57:x,vertical?y+10:y<275?y-38:y+56,String(flow),String(capacity),30);
    }
    for(const [x,y,r,name] of [[90,275,57,'Source'],[420,130,33,'A'],[420,420,33,'B'],[750,275,57,'Sink']]){
      out+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${C.panel}" stroke="${C.teal}" stroke-width="2"/>`+text(x,y+9,name,r===33?28:25,C.ink,'middle');
    }
    const incoming=pipes.filter(p=>p.to==='t');
    const total=incoming.reduce((v,p)=>v+p.flow,0);
    out+=text(420,557,`Maximum flow = ${incoming.map(p=>p.flow).join(' + ')} = ${total}`,35,C.gold,'middle','dv-serif');
    return shell(id,state,svg(id,'Illustrative maximum flow. The source sends 4 units to A and 2 to B. A passes 1 unit to B. Both pipes into the sink carry their full capacity of 3 units, so 6 units is the maximum.',out,580));
  }

  const payoffRows=[
    {key:'land',label:['Net land','revenue'],value:315.4,start:0,end:315.4,color:C.gold,detail:'Net land revenue: predominantly in kind, after collection costs.'},
    {key:'tolls',label:['River','tolls'],value:145.7,start:315.4,end:461.1,color:C.gold,detail:'River tolls: monetary revenue; 32% of land-plus-toll revenue.'},
    {key:'competition',label:['Political','competition'],value:-169.7,start:461.1,end:291.4,color:C.coral,detail:'Political competition can represent a resource cost or a behavioral wedge.'},
    {key:'frontier',label:['Frontier','defense'],value:-170.8,start:291.4,end:120.6,color:C.coral,detail:'Frontier defense: a cost of holding the claimed-to-unclaimed boundary.'},
    {key:'total',label:['Net','payoff'],value:120.6,start:0,end:120.6,color:C.teal,detail:'Net ruler payoff: 120.60 normalized cell-revenue units.'}
  ];
  function waterfall(id,state) {
    const y=v=>440-v*.68,positions=[92,236,380,524,685],width=92;
    const categories=['Mostly in kind','Monetary','Cost / wedge','Cost','Residual'];
    let out=text(48,28,'Components of the ruler’s payoff',28,C.ink,'start','dv-serif');
    out+=text(48,57,'Normalized cell-revenue units',17,C.muted);
    [0,100,200,300,400,500].forEach(v=>{const yy=y(v);out+=`<path d="M61 ${yy} H815" stroke="${C.line}" stroke-width="1"/>`+text(48,yy+5,String(v),15,C.muted,'end');});
    payoffRows.forEach((r,i)=>{
      const x=positions[i],top=y(Math.max(r.start,r.end)),height=Math.abs(r.end-r.start)*.68;
      if(i<3)out+=`<path d="M${x+width} ${y(r.end)} H${positions[i+1]}" stroke="${C.muted}" stroke-opacity=".5" stroke-dasharray="4 5"/>`;
      const num=r.value<0?'−'+Math.abs(r.value).toFixed(1):r.key==='total'?r.value.toFixed(2):r.value.toFixed(1);
      out+=`<g role="group" aria-label="${esc(r.detail)}"><title>${esc(r.detail)}</title><rect x="${x}" y="${top}" width="${width}" height="${height}" rx="2" fill="${r.color}"/>`;
      out+=text(x+width/2,top-13,num,24,r.color,'middle','dv-serif');
      out+=text(x+width/2,471,r.label,18,C.ink,'middle');
      out+=text(x+width/2,520,categories[i],15,i===1?C.gold:C.muted,'middle')+'</g>';
    });
    out+=text(420,575,'Tolls = 32% of land + toll revenues',28,C.gold,'middle','dv-serif');
    return shell(id,state,svg(id,'Waterfall: land revenue 315.4 plus tolls 145.7, less political competition 169.7 and frontier defense 170.8, equals net payoff 120.60. Land revenue is predominantly in kind; tolls are monetary. Political competition may include behavioral wedges as well as resource costs.',out));
  }

  function silver(id,state) {
    const other=state.selected==='other',r=147,circ=2*Math.PI*r,share=.16/.7;
    let out=box(40,12,760,58,C.gold+'55','#e5ba7607')+text(420,49,'Assume a 10% silver toll',27,C.gold,'middle','dv-serif');
    out+=text(420,97,'Calibration assumption for Poland.',17,C.muted,'middle');
    out+=`<circle cx="282" cy="309" r="${r}" stroke="${C.teal}" stroke-opacity="${other?.66:.32}" stroke-width="43" fill="none"/><circle cx="282" cy="309" r="${r}" stroke="${C.gold}" stroke-opacity="${other?.75:1}" stroke-width="43" fill="none" stroke-dasharray="${circ*share} ${circ*(1-share)}" transform="rotate(-90 282 309)"/>`;
    out+=text(282,303,'≈23%',67,C.gold,'middle','dv-serif')+text(282,342,'from tolls',22,C.muted,'middle');
    out+=`<g role="button" tabindex="0" data-action="visual-select" data-selected="tolls" aria-label="Toll receipts: 0.16 model units"><rect x="515" y="182" width="282" height="116" rx="4" fill="#10202c" stroke="${other?C.line:C.gold}"/>${text(539,213,'Toll receipts',20,C.muted)}${text(539,269,'0.16',46,C.gold,'start','dv-serif')}</g>`;
    out+=`<g role="button" tabindex="0" data-action="visual-select" data-selected="other" aria-label="Other silver inflows: 0.54 model units"><rect x="515" y="316" width="282" height="116" rx="4" fill="#10202c" stroke="${other?C.teal:C.line}"/>${text(539,347,'Other silver inflows',20,C.muted)}${text(539,403,'0.54',46,C.teal,'start','dv-serif')}</g>`;
    out+=text(420,508,'Total silver inflows: 0.70',30,C.ink,'middle','dv-serif');
    out+=text(420,548,'Average over 940, 960, and 980 · coin-flow model units',17,C.muted,'middle');
    const detail=other?'':'0.16 / 0.70 = 22.9%, approximately one quarter of total silver inflows.';
    const question=other?'<ul class="dv-silver-question"><li>Revenues from slave raids?</li></ul>':'';
    return shell(id,state,svg(id,'Under an assumed ten percent toll rate, toll receipts of 0.16 are 22.9 percent of total silver inflows of 0.7. Other inflows are 0.54.',out,570)+`<div class="dv-foot" aria-live="polite">${question}${detail?`<span>${esc(detail)}</span>`:''}</div>`);
  }

  function coercion(id,state) {
    let out='';
    out+=box(252,30,342,99,C.gold+'66')+text(423,69,'Trade in slaves and goods',27,C.gold,'middle','dv-serif')+text(423,102,'Demand for exports; supply of silver',17,C.muted,'middle');
    out+=box(27,351,339,111,C.gold+'66')+text(196,392,'Silver revenues',29,C.gold,'middle','dv-serif')+text(196,429,'Trade flows taxed at fixed places',18,C.muted,'middle');
    out+=box(475,351,339,111,C.teal+'77')+text(645,390,['Warriors and','territorial control'],27,C.teal,'middle','dv-serif');
    out+=arrow(id,'M274 139 C184 181 160 245 178 339',true,'class="dv-flow"');
    out+=text(102,236,['Taxable','flows'],18,C.muted,'middle');
    out+=arrow(id,'M375 405 H463',true,'class="dv-flow"');
    out+=text(420,383,'Pay',17,C.muted,'middle');
    out+=arrow(id,'M670 339 C708 225 653 164 577 139',false,'class="dv-flow"');
    out+=text(742,224,['Captives','and exports'],18,C.muted,'middle');
    out+=text(420,244,['Trade financed coercion;','coercion generated further revenues.'],26,C.ink,'middle','dv-serif');
    out+=text(420,525,'Land taxes were largely in kind; the military retinue was paid in silver.',19,C.muted,'middle');
    return shell(id,state,svg(id,'Trade supplies taxable silver, silver pays warriors, and coercive capacity generates further exports and territorial revenues.',out));
  }

  function conclusion(id,state) {
    const rows=[
      {n:'1',y:16,h:window.CONTENT[id-1].body[0],sub:'Piast Poland and Volga Bulgaria.',color:C.gold},
      {n:'2',y:132,h:'Trade also shaped the state.',sub:'River traffic, political rivals, and defensive geography.',color:C.teal},
      {n:'3',y:248,h:'Silver revenues were not enough.',sub:'Silver had to be collected regularly at fixed places.',color:C.gold},
      {n:'4',y:364,h:'Relatively small silver revenues could build coercive capacity.',sub:'Trade financed coercion; coercion generated further revenues.',color:C.teal},
      {n:'5',y:480,h:'Slave trade was at the origin of coercive trajectory of Eastern European states',sub:'',color:C.gold}
    ];
    let out='';rows.forEach(r=>{
      out+=`<g><path d="M24 ${r.y+2} H1376" stroke="${C.line}"/>`;
      out+=text(39,r.y+49,r.n,39,r.color,'start','dv-serif');
      out+=r.n==='2'?`<text x="103" y="${r.y+44}" font-size="31" class="dv-serif dv-conclusion-main">Trade also <tspan font-style="italic">shaped</tspan> the state.</text>`:text(103,r.y+44,r.h,31,C.ink,'start','dv-serif dv-conclusion-main');
      if(r.sub)out+=text(103,r.y+80,r.sub,19,C.muted);out+='</g>';
    });
    return shell(id,state,svg(id,rows.map(r=>[r.h,r.sub].filter(Boolean).join(' ')).join(' '),out,600,1400));
  }

  const renderers={2:mechanism,3:literature,12:accounting,21:maxFlow,24:waterfall,25:silver,26:coercion,27:conclusion};
  window.Visuals={
    render(id,state={}) {const renderer=renderers[Number(id)];return renderer?renderer(Number(id),state):'';},
    bind(id,state={},onChange) {
      const root=document.querySelector(`[data-visual-owner="${Number(id)}"]`);if(!root)return;
      const change=typeof onChange==='function'?onChange:()=>{};
      root.querySelectorAll('[data-action="visual-mode"],[data-action="visual-select"]').forEach(el=>{
        const activate=event=>{event.preventDefault();event.stopPropagation();if(el.dataset.action==='visual-mode')change({mode:el.dataset.mode});else change({selected:el.dataset.selected});};
        el.onclick=activate;
        if(el.tagName.toLowerCase()!=='button')el.onkeydown=event=>{if(event.key==='Enter'||event.key===' ')activate(event);};
      });
      const frozen=Boolean(state.paused)||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      root.classList.toggle('dv-frozen',frozen);
      root.querySelectorAll('svg').forEach(s=>{if(frozen&&s.pauseAnimations)s.pauseAnimations();else if(s.unpauseAnimations)s.unpauseAnimations();});
    }
  };
})();
