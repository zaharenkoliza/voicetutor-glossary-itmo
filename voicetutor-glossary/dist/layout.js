"use strict";

const glyphs = {
  book: '<path d="M3 4.5c3-.9 6.1-.6 9 1.1 2.9-1.7 6-2 9-1.1v14.7c-3-.8-6-.5-9 1.2-3-1.7-6-2-9-1.2zM12 5.6v14.8"/>',
  map: '<rect x="9" y="3" width="6" height="5" rx="1.5"/><rect x="2.5" y="16" width="6" height="5" rx="1.5"/><rect x="15.5" y="16" width="6" height="5" rx="1.5"/><path d="M12 8v4M5.5 16v-4h13v4"/>',
  library: '<path d="M4 4v16M8 4v16M12 4v16M15 5l4-1 3 15-4 1z"/>',
  braces: '<path d="M9 3H7c-1.2 0-2 1-2 2.5V9c0 1.6-.7 2.6-2 3 1.3.4 2 1.4 2 3v3.5C5 20 5.8 21 7 21h2M15 3h2c1.2 0 2 1 2 2.5V9c0 1.6.7 2.6 2 3-1.3.4-2 1.4-2 3v3.5c0 1.5-.8 2.5-2 2.5h-2"/>',
  github: '<path d="M9 21v-3.3c-3.1.7-3.9-1.4-3.9-1.4-.5-1.2-1.2-1.5-1.2-1.5m11.1 6.2v-3.9c0-1 .4-1.5.8-1.9 2.7-.3 5.4-1.2 5.4-6a4.8 4.8 0 0 0-1.2-3.3c.1-.3.5-1.6-.1-3.2 0 0-1-.3-3.4 1.3a11.8 11.8 0 0 0-6.3 0C7.8 2.4 6.8 2.7 6.8 2.7c-.6 1.6-.2 2.9-.1 3.2a4.8 4.8 0 0 0-1.2 3.3c0 4.8 2.7 5.7 5.4 6-.4.4-.7.9-.8 1.6"/>',
  external: '<path d="M7 17 18 6M8 6h10v10"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 4.8 4.8"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  next: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  up: '<path d="m8 16 9-9M8 7h9v9"/>',
  mic: '<rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 10.5v1a7 7 0 0 0 14 0v-1M12 19v3m-3 0h6"/>',
  chat: '<path d="M4 4h16v13H9l-5 4z"/><path d="M8 9h8m-8 4h5"/>',
  pulse: '<path d="M2 12h4l3-7 5 15 3-9 2 1h3"/>',
  design: '<path d="M3 6h5c4 0 4 12 8 12h4m-3-3 3 3-3 3M3 18h4c1.5 0 2.7-1.9 4-4.6M13.5 9c1-1.8 1.8-3 3.5-3h3m-3-3 3 3-3 3"/>',
  data: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6M4 11.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  bulb: '<path d="M9 18c0-2-1-2.8-2.1-4a6.8 6.8 0 1 1 10.2 0C16 15.2 15 16 15 18zM9.5 21h5"/>',
  link: '<path d="m10 13.5 4-4M8.5 15l-1 1a3.4 3.4 0 1 1-4.8-4.8l4.2-4.1a3.3 3.3 0 0 1 4.7 0m.8 9.8a3.4 3.4 0 0 0 4.7 0l4.2-4.1a3.4 3.4 0 0 0-4.8-4.8l-1 1"/>',
  filter: '<path d="M3 7h10m4 0h4M3 17h4m4 0h10"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};

function icon(name) {
  return '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + glyphs[name] + '</svg>';
}

document.querySelectorAll("[data-icon]").forEach(slot => slot.outerHTML = icon(slot.dataset.icon));
if (document.body.dataset.view) {
  document.querySelector('[data-nav="' + document.body.dataset.view + '"]').setAttribute("aria-current", "page");
}

// A still, decorative signal. It has no time or amplitude scale.
function drawSignal(canvas) {
  const box = canvas.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(box.width * density);
  canvas.height = Math.round(box.height * density);
  const c = canvas.getContext("2d");
  if (!c) return;
  c.scale(density, density);
  const w = box.width, h = box.height, mid = h * 0.53;
  const color = c.createLinearGradient(0, 0, w, h * 0.24);
  color.addColorStop(0, "rgba(102,90,246,0)");
  color.addColorStop(0.13, "#7163ef");
  color.addColorStop(0.42, "#a17bff");
  color.addColorStop(0.62, "#d2a0ff");
  color.addColorStop(0.78, "#a2a3ff");
  color.addColorStop(1, "rgba(124,182,255,0)");
  const glow = c.createRadialGradient(w * .54, mid, 0, w * .54, mid, w * .48);
  glow.addColorStop(0, "rgba(127,75,239,.16)");
  glow.addColorStop(1, "rgba(106,58,218,0)");
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(182,168,250,.22)";
  for (let x = 12; x < w; x += 16) {
    for (let y = 10; y < h; y += 16) {
      c.globalAlpha = .8 * Math.pow(Math.sin(Math.PI * x / w), .8) * Math.sin(Math.PI * y / h);
      c.fillRect(x, y, 1, 1);
    }
  }
  c.strokeStyle = color;
  for (let strand = 0; strand < 49; strand++) {
    const t = strand / 48, phase = (t - .5) * 2.25;
    c.lineWidth = strand % 8 === 0 ? 1.35 : .82;
    c.globalAlpha = strand % 8 === 0 ? .9 : .57;
    c.beginPath();
    for (let step = 0; step <= 320; step++) {
      const u = step / 320;
      const envelope = Math.pow(Math.sin(Math.PI * u), 1.2);
      const body = .90 * Math.sin(2 * Math.PI * u * 1.48 - 1.38 + phase * .84);
      const fold = .44 * Math.sin(2 * Math.PI * u * 2.95 + .55 - phase * 1.02);
      const y = mid + h * .30 * envelope * (body + fold) + Math.sin(phase * 2.1 + u * 7) * envelope * h * .07;
      if (step === 0) c.moveTo(u * w, y); else c.lineTo(u * w, y);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}

const signalCanvas = document.getElementById("signal-art");
if (signalCanvas) {
  drawSignal(signalCanvas);
  new ResizeObserver(() => drawSignal(signalCanvas)).observe(signalCanvas);
}

