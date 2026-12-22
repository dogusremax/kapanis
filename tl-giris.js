/* Para kutuları her yerde 1.000.000 biçiminde (Umut 15.12: "her yerde rakamlar 1.000.000 TL formatında").
   Etiketi TL / fiyat / bedel / tutar / kira / kapora / aidat / gelir / peşinat / bütçe / hedef olan kutular yazarken noktayla ayrılır.
   Sayfa kodu eskisi gibi çalışsın diye kutunun .value'su noktasız rakam döner (1.500.000 görünür, kod 1500000 okur).
   Elle seçmek için: data-tl (aç) ya da data-tl="0" (kapat).
   Sonuna TL (Umut 22.12: "fiyatlar 0.000.000 TL"): sayfa etikete data-ek="TL" yazarsa kutuda 1.250.000 TL görünür, .value yine 1250000'dir.
   Başka para birimi: data-tl-birim="USD" (boş = birim yazma) ya da data-tl-para="#secim" (birimi o seçim kutusundan al). */
(function () {
  if (window.__tlGiris) return; window.__tlGiris = 1;
  var EK = (document.currentScript && document.currentScript.dataset.ek) || '';
  var D = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  var EVET = /\bTL\b|₺|fiyat|bedel|tutar|kapora|kira\b|kirası|aidat|depozito|gelir|peşinat|bütçe|butce|hedef|ciro|komisyon tutar|ödeme tutar|miktar/i;
  var HAYIR = /%|oran|yüzde|m²|m2|metrekare|\(ay\)|vade|gün|adet|yıl|kat\b|telefon|\btel\b|no\b|numara|pin|tc|kimlik|iban|posta|saat|kaç/i;
  function etiket(el) {
    var t = [el.getAttribute('aria-label'), el.placeholder, el.name, el.id].join(' ');
    var l = el.closest('label'); if (l) t = l.textContent + ' ' + t;
    if (el.id) { try { var f = document.querySelector('label[for="' + CSS.escape(el.id) + '"]'); if (f) t = f.textContent + ' ' + t; } catch (e) {} }
    var p = el.previousElementSibling; if (p && /^(SPAN|LABEL|B|SMALL|DIV|P)$/.test(p.tagName)) t = p.textContent + ' ' + t;
    if (!l && el.parentElement) { var s = el.parentElement.querySelector('.etiket,span,label'); if (s && s !== el) t = s.textContent + ' ' + t; }
    return t;
  }
  function uygun(el) {
    if (!el || el.tagName !== 'INPUT' || el.readOnly && !el.dataset.tl) return false;
    if (el.dataset.tl === '0' || el.classList.contains('para')) return false;   // .para: sayfa kendi biçimliyor (hesaplama.html)
    if (el.dataset.tl != null) return true;
    var ty = (el.getAttribute('type') || 'text').toLowerCase(); if (ty !== 'text' && ty !== 'number' && ty !== 'tel') return false;
    if (ty === 'tel' && !/numeric|decimal/.test(el.inputMode || '')) return false;
    var t = etiket(el).slice(0, 300); if (HAYIR.test(t.replace(/\(TL\)/g, ''))) return false;
    return EVET.test(t) && (ty === 'number' || /numeric|decimal/.test(el.inputMode || '') || /\bTL\b|₺/.test(t));
  }
  function paraSec(el) { try { var k = el.dataset.tlPara; return k ? (el.form || document).querySelector(k) || document.querySelector(k) : null; } catch (e) { return null; } }
  function birim(el) {
    if (!EK) return '';
    if (el.dataset.tlBirim != null) return el.dataset.tlBirim;
    var s = paraSec(el); if (s) return /^(TL|USD|EUR|GBP|gram|gr)$/i.test(s.value) ? s.value : '';
    return EK;
  }
  function sade(v, b) { v = String(v == null ? '' : v); return b ? v.split(b).join('') : v; }   // birimi ayıkla
  function goster(el, v) { var b = birim(el), y = bicim(sade(v, b)); return y && b ? y + ' ' + b : y; }
  function koy(el, v) { var y = goster(el, v); el.__tlSon = cek(y); if (D.get.call(el) !== y) D.set.call(el, y); }   // aynıysa dokunma, imleç kaymasın
  function cek(s) { return String(s || '').replace(/[^\d,]/g, ''); }
  function bicim(v) {
    var s = String(v == null ? '' : v).trim(); if (!s) return '';
    if (/^-?\d+\.\d{1,2}$/.test(s)) s = s.replace('.', ',');   // kodun yazdığı 1500000.5
    var eksi = /^-/.test(s), vi = s.indexOf(','), tam = (vi < 0 ? s : s.slice(0, vi)).replace(/\D/g, ''), ks = vi < 0 ? '' : s.slice(vi + 1).replace(/\D/g, '').slice(0, 2);
    tam = tam.replace(/^0+(?=\d)/, '');
    var out = tam.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (eksi && out ? '-' : '') + out + (vi >= 0 && out ? ',' + ks : '');
  }
  function ham(s) { return String(s || '').replace(/\./g, '').replace(/\s*[^\d,\s-]+\s*$/, ''); }   // virgüllü kuruş, elle yazıldığı gibi kalır
  function bagla(el) {
    if (el.__tl) return; el.__tl = 1;
    if ((el.getAttribute('type') || '').toLowerCase() === 'number') { el.setAttribute('type', 'text'); if (!el.inputMode) el.inputMode = 'numeric'; }
    else if (!el.inputMode) el.inputMode = 'numeric';
    Object.defineProperty(el, 'value', { configurable: true,
      get: function () { return ham(D.get.call(this)); },
      set: function (v) { koy(this, v); } });
    var g = D.get.call(el); if (g) koy(el, g);
    var s = paraSec(el); if (s) s.addEventListener('change', function () { if (el.__tlSon) koy(el, ham(D.get.call(el))); });
  }
  function tara() { try { document.querySelectorAll('input').forEach(function (el) { if (el.__tl || el.__tlYok) return; if (uygun(el)) bagla(el); else el.__tlYok = 1; }); } catch (e) {} }
  var bekle = 0; function sonra() { if (bekle) return; bekle = 1; requestAnimationFrame(function () { bekle = 0; tara(); }); }
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el || el.tagName !== 'INPUT') return;
    if (!el.__tl) { if (el.__tlYok || !uygun(el)) return; bagla(el); }
    var once = D.get.call(el), imlec = el.selectionStart == null ? once.length : el.selectionStart;
    var c = cek(once), sol = cek(once.slice(0, imlec)).length;
    if (e.inputType === 'deleteContentBackward' && c && c === el.__tlSon && sol) { once = c.slice(0, sol - 1) + c.slice(sol); sol--; }   // TL'nin ya da noktanın üstünden silindi: rakamı sil
    var yeni = goster(el, once.replace(/\./g, ''));   // noktalar bizim: 12.507'den bir rakam silinince kalan 12.50 kuruş sanılmasın
    el.__tlSon = cek(yeni);
    if (yeni === D.get.call(el)) return;
    D.set.call(el, yeni);
    var i = 0, n = 0; while (i < yeni.length && n < sol) { if (/[\d,]/.test(yeni[i])) n++; i++; }
    try { el.setSelectionRange(i, i); } catch (x) {}
  }, true);
  document.addEventListener('beforeinput', function (e) {   // noktanın üstünden silerken rakamı sil (yoksa nokta geri gelir, imleç takılır)
    var el = e.target; if (!el || !el.__tl || el.selectionStart !== el.selectionEnd) return;
    var v = D.get.call(el), i = el.selectionStart;
    if (e.inputType === 'deleteContentBackward' && v[i - 1] === '.') el.setSelectionRange(i - 1, i - 1);
    else if (e.inputType === 'deleteContentForward' && v[i] === '.') el.setSelectionRange(i + 1, i + 1);
  }, true);
  function basla() { tara(); new MutationObserver(function (m) { for (var i = 0; i < m.length; i++) if (m[i].addedNodes.length) { sonra(); return; } }).observe(document.body, { childList: true, subtree: true }); }
  if (document.body) basla(); else document.addEventListener('DOMContentLoaded', basla);
  window.TL_BICIM = bicim;
})();
