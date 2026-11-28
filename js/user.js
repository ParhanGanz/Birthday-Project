document.addEventListener('DOMContentLoaded', () => {

    // ----------------------------------------------------
    // EFEK KETIK OTOMATIS (TYPING EFFECT) PADA JUDUL
    // ----------------------------------------------------
    const titleElement = document.getElementById('typingTitle');
    const textTujuan = "🎉 Welcome to Parhan's Birthday";

    if (titleElement) {
        // Siapkan wadah teks + kursor berkedip
        titleElement.innerHTML = '<span id="typingText"></span><span id="typingCursor" class="kursor-ketik">|</span>';
        const textElement = document.getElementById('typingText');
        const cursorElement = document.getElementById('typingCursor');

        // Array.from agar emoji tetap utuh saat diketik
        const huruf = Array.from(textTujuan);
        let index = 0;

        function ketikTeks() {
            if (index < huruf.length) {
                textElement.textContent = huruf.slice(0, index + 1).join('');
                index++;
                setTimeout(ketikTeks, 100);
            } else {
                // Setelah selesai: jeda sebentar, lalu ulangi dari awal
                cursorElement.style.opacity = '0';
                setTimeout(() => {
                    index = 0;
                    textElement.textContent = '';
                    cursorElement.style.opacity = '1';
                    ketikTeks();
                }, 2500);
            }
        }

        // Kursor berkedip terus selama mengetik
        setInterval(() => {
            if (index < huruf.length) {
                cursorElement.style.opacity = cursorElement.style.opacity === '0' ? '1' : '0';
            }
        }, 500);

        ketikTeks();
    }

    // ----------------------------------------------------
    // 1. EFEK KONFETI SAAT HALAMAN DIBUKA
    // ----------------------------------------------------
    if (typeof confetti === 'function') {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
        });
    }

    // ----------------------------------------------------
    // 2. LOGIKA FORM UCAPAN & SUBMIT KE SUPABASE
    // ----------------------------------------------------
    const formUcapan = document.getElementById('formUcapan');
    const btnKirim = document.getElementById('btnKirim');
    const modalTerimaKasih = document.getElementById('modalTerimaKasih');
    const modalPesan = document.getElementById('modalPesan');

    const teksTombolNormal = '<span>Kirim Ucapan</span><i class="fa-solid fa-paper-plane" aria-hidden="true"></i>';
    const teksTombolKirim = '<span>Mengirim...</span><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>';

    // Batas maksimal pengiriman per perangkat/browser
    const BATAS_KIRIM = 3;
    const KUNCI_JUMLAH = 'jumlah_kirim';

    // Baca counter dengan aman; nilai rusak/kosong/kunci hilang dianggap 0
    function ambilJumlahKirim() {
        try {
            const nilai = parseInt(localStorage.getItem(KUNCI_JUMLAH), 10);
            return Number.isNaN(nilai) || nilai < 0 ? 0 : nilai;
        } catch (e) {
            // localStorage diblokir (mode privat/izin browser): anggap belum kirim
            return 0;
        }
    }

    // Simpan counter; kalau penyimpanan diblokir, jangan sampai menggagalkan pengiriman
    function simpanJumlahKirim(nilai) {
        try {
            localStorage.setItem(KUNCI_JUMLAH, String(nilai));
        } catch (e) {
            console.warn('Gagal menyimpan jumlah kirim:', e.message);
        }
    }

    // Simpan ucapan terakhir agar bisa dibaca di review.html
    function simpanUcapanSaya(nama, pesan) {
        try {
            localStorage.setItem('my_nama', nama);
            localStorage.setItem('my_pesan', pesan);
        } catch (e) {
            console.warn('Gagal menyimpan ucapan ke localStorage:', e.message);
        }
    }

    if (!formUcapan) return;

    formUcapan.addEventListener('submit', async (e) => {
        e.preventDefault();

        // ----------------------------------------------------
        // CEK BATAS 3X KIRIM SEBELUM KE DATABASE
        // ----------------------------------------------------
        const jumlahKirim = ambilJumlahKirim();

        if (jumlahKirim >= BATAS_KIRIM) {
            alert(
                `Terima kasih sudah berbagi doa untuk Parhan! 🙏\n\n` +
                `Kamu sudah mengirim ${BATAS_KIRIM} kali, jadi batas maksimal pengiriman sudah tercapai. ` +
                `Sekarang kamu akan diarahkan ke halaman ucapan untuk melihat semua doa yang masuk. 💙`
            );
            window.location.href = 'review.html';
            return;
        }

        const nama = document.getElementById('nama').value.trim();
        const pesan = document.getElementById('pesan').value.trim();

        // Ubah tombol jadi loading
        btnKirim.disabled = true;
        btnKirim.innerHTML = teksTombolKirim;

        try {
            // Masukkan data ke tabel 'ucapan' di Supabase
            const { error } = await _supabase
                .from('ucapan')
                .insert([{ nama: nama, pesan: pesan }]);

            if (error) throw error;

            // Simpan data ke localStorage agar bisa dibaca di review.html
            simpanUcapanSaya(nama, pesan);

            // Tambah counter hanya setelah pengiriman berhasil
            simpanJumlahKirim(jumlahKirim + 1);

            // Konfeti ekstra saat berhasil
            if (typeof confetti === 'function') {
                confetti({
                    particleCount: 150,
                    spread: 100,
                    origin: { y: 0.5 }
                });
            }

            // Munculkan modal terima kasih dengan transisi halus
            if (modalPesan) {
                modalPesan.textContent = `Terima kasih banyak, ${nama}! Doamu sudah tersimpan dengan aman.`;
            }
            modalTerimaKasih.classList.add('tampil');

            btnKirim.disabled = false;
            btnKirim.innerHTML = teksTombolNormal;

        } catch (error) {
            console.error('Gagal mengirim:', error.message);
            alert('Terjadi kesalahan saat mengirim ucapan. Coba lagi ya!');
            btnKirim.disabled = false;
            btnKirim.innerHTML = teksTombolNormal;
        }
    });
});
