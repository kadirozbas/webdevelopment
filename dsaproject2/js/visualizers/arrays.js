import { el, clear, moveTo } from '../core/utils.js';

export default class ArraysModule {
  constructor(viz, engine) {
    this.viz = viz;
    this.engine = engine;
    this.mode = 'dynamic';
    this.arr = [];
    this.capacity = 8;
    this.wrap = el('div');
    this.wrap.style.position = 'relative';
    this.wrap.style.height = '280px';
    this.viz.appendChild(this.toolbar());
    this.viz.appendChild(this.wrap);
    this.cells = [];
    this.engine.setState({ reset: () => { clear(this.wrap); this.cells = []; this.render(); } });
    this.render();
  }
  objectives() { return 'Demonstrates static vs dynamic arrays, index operations, and resizing with capacity doubling (dynamic) or overflow (static).'; }
  toolbar() {
    const bar = el('div'); bar.style.padding = '8px';
    const select = el('select');
    const labels = { dynamic: 'Dynamic (access O(1), insert/delete O(n))', static: 'Static (access O(1), insert/delete O(n))' };
    ['dynamic','static'].forEach(k => { const o = el('option'); o.value = k; o.textContent = labels[k]; select.appendChild(o); });
    select.value = this.mode;
    const inVal = el('input'); inVal.type = 'number'; inVal.placeholder = 'Value';
    const inIdx = el('input'); inIdx.type = 'number'; inIdx.placeholder = 'Index'; inIdx.style.marginLeft = '8px';
    const push = el('button'); push.textContent = 'Push';
    const pop = el('button'); pop.textContent = 'Pop';
    const set = el('button'); set.textContent = 'Set';
    const ins = el('button'); ins.textContent = 'Insert';
    const del = el('button'); del.textContent = 'Delete';
    select.addEventListener('change', e => { this.mode = e.target.value; this.capacity = this.mode === 'static' ? Math.max(this.capacity, this.arr.length || 8) : Math.max(8, this.capacity); this.render(); });
    push.addEventListener('click', () => this.opPush(Number(inVal.value)));
    pop.addEventListener('click', () => this.opPop());
    set.addEventListener('click', () => this.opSet(Number(inIdx.value), Number(inVal.value)));
    ins.addEventListener('click', () => this.opInsert(Number(inIdx.value), Number(inVal.value)));
    del.addEventListener('click', () => this.opDelete(Number(inIdx.value)));
    bar.appendChild(select); bar.appendChild(inVal); bar.appendChild(inIdx); bar.appendChild(push); bar.appendChild(pop); bar.appendChild(set); bar.appendChild(ins); bar.appendChild(del);
    return bar;
  }
  render() {
    clear(this.wrap);
    const baseX = 20; const y = 80; const w = 60; const gap = 12;
    const total = Math.max(this.capacity, this.arr.length);
    this.cells = [];
    for (let i = 0; i < total; i++) {
      const c = el('div','list-node');
      c.textContent = i < this.arr.length && this.arr[i] != null ? String(this.arr[i]) : '';
      this.wrap.appendChild(c);
      moveTo(c, baseX + i * (w + gap), y);
      c.style.width = w + 'px';
      const idx = el('div'); idx.style.position = 'absolute'; idx.style.top = '-18px'; idx.style.fontSize = '12px'; idx.style.color = '#9ca3af'; idx.textContent = String(i);
      c.appendChild(idx);
      this.cells.push(c);
    }
    const capLabel = el('div'); capLabel.style.padding = '6px 10px'; capLabel.textContent = `Capacity: ${this.capacity} | Length: ${this.arr.length} | Mode: ${this.mode}`; this.wrap.appendChild(capLabel);
  }
  cmd(kind, explain, fn) { return { kind, explain, do: async () => fn() }; }
  opPush(v) {
    if (!Number.isFinite(v)) return;
    const cmds = [];
    if (this.arr.length >= this.capacity) {
      if (this.mode === 'static') {
        cmds.push(this.cmd('mark', ['Overflow on push'], async () => {}));
      } else {
        const oldCap = this.capacity; this.capacity = Math.max(1, oldCap * 2);
        cmds.push(this.cmd('mark', ['Resize array (double capacity)'], async () => { this.render(); }));
      }
    }
    if (this.arr.length < this.capacity) { this.arr.push(v); cmds.push(this.cmd('mark', ['Push value'], async () => { this.render(); })); }
    this.engine.load(cmds); this.engine.play();
  }
  opPop() {
    const cmds = [];
    if (!this.arr.length) cmds.push(this.cmd('mark', ['Underflow on pop'], async () => {}));
    else { this.arr.pop(); cmds.push(this.cmd('mark', ['Pop value'], async () => { this.render(); })); }
    this.engine.load(cmds); this.engine.play();
  }
  opInsert(i, v) {
    if (!Number.isFinite(v) || !Number.isFinite(i)) return;
    const cmds = [];
    if (i < 0 || i > this.arr.length) { cmds.push(this.cmd('mark', ['Index out of bounds'], async () => {})); this.engine.load(cmds); this.engine.play(); return; }
    if (this.arr.length >= this.capacity) {
      if (this.mode === 'static') cmds.push(this.cmd('mark', ['Overflow on insert'], async () => {}));
      else { const oldCap = this.capacity; this.capacity = Math.max(1, oldCap * 2); cmds.push(this.cmd('mark', ['Resize array'], async () => { this.render(); })); }
    }
    if (this.arr.length < this.capacity) { this.arr.splice(i, 0, v); cmds.push(this.cmd('swap', ['Shift right and insert'], async () => { this.render(); })); }
    this.engine.load(cmds); this.engine.play();
  }
  opSet(i, v) {
    if (!Number.isFinite(i) || !Number.isFinite(v)) return;
    const cmds = [];
    if (i < 0) { cmds.push(this.cmd('mark', ['Index out of bounds'], async () => {})); this.engine.load(cmds); this.engine.play(); return; }
    if (this.mode === 'static') {
      if (i >= this.capacity) { cmds.push(this.cmd('mark', ['Overflow on set'], async () => {})); this.engine.load(cmds); this.engine.play(); return; }
      while (this.arr.length <= i) this.arr.push(null);
      this.arr[i] = v;
      cmds.push(this.cmd('mark', ['Set value at index'], async () => { this.render(); }));
    } else {
      if (i >= this.capacity) { const oldCap = this.capacity; while (i >= this.capacity) this.capacity = Math.max(1, this.capacity * 2); cmds.push(this.cmd('mark', ['Resize array (set)'], async () => { this.render(); })); }
      while (this.arr.length <= i) this.arr.push(null);
      this.arr[i] = v;
      cmds.push(this.cmd('mark', ['Set value at index'], async () => { this.render(); }));
    }
    this.engine.load(cmds); this.engine.play();
  }
  opDelete(i) {
    const cmds = [];
    if (!Number.isFinite(i) || i < 0 || i >= this.arr.length) { cmds.push(this.cmd('mark', ['Index out of bounds'], async () => {})); }
    else { this.arr.splice(i, 1); cmds.push(this.cmd('mark', ['Delete at index'], async () => { this.render(); })); }
    this.engine.load(cmds); this.engine.play();
  }
  load(arr) { this.arr = Array.from(arr || []); if (this.mode === 'static') this.capacity = Math.max(this.capacity, this.arr.length || 8); this.render(); }
  reset() { this.arr = []; this.capacity = 8; this.render(); }
}
