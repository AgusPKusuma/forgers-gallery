// Procedural room painter. One function draws a room into a rectangle;
// the right-hand panel calls it with variant=1, which applies the seven
// betrayals from rooms.js. Everything is canvas paths — no images, so
// the game runs offline from a folder.

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); if (fill) c.fill(); }
function line(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }

// ---------- small object painters (the things that move) ----------
// Each takes (ctx, x, y, s, pal, mode) where mode is '' for the honest
// panel or the betrayal kind on the right panel. Painters must change
// enough pixels for every kind they can receive.
const OBJECTS = {
  clock(c, x, y, s, p, m) {
    c.fillStyle = p[3]; circ(c, x, y, s, true);
    c.fillStyle = '#fdf6e3'; circ(c, x, y, s * 0.82, true);
    c.strokeStyle = '#333'; c.lineWidth = Math.max(2, s * 0.09); c.lineCap = 'round';
    const ticks = m === 'count' ? 13 : 12;
    for (let i = 0; i < ticks; i++) {
      const a = i / ticks * Math.PI * 2;
      line(c, x + Math.cos(a) * s * 0.66, y + Math.sin(a) * s * 0.66,
              x + Math.cos(a) * s * 0.78, y + Math.sin(a) * s * 0.78);
    }
    if (m === 'stripe') { c.strokeStyle = p[4]; c.lineWidth = s * 0.16;
      c.beginPath(); c.arc(x, y, s * 0.55, 0, 7); c.stroke(); }
    const ha = m === 'turned' ? -0.4 : -2.2, ma = m === 'turned' ? 2.6 : 0.5; // 3:00 vs 4:25
    c.strokeStyle = '#222'; c.lineWidth = Math.max(4, s * 0.18);
    line(c, x, y, x + Math.cos(ha) * s * 0.45, y + Math.sin(ha) * s * 0.45);
    c.strokeStyle = '#c0392b'; c.lineWidth = Math.max(3, s * 0.14);
    line(c, x, y, x + Math.cos(ma) * s * 0.68, y + Math.sin(ma) * s * 0.68);
    c.fillStyle = p[4]; circ(c, x, y, s * 0.12, true);
  },
  key(c, x, y, s, p, m) {
    c.save(); c.translate(x, y); if (m === 'turned') c.scale(-1, 1);
    c.strokeStyle = m === 'color' ? '#7fb069' : '#e8c476'; c.lineWidth = s * 0.22; c.lineCap = 'round';
    c.beginPath(); c.arc(-s * 0.45, 0, s * 0.42, 0, 7); c.stroke();
    line(c, -s * 0.05, 0, s * 0.95, 0);
    line(c, s * 0.55, 0, s * 0.55, s * 0.45);
    line(c, s * 0.9, 0, s * 0.9, s * 0.6);
    if (m === 'count') { c.beginPath(); c.arc(s * 0.35, -s * 0.55, s * 0.3, 0, 7); c.stroke();
      line(c, s * 0.6, -s * 0.4, s * 1.1, s * 0.1); }
    if (m === 'stripe') { c.strokeStyle = p[4]; c.lineWidth = s * 0.18;
      line(c, s * 0.15, -s * 0.2, s * 0.15, s * 0.2); line(c, s * 0.4, -s * 0.2, s * 0.4, s * 0.2); }
    c.restore();
  },
  plant(c, x, y, s, p, m) {
    c.fillStyle = m === 'color' ? '#4361ee' : '#b5651d';
    c.beginPath(); c.moveTo(x - s * 0.55, y + s * 0.25); c.lineTo(x + s * 0.55, y + s * 0.25);
    c.lineTo(x + s * 0.4, y + s * 1.0); c.lineTo(x - s * 0.4, y + s * 1.0); c.closePath(); c.fill();
    if (m === 'stripe') { c.fillStyle = '#fdf6e3';
      c.fillRect(x - s * 0.52, y + s * 0.42, s * 1.04, s * 0.22); c.fillRect(x - s * 0.46, y + s * 0.74, s * 0.92, s * 0.22); }
    const lean = m === 'turned' ? 1 : -1, leaves = m === 'count' ? 7 : 6;
    c.strokeStyle = '#4c956c'; c.lineWidth = s * 0.13; c.lineCap = 'round';
    for (let i = 0; i < leaves; i++) {
      const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.42 + lean * 0.12;
      const ex = x + Math.cos(a) * s * 1.05, ey = y + s * 0.25 + Math.sin(a) * s * 1.05;
      c.beginPath(); c.moveTo(x, y + s * 0.25);
      c.quadraticCurveTo(x + Math.cos(a) * s * 0.5, y + s * 0.25 + Math.sin(a) * s * 0.7, ex, ey); c.stroke();
      c.fillStyle = i % 2 ? '#5da271' : '#74c69d';
      c.save(); c.translate(ex, ey); c.rotate(a + 1.2);
      c.beginPath(); c.ellipse(0, 0, s * 0.3, s * 0.14, 0, 0, 7); c.fill(); c.restore();
    }
  },
  bell(c, x, y, s, p, m) {
    c.save(); c.translate(x, y); if (m === 'turned') c.rotate(Math.PI);
    const g = c.createLinearGradient(-s, -s, s, s);
    const base = m === 'color' ? '#b3541e' : '#e8c476';
    g.addColorStop(0, '#fff3d6'); g.addColorStop(0.5, base); g.addColorStop(1, '#8a6d2f');
    c.fillStyle = g;
    c.beginPath(); c.arc(0, s * 0.15, s * 0.8, Math.PI, 0);
    c.lineTo(s * 0.95, s * 0.55); c.lineTo(-s * 0.95, s * 0.55); c.closePath(); c.fill();
    c.fillRect(-s * 1.0, s * 0.55, s * 2.0, s * 0.18);
    circ(c, 0, -s * 0.78, s * 0.2, true);
    if (m === 'stripe') { c.fillStyle = p[4]; c.fillRect(-s * 0.88, s * 0.02, s * 1.76, s * 0.34); }
    if (m === 'count') { c.strokeStyle = '#8a6d2f'; c.lineWidth = s * 0.17;
      c.beginPath(); c.arc(0, s * 0.3, s * 0.55, 0.2, Math.PI - 0.2); c.stroke();
      c.beginPath(); c.arc(0, s * 0.3, s * 0.38, 0.2, Math.PI - 0.2); c.stroke(); }
    c.restore();
  },
  picture(c, x, y, s, p, m) {
    c.fillStyle = '#8a6d2f'; rr(c, x - s, y - s * 1.15, s * 2, s * 2.3, 4); c.fill();
    c.fillStyle = m === 'color' ? '#e8c476' : '#5b7a99';
    c.fillRect(x - s * 0.82, y - s * 0.97, s * 1.64, s * 1.94);
    c.save(); c.translate(x, y); if (m === 'turned') c.scale(-1, 1);
    c.fillStyle = '#fdf6e3'; circ(c, -s * 0.35, -s * 0.5, s * 0.28, true); // moon / head
    c.fillStyle = m === 'color' ? '#7a4a21' : '#2e4a62';
    c.beginPath(); c.moveTo(-s * 0.82, s * 0.97); c.lineTo(-s * 0.1, s * 0.05);
    c.lineTo(s * 0.35, s * 0.55); c.lineTo(s * 0.82, s * 0.1); c.lineTo(s * 0.82, s * 0.97);
    c.closePath(); c.fill();
    if (m === 'stripe') { c.fillStyle = p[4];
      for (let i = 0; i < 3; i++) c.fillRect(-s * 0.82, -s * 0.2 + i * s * 0.4, s * 1.64, s * 0.16); }
    if (m === 'count') { c.fillStyle = '#fff'; circ(c, s * 0.45, -s * 0.6, s * 0.14, true); }
    c.restore();
  },
  cat(c, x, y, s, p, m) {
    const fur = m === 'color' ? '#e08a3c' : '#2b2b33';
    c.fillStyle = fur;
    c.beginPath(); c.ellipse(x, y + s * 0.35, s * 0.95, s * 0.5, 0, 0, 7); c.fill(); // body loaf
    circ(c, x - s * 0.75, y - s * 0.05, s * 0.48, true); // head
    for (const d of [-1, 1]) { // ears
      c.beginPath(); c.moveTo(x - s * 0.75 + d * s * 0.38, y - s * 0.35);
      c.lineTo(x - s * 0.75 + d * s * 0.15, y - s * 0.85);
      c.lineTo(x - s * 0.75 - d * s * 0.05, y - s * 0.4); c.closePath(); c.fill();
    }
    c.strokeStyle = fur; c.lineWidth = s * 0.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + s * 0.85, y + s * 0.45);
    c.quadraticCurveTo(x + s * 1.5, y + s * 0.2, x + s * 1.35, y - s * (m === 'turned' ? 0.15 : 0.55)); c.stroke();
    c.fillStyle = '#ffd98a'; // eyes
    circ(c, x - s * 0.9, y - s * 0.1, s * 0.09, true); circ(c, x - s * 0.6, y - s * 0.1, s * 0.09, true);
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = Math.max(2, s * 0.07);
    const whiskers = m === 'count' ? 4 : 3;
    for (let i = 0; i < whiskers; i++) {
      line(c, x - s * 1.05, y + s * 0.05 + i * s * 0.12, x - s * 1.85, y - s * 0.12 + i * s * 0.18);
      line(c, x - s * 0.45, y + s * 0.05 + i * s * 0.12, x + s * 0.35, y - s * 0.12 + i * s * 0.18);
    }
    if (m === 'count') { c.fillStyle = '#fdf6e3';
      c.beginPath(); c.ellipse(x - s * 0.55, y + s * 0.42, s * 0.34, s * 0.3, 0.4, 0, 7); c.fill(); }
    if (m === 'stripe') { c.strokeStyle = '#fdf6e3'; c.lineWidth = s * 0.14;
      for (let i = 0; i < 3; i++) line(c, x - s * 0.2 + i * s * 0.4, y - s * 0.05, x - s * 0.3 + i * s * 0.4, y + s * 0.7); }
  },
  lamp(c, x, y, s, p, m) {
    const glow = c.createRadialGradient(x, y - s * 0.3, 2, x, y - s * 0.3, s * 2.4);
    glow.addColorStop(0, 'rgba(255,217,138,.55)'); glow.addColorStop(1, 'rgba(255,217,138,0)');
    c.fillStyle = glow; circ(c, x, y - s * 0.3, s * 2.4, true);
    c.save(); c.translate(x, y); if (m === 'turned') c.rotate(0.38);
    c.fillStyle = m === 'color' ? '#4361ee' : p[4];
    c.beginPath(); c.moveTo(-s * 0.45, -s * 0.95); c.lineTo(s * 0.45, -s * 0.95);
    c.lineTo(s * 0.8, -s * 0.05); c.lineTo(-s * 0.8, -s * 0.05); c.closePath(); c.fill();
    if (m === 'stripe') { c.fillStyle = '#fdf6e3';
      c.fillRect(-s * 0.62, -s * 0.62, s * 1.24, s * 0.16); c.fillRect(-s * 0.74, -s * 0.3, s * 1.48, s * 0.16); }
    c.strokeStyle = '#3a2c1c'; c.lineWidth = s * 0.14;
    line(c, 0, -s * 0.05, 0, s * 0.85);
    c.fillStyle = '#3a2c1c'; c.fillRect(-s * 0.5, s * 0.85, s, s * 0.16);
    if (m === 'count') { c.fillStyle = '#fdf6e3'; circ(c, 0, -s * 0.5, s * 0.26, true); c.strokeStyle = '#fdf6e3'; c.lineWidth = s * 0.12; c.beginPath(); c.arc(0, -s * 0.5, s * 0.42, 0, 7); c.stroke(); }
    c.restore();
  },
  cup(c, x, y, s, p, m) {
    c.fillStyle = m === 'color' ? '#e4572e' : '#fdf6e3';
    c.beginPath(); c.moveTo(x - s * 0.7, y - s * 0.5); c.lineTo(x + s * 0.7, y - s * 0.5);
    c.lineTo(x + s * 0.52, y + s * 0.55); c.lineTo(x - s * 0.52, y + s * 0.55); c.closePath(); c.fill();
    c.strokeStyle = m === 'color' ? '#e4572e' : '#fdf6e3'; c.lineWidth = s * 0.18;
    c.beginPath(); c.arc(x + s * 0.85, y, s * 0.38, -1.2, 1.2); c.stroke();
    c.fillStyle = '#6f4e37'; c.beginPath(); c.ellipse(x, y - s * 0.5, s * 0.7, s * 0.16, 0, 0, 7); c.fill();
    if (m === 'stripe') { c.fillStyle = p[4];
      c.fillRect(x - s * 0.64, y - s * 0.15, s * 1.28, s * 0.18); c.fillRect(x - s * 0.58, y + s * 0.2, s * 1.16, s * 0.18); }
    if (m === 'count') { c.fillStyle = p[4]; circ(c, x, y + s * 0.05, s * 0.2, true); }
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = s * 0.1; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - s * 0.25, y - s * 0.85);
    c.quadraticCurveTo(x - s * 0.45, y - s * 1.15, x - s * 0.2, y - s * 1.4); c.stroke();
  },
  bottle(c, x, y, s, p, m) {
    c.fillStyle = m === 'color' ? '#9d4edd' : '#4c956c';
    rr(c, x - s * 0.45, y - s * 0.25, s * 0.9, s * 1.25, s * 0.18); c.fill();
    c.fillRect(x - s * 0.16, y - s * 0.95, s * 0.32, s * 0.75);
    c.fillStyle = '#c9a35c'; c.fillRect(x - s * 0.2, y - s * 1.1, s * 0.4, s * 0.2);
    c.fillStyle = '#fdf6e3'; c.fillRect(x - s * 0.34, y + s * 0.15, s * 0.68, s * 0.55);
    c.fillStyle = p[4]; circ(c, x, y + s * 0.42, s * 0.17, true);
    if (m === 'stripe') { c.fillStyle = p[4];
      c.fillRect(x - s * 0.45, y - s * 0.1, s * 0.9, s * 0.16); c.fillRect(x - s * 0.45, y + s * 0.8, s * 0.9, s * 0.16); }
    if (m === 'count') { c.fillStyle = '#fdf6e3'; circ(c, x, y - s * 0.55, s * 0.13, true); }
  },
  book(c, x, y, s, p, m) {
    c.save(); c.translate(x, y); if (m === 'turned') c.rotate(Math.PI);
    c.fillStyle = m === 'color' ? '#4361ee' : '#7fb069';
    rr(c, -s * 0.65, -s * 0.95, s * 1.3, s * 1.9, s * 0.1); c.fill();
    c.fillStyle = '#fdf6e3'; c.fillRect(-s * 0.45, -s * 0.95, s * 0.18, s * 1.9);
    c.fillStyle = p[3]; circ(c, s * 0.18, -s * 0.35, s * 0.3, true);
    c.fillRect(-s * 0.1, s * 0.25, s * 0.55, s * 0.14); c.fillRect(-s * 0.1, s * 0.5, s * 0.55, s * 0.14);
    if (m === 'stripe') { c.fillStyle = p[4];
      for (let i = 0; i < 3; i++) c.fillRect(-s * 0.65, -s * 0.6 + i * s * 0.55, s * 1.3, s * 0.2); }
    if (m === 'count') { c.fillStyle = '#fff'; circ(c, s * 0.18, s * 0.75, s * 0.15, true); }
    c.restore();
  },
  candle(c, x, y, s, p, m) {
    const glow = c.createRadialGradient(x, y - s * 0.85, 2, x, y - s * 0.85, s * 1.9);
    glow.addColorStop(0, 'rgba(255,190,90,.6)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = glow; circ(c, x, y - s * 0.85, s * 1.9, true);
    c.fillStyle = m === 'color' ? '#5da271' : '#fdf6e3';
    rr(c, x - s * 0.34, y - s * 0.45, s * 0.68, s * 1.4, s * 0.12); c.fill();
    if (m === 'stripe') { c.fillStyle = p[4];
      for (let i = 0; i < 3; i++) c.fillRect(x - s * 0.34, y - s * 0.18 + i * s * 0.38, s * 0.68, s * 0.24); }
    c.fillStyle = '#ffb703';
    c.beginPath(); c.moveTo(x, y - s * 1.25);
    c.quadraticCurveTo(x + s * 0.3, y - s * 0.8, x, y - s * 0.55);
    c.quadraticCurveTo(x - s * 0.3, y - s * 0.8, x, y - s * 1.25); c.fill();
    c.fillStyle = '#fff3d6'; circ(c, x, y - s * 0.72, s * 0.12, true);
    c.fillStyle = '#8a6d2f'; c.fillRect(x - s * 0.55, y + s * 0.95, s * 1.1, s * 0.16);
  },
  globe(c, x, y, s, p, m) {
    c.fillStyle = m === 'color' ? '#f2c14e' : '#4a90c2'; circ(c, x, y - s * 0.15, s * 0.85, true);
    c.fillStyle = m === 'color' ? '#b5651d' : '#5da271';
    const spin = m === 'turned' ? 1 : -1;
    c.beginPath(); c.ellipse(x + spin * s * 0.3, y - s * 0.4, s * 0.38, s * 0.26, 0.5, 0, 7); c.fill();
    c.beginPath(); c.ellipse(x - spin * s * 0.35, y + s * 0.15, s * 0.3, s * 0.4, -0.4, 0, 7); c.fill();
    if (m === 'stripe') { c.strokeStyle = '#fdf6e3'; c.lineWidth = s * 0.12;
      c.beginPath(); c.arc(x, y - s * 0.15, s * 0.85, 0.3, 1.4); c.stroke();
      c.beginPath(); c.arc(x, y - s * 0.15, s * 0.85, 3.4, 4.5); c.stroke(); }
    c.strokeStyle = '#8a6d2f'; c.lineWidth = s * 0.13;
    c.beginPath(); c.arc(x, y - s * 0.15, s * 0.98, 0.5, Math.PI - 0.5); c.stroke();
    line(c, x, y + s * 0.75, x, y + s * 1.0);
    c.fillStyle = '#8a6d2f'; c.fillRect(x - s * 0.55, y + s * 1.0, s * 1.1, s * 0.16);
  },
  hat(c, x, y, s, p, m) {
    c.fillStyle = m === 'color' ? '#e4572e' : '#2b2b33';
    c.beginPath(); c.ellipse(x, y + s * 0.45, s * 1.05, s * 0.28, 0, 0, 7); c.fill();
    rr(c, x - s * 0.58, y - s * 0.85, s * 1.16, s * 1.3, s * 0.12); c.fill();
    c.fillStyle = p[4]; c.fillRect(x - s * 0.58, y + s * 0.12, s * 1.16, s * 0.3);
    if (m === 'stripe') { c.fillStyle = '#fdf6e3';
      c.fillRect(x - s * 0.58, y - s * 0.55, s * 1.16, s * 0.18); c.fillRect(x - s * 0.58, y - s * 0.15, s * 1.16, s * 0.18); }
    if (m === 'count') { c.fillStyle = '#fdf6e3'; circ(c, x, y - s * 0.45, s * 0.38, true); c.fillStyle = p[4]; circ(c, x, y - s * 0.45, s * 0.2, true); }
    if (m === 'turned') { c.fillStyle = '#fdf6e3'; circ(c, x + s * 0.3, y - s * 0.4, s * 0.2, true); }
  },
  umbrella(c, x, y, s, p, m) {
    c.save(); c.translate(x, y); if (m === 'turned') c.rotate(0.42);
    const ribs = m === 'count' ? 6 : 5;
    for (let i = 0; i < ribs; i++) {
      c.fillStyle = i % 2 ? '#fdf6e3' : (m === 'color' ? '#ef476f' : '#2a9d8f');
      c.beginPath(); c.moveTo(0, -s * 0.85);
      const a1 = Math.PI + i / ribs * Math.PI, a2 = Math.PI + (i + 1) / ribs * Math.PI;
      c.arc(0, -s * 0.05, s * 1.15, a1, a2); c.closePath(); c.fill();
    }
    if (m === 'stripe') { c.strokeStyle = p[4]; c.lineWidth = s * 0.16;
      c.beginPath(); c.arc(0, -s * 0.05, s * 0.8, Math.PI, 0); c.stroke(); }
    c.strokeStyle = '#5a4632'; c.lineWidth = s * 0.13; c.lineCap = 'round';
    line(c, 0, -s * 0.85, 0, s * 1.0);
    c.beginPath(); c.arc(s * 0.22, s * 1.0, s * 0.22, Math.PI, 0, true); c.stroke();
    c.restore();
  },
  fish(c, x, y, s, p, m) {
    c.save(); c.translate(x, y); if (m === 'turned') c.scale(-1, 1);
    c.fillStyle = m === 'color' ? '#9d4edd' : '#f2a65a';
    c.beginPath(); c.ellipse(0, 0, s * 0.95, s * 0.52, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(s * 0.8, 0); c.lineTo(s * 1.45, -s * 0.55); c.lineTo(s * 1.45, s * 0.55);
    c.closePath(); c.fill();
    if (m === 'stripe') { c.fillStyle = '#2a9d8f';
      for (let i = 0; i < 3; i++) c.fillRect(-s * 0.45 + i * s * 0.42, -s * 0.5, s * 0.2, s); }
    c.fillStyle = '#222'; circ(c, -s * 0.55, -s * 0.12, s * 0.11, true);
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = s * 0.08;
    c.beginPath(); c.arc(-s * 0.95, -s * 0.75, s * 0.16, 0, 7); c.stroke();
    if (m === 'count') { c.beginPath(); c.arc(-s * 1.25, -s * 1.05, s * 0.12, 0, 7); c.stroke(); }
    c.restore();
  },
  star(c, x, y, s, p, m) {
    const glow = c.createRadialGradient(x, y, 2, x, y, s * 2.0);
    glow.addColorStop(0, 'rgba(255,230,150,.55)'); glow.addColorStop(1, 'rgba(255,230,150,0)');
    c.fillStyle = glow; circ(c, x, y, s * 2.0, true);
    c.fillStyle = m === 'color' ? '#ef476f' : '#f7d154';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5 + (m === 'turned' ? 0.5 : 0);
      const rad = i % 2 ? s * 0.48 : s * 1.05;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fill();
    if (m === 'stripe') { c.fillStyle = '#7a2e5a'; circ(c, x, y, s * 0.42, true); c.fillStyle = '#fdf6e3'; circ(c, x, y, s * 0.2, true); }
    if (m === 'count') { c.fillStyle = '#fdf6e3'; circ(c, x + s * 0.95, y - s * 0.8, s * 0.32, true); }
  },
};

// ---------- room architecture & dressing ----------
function backdrop(c, X, Y, W, H, room) {
  const p = room.pal, rand = rng(room.no * 977 + 13);
  const g = c.createLinearGradient(X, Y, X, Y + H);
  g.addColorStop(0, p[0]); g.addColorStop(0.72, p[1]); g.addColorStop(0.721, p[2]); g.addColorStop(1, p[2]);
  c.fillStyle = g; c.fillRect(X, Y, W, H);
  // wallpaper motif
  c.fillStyle = 'rgba(255,255,255,0.055)';
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
    const mx = X + (i + 0.5) * W / 9, my = Y + (j + 0.5) * H * 0.72 / 6;
    c.save(); c.translate(mx, my); c.rotate(Math.PI / 4); c.fillRect(-5, -5, 10, 10); c.restore();
  }
  // arched night windows
  for (const fx of [0.30, 0.70]) {
    const wx = X + fx * W, wy = Y + H * 0.10, ww = W * 0.17, wh = H * 0.40;
    c.fillStyle = '#10182e';
    c.beginPath(); c.moveTo(wx - ww / 2, wy + wh); c.lineTo(wx - ww / 2, wy + ww / 2);
    c.arc(wx, wy + ww / 2, ww / 2, Math.PI, 0); c.lineTo(wx + ww / 2, wy + wh); c.closePath(); c.fill();
    c.fillStyle = '#fdf6e3'; circ(c, wx + ww * 0.22, wy + wh * 0.22, ww * 0.13, true);
    c.fillStyle = '#10182e'; circ(c, wx + ww * 0.30, wy + wh * 0.18, ww * 0.11, true);
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 14; i++) circ(c, wx - ww / 2 + rand() * ww, wy + rand() * wh * 0.8, 1.6, true);
    c.strokeStyle = p[3]; c.lineWidth = 5;
    c.beginPath(); c.moveTo(wx - ww / 2, wy + wh); c.lineTo(wx - ww / 2, wy + ww / 2);
    c.arc(wx, wy + ww / 2, ww / 2, Math.PI, 0); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
    c.lineWidth = 3; line(c, wx, wy, wx, wy + wh); line(c, wx - ww / 2, wy + wh * 0.55, wx + ww / 2, wy + wh * 0.55);
  }
  // wainscot + floor boards
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(X, Y + H * 0.62, W, H * 0.10);
  c.fillStyle = p[3]; c.fillRect(X, Y + H * 0.62, W, 4); c.fillRect(X, Y + H * 0.715, W, 4);
  c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2;
  for (let i = 1; i < 8; i++) line(c, X + i * W / 8, Y + H * 0.72, X + (i - 0.5) * W / 8, Y + H);
  // rug
  c.fillStyle = p[4] + '55';
  c.beginPath(); c.ellipse(X + W / 2, Y + H * 0.90, W * 0.34, H * 0.085, 0, 0, 7); c.fill();
  c.strokeStyle = p[3] + 'aa'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(X + W / 2, Y + H * 0.90, W * 0.30, H * 0.068, 0, 0, 7); c.stroke();
  // chandelier
  const cx = X + W / 2;
  c.strokeStyle = p[3]; c.lineWidth = 3; line(c, cx, Y, cx, Y + H * 0.07);
  c.beginPath(); c.arc(cx, Y + H * 0.07, W * 0.055, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  for (const d of [-1, -0.5, 0, 0.5, 1]) {
    const lx = cx + d * W * 0.05, ly = Y + H * 0.07 + (1 - Math.abs(d)) * H * 0.028;
    const gl = c.createRadialGradient(lx, ly, 1, lx, ly, 26);
    gl.addColorStop(0, 'rgba(255,220,150,.8)'); gl.addColorStop(1, 'rgba(255,220,150,0)');
    c.fillStyle = gl; circ(c, lx, ly, 26, true);
    c.fillStyle = '#ffe9b0'; circ(c, lx, ly, 4, true);
  }
}

