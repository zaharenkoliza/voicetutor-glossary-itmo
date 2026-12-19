"use strict";
function graphLines(text, limit) {
  const rows = [""];
  for (const word of text.split(/\s+/)) {
    const i = rows.length - 1;
    if (rows[i] && (rows[i] + " " + word).length > limit) rows.push(word);
    else rows[i] += (rows[i] ? " " : "") + word;
  }
  return rows;
}
function graphDrawing(center, neighbors, overview, compact) {
  const key = compact ? "small" : "wide";
  const width = compact ? 352 : 940;
  let before = overview ? [] : neighbors.filter(n => !n.out);
  let after = overview ? neighbors : neighbors.filter(n => n.out);
  if (overview && !compact) {
    before = neighbors.slice(0, Math.ceil(neighbors.length / 2));
    after = neighbors.slice(before.length);
  }
  const pitch = compact ? 78 : 81;
  const rows = arr => compact ? Math.ceil(arr.length / 2) : arr.length;
  const height = compact ? (rows(before) + rows(after)) * pitch + 112 : Math.max(224, Math.max(before.length, after.length) * pitch + 32);
  const cx = width / 2, cy = compact ? rows(before) * pitch + 53 : height / 2;
  const w = compact ? 152 : 242, nodeH = compact ? 55 : 53;
  const centerW = compact ? 192 : 234, centerH = 64;
  let paths = "", cards = "";
  function node(item, x, y, nodeW, h, main = false) {
    const lineLimit = compact ? main ? 22 : 17 : 25;
    const label = graphLines(item.title, lineLimit);
    const lineHeight = compact ? 13 : 16;
    const spans = label.map((line, i) => `<tspan x="${x}" y="${y + 4 + (i-(label.length-1)/2)*lineHeight}" ${line.length > lineLimit ? `textLength="${nodeW-20}" lengthAdjust="spacingAndGlyphs"` : ""}>${esc(line)}</tspan>`).join("");
    const color = item.color || "#bb9fff";
    const inside = `<title>${esc(item.tip || item.title)}</title>
      <rect x="${x-nodeW/2}" y="${y-h/2}" width="${nodeW}" height="${h}" rx="${compact ? 11 : 13}" fill="${main ? `url(#center-${key})` : "#1b1b32"}" stroke="${main ? "#b599fc" : color}" stroke-width="${main ? "1.5" : "1"}"/>
      <text fill="${main ? "#ffffff" : "#edeaf7"}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="${main ? 650 : 540}" font-size="${compact ? main ? 13 : 11.6 : main ? 16 : 14}">${spans}</text>`;
    return item.href ? `<a href="${item.href}" aria-label="${esc(item.title)}">${inside}</a>` : `<g>${inside}</g>`;
  }
  function connect(items, side) {
    items.forEach((item, index) => {
      let x, y, from, to, p1, p2;
      if (compact) {
        const lastAlone = items.length % 2 && index === items.length - 1;
        x = lastAlone ? cx : index % 2 ? 262 : 90;
        y = side < 0 ? 35 + Math.floor(index / 2)*pitch : cy + pitch + Math.floor(index / 2)*pitch;
        from = [cx, cy + side * centerH/2]; to = [x, y - side * nodeH/2];
        const bend = (from[1] + to[1])/2;
        p1 = [cx, bend]; p2 = [x, bend];
        // Route distant rows along the outside edge so connectors stay clear of nearer cards.
        if (Math.abs(to[1]-from[1]) > pitch) {
          const rail = x < cx ? 7 : width - 7;
          const sign = Math.sign(to[1]-from[1]);
          const start = [cx + (x < cx ? -36 : 36), from[1]];
          const end = [x + (x < cx ? -w/2 : w/2), y];
          const near = start[1] + sign*13;
          const points = [start,[start[0],near],[rail,near],[rail,y],end];
          if (!item.out) points.reverse();
          paths += `<path d="M${points.map(pt => pt.join(",")).join(" L")}" marker-end="url(#arrow-${key})"/>`;
          cards += node(item,x,y,w,nodeH);
          return;
        }
      } else {
        x = side < 0 ? 151 : width - 151; y = cy + (index-(items.length-1)/2)*pitch;
        from = [cx + side*centerW/2, cy]; to = [x - side*w/2, y];
        const bend = (from[0]+to[0])/2;
        p1 = [bend, cy]; p2 = [bend, y];
      }
      if (!item.out) { [from,to] = [to,from]; [p1,p2] = [p2,p1]; }
      paths += `<path d="M${from} C${p1} ${p2} ${to}" marker-end="url(#arrow-${key})"/>`;
      cards += node(item,x,y,w,nodeH);
    });
  }
  connect(before, -1); connect(after, 1);
  return `<svg class="graph-${key}" role="group" aria-label="${overview ? "Пять разделов глоссария" : "Направленные связи выбранного термина"}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="center-${key}" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#714bc1"/><stop offset="1" stop-color="#493372"/></linearGradient>
      <marker id="arrow-${key}" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="7" refY="4" orient="auto"><path d="M.6.7 7 4 .6 7.3" fill="none" stroke="#ab95e6" stroke-width="1.45" stroke-linejoin="round"/></marker></defs>
    <g fill="none" stroke="#8f79c4" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
    ${cards}${node(center,cx,cy,centerW,centerH,true)}</svg>`;
}
function graphMarkup(center, neighbors, overview) {
  return `<figure class="graph-figure"><div class="graph-box">${graphDrawing(center,neighbors,overview,false)}${graphDrawing(center,neighbors,overview,true)}</div>
    <figcaption>${overview ? "Нажмите на узел, чтобы открыть его раздел." : "Стрелка показывает направление связи. Нажмите на соседний узел, чтобы открыть его карту."}</figcaption></figure>`;
}
