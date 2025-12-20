import { el, clear, moveTo } from '../core/utils.js';

export default class SortingModule {
  constructor(viz, engine) {
    this.viz = viz;
    this.engine = engine;
    this.alg = 'bubble';
    this.data = [];
    this.ids = [];
    this.bars = [];
    this.w = 22; this.gap = 6;
    this.wrap = el('div');
    this.wrap.style.position = 'relative';
    this.wrap.style.height = '360px';
    this.viz.appendChild(this.toolbar());
    this.viz.appendChild(this.wrap);
    this.engine.setState({ reset: () => this.render(this.data) });
    this.render([]);
  }
  objectives() { return 'Shows comparisons and swaps for Bubble, Selection, Insertion, Merge, Quick. Use controls to play, pause, step, and adjust speed.'; }
  toolbar() {
    const bar = el('div');
    bar.style.padding = '8px';
    const select = el('select');
    const labels = {
      bubble: 'Bubble (O(n^2))',
      selection: 'Selection (O(n^2))',
      insertion: 'Insertion (O(n^2))',
      merge: 'Merge (O(n log n))',
      quick: 'Quick (avg O(n log n), worst O(n^2))'
    };
    ['bubble','selection','insertion','merge','quick'].forEach(k => { const o = el('option'); o.value = k; o.textContent = labels[k]; select.appendChild(o); });
    select.value = this.alg;
    const btn = el('button');
    btn.textContent = 'Run';
    btn.addEventListener('click', () => this.run());
    select.addEventListener('change', e => { this.alg = e.target.value; this.engine.load(this.prepareQueue()); });
    bar.appendChild(select);
    bar.appendChild(btn);
    return bar;
  }
  reset() { this.render(this.data); }
  load(arr) { this.render(arr); }
  render(arr) {
    clear(this.wrap);
    this.data = Array.from(arr || []);
    const n = this.data.length;
    this.ids = new Array(n).fill(0).map((_, i) => i + 1);
    const max = Math.max(...(n ? this.data : [1]));
    const available = Math.max(300, this.viz.clientWidth - 40);
    this.w = Math.max(18, Math.floor(available / Math.max(1, n)) - 6);
    this.gap = 6;
    const hScale = 300 / Math.max(1, max);
    this.bars = [];
    this.byId = {};
    const width = n * (this.w + this.gap) + 20;
    this.wrap.style.width = width + 'px';
    for (let i = 0; i < n; i++) {
      const b = el('div','bar');
      b.dataset.id = String(this.ids[i]);
      b.style.height = Math.max(6, Math.round(this.data[i] * hScale)) + 'px';
      const x = 10 + i * (this.w + this.gap);
      moveTo(b, x, 0);
      this.wrap.appendChild(b);
      this.bars.push(b);
      this.byId[this.ids[i]] = b;
      b.style.width = this.w + 'px';
      const label = el('div','bar-label');
      label.textContent = String(this.data[i]);
      b.appendChild(label);
    }
    this.engine.load(this.prepareQueue());
  }
  pos(i) { return 10 + i * (this.w + this.gap); }
  cmd(kind, explain, fn) { return { kind, explain, do: async () => fn() }; }
  run() {
    const cmds = this['build_' + this.alg]();
    this.engine.load(cmds);
    this.engine.play();
  }
  prepareQueue() { return this['build_' + this.alg](); }
  build_bubble() {
    const cmds = [];
    const a = Array.from(this.data);
    const ids = Array.from(this.ids);
    const n = a.length;
    for (let i = 0; i < n; i++) {
      let didSwap = false;
      for (let j = 0; j < n - i - 1; j++) {
        const vJ = a[j];
        const vK = a[j + 1];
        const idJ = ids[j];
        const idK = ids[j + 1];
        cmds.push(this.cmd('compare', [`Compare ${vJ} and ${vK}`], async () => {
          const bJ = this.byId[idJ];
          const bK = this.byId[idK];
          if (bJ) bJ.classList.add('compare');
          if (bK) bK.classList.add('compare');
        }));
        if (a[j] > a[j + 1]) {
          const fromJ = j, fromK = j + 1;
          const moveJId = ids[fromJ];
          const moveKId = ids[fromK];
          const newPosJ = this.pos(fromK);
          const newPosK = this.pos(fromJ);
          const tmpV = a[fromJ]; a[fromJ] = a[fromK]; a[fromK] = tmpV;
          const tmpId = ids[fromJ]; ids[fromJ] = ids[fromK]; ids[fromK] = tmpId;
          didSwap = true;
          cmds.push(this.cmd('swap', [`Swap ${vJ} and ${vK}`], async () => {
            const bj = this.byId[moveJId];
            const bk = this.byId[moveKId];
            if (bj) { bj.classList.remove('compare'); bj.classList.add('swap'); moveTo(bj, newPosJ, 0); }
            if (bk) { bk.classList.remove('compare'); bk.classList.add('swap'); moveTo(bk, newPosK, 0); }
          }));
        }
        cmds.push(this.cmd('compare', ['End compare'], async () => {
          this.bars.forEach(b => b.classList.remove('compare','swap'));
        }));
      }
      if (!didSwap) {
        cmds.push(this.cmd('mark', ['No swaps in pass, early stop'], async () => {}));
        break;
      }
      cmds.push(this.cmd('mark', [`Index ${n - i - 1} sorted`], async () => {
        const b = this.byId[ids[n - i - 1]];
        if (b) b.classList.add('sorted');
      }));
    }
    cmds.push(this.cmd('mark', ['Check sorted'], async () => {
      const ok = this.isSorted(a);
      this.engine.explain(ok ? 'Sorted correctly' : 'Incorrect sort');
    }));
    return cmds;
  }
  build_selection() {
    const cmds = [];
    const a = Array.from(this.data);
    const ids = Array.from(this.ids);
    const n = a.length;
    for (let i = 0; i < n; i++) {
      let min = i;
      for (let j = i + 1; j < n; j++) {
        const idMin = ids[min];
        const idJ = ids[j];
        const vMin = a[min];
        const vJ = a[j];
        cmds.push(this.cmd('compare', [`Compare ${vMin} and ${vJ}`], async () => {
          const bmin = this.byId[idMin];
          const bj = this.byId[idJ];
          if (bmin) bmin.classList.add('active');
          if (bj) bj.classList.add('compare');
        }));
        if (a[j] < a[min]) min = j;
        cmds.push(this.cmd('compare', ['End compare'], async () => { this.bars.forEach(b => b.classList.remove('active','compare')); }));
      }
      if (min !== i) {
        const idI = ids[i];
        const idM = ids[min];
        const vI = a[i];
        const vM = a[min];
        const posI = this.pos(min);
        const posM = this.pos(i);
        const tId = ids[i]; ids[i] = ids[min]; ids[min] = tId;
        const t = a[i]; a[i] = a[min]; a[min] = t;
        cmds.push(this.cmd('swap', [`Swap ${vI} with ${vM}`], async () => {
          const bi = this.byId[idI];
          const bm = this.byId[idM];
          if (bi) moveTo(bi, posI, 0);
          if (bm) moveTo(bm, posM, 0);
        }));
      }
      cmds.push(this.cmd('mark', [`Index ${i} sorted`], async () => { const b = this.byId[ids[i]]; if (b) b.classList.add('sorted'); }));
    }
    cmds.push(this.cmd('mark', ['Check sorted'], async () => {
      const ok = this.isSorted(a);
      this.engine.explain(ok ? 'Sorted correctly' : 'Incorrect sort');
    }));
    return cmds;
  }
  build_insertion() {
    const cmds = [];
    const a = Array.from(this.data);
    const ids = Array.from(this.ids);
    const n = a.length;
    for (let i = 1; i < n; i++) {
      let key = a[i];
      let keyId = ids[i];
      let j = i - 1;
      cmds.push(this.cmd('mark', [`Insert ${key}`], async () => { const b = this.byId[keyId]; if (b) b.classList.add('active'); }));
      while (j >= 0 && a[j] > key) {
        const idJ = ids[j];
        const valJ = a[j];
        cmds.push(this.cmd('compare', [`Compare ${valJ} > ${key}`], async () => { const bj = this.byId[idJ]; if (bj) bj.classList.add('compare'); }));
        const dest = j + 1;
        a[dest] = a[j];
        ids[dest] = ids[j];
        cmds.push(this.cmd('swap', ['Shift right'], async () => {
          const bj = this.byId[idJ];
          if (bj) moveTo(bj, this.pos(dest), 0);
        }));
        j--;
      }
      const placeIndex = j + 1;
      a[placeIndex] = key;
      ids[placeIndex] = keyId;
      const idKey = keyId;
      cmds.push(this.cmd('swap', ['Place key'], async () => { const bk = this.byId[idKey]; if (bk) moveTo(bk, this.pos(placeIndex), 0); this.bars.forEach(b => b.classList.remove('compare','active')); }));
    }
    for (let i = 0; i < n; i++) cmds.push(this.cmd('mark', ['Sorted'], async () => { const b = this.byId[ids[i]]; if (b) b.classList.add('sorted'); }));
    cmds.push(this.cmd('mark', ['Check sorted'], async () => {
      const ok = this.isSorted(a);
      this.engine.explain(ok ? 'Sorted correctly' : 'Incorrect sort');
    }));
    return cmds;
  }
  build_merge() {
    const cmds = [];
    const a = Array.from(this.data);
    const ids = Array.from(this.ids);
    const n = a.length;
    const aux = new Array(n);
    const auxId = new Array(n);
    const merge = (l, m, r) => {
      let i = l, j = m+1, k = l;
      while (i <= m && j <= r) {
        const idI = ids[i], idJ = ids[j]; const vI = a[i], vJ = a[j];
        cmds.push(this.cmd('compare', [`Compare ${vI} and ${vJ}`], async () => { const bi = this.byId[idI]; const bj = this.byId[idJ]; if (bi) bi.classList.add('compare'); if (bj) bj.classList.add('compare'); }));
        if (a[i] <= a[j]) { aux[k] = a[i]; auxId[k] = ids[i]; i++; }
        else { aux[k] = a[j]; auxId[k] = ids[j]; j++; }
        k++;
        cmds.push(this.cmd('compare', ['End compare'], async () => { this.bars.forEach(b => b.classList.remove('compare')); }));
      }
      while (i <= m) { aux[k] = a[i]; auxId[k] = ids[i]; i++; k++; }
      while (j <= r) { aux[k] = a[j]; auxId[k] = ids[j]; j++; k++; }
      for (let t = l; t <= r; t++) {
        const idPlace = auxId[t];
        const valPlace = aux[t];
        a[t] = valPlace; ids[t] = idPlace;
        const dest = this.pos(t);
        cmds.push(this.cmd('swap', [`Place ${valPlace} at ${t}`], async () => {
          const b = this.byId[idPlace]; if (b) moveTo(b, dest, 0);
        }));
      }
    };
    const sort = (l, r) => {
      if (l >= r) return;
      const m = Math.floor((l + r) / 2);
      sort(l, m);
      sort(m+1, r);
      merge(l, m, r);
    };
    sort(0, n-1);
    for (let i = 0; i < n; i++) cmds.push(this.cmd('mark', ['Sorted'], async () => { const b = this.byId[ids[i]]; if (b) b.classList.add('sorted'); }));
    cmds.push(this.cmd('mark', ['Check sorted'], async () => {
      const ok = this.isSorted(a);
      this.engine.explain(ok ? 'Sorted correctly' : 'Incorrect sort');
    }));
    return cmds;
  }
  build_quick() {
    const cmds = [];
    const a = Array.from(this.data);
    const ids = Array.from(this.ids);
    const swap = (i, j) => {
      const idI = ids[i];
      const idJ = ids[j];
      const vI = a[i];
      const vJ = a[j];
      const posI = this.pos(j);
      const posJ = this.pos(i);
      const tId = ids[i]; ids[i] = ids[j]; ids[j] = tId;
      const tV = a[i]; a[i] = a[j]; a[j] = tV;
      cmds.push(this.cmd('swap', [`Swap ${vI} and ${vJ}`], async () => {
        const bi = this.byId[idI];
        const bj = this.byId[idJ];
        if (bi) moveTo(bi, posI, 0);
        if (bj) moveTo(bj, posJ, 0);
      }));
    };
    const part = (l, r) => {
      const pivot = a[r];
      cmds.push(this.cmd('mark', [`Pivot ${pivot}`], async () => { const b = this.byId[ids[r]]; if (b) b.classList.add('active'); }));
      let i = l;
      for (let j = l; j < r; j++) {
        const idJ = ids[j]; const valJ = a[j];
        cmds.push(this.cmd('compare', [`Compare ${valJ} with pivot`], async () => { const bj = this.byId[idJ]; if (bj) bj.classList.add('compare'); }));
        if (a[j] <= pivot) { swap(i, j); i++; }
        cmds.push(this.cmd('compare', ['End compare'], async () => { this.bars.forEach(b => b.classList.remove('compare')); }));
      }
      swap(i, r);
      const ii = i;
      cmds.push(this.cmd('mark', ['Pivot placed'], async () => { this.bars.forEach(b => b.classList.remove('active')); const b = this.byId[ids[ii]]; if (b) b.classList.add('sorted'); }));
      return i;
    };
    const sort = (l, r) => {
      if (l >= r) return;
      const pIndex = part(l, r);
      sort(l, pIndex - 1);
      sort(pIndex + 1, r);
    };
    sort(0, a.length - 1);
    for (let i = 0; i < a.length; i++) cmds.push(this.cmd('mark', ['Sorted'], async () => { const b = this.byId[ids[i]]; if (b) b.classList.add('sorted'); }));
    cmds.push(this.cmd('mark', ['Check sorted'], async () => {
      const ok = this.isSorted(a);
      this.engine.explain(ok ? 'Sorted correctly' : 'Incorrect sort');
    }));
    return cmds;
  }
  isSorted(a) { for (let i = 1; i < a.length; i++) { if (a[i-1] > a[i]) return false; } return true; }
}