function furniture(c, X, Y, W, H, room) {
  const p = room.pal, rand = rng(room.no * 331 + 7), base = Y + H * 0.72;
  c.fillStyle = 'rgba(0,0,0,.30)';
  // long counter / sofa / shelf run along the wainscot, theme-flavoured
  rr(c, X + W * 0.06, base - H * 0.16, W * 0.88, H * 0.16, 8); c.fill();
  c.fillStyle = p[3]; c.fillRect(X + W * 0.06, base - H * 0.16, W * 0.88, 5);
  if (room.theme === 'library' || room.theme === 'cellar' || room.theme === 'observatory') {
    // book / bottle spines on two shelves
    for (const sy of [0.30, 0.44]) {
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(X + W * 0.05, Y + H * sy + H * 0.09, W * 0.24, 6);
      c.fillRect(X + W * 0.71, Y + H * sy + H * 0.09, W * 0.24, 6);
      for (const sx of [0.055, 0.715]) {
        let bx = X + W * sx;
        while (bx < X + W * (sx + 0.22)) {
          const bw = 9 + rand() * 9, bh = H * (0.055 + rand() * 0.03);
          c.fillStyle = ['#7fb069', '#4361ee', '#e4572e', '#c9a35c', '#9d4edd', '#2a9d8f'][Math.floor(rand() * 6)];
          c.fillRect(bx, Y + H * sy + H * 0.09 - bh, bw, bh);
          bx += bw + 2;
        }
      }
    }
  }
  if (room.theme === 'pool' || room.theme === 'rooftop') {
    // tiled water strip with ripples
    c.fillStyle = 'rgba(42,157,190,.5)'; c.fillRect(X + W * 0.08, Y + H * 0.78, W * 0.84, H * 0.16);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.arc(X + W * (0.16 + i * 0.12), Y + H * (0.83 + (i % 2) * 0.05), W * 0.035, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    }
  }
  if (room.theme === 'elevator' || room.theme === 'lobby' || room.theme === 'suite') {
    // tall door with number plate, centre
    const dx = X + W * 0.44, dw = W * 0.12;
    c.fillStyle = 'rgba(0,0,0,.4)'; rr(c, dx, Y + H * 0.18, dw, H * 0.54, 6); c.fill();
    c.strokeStyle = p[3]; c.lineWidth = 3; rr(c, dx, Y + H * 0.18, dw, H * 0.54, 6); c.stroke();
    c.fillStyle = p[3]; circ(c, dx + dw * 0.82, Y + H * 0.47, 5, true);
    c.fillStyle = '#fdf6e3'; c.font = `bold ${Math.round(H * 0.045)}px Georgia, serif`;
    c.textAlign = 'center'; c.fillText(String(100 + room.no), dx + dw / 2, Y + H * 0.27);
  }
  if (room.theme === 'kitchen' || room.theme === 'boiler' || room.theme === 'ballroom') {
    // hanging pans / pipes / bunting
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3;
    line(c, X + W * 0.08, Y + H * 0.34, X + W * 0.30, Y + H * 0.34);
    line(c, X + W * 0.70, Y + H * 0.34, X + W * 0.92, Y + H * 0.34);
    for (const fx of [0.13, 0.20, 0.27, 0.75, 0.82, 0.89]) {
      c.fillStyle = 'rgba(220,225,235,.75)';
      circ(c, X + W * fx, Y + H * 0.42, W * 0.026, true);
      c.fillStyle = 'rgba(0,0,0,.35)'; circ(c, X + W * fx, Y + H * 0.42, W * 0.017, true);
    }
  }
  if (room.theme === 'greenhouse' || room.theme === 'observatory') {
    // glass dome arcs
    c.strokeStyle = 'rgba(190,240,220,.35)'; c.lineWidth = 3;
    for (const r of [0.30, 0.42, 0.54]) {
      c.beginPath(); c.arc(X + W / 2, Y + H * 0.72, W * r, Math.PI, 0); c.stroke();
    }
  }
  // sofa cushions + throw pillows along the counter run
  for (let i = 0; i < 5; i++) {
    const cxp = X + W * (0.13 + i * 0.185);
    c.fillStyle = 'rgba(255,255,255,0.10)';
    rr(c, cxp - W * 0.075, base - H * 0.145, W * 0.15, H * 0.115, 10); c.fill();
    c.fillStyle = i % 2 ? p[4] + 'cc' : p[3] + 'cc';
    c.save(); c.translate(cxp + (i % 2 ? 14 : -14), base - H * 0.085);
    c.rotate(i % 2 ? 0.18 : -0.18); const ps = W * 0.028; rr(c, -ps, -ps, ps * 2, ps * 2, 8); c.fill(); c.restore();
  }
  // wainscot panel moulding
  c.strokeStyle = 'rgba(255,255,255,0.13)'; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    c.strokeRect(X + W * (0.045 + i * 0.16), Y + H * 0.635, W * 0.125, H * 0.065);
  }
  // wall sconces with warm pools of light
  for (const fx of [0.085, 0.915]) {
    const sx = X + W * fx, sy = Y + H * 0.40;
    const gl = c.createRadialGradient(sx, sy, 2, sx, sy, W * 0.106);
    gl.addColorStop(0, 'rgba(255,217,138,.5)'); gl.addColorStop(1, 'rgba(255,217,138,0)');
    c.fillStyle = gl; circ(c, sx, sy, W * 0.106, true);
    c.fillStyle = p[3]; c.fillRect(sx - 3, sy, 6, H * 0.05);
    c.fillStyle = '#ffe9b0'; circ(c, sx, sy - 6, W * 0.013, true);
  }
  // side tables the small things sit on
  for (const fx of [0.16, 0.50, 0.84]) {
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.fillRect(X + W * fx - W * 0.055, Y + H * 0.60, W * 0.11, 6);
    c.fillRect(X + W * fx - 3, Y + H * 0.60, 6, H * 0.12);
  }
}

