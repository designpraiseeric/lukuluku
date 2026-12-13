/* Lukuluku Stage ← → Torific. Torific opens Stage with a shot to frame:
     stage/#torific=<base64url JSON {v:1, from, shot:{id, number, size, angle, movement, lens, description}, scene:{number, slugline, intExt, tod, synopsis}, cast:[names]}>
   Stage picks a set, the light and the lens from that, frames the cast, and shows a bar with "Send frame to Torific".
   Sending posts the picture back to the Torific window that opened Stage (it is saved there as the shot's storyboard frame).
   Opened any other way (the Android app, a copied link), the frame is saved as a file to add in Torific by hand. */
const TORIFIC = ['https://torific.pages.dev'];

export function readTorific(hash = location.hash) {
  const m = /[#&]torific=([^&]+)/.exec(hash); if (!m) return null;
  try { const b = m[1].replace(/-/g, '+').replace(/_/g, '/'); const t = JSON.parse(decodeURIComponent(escape(atob(b + '==='.slice((b.length + 3) % 4))))); return t && t.v === 1 && t.shot ? t : null; } catch (_) { return null; }
}

/** Which Stage set fits a scene heading best. */
export function presetFor(t, PRESETS) {
  const s = `${t.scene?.slugline || ''}`.toUpperCase();
  const pick = [[/CHURCH|CHAPEL/, 'church'], [/OFFICE|BANK|AGENCY/, 'office'], [/MARKET|SHOP|STALL|KIOSK|STORE/, 'market'], [/\bCAR\b|TAXI|UBER|BOLT|VEHICLE|DANFO|KEKE/, 'car'], [/BUS STOP|BUSSTOP|STREET|ROAD|JUNCTION|COMPOUND|OUTSIDE|EXT\./, 'busstop'], [/PARLOUR|LIVING|SITTING|ROOM|KITCHEN|FLAT|HOUSE|HOME|BEDROOM/, 'parlour']];
  for (const [re, k] of pick) if (re.test(s) && PRESETS[k]) return k;
  return PRESETS.parlour ? 'parlour' : Object.keys(PRESETS)[0];
}
export function skyFor(t) {
  const d = `${t.scene?.tod || ''} ${t.scene?.slugline || ''}`.toUpperCase();
  return /NIGHT|MIDNIGHT/.test(d) ? 'night' : /DUSK|EVENING|SUNSET/.test(d) ? 'dusk' : /DAWN|SUNRISE|MAGIC|GOLDEN/.test(d) ? 'golden' : /DAY|MORNING|AFTERNOON|NOON/.test(d) ? 'day' : null;
}
/** Nearest Stage lens to a focal length written like "35mm". */
export function lensFor(t, OPTICS) {
  const mm = parseFloat(String(t.shot.lens || '').replace(/[^\d.]/g, '')); if (!mm) return null;
  let best = null; for (const [k, o] of Object.entries(OPTICS)) if (!o.fisheye && !o.ana && (!best || Math.abs(o.f - mm) < Math.abs(OPTICS[best].f - mm))) best = k; return best;
}
/** Who the shot frames: one person for a close shot (the cast member the description names first, else the first in the scene),
    two for a two-shot or over-the-shoulder, everyone for wide and group shots. */
export function subjectsFor(t, onSet) { const cast = (t.cast || []).map(n => String(n).slice(0, 40)).filter(n => onSet.includes(n)); if (!cast.length) return onSet.slice(0, 1);
  const sz = String(t.shot.size || '').toUpperCase(), desc = String(t.shot.description || '').toLowerCase();
  const named = cast.map(n => ({ n, i: desc.indexOf(n.toLowerCase()) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i).map(x => x.n), order = [...named, ...cast.filter(n => !named.includes(n))];
  if (['MS', 'MCU', 'CU', 'ECU', 'INSERT', 'POV'].includes(sz)) return order.slice(0, 1);
  if (['2-SHOT', 'OTS'].includes(sz)) return order.slice(0, 2);
  return order; }
const SIZE = { EWS: 'EWS', WS: 'WS', FS: 'WS', MWS: 'MWS', MS: 'MS', MCU: 'MCU', CU: 'CU', ECU: 'ECU', INSERT: 'ECU', OTS: 'MS', POV: 'MS', '2-SHOT': 'MS', GROUP: 'WS' };
export const sizeFor = t => SIZE[String(t.shot.size || '').toUpperCase()] || 'MS';
const EL = { 'eye level': 0, high: 18, low: -18, overhead: 50, ground: -35, dutch: 0 };
export const elevationFor = t => EL[String(t.shot.angle || '').toLowerCase()] ?? 0;
export const rollFor = t => (/dutch/i.test(t.shot.angle || '') ? 12 : 0);

/** The bar along the top of Stage while framing a Torific shot. */
export function torificBar(t, send, restore) {
  const bar = document.createElement('div');
  bar.id = 'torificBar';
  bar.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:50;display:flex;gap:10px;align-items:center;flex-wrap:wrap;max-width:94vw;background:#232A4E;color:#fff;border-radius:10px;padding:8px 12px;font:13px/1.3 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.4)';
  const spec = [t.shot.size, t.shot.angle, t.shot.movement, t.shot.lens].filter(Boolean).join(' · ');
  bar.innerHTML = `<span><b>Torific</b> · shot ${t.shot.number}${t.scene?.number ? ` (sc. ${t.scene.number})` : ''}<br><span style="opacity:.8">${spec}</span></span>`;
  const b = document.createElement('button'); b.textContent = window.opener ? 'Send frame to Torific' : 'Save frame for Torific';
  b.style.cssText = 'background:#F2B33D;color:#1a1714;border:0;border-radius:6px;padding:7px 12px;font-weight:700;cursor:pointer';
  b.onclick = send; bar.appendChild(b);
  if (restore) { const r = document.createElement('button'); r.textContent = 'Back to my scene'; r.style.cssText = 'background:none;color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:6px;padding:6px 10px;cursor:pointer'; r.onclick = restore; bar.appendChild(r); }
  const x = document.createElement('button'); x.textContent = '×'; x.title = 'Hide'; x.style.cssText = 'background:none;border:0;color:#fff;font-size:18px;cursor:pointer'; x.onclick = () => bar.remove(); bar.appendChild(x);
  document.body.appendChild(bar);
  return bar;
}

/** Post the picture to the Torific window that opened Stage. Returns false when there is no such window. */
export function postToTorific(t, dataUrl, caption) {
  const target = TORIFIC.includes(t.from) ? t.from : TORIFIC[0];
  if (!window.opener) return false;
  try { window.opener.postMessage({ type: 'torific:frame', v: 1, shotId: t.shot.id, image: dataUrl, caption }, target); return true; } catch (_) { return false; }
}
