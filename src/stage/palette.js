/* Lukuluku Stage: the command palette (Ctrl/Cmd+K) and the start screen with its scene picker.
   Both are plain DOM; the app hands in what to list and what each entry does. */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* score a query against a label: every query letter in order; earlier, consecutive and word-start hits score higher. -1 = no match */
export function score(q, text) { q = q.toLowerCase().trim(); if (!q) return 0; const t = text.toLowerCase(); const at = t.indexOf(q); if (at >= 0) return 1000 - at * 2 - (t.length - q.length) * .1 + (at === 0 || t[at - 1] === ' ' ? 200 : 0);
  let s = 0, i = 0, prev = -2; for (const ch of q) { if (ch === ' ') continue; const j = t.indexOf(ch, i); if (j < 0) return -1; s += (j === prev + 1 ? 8 : 1) + (j === 0 || t[j - 1] === ' ' ? 6 : 0); prev = j; i = j + 1; } return s - t.length * .05; }

/* items(): [{ group, label, hint?, keys?, run }] — rebuilt each time the palette opens */
export function initPalette({ items }) {
  const el = document.createElement('div'); el.id = 'palette'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Command palette');
  el.innerHTML = `<div class="pcard"><input id="palQ" type="search" autocomplete="off" spellcheck="false" placeholder="Search actions, people, lights, scenes, the manual…" aria-label="Search" aria-controls="palList"><div id="palList" role="listbox"></div><div class="pfoot"><span><kbd>↑</kbd> <kbd>↓</kbd> move · <kbd>Enter</kbd> go · <kbd>Esc</kbd> close</span><span id="palCount"></span></div></div>`;
  document.body.appendChild(el); const q = el.querySelector('#palQ'), list = el.querySelector('#palList');
  let all = [], shown = [], cur = 0;
  const render = () => { const v = q.value; shown = (v.trim() ? all.map((it) => ({ it, s: Math.max(score(v, it.label), score(v, it.group + ' ' + it.label) - 50, it.hint ? score(v, it.hint) - 300 : -1) })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s).map((x) => x.it) : all.filter((it) => it.top)).slice(0, 60);
    cur = Math.min(cur, Math.max(0, shown.length - 1)); let g = '';
    list.innerHTML = shown.map((it, i) => { const head = !q.value.trim() && it.group !== g ? `<div class="pgrp">${esc((g = it.group))}</div>` : ''; return `${head}<button type="button" role="option" class="pit${i === cur ? ' on' : ''}" data-i="${i}" aria-selected="${i === cur}"><span>${esc(it.label)}${it.hint ? `<small>${esc(it.hint)}</small>` : ''}</span>${q.value.trim() ? `<em>${esc(it.group)}</em>` : ''}${it.keys ? `<kbd>${esc(it.keys)}</kbd>` : ''}</button>`; }).join('') || '<div class="pnone">Nothing matches. Try a person, a scene, a light or a word from the manual.</div>';
    el.querySelector('#palCount').textContent = q.value.trim() ? `${shown.length} found` : 'Type to search everything'; list.querySelector('.pit.on')?.scrollIntoView({ block: 'nearest' }); };
  const open = () => { all = items(); q.value = ''; cur = 0; el.hidden = false; render(); q.focus(); };
  const close = () => { el.hidden = true; };
  const go = (i) => { const it = shown[i]; if (!it) return; close(); setTimeout(() => it.run(), 0); };
  q.addEventListener('input', () => { cur = 0; render(); });
  q.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { cur = Math.min(shown.length - 1, cur + 1); render(); e.preventDefault(); } else if (e.key === 'ArrowUp') { cur = Math.max(0, cur - 1); render(); e.preventDefault(); } else if (e.key === 'Enter') { go(cur); e.preventDefault(); } else if (e.key === 'Escape') { close(); e.preventDefault(); e.stopPropagation(); } });
  list.addEventListener('click', (e) => { const b = e.target.closest('.pit'); if (b) go(+b.dataset.i); });
  el.addEventListener('pointerdown', (e) => { if (e.target === el) close(); });
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); el.hidden ? open() : close(); } }, true);
  return { open, close, isOpen: () => !el.hidden };
}

/* the start screen: scene cards in groups, plus continue / tour. scenes: [{ key, label, group, line, sky }] */
const SKY = { night: ['#141a33', '#2a2150'], day: ['#bcd3ec', '#e9eef4'], golden: ['#e3a052', '#f3d29a'], dusk: ['#3b2a5c', '#c0607a'], studio: ['#111113', '#2a2a2e'] };
export function startScreen({ scenes, canContinue, contLabel = 'Continue my last scene', onPick, onContinue, onTour }) {
  let el = document.getElementById('start'); if (!el) { el = document.createElement('div'); el.id = 'start'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Start: pick a scene'); document.body.appendChild(el); }
  const groups = [...new Set(scenes.map((s) => s.group))];
  el.innerHTML = `<div class="scard"><div class="shead"><div><h2>Pick a scene to start from</h2><p>Every scene is a full set with cast, lights and an opening shot. Change anything once you are in; Ctrl+Z always goes back.</p></div><button type="button" class="ico" data-st="close" aria-label="Close">×</button></div>
    <div class="sbody">${groups.map((g) => `<h3>${esc(g)}</h3><div class="sgrid">${scenes.filter((s) => s.group === g).map((s) => { const [a, b] = SKY[s.sky] || SKY.studio; return `<button type="button" class="scene" data-k="${esc(s.key)}"><span class="ssky" style="background:linear-gradient(160deg, ${a}, ${b})"><i>${esc(s.sky || '')}</i></span><b>${esc(s.label)}</b><small>${esc(s.line)}</small></button>`; }).join('')}</div>`).join('')}</div>
    <div class="sfoot">${canContinue ? `<button type="button" class="pri" data-st="cont">${esc(contLabel)}</button>` : ''}<button type="button" data-st="tour">Take the 60-second tour</button><span class="sp"></span><span class="note">Open this again from Project ▸ Start screen, or Ctrl+K.</span></div></div>`;
  el.hidden = false; (el.querySelector('[data-st="cont"]') || el.querySelector('.scene'))?.focus();
  const close = () => { el.hidden = true; };
  el.onclick = (e) => { const s = e.target.closest('.scene'); if (s) { close(); onPick(s.dataset.k); return; } const b = e.target.closest('[data-st]'); if (!b) { if (e.target === el) close(); return; }
    close(); if (b.dataset.st === 'cont') onContinue(); if (b.dataset.st === 'tour') onTour(); };
  el.onkeydown = (e) => { if (e.key === 'Escape') { close(); e.stopPropagation(); } };
  return { close };
}
