import { el, clear, moveTo } from '../core/utils.js';

class Node {
  constructor(v) { this.v = v; this.left = null; this.right = null; this.parent = null; this.x = 0; this.y = 0; this.id = Math.random().toString(36).slice(2); }
}

export default class BSTModule {
  constructor(viz, engine) {
    this.viz = viz;
    this.engine = engine;
    this.root = null;
    this.wrap = el('div');
    this.wrap.style.position = 'relative';
    this.wrap.style.height = '520px';
    this.viz.appendChild(this.toolbar());
    this.viz.appendChild(this.wrap);
    this.nodesEl = new Map();
    this.edgesEl = new Map();
    this.engine.setState({ reset: () => { this.root = null; clear(this.wrap); this.nodesEl.clear(); this.edgesEl.clear(); } });
  }
  objectives() { return 'Insert, delete, search with real-time layout and path highlighting.'; }
  toolbar() {
    const bar = el('div'); bar.style.padding = '8px';
    const input = el('input'); input.type = 'number'; input.placeholder = 'Value';
    const bi = el('button'); bi.textContent = 'Insert';
    const bd = el('button'); bd.textContent = 'Delete';
    const bs = el('button'); bs.textContent = 'Search';
    bi.addEventListener('click', () => this.insert(Number(input.value)));
    bd.addEventListener('click', () => this.delete(Number(input.value)));
    bs.addEventListener('click', () => this.search(Number(input.value)));
    bar.appendChild(input); bar.appendChild(bi); bar.appendChild(bd); bar.appendChild(bs);
    return bar;
  }
  reset() { this.engine.reset(); this.root = null; clear(this.wrap); this.nodesEl.clear(); this.edgesEl.clear(); }
  layout() {
    const presentNodes = new Set();
    const presentEdges = new Set();
    const xSpacing = 100, ySpacing = 100;
    let x = 30;
    const setPos = (n, d) => { if (!n) return; setPos(n.left, d+1); n.x = x; n.y = d * ySpacing + 30; x += xSpacing; setPos(n.right, d+1); };
    setPos(this.root, 0);
    const ensureEl = n => {
      presentNodes.add(n.id);
      if (!this.nodesEl.has(n.id)) { const e = el('div','node'); e.textContent = String(n.v); const bf = el('div','bf'); bf.textContent = ''; e.appendChild(bf); this.wrap.appendChild(e); this.nodesEl.set(n.id, e); }
      const e = this.nodesEl.get(n.id);
      if (e.firstChild) e.firstChild.textContent = String(n.v);
      moveTo(e, n.x, n.y);
      if (n.parent) {
        const key = n.parent.id + ':' + n.id;
        presentEdges.add(key);
        let edge = this.edgesEl.get(key);
        if (!edge) { edge = el('div','edge'); this.wrap.appendChild(edge); this.edgesEl.set(key, edge); }
        const px = n.parent.x + 19, py = n.parent.y + 19;
        const cx = n.x + 19, cy = n.y + 19;
        const dx = cx - px, dy = cy - py;
        const len = Math.sqrt(dx*dx + dy*dy);
        const ang = Math.atan2(dy, dx) * 180/Math.PI;
        edge.style.width = len + 'px'; edge.style.left = px + 'px'; edge.style.top = py + 'px'; edge.style.transform = `rotate(${ang}deg)`;
      }
    };
    const walk = n => { if (!n) return; walk(n.left); ensureEl(n); walk(n.right); };
    walk(this.root);
    Array.from(this.nodesEl.keys()).forEach(id => { if (!presentNodes.has(id)) { const e = this.nodesEl.get(id); if (e && e.parentNode) e.parentNode.removeChild(e); this.nodesEl.delete(id); } });
    Array.from(this.edgesEl.keys()).forEach(key => { if (!presentEdges.has(key)) { const e = this.edgesEl.get(key); if (e && e.parentNode) e.parentNode.removeChild(e); this.edgesEl.delete(key); } });
  }
  pathCommands(v) {
    const cmds = [];
    let cur = this.root;
    while (cur) {
      const eid = cur.id;
      cmds.push({ kind: 'compare', explain: [`Compare at ${cur.v}`], do: async () => { const e = this.nodesEl.get(eid); e.classList.add('active'); } });
      if (v === cur.v) break;
      if (v < cur.v) cur = cur.left; else cur = cur.right;
      cmds.push({ kind: 'compare', explain: ['Move'], do: async () => { this.nodesEl.forEach(x => x.classList.remove('active')); } });
    }
    return cmds;
  }
  insert(v) {
    const cmds = [];
    if (!Number.isFinite(v)) return;
    if (!this.root) {
      const n = new Node(v); this.root = n; cmds.push({ kind: 'mark', explain: ['Insert root'], do: async () => { this.layout(); } });
    } else {
      let cur = this.root, parent = null;
      while (cur) { parent = cur; if (v < cur.v) cur = cur.left; else if (v > cur.v) cur = cur.right; else break; }
      cmds.push(...this.pathCommands(v));
      if (parent && v !== parent.v) {
        const n = new Node(v); n.parent = parent; if (v < parent.v) parent.left = n; else parent.right = n;
        cmds.push({ kind: 'mark', explain: ['Insert node'], do: async () => { this.layout(); } });
      }
    }
    this.engine.load(cmds); this.engine.play();
  }
  search(v) {
    const cmds = this.pathCommands(v);
    this.engine.load(cmds); this.engine.play();
  }
  delete(v) {
    const cmds = [];
    let cur = this.root, parent = null;
    while (cur && cur.v !== v) { parent = cur; if (v < cur.v) cur = cur.left; else cur = cur.right; cmds.push({ kind: 'compare', explain: [`Traverse ${parent.v}`], do: async () => { const e = this.nodesEl.get(parent.id); e.classList.add('compare'); } }); cmds.push({ kind: 'compare', explain: ['Move'], do: async () => { this.nodesEl.forEach(x => x.classList.remove('compare')); } }); }
    if (!cur) { this.engine.load(cmds); this.engine.play(); return; }
    const nodeElId = cur.id;
    const removeNode = n => {
      if (!n.left && !n.right) { if (!n.parent) this.root = null; else if (n.parent.left === n) n.parent.left = null; else n.parent.right = null; }
      else if (n.left && !n.right) { if (!n.parent) { this.root = n.left; n.left.parent = null; } else if (n.parent.left === n) { n.parent.left = n.left; n.left.parent = n.parent; } else { n.parent.right = n.left; n.left.parent = n.parent; } }
      else if (!n.left && n.right) { if (!n.parent) { this.root = n.right; n.right.parent = null; } else if (n.parent.left === n) { n.parent.left = n.right; n.right.parent = n.parent; } else { n.parent.right = n.right; n.right.parent = n.parent; } }
      else { let s = n.right; while (s.left) s = s.left; n.v = s.v; removeNode(s); }
    };
    cmds.push({ kind: 'mark', explain: ['Delete node'], do: async () => { const e = this.nodesEl.get(nodeElId); if (e) e.classList.add('swap'); removeNode(cur); this.layout(); } });
    this.engine.load(cmds); this.engine.play();
  }
}
