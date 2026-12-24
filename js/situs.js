const WA = ''; // Nomor WhatsApp desa, contoh: '6281234567890'. Kosong = tombol "Salin pesan".

{
  const $ = (s, e = document) => e.querySelector(s);
  const $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const kurangi = matchMedia('(prefers-reduced-motion: reduce)');
  const jepit = (n, a, b) => Math.min(b, Math.max(a, n));
  // Satu bagian yang gagal tidak boleh mematikan bagian lain.
  const coba = (f) => { try { f(); } catch (e) { console.error(e); } };

  /* Kepala dan menu */
  coba(() => {
    const kepala = $('#kepala'), tombol = $('#tombol-menu');
    const buka = (ya) => {
      kepala.classList.toggle('buka-menu', ya);
      tombol.setAttribute('aria-expanded', ya);
      tombol.textContent = ya ? 'Tutup' : 'Menu';
    };
    tombol.onclick = () => buka(!kepala.classList.contains('buka-menu'));
    $('#menu').addEventListener('click', (e) => { if (e.target.closest('a')) buka(false); });
    document.addEventListener('click', (e) => { if (!kepala.contains(e.target)) buka(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && kepala.classList.contains('buka-menu')) { buka(false); tombol.focus(); }
    });
    new IntersectionObserver(([x]) => kepala.classList.toggle('di-foto', x.isIntersecting)).observe($('.konsep'));
  });

  /* Layanan: pilih kelompok, cari, salin pesan */
  coba(() => {
    const baris = $$('#daftar-layanan > li'), cari = $('#cari'), kabar = $('#kabar-cari'), pilihan = $$('[data-pilih]');
    let grup = 'warga';
    const tampil = () => {
      const q = cari.value.trim().toLowerCase();
      let n = 0;
      for (const li of baris) {
        const ada = q ? $('summary, a', li).textContent.toLowerCase().includes(q) : li.dataset.g === grup;
        li.hidden = !ada;
        n += ada;
      }
      kabar.textContent = !q ? '' : n ? `${n} hasil` : 'Tidak ditemukan. Coba kata lain, atau tanyakan langsung ke kantor desa.';
      for (const b of pilihan) b.setAttribute('aria-pressed', !q && b.dataset.pilih === grup);
    };
    cari.oninput = tampil;
    $('#form-cari').onsubmit = (e) => {
      e.preventDefault();
      $('summary, a', baris.find((li) => !li.hidden) || cari.form)?.focus();
    };
    for (const b of pilihan) b.onclick = () => { grup = b.dataset.pilih; cari.value = ''; tampil(); };
    tampil();

    // Isi layanan yang dibuka pindah ke panel selebar halaman di bawah baris ikon.
    const panel = $('#panel'), rinci = $$('details', $('#daftar-layanan')).map((d) => [d, $('.urus', d)]);
    const atur = () => { for (const [d, isi] of rinci) (d.open && !d.closest('li').hidden ? panel : d).append(isi); };
    for (const [d] of rinci) d.addEventListener('toggle', atur);
    cari.addEventListener('input', atur);
    for (const b of pilihan) b.addEventListener('click', atur);

    for (const b of $$('.salin')) {
      const kutipan = $('blockquote', b.closest('.urus'));
      if (WA) {
        const a = document.createElement('a');
        a.className = 'kirim';
        a.href = `https://wa.me/${WA}?text=${encodeURIComponent(kutipan.textContent)}`;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = 'Kirim lewat WhatsApp';
        b.replaceWith(a);
        continue;
      }
      b.onclick = async () => {
        try {
          await navigator.clipboard.writeText(kutipan.textContent);
          b.textContent = 'Pesan tersalin';
        } catch {
          getSelection().selectAllChildren(kutipan);
          b.textContent = 'Pesan ditandai, salin manual';
        }
        setTimeout(() => { b.textContent = 'Salin pesan'; }, 2500);
      };
    }
    if (WA) $('#nomor').textContent = '+' + WA;

    // Tanya kantor desa: salin tulisan, atau buka WhatsApp kalau nomornya sudah diisi.
    const tanya = $('#isi-tanya'), status = $('#status-tanya');
    if (WA) { $('#tanya button').textContent = 'Kirim lewat WhatsApp'; status.textContent = 'WhatsApp terbuka dengan pesan Anda.'; }
    $('#tanya').onsubmit = async (e) => {
      e.preventDefault();
      const teks = tanya.value.trim();
      if (!teks) { status.textContent = 'Tulis dulu pertanyaannya.'; tanya.focus(); return; }
      if (WA) { open(`https://wa.me/${WA}?text=${encodeURIComponent(teks)}`, '_blank', 'noopener'); return; }
      try {
        await navigator.clipboard.writeText(teks);
        status.textContent = 'Pesan tersalin. Kirim lewat Instagram desa atau bawa ke kantor desa.';
      } catch {
        tanya.select();
        status.textContent = 'Pesan ditandai, salin manual.';
      }
    };
    for (const a of $$('[data-tanya]')) a.addEventListener('click', () => { tanya.value = a.dataset.tanya; });
  });

  /* Kartu geser: tombol panah dan saringan */
  coba(() => {
    const pasang = (rel, mundur, maju) => {
      const tandai = () => {
        mundur.disabled = rel.scrollLeft < 4;
        maju.disabled = rel.scrollLeft > rel.scrollWidth - rel.clientWidth - 4;
      };
      const geser = (arah) => {
        const lebar = $('li:not([hidden])', rel).offsetWidth + 16;
        rel.scrollBy({ left: arah * lebar * Math.max(1, Math.floor(rel.clientWidth / lebar) - 1), behavior: kurangi.matches ? 'instant' : 'smooth' });
      };
      mundur.onclick = () => geser(-1);
      maju.onclick = () => geser(1);
      rel.addEventListener('scroll', tandai, { passive: true });
      new ResizeObserver(tandai).observe(rel);
      return tandai;
    };
    const rel = $('#rel-kabar'), tandai = pasang(rel, $('#kabar-mundur'), $('#kabar-maju')), saring = $$('[data-saring]');
    pasang($('#rel-produk'), $('#produk-mundur'), $('#produk-maju'));
    const pakai = (jenis) => {
      for (const li of rel.children) li.hidden = !!jenis && li.dataset.j !== jenis;
      for (const b of saring) b.setAttribute('aria-pressed', b.dataset.saring === jenis);
      rel.scrollTo({ left: 0, behavior: 'instant' });
      tandai();
    };
    for (const b of saring) b.onclick = () => pakai(b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.saring);
    for (const a of $$('a[href="#agenda"]')) a.addEventListener('click', (e) => {
      e.preventDefault();
      pakai('agenda');
      $('#kabar').scrollIntoView();
    });
  });

  /* Huruf judul tumbuh dari pangkalnya mengikuti scroll, seperti batang padi */
  coba(() => {
    const judul = $$('main h2');
    let batas = [], antre = 0;
    const gambar = () => {
      antre = 0;
      judul.forEach((el, n) => {
        const [awal, akhir] = batas[n], p = kurangi.matches ? 1 : jepit((scrollY - awal) / Math.max(1, akhir - awal), 0, 1);
        if (el.p !== p) el.style.setProperty('--p', el.p = p);
      });
    };
    const ukur = () => {
      const habis = document.documentElement.scrollHeight - innerHeight;
      batas = judul.map((el) => {
        const atas = el.getBoundingClientRect().top + scrollY;
        // Selesai sebelum judul sampai ke tempat baca, dan selalu selesai di ujung halaman.
        const akhir = Math.min(atas - innerHeight * .7, habis);
        return [Math.min(atas - innerHeight * .98, akhir - innerHeight * .16), akhir];
      });
      gambar();
    };
    const belah = () => {
      // Catat jarak antarhuruf asli dulu (kerning), karena hilang setelah huruf dipisah.
      const data = judul.map((el) => {
        const teks = el.textContent, r = document.createRange(), besar = parseFloat(getComputedStyle(el).fontSize);
        const kiri = [...teks].map((_, i) => { r.setStart(el.firstChild, i); r.setEnd(el.firstChild, i + 1); return r.getBoundingClientRect().left; });
        return { el, teks, kiri, besar };
      });
      for (const d of data) {
        const wadah = document.createElement('span');
        let kata = null;
        d.huruf = [...d.teks].map((c, i) => {
          if (c === ' ') { wadah.append(' '); kata = null; return null; }
          if (!kata) { kata = document.createElement('span'); kata.className = 'kata'; wadah.append(kata); }
          const h = document.createElement('span');
          h.className = 'h';
          h.textContent = c;
          h.style.setProperty('--u', (i / Math.max(1, d.teks.length - 1)).toFixed(3));
          kata.append(h);
          return h;
        });
        wadah.ariaHidden = 'true';
        d.el.setAttribute('aria-label', d.teks);
        d.el.replaceChildren(wadah);
      }
      for (const d of data) d.lebar = d.huruf.map((h) => h && h.offsetWidth && parseFloat(getComputedStyle(h).width));
      for (const d of data) d.huruf.forEach((h, i) => {
        if (h && d.huruf[i + 1]) h.style.marginRight = ((d.kiri[i + 1] - d.kiri[i] - d.lebar[i]) / d.besar).toFixed(4) + 'em';
      });
      ukur();
      addEventListener('scroll', () => { antre ||= requestAnimationFrame(gambar); }, { passive: true });
      new ResizeObserver(ukur).observe(document.body);
      addEventListener('resize', ukur);
      kurangi.addEventListener('change', gambar);
    };
    // Sebelum font siap, judul tetap tampil utuh sebagai teks biasa.
    document.fonts.load('900 40px Elsie').then(() => coba(belah), () => {});
  });

  /* Jalur Tenjolaut: garis rute mengikuti geseran kartu */
  coba(() => {
    const rute = $('#rute'), langkah = $('#langkah'), alam = $('#alam'), rel = $('#perhentian'), posisi = $('#posisi');
    const henti = $$('#perhentian > li'), titik = $$('.titik'), mundur = $('#mundur'), maju = $('#maju');
    const panjang = rute.getTotalLength();
    // Jarak tiap perhentian di sepanjang garis, dicari dari titik terdekat.
    const jarak = henti.map((li) => {
      let l = 0, dekat = Infinity;
      for (let s = 0; s <= panjang; s += 2) {
        const p = rute.getPointAtLength(s), d = Math.hypot(p.x - li.dataset.x, p.y - li.dataset.y);
        if (d < dekat) { dekat = d; l = s; }
      }
      return l;
    });
    jarak[0] = 0;
    jarak[jarak.length - 1] = panjang;
    rute.style.strokeDasharray = panjang;

    let aktif = -1, antre = 0, sisi = 0, lebar = 0, tinggi = 0;
    const ukur = () => {
      const kotak = alam.parentNode.getBoundingClientRect();
      sisi = alam.getBoundingClientRect().width;
      lebar = kotak.width;
      tinggi = kotak.height;
      gambar();
    };
    const gambar = () => {
      antre = 0;
      const f = jepit(rel.scrollLeft / rel.clientWidth, 0, henti.length - 1), dekat = Math.round(f), i = Math.min(Math.floor(f), henti.length - 2);
      const l = kurangi.matches ? jarak[dekat] : jarak[i] + (jarak[i + 1] - jarak[i]) * (f - i);
      rute.style.strokeDashoffset = panjang - l;
      const p = rute.getPointAtLength(l);
      langkah.setAttribute('transform', `translate(${p.x} ${p.y})`);
      // Geser peta supaya ujung garis tetap di tengah, tanpa melewati tepi peta.
      const x = jepit(lebar / 2 - p.x / 1000 * sisi, lebar - sisi, 0), y = jepit(tinggi / 2 - p.y / 1000 * sisi, tinggi - sisi, 0);
      alam.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (dekat === aktif) return;
      aktif = dekat;
      titik.forEach((a, n) => n === aktif ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'));
      posisi.textContent = `${aktif + 1} dari ${henti.length}`;
      mundur.disabled = aktif === 0;
      maju.disabled = aktif === henti.length - 1;
    };
    const ke = (n) => rel.scrollTo({ left: jepit(n, 0, henti.length - 1) * rel.clientWidth, behavior: kurangi.matches ? 'instant' : 'smooth' });
    mundur.onclick = () => ke(aktif - 1);
    maju.onclick = () => ke(aktif + 1);
    titik.forEach((a, n) => a.addEventListener('click', (e) => { e.preventDefault(); ke(n); }));
    for (const a of $$('#daftar-layanan a[href^="#perhentian-"]')) a.addEventListener('click', (e) => { e.preventDefault(); $('#jalur').scrollIntoView(); ke(a.hash.slice(-1) - 1); });
    rel.addEventListener('scroll', () => { antre ||= requestAnimationFrame(gambar); }, { passive: true });
    kurangi.addEventListener('change', gambar);
    new ResizeObserver(ukur).observe(rel);
    addEventListener('resize', ukur);
    ukur();
  });

  /* Galeri: membesar dari foto kecil, geser bawaan, panah, Esc, tombol kembali */
  coba(() => {
    const kotak = $('#galeri'), rel = $('#rel'), bingkai = $$('.bingkai'), posisi = $('#foto-posisi');
    const mundur = $('#foto-mundur'), maju = $('#foto-maju');
    if (!kotak.showModal) return; // tautan foto biasa tetap jalan
    let kini = 0, tuju = -1, punyaRiwayat = false, menutup = false, letak = null;
    // Saat riwayat mundur, browser bisa menggulir halaman sendiri; kembalikan ke tempat galeri dibuka.
    const jaga = () => { if (letak !== null && Math.abs(scrollY - letak) > .5) scrollTo({ top: letak, behavior: 'instant' }); };

    const foto = bingkai.map((a) => {
      const f = document.createElement('figure'), img = $('img', a).cloneNode(), c = document.createElement('figcaption'), s = document.createElement('strong'), t = document.createElement('p'), k = document.createElement('small');
      img.loading = 'lazy';
      s.textContent = $('h3', a.parentNode).textContent;
      k.textContent = `${$('.kecil', a.parentNode).textContent}. ${a.dataset.kredit}`;
      t.textContent = a.parentNode.lastElementChild.textContent;
      c.append(s, t, k);
      f.append(img, c);
      rel.append(f);
      return img;
    });

    const tandai = () => {
      posisi.textContent = `${kini + 1} dari ${foto.length}`;
      mundur.disabled = kini === 0;
      maju.disabled = kini === foto.length - 1;
    };
    const geser = (n, halus = true) => {
      tuju = kini = jepit(n, 0, foto.length - 1);
      rel.scrollTo({ left: kini * rel.clientWidth, behavior: halus && !kurangi.matches ? 'smooth' : 'instant' });
      tandai();
    };
    // Gerak dari kotak foto kecil ke tempatnya di galeri, atau sebaliknya.
    const lompat = (img, dari, arah) => {
      const b = img.getBoundingClientRect();
      const awal = `translate(${dari.left + dari.width / 2 - b.left - b.width / 2}px, ${dari.top + dari.height / 2 - b.top - b.height / 2}px) scale(${dari.width / b.width})`;
      const kunci = [{ transform: awal }, { transform: 'none' }];
      return img.animate(arah < 0 ? kunci.reverse() : kunci, { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)', fill: arah < 0 ? 'forwards' : 'none' });
    };
    const redup = (arah) => {
      const k = [{ opacity: 0 }, { opacity: 1 }], o = { duration: 220, fill: arah < 0 ? 'forwards' : 'none' };
      if (arah < 0) k.reverse();
      return [kotak.animate(k, { ...o, pseudoElement: '::backdrop' }), ...$$('figcaption, .bilah, #foto-tutup', kotak).map((e) => e.animate(k, o))];
    };

    const buka = (n, riwayat) => {
      if (kotak.open) return;
      const dari = $('img', bingkai[n]).getBoundingClientRect();
      letak = riwayat ? scrollY : null;
      kotak.showModal();
      geser(n, false);
      rel.focus({ preventScroll: true });
      if (riwayat) { location.hash = 'foto-' + (n + 1); punyaRiwayat = true; }
      if (!kurangi.matches && dari.width) { coba(() => redup(1)); lompat(foto[n], dari, 1); }
    };
    const tutup = async (dariKembali) => {
      if (!kotak.open || menutup) return;
      menutup = true;
      jaga();
      // Kartu dan peta menyusul ke foto yang terakhir dilihat.
      const kartu = $('#perhentian');
      kartu.scrollTo({ left: kini * kartu.clientWidth, behavior: 'instant' });
      if (!dariKembali) {
        if (punyaRiwayat) history.back();
        else history.replaceState(null, '', '#jalur');
      }
      punyaRiwayat = false;
      let gerak = [];
      if (!kurangi.matches) coba(() => {
        const ke = $('img', bingkai[kini]).getBoundingClientRect();
        gerak = redup(-1);
        if (ke.bottom > 0 && ke.top < innerHeight) gerak.push(lompat(foto[kini], ke, -1));
        else gerak.push(foto[kini].animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }));
      });
      await Promise.race([Promise.allSettled(gerak.map((g) => g.finished)), new Promise((r) => setTimeout(r, 600))]);
      kotak.close();
      jaga();
      gerak.forEach((g) => g.cancel());
      menutup = false;
    };

    bingkai.forEach((a, n) => a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      buka(n, true);
    }));
    mundur.onclick = () => geser(kini - 1);
    maju.onclick = () => geser(kini + 1);
    $('#foto-tutup').onclick = () => tutup();
    kotak.addEventListener('cancel', (e) => { e.preventDefault(); tutup(); });
    kotak.addEventListener('keydown', (e) => {
      const arah = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (arah) { e.preventDefault(); geser(kini + arah); }
    });
    rel.addEventListener('click', (e) => { if (e.target.tagName === 'FIGURE') tutup(); });
    rel.addEventListener('scroll', () => {
      const n = jepit(Math.round(rel.scrollLeft / rel.clientWidth), 0, foto.length - 1);
      if (tuju >= 0) { if (n === tuju) tuju = -1; return; }
      if (n !== kini) { kini = n; tandai(); }
    }, { passive: true });
    rel.addEventListener('pointerdown', () => { tuju = -1; });
    addEventListener('resize', () => { if (kotak.open) geser(kini, false); });
    const dariHash = () => /^#foto-([1-5])$/.exec(location.hash)?.[1];
    addEventListener('hashchange', () => { const n = dariHash(); if (n) buka(n - 1, false); else { jaga(); tutup(true); } });
    // Lepas penjagaan begitu pengguna menggulir sendiri.
    for (const j of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(j, () => { if (!kotak.open) letak = null; }, { passive: true, capture: true });
    if (dariHash()) buka(dariHash() - 1, false);
  });
}
