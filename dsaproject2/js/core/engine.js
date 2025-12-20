import { setSpeed, sleep } from './utils.js';

export class Engine {
  constructor(viz, explainPanel, metricsPanel, logPanel) {
    this.viz = viz;
    this.explainPanel = explainPanel;
    this.metricsPanel = metricsPanel;
    this.logPanel = logPanel;
    this.queue = [];
    this.index = 0;
    this.playing = false;
    this.speed = 1;
    this.baseDelay = 550;
    this.state = {};
    this.metrics = { steps: 0, comparisons: 0, swaps: 0 };
    this.logs = [];
  }
  setSpeed(v) { this.speed = v; setSpeed(v); }
  setState(s) { this.state = s || {}; }
  setMetrics(m) { this.metrics = Object.assign({ steps: 0, comparisons: 0, swaps: 0 }, m || {}); this.updateMetrics(); }
  updateMetrics() {
    if (!this.metricsPanel) return;
    this.metricsPanel.innerHTML = '';
    for (const k of Object.keys(this.metrics)) {
      const d = document.createElement('div');
      d.textContent = `${k}: ${this.metrics[k]}`;
      this.metricsPanel.appendChild(d);
    }
  }
  log(line) {
    if (!this.logPanel) return;
    const ts = Math.round(performance.now());
    const msg = `${this.index + 1}. ${line}`;
    this.logs.push({ ts, msg });
    const d = document.createElement('div');
    d.textContent = msg;
    this.logPanel.appendChild(d);
    this.logPanel.scrollTop = this.logPanel.scrollHeight;
  }
  explain(lines) {
    if (!this.explainPanel) return;
    this.explainPanel.innerHTML = '';
    for (const l of (Array.isArray(lines) ? lines : [String(lines)])) {
      const d = document.createElement('div');
      d.textContent = l;
      this.explainPanel.appendChild(d);
    }
  }
  load(cmds) { this.queue = Array.isArray(cmds) ? cmds : []; this.index = 0; this.setMetrics({ steps: 0, comparisons: 0, swaps: 0 }); }
  append(cmds) { this.queue.push(...cmds); }
  pause() { this.playing = false; }
  async play() {
    this.playing = true;
    while (this.playing && this.index < this.queue.length) {
      const c = this.queue[this.index];
      this.metrics.steps++;
      if (c.kind === 'compare') this.metrics.comparisons++;
      if (c.kind === 'swap') this.metrics.swaps++;
      this.updateMetrics();
      if (c.explain) this.explain(c.explain);
      await c.do(this);
      if (c.explain) this.log(Array.isArray(c.explain) ? c.explain[0] : String(c.explain));
      this.index++;
      const d = this.baseDelay / this.speed;
      await sleep(d);
    }
  }
  async step() {
    if (this.index >= this.queue.length) return;
    const c = this.queue[this.index];
    this.metrics.steps++;
    if (c.kind === 'compare') this.metrics.comparisons++;
    if (c.kind === 'swap') this.metrics.swaps++;
    this.updateMetrics();
    if (c.explain) this.explain(c.explain);
    await c.do(this);
    if (c.explain) this.log(Array.isArray(c.explain) ? c.explain[0] : String(c.explain));
    this.index++;
  }
  async replayTo(targetIndex) {
    this.pause();
    if (this.state.reset) this.state.reset();
    this.setMetrics({ steps: 0, comparisons: 0, swaps: 0 });
    if (this.logPanel) { this.logPanel.innerHTML = ''; this.logs = []; }
    let i = 0;
    while (i < targetIndex && i < this.queue.length) {
      const c = this.queue[i];
      this.metrics.steps++;
      if (c.kind === 'compare') this.metrics.comparisons++;
      if (c.kind === 'swap') this.metrics.swaps++;
      this.updateMetrics();
      await c.do(this);
      if (c.explain) this.log(Array.isArray(c.explain) ? c.explain[0] : String(c.explain));
      i++;
    }
    this.index = targetIndex;
  }
  async undo() { if (this.index <= 0) return; await this.replayTo(this.index - 1); }
  async redo() { if (this.index >= this.queue.length) return; await this.replayTo(this.index + 1); }
  reset() {
    this.pause();
    if (this.state.reset) this.state.reset();
    this.queue = [];
    this.index = 0;
    this.setMetrics({ steps: 0, comparisons: 0, swaps: 0 });
    this.explain('');
    if (this.logPanel) { this.logPanel.innerHTML = ''; this.logs = []; }
  }
}
