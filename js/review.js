document.addEventListener('DOMContentLoaded', () => {

    // ----------------------------------------------------
    // 1. AMBIL & TAMPILKAN DATA DARI LOCALSTORAGE
    // ----------------------------------------------------
    const reviewNama = document.getElementById('reviewNama');
    const reviewPesan = document.getElementById('reviewPesan');

    const namaTersimpan = localStorage.getItem('my_nama');
    const pesanTersimpan = localStorage.getItem('my_pesan');

    // Tanda tangan di sisi belakang kartu memakai nama pengirim
    const balikNama = document.getElementById('balikNama');
    const blokNamaBalik = document.querySelector('.nama-balik');
    const garisNamaBalik = document.querySelector('.balik-garis');

    if (namaTersimpan && pesanTersimpan) {
        reviewNama.textContent = namaTersimpan;
        reviewPesan.textContent = `"${pesanTersimpan}"`;
        if (balikNama) balikNama.textContent = namaTersimpan;
    } else {
        reviewNama.textContent = 'Belum ada ucapan';
        reviewPesan.textContent = 'Kamu belum mengirimkan ucapan atau data sesi telah dibersihkan.';
        if (blokNamaBalik) blokNamaBalik.classList.add('hidden');
        if (garisNamaBalik) garisNamaBalik.classList.add('hidden');
    }

    // ----------------------------------------------------
    // 2. EFEK KARTU BISA DIBALIK (FLIP CARD 3D)
    // ----------------------------------------------------
    const flipCard = document.getElementById('flipCard');
    const cardTilt = document.getElementById('cardTilt');
    const cardInner = document.getElementById('cardInner');

    let isFlipped = false;
    let timerBalik = null;

        function balikKartu() {
        isFlipped = !isFlipped;
        cardInner.classList.toggle('terbalik', isFlipped);
        flipCard.setAttribute('aria-pressed', isFlipped ? 'true' : 'false');

        // Mulai ulang animasi angkat + bayangan setiap kali kartu dibalik
        flipCard.classList.remove('membalik', 'sinar');
        void flipCard.offsetWidth; // paksa reflow agar animasi bisa diulang
        flipCard.classList.add('membalik', 'sinar');

        clearTimeout(timerBalik);
        timerBalik = setTimeout(() => {
            flipCard.classList.remove('membalik', 'sinar');
        }, 1000);
    }

    if (flipCard && cardInner) {
        flipCard.addEventListener('click', balikKartu);

        // Dukungan keyboard (Enter / Spasi)
        flipCard.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                balikKartu();
            }
        });

        // Kemiringan 3D mengikuti kursor (hanya perangkat berpointer presisi)
        const bisaTilt = cardTilt &&
            window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
            !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (bisaTilt) {
            const MAKS = 7; // derajat

            flipCard.addEventListener('pointermove', (e) => {
                const kotak = flipCard.getBoundingClientRect();
                const posisiX = (e.clientX - kotak.left) / kotak.width - 0.5;
                const posisiY = (e.clientY - kotak.top) / kotak.height - 0.5;

                cardTilt.style.setProperty('--tilt-y', `${(posisiX * MAKS * 2).toFixed(2)}deg`);
                cardTilt.style.setProperty('--tilt-x', `${(-posisiY * MAKS * 2).toFixed(2)}deg`);
            });

            const resetTilt = () => {
                cardTilt.style.setProperty('--tilt-x', '0deg');
                cardTilt.style.setProperty('--tilt-y', '0deg');
            };

            flipCard.addEventListener('pointerleave', resetTilt);
            flipCard.addEventListener('pointercancel', resetTilt);
            flipCard.addEventListener('blur', resetTilt);
        }
    }

});
