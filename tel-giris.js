/* Telefon kutuları her yerde 0 ( 530 ) 445 44 61 biçiminde (Umut 22.12: "telefonlar 0 ( 000 ) 000 00 00 formatında olsun").
   type="tel" ya da inputmode="tel" olan kutular yazarken kendiliğinden biçimlenir.
   Sayfa kodu ve kayıtlar eskisi gibi kalsın diye kutunun .value'su eski yazımı döner: 0530 445 44 61
   (data-tel="parantez" ise 0 (530) 445 44 61). + ya da 00 ile başlayan yurt dışı numarasına dokunulmaz.
   Kapatmak için data-tel="0". Metin olarak yazmak için: TELF(numara). */
(function () {
  if (window.TELF) return;
  var D = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function rakam(v) {
    var d = String(v == null ? '' : v).replace(/\D/g, '');
    if (d.indexOf('0090') === 0) d = d.slice(4);
    if (d.indexOf('90') === 0 && d.length > 10) d = d.slice(2);
    if (d && d[0] !== '0') d = '0' + d;
    return d.slice(0, 11);
  }
  function yabanci(v) { var s = String(v || '').trim(), d = s.replace(/\D/g, ''); return (s[0] === '+' && !/^90\d{10}$/.test(d)) || (d.indexOf('00') === 0 && !/^0090\d{10}$/.test(d)); }
  function bicim(v) {
    if (yabanci(v)) return String(v);
    var d = rakam(v); if (d.length < 2) return d;
    return '0 ( ' + d.slice(1, 4) + (d.length > 3 ? ' )' : '') + (d.length > 4 ? ' ' + d.slice(4, 7) : '') + (d.length > 7 ? ' ' + d.slice(7, 9) : '') + (d.length > 9 ? ' ' + d.slice(9) : '');
  }
  function eski(v, par) {   // koda ve kayda giden yazım
    if (yabanci(v)) return String(v);
    var d = rakam(v); if (!par) return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9)].filter(Boolean).join(' ');
    return d.length < 2 ? d : '0 (' + d.slice(1, 4) + (d.length > 4 ? ') ' + d.slice(4, 7) : '') + (d.length > 7 ? ' ' + d.slice(7, 9) : '') + (d.length > 9 ? ' ' + d.slice(9) : '');
  }
  /* Ekrana yazılan numara: tam bir Türkiye numarası değilse olduğu gibi kalır */
  window.TELF = function (t) { var s = String(t == null ? '' : t).trim(); return /^[\d\s()+\-.]+$/.test(s) && /^(00)?(90)?0?[2-58]\d{9}$/.test(s.replace(/\D/g, '')) && !yabanci(s) ? bicim(s) : s; };
  function kapali(el) { return el.dataset.tel === '0'; }
  function uygun(el) {
    if (!el || el.tagName !== 'INPUT' || /pin|kod/i.test(el.id) || (el.maxLength > 0 && el.maxLength < 11)) return false;
    var ty = (el.getAttribute('type') || 'text').toLowerCase();
    return ty === 'tel' || (ty === 'text' && el.getAttribute('inputmode') === 'tel');
  }
  function koy(el, v) { var y = kapali(el) ? String(v == null ? '' : v) : bicim(v); el.__telSon = y.replace(/\D/g, ''); if (D.get.call(el) !== y) D.set.call(el, y); }   // aynıysa dokunma, imleç kaymasın
  function bagla(el) {
    if (el.__tel) return; el.__tel = 1;
    Object.defineProperty(el, 'value', { configurable: true,
      get: function () { var v = D.get.call(this); return kapali(this) ? v : eski(v, this.dataset.tel === 'parantez'); },
      set: function (v) { koy(this, v); } });
    var g = D.get.call(el); if (g) koy(el, g);
  }
  function tara() { document.querySelectorAll('input').forEach(function (el) { if (!el.__tel && uygun(el)) bagla(el); }); }
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el || el.tagName !== 'INPUT') return;
    if (!el.__tel) { if (!uygun(el)) return; bagla(el); }
    if (kapali(el)) return;
    var v = D.get.call(el), i = el.selectionStart == null ? v.length : el.selectionStart, h = v.replace(/\D/g, ''), sol = v.slice(0, i).replace(/\D/g, '').length, sonda = sol === h.length;
    if (yabanci(v)) { el.__telSon = h; return; }
    if (e.inputType === 'deleteContentBackward' && h && h === el.__telSon && sol) { v = h.slice(0, sol - 1) + h.slice(sol); h = v; sol--; }   // parantezin ya da boşluğun üstünden silindi: rakamı sil
    var y = bicim(v), yh = y.replace(/\D/g, ''); el.__telSon = yh;
    if (y === D.get.call(el)) return;
    D.set.call(el, y);
    var k = y.length;
    if (!sonda) { sol = Math.max(0, sol + (h[0] !== '0' && yh[0] === '0' ? 1 : 0)); for (var n = 0, j = 0; j <= y.length; j++) { if (n >= sol) { k = j; break; } if (/\d/.test(y[j] || '')) n++; } }
    try { el.setSelectionRange(k, k); } catch (x) {}
  }, true);
  var bekle = 0;
  function basla() { tara(); new MutationObserver(function (m) { if (!bekle && m.some(function (x) { return x.addedNodes.length; })) { bekle = 1; requestAnimationFrame(function () { bekle = 0; tara(); }); } }).observe(document.body, { childList: true, subtree: true }); }
  if (document.body) basla(); else document.addEventListener('DOMContentLoaded', basla);
})();
