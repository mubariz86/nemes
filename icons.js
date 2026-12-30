// Profil üçün hazır ikonlar. Özümüzün çəkdiyimiz sadə formalardır.
const I = [
  ['#1746C7', '<path d="M8 46 24 20l9 14 6-9 17 21Z" fill="#fff"/><circle cx="46" cy="18" r="5" fill="#FFB36B"/>'],
  ['#0F6B5C', '<path d="M32 14 10 48h44Z" fill="#fff"/><path d="M32 26 24 48h16Z" fill="#0F6B5C"/>'],
  ['#A8430B', '<path d="M10 40v-8l8-2 5-9h18l6 9 7 2v8Z" fill="#fff"/><circle cx="20" cy="41" r="5" fill="#12203A"/><circle cx="45" cy="41" r="5" fill="#12203A"/>'],
  ['#2F6B1E', '<path d="M32 10 18 30h7L14 46h36L39 30h7Z" fill="#fff"/><path d="M29 46h6v8h-6Z" fill="#FFB36B"/>'],
  ['#FFB36B', '<circle cx="32" cy="32" r="11" fill="#fff"/><path d="M32 10v7M32 47v7M10 32h7M47 32h7M16 16l5 5M43 43l5 5M48 16l-5 5M21 43l-5 5" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'],
  ['#0B7189', '<path d="M12 32c8-12 24-12 32 0-8 12-24 12-32 0Z" fill="#fff"/><path d="m42 32 12-9v18Z" fill="#fff"/><circle cx="21" cy="30" r="2.5" fill="#0B7189"/>'],
  ['#12203A', '<path d="M32 10c4 10 14 14 14 26a14 14 0 0 1-28 0c0-6 4-9 6-14 3 3 4 5 4 8 4-4 6-11 4-20Z" fill="#FFB36B"/><path d="M32 36c3 4 6 6 6 9a6 6 0 0 1-12 0c0-3 3-5 6-9Z" fill="#fff"/>'],
  ['#6A3FA0', '<path d="M12 22h10l4-6h12l4 6h10v26H12Z" fill="#fff"/><circle cx="32" cy="34" r="8" fill="#6A3FA0"/>'],
  ['#8A1C4A', '<path d="M32 50C14 38 12 28 16 22c4-6 12-5 16 2 4-7 12-8 16-2 4 6 2 16-16 28Z" fill="#fff"/>'],
  ['#55617A', '<path d="M16 24h26v14a10 10 0 0 1-10 10h-6a10 10 0 0 1-10-10Z" fill="#fff"/><path d="M42 27h4a6 6 0 0 1 0 12h-4" fill="none" stroke="#fff" stroke-width="4"/><path d="M24 12v6M33 12v6" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'],
  ['#B8860B', '<path d="m32 10 7 14 15 2-11 11 3 15-14-7-14 7 3-15L10 26l15-2Z" fill="#fff"/>'],
  ['#1D7A3E', '<path d="M14 48C12 24 28 14 50 14c2 22-10 36-30 32Z" fill="#fff"/><path d="M14 50 38 27" stroke="#1D7A3E" stroke-width="3" stroke-linecap="round"/>']
];
export const COUNT = I.length;
const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
export function avatar(pic, name, size) {
  const st = `width:${size}px;height:${size}px`;
  if (PHOTO.test(pic || '')) return `<img class="ava" style="${st}" src="${pic}" alt="">`;
  const m = /^i:(\d+)$/.exec(pic || ''), ic = m && I[+m[1]];
  if (ic) return `<svg class="ava" style="${st}" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${ic[0]}"/>${ic[1]}</svg>`;
  const ch = ([...String(name || '?').trim()][0] || '?').toLocaleUpperCase('az').replace(/[&<>"']/g, '?');
  return `<span class="ava let" style="${st};font-size:${Math.round(size * 0.45)}px" aria-hidden="true">${ch}</span>`;
}
// Şəkli telefonda kiçildirik: yer az tutur, şəkildəki məkan (GPS) məlumatı da silinir.
export async function shrink(file, max, limit, square) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('şəkil açılmadı')); i.src = url; });
    let sx = 0, sy = 0, w = im.naturalWidth, h = im.naturalHeight;
    if (!w || !h) throw new Error('şəkil açılmadı');
    if (square) { const s = Math.min(w, h); sx = (w - s) / 2; sy = (h - s) / 2; w = h = s; }
    let k = Math.min(1, max / Math.max(w, h)), q = 0.78;
    for (let n = 0; n < 10; n++) {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, sx, sy, w, h, 0, 0, c.width, c.height);
      const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', q));
      if (b && b.size <= limit) return b;
      q > 0.5 ? (q -= 0.1) : (k *= 0.8);
    }
    throw new Error('şəkil çox böyükdür');
  } finally { URL.revokeObjectURL(url); }
}
export const toData = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
