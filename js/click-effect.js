// ----------------------------------------------------
// EFEK KEMBANG API KECIL SAAT LAYAR DIKLIK / DISENTUH
// ----------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
    // Cegah efek terpasang dua kali bila skrip termuat ganda
    if (window.__efekKlikAktif) return;
    window.__efekKlikAktif = true;

    const emojiPercikan = ['✨', '⭐', '❤️', '🎉', '💜', '🌟'];
    const jumlahPercikan = 6; // Partikel per klik

    function buatPercikan(x, y) {
        for (let i = 0; i < jumlahPercikan; i++) {
            const partikel = document.createElement('span');
            partikel.className = 'click-particle';
            partikel.textContent = emojiPercikan[Math.floor(Math.random() * emojiPercikan.length)];

            // Sebar ke segala arah dari titik klik
            const sudut = (Math.PI * 2 * i) / jumlahPercikan + Math.random() * 0.6;
            const jarak = 30 + Math.random() * 45;
            const durasi = 750 + Math.random() * 350; // ms
            const jeda = i * 25; // ms

            partikel.style.left = x + 'px';
            partikel.style.top = y + 'px';
            partikel.style.setProperty('--dx', Math.cos(sudut) * jarak + 'px');
            partikel.style.setProperty('--dy', (Math.sin(sudut) * jarak - 18) + 'px'); // sedikit melayang ke atas
            partikel.style.setProperty('--rot', (Math.random() * 120 - 60) + 'deg');
            partikel.style.setProperty('--size', (12 + Math.random() * 10) + 'px');
            partikel.style.animationDelay = jeda + 'ms';
            partikel.style.animationDuration = durasi + 'ms';

            document.body.appendChild(partikel);

            // Bersihkan elemen setelah animasi selesai agar halaman tetap ringan.
            // Timer dipakai sebagai cadangan bila animationend tidak terpicu.
            const bersihkan = () => partikel.remove();
            partikel.addEventListener('animationend', bersihkan);
            setTimeout(bersihkan, durasi + jeda + 200);
        }
    }

    // pointerdown menangani klik mouse sekaligus sentuhan jari
    document.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return; // hanya klik kiri / sentuhan utama
        buatPercikan(e.clientX, e.clientY);
    });
});
