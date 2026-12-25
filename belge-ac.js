/* Evrakı Drive bağlantısı yerine girişle sunucudan açar ve sayfanın içinde gösterir (24.12.2026).
   Kapanış Formu, Matbu ve Yer Gösterme sayfaları kullanır. Sayfa window.BELGE_PIN işlevini tanımlar (o an girişli kişinin PIN'i).
   Evrak açılamazsa Drive bağlantısı gösterilir. */
(function () {
  var UC = 'https://script.google.com/macros/s/AKfycby3N2cq5LI99_UgjzlxIjZr7looJz88Rft-BJ9E5ZgP9-ZmUEmoXARoIm717JAmTGuD/exec';
  var KOK = document.currentScript.src.replace(/belge-ac\.js.*$/, 'pdfjs/');
  var ort = null, blobUrl = '', sira = 0;

  function el(tag, stil, metin) { var x = document.createElement(tag); x.style.cssText = stil; if (metin) x.textContent = metin; return x; }
  var DUGME = 'border:0;border-radius:9px;padding:9px 13px;font:600 14px system-ui,sans-serif;cursor:pointer;text-decoration:none;white-space:nowrap;';

  function kapat() {
    sira++;
    if (ort) { ort.remove(); ort = null; document.removeEventListener('keydown', tus); }
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = ''; }
  }
  function tus(e) { if (e.key === 'Escape') kapat(); }

  function ac(drive) {
    kapat();
    ort = el('div', 'position:fixed;inset:0;z-index:2147483000;background:#2b2f36;display:flex;flex-direction:column');
    ort.setAttribute('role', 'dialog'); ort.setAttribute('aria-label', 'Evrak'); ort.id = 'belgeOrt';
    var ust = el('div', 'display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;background:#12275C;color:#fff');
    var ad = el('b', 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 14px system-ui,sans-serif', 'Evrak açılıyor…');
    var indir = el('button', DUGME + 'background:#fff;color:#12275C;display:none', 'İndir');
    var kpt = el('button', DUGME + 'background:rgba(255,255,255,.18);color:#fff', 'Kapat');
    kpt.type = indir.type = 'button'; kpt.onclick = kapat;
    var govde = el('div', 'flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px;text-align:center;color:#fff;font:15px system-ui,sans-serif');
    ust.append(ad, indir, kpt); ort.append(ust, govde); document.body.appendChild(ort);
    document.addEventListener('keydown', tus);
    return { ad: ad, indir: indir, govde: govde, drive: drive, no: sira };
  }
  function driveGoster(p, metin) {
    p.govde.textContent = '';
    var a = el('a', DUGME + 'display:inline-block;background:#fff;color:#12275C;margin-top:14px', "Drive'da aç");
    a.href = p.drive; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('data-drive', '1');
    p.govde.append(el('p', 'margin-top:28vh', metin), a);
  }
  function pdfYukle() {
    if (window.pdfjsLib) return Promise.resolve();
    return new Promise(function (tamam, hata) {
      var s = document.createElement('script'); s.src = KOK + 'pdf.min.js'; s.onload = function () { tamam(); }; s.onerror = function () { hata(new Error('görüntüleyici yüklenemedi')); };
      document.head.appendChild(s);
    }).then(function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = KOK + 'pdf.worker.min.js'; });
  }
  function pdfCiz(p, bayt) {
    return pdfYukle().then(function () { return window.pdfjsLib.getDocument({ data: bayt, useSystemFonts: true }).promise; }).then(function (d) {
      p.govde.textContent = '';
      var en = Math.min(p.govde.clientWidth - 24, 900), kat = Math.min(window.devicePixelRatio || 1, 2), s = Promise.resolve();
      for (var i = 1; i <= d.numPages; i++) (function (n) {
        s = s.then(function () { return p.no === sira ? d.getPage(n) : null; }).then(function (sf) {
          if (!sf) return;
          var v = sf.getViewport({ scale: en / sf.getViewport({ scale: 1 }).width * kat }), c = document.createElement('canvas');
          c.width = v.width; c.height = v.height; c.style.cssText = 'display:block;margin:0 auto 12px;background:#fff;width:' + en + 'px';
          p.govde.appendChild(c);
          return sf.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
        });
      })(i);
      return s;
    });
  }
  function indirBagla(p, blob, ad) {
    p.indir.style.display = '';
    p.indir.onclick = function () {
      var f = null; try { f = new File([blob], ad, { type: blob.type }); } catch (e) {}
      // iPhone ana ekran uygulamasında indirme yok: paylaş penceresinden kaydedilir / gönderilir
      if (f && /iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function () {}); return; }
      var a = document.createElement('a'); a.href = blobUrl; a.download = ad; document.body.appendChild(a); a.click(); a.remove();
    };
  }

  /* Evrak hazırlanırken sayfa kullanılabilir kalır: altta küçük bir bilgi kutusu, "Vazgeç" ve gecikirse "Drive'da aç" */
  var kutu = null, kutuSaat = 0, istek = null;
  function kutuKapat() { clearInterval(kutuSaat); if (kutu) { kutu.remove(); kutu = null; } }
  function vazgec() { sira++; if (istek) { istek.abort(); istek = null; } kutuKapat(); }
  function kutuAc(drive) {
    var bas = Date.now();
    kutu = el('div', 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom));z-index:2147483000;box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px);display:flex;align-items:center;gap:8px;background:#12275C;color:#fff;border-radius:14px;padding:10px 12px 10px 16px;box-shadow:0 10px 30px rgba(0,0,0,.35)');
    kutu.id = 'belgeKutu'; kutu.setAttribute('role', 'status');
    var yazi = el('span', 'font:600 14px system-ui,sans-serif', 'Evrak hazırlanıyor…');
    var d = el('a', DUGME + 'background:#fff;color:#12275C;display:none', "Drive'da aç"); d.href = drive; d.target = '_blank'; d.rel = 'noopener'; d.setAttribute('data-drive', '1');
    var v = el('button', DUGME + 'background:rgba(255,255,255,.18);color:#fff', 'Vazgeç'); v.type = 'button'; v.onclick = vazgec;
    kutu.append(yazi, d, v); document.body.appendChild(kutu);
    kutuSaat = setInterval(function () {
      var sn = Math.round((Date.now() - bas) / 1000);
      yazi.textContent = 'Evrak hazırlanıyor… ' + sn + ' sn';
      if (sn >= 12) d.style.display = '';
    }, 1000);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="drive.google.com/file/d/"]');
    if (!a || a.hasAttribute('data-drive')) return;
    var m = /\/file\/d\/([\w-]+)/.exec(a.href), pin = window.BELGE_PIN ? window.BELGE_PIN() : '';
    if (!m || !pin) return;
    e.preventDefault(); e.stopPropagation();
    vazgec(); kapat();
    var drive = a.href, no = sira, sure = 0;
    kutuAc(drive);
    istek = window.AbortController ? new AbortController() : null;
    if (istek) sure = setTimeout(function (i) { i.abort(); }, 120000, istek);   // şirket evrakında 26 MB'lık dosya var
    fetch(UC, { method: 'POST', body: new URLSearchParams({ action: 'belgeAc', pin: pin, id: m[1] }), redirect: 'follow', signal: istek ? istek.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        clearTimeout(sure);
        if (no !== sira) return;
        if (!j || !j.ok) throw new Error((j && j.error) || 'açılamadı');
        var s = atob(j.b64), u8 = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
        kutuKapat(); istek = null;
        // data-indir: bilgisayarda doğrudan iner; telefonda paylaş penceresi dokunuş istediğinden evrak açılır, İndir oradadır
        if (a.hasAttribute('data-indir') && !/iPhone|iPad|Android/i.test(navigator.userAgent)) {
          var u = URL.createObjectURL(new Blob([u8], { type: j.tip })), i2 = document.createElement('a');
          i2.href = u; i2.download = j.ad; document.body.appendChild(i2); i2.click(); i2.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
          return;
        }
        var p = ac(drive), blob = new Blob([u8], { type: j.tip });
        blobUrl = URL.createObjectURL(blob); p.ad.textContent = j.ad; indirBagla(p, blob, j.ad);
        if (/pdf/i.test(j.tip)) return pdfCiz(p, u8).catch(function (h) { console.warn('belge-ac', h); if (p.no === sira) driveGoster(p, 'Evrak burada gösterilemedi, "İndir" ile de açılabilir.'); });
        if (j.onizleme || /^image\/(jpe?g|png|webp|gif)/i.test(j.tip)) { var g = el('img', 'max-width:100%;background:#fff'); g.alt = j.ad; g.src = j.onizleme || blobUrl; p.govde.appendChild(g); }
        else p.govde.appendChild(el('p', 'margin-top:28vh', 'Bu dosya türü burada gösterilemiyor, "İndir" ile açılabilir.'));
      })
      .catch(function (h) {
        clearTimeout(sure); console.warn('belge-ac', h);
        if (no !== sira) return;   // kullanıcı vazgeçti ya da başka evraka geçti
        kutuKapat(); istek = null;
        var p = ac(drive); p.ad.textContent = 'Evrak'; driveGoster(p, 'Evrak burada açılamadı.');
      });
  }, true);
})();
