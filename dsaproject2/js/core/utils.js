export const qs = (s, r = document) => r.querySelector(s);
export const qsa = (s, r = document) => Array.from(r.querySelectorAll(s));
export const el = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const uuid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const setSpeed = v => document.documentElement.style.setProperty('--speed', String(v));
export const text = (e, t) => { e.textContent = t; };
export const clear = e => { while (e.firstChild) e.removeChild(e.firstChild); };
export const rect = e => e.getBoundingClientRect();
export const moveTo = (e, x, y) => { e.style.transform = `translate(${x}px, ${y}px)`; };
export const size = (e, w, h) => { e.style.width = w + 'px'; e.style.height = h + 'px'; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const now = () => performance.now();

export const colors = {
  active: 'active',
  compare: 'compare',
  swap: 'swap',
  sorted: 'sorted'
};

export const explain = (panel, lines) => { panel.innerHTML = ''; lines.forEach(l => { const p = el('div'); p.textContent = l; panel.appendChild(p); }); };
export const metrics = (panel, m) => { panel.innerHTML = ''; Object.keys(m).forEach(k => { const p = el('div'); p.textContent = `${k}: ${m[k]}`; panel.appendChild(p); }); };

export const formatArrayInput = s => s.split(/[ ,]+/).filter(x => x.length).map(Number).filter(x => !Number.isNaN(x));

