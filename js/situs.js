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

  // Cocokkan kata utuh lebih dulu. Untuk kata panjang, izinkan satu
  // huruf salah, hilang, berlebih, atau tertukar dengan tetangganya.
  const pecah = (teks) => teks.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .match(/[a-z0-9]+/g) || [];
  const mirip = (a, b) => {
    if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.length !== b.length) return a.length > b.length ?
      a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  };
  function cariLayanan(kata, indeks) {
    const cocok = (uji) => indeks.map((entri) => kata.every((k) => entri.some((s) => uji(k, s))));
    const tepat = cocok((k, s) => k === s);
    if (tepat.some(Boolean)) return tepat;
    const awalan = cocok((k, s) => k === s || (k.length >= 3 && s.startsWith(k)));
    if (awalan.some(Boolean)) return awalan;
    return cocok((k, s) => k === s || mirip(k, s));
  }

  // Hanya URL halaman yang dibagikan, tanpa parameter atau isi formulir.
  const salinTautan = async (tombol, hash) => {
    const url = new URL(location.href);
    url.search = '';
    url.hash = hash;
    if (!/^https?:$/.test(url.protocol)) return;
    try {
      await navigator.clipboard.writeText(url.href);
      tombol.textContent = 'Tersalin';
      clearTimeout(tombol.pulih);
      tombol.pulih = setTimeout(() => { tombol.textContent = 'Salin tautan'; }, 2000);
    } catch { window.prompt('Salin tautan ini', url.href); }
  };

  /* Layanan: pilih kelompok, cari, buka jawabannya */
  coba(() => {
    const daftar = $('#daftar-layanan'), baris = [...daftar.children], cari = $('#cari'), kabar = $('#kabar-cari'), pilihan = $$('[data-pilih]');
    const isiBaris = baris.map((li) => pecah([
      ...$$('strong, summary > span, a > span, dt', li).map((e) => e.textContent),
      li.dataset.kata || ''
    ].join(' ')));
    const rinci = $$('details', daftar).map((d) => [d, $('.urus', d)]), panel = document.createElement('li');
    panel.id = 'panel';
    let grup = 'warga';

    // Jawaban pindah ke panel selebar halaman, tepat di bawah baris ikon yang diketuk.
    let terbuka = null;
    const atur = () => {
      const kini = rinci.find(([d]) => d.open && !d.parentNode.hidden)?.[0] || null;
      if (kini === terbuka) return false;
      for (const [d, isi] of rinci) if (d !== kini) d.append(isi); else panel.replaceChildren(isi);
      if (kini) kini.parentNode.after(panel); else panel.remove();
      terbuka = kini;
      return true;
    };
    const tampil = () => {
      const kata = pecah(cari.value).filter((k) => !['cara','untuk','bagaimana','di','dan','apa','saya','ingin','mau','ke'].includes(k));
      const cocok = cariLayanan(kata, isiBaris);
      let n = 0;
      baris.forEach((li, i) => {
        const ada = kata.length ? cocok[i] : li.dataset.g === grup;
        li.hidden = !ada;
        n += ada;
      });
      kabar.textContent = !kata.length ? '' : n ? `${n} hasil` : 'Belum ada di sini. Coba kata lain, atau ';
      if (kata.length && !n) {
        const a = document.createElement('a');
        a.href = '#tanya';
        a.textContent = 'tanyakan ke kantor desa';
        a.dataset.tanya = 'Halo, saya ingin bertanya soal ' + cari.value.trim() + '.';
        kabar.append(a);
      }
      for (const b of pilihan) b.setAttribute('aria-pressed', !kata.length && b.dataset.pilih === grup);
      atur();
    };
    const lepas = () => {
      if (rinci.some(([d]) => location.hash === '#' + d.id)) history.replaceState(history.state, '', '#layanan');
    };
    cari.oninput = () => { lepas(); tampil(); };
    $('#form-cari').onsubmit = (e) => {
      e.preventDefault();
      if (!cari.value.trim()) return cari.focus();
      const pertama = baris.find((li) => !li.hidden);
      (pertama ? $('summary, a', pertama) : $('a', kabar))?.focus();
    };
    for (const b of pilihan) b.onclick = () => { lepas(); grup = b.dataset.pilih; cari.value = ''; tampil(); };
    for (const [d] of rinci) d.addEventListener('toggle', () => {
      if (d.open) for (const [x] of rinci) if (x !== d) x.open = false;
      const kini = rinci.find(([x]) => x.open)?.[0], atas = kini?.getBoundingClientRect().top;
      // Menutup yang lama dan membuka yang baru memicu dua kejadian; menggulir dua kali akan saling membatalkan.
      if (!atur()) return;
      lepas();
      if (!kini) return;
      // Ikon yang diketuk tetap di tempatnya, lalu jawabannya digulir sampai terlihat.
      const geser = kini.getBoundingClientRect().top - atas;
      if (geser) scrollBy({ top: geser, behavior: 'instant' });
      panel.scrollIntoView({ block: 'nearest' });
    });
    for (const [d, isi] of rinci) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bagikan';
      if (location.protocol === 'file:') b.hidden = true;
      b.textContent = 'Salin tautan';
      b.setAttribute('aria-live', 'polite');
      b.onclick = () => salinTautan(b, d.id);
      $('.aksi', isi).append(b);
    }
    const bukaLayanan = (hash) => {
      const d = rinci.find(([el]) => '#' + el.id === hash)?.[0];
      if (!d) return;
      grup = d.parentElement.dataset.g;
      cari.value = '';
      tampil();
      for (const [x] of rinci) x.open = x === d;
      atur();
      $('summary', d).focus({preventScroll:true});
      d.scrollIntoView({block:'start',behavior:'instant'});
    };
    for (const a of $$('a[href^="#layanan-"]')) a.addEventListener('click', (e) => {
      if (location.hash === a.hash) { e.preventDefault(); bukaLayanan(a.hash); }
    });
    addEventListener('hashchange', () => {
      if (!$('#galeri').open) bukaLayanan(location.hash);
    });
    tampil();
    bukaLayanan(location.hash);
  });

  /* Informasi kantor bersumber dari satu tempat di kaki halaman. */
  coba(() => {
    const jam = $('#jam'), apbdes = $('#apbdes a');
    if (!$('a', jam) && jam.textContent.trim()) $('#jam-panduan').textContent = jam.textContent;
    if (apbdes && /^https:\/\//i.test(apbdes.getAttribute('href'))) {
      $('#dokumen-anggaran').replaceChildren(apbdes.cloneNode(true));
    }
    const nomor = $('#nomor'), mentah = nomor.textContent.trim().replace(/[\s().-]/g, '');
    const angka = /^(?:\+?62|0)?8\d{8,11}$/.test(mentah) ? mentah.replace(/^(\+?62|0)/, '') : '';
    const wa = (teks) => 'https://wa.me/62' + angka + (teks ? '?text=' + encodeURIComponent(teks) : '');
    const tautan = (teks, href, kelas = '') => Object.assign(document.createElement('a'), { textContent: teks, href, className: kelas, target: '_blank', rel: 'noopener' });
    const salin = async (teks, tandai) => {
      try { await navigator.clipboard.writeText(teks); return true; } catch { tandai(); return false; }
    };
    if (angka) nomor.replaceChildren(tautan(nomor.textContent.trim(), wa()));
    else nomor.textContent = 'Belum terverifikasi';

    const dusun = $('#dusun'), pesanPos = $('blockquote', dusun.closest('.urus'));
    const perbaruiDusun = () => {
      pesanPos.textContent = 'Halo, kapan dan di mana posyandu berikutnya di ' +
        (dusun.value ? 'Dusun ' + dusun.value : 'Desa Padaasih') + '? Apa yang perlu dibawa?';
    };
    dusun.onchange = perbaruiDusun;
    perbaruiDusun();
    for (const b of $$('.salin')) {
      const kutipan = $('blockquote', b.closest('.urus'));
      if (angka) {
        const kirim = tautan('Buka WhatsApp', wa(kutipan.textContent), 'kirim');
        b.replaceWith(kirim);
        if (kutipan === pesanPos) dusun.addEventListener('change', () => { kirim.href = wa(kutipan.textContent); });
        continue;
      }
      const pulih = () => { b.textContent = 'Salin pesan'; };
      if (kutipan === pesanPos) dusun.addEventListener('change', pulih);
      b.onclick = async () => {
        const teks = kutipan.textContent;
        const ok = await salin(teks, () => getSelection().selectAllChildren(kutipan));
        if (kutipan.textContent !== teks) return;
        b.textContent = ok ? 'Pesan tersalin' : 'Pesan ditandai, salin manual';
        clearTimeout(b.pulih);
        b.pulih = setTimeout(pulih, 2500);
      };
    }

    const tanya = $('#isi-tanya'), status = $('#status-tanya'), pilihan = $('#pilihan-draf'), contoh = $('#contoh-draf');
    const petunjuk = angka ? 'Periksa pesan lalu kirim dari WhatsApp atau aplikasi email.' : status.textContent;
    if (angka) $('#tanya button[type="submit"]').textContent = 'Buka WhatsApp';
    const surel = $('#surel'), alamat = surel.href;
    const segarkan = () => {
      status.textContent = petunjuk;
      pilihan.hidden = true;
      surel.href = alamat;
    };
    tanya.addEventListener('input', segarkan);
    segarkan();
    const pakai = (pesan) => { tanya.value = pesan; segarkan(); tanya.focus(); };
    $('#ganti-draf').onclick = () => pakai(contoh.textContent);
    $('#jaga-draf').onclick = () => { segarkan(); tanya.focus(); };
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-tanya]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (tanya.value.trim() && tanya.value !== a.dataset.tanya) {
        contoh.textContent = a.dataset.tanya;
        pilihan.hidden = false;
        $('#jaga-draf').focus({preventScroll:true});
      } else pakai(a.dataset.tanya);
    });
    surel.onclick = () => {
      surel.href = alamat + '?subject=Pertanyaan%20Desa%20Padaasih&body=' + encodeURIComponent(tanya.value.trim());
    };
    $('#tanya').onsubmit = async (e) => {
      e.preventDefault();
      const teks = tanya.value.trim();
      if (!teks) { status.textContent = 'Tulis dulu pertanyaannya.'; tanya.focus(); return; }
      if (angka) { open(wa(teks), '_blank', 'noopener'); return; }
      const ok = await salin(teks, () => { if (tanya.value.trim() === teks) tanya.select(); });
      if (teks === tanya.value.trim()) status.textContent = ok ? 'Pesan tersalin. Tempel di Instagram desa atau email, lalu kirim.' : 'Pesan ditandai, salin manual.';
    };
  });

  /* Agenda: yang sudah lewat hilang, sisanya diberi kalender kecil */
  coba(() => {
    const hari = new Date().toLocaleDateString('sv-SE', {timeZone:'Asia/Jakarta'}); // tahun-bulan-tanggal, sama dengan isi datetime
    const BULAN = 'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split(' ');
    // Peringatan tahunan yang sudah lewat pindah ke tahun berikutnya, lalu agenda diurutkan lagi di tempatnya.
    for (const t of $$('.acara[data-tiap-tahun] time')) while (t.dateTime < hari) t.dateTime = `${+t.dateTime.slice(0, 4) + 1}${t.dateTime.slice(4)}`;
    const tempat = $$('.acara').map((li) => { li.removeAttribute('id'); const c = document.createComment(''); li.before(c); return c; });
    $$('.acara').sort((a, b) => $('time', a).dateTime.localeCompare($('time', b).dateTime)).forEach((li, n) => tempat[n].replaceWith(li));
    for (const t of $$('.acara time')) {
      const kartu = t.parentNode, [th, bl, tgl] = t.dateTime.split('-').map(Number);
      if (t.dateTime < hari) { kartu.remove(); continue; }
      const isi = [...'SSRKJSM'].map((h) => `<i>${h}</i>`);
      for (let n = (new Date(th, bl - 1, 1).getDay() + 6) % 7; n > 0; n--) isi.push('<span></span>');
      for (let n = 1; n <= new Date(th, bl, 0).getDate(); n++) isi.push(n === tgl ? `<b>${n}</b>` : `<span>${n}</span>`);
      kartu.insertAdjacentHTML('beforeend', `<div class="bulan" aria-hidden="true"><p>${BULAN[bl - 1]} ${th}</p><div>${isi.join('')}</div></div>`);
    }
    const awal = $('.acara');
    if (awal) awal.id = 'agenda'; else $('.saring').hidden = true;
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
    if (location.hash === '#agenda') {
      pakai($('.acara') ? 'agenda' : '');
      $('#kabar').scrollIntoView({behavior:'instant'});
    }
    for (const a of $$('a[href="#agenda"]')) a.addEventListener('click', (e) => {
      e.preventDefault();
      pakai($('.acara') ? 'agenda' : '');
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

  /* Profil lengkap */
  coba(() => {
    const tombol = $('#tombol-profil'), isi = $('#profil-lengkap');
    const buka = (ya) => {
      isi.hidden = !ya;
      tombol.setAttribute('aria-expanded', ya);
      tombol.textContent = ya ? 'Tutup profil' : 'Profil lengkap';
    };
    tombol.onclick = () => { buka(isi.hidden); if (!isi.hidden) isi.scrollIntoView({ block: 'nearest' }); };
    const dariAlamat = () => {
      if (location.hash === '#profil-lengkap') { buka(true); isi.scrollIntoView(); }
    };
    for (const a of $$('a[href="#profil-lengkap"]')) a.addEventListener('click', () => {
      buka(true);
    });
    buka(false);
    dariAlamat();
    addEventListener('hashchange', dariAlamat);
  });

  /* Jalur Tenjolaut: garis rute mengikuti geseran kartu */
  coba(() => {
    const rute = $('#rute'), langkah = $('#langkah'), rel = $('#perhentian'), posisi = $('#posisi');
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

    let aktif = -1, antre = 0;
    const gambar = () => {
      antre = 0;
      // Saat ukuran wadah berubah, tunggu ResizeObserver mendapat lebar yang bisa dipakai.
      if (!rel.clientWidth || henti.length < 2) return;
      const f = jepit(rel.scrollLeft / rel.clientWidth, 0, henti.length - 1), dekat = Math.round(f), i = Math.min(Math.floor(f), henti.length - 2);
      const l = kurangi.matches ? jarak[dekat] : jarak[i] + (jarak[i + 1] - jarak[i]) * (f - i);
      rute.style.strokeDashoffset = panjang - l;
      const p = rute.getPointAtLength(l);
      langkah.setAttribute('transform', `translate(${p.x} ${p.y})`);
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
    new ResizeObserver(gambar).observe(rel);
    gambar();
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
      img.sizes = '100vw';
      s.textContent = $('h3', a.parentNode).textContent;
      k.textContent = `${$('.kecil', a.parentNode).textContent}. ${a.dataset.kredit}`;
      t.textContent = a.parentNode.lastElementChild.textContent;
      c.append(s, t, k);
      f.append(img, c);
      rel.append(f);
      return img;
    });

    const bagikan = $('#foto-bagikan');
    if (location.protocol === 'file:') bagikan.hidden = true;
    bagikan.onclick = () => salinTautan(bagikan, 'foto-' + (kini + 1));
    const tandai = () => {
      const hash = '#foto-' + (kini + 1);
      if (kotak.open && !menutup && location.hash !== hash) history.replaceState(history.state, '', hash);
      bagikan.textContent = 'Salin tautan';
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
      const kecil = $('img', bingkai[n]), dari = kecil.getBoundingClientRect();
      // Selama foto besar masih diunduh, foto kecil yang sudah ada mengisi tempatnya.
      if (kecil.currentSrc) foto[n].style.background = `url("${kecil.currentSrc}") 0 0/100% 100%`;
      letak = riwayat ? scrollY : null;
      kotak.showModal();
      if (riwayat) { location.hash = 'foto-' + (n + 1); punyaRiwayat = true; }
      geser(n, false);
      rel.focus({ preventScroll: true });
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
      if (!kotak.open || menutup || !rel.clientWidth) return;
      const n = jepit(Math.round(rel.scrollLeft / rel.clientWidth), 0, foto.length - 1);
      if (tuju >= 0) { if (n === tuju) tuju = -1; return; }
      if (n !== kini) { kini = n; tandai(); }
    }, { passive: true });
    rel.addEventListener('pointerdown', () => { tuju = -1; });
    addEventListener('resize', () => { if (kotak.open) geser(kini, false); });
    const dariHash = () => {
      const n = Number(/^#foto-([1-9]\d*)$/.exec(location.hash)?.[1]);
      return n <= foto.length ? n : 0;
    };
    addEventListener('hashchange', () => { const n = dariHash(); if (n) buka(n - 1, false); else if (kotak.open) { jaga(); tutup(true); } });
    // Lepas penjagaan begitu pengguna menggulir sendiri.
    for (const j of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(j, () => { if (!kotak.open) letak = null; }, { passive: true, capture: true });
    if (dariHash()) {
      $('#jalur').scrollIntoView({ behavior: 'instant' }); // supaya setelah ditutup pengunjung berada di bagian fotonya
      buka(dariHash() - 1, false);
    }
  });

  document.documentElement.classList.add('siap');
}
