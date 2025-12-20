export const MODULES = [
  { key: 'sorting', name: 'Sorting', desc: 'Bubble, Selection, Insertion, Merge, Quick' },
  { key: 'searching', name: 'Searching', desc: 'Linear and Binary Search' },
  { key: 'bst', name: 'Binary Search Tree', desc: 'Insert, Delete, Search' },
  { key: 'avl', name: 'AVL Tree', desc: 'Rotations LL RR LR RL' },
  { key: 'linkedlist', name: 'Linked Lists', desc: 'Singly, Doubly and Circular' },
  { key: 'arrays', name: 'Lists (Arrays)', desc: 'Static vs Dynamic Resizing' },
  { key: 'stackqueue', name: 'Stack & Queue', desc: 'Push/Pop, Enqueue/Dequeue' }
];

export function buildDashboard(ul, onSelect) {
  ul.innerHTML = '';
  MODULES.forEach(m => {
    const li = document.createElement('li');
    li.tabIndex = 0;
    li.setAttribute('role', 'button');
    li.dataset.key = m.key;
    li.innerHTML = `<div><strong>${m.name}</strong></div><div style="font-size:12px;color:#9ca3af;">${m.desc}</div>`;
    li.addEventListener('click', () => { recordRecent(m.key); onSelect(m.key); });
    li.addEventListener('keydown', e => { if (e.key === 'Enter') { recordRecent(m.key); onSelect(m.key); } });
    ul.appendChild(li);
  });
}

export function recordRecent(key) {
  const rec = JSON.parse(localStorage.getItem('dsa_recents') || '[]');
  const without = rec.filter(k => k !== key);
  without.unshift(key);
  localStorage.setItem('dsa_recents', JSON.stringify(without.slice(0, 8)));
}

export function loadRecents(ul, onSelect) {
  ul.innerHTML = '';
  const rec = JSON.parse(localStorage.getItem('dsa_recents') || '[]');
  rec.forEach(key => {
    const m = MODULES.find(x => x.key === key);
    if (!m) return;
    const li = document.createElement('li');
    li.dataset.key = key;
    li.textContent = m.name;
    li.addEventListener('click', () => onSelect(key));
    ul.appendChild(li);
  });
}
