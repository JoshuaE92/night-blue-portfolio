/* Mobile audit: run in the browser at a phone width.
     await fetch('/tools/mobile-audit.js').then(r => r.text()).then(eval); mobileAudit()
   Reports things wider than the window, tap targets under 44px, and text under 12px. */
window.mobileAudit = function mobileAudit() {
  const W = innerWidth, out = { width: W, pageWidth: document.documentElement.scrollWidth, wide: [], tiny: [], text: [] };
  const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const nm = el => el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  // clipped by an ancestor with overflow hidden/auto? then it can't widen the page
  const clipped = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowX; if (o !== 'visible') return true; } return false; };
  document.querySelectorAll('body *').forEach(el => {
    if (!vis(el)) return;
    const r = el.getBoundingClientRect();
    if ((r.right > W + 1 || r.left < -1) && !clipped(el)) out.wide.push(`${nm(el)} ${Math.round(r.left)}..${Math.round(r.right)}`);
    if (el.matches('a, button, input, select, [role=button], summary')) {
      if (r.width < 44 || r.height < 44) out.tiny.push(`${nm(el)} "${(el.textContent || el.ariaLabel || '').trim().slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    const t = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (t && parseFloat(getComputedStyle(el).fontSize) < 12) out.text.push(`${nm(el)} ${getComputedStyle(el).fontSize}`);
  });
  const dedupe = a => [...new Set(a)];
  out.wide = dedupe(out.wide).slice(0, 25); out.tinyCount = out.tiny.length; out.tiny = dedupe(out.tiny).slice(0, 25);
  out.textCount = out.text.length; out.text = dedupe(out.text).slice(0, 15);
  return out;
};
