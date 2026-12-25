{
  const $ = (s, e = document) => e.querySelector(s);
  const $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const kurangi = matchMedia('(prefers-reduced-motion: reduce)');
  const jepit = (n, a, b) => Math.min(b, Math.max(a, n));
  // Satu bagian yang gagal tidak boleh mematikan bagian lain.
  const coba = (f) => { try { f(); } catch (e) { console.error(e); } };

  // Satu entri riwayat per tujuan. Pergeseran dalam satu bagian cukup mengganti fragmen.
  const alamatBagian = (id, tambah = false) => {
    const hash = '#' + id;
    if (location.hash !== hash) history[tambah ? 'pushState' : 'replaceState'](history.state, '', hash);
  };
  const klikBiasa = (e) => !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.button === 0;
  const fokusBagian = (el) => {
    if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'start' });
  };
  const galeriTerbuka = () => $('#galeri').open;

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
    const diLuar = (e) => {
      if (kepala.classList.contains('buka-menu') && !kepala.contains(e.target)) buka(false);
    };
    document.addEventListener('click', diLuar);
    document.addEventListener('focusin', diLuar);
    matchMedia('(min-width:1000px)').addEventListener('change', () => buka(false));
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
  // Istilah sehari-hari disamakan sebelum mencocokkan kata layanan.
  const padanan = {
    bikin:'buat', pembuatan:'buat', membuat:'buat', membuatkan:'buat',
    mengurus:'urus', pengurusan:'urus', ngurus:'urus', ngurusin:'urus',
    persyaratan:'syarat', syaratnya:'syarat', berkasnya:'berkas', jadwalnya:'jadwal',
    kontaknya:'kontak', mendaftar:'daftar', pendaftaran:'daftar', ktpel:'ktp', ektp:'ktp',
    jamnya:'jam', jamkerja:'jam', adukan:'aduan', laporan:'lapor', rusaknya:'rusak',
    anggarannya:'anggaran', alamatnya:'alamat', akte:'akta', kehilangan:'hilang',
    nomer:'nomor', telpon:'telepon', tlp:'telepon', telfon:'telepon', balai:'kantor',
    syarat2:'syarat', penerbitan:'buat', ganti:'ubah', perbaiki:'ubah'
  };
  const umum = new Set('cara untuk bagaimana gimana di dan atau apa apakah mau saya ingin ke dong ya yang tentang berapa kapan pada desa padaasih tahun ada bisa tolong minta mohon lihat dimana dusun dari hari nya'.split(' '));
  const kataCari = (s) => pecah(s).map((k) => Object.hasOwn(padanan,k) ? padanan[k] : k);
  const pertanyaan = (s) => {
    const kata = kataCari(s);
    const isi = kata.filter((k) => !umum.has(k) && !/^20\d{2}$/.test(k));
    return isi.length ? isi : kata;
  };
  function cariLayanan(kata, indeks) {
    const cocok = (uji) => indeks.map((entri) => kata.every((k) => entri.some((s) => uji(k, s))));
    const tepat = cocok((k, s) => k === s);
    if (tepat.some(Boolean)) return tepat;
    const awalan = cocok((k, s) => k === s || (k.length >= 3 && s.startsWith(k)));
    if (awalan.some(Boolean)) return awalan;
    return cocok((k, s) => k === s || (k.length >= 3 && s.startsWith(k)) || mirip(k, s));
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
    const isiBaris = baris.map((li) => kataCari([
      ...$$('strong, summary > span, a > span, dt, select option', li).map((e) => e.textContent),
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
      const kata = pertanyaan(cari.value);
      const cocok = cariLayanan(kata, isiBaris);
      // Utamakan kantor untuk permintaan kontak umum, kecuali pengguna menyebut produk.
      if (kata.length === 1 && kata[0] === 'kontak') {
        baris.forEach((li,i) => { cocok[i] = !!$('a[href="#kontak"]',li); });
      }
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
    // Opsi tetap berada di bawah kendali input, termasuk ketika keyboard layar terbuka.
    const saran = $('#saran'), populer = ['KTP hilang', 'Surat domisili', 'Jadwal posyandu', 'Jam buka kantor'];
    let aktif = -1, opsi = [];
    const tutupSaran = () => {
      const patokan = $('#kabar'), awal = patokan.getBoundingClientRect().top;
      saran.hidden = true;
      // Safari tidak menahan posisi saat isi di atas layar menyusut, jadi geserannya diimbangi di sini.
      if (!CSS.supports('overflow-anchor', 'auto') && cari.form.getBoundingClientRect().top < 0) {
        scrollBy({ top: patokan.getBoundingClientRect().top - awal, behavior: 'instant' });
      }
      aktif = -1;
      cari.setAttribute('aria-expanded', 'false');
      cari.removeAttribute('aria-activedescendant');
    };
    const tampilSaran = () => {
      if (document.activeElement !== cari) return;
      const isi = cari.value.trim();
      opsi = isi ? baris.filter((li) => !li.hidden).slice(0,5).map((li) => ({
        teks: $('strong', li).textContent, li
      })) : populer.map((teks) => ({ teks }));
      tutupSaran();
      if (!opsi.length) return;
      saran.setAttribute('aria-label', isi ? 'Hasil pencarian' : 'Saran layanan');
      saran.replaceChildren(...opsi.map(({teks}, i) => {
        const item = document.createElement('li');
        item.id = 'opsi-' + i;
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', 'false');
        item.textContent = teks;
        item.addEventListener('mousedown', (e) => e.preventDefault());
        item.onclick = () => pilihSaran(i);
        return item;
      }));
      saran.hidden = false;
      cari.setAttribute('aria-expanded','true');
    };
    const pilihSaran = (i) => {
      const opsiIni = opsi[i];
      if (!opsiIni) return;
      tutupSaran();
      if (!opsiIni.li) {
        cari.value = opsiIni.teks;
        perbarui();
      }
      const li = opsiIni.li || baris.find((el) => !el.hidden);
      if (!li) return;
      const d = $('details', li);
      if (d) {
        alamatBagian(d.id, true);
        bukaLayanan(location.hash);
      } else $('a', li).click();
      cari.blur();
    };
    const perbarui = () => {
      lepas();
      for (const [d] of rinci) d.open = false;
      tampil();
      const dusun = $('#dusun');
      const kata = pertanyaan(cari.value);
      const daerah = [...dusun.options].find((o) => o.value && kata.includes(o.value.toLowerCase()));
      if (daerah && !$('#layanan-posyandu').parentElement.hidden) {
        dusun.value = daerah.value;
        dusun.dispatchEvent(new Event('change'));
      }
    };
    cari.onfocus = tampilSaran;
    cari.oninput = () => { perbarui(); tampilSaran(); };
    cari.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !saran.hidden) {
        e.preventDefault();
        tutupSaran();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      if (saran.hidden) tampilSaran();
      if (!opsi.length) return;
      const arah = e.key === 'ArrowDown' ? 1 : -1;
      aktif = aktif < 0 ? (arah === 1 ? 0 : opsi.length - 1) : (aktif + arah + opsi.length) % opsi.length;
      [...saran.children].forEach((el,i) => el.setAttribute('aria-selected', i === aktif));
      cari.setAttribute('aria-activedescendant', saran.children[aktif].id);
      saran.children[aktif].scrollIntoView({block:'nearest'});
    });
    // Pada HP, menutup daftar saat pointer baru ditekan bisa memindahkan
    // ikon yang dituju sebelum klik selesai. Tunggu klik, kecuali untuk Tab.
    cari.form.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') tutupSaran();
    });
    // Tahap capture: saran sudah tertutup sebelum tautan menghitung posisi gulirnya.
    document.addEventListener('click', (e) => { if (!cari.form.contains(e.target)) tutupSaran(); }, true);
    $('#form-cari').onsubmit = (e) => {
      e.preventDefault();
      if (aktif >= 0) return pilihSaran(aktif);
      if (!cari.value.trim()) { cari.focus(); tampilSaran(); return; }
      tutupSaran();
      const pertama = baris.find((li) => !li.hidden);
      (pertama ? $('summary, a', pertama) : $('a', kabar))?.focus();
    };
    for (const b of pilihan) b.onclick = () => {
      lepas();
      for (const [d] of rinci) d.open = false;
      grup = b.dataset.pilih;
      cari.value = '';
      tampil();
    };
    for (const [d] of rinci) d.addEventListener('toggle', () => {
      if (d.open) for (const [x] of rinci) if (x !== d) x.open = false;
      const kini = rinci.find(([x]) => x.open)?.[0], atas = kini?.getBoundingClientRect().top;
      // Menutup yang lama dan membuka yang baru memicu dua kejadian; menggulir dua kali akan saling membatalkan.
      if (!atur()) return;
      if (!kini) { lepas(); return; }
      alamatBagian(kini.id);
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
      if (klikBiasa(e) && location.hash === a.hash) { e.preventDefault(); bukaLayanan(a.hash); }
    });
    addEventListener('hashchange', () => {
      if (galeriTerbuka()) return;
      if (location.hash === '#layanan') {
        for (const [d] of rinci) d.open = false;
        atur();
      } else bukaLayanan(location.hash);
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
      if (!a || !klikBiasa(e)) return;
      e.preventDefault();
      alamatBagian('tanya', true);
      if (tanya.value.trim() && tanya.value !== a.dataset.tanya) {
        contoh.textContent = a.dataset.tanya;
        pilihan.hidden = false;
        $('#jaga-draf').focus({preventScroll:true});
      } else pakai(a.dataset.tanya);
      $('#tanya').scrollIntoView({ block: 'start' });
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
    const sasaran = (jenis) => jenis === 'agenda' ? 'agenda' : jenis === 'kabar' ? 'berita' : 'kabar';
    for (const b of saring) b.onclick = () => {
      const jenis = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.saring;
      pakai(jenis);
      alamatBagian(sasaran(jenis));
    };
    const dariAlamat = () => {
      if (galeriTerbuka()) return;
      if (['#agenda', '#berita', '#kabar'].includes(location.hash)) {
        pakai(location.hash === '#agenda' && $('.acara') ? 'agenda' : location.hash === '#berita' ? 'kabar' : '');
        $('#kabar').scrollIntoView({behavior:'instant'});
      }
    };
    for (const a of $$('a[href="#agenda"], a[href="#kabar"]')) a.addEventListener('click', (e) => {
      if (!klikBiasa(e)) return;
      e.preventDefault();
      pakai(a.hash === '#agenda' && $('.acara') ? 'agenda' : '');
      alamatBagian(a.hash.slice(1), true);
      fokusBagian($('#kabar'));
    });
    addEventListener('hashchange', dariAlamat);
    dariAlamat();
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
    tombol.onclick = () => {
      buka(isi.hidden);
      alamatBagian(isi.hidden ? 'profil' : 'profil-lengkap');
      if (!isi.hidden) fokusBagian(isi);
      else tombol.focus({preventScroll:true});
    };
    const dariAlamat = () => {
      if (galeriTerbuka()) return;
      if (location.hash === '#profil-lengkap') {
        buka(true);
        isi.scrollIntoView({ behavior:'instant' });
      } else if (location.hash === '#profil') buka(false);
    };
    for (const a of $$('a[href="#profil-lengkap"]')) a.addEventListener('click', (e) => {
      if (!klikBiasa(e)) return;
      e.preventDefault();
      buka(true);
      alamatBagian('profil-lengkap', true);
      fokusBagian(isi);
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
    const ke = (n, langsung = false) => {
      const i = jepit(n, 0, henti.length - 1);
      rel.scrollTo({ left: i * rel.clientWidth, behavior: langsung || kurangi.matches ? 'instant' : 'smooth' });
      alamatBagian(henti[i].id);
    };
    mundur.onclick = () => ke(aktif - 1);
    maju.onclick = () => ke(aktif + 1);
    titik.forEach((a, n) => a.addEventListener('click', (e) => {
      if (!klikBiasa(e)) return;
      e.preventDefault();
      ke(n);
    }));
    for (const a of $$('#daftar-layanan a[href^="#perhentian-"]')) a.addEventListener('click', (e) => {
      if (!klikBiasa(e)) return;
      e.preventDefault();
      alamatBagian(a.hash.slice(1), true);
      ke(henti.findIndex((li) => li.id === a.hash.slice(1)), true);
      fokusBagian($('#jalur'));
    });
    const dariAlamat = () => {
      if (galeriTerbuka()) return;
      const i = henti.findIndex((li) => '#' + li.id === location.hash);
      if (i < 0) return;
      ke(i, true);
      $('#jalur').scrollIntoView({behavior:'instant'});
    };
    // Jangan mengubah alamat ketika kartu hanya bergeser akibat rotasi layar.
    let interaksi = false, selesai;
    document.addEventListener('buka-foto', () => { clearTimeout(selesai); interaksi = false; });
    for (const jenis of ['pointerdown','wheel','keydown','touchstart']) {
      rel.addEventListener(jenis, (e) => { clearTimeout(selesai); interaksi = jenis !== 'keydown' || !e.target.closest('.bingkai'); }, {passive:true});
    }
    rel.addEventListener('scroll', () => {
      antre ||= requestAnimationFrame(gambar);
      if (!interaksi || galeriTerbuka()) return;
      clearTimeout(selesai);
      selesai = setTimeout(() => {
        interaksi = false;
        if (!galeriTerbuka() && aktif >= 0 && rel.getBoundingClientRect().bottom > 0 &&
            rel.getBoundingClientRect().top < innerHeight) alamatBagian(henti[aktif].id);
      }, 160);
    }, { passive:true });
    addEventListener('hashchange', dariAlamat);
    dariAlamat();
    kurangi.addEventListener('change', gambar);
    new ResizeObserver(gambar).observe(rel);
    gambar();
  });

  /* Sejajarkan indikator dengan bagian yang sedang dibaca. */
  coba(() => {
    const tautan = $$('#menu a');
    const tujuan = tautan.map((a) => $(a.hash));
    const kepala = $('#kepala'), foto = $('.latar'), atas = $('#atas');
    let antre = 0, terakhir = -2;
    function perbarui() {
      antre = 0;
      const batas = kepala.offsetHeight + innerHeight * .23;
      let aktif = -1;
      tujuan.forEach((el,i) => {
        const rect = el.getBoundingClientRect();
        if (rect.top > batas) return;
        // Profil dan produk sejajar pada desktop, gunakan tautan pilihan pengunjung.
        if (el.id === 'produk' && innerWidth >= 1000 && location.hash !== '#produk') return;
        aktif = i;
      });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 3) aktif = tautan.length - 1;
      if (aktif !== terakhir) {
        terakhir = aktif;
        tautan.forEach((a,i) => {
          if (i === aktif) a.setAttribute('aria-current','location');
          else a.removeAttribute('aria-current');
        });
      }
      const jarak = -atas.getBoundingClientRect().top;
      if (jarak < atas.offsetHeight + 50 || kurangi.matches) {
        const y = kurangi.matches ? 0 : Math.max(0, Math.min(60, jarak * .14));
        foto.style.transform = y ? 'translate3d(0,' + y + 'px,0)' : '';
      }
    }
    const jadwal = () => { antre ||= requestAnimationFrame(perbarui); };
    for (const acara of ['scroll','resize','hashchange']) addEventListener(acara, jadwal, {passive:true});
    new ResizeObserver(jadwal).observe(document.body);
    kurangi.addEventListener('change', jadwal);
    perbarui();
  });

  /* Rincian penggunaan lahan. Satuan aslinya tetap tersedia tanpa JavaScript. */
  coba(() => {
    const tombol = $$('[data-lahan]'), bagian = $$('.proporsi i');
    const nama = ['Sawah','Kebun dan ladang','Permukiman, fasilitas umum, dan hutan'];
    const pilih = (n) => {
      tombol.forEach((b,i) => {
        b.setAttribute('aria-pressed', i === n);
        bagian[i].classList.toggle('redup', i !== n);
      });
      $('#luas-pilihan').textContent = nama[n] + ' menempati ' + tombol[n].dataset.lahan + ' dari 931 hektare.';
    };
    tombol.forEach((b,i) => { b.disabled = false; b.onclick = () => pilih(i); });
    pilih(0);
  });

  /* Tunjukkan jangkauan kartu yang terlihat di setiap ukuran layar. */
  coba(() => {
    for (const rel of $$('.rel-kartu')) {
      const wadah = document.createElement('div');
      wadah.className = 'jejak-kartu';
      const nomor = document.createElement('span'), garis = document.createElement('div');
      garis.setAttribute('aria-hidden','true');
      const isi = document.createElement('i');
      garis.append(isi);
      wadah.append(nomor,garis);
      rel.after(wadah);
      let antre = 0;
      const ukur = () => {
        antre = 0;
        const kartu = [...rel.children].filter((el) => !el.hidden);
        const tepi = rel.getBoundingClientRect();
        const terlihat = kartu.map((li,i) => {
          const r = li.getBoundingClientRect();
          return Math.min(r.right,tepi.right) - Math.max(r.left,tepi.left) >= r.width * .5 ? i : -1;
        }).filter((i) => i >= 0);
        wadah.hidden = rel.scrollWidth <= rel.clientWidth + 2 || !terlihat.length;
        if (wadah.hidden) return;
        const awal = terlihat[0]+1, akhir = terlihat.at(-1)+1;
        nomor.textContent = (awal === akhir ? awal : awal + '–' + akhir) + ' dari ' + kartu.length;
        isi.style.width = (100 * terlihat.length / kartu.length) + '%';
        isi.style.left = (100 * (awal-1) / kartu.length) + '%';
      };
      const jadwal = () => { antre ||= requestAnimationFrame(ukur); };
      rel.addEventListener('scroll',jadwal,{passive:true});
      new ResizeObserver(jadwal).observe(rel);
      new MutationObserver(jadwal).observe(rel,{subtree:true,attributes:true,attributeFilter:['hidden']});
      ukur();
    }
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

    // Foto dapat diperbesar dengan tombol, dua ketukan, atau dua jari.
    // Saat diperbesar, peramban menangani pan di dalam bingkai sendiri.
    const zoom = $('#foto-zoom');
    let skala = 1;
    const aturZoom = (nilai, x, y) => {
      const img = foto[kini], bidang = img.parentElement;
      const b = img.getBoundingClientRect();
      const cx = x ?? innerWidth / 2, cy = y ?? (b.top + b.height / 2);
      const px = jepit((cx - b.left) / (b.width || 1),0,1);
      const py = jepit((cy - b.top) / (b.height || 1),0,1);
      skala = jepit(nilai,1,4);
      const besar = skala > 1;
      kotak.classList.toggle('diperbesar', besar);
      zoom.setAttribute('aria-pressed',besar);
      zoom.textContent = besar ? 'Perkecil' : 'Perbesar';
      if (besar) {
        bidang.tabIndex = 0;
        img.sizes = Math.ceil(skala * 100) + 'vw';
        img.style.width = (skala * 100) + '%';
        const batas = bidang.getBoundingClientRect();
        bidang.scrollLeft = img.offsetWidth * px - (cx - batas.left);
        bidang.scrollTop = img.offsetHeight * py - (cy - batas.top);
      } else {
        bidang.removeAttribute('tabindex');
        img.sizes = '100vw';
        img.style.removeProperty('width');
        bidang.scrollTo(0,0);
      }
    };
    const normal = () => { if (skala !== 1) aturZoom(1); };
    zoom.onclick = () => aturZoom(skala > 1 ? 1 : 2.5);
    for (const img of foto) {
      const bidang = document.createElement('div');
      bidang.className = 'bidang-foto';
      img.before(bidang);
      bidang.append(img);
      img.draggable = false;
      img.ondblclick = (e) => {
        e.preventDefault();
        aturZoom(skala > 1 ? 1 : 2.5,e.clientX,e.clientY);
      };
      let jarakAwal = 0, dasar = 1, terakhir = null;
      const jarak = ([a,b]) => Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
      bidang.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 2) return;
        jarakAwal = jarak(e.touches);
        dasar = skala;
        terakhir = null;
      }, {passive:true});
      bidang.addEventListener('touchmove', (e) => {
        terakhir = null;
        if (!jarakAwal || e.touches.length !== 2) return;
        if (e.cancelable) e.preventDefault();
        const [a,b] = e.touches;
        aturZoom(dasar * jarak(e.touches) / jarakAwal, (a.clientX+b.clientX)/2, (a.clientY+b.clientY)/2);
      }, {passive:false});
      bidang.addEventListener('touchend', (e) => {
        if (jarakAwal || e.touches.length) { jarakAwal = 0; return; }
        const {clientX:x,clientY:y} = e.changedTouches[0];
        if (terakhir && e.timeStamp-terakhir.t < 300 && Math.hypot(x-terakhir.x,y-terakhir.y) < 30) {
          if (e.cancelable) e.preventDefault();
          aturZoom(skala > 1 ? 1 : 2.5,x,y);
          terakhir = null;
        } else terakhir = {x,y,t:e.timeStamp};
      }, {passive:false});
      let geserDari;
      bidang.onpointerdown = (e) => {
        if (skala === 1 || e.pointerType !== 'mouse') return;
        bidang.setPointerCapture(e.pointerId);
        geserDari = [e.clientX+bidang.scrollLeft,e.clientY+bidang.scrollTop];
      };
      bidang.onpointermove = (e) => {
        if (!geserDari) return;
        bidang.scrollTo(geserDari[0]-e.clientX,geserDari[1]-e.clientY);
      };
      bidang.onlostpointercapture = () => { geserDari = null; };
    }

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
      normal();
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
      return [kotak.animate(k, { ...o, pseudoElement: '::backdrop' }), ...$$('figcaption, .bilah, #foto-tutup, #foto-bagikan, #foto-zoom', kotak).map((e) => e.animate(k, o))];
    };

    const buka = (n, riwayat) => {
      if (kotak.open) return;
      document.dispatchEvent(new Event('buka-foto'));
      const kecil = $('img', bingkai[n]), dari = kecil.getBoundingClientRect();
      // Selama foto besar masih diunduh, foto kecil yang sudah ada mengisi tempatnya.
      if (kecil.currentSrc) foto[n].style.background = `url("${kecil.currentSrc}") 0 0/100% 100%`;
      letak = riwayat ? scrollY : null;
      kotak.showModal();
      if (riwayat) {
        alamatBagian('perhentian-' + (n + 1));
        alamatBagian('foto-' + (n + 1), true);
        punyaRiwayat = true;
      }
      geser(n, false);
      rel.focus({ preventScroll: true });
      if (!kurangi.matches && dari.width && riwayat) { coba(() => redup(1)); lompat(foto[n], dari, 1); }
    };
    const tutup = async (dariKembali) => {
      if (!kotak.open || menutup) return;
      menutup = true;
      normal();
      jaga();
      // Kartu dan peta menyusul ke foto yang terakhir dilihat.
      const kartu = $('#perhentian');
      kartu.scrollTo({ left: kini * kartu.clientWidth, behavior: 'instant' });
      let kembali = Promise.resolve();
      if (!dariKembali && punyaRiwayat) {
        kembali = new Promise((resolve) => {
          const pulih = () => {
            removeEventListener('hashchange', pulih);
            clearTimeout(batas);
            resolve();
          };
          const batas = setTimeout(pulih, 800);
          addEventListener('hashchange', pulih);
          history.back();
        });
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
      await kembali;
      // Sesudah riwayat pulih, peramban bisa mengembalikan scroll horizontal lama.
      // Pastikan kartu terpilih dan fokus kembali ke foto yang sama.
      kartu.scrollTo({ left: kini * kartu.clientWidth, behavior: 'instant' });
      alamatBagian('perhentian-' + (kini + 1));
      kotak.close();
      bingkai[kini].focus({preventScroll:true});
      jaga();
      const batas = bingkai[kini].getBoundingClientRect();
      if (batas.bottom < 60 || batas.top >= innerHeight) bingkai[kini].scrollIntoView({block:'center',behavior:'instant'});
      letak = null;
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
      if (['+', '=', '-'].includes(e.key) && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        aturZoom(skala + (e.key === '-' ? -.5 : .5));
        return;
      }
      if (skala > 1 && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const x = {ArrowLeft:-64,ArrowRight:64}[e.key] || 0;
        const y = {ArrowUp:-64,ArrowDown:64}[e.key] || 0;
        foto[kini].parentElement.scrollBy(x,y);
        return;
      }
      const arah = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (arah) { e.preventDefault(); geser(kini + arah); }
    });
    rel.addEventListener('click', (e) => { if (e.target.tagName === 'FIGURE') tutup(); });
    rel.addEventListener('scroll', () => {
      if (!kotak.open || menutup || !rel.clientWidth) return;
      const n = jepit(Math.round(rel.scrollLeft / rel.clientWidth), 0, foto.length - 1);
      if (tuju >= 0) { if (n === tuju) tuju = -1; return; }
      if (n !== kini) { normal(); kini = n; tandai(); }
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

  /* Gerak cukup mengikuti interaksi dan guliran bawaan peramban. */
  coba(() => {
    const easing = 'cubic-bezier(.18,.82,.15,1)';
    const masuk = (el, urutan, x = 0, y = 14) => {
      if (kurangi.matches || !el.animate) return;
      el.animate([{opacity:.15,transform:'translate(' + x + 'px,' + y + 'px)'},{opacity:1,transform:'none'}],
        {duration:450,easing,delay:urutan*48,fill:'backwards'});
    };
    const layanan = () => $$('#daftar-layanan > li[data-g]:not([hidden])').forEach((li,i) => masuk(li,i,0,8));
    for (const b of $$('[data-pilih]')) b.addEventListener('click',layanan);
    for (const b of $$('[data-saring], a[href="#agenda"]')) b.addEventListener('click', () => {
      $$('#rel-kabar > li:not([hidden])').slice(0,4).forEach((li,i) => masuk(li,i,20,0));
    });
    $('#tombol-menu').addEventListener('click', () => {
      if ($('#kepala').classList.contains('buka-menu')) $$('#menu a').forEach((a,i) => masuk(a,i,0,-9));
    });
    const hitung = (angka) => {
      const asli = angka.textContent, nilai = Number(asli.replaceAll('.',''));
      if (kurangi.matches || !Number.isFinite(nilai)) return;
      const mulai = performance.now(), format = new Intl.NumberFormat('id-ID');
      const lapisan = document.createElement('span');
      lapisan.className = 'angka-gerak';
      lapisan.setAttribute('aria-hidden', 'true');
      angka.classList.add('menghitung');
      angka.append(lapisan);
      const langkah = (t) => {
        const f = jepit((t-mulai)/900,0,1);
        if (f >= 1 || kurangi.matches) {
          angka.classList.remove('menghitung');
          lapisan.remove();
          return;
        }
        lapisan.textContent = format.format(Math.round(nilai * (1 - (1-f)**3)));
        requestAnimationFrame(langkah);
      };
      langkah(mulai);
    };
    const lihat = new IntersectionObserver((daftar) => {
      for (const item of daftar) {
        if (!item.isIntersecting) continue;
        const el = item.target;
        lihat.unobserve(el);
        if (kurangi.matches) continue;
        if (el.matches('.fakta')) {
          $$('li strong',el).forEach(hitung);
        } else if (el.matches('.rel-kartu')) {
          $$('li:not([hidden])', el).slice(0,4).forEach((li,i) => masuk(li,i,20,0));
        } else if (el.matches('.lahan')) {
          $('.proporsi',el).animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:750,easing});
        } else {
          masuk(el,0);
        }
      }
    }, {threshold:.08});
    for (const el of $$('.fakta,.sampul,.rel-kartu,.lahan,.jawaban details,.peta')) lihat.observe(el);
    kurangi.addEventListener('change', () => {
      if (kurangi.matches) document.getAnimations().forEach((a) => a.cancel());
    });
  });

  document.documentElement.classList.add('siap');
}
