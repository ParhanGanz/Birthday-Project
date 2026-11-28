// ----------------------------------------------------
// TEMA TERANG / GELAP + TRANSISI PINDAH HALAMAN
// ----------------------------------------------------

(function () {
    const KUNCI_TEMA = 'tema_halaman';
    const akar = document.documentElement;

    function bacaTema() {
        try {
            return localStorage.getItem(KUNCI_TEMA);
        } catch (e) {
            return null;
        }
    }

    function simpanTema(tema) {
        try {
            localStorage.setItem(KUNCI_TEMA, tema);
        } catch (e) { /* mode privat: abaikan */ }
    }

    function temaSaatIni() {
        return akar.classList.contains('terang') ? 'terang' : 'gelap';
    }

    // Terapkan tema + perbarui semua tombol tema di halaman
    function terapkanTema(tema) {
        akar.classList.toggle('terang', tema === 'terang');

        document.querySelectorAll('#btnTema, #btnTemaDash').forEach((tombol) => {
            tombol.setAttribute('aria-pressed', tema === 'terang' ? 'true' : 'false');
            tombol.setAttribute('title', tema === 'terang' ? 'Mode gelap' : 'Mode terang');
        });

        const metaTema = document.querySelector('meta[name="theme-color"]');
        if (metaTema) {
            metaTema.setAttribute('content', tema === 'terang' ? '#eef4ff' : '#0f172a');
        }
    }

    // Samakan keadaan awal dengan pilihan tersimpan
    terapkanTema(bacaTema() === 'terang' ? 'terang' : 'gelap');

    function pasangTombolTema() {
        document.querySelectorAll('#btnTema, #btnTemaDash').forEach((tombol) => {
            tombol.addEventListener('click', () => {
                const berikutnya = temaSaatIni() === 'terang' ? 'gelap' : 'terang';
                terapkanTema(berikutnya);
                simpanTema(berikutnya);
            });
        });
    }

    // ----------------------------------------------------
    // TRANSISI HALAMAN: memudar keluar sebelum berpindah
    // ----------------------------------------------------
    let sedangPindah = false;

    function pindahKe(url) {
        if (sedangPindah) return;
        sedangPindah = true;
        document.body.classList.add('pergi');
        setTimeout(() => {
            window.location.href = url;
        }, 240);
    }

    function pasangTransisi() {
        document.addEventListener('click', (e) => {
            if (e.defaultPrevented || e.button !== 0) return;
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

            const tautan = e.target.closest('a[href]');
            if (!tautan) return;
            if (tautan.target === '_blank' || tautan.hasAttribute('download')) return;

            let url;
            try {
                url = new URL(tautan.getAttribute('href'), window.location.href);
            } catch (err) {
                return;
            }

            // Hanya tautan internal halaman ini
            if (url.origin !== window.location.origin) return;
            if (url.pathname === window.location.pathname && url.hash) return;

            e.preventDefault();
            pindahKe(url.href);
        });

        // Saat kembali lewat tombol Back, hapus keadaan "pergi"
        window.addEventListener('pageshow', (e) => {
            if (e.persisted) {
                sedangPindah = false;
                document.body.classList.remove('pergi');
            }
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        pasangTombolTema();
        pasangTransisi();
    });
})();
