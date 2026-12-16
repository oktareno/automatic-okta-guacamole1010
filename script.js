// Daftar produk: ubah atau tambah di sini
const produk = [
  { id: 1, nama: "Balok Susun", kategori: "Edukasi", harga: 85000, gambar: "🧱" },
  { id: 2, nama: "Puzzle Hewan", kategori: "Edukasi", harga: 45000, gambar: "🧩" },
  { id: 3, nama: "Boneka Beruang", kategori: "Boneka", harga: 120000, gambar: "🧸" },
  { id: 4, nama: "Mobil Remote", kategori: "Kendaraan", harga: 175000, gambar: "🚗" },
  { id: 5, nama: "Kereta Mini", kategori: "Kendaraan", harga: 150000, gambar: "🚂" },
  { id: 6, nama: "Robot Pintar", kategori: "Elektronik", harga: 210000, gambar: "🤖" },
  { id: 7, nama: "Bola Warna", kategori: "Luar Ruang", harga: 30000, gambar: "⚽" },
  { id: 8, nama: "Layang-layang", kategori: "Luar Ruang", harga: 25000, gambar: "🪁" }
];

const NOMOR_WA = "6282179669172"; // format internasional: 62 menggantikan 0
const $ = (s) => document.querySelector(s);
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
const keranjang = {}; // { idProduk: jumlah }
let kategoriAktif = "Semua";

function tampilKategori() {
  const daftar = ["Semua", ...new Set(produk.map((p) => p.kategori))];
  $("#kategori").innerHTML = daftar
    .map((k) => `<button data-kategori="${k}" class="${k === kategoriAktif ? "aktif" : ""}">${k}</button>`)
    .join("");
}

function tampilProduk() {
  const kata = $("#cari").value.trim().toLowerCase();
  const hasil = produk.filter(
    (p) => (kategoriAktif === "Semua" || p.kategori === kategoriAktif) && p.nama.toLowerCase().includes(kata)
  );
  $("#produk").innerHTML = hasil.length
    ? hasil.map((p) => `
      <article class="kartu">
        <div class="gambar" aria-hidden="true">${p.gambar}</div>
        <div class="info">
          <h3>${p.nama}</h3>
          <span class="harga">${rupiah(p.harga)}</span>
          <button data-tambah="${p.id}">Tambah ke keranjang</button>
        </div>
      </article>`).join("")
    : "<p>Mainan tidak ditemukan. Coba kata atau kategori lain.</p>";
}

function tampilKeranjang() {
  let total = 0;
  let jumlah = 0;
  const baris = Object.entries(keranjang).map(([id, qty]) => {
    const p = produk.find((x) => x.id === Number(id));
    total += p.harga * qty;
    jumlah += qty;
    return `<li class="baris">
      <span>${p.gambar} ${p.nama}<br><small>${rupiah(p.harga * qty)}</small></span>
      <span>
        <button data-ubah="${id}" data-nilai="-1" aria-label="Kurangi">−</button>
        ${qty}
        <button data-ubah="${id}" data-nilai="1" aria-label="Tambah">+</button>
      </span>
    </li>`;
  });
  $("#isi").innerHTML = baris.join("") || "<li>Keranjang masih kosong.</li>";
  $("#total").textContent = rupiah(total);
  $("#jumlah").textContent = jumlah;
}

function ubahJumlah(id, nilai) {
  keranjang[id] = (keranjang[id] || 0) + nilai;
  if (keranjang[id] <= 0) delete keranjang[id];
  $("#pesan").textContent = "";
  tampilKeranjang();
}

document.addEventListener("click", (e) => {
  const tombol = e.target.closest("button");
  if (!tombol) return;
  const { kategori, tambah, ubah, nilai } = tombol.dataset;
  if (kategori) {
    kategoriAktif = kategori;
    tampilKategori();
    tampilProduk();
  }
  if (tambah) ubahJumlah(tambah, 1);
  if (ubah) ubahJumlah(ubah, Number(nilai));
});

$("#cari").addEventListener("input", tampilProduk);
$("#bukaKeranjang").addEventListener("click", () => ($("#keranjang").hidden = false));
$("#tutup").addEventListener("click", () => ($("#keranjang").hidden = true));

