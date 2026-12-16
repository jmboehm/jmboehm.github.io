/* Native, local Canvas atlas. Geographic values and masks are read from the
   audited exports; animation never changes the estimates. */
(() => {
'use strict';
const M=window.MAP_DATA,T=window.TERRITORY_DATA;
const C={sea:'#080f18',land:'#172731',coast:'#405766',river:'#679eaa',gold:'#e5ba76',teal:'#83c7c5',coral:'#d98f7b',ink:'#f2efe4',muted:'#94aab4',blue:'#98b8e2',travel:'#89bcff',traffic:'#7cddca'};
const names={CentralAsia:'Central Asia',BalticSea:'Baltic Sea',BlackSea:'Black Sea',CaspianSea:'Caspian Sea','Lower/Middle/Upper Vistula & Oder':'Vistula & Oder','Volga/Bolgar':'Volga / Bolgar'};
const palette={CentralAsia:C.gold,BalticSea:C.teal,BlackSea:C.blue,CaspianSea:C.coral,'Lower/Middle/Upper Vistula & Oder':C.gold,Daugava:C.teal,Novgorod:C.blue,'Volga/Bolgar':C.coral};
const canvas=document.getElementById('atlas'),ctx=canvas.getContext('2d');
const base=document.createElement('canvas');base.width=1600;base.height=900;const b=base.getContext('2d');
let state={id:1,year:940,mode:'',selected:'',paused:false},camera=null,target=null,oldCamera=null,transitionStart=0,dirty=true,last=0,hit=[],particles=[],previous=null,fade=1;
const merc=lat=>-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))*180/Math.PI;
const world=p=>[p[0],merc(p[1])];
const clamp=(v,a=0,z=1)=>Math.max(a,Math.min(z,v));
function mix(a,z,v){v=clamp(v);let x=a.match(/\w\w/g).map(k=>parseInt(k,16)),y=z.match(/\w\w/g).map(k=>parseInt(k,16));return '#'+x.map((n,i)=>Math.round(n+(y[i]-n)*v).toString(16).padStart(2,'0')).join('')}
function geoPath(geometry,project=world){const p=new Path2D();function line(a,closed){a.forEach((q,i)=>{q=project(q);i?p.lineTo(...q):p.moveTo(...q)});if(closed)p.closePath()}function add(g){if(!g)return;switch(g.type){case'Polygon':g.coordinates.forEach(a=>line(a,true));break;case'MultiPolygon':g.coordinates.forEach(a=>a.forEach(v=>line(v,true)));break;case'LineString':line(g.coordinates,false);break;case'MultiLineString':g.coordinates.forEach(a=>line(a,false));break;case'GeometryCollection':g.geometries.forEach(add);break;}}add(geometry);return p}
const projectGrid=p=>[p[0],-p[1]];
const paths={land:M.land.features.map(f=>geoPath(f.geometry)),lakes:M.lakes.features.map(f=>geoPath(f.geometry)),rivers:M.rivers.features.map(f=>geoPath(f.geometry)),routes:M.routes.features.map(f=>geoPath(f.geometry)),rf:M.rfRegions.features.map(f=>geoPath(f.geometry)),structural:M.structuralRegions.features.map(f=>geoPath(f.geometry)),landGrid:geoPath(T.landOutline,projectGrid),observed:geoPath(T.observedBoundary,projectGrid),observedGrid:geoPath(T.observedOutline,projectGrid),fitted:geoPath(T.fittedOutline,projectGrid),scenarios:T.scenarios.map(s=>geoPath(s.outline,projectGrid))};
const scenarios=Object.fromEntries(T.scenarios.map(s=>[s.id,new Set(s.cellIds)]));
// One fixed travel network for every counterfactual. Traffic weights belong
// solely to the separate silver-flow layer drawn over these river segments.
const travelRivers=geoPath({
 type:'MultiLineString',
 coordinates:T.defensiveRivers.filter(r=>r.travelRiverId!=null).map(r=>r.xy)
},projectGrid);
const nodeByName=Object.fromEntries(M.nodes.map(n=>[n.name,n]));
// The political overview uses the vector silhouettes from the Beamer map.
// Keep this layer separate from the econometric regions and territorial grid.
const historicalStates=window.HISTORICAL_STATES.map(({name,geometry})=>{
 const focal=name==='Poland'||name==='Volga Bulgaria';
 return {name,path:geoPath(geometry),focal,color:focal?C.gold:C.blue};
});
// Implementation scene only: this is a gateway display anchor near Khwarazm,
// not a change to observed mints, fitted regions, or estimated flow values.
function modelNode(name){const n=nodeByName[name];return n&&state.id===15&&name==='CentralAsia'?{...n,lon:60,lat:42}:n}
function fit(bounds,area,grid=false){let [lo,la,hi,ha]=bounds;const p0=grid?[lo,-ha]:world([lo,ha]),p1=grid?[hi,-la]:world([hi,la]);const k=Math.min(area[2]/(p1[0]-p0[0]),area[3]/(p1[1]-p0[1]));return {k,x:area[0]+(area[2]-(p1[0]-p0[0])*k)/2-p0[0]*k,y:area[1]+(area[3]-(p1[1]-p0[1])*k)/2-p0[1]*k,grid}}
function targetFor(s){const grid=[11,18,19,20,22,23,24,25,26,27].includes(s.id);if(grid)return fit([0,0,730,620],[660,165,875,585],true);let bounds=[9,29,77,66],area=[570,132,1010,610];if([5,6,7,8,10,17].includes(s.id))bounds=[12,42,57,64];if(s.id===4)return fit([10,39.6,61.4,62.3],[635,120,920,638]);if(s.id===15)bounds=[12,38,65,65];if([16,17].includes(s.id))area=[680,170,850,560];if([8,10].includes(s.id))area=[705,172,830,330];return fit(bounds,area)}
function point(p){let q=camera.grid?projectGrid(p):world(p);return [q[0]*camera.k+camera.x,q[1]*camera.k+camera.y]}
function setTransform(){b.setTransform(camera.k,0,0,camera.k,camera.x,camera.y)}
function line(path,color,width=1,alpha=1,dash=[]){b.strokeStyle=color;b.lineWidth=width/camera.k;b.globalAlpha=alpha;b.setLineDash(dash.map(x=>x/camera.k));b.stroke(path);b.setLineDash([]);b.globalAlpha=1}
function fill(path,color,alpha=1){b.fillStyle=color;b.globalAlpha=alpha;b.fill(path);b.globalAlpha=1}
function label(text,p,{color=C.muted,size=17,align='left',dy=0,dx=0,italic=false,space=0}={}){let [x,y]=point(p);b.save();b.setTransform(1,0,0,1,0,0);b.font=`${italic?'italic ':''}${size}px ${italic?'Pagella':'Fira'}`;b.textAlign=align;b.fillStyle=color;b.shadowColor=C.sea;b.shadowBlur=6;b.lineWidth=5;b.strokeStyle=C.sea;b.strokeText(text,x+dx,y+dy);b.fillText(text,x+dx,y+dy);b.restore()}
function dot(p,r,color,alpha=1,stroke=false){let [x,y]=point(p);b.save();b.setTransform(1,0,0,1,0,0);b.globalAlpha=alpha;b.beginPath();b.arc(x,y,r,0,Math.PI*2);b.fillStyle=color;b.fill();if(stroke){b.strokeStyle=C.ink;b.lineWidth=1;b.stroke()}b.restore();return[x,y]}
function tipCircle(p,r,html){const q=point(p);hit.push({kind:'circle',x:q[0],y:q[1],r:Math.max(r,9),html})}
function tipPath(path,html){hit.push({kind:'path',path,html})}
function geoBase(){setTransform();paths.land.forEach(p=>{fill(p,C.land);line(p,C.coast,.8,.7)});paths.lakes.forEach(p=>{fill(p,C.sea);line(p,C.coast,.6,.5)});paths.rivers.forEach(p=>line(p,C.river,.75,.32));
 for(let lon=10;lon<85;lon+=10){let p=new Path2D();p.moveTo(lon,merc(25));p.lineTo(lon,merc(70));line(p,'#88a8b2',.65,.05)}
 for(let lat=30;lat<70;lat+=10){let p=new Path2D();p.moveTo(0,merc(lat));p.lineTo(85,merc(lat));line(p,'#88a8b2',.65,.05)}
}
function routes(strong=false){setTransform();M.routes.features.forEach((f,i)=>line(paths.routes[i],f.properties.land?'#b6a17c':C.river,strong?1.7:1.1,f.properties.land?.30:strong?.65:.37,f.properties.land?[3,5]:[]))}
function historicalBorders(){
 setTransform();b.save();b.lineJoin='round';
 for(const {name,path,focal,color} of historicalStates){
  if(focal&&state.mode!=='redirected')continue;
  fill(path,color,focal?.25:.12);
  line(path,C.sea,focal?4.4:3.4,.55);
  line(path,color,focal?2.5:1.7,focal?.98:.83);
  tipPath(path,'<b>'+name+(focal?' (940)':'')+'</b>Historical extent shown in the seminar map.');
 }
 b.restore();
}
function historicalLabels(){
 const redirected=state.mode==='redirected';
 label('RUS',[35.7,59.55],{align:'center',color:C.blue,size:22});
 label('KHAZAR KHAGANATE',[46.65,46.8],{align:'center',color:C.blue,size:20});
 const novgorod=[31.28,58.52];
 dot(novgorod,5.5,C.sea);dot(novgorod,3.5,C.ink);
 label('Novgorod',novgorod,{align:'right',dx:-11,dy:-6,color:C.ink,size:18});
 if(!redirected)return;
 for(const [text,p,color,size] of [
  ['POLAND (940)',[18.8,54.2],C.gold,20],
  ['VOLGA BULGARIA (940)',[50.6,56.46],C.gold,20]
 ])label(text,p,{align:'center',color,size});
 const gniezno=[17.598,52.538];
 dot(gniezno,5.6,C.sea);dot(gniezno,3.6,C.ink);
 label('Gniezno',gniezno,{dx:10,dy:20,color:C.ink,size:17});
 dot([60,42],5.5,C.sea);dot([60,42],3.5,C.gold);
 label('Central Asia',[60,42],{align:'center',dx:-7,dy:29,color:C.ink,size:20});
}
function stateLocations(){for(const p of[[17.598,52.538,'Gniezno'],[49.05,54.97,'Bolgar']]){dot(p,4,C.ink);label(p[2],p,{dx:12,dy:-10,color:C.ink,size:18})}for(const [p,text] of [[[16.5,49.6],'PIAST POLAND'],[[49.6,57.7],'VOLGA BULGARIA']]){label(text,p,{align:'center',color:C.gold,size:18});const [x,y]=point(p);hit.push({kind:'circle',x,y,r:45,html:text==='PIAST POLAND'?'<b>Piast Poland</b>State formation around 940.':'<b>Volga Bulgaria</b>Territorial statehood in the tenth century.'})}}
function seaLabels(){
 const style={color:'#8aa5b066',size:17,align:'center',italic:true};
 label('BALTIC SEA',[19,59],style);
 label('BLACK SEA',[34,43],style);
 if(state.id===4){
  // The western edge of the Khazar outline runs down the Caspian coast.
  label('CASPIAN',[51.4,39.95],{...style,size:15});
  label('SEA',[51.4,39.95],{...style,size:15,dy:17});
 }else label('CASPIAN SEA',[51,41],style);
}
function placeLabels(){
 const places=[[30.52,50.45,'Kyiv'],state.id===4?[49.05,54.97,'Bolgar']:[31.28,58.52,'Novgorod']];
 for(const [x,y,t] of places){
  dot([x,y],2.5,C.muted,.7);label(t,[x,y],{dx:8,dy:1,size:15});
 }
 if(state.id===4&&state.mode==='chiefdoms')return;
 const seen=new Set();
 for(const f of M.rivers.features){
  const p=f.properties;if(!['Vistula','Volga','Dnieper','Daugava','Don'].includes(p.name)||seen.has(p.name))continue;seen.add(p.name);
  const dy=state.id===4?({Vistula:10,Volga:34,Dnieper:22}[p.name]??-6):(p.name==='Vistula'?28:-6);
  const dx=state.id===4&&state.mode==='redirected'&&p.name==='Volga'?-24:0;
  label(p.name,p.label,{size:14,italic:true,color:'#83bac1a0',align:'center',dx,dy});
 }
}
function curve(a,z,bend=35){const u=point(a),v=point(z),dx=v[0]-u[0],dy=v[1]-u[1],d=Math.hypot(dx,dy)||1,mid=[(u[0]+v[0])/2+dy/d*bend,(u[1]+v[1])/2-dx/d*bend];return {u,v,mid}}
function quadratic(c,t){const q=1-t;return[q*q*c.u[0]+2*q*t*c.mid[0]+t*t*c.v[0],q*q*c.u[1]+2*q*t*c.mid[1]+t*t*c.v[1]]}
// The opening arrows show the direction of exchange. Use a fixed width and
// leave both ends clear of the city marks, including the tip of each arrow.
function tradeArrow(a,z,bend,color,caption='',side=1,dashed=false,captionAt=.5){
 const c=curve(a,z,bend);
 for(const end of [c.u,c.v]){
  const dx=c.mid[0]-end[0],dy=c.mid[1]-end[1],len=Math.hypot(dx,dy);
  end[0]+=dx*12/len;end[1]+=dy*12/len;
 }
 b.save();b.setTransform(1,0,0,1,0,0);b.lineJoin='round';
 b.beginPath();b.moveTo(...c.u);b.quadraticCurveTo(...c.mid,...c.v);
 if(dashed)b.setLineDash([9,6]);
 b.strokeStyle='#080f18b0';b.lineWidth=6.5;b.stroke();
 b.strokeStyle=color;b.lineWidth=3;b.stroke();b.setLineDash([]);
 b.save();b.translate(...c.v);b.rotate(Math.atan2(c.v[1]-c.mid[1],c.v[0]-c.mid[0]));
 b.beginPath();b.moveTo(0,0);b.lineTo(-17,-7);b.lineTo(-17,7);b.closePath();
 b.lineWidth=2;b.strokeStyle='#080f18';b.stroke();b.fillStyle=color;b.fill();b.restore();
 if(caption){
  const [x,y]=quadratic(c,captionAt);
  b.font='600 20px Fira';b.textAlign=side<0?'right':'left';b.textBaseline='middle';
  b.lineWidth=5;b.strokeStyle=C.sea;b.fillStyle=color;
  b.strokeText(caption,x+side*20,y);b.fillText(caption,x+side*20,y);
 }
 b.restore();
 particles.push({curve:c,color,seed:side<0?1:dashed?2:3,speed:.12,r:2.6});
}
function historicalExchange(){
 if(state.mode==='redirected'){
  // Match the Khwarazm, Bolgar and Gniezno anchors on the silver IV map.
  const bolgar=[49.05,54.97];
  tradeArrow([60,42],bolgar,36,C.gold,'Silver Coins');
  tradeArrow(bolgar,[17.598,52.538],-75,C.gold,'',1,true);
 }else if(state.mode==='exchange'){
  const novgorod=[31.28,58.52],khaganate=[47.73,48.25];
  tradeArrow(novgorod,khaganate,-102,C.teal,'Slaves & furs',-1);
  // Keep the label north of Bolgar.
  tradeArrow(khaganate,novgorod,-102,C.gold,'Silver Coins',1,false,.62);
 }
}
function drawCurve(c,color,width,alpha,seed,animated=true){b.save();b.setTransform(1,0,0,1,0,0);b.beginPath();b.moveTo(...c.u);b.quadraticCurveTo(...c.mid,...c.v);b.strokeStyle=color;b.lineWidth=width;b.globalAlpha=alpha;b.stroke();b.restore();if(animated)particles.push({curve:c,color,seed,speed:.03+((seed*13)%7)/300,r:Math.min(2.4,1+width*.3)})}
function observedLinks(){
  // Complete positive endpoint pairs pooled over all eligible TPQ 800–999.
  // Count-weighted TPQ sets a continuous color; no selected-year or top-N filter.
  const [early,late]=M.meta.mintLinksPooled.colorDomain;
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  M.mintLinksPooled.forEach((f,i)=>{
   const color=mix(C.blue,C.gold,(f.meanTpq-early)/(late-early)),c=curve(f.from,f.to,Math.min(45,8+i%35));
   // All 4,610 curves remain visible. Avoid thousands of moving particles;
   // low opacity lets overlapping connections accumulate into a readable field.
   drawCurve(c,color,Math.min(1.55,.32+Math.log1p(f.count)*.15),.035+Math.min(.12,Math.log1p(f.count)*.018),i,false);
   const mid=quadratic(c,.5);
   hit.push({kind:'circle',x:mid[0],y:mid[1],r:7,html:`<b>${escape(f.mint)} → ${escape(f.find)}</b>${f.count.toLocaleString()} recorded coins${f.hoards>1?' · '+f.hoards+' find records at this endpoint':''}<br><small>Coin-weighted hoard TPQ: ${f.meanTpq.toFixed(1)} · range ${f.minTpq}–${f.maxTpq}<br>TPQ is earliest possible deposition. Observed endpoints.</small>`});
  });
}
function hoards(){const hist=state.id===6,all=state.id===8;const hs=M.hoards.filter(h=>all?h.rfSample:h.tpq>=state.year&&h.tpq<state.year+25);hs.forEach(h=>{const val=state.selected==='young40'?h.young40:h.young20;const r=hist?5.5:Math.max(2.8,Math.min(18,Math.sqrt(h.coins)*.28));const col=hist||state.selected?.startsWith('young')?(val==null?'#687c85':mix('#326b73',C.gold,val)):C.gold;dot([h.lon,h.lat],r,col,.78);tipCircle([h.lon,h.lat],r,`<b>${h.name}</b>${h.coins.toLocaleString()} coins · TPQ ${h.tpq}<br><small>${val==null?'Young share unavailable':(val*100).toFixed(1)+'% younger than '+(state.selected==='young40'?'40':'20')+' years'}</small>`)});}
function regions(kind){const fs=kind==='structural'?M.structuralRegions.features:M.rfRegions.features,ps=kind==='structural'?paths.structural:paths.rf;setTransform();fs.forEach((f,i)=>{const q=f.properties;let v=null,color='#294551',alpha=.35;
 if(kind==='exposure'){v=q.silverAccess[String(state.year)]??q.silverAccess['950'];color=mix('#183b47',C.gold,(v||0)/.06);alpha=.78}
 if(kind==='counts'){const row=M.rfPanel.find(d=>d.regionId===q.id&&d.year===state.year);v=row?.hoards||0;color=mix('#203d48',C.gold,Math.log1p(v)/Math.log1p(75));alpha=.68}
 if(kind==='structural'){v=M.regionalTraffic.find(d=>d.region===q.name&&d.year===state.year)?.value;alpha=state.id===17?.60:.22;color=state.id===17?(v==null?'#414354':mix('#1e4048',C.gold,v/2)):'#44626a'}
 fill(ps[i],color,alpha);line(ps[i],kind==='structural'?C.teal:'#9aadb6',.8,.5);if(q.state&&kind!=='structural')line(ps[i],C.gold,1.5,.8);
 tipPath(ps[i],`<b>${names[q.name]||q.name}</b>${kind==='exposure'?'Silver market access: '+(v??0).toFixed(4):kind==='counts'?v+' hoards · '+state.year+'–'+(state.year+24):v!=null?'Estimated traffic: '+v.toFixed(3)+'<br><small>Normalized model units</small>':(state.id===17?'Traffic unavailable':'Structural region')}`);
 });}
