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
