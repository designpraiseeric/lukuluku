/* Lukuluku — "this app has moved" notice, only in the legacy build.
   Builds up to 1.0.x were signed with a key that was public, so the app moved to a private signing key.
   Android only installs an update signed with the same key, so this old build can't update in place:
   the person backs up their work, uninstalls, installs the new app and opens the backup there.
   The legacy APK carries www/moved.json; the normal build doesn't, so this does nothing there.
   The notice comes back on every launch until the old app is uninstalled. */
(function () {
  const here = document.currentScript ? new URL('.', document.currentScript.src) : new URL('./', location.href);
  const DL = 'https://designpraiseeric.pages.dev/get/lukuluku/android';

  function backupJSON() {
    const ls = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/lukuluku/i.test(k)) ls[k] = localStorage.getItem(k); } } catch (_) { }
    return JSON.stringify({ 'lukuluku-backup': 1, made: new Date().toISOString(), localStorage: ls }, null, 1);
  }
  async function saveBackup(btn) {
    const name = 'lukuluku_backup_' + new Date().toISOString().slice(0, 10) + '.json';
    const blob = new Blob([backupJSON()], { type: 'application/json' });
    const C = window.Capacitor;
    try {
      if (C && typeof C.nativePromise === 'function') {
        const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
        const w = await C.nativePromise('Filesystem', 'writeFile', { path: name, data: b64, directory: 'CACHE' });
        try { await C.nativePromise('Share', 'share', { title: name, files: [w.uri], dialogTitle: 'Save your Lukuluku backup' }); } catch (e) { if (!/cancel/i.test(e.message || '')) throw e; return; }
      } else {
        const a = document.createElement('a'); a.download = name; a.href = URL.createObjectURL(blob); document.body.appendChild(a); a.click(); a.remove();
      }
      btn.textContent = 'Backup saved ✓'; btn.dataset.done = '1';
    } catch (e) { btn.textContent = 'Could not save: ' + (e.message || e); }
  }

  function show() {
    if (document.getElementById('lkMoved')) return;
    const css = document.createElement('style');
    css.textContent = `#lkMoved{position:fixed;inset:0;z-index:10000;background:rgba(8,8,10,.86);display:flex;align-items:center;justify-content:center;padding:16px;font:15px/1.45 "DesignPraise Sans",system-ui,sans-serif;color:#f2f2f2}
#lkMoved .card{width:min(520px,100%);max-height:100%;overflow:auto;background:#17171a;border:1px solid #d903ee;border-radius:16px;padding:20px 20px 16px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
#lkMoved h2{margin:0 0 6px;font-size:20px}#lkMoved p{margin:0 0 12px;color:#cfcfd4}#lkMoved ol{margin:0 0 14px;padding-left:20px}#lkMoved li{margin:0 0 10px}
#lkMoved .b{display:inline-block;margin-top:6px;background:#d903ee;color:#fff;border:0;border-radius:9px;padding:9px 14px;font:600 14px inherit;text-decoration:none;cursor:pointer}
#lkMoved .b.ghost{background:none;border:1px solid #555;color:#ddd}#lkMoved small{color:#9a9aa2}
#lkMovedPill{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));z-index:10000;background:#d903ee;color:#fff;border:0;border-radius:99px;padding:9px 16px;font:600 13px "DesignPraise Sans",system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5);cursor:pointer}`;
    document.head.appendChild(css);
    const el = document.createElement('div'); el.id = 'lkMoved'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="card">
      <h2>Lukuluku has a new version you must reinstall</h2>
      <p>To keep Lukuluku safe, new versions are signed with a new private key. Android can't update this copy to them, so this copy won't get updates any more. It takes three steps, once:</p>
      <ol>
        <li><b>Back up your work</b> (projects, My poses and settings).<br><button class="b" data-a="backup">Save a backup</button></li>
        <li><b>Uninstall this app</b>: long-press its icon › App info › Uninstall.</li>
        <li><b>Install the new Lukuluku</b>, then open your backup there with <i>Project › Open project…</i><br><a class="b" data-a="dl" href="${DL}">Download the new Lukuluku</a></li>
      </ol>
      <p><small>This notice shows each time you open this old copy. The link always gives you the latest version: ${DL.replace('https://', '')}</small></p>
      <button class="b ghost" data-a="later">Use this copy for now</button>
    </div>`;
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'backup') { e.preventDefault(); saveBackup(a); }
      if (a.dataset.a === 'later') { el.remove(); pill(); }
    });
    document.body.appendChild(el);
    const u = document.getElementById('lkUpdate'); if (u) u.remove();   // the old "new version" banner would say "install over this one", which can't work
  }
  function pill() {   // stays on screen for the whole session
    if (document.getElementById('lkMovedPill')) return;
    const p = document.createElement('button'); p.id = 'lkMovedPill'; p.type = 'button'; p.textContent = 'Reinstall Lukuluku to keep getting updates';
    p.onclick = () => { p.remove(); show(); };
    document.body.appendChild(p);
  }

  async function go() {
    let info = null;
    try { const r = await fetch(new URL('moved.json', here), { cache: 'no-store' }); if (r.ok) info = await r.json(); } catch (_) { }
    if (!info) return;
    show();
    // keep the old in-app update banner from appearing later
    new MutationObserver(() => { const u = document.getElementById('lkUpdate'); if (u) u.remove(); }).observe(document.body, { childList: true });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(go, 600)); else setTimeout(go, 600);
  window.__lkMoved = { show, backupJSON };
})();
