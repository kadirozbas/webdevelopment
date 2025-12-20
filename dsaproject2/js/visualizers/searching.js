import { el, clear, moveTo } from '../core/utils.js';

export default class SearchingModule {
  constructor(viz, engine) {
    this.viz = viz;
    this.engine = engine;
    this.alg = 'linear';
    this.data = [];
    this.ids = [];
    this.bars = [];
    this.wrap = el('div');
    this.wrap.style.position = 'relative';
    this.wrap.style.height = '360px';
    this.viz.appendChild(this.toolbar());
    this.viz.appendChild(this.wrap);
    this.engine.setState({ reset: () => this.render([]) });
    this.render([]);
  }
  objectives() { return 'Highlights search path for Linear and Binary search with left/right/mid pointers.'; }
  toolbar() {
    const bar = el('div');
    bar.style.padding = '8px';
    const select = el('select');
    const labels = { linear: 'Linear (O(n))', binary: 'Binary (O(log n))' };
    ['linear','binary'].forEach(k => { const o = el('option'); o.value = k; o.textContent = labels[k]; select.appendChild(o); });
    select.value = this.alg;
    const input = el('input');
    input.type = 'number';
    input.placeholder = 'Target';
    input.style.marginLeft = '8px';
    const btn = el('button'); btn.textContent = 'Run';
    btn.addEventListener('click', () => this.run(Number(input.value)));
    select.addEventListener('change', e => { this.alg = e.target.value; this.render(this.originalData || this.data); });
    bar.appendChild(select); bar.appendChild(input); bar.appendChild(btn);
    return bar;
  }
  reset() { this.render(this.originalData || this.data || []); }
  load(arr) { this.render(arr); }
  render(arr) {
    clear(this.wrap);
    if (Array.isArray(arr)) this.originalData = Array.from(arr);
    const base = Array.isArray(this.originalData) ? this.originalData : Array.from(arr || []);
    this.data = this.alg === 'binary' ? Array.from(base).sort((x,y) => x - y) : Array.from(base);
    const n = this.data.length;
    this.ids = new Array(n).fill(0).map((_, i) => i + 1);
    const max = Math.max(...(n ? this.data : [1]));
    const w = 22, gap = 6;
    const hScale = 300 / Math.max(1, max);
    this.bars = [];
    this.byId = {};
    const width = n * (w + gap) + 20;
    this.wrap.style.width = width + 'px';
    for (let i = 0; i < n; i++) {
      const b = el('div','bar');
      b.dataset.id = String(this.ids[i]);
      b.style.height = Math.max(6, Math.round(this.data[i] * hScale)) + 'px';
      const x = 10 + i * (w + gap);
      moveTo(b, x, 0);
      this.wrap.appendChild(b);
      this.bars.push(b);
      b.style.width = w + 'px';
      const label = el('div','bar-label');
      label.textContent = String(this.data[i]);
      b.appendChild(label);
      this.byId[this.ids[i]] = b;
    }
    if (n > 0) {
      this.pointerL = el('div','pointer'); this.pointerR = el('div','pointer'); this.pointerM = el('div','pointer');
      this.wrap.appendChild(this.pointerL); this.wrap.appendChild(this.pointerR); this.wrap.appendChild(this.pointerM);
      moveTo(this.pointerL, 10, 320); moveTo(this.pointerR, this.pos(n-1), 320); moveTo(this.pointerM, this.pos(Math.floor((n-1)/2)), 320);
    }
  }
  pos(i) { const w = 22, gap = 6; return 10 + i * (w + gap); }
  cmd(kind, explain, fn) { return { kind, explain, do: async () => fn() }; }
  run(target) {
    if (Number.isNaN(target)) { this.engine.explain('Enter a valid target'); return; }
    const cmds = this['build_' + this.alg](target);
    this.engine.load(cmds);
    this.engine.play();
  }
  build_linear(target) {
    const cmds = [];
    if (this.data.length === 0) { return cmds; }
    let found = false;
    for (let i = 0; i < this.data.length; i++) {
      const v = this.data[i];
      cmds.push(this.cmd('compare', [`Index ${i}: value ${v}`], async () => { const b = this.bars[i]; if (b) b.classList.add('compare'); if (this.pointerM) moveTo(this.pointerM, this.pos(i), 320); }));
      if (v === target) {
        found = true;
        cmds.push(this.cmd('mark', ['Found'], async () => { const b = this.bars[i]; if (b) { b.classList.remove('compare'); b.classList.add('active'); } }));
        break;
      } else {
        cmds.push(this.cmd('compare', ['Not equal'], async () => { const b = this.bars[i]; if (b) b.classList.remove('compare'); }));
      }
    }
    if (!found) cmds.push(this.cmd('mark', ['Not found'], async () => {}));
    return cmds;
  }
  build_binary(target) {
    const cmds = [];
    if (this.data.length === 0) { return cmds; }
    let l = 0, r = this.data.length - 1;
    let found = false;
    while (l <= r) {
      const m = Math.floor((l + r) / 2);
      const mv = this.data[m];
      cmds.push(this.cmd('compare', [`L ${l}, R ${r}, Mid ${m}, value ${mv}`], async () => { if (this.pointerL) moveTo(this.pointerL, this.pos(l), 320); if (this.pointerR) moveTo(this.pointerR, this.pos(r), 320); if (this.pointerM) moveTo(this.pointerM, this.pos(m), 320); const bm = this.bars[m]; if (bm) bm.classList.add('compare'); }));
      if (this.data[m] === target) {
        found = true;
        cmds.push(this.cmd('mark', ['Found'], async () => { const bm = this.bars[m]; if (bm) { bm.classList.remove('compare'); bm.classList.add('active'); } }));
        break;
      } else if (this.data[m] < target) {
        l = m + 1;
        cmds.push(this.cmd('compare', ['Move right'], async () => { const bm = this.bars[m]; if (bm) bm.classList.remove('compare'); }));
      } else {
        r = m - 1;
        cmds.push(this.cmd('compare', ['Move left'], async () => { const bm = this.bars[m]; if (bm) bm.classList.remove('compare'); }));
      }
    }
    if (!found) cmds.push(this.cmd('mark', ['Not found'], async () => {}));
    return cmds;
  }
}
