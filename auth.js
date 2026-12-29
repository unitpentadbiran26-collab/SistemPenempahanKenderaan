/**
 * SPP - Log Masuk (auth.js)
 * Dimuatkan oleh index.html, admin.html dan print.html.
 * - Jika suis log masuk ON (dalam Google Sheet / Panel Admin), pengguna mesti log masuk.
 * - Sesi disimpan dalam peranti selama 24 jam (tempoh ditentukan oleh pelayan).
 * - Token sesi ditambah secara automatik pada setiap panggilan ke sistem.
 * Semakan sebenar dibuat oleh pelayan (Code.gs); fail ini hanya paparan.
 */
(function () {
  var KUNCI = 'spp_sesi';
  var status = { siap: false, wajib: false, sesi: null };
  var penunggu = [];

  function baca() {
    try {
      var s = JSON.parse(localStorage.getItem(KUNCI) || 'null');
      if (s && s.token && s.tamat > Date.now()) return s;
    } catch (e) { }
    return null;
  }
  function simpan(s) { try { localStorage.setItem(KUNCI, JSON.stringify(s)); } catch (e) { } }
  function buang() { try { localStorage.removeItem(KUNCI); } catch (e) { } }
  function apiUrl() { return (typeof API_URL !== 'undefined') ? API_URL : ''; }
  // Status log masuk terakhir yang diketahui di peranti ini ('1' = ON, '0' = OFF, kosong = belum tahu)
  function wajibTerakhir() { try { return localStorage.getItem('spp_wajib') || ''; } catch (e) { return ''; } }
  function ingatWajib(on) { try { localStorage.setItem('spp_wajib', on ? '1' : '0'); } catch (e) { } }
  // Tudung halaman semasa menunggu (elak halaman kosong terpapar sebelum skrin log masuk)
  var perluTudung = !baca() && wajibTerakhir() !== '0';
  if (perluTudung) document.documentElement.classList.add('spp-tunggu');
  function bukaTudung() { document.documentElement.classList.remove('spp-tunggu'); }
  setTimeout(bukaTudung, 12000); // keselamatan: jangan tutup halaman terlalu lama jika sambungan gagal
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---------- Tambah token pada setiap panggilan ke Apps Script ----------
  var asliFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.indexOf('/macros/s/') === -1) return asliFetch(input, init);
    var s = baca();
    if (s && typeof input === 'string') {
      try { var u = new URL(input); u.searchParams.set('token', s.token); input = u.toString(); } catch (e) { }
    }
    return asliFetch(input, init).then(function (res) {
      try {
        res.clone().json().then(function (j) {
          if (j && j.success === false && j.error === 'LOGIN_DIPERLUKAN') { buang(); ingatWajib(true); tunjukLogin(); }
        }).catch(function () { });
      } catch (e) { }
      return res;
    });
  };

  // ---------- Gaya ----------
  var css = '' +
    'html.spp-tunggu body > *:not(#sppLogin){visibility:hidden !important;}' +
    'html.spp-tunggu body{background:#0F0E2A !important;}' +
    'html.spp-tunggu::after{content:"Memuatkan SPP...";position:fixed;top:45%;left:0;right:0;text-align:center;color:#9AA5B4;font:600 14px Inter,-apple-system,Segoe UI,sans-serif;letter-spacing:.04em;}' +
    'html.spp-tunggu:has(#sppLogin)::after{content:none;}' +
    '#sppLogin{position:fixed;inset:0;z-index:9999;background:#0F0E2A;display:flex;align-items:flex-start;justify-content:center;padding:60px 18px;overflow-y:auto;font-family:Inter,-apple-system,Segoe UI,sans-serif;}' +
    '#sppLogin .kad{width:100%;max-width:360px;background:#1E1E3A;border:1px solid #2E2E55;border-radius:14px;padding:30px 26px;box-shadow:0 24px 60px rgba(0,0,0,.6);text-align:center;color:#F0EDE8;}' +
    '#sppLogin img{width:54px;height:54px;object-fit:contain;margin-bottom:10px;}' +
    '#sppLogin h2{font-family:"Space Grotesk",Inter,sans-serif;color:#D4A843;font-size:20px;margin:0 0 4px;}' +
    '#sppLogin p{font-size:12.5px;color:#9AA5B4;margin:0 0 18px;line-height:1.5;}' +
    '#sppLogin label{display:block;text-align:left;font-size:11px;font-weight:700;color:#D4A843;text-transform:uppercase;letter-spacing:.07em;margin:0 0 6px;}' +
    '#sppLogin input{width:100%;box-sizing:border-box;border:1px solid #2E2E55;border-radius:9px;padding:11px 12px;font-size:15px;background:#232340;color:#F0EDE8;margin-bottom:14px;font-family:inherit;}' +
    '#sppLogin input:focus{outline:none;border-color:#D4A843;box-shadow:0 0 0 3px rgba(212,168,67,.15);}' +
    '#sppLogin button{width:100%;border:none;border-radius:9px;padding:12px;font-size:14px;font-weight:700;cursor:pointer;background:linear-gradient(135deg,#D4A843,#B8891F);color:#0F0E2A;font-family:inherit;}' +
    '#sppLogin button:disabled{opacity:.5;cursor:default;}' +
    '#sppLogin .ralat{min-height:18px;color:#E05C5C;font-size:12.5px;margin:-4px 0 12px;}' +
    '#sppLogin .nota{font-size:11px;color:#9AA5B4;margin-top:16px;}' +
    '.spp-pengguna{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:#9AA5B4;background:#252545;border:1px solid #2E2E55;border-radius:8px;padding:5px 6px 5px 10px;white-space:nowrap;}' +
    '.spp-pengguna b{color:#F0C96A;}' +
    '.spp-pengguna button{border:1px solid #2E2E55;background:transparent;color:#E05C5C;border-radius:6px;padding:3px 8px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;}' +
    '@media(max-width:768px){.spp-pengguna{font-size:10.5px;padding:3px 4px 3px 7px;gap:5px;}.spp-pengguna .spp-teks{display:none;}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ---------- Skrin log masuk ----------
  function tunjukLogin(mesej) {
    var ada = document.getElementById('sppLogin');
    if (ada) { if (mesej) ada.querySelector('.ralat').textContent = mesej; return; }
    var el = document.createElement('div');
    el.id = 'sppLogin';
    el.innerHTML = '<div class="kad">' +
      '<img src="logo.png" alt="">' +
      '<h2>Log Masuk SPP</h2>' +
      '<p>Sistem Permohonan Perkhidmatan Pengangkutan.<br>Sila log masuk untuk teruskan.</p>' +
      '<label for="sppU">Username</label><input id="sppU" autocomplete="username" autocapitalize="characters" placeholder="Contoh: KP">' +
      '<label for="sppP">Password</label><input id="sppP" type="password" autocomplete="current-password">' +
      '<div class="ralat">' + esc(mesej || '') + '</div>' +
      '<button id="sppMasuk">Log Masuk</button>' +
      '<div class="nota">Lupa password? Sila hubungi admin (Unit Pentadbiran).</div>' +
      '</div>';
    document.body.appendChild(el);
    document.documentElement.style.overflow = 'hidden';
    bukaTudung();
    var u = el.querySelector('#sppU'), p = el.querySelector('#sppP'), b = el.querySelector('#sppMasuk'), r = el.querySelector('.ralat');
    function hantar() {
      if (!u.value.trim() || !p.value) { r.textContent = 'Sila isi Username dan Password.'; return; }
      b.disabled = true; b.textContent = 'Menyemak...'; r.textContent = '';
      asliFetch(apiUrl(), { method: 'POST', body: JSON.stringify({ action: 'login', username: u.value.trim(), password: p.value }) })
        .then(function (res) { return res.json(); })
        .then(function (j) {
          var d = j && j.data;
          if (d && d.ok) {
            simpan({ token: d.token, username: d.username, peranan: d.peranan, bahagian: d.bahagian, tamat: d.tamat });
            location.reload();
          } else {
            b.disabled = false; b.textContent = 'Log Masuk';
            r.textContent = (d && d.message) || (j && j.error) || 'Log masuk gagal.';
            p.value = ''; p.focus();
          }
        })
        .catch(function (e) { b.disabled = false; b.textContent = 'Log Masuk'; r.textContent = 'Ralat sambungan: ' + e.message; });
    }
    b.addEventListener('click', hantar);
    p.addEventListener('keydown', function (e) { if (e.key === 'Enter') hantar(); });
    u.addEventListener('keydown', function (e) { if (e.key === 'Enter') p.focus(); });
    setTimeout(function () { u.focus(); }, 50);
  }

  function logKeluar() { buang(); location.reload(); }

  // ---------- Paparan ikut peranan ----------
  function terapPeranan(s) {
    // Bukan Admin: sembunyikan pautan ke Panel Admin
    if (s.peranan !== 'Admin') {
      Array.prototype.forEach.call(document.querySelectorAll('a[href="admin.html"]'), function (a) { a.style.display = 'none'; });
      if (/admin\.html/i.test(location.pathname)) {
        tunjukSekatAdmin(s);
        return;
      }
    }
    // Lencana pengguna + butang Log Keluar di bar atas
    var tempat = document.querySelector('.topbar-right') || document.querySelector('.toolbar');
    if (tempat && !document.getElementById('sppPengguna')) {
      var c = document.createElement('span');
      c.className = 'spp-pengguna'; c.id = 'sppPengguna';
      c.innerHTML = '&#128100; <span class="spp-teks">Akaun:</span> <b>' + esc(s.username) + '</b><button type="button">Log Keluar</button>';
      c.querySelector('button').addEventListener('click', logKeluar);
      tempat.insertBefore(c, tempat.firstChild);
    }
    // Tamat sesi semasa halaman masih dibuka
    var baki = s.tamat - Date.now();
    if (baki > 0 && baki < 2147483647) setTimeout(function () { buang(); tunjukLogin('Sesi anda telah tamat (' + 'had 24 jam). Sila log masuk semula.'); }, baki);
  }

  function tunjukSekatAdmin(s) {
    var el = document.createElement('div');
    el.id = 'sppLogin';
    el.innerHTML = '<div class="kad"><img src="logo.png" alt=""><h2>Akses Admin Sahaja</h2>' +
      '<p>Akaun <b style="color:#F0C96A;">' + esc(s.username) + '</b> tidak mempunyai akses ke Panel Admin.</p>' +
      '<button id="sppKembali">&larr; Kembali ke SPP</button>' +
      '<div class="nota"><a href="#" id="sppTukar" style="color:#D4A843;">Log masuk dengan akaun lain</a></div></div>';
    document.body.appendChild(el);
    el.querySelector('#sppKembali').addEventListener('click', function () { location.href = 'index.html'; });
    el.querySelector('#sppTukar').addEventListener('click', function (e) { e.preventDefault(); logKeluar(); });
  }

  function selesai() {
    status.siap = true;
    penunggu.splice(0).forEach(function (cb) { try { cb(status); } catch (e) { } });
  }

  // ---------- Semak status semasa halaman dibuka ----------
  function mula() {
    var url = apiUrl();
    if (!url) { bukaTudung(); selesai(); return; }
    // Status terakhir ON & tiada sesi: papar skrin log masuk serta-merta (tanpa tunggu pelayan)
    if (wajibTerakhir() === '1' && !baca()) tunjukLogin();
    var u = new URL(url); u.searchParams.set('action', 'loginStatus');
    asliFetch(u.toString()).then(function (r) { return r.json(); }).then(function (j) {
      status.wajib = !!(j && j.data && j.data.wajib);
      ingatWajib(status.wajib);
      if (status.wajib) {
        status.sesi = baca();
        if (!status.sesi) tunjukLogin();
        else terapPeranan(status.sesi);
      } else {
        // Log masuk sudah dimatikan: tutup skrin log masuk jika sempat dipaparkan
        var el = document.getElementById('sppLogin');
        if (el && el.querySelector('#sppMasuk')) { el.remove(); document.documentElement.style.overflow = ''; }
      }
      bukaTudung();
      selesai();
    }).catch(function () { bukaTudung(); selesai(); });
  }

  window.SPP_AUTH = {
    sesi: baca,
    logKeluar: logKeluar,
    // cb({wajib, sesi}) dipanggil selepas status log masuk diketahui
    sedia: function (cb) { if (status.siap) cb(status); else penunggu.push(cb); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mula);
  else mula();
})();
