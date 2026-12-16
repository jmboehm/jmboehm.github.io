/* Compact fit comparison for the single parameter-and-fit slide.
   Uses the existing audited EPSG:2180 local-kilometre geometry and cell masks.
   Rivers are geographic context only: no flow direction or quantitative width.
   No parameters, masks, or geography are estimated or interpolated here. */
(() => {
  'use strict';
  const T = window.TERRITORY_DATA;
  if (!T) throw new Error('FitSummary requires TERRITORY_DATA.');
  // The draft's green / blue / magenta classes, adapted for the dark slide.
  const C = {sea:'#080f18', land:'#12212b', outside:'#20313d', both:'#376a4e',
    observed:'#50d9ff', predicted:'#ff89ce', gold:'#e5ba76', river:'#83c7c5',
    ink:'#f2efe4', muted:'#b0c2cd'};
  const W = 740, H = 650, box = [18, 52, 704, 480];
  const cells = T.cells.filter(c => c.land);
  const half = T.grid.cellKm / 2;
  // Match the complete study area used by the counterfactual-border maps.
  const bounds = [0, 0, 730, 620];
  const k = Math.min(box[2] / (bounds[2] - bounds[0]), box[3] / (bounds[3] - bounds[1]));
  const x0 = box[0] + (box[2] - (bounds[2] - bounds[0]) * k) / 2 - bounds[0] * k;
  const y0 = box[1] + (box[3] - (bounds[3] - bounds[1]) * k) / 2 + bounds[3] * k;
  const point = p => [p[0] * k + x0, -p[1] * k + y0];
  const number = n => Number(n.toFixed(3));
  const pathLine = (a, close=false) => a.map((p,i) => {
    const q=point(p); return `${i?'L':'M'}${number(q[0])},${number(q[1])}`;
  }).join(' ') + (close?'Z':'');
  function path(g) {
    if (!g) return '';
    if (g.type === 'Polygon') return g.coordinates.map(a=>pathLine(a,true)).join(' ');
    if (g.type === 'MultiPolygon') return g.coordinates.flatMap(a=>a.map(r=>pathLine(r,true))).join(' ');
    if (g.type === 'LineString') return pathLine(g.coordinates);
    if (g.type === 'MultiLineString') return g.coordinates.map(a=>pathLine(a)).join(' ');
    if (g.type === 'GeometryCollection') return g.geometries.map(path).join(' ');
    return '';
  }
  const stats = {
    land: cells.length,
    both: cells.filter(c=>c.observed && c.predicted).length,
    outside: cells.filter(c=>!c.observed && !c.predicted).length,
    observedOnly: cells.filter(c=>c.observed && !c.predicted).length,
    predictedOnly: cells.filter(c=>!c.observed && c.predicted).length
  };
  stats.errors = stats.observedOnly + stats.predictedOnly;
  stats.iou = stats.both / (stats.both + stats.errors);
  const text = (x,y,value,size=20,color=C.muted,anchor='start') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${value}</text>`;
  function render() {
    let svg=`<svg class="fit-summary-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" role="img" aria-labelledby="fit-summary-title fit-summary-description" style="display:block;font-family:Fira,Arial,sans-serif"><title id="fit-summary-title">Observed and fitted Piast territory</title><desc id="fit-summary-description">The model correctly places ${stats.both} cells inside the state (green) and ${stats.outside.toLocaleString('en')} outside (slate). The ${stats.errors} errors along the frontier comprise ${stats.observedOnly} observed-only cells (blue) and ${stats.predictedOnly} fitted-only cells (magenta). Each cell measures 10 by 10 km. North is up.</desc><defs><clipPath id="fit-summary-clip"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"/></clipPath></defs>`;
    svg+=text(number(x0),34,'Observed and fitted territory',23,C.ink);
    svg+=text(number(W-x0),34,'10 × 10 km cells',18,C.muted,'end');
    svg+=`<g clip-path="url(#fit-summary-clip)"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="${C.sea}"/><path d="${path(T.landOutline)}" fill="${C.land}" fill-rule="evenodd"/>`;
    // Paint discrepancies over the rivers, at their exact grid locations.
    // A narrow dark seam keeps adjacent errors countable without border lines.
    let errors='';
    const side=number(T.grid.cellKm*k);
    for (const c of cells) {
      const p=point([c.xy[0]-half,c.xy[1]+half]);
      const fill=c.observed?(c.predicted?C.both:C.observed):(c.predicted?C.predicted:C.outside);
      const rect=`<rect x="${number(p[0])}" y="${number(p[1])}" width="${side}" height="${side}" fill="${fill}"`;
      if(c.observed!==c.predicted) errors+=rect+'/>';
      else svg+=rect+` stroke="${C.land}" stroke-width="${c.observed ? .45 : .28}"/>`;
    }
    for (const r of T.rivers) svg+=`<path d="${pathLine(r.xy)}" fill="none" stroke="${C.river}" stroke-width="1.25" opacity=".6"/>`;
    svg+=`<g class="fit-errors" stroke="${C.sea}" stroke-width=".8">${errors}</g>`;
    for (const place of T.places.filter(p=>['Gniezno','Prague'].includes(p.name))) {
      const p=point(place.xy),capital=place.name==='Gniezno';
      svg+=`<circle cx="${number(p[0])}" cy="${number(p[1])}" r="${capital?4.5:2.6}" fill="${capital?C.gold:C.muted}" stroke="${C.sea}" stroke-width="1.5"/>`;
      svg+=`<text x="${number(p[0]+(capital?0:10))}" y="${number(p[1]+(capital?27:-10))}" text-anchor="${capital?'middle':'start'}" font-size="${capital?20:17}" fill="${capital?C.ink:C.muted}" stroke="${C.sea}" stroke-width="4" paint-order="stroke">${place.name}</text>`;
    }
    for(const [name,xy,color] of [['BALTIC SEA',[171,587],C.muted],['Oder',[144,447],C.river],['Vistula',[438,482],C.river]]){const p=point(xy);svg+=`<text x="${number(p[0])}" y="${number(p[1])}" font-size="17" fill="${color}" text-anchor="middle" stroke="${C.sea}" stroke-width="4" paint-order="stroke">${name}</text>`;}
    svg+='</g>';
    const scaleX=point([600,25])[0], scaleY=box[1]+box[3]-18;
    svg+=`<path d="M${number(scaleX)},${scaleY-4}v4h${number(100*k)}v-4" fill="none" stroke="${C.ink}" stroke-width="1.3"/>`;
    svg+=text(number(scaleX+50*k),scaleY-10,'100 km',16,C.ink,'middle');
    const swatch=(x,y,fill,label)=>`<rect x="${x}" y="${y-15}" width="17" height="17" fill="${fill}"/>`+text(x+26,y,label,19,C.ink);
    svg+=text(62,563,'Correctly classified',19)+swatch(269,563,C.both,`Inside (${stats.both})`)+swatch(491,563,C.outside,`Outside (${stats.outside.toLocaleString('en')})`);
    svg+=text(62,595,'Misclassified',19)+swatch(269,595,C.observed,`Observed only (${stats.observedOnly})`)+swatch(491,595,C.predicted,`Fitted only (${stats.predictedOnly})`);
    svg+='<path d="M62,611H678" stroke="#ffffff27"/>';
    svg+=text(62,638,`${stats.errors} of ${stats.land.toLocaleString('en')} cells misclassified (${(100*stats.errors/stats.land).toFixed(2)}%)`,20,C.ink);
    svg+=text(678,638,`Intersection-over-union ${stats.iou.toFixed(3)}`,19,C.muted,'end');
    return svg+'</svg>';
  }
  window.FitSummary={render,stats,bounds,width:W,height:H};
})();
