import { Engine } from './core/engine.js';
import { qs, clear, formatArrayInput } from './core/utils.js';
import { randomArray, randomSortedArray } from './core/dataset.js';
import { buildDashboard, loadRecents, recordRecent } from './ui/dashboard.js';
import SortingModule from './visualizers/sorting.js';
import SearchingModule from './visualizers/searching.js';
import BSTModule from './visualizers/bst.js';
import AVLModule from './visualizers/avl.js';
import LinkedListModule from './visualizers/linkedlist.js';
import StackQueueModule from './visualizers/stackqueue.js';
import ArraysModule from './visualizers/arrays.js';

const viz = qs('#viz');
const explainPanel = qs('#explain');
const metricsPanel = qs('#metrics');
const logPanel = qs('#log');
const engine = new Engine(viz, explainPanel, metricsPanel, logPanel);
engine.setSpeed(1);

let currentModule = null;
let currentKey = null;

const registry = {
  sorting: SortingModule,
  searching: SearchingModule,
  bst: BSTModule,
  avl: AVLModule,
  linkedlist: LinkedListModule,
  arrays: ArraysModule,
  stackqueue: StackQueueModule
};

function loadModule(key) {
  currentKey = key;
  const Mod = registry[key];
  clear(viz);
  const instance = new Mod(viz, engine);
  currentModule = instance;
  engine.reset();
  qs('#objectives').textContent = instance.objectives();
}

buildDashboard(qs('#module-list'), loadModule);
loadRecents(qs('#recent-list'), key => { recordRecent(key); loadModule(key); });
loadModule('sorting');
recordRecent('sorting');

qs('#play').addEventListener('click', () => engine.play());
qs('#pause').addEventListener('click', () => engine.pause());
qs('#step').addEventListener('click', () => engine.step());
qs('#undo').addEventListener('click', () => engine.undo());
qs('#redo').addEventListener('click', () => engine.redo());
qs('#reset').addEventListener('click', () => { engine.reset(); if (currentModule && currentModule.reset) currentModule.reset(); });
qs('#speed').addEventListener('input', e => engine.setSpeed(Number(e.target.value)));

qs('#randomize').addEventListener('click', () => {
  const n = Number(qs('#random-size').value || 30);
  const min = Number(qs('#random-min').value || 1);
  const max = Number(qs('#random-max').value || 100);
  const arr = currentKey === 'searching' ? randomSortedArray(n, min, max) : randomArray(n, min, max);
  currentModule.load(arr);
});

qs('#load-input').addEventListener('click', () => {
  const values = formatArrayInput(qs('#input-values').value);
  if (values.length) currentModule.load(values);
});

// Learning vs Challenge modes
let mode = 'learning';
const btnLearning = qs('#mode-learning');
const btnChallenge = qs('#mode-challenge');
const setMode = m => { mode = m; btnLearning.setAttribute('aria-pressed', String(m === 'learning')); btnChallenge.setAttribute('aria-pressed', String(m === 'challenge')); if (m === 'challenge') { qs('#objectives').textContent = 'Challenge: Predict one metric (e.g., swaps or comparisons) before running. After execution, results are compared with your prediction.'; } else { qs('#objectives').textContent = currentModule.objectives(); } };
btnLearning.addEventListener('click', () => setMode('learning'));
btnChallenge.addEventListener('click', () => setMode('challenge'));

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.target && ['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
  if (e.key === ' ') { e.preventDefault(); if (engine.playing) engine.pause(); else engine.play(); }
  else if (e.key === 'ArrowRight') engine.step();
  else if (e.key.toLowerCase() === 'r') { engine.reset(); if (currentModule && currentModule.reset) currentModule.reset(); }
  else if (e.key.toLowerCase() === 'u') engine.undo();
  else if (e.key.toLowerCase() === 'y') engine.redo();
  else if (e.key.toLowerCase() === 's') qs('#randomize').click();
});
