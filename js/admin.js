document.addEventListener('DOMContentLoaded', async () => {

    // ----------------------------------------------------
    // ELEMEN DOM
    // ----------------------------------------------------
    const loginSection = document.getElementById('loginSection');
    const dashboardSection = document.getElementById('dashboardSection');
    const formLogin = document.getElementById('formLogin');
    const btnLogin = document.getElementById('btnLogin');
    const btnLogout = document.getElementById('btnLogout');
    const tabelUcapanBody = document.getElementById('tabelUcapanBody');
    const inputCari = document.getElementById('inputCari');
    const infoJumlah = document.getElementById('infoJumlah');
    const filterStatusWrap = document.getElementById('filterStatus');
    const jumlahSemua = document.getElementById('jumlahSemua');
    const jumlahBelum = document.getElementById('jumlahBelum');
    const jumlahSudah = document.getElementById('jumlahSudah');

    const modalDetail = document.getElementById('modalDetail');
    const btnCloseModal = document.getElementById('btnCloseModal');
    const detailPesan = document.getElementById('detailPesan');
    const detailNama = document.getElementById('detailNama');
    const detailWaktu = document.getElementById('detailWaktu');

    const modalHapus = document.getElementById('modalHapus');
    const btnBatalHapus = document.getElementById('btnBatalHapus');
    const btnKonfirmasiHapus = document.getElementById('btnKonfirmasiHapus');
    const hapusTeks = document.getElementById('hapusTeks');
    const hapusGalat = document.getElementById('hapusGalat');

    // ----------------------------------------------------
    // STATE
    // ----------------------------------------------------
    let semuaUcapan = [];   // Seluruh data dari Supabase
    let kataKunci = '';     // Isi search bar (huruf kecil)
    let filterAktif = 'semua'; // semua | belum | sudah
    let sedangMemuat = false;
    let itemAkanDihapus = null;
    let sedangMenghapus = false;
    let fokusSebelumModal = null;

    // ----------------------------------------------------
    // 1. CEK SESI LOGIN SEBELUMNYA
    // ----------------------------------------------------
    const { data: { session } } = await _supabase.auth.getSession();
    if (session) {
        tampilkanDashboard();
    }

    // Jika sesi berakhir / logout dari tab lain, kembali ke halaman login
    _supabase.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') {
            tampilkanLogin();
        }
    });

    // ----------------------------------------------------
    // 2. LOGIN
    // ----------------------------------------------------
    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = document.getElementById('emailAdmin').value.trim();
        const password = document.getElementById('passwordAdmin').value.trim();

        btnLogin.disabled = true;
        btnLogin.innerHTML = '<span>Memeriksa...</span><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>';

        const { error } = await _supabase.auth.signInWithPassword({
            email: email,
            password: password,
        });

        btnLogin.disabled = false;
        btnLogin.innerHTML = '<span>Masuk Dashboard</span><i class="fa-solid fa-arrow-right-to-bracket" aria-hidden="true"></i>';

        if (error) {
            alert('Login gagal! Periksa kembali email dan password Anda.');
            return;
        }

        tampilkanDashboard();
    });

    // ----------------------------------------------------
    // 3. LOGOUT
    // ----------------------------------------------------
    btnLogout.addEventListener('click', async () => {
        await _supabase.auth.signOut();
        tampilkanLogin();
    });

    // ----------------------------------------------------
    // 4. PENCARIAN REAL-TIME (nama / pesan)
    // ----------------------------------------------------
    inputCari.addEventListener('input', () => {
        kataKunci = inputCari.value.trim().toLowerCase();
        renderTabel();
    });

    // Filter status: Semua / Belum Dibaca / Sudah Dibaca
    filterStatusWrap.addEventListener('click', (e) => {
        const chip = e.target.closest('button[data-filter]');
        if (!chip) return;

        filterAktif = chip.dataset.filter;
        perbaruiChipFilter();
        renderTabel();
    });

    // ----------------------------------------------------
    // 5. KLIK TOMBOL DETAIL / HAPUS (event delegation)
    // ----------------------------------------------------
    tabelUcapanBody.addEventListener('click', (e) => {
        const tombol = e.target.closest('button[data-aksi]');
        if (!tombol) return;

        const id = tombol.dataset.id;
        const item = semuaUcapan.find((u) => String(u.id) === String(id));
        if (!item) return;

        if (tombol.dataset.aksi === 'detail') {
            bukaDetail(item);
        } else if (tombol.dataset.aksi === 'hapus') {
            bukaModalHapus(item, tombol);
        }
    });

    // ----------------------------------------------------
    // FUNGSI TAMPILAN
    // ----------------------------------------------------
    function tampilkanLogin() {
        loginSection.classList.remove('hidden');
        dashboardSection.classList.add('hidden');
        formLogin.reset();
        semuaUcapan = [];
        kataKunci = '';
        filterAktif = 'semua';
        perbaruiChipFilter();
        perbaruiJumlahFilter();
        if (inputCari) inputCari.value = '';
        btnLogin.disabled = false;
        btnLogin.innerHTML = '<span>Masuk Dashboard</span><i class="fa-solid fa-arrow-right-to-bracket" aria-hidden="true"></i>';
        tutupModal();
        tutupModalHapus(true);
        itemAkanDihapus = null;
        sedangMenghapus = false;
    }

    async function tampilkanDashboard() {
        loginSection.classList.add('hidden');
        dashboardSection.classList.remove('hidden');
        await muatDataUcapan();
    }

    // ----------------------------------------------------
    // AMBIL DATA DARI SUPABASE (terbaru di atas)
    // ----------------------------------------------------
    async function muatDataUcapan() {
        if (sedangMemuat) return;
        sedangMemuat = true;

        tabelUcapanBody.innerHTML = `<tr class="baris-info"><td colspan="5">Memuat data...</td></tr>`;
        if (infoJumlah) infoJumlah.textContent = '';

        const { data, error } = await _supabase
            .from('ucapan')
            .select('*')
            .order('created_at', { ascending: false });

        sedangMemuat = false;

        if (error) {
            console.error('Gagal memuat ucapan:', error.message);
            tabelUcapanBody.innerHTML = `<tr class="baris-info galat"><td colspan="5">Gagal memuat data ucapan.</td></tr>`;
            return;
        }

        semuaUcapan = data || [];
        renderTabel();
    }

    // ----------------------------------------------------
    // FILTER STATUS: perbarui tampilan chip + jumlahnya
    // ----------------------------------------------------
    function perbaruiChipFilter() {
        filterStatusWrap.querySelectorAll('.filter-chip').forEach((chip) => {
            const aktif = chip.dataset.filter === filterAktif;
            chip.classList.toggle('aktif', aktif);
            chip.setAttribute('aria-pressed', String(aktif));
        });
    }

    function perbaruiJumlahFilter() {
        const belum = semuaUcapan.filter((item) => item.status !== 'Sudah').length;
        const sudah = semuaUcapan.length - belum;

        if (jumlahSemua) jumlahSemua.textContent = semuaUcapan.length;
        if (jumlahBelum) jumlahBelum.textContent = belum;
        if (jumlahSudah) jumlahSudah.textContent = sudah;
    }

    // ----------------------------------------------------
    // RENDER TABEL (mengikuti filter status + search bar)
    // ----------------------------------------------------
    function renderTabel() {
        perbaruiJumlahFilter();

        // Saring berdasarkan status lebih dulu
        const hasilFilter = semuaUcapan.filter((item) => {
            if (filterAktif === 'belum') return item.status !== 'Sudah';
            if (filterAktif === 'sudah') return item.status === 'Sudah';
            return true;
        });

        // Lalu saring berdasarkan kata kunci pencarian
        const hasil = kataKunci
            ? hasilFilter.filter((item) => {
                const nama = (item.nama || '').toLowerCase();
                const pesan = (item.pesan || '').toLowerCase();
                return nama.includes(kataKunci) || pesan.includes(kataKunci);
            })
            : hasilFilter;

        // Info jumlah data
        if (infoJumlah) {
            if (semuaUcapan.length === 0) {
                infoJumlah.textContent = '';
            } else if (kataKunci) {
                infoJumlah.textContent = `${hasil.length} dari ${semuaUcapan.length} ucapan`;
            } else {
                infoJumlah.textContent = `${hasil.length} ucapan`;
            }
        }

        // Kondisi kosong
        if (semuaUcapan.length === 0) {
            tabelUcapanBody.innerHTML = `<tr class="baris-info"><td colspan="5">Belum ada ucapan yang masuk.</td></tr>`;
            return;
        }

        if (hasil.length === 0) {
            let pesanKosong = 'Tidak ada ucapan yang cocok dengan pencarian.';
            if (filterAktif === 'belum') {
                pesanKosong = kataKunci
                    ? 'Tidak ada ucapan belum dibaca yang cocok dengan pencarian.'
                    : 'Tidak ada ucapan yang belum dibaca.';
            } else if (filterAktif === 'sudah') {
                pesanKosong = kataKunci
                    ? 'Tidak ada ucapan sudah dibaca yang cocok dengan pencarian.'
                    : 'Tidak ada ucapan yang sudah dibaca.';
            }
            tabelUcapanBody.innerHTML = `<tr class="baris-info"><td colspan="5">${pesanKosong}</td></tr>`;
            return;
        }

        tabelUcapanBody.innerHTML = '';
        hasil.forEach((item) => {
            const tanggal = formatTanggal(item.created_at);
            const sudahDibaca = item.status === 'Sudah';

            const badge = sudahDibaca
                ? `<span class="badge badge-lama">Sudah Dibaca ✨</span>`
                : `<span class="badge badge-baru">Belum Dibaca 📌</span>`;

            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="sel-waktu" data-label="Waktu">${tanggal}</td>
                <td class="sel-nama" data-label="Nama Pengirim">${escapeHtml(item.nama)}</td>
                <td class="sel-pesan" data-label="Isi Ucapan">${escapeHtml(item.pesan)}</td>
                <td class="sel-tengah" data-label="Status">${badge}</td>
                <td class="sel-tengah" data-label="Aksi">
                    <div class="aksi-tabel">
                        <button type="button" data-aksi="detail" data-id="${escapeHtml(String(item.id))}"
                            class="tombol-mini tombol-mini-ungu btn-interaktif">
                            Detail <i class="fa-solid fa-eye" aria-hidden="true"></i>
                        </button>
                        <button type="button" data-aksi="hapus" data-id="${escapeHtml(String(item.id))}"
                            class="tombol-mini tombol-mini-merah btn-interaktif">
                            Hapus <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
                        </button>
                    </div>
                </td>
            `;
            tabelUcapanBody.appendChild(row);
        });
    }

    // ----------------------------------------------------
    // DETAIL: buka modal + tandai "Sudah" di Supabase
    // ----------------------------------------------------
    // Kecilkan tulisan bertahap kalau isi ucapan panjang,
    // supaya seluruh pesan tetap muat dalam satu kartu story.
    function aturUkuranPesan() {
        if (!detailPesan) return;
        const kotak = detailPesan.closest('.detail-kotak');
        if (!kotak) return;

        let tinggi = window.matchMedia('(max-width: 420px)').matches ? 1.85 : 1.95;
        kotak.style.setProperty('--tinggi-baris', tinggi + 'rem');
        void kotak.offsetHeight; // paksa hitung ulang tata letak

        let percobaan = 0;
        while (kotak.scrollHeight > kotak.clientHeight + 1 && tinggi > 1.1 && percobaan < 20) {
            tinggi = Math.max(1.1, tinggi - 0.05);
            kotak.style.setProperty('--tinggi-baris', tinggi + 'rem');
            percobaan += 1;
        }
    }

    async function bukaDetail(item) {
        detailPesan.textContent = item.pesan || '';
        detailNama.textContent = `— ${item.nama || ''}`;
        detailWaktu.textContent = `Dikirim pada: ${formatTanggal(item.created_at)}`;

        modalDetail.classList.add('tampil');
        perbaruiKunciScroll();

        // Sesuaikan ukuran tulisan agar pesan panjang tetap terbaca utuh
        requestAnimationFrame(aturUkuranPesan);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                if (modalDetail.classList.contains('tampil')) aturUkuranPesan();
            });
        }

        // Jika sudah dibaca, tidak perlu update lagi
        if (item.status === 'Sudah') return;

        const { error } = await _supabase
            .from('ucapan')
            .update({ status: 'Sudah' })
            .eq('id', item.id);

        if (error) {
            console.error('Gagal memperbarui status:', error.message);
            return;
        }

        // Perbarui data lokal + badge tanpa reload halaman
        item.status = 'Sudah';
        renderTabel();
    }

    // ----------------------------------------------------
    // HAPUS UCAPAN (modal konfirmasi)
    // ----------------------------------------------------
    function bukaModalHapus(item, tombolPemicu) {
        itemAkanDihapus = item;
        fokusSebelumModal = tombolPemicu || document.activeElement;

        // Susun pesan dengan aman (tanpa innerHTML dari data user)
        hapusTeks.textContent = '';
        if (item.nama) {
            const nama = document.createElement('strong');
            nama.textContent = `"${item.nama}"`;
            hapusTeks.append('Ucapan dari ', nama, ' akan dihapus permanen dan tidak bisa dikembalikan.');
        } else {
            hapusTeks.textContent = 'Ucapan ini akan dihapus permanen dan tidak bisa dikembalikan.';
        }

        sembunyikanGalatHapus();
        modalHapus.classList.add('tampil');
        perbaruiKunciScroll();

        // Fokus ke tombol Batal agar aman untuk pengguna keyboard
        requestAnimationFrame(() => btnBatalHapus.focus());
    }

    function tutupModalHapus(paksa = false) {
        if (!modalHapus || !modalHapus.classList.contains('tampil')) return;
        if (sedangMenghapus && !paksa) return;

        modalHapus.classList.remove('tampil');
        itemAkanDihapus = null;
        perbaruiKunciScroll();

        // Kembalikan fokus ke tombol pemicu jika masih ada di halaman
        requestAnimationFrame(() => {
            if (fokusSebelumModal && document.contains(fokusSebelumModal)) {
                fokusSebelumModal.focus();
            } else if (inputCari) {
                inputCari.focus();
            }
            fokusSebelumModal = null;
        });
    }

    function tampilkanGalatHapus(pesan) {
        if (!hapusGalat) return;
        hapusGalat.textContent = pesan;
        hapusGalat.hidden = false;
    }

    function sembunyikanGalatHapus() {
        if (!hapusGalat) return;
        hapusGalat.textContent = '';
        hapusGalat.hidden = true;
    }

    async function hapusUcapan(item) {
        if (!item || sedangMenghapus) return;

        sedangMenghapus = true;
        sembunyikanGalatHapus();

        btnBatalHapus.disabled = true;
        btnKonfirmasiHapus.disabled = true;
        btnKonfirmasiHapus.setAttribute('aria-busy', 'true');
        btnKonfirmasiHapus.innerHTML =
            '<span>Menghapus...</span><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>';

        const { error } = await _supabase
            .from('ucapan')
            .delete()
            .eq('id', item.id);

        sedangMenghapus = false;
        btnBatalHapus.disabled = false;
        btnKonfirmasiHapus.disabled = false;
        btnKonfirmasiHapus.removeAttribute('aria-busy');
        btnKonfirmasiHapus.innerHTML =
            '<span>Ya, Hapus</span><i class="fa-solid fa-trash-can" aria-hidden="true"></i>';

        if (error) {
            console.error('Gagal menghapus:', error.message);
            tampilkanGalatHapus('Gagal menghapus ucapan. Silakan coba lagi.');
            return;
        }

        // Hapus dari data lokal lalu render ulang
        semuaUcapan = semuaUcapan.filter((u) => String(u.id) !== String(item.id));
        renderTabel();
        tutupModalHapus(true);
    }

    btnBatalHapus.addEventListener('click', () => tutupModalHapus());

    btnKonfirmasiHapus.addEventListener('click', () => {
        if (itemAkanDihapus) hapusUcapan(itemAkanDihapus);
    });

    modalHapus.addEventListener('click', (e) => {
        if (e.target === modalHapus) tutupModalHapus();
    });

    // ----------------------------------------------------
    // MODAL: TUTUP
    // ----------------------------------------------------
    function tutupModal() {
        if (!modalDetail) return;
        modalDetail.classList.remove('tampil');
        perbaruiKunciScroll();
    }

    function perbaruiKunciScroll() {
        const adaModal =
            (modalDetail && modalDetail.classList.contains('tampil')) ||
            (modalHapus && modalHapus.classList.contains('tampil'));
        document.body.classList.toggle('modal-terbuka', Boolean(adaModal));
    }

    if (btnCloseModal) {
        btnCloseModal.addEventListener('click', tutupModal);
    }

    if (modalDetail) {
        modalDetail.addEventListener('click', (e) => {
            if (e.target === modalDetail) tutupModal();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (modalHapus && modalHapus.classList.contains('tampil')) {
            tutupModalHapus();
        } else {
            tutupModal();
        }
    });

    // ----------------------------------------------------
    // UTILITAS
    // ----------------------------------------------------
    function formatTanggal(isoString) {
        if (!isoString) return '-';
        return new Date(isoString).toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short'
        });
    }

    // Amankan teks dari injeksi HTML / script
    function escapeHtml(text) {
        if (text === null || text === undefined) return '';
        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});