// Dipakai oleh form keranjang dan Form Pemesanan
async function kirimPesanan(form, item, pesan) {
  if (!pengguna) {
    pesan.textContent = "Silakan masuk dulu untuk memesan.";
    $("#dialogAkun").showModal();
    return false;
  }
  const data = new FormData(form);
  const isian = {
    nama: data.get("nama").trim(),
    kontak: data.get("kontak").trim(),
    alamat: (data.get("alamat") || "").trim(),
    catatan: (data.get("catatan") || "").trim()
  };
  const total = item.reduce((t, i) => t + i.harga * i.jumlah, 0);
  const tombol = form.querySelector("button[type=submit]");

  // Tab dibuka sebelum menyimpan agar tidak diblokir browser
  const tabWa = window.open("", "_blank");
  tombol.disabled = true;
  pesan.textContent = "Mengirim pesanan...";
  const { error } = await db.from("pesanan").insert({ ...isian, item, total });
  tombol.disabled = false;

  if (error) {
    tabWa?.close();
    pesan.textContent = "Pesanan gagal disimpan: " + error.message;
    return false;
  }

  const teks = [
    "Halo, saya mau pesan:",
    ...item.map((i) => `- ${i.nama} x${i.jumlah} = ${rupiah(i.harga * i.jumlah)}`),
    `Total: ${rupiah(total)}`,
    "",
    `Nama: ${isian.nama}`,
    `Kontak: ${isian.kontak}`,
    isian.alamat ? `Alamat: ${isian.alamat}` : null,
    isian.catatan ? `Catatan: ${isian.catatan}` : null
  ].filter((baris) => baris !== null).join("\n");
  const urlWa = `https://wa.me/${NOMOR_WA}?text=${encodeURIComponent(teks)}`;
  if (tabWa) tabWa.location.href = urlWa;
  else window.location.href = urlWa;

  form.reset();
  pesan.textContent = "Pesanan tersimpan. Tekan kirim di WhatsApp untuk menyelesaikan.";
  return true;
}

const barisItem = (id, jumlah) => {
  const p = produk.find((x) => x.id === Number(id));
  return { nama: p.nama, harga: p.harga, jumlah };
};

$("#checkout").addEventListener("submit", async (e) => {
  e.preventDefault();
  const item = Object.entries(keranjang).map(([id, qty]) => barisItem(id, qty));
  if (!item.length) {
    $("#pesan").textContent = "Pilih minimal satu mainan dulu.";
    return;
  }
  if (await kirimPesanan(e.target, item, $("#pesan"))) {
    Object.keys(keranjang).forEach((id) => delete keranjang[id]);
    tampilKeranjang();
  }
});

$("#pilihItem").innerHTML = produk
  .map((p) => `<option value="${p.id}">${p.nama} - ${rupiah(p.harga)}</option>`)
  .join("");

$("#formPesan").addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  const item = [barisItem(data.get("item"), Number(data.get("jumlah")))];
  kirimPesanan(e.target, item, $("#pesanForm"));
});

tampilKategori();
tampilProduk();
tampilKeranjang();

// ===== Login Supabase =====
// URL proyek dipakai tanpa /rest/v1/
const SUPABASE_URL = "https://mugadwwfndlenmjyionb.supabase.co";
const SUPABASE_KEY = "sb_publishable_t1UYafh8qIzJ7MJI5hDoTQ_sNJduhTH";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
let pengguna = null;

// Dipanggil saat halaman dibuka, login, dan logout
db.auth.onAuthStateChange((_event, session) => {
  pengguna = session?.user ?? null;
  $("#emailUser").textContent = pengguna?.email ?? "";
  $("#tombolAkun").textContent = pengguna ? "Keluar" : "Masuk";
});

$("#tombolAkun").addEventListener("click", async () => {
  if (!pengguna) return $("#dialogAkun").showModal();
  const { error } = await db.auth.signOut();
  if (error) alert("Gagal keluar: " + error.message);
});

$("#batalAkun").addEventListener("click", () => $("#dialogAkun").close());

$("#formAkun").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const daftar = e.submitter?.value === "daftar";
  const kredensial = Object.fromEntries(new FormData(form));
  const pesan = $("#pesanAkun");

  pesan.textContent = "Memproses...";
  const { data, error } = daftar
    ? await db.auth.signUp(kredensial)
    : await db.auth.signInWithPassword(kredensial);

  if (error) {
    pesan.textContent = "Gagal: " + error.message;
  } else if (!data.session) {
    pesan.textContent = "Cek email Anda untuk konfirmasi, lalu masuk.";
  } else {
    pesan.textContent = "";
    form.reset();
    $("#dialogAkun").close();
    $("#pesan").textContent = "";
  }
});
