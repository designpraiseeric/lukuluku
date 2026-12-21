/* Lukuluku — "a new version is out" notice for the Android app.
   The APK carries its own copy of the web app and never updates itself, so on launch (online only) it asks
   GitHub for the latest release and, when that is newer than this build, shows a banner linking to the APK.
   The web version updates through its service worker instead, so this does nothing in a browser. */
(function () {
  const REPO = 'designpraiseeric/lukuluku', SKIP = 'lukuluku-skip-version';
  const C = window.Capacitor; const native = !!(C && (C.isNativePlatform ? C.isNativePlatform() : (C.getPlatform && C.getPlatform() !== 'web')));
  if (!native && !/[?&]updatetest\b/.test(location.search)) return;
  const here = document.currentScript ? new URL('.', document.currentScript.src) : new URL('./', location.href);
  const parts = (v) => String(v || '').replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  const newer = (a, b) => { const x = parts(a), y = parts(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { } };

  async function check() {
    if (navigator.onLine === false) return;
    let mine; try { mine = (await (await fetch(new URL('version.json', here), { cache: 'no-store' })).json()).version; } catch (_) { return; }   // dev builds have no version.json
    if (!mine) return;
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), 8000);
    let rel; try { const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { signal: ctl.signal, headers: { Accept: 'application/vnd.github+json' } }); if (!r.ok) return; rel = await r.json(); } catch (_) { return; }
    const latest = String(rel.tag_name || '').replace(/^v/, '');
    if (!latest || !newer(latest, mine) || get(SKIP) === latest) return;
    const apk = (rel.assets || []).find(a => /\.apk$/i.test(a.name) && !/-legacy/i.test(a.name));
    show(mine, latest, apk ? apk.browser_download_url : rel.html_url);
  }

  function show(mine, latest, url) {
    if (document.getElementById('lkUpdate')) return;
    const el = document.createElement('div'); el.id = 'lkUpdate'; el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:9999;width:min(560px,calc(100vw - 24px));box-sizing:border-box;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px 10px 14px;background:#17171a;color:#f2f2f2;border:1px solid #d903ee;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.5);font:14px/1.35 "DesignPraise Sans",system-ui,sans-serif';
    el.innerHTML = `<span style="flex:1 1 220px"><b>Lukuluku ${latest} is out.</b> You have ${mine}. Download it and install it over this one; your poses and projects stay.</span>
      <a href="${url}" style="background:#d903ee;color:#fff;text-decoration:none;font-weight:600;padding:8px 14px;border-radius:8px">Download</a>
      <button type="button" data-later style="background:none;border:0;color:#bbb;padding:8px 6px;font:inherit;cursor:pointer">Later</button>
      <button type="button" data-skip style="background:none;border:0;color:#888;padding:8px 6px;font:inherit;cursor:pointer">Skip ${latest}</button>`;
    el.querySelector('[data-later]').onclick = () => el.remove();
    el.querySelector('[data-skip]').onclick = () => { set(SKIP, latest); el.remove(); };
    el.querySelector('a').addEventListener('click', () => setTimeout(() => el.remove(), 400));
    document.body.appendChild(el);
  }

  const go = () => setTimeout(check, 2500);   // after the app has drawn its first frame
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
  window.__lkUpdate = { check, show, newer };
})();
