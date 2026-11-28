// ----------------------------------------------------
// PEMUTAR MUSIK LATAR (dipakai index.html & review.html)
// Browser modern memblokir autoplay bersuara sebelum pengguna
// berinteraksi dengan halaman. Jadi musik dicoba diputar
// langsung saat halaman dibuka, lalu dicoba lagi pada
// sentuhan / klik / tombol keyboard pertama.
// ----------------------------------------------------

(function () {
    const music = document.getElementById('bgMusic');
    const btnMusic = document.getElementById('btnMusic');
    const musicIcon = document.getElementById('musicIcon');
    const musicText = document.getElementById('musicText');

    if (!music) return;

    const VOLUME = 0.5;
    const GESTUR = ['pointerdown', 'touchstart', 'keydown', 'click', 'scroll'];

    let diinginkanNyala = true; // niat pengguna
    let penunggu = null;        // handler yang menunggu interaksi pertama

    music.volume = VOLUME;
    music.loop = true;

    function tampilkanNyala() {
        if (musicIcon) musicIcon.className = 'fa-solid fa-music';
        if (musicText) musicText.textContent = 'Musik: Nyala';
        if (btnMusic) {
            btnMusic.setAttribute('aria-pressed', 'true');
            btnMusic.setAttribute('aria-label', 'Matikan musik');
            btnMusic.title = 'Matikan musik';
        }
    }

    function tampilkanMati() {
        if (musicIcon) musicIcon.className = 'fa-solid fa-volume-xmark';
        if (musicText) musicText.textContent = 'Musik: Mati';
        if (btnMusic) {
            btnMusic.setAttribute('aria-pressed', 'false');
            btnMusic.setAttribute('aria-label', 'Nyalakan musik');
            btnMusic.title = 'Nyalakan musik';
        }
    }

    function lepasPenunggu() {
        if (!penunggu) return;
        GESTUR.forEach((nama) => {
            document.removeEventListener(nama, penunggu, true);
        });
        penunggu = null;
    }

    // Begitu pengguna menyentuh halaman, izin autoplay biasanya terbuka.
    function pasangPenunggu() {
        if (penunggu || !diinginkanNyala) return;

        penunggu = (e) => {
            // Tombol musik punya logikanya sendiri
            if (e && e.target && e.target.closest && e.target.closest('#btnMusic')) return;
            if (!diinginkanNyala) {
                lepasPenunggu();
                return;
            }
            putar();
        };

        GESTUR.forEach((nama) => {
            document.addEventListener(nama, penunggu, {
                capture: true,
                passive: nama !== 'keydown'
            });
        });
    }

    function putar() {
        if (!diinginkanNyala) return;

        let hasil;
        try {
            hasil = music.play();
        } catch (e) {
            tampilkanMati();
            pasangPenunggu();
            return;
        }

        // Browser lama: play() tidak mengembalikan Promise
        if (!hasil || typeof hasil.then !== 'function') {
            if (!music.paused) {
                lepasPenunggu();
                tampilkanNyala();
            } else {
                tampilkanMati();
                pasangPenunggu();
            }
            return;
        }

        hasil.then(() => {
            lepasPenunggu();
            tampilkanNyala();
        }).catch(() => {
            // Autoplay ditolak: tampilkan mati, lalu coba lagi saat interaksi
            tampilkanMati();
            pasangPenunggu();
        });
    }

    // ----------------------------------------------------
    // LANJUTKAN DARI HALAMAN SEBELUMNYA (index.html <-> review.html)
    // ----------------------------------------------------
    let posisiTersimpan = 0;
    let musikDimatikan = false;

    try {
        const posisi = parseFloat(sessionStorage.getItem('musik_posisi'));
        posisiTersimpan = Number.isNaN(posisi) || posisi < 0 ? 0 : posisi;
        musikDimatikan = sessionStorage.getItem('musik_mati') === '1';
    } catch (e) { /* sessionStorage diblokir: mulai dari awal */ }

    if (posisiTersimpan > 0) {
        music.addEventListener('loadedmetadata', () => {
            // Hanya lompat kalau posisinya masih masuk akal
            if (Number.isFinite(music.duration) && posisiTersimpan < music.duration) {
                music.currentTime = posisiTersimpan;
            }
        }, { once: true });
    }

    window.addEventListener('pagehide', () => {
        try {
            sessionStorage.setItem('musik_posisi', String(music.currentTime || 0));
            sessionStorage.setItem('musik_mati', diinginkanNyala ? '0' : '1');
        } catch (e) { /* abaikan */ }
    });

    // ----------------------------------------------------
    // KEADAAN AWAL + TOMBOL ON/OFF
    // ----------------------------------------------------
    if (musikDimatikan) {
        // Pengguna sudah mematikan musik di halaman sebelumnya
        diinginkanNyala = false;
        tampilkanMati();
    } else {
        // Sebelum izin autoplay ada, tampilkan keadaan sebenarnya: belum berbunyi
        tampilkanMati();
        putar();
    }

    if (btnMusic) {
        btnMusic.addEventListener('click', () => {
            if (!music.paused) {
                // Sedang berbunyi -> matikan
                diinginkanNyala = false;
                music.pause();
                lepasPenunggu();
                tampilkanMati();
            } else {
                // Belum berbunyi (mis. autoplay diblokir) -> nyalakan sekarang
                diinginkanNyala = true;
                putar();
            }
        });
    }
})();