// Draw one panel. variant 0 = honest room, 1 = the room after 3 a.m.
// skipDiff (audit) leaves one betrayal un-applied on variant 1.
export function drawRoom(c, X, Y, W, H, room, variant, skipDiff = -1) {
  c.save();
  c.beginPath(); c.rect(X, Y, W, H); c.clip();
  backdrop(c, X, Y, W, H, room);
  furniture(c, X, Y, W, H, room);
  const s = W * 0.047;
  room.diffs.forEach((d, i) => {
    let dx = X + d.x * W, dy = Y + d.y * H;
    const betrayed = variant === 1 && i !== skipDiff;
    if (betrayed && d.kind === 'gone') return;
    if (betrayed && d.kind === 'moved') dx += W * 0.055;
    // soft shadow so objects sit in the room
    c.fillStyle = 'rgba(0,0,0,.30)';
    c.beginPath(); c.ellipse(dx, dy + s * 1.15, s * 0.95, s * 0.26, 0, 0, 7); c.fill();
    OBJECTS[d.obj](c, dx, dy, s, room.pal, betrayed ? d.kind : '');
    if (betrayed && d.kind === 'extra') {
      OBJECTS[d.obj](c, dx + W * 0.085, dy + H * 0.012, s * 0.92, room.pal, '');
    }
  });
  // vignette
  const v = c.createRadialGradient(X + W / 2, Y + H / 2, W * 0.35, X + W / 2, Y + H / 2, W * 0.78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.38)');
  c.fillStyle = v; c.fillRect(X, Y, W, H);
  c.restore();
  c.strokeStyle = '#c9a35c'; c.lineWidth = 3; c.strokeRect(X + 1.5, Y + 1.5, W - 3, H - 3);
}