function mintOrigins(){M.mintOrigins.forEach(m=>{let v=state.mode==='before'?m.pre875:m.post875;if(!v)return;const share=state.mode==='before'?m.preShare:m.postShare;const r=Math.sqrt(share||0)*85;dot([m.lon,m.lat],r,state.mode==='before'?C.blue:C.gold,.62,true);tipCircle([m.lon,m.lat],r,`<b>${m.name}</b>${Math.round(v).toLocaleString()} coins<br><small>Minted ${state.mode==='before'?'800–874':'875–999'}, observed in the finds</small>`)});for(const[x,y,t]of[[44.36,33.31,'Baghdad'],[66.98,39.65,'Samarkand'],[69.24,41.3,'Tashkent']])label(t,[x,y],{dy:-16,color:C.ink,size:17,align:'center'});}
function contextualArrow(curves,color,dash=[]){
 // Fixed-width historical orientation only: no estimated volume, nodes, or halo.
 if(!curves.length)return;
 b.save();b.setTransform(1,0,0,1,0,0);b.beginPath();b.moveTo(...curves[0].u);curves.forEach(c=>b.quadraticCurveTo(...c.mid,...c.v));b.strokeStyle=color;b.lineWidth=1.8;b.globalAlpha=.9;b.setLineDash(dash);b.stroke();b.setLineDash([]);
 const last=curves[curves.length-1],q=last.v,p=last.mid,angle=Math.atan2(q[1]-p[1],q[0]-p[0]);b.translate(...q);b.rotate(angle);b.beginPath();b.moveTo(0,0);b.lineTo(-12,-5);b.lineTo(-12,5);b.closePath();b.fillStyle=color;b.fill();b.restore();
}
function mintOriginArrows(){
 if(state.mode==='before'){
  // Khazaria waypoint: lower-Volga endpoint of data/raw/geospatial/routes-v4.geojson,
  // FID71, Khazar=1. Baghdad and Novgorod use this atlas's existing city coordinates.
  // Near-straight legs pass through the waypoint, with only a 5px control bend.
  // This is a schematic corridor, not the digitized river or a fitted travel route.
  const khazaria=[47.73250364462757,45.69719102204806];
  contextualArrow([curve([44.36,33.31],khazaria,5),curve(khazaria,[31.28,58.52],5)],C.blue);
 }else if(state.mode==='after'){
  // Same Khwarazm display anchor as scene15. Endpoints here follow the existing
  // Bolgar/Gniezno capital labels, not structural-region centroids or mint records.
  const bolgar=[49.05,54.97];
  contextualArrow([curve([60,42],bolgar,36)],C.gold);
  contextualArrow([curve(bolgar,[17.598,52.538],-75)],C.gold,[7,5]);
 }
}
function silverAccess(){regions('exposure');routes();stateLocations();}
function modelSeaLabels(){M.nodes.filter(n=>n.kind==='gateway'&&n.name.endsWith('Sea')).forEach(n=>label(names[n.name]||n.name,[n.lon,n.lat],{align:'center',dy:-17,color:C.gold,size:19}));}
function modelNodes({markers=true,labels=true}={}){M.nodes.forEach(source=>{const n=modelNode(source.name);let r=n.kind==='gateway'?8:4;if(markers){dot([n.lon,n.lat],r,n.kind==='gateway'?C.gold:C.teal,.9);const anchor=n.name==='CentralAsia'&&state.id===15?'<br><small>Schematic gateway anchor near Khwarazm (Choresmia).</small>':'';tipCircle([n.lon,n.lat],r,`<b>${names[n.name]||n.name}</b>${n.kind==='gateway'?'Peripheral minting region':'Interior region'}${anchor}`)}if(labels){if(n.kind==='gateway'&&!n.name.endsWith('Sea'))label(names[n.name]||n.name,[n.lon,n.lat],{align:'center',dy:-17,color:C.gold,size:19});if(n.name==='CentralAsia'&&state.id===15)label('Khwarazm (Choresmia)',[n.lon,n.lat],{align:'center',dy:25,color:C.muted,size:13});if(n.name==='Volga/Bolgar')label('Volga / Bolgar',[n.lon,n.lat],{dx:12,dy:-10,color:C.ink,size:17})}});}
function modelFlows(){
 const emphasized=f=>f.from==='CentralAsia'&&f.to==='Volga/Bolgar';
 // Keep this actual positive estimate even below the general display cutoff.
 // At 940 it is 0.0118498013415; it is not the largest destination-specific flow.
 const flows=M.estimatedFlows.filter(f=>f.year===state.year&&f.value>0&&(f.value>.035||emphasized(f))).sort((a,z)=>Number(emphasized(a))-Number(emphasized(z)));
 flows.forEach((f,i)=>{const a=modelNode(f.from),z=modelNode(f.to);if(!a||!z)return;const highlight=emphasized(f),c=curve([a.lon,a.lat],[z.lon,z.lat],highlight?36:26+i%25),color=palette[f.from]||C.gold,width=Math.max(.8,Math.sqrt(f.value)*4);
  if(highlight)drawCurve(c,color,width+4,.14,i,false);
  drawCurve(c,color,width,highlight?1:.45,i);
  const q=c.v,p=c.mid,angle=Math.atan2(q[1]-p[1],q[0]-p[0]),head=highlight?12:8;
  b.save();b.setTransform(1,0,0,1,0,0);b.translate(...q);b.rotate(angle);b.beginPath();b.moveTo(0,0);b.lineTo(-head,-head*.44);b.lineTo(-head,head*.44);b.closePath();b.fillStyle=color;b.globalAlpha=highlight?1:.8;b.fill();b.restore();
  if(highlight){const mid=quadratic(c,.55);hit.push({kind:'circle',x:mid[0],y:mid[1],r:24,html:`<b>Central Asia → Volga / Bolgar</b>Estimated monetary flow: ${f.value.toFixed(5)}<br><small>Normalized model units · ${f.year}–${f.year+19}<br>Schematic interregional connection.</small>`})}
 });
}
function illustrativePolandLink(){
 // The fitted transfer matrix has zero direct Bolgar-to-Poland entries.
 // This dashed overview connection carries no coefficient or flow-width encoding.
 const a=modelNode('Volga/Bolgar'),z=modelNode('Upper Vistula and Oder');if(!a||!z)return;
 const c=curve([a.lon,a.lat],[z.lon,z.lat],-75),color=C.gold;
 b.save();b.setTransform(1,0,0,1,0,0);b.beginPath();b.moveTo(...c.u);b.quadraticCurveTo(...c.mid,...c.v);b.strokeStyle=color;b.lineWidth=1.8;b.globalAlpha=.9;b.setLineDash([7,5]);b.stroke();b.setLineDash([]);
 const q=c.v,p=c.mid,angle=Math.atan2(q[1]-p[1],q[0]-p[0]);b.translate(...q);b.rotate(angle);b.beginPath();b.moveTo(0,0);b.lineTo(-12,-5);b.lineTo(-12,5);b.closePath();b.fillStyle=color;b.fill();b.restore();
 const mid=quadratic(c,.53);
 label('Poland',[z.lon,z.lat],{align:'right',dx:-12,dy:21,color:C.ink,size:17});
 hit.push({kind:'circle',x:mid[0],y:mid[1],r:32,html:'<b>Bolgar → Poland · schematic</b>Illustrative onward corridor on the implementation overview.<br><small>Constant-width dashed curve. Direct fitted Bolgar-to-Poland transfer: 0.</small>'});
}
function mintMass(){M.mintOutput.filter(f=>f.year===state.year).forEach(f=>{let n=nodeByName[f.region];if(!n)return;const r=Math.sqrt(f.value)*34,col=palette[f.region]||C.gold;dot([n.lon,n.lat],r,col,.4,true);dot([n.lon,n.lat],3,col);label(names[f.region]||f.region,[n.lon,n.lat],{size:18,dy:-r-13,align:'center',color:col});tipCircle([n.lon,n.lat],r,`<b>${names[f.region]||f.region}</b>${f.value.toFixed(3)} normalized mint mass<br><small>${state.year}–${state.year+19}</small>`)});}
function riverTraffic(){regions('structural');setTransform();M.routes.features.forEach((f,i)=>{let name=f.properties.region||f.properties.structuralRegion;const value=M.regionalTraffic.find(d=>d.region===name&&d.year===state.year)?.value;line(paths.routes[i],value==null?'#5c7380':C.teal,value==null?.8:Math.max(.6,Math.sqrt(value)*4),value==null?.3:f.properties.land?.2:.75,f.properties.land?[3,4]:[])});}
function territoryBase(){setTransform();fill(paths.landGrid,C.land);line(paths.landGrid,C.coast,1,.55);
 const counterfactual=state.id===23;
 label('BALTIC SEA',counterfactual?[171,587]:[340,595],{size:23,italic:true,align:'center',color:counterfactual?'#8cabb8cd':'#7d9ba880'});
}
function gridField(){const id=state.id,mode=state.mode;const key=id===18?(mode==='tolls'?'tolls':'netLand'):id===19?({viking:'viking',rival:'rival',defense:'defensiveRiver'}[mode]||'viking'):id===20?'localPayoff':null;
 const scenario=id===23?(scenarios[mode]||scenarios.baseline):scenarios.baseline;
 setTransform();const k=camera.k,gap=.65/k;
 T.cells.forEach(c=>{if(!c.land)return;let color='#22333d',opacity=.7;
  if(key==='netLand'){color=c.netLand>=0?mix('#263f41',C.gold,c.netLand):mix('#26323c','#76554d',-c.netLand/1.5);opacity=.82}
  if(key==='tolls'){color=c.tolls>0?mix('#285458',C.gold,c.tolls/7):'#20323b';opacity=c.tolls>0?.88:.55}
  if(key==='viking'||key==='rival'){const val=Math.min(1,Math.log1p(-c[key])/Math.log1p(key==='viking'?4:150));color=mix('#233c45',C.coral,val);opacity=.85}
  if(key==='defensiveRiver'){color=c.defensiveRiver?'#477f83':'#25363f';opacity=.72}
  if(key==='localPayoff'){color=c.localPayoff>=0?mix('#2f4f4e',C.gold,c.localPayoff/6):mix('#28333f','#875c56',Math.min(1,Math.log1p(-c.localPayoff)/4));opacity=.84}
  if(!key){const inside=id===11?c.observed:scenario.has(c.id);color=inside?'#ab8954':'#263941';opacity=inside?.7:.36;
  }
  b.globalAlpha=opacity;b.fillStyle=color;b.fillRect(c.xy[0]-5+gap/2,-c.xy[1]-5+gap/2,10-gap,10-gap);
 });b.globalAlpha=1;
}
function gridRivers(){setTransform();
 if(state.id===23){
  b.save();b.lineCap='round';b.lineJoin='round';
  line(travelRivers,C.sea,4,.55);
  line(travelRivers,C.travel,2.25,.97);
  b.restore();
 }
 if(state.id===19&&state.mode==='defense'){T.defensiveRivers.forEach(l=>{const p=new Path2D();l.xy.forEach((q,i)=>i?p.lineTo(q[0],-q[1]):p.moveTo(q[0],-q[1]));line(p,C.teal,1.15,.63)});T.fittedFrontier.forEach(e=>{if(!e.eligible)return;const p=new Path2D();e.xy.forEach((q,i)=>i?p.lineTo(q[0],-q[1]):p.moveTo(q[0],-q[1]));line(p,C.gold,3.1,.95)});}
 const color=state.id===23?C.traffic:C.teal;
 T.rivers.forEach((r,i)=>{
  const p=new Path2D();r.xy.forEach((q,j)=>j?p.lineTo(q[0],-q[1]):p.moveTo(q[0],-q[1]));
  const width=.7+Math.sqrt(r.traffic)*3.8;
  line(p,color,width,state.id===19?.47:.83);
  if(r.xy.length>3&&i%5===0)particles.push({line:r.xy.map(point),color,seed:i,speed:.035,r:1.3,undirected:true});
 });
}
function gridBorders(){setTransform();if(state.id===23){const j=T.scenarios.findIndex(s=>s.id===state.mode);line(paths.scenarios[j<0?0:j],C.gold,2.3,.95);line(paths.observed,C.ink,1.5,.8,[5,4]);}else line(paths.observed,C.gold,2.2,.95);
 for(const p of T.places){if(!['Gniezno','Prague'].includes(p.name))continue;dot(p.xy,p.name==='Gniezno'?5.5:2.6,p.name==='Gniezno'?C.gold:C.muted);label(p.name,p.xy,{dx:11,dy:-8,color:p.name==='Gniezno'?C.ink:C.muted,size:p.name==='Gniezno'?20:16});}
 if(state.id===23){
  b.save();b.lineJoin='round';
  for(const [name,xy] of [['Narew',[529,420]],['Bug',[655,372]],['San',[660,137]]])
   label(name,xy,{size:19,italic:true,color:C.travel,align:'center'});
  label('Oder',[144,443],{size:19,italic:true,color:C.traffic,align:'center'});
  label('Vistula',[471,484],{size:19,italic:true,color:C.traffic,align:'center'});
  b.restore();
 }else{
  label('Oder',[150,345],{size:18,italic:true,color:C.teal,align:'center'});label('Vistula',[475,355],{size:18,italic:true,color:C.teal,align:'center'});
 }
 b.save();b.setTransform(1,0,0,1,0,0);const p=point([555,50]),w=100*camera.k;b.strokeStyle='#a4b9bc';b.lineWidth=1;b.beginPath();b.moveTo(p[0],p[1]);b.lineTo(p[0]+w,p[1]);b.stroke();b.fillStyle=C.muted;b.font='14px Fira';b.textAlign='center';b.fillText('100 km',p[0]+w/2,p[1]-9);b.restore();
}
function drawBase(){b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,1600,900);b.fillStyle=C.sea;b.fillRect(0,0,1600,900);hit=[];particles=[];
 // Painting, time-series charts and the standalone fit map have their own artwork.
 if([1,16,17,22].includes(state.id)||(state.id===5&&state.mode==='border')){dirty=false;return}
 if(camera.grid){territoryBase();gridField();gridRivers();gridBorders();}
 else{geoBase();const id=state.id;if(![1,16].includes(id))seaLabels();
  if(id===4)historicalBorders();
  if(id===4&&state.mode!=='chiefdoms')routes(true);
  if([5,6,13].includes(id))routes();
  if(id===13)observedLinks();
  if([5,6,8].includes(id))hoards();
  if(id===7){regions(state.mode==='counts'?'counts':'plain');routes();}
  if(id===9){routes();mintOrigins();mintOriginArrows()}
  if(id===10)silverAccess();
  if(id===15){regions('structural');routes(true);modelSeaLabels();modelNodes({labels:false});modelFlows();illustrativePolandLink();modelNodes({markers:false});}
  if(id===16){routes();mintMass()}
  if(id===17)riverTraffic();
  if([7,8,9,10].includes(id))stateLocations();
  if([4,5,6,7,15,17].includes(id))placeLabels();
  if(id===4){historicalExchange();historicalLabels();}
 }b.setTransform(1,0,0,1,0,0);dirty=false;
}
function animation(t){requestAnimationFrame(animation);if(t-last<32)return;last=t;
 const progress=clamp((t-transitionStart)/1000),e=1-(1-progress)**3;
 if(oldCamera&&progress<1&&oldCamera.grid===target.grid){camera={k:oldCamera.k+(target.k-oldCamera.k)*e,x:oldCamera.x+(target.x-oldCamera.x)*e,y:oldCamera.y+(target.y-oldCamera.y)*e,grid:target.grid};dirty=true}else if(camera!==target){camera=target;dirty=true;oldCamera=null}
 if(dirty)drawBase();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,1600,900);ctx.drawImage(base,0,0);
 if(previous&&progress<1){ctx.globalAlpha=1-e;ctx.drawImage(previous,0,0);ctx.globalAlpha=1}else previous=null;
 if(!state.paused&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const sec=t/1000;particles.forEach(p=>{const u=(sec*p.speed+p.seed*.173)%1;let q;if(p.curve)q=quadratic(p.curve,u);else if(p.line){const bidirectional=(p.seed%2?1-u:u);const pos=bidirectional*(p.line.length-1),j=Math.floor(pos),a=p.line[j],z=p.line[Math.min(j+1,p.line.length-1)];q=[a[0]+(z[0]-a[0])*(pos-j),a[1]+(z[1]-a[1])*(pos-j)]}if(!q)return;ctx.beginPath();ctx.arc(q[0],q[1],p.r,0,Math.PI*2);ctx.fillStyle=p.color;ctx.globalAlpha=.5+Math.sin(u*Math.PI)*.4;ctx.shadowColor=p.color;ctx.shadowBlur=8;ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1;});}
}
function update(s){const old=state;state={...state,...s};target=targetFor(state);if(!camera)camera=target;else if(old.id!==state.id||old.mode!==state.mode||old.year!==state.year){if(camera.grid!==target.grid||old.id===state.id){previous=document.createElement('canvas');previous.width=1600;previous.height=900;previous.getContext('2d').drawImage(canvas,0,0);if(camera.grid!==target.grid)camera=target}oldCamera={...camera};transitionStart=state.paused?0:performance.now();}if([16,17,22].includes(state.id))previous=null;dirty=true;}
function hitAt(x,y){if(camera.grid&&x>650&&y>150&&y<770){const wx=(x-camera.x)/camera.k,wy=-(y-camera.y)/camera.k;let col=Math.floor(wx/10),row=Math.floor(wy/10);let c=T.cells.find(c=>c.col===col&&c.row===row);if(c&&c.land){const value=state.id===19?(state.mode==='rival'?`Bohemian cost ${(-c.rival).toFixed(2)}`:state.mode==='defense'?`${c.defensiveRiver?'River cell':'Land cell'}`:`Viking cost ${(-c.viking).toFixed(2)}`):state.mode==='tolls'?`Toll revenue ${c.tolls.toFixed(2)}`:state.id===20?`Local payoff ${c.localPayoff.toFixed(2)}`:`Net land revenue ${c.netLand.toFixed(2)}`;return`<b>${c.capital?'Gniezno · capital':'10 × 10 km cell'}</b>${value}<br><small>${c.tCapital.toFixed(1)} return-travel days from Gniezno<br>${c.observed?'Inside':'Outside'} reconstructed state</small>`}}
 const q=[(x-camera.x)/camera.k,(y-camera.y)/camera.k];for(let i=hit.length-1;i>=0;i--){const h=hit[i];if(h.kind==='circle'&&Math.hypot(x-h.x,y-h.y)<h.r)return h.html;if(h.kind==='path'&&ctx.isPointInPath(h.path,q[0],q[1]))return h.html}return null}
 window.Atlas={update,hitAt,names,palette,colors:C};update(state);if(!new URLSearchParams(location.search).has('presenter'))requestAnimationFrame(animation);
})();
