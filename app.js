// ---------------------------------------------------------------- Pengaturan
const PEMISAH = ",";   // ganti "." bila ingin 22.000

const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const aman = t => String(t ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uang = v => (String(v).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 12)).replace(/\B(?=(\d{3})+$)/g, PEMISAH);
const angka = v => Number(String(v).replace(/\D/g, "").slice(0, 12));
const dua = n => String(n).padStart(2, "0");
const waktu = iso => { const t = new Date(iso); return `${dua(t.getDate())}-${dua(t.getMonth() + 1)}-${t.getFullYear()} ${dua(t.getHours())}:${dua(t.getMinutes())}:${dua(t.getSeconds())}`; };
const tanggal = s => new Date(s + "T00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

// --------------------------------------------------- Penyimpanan di browser
const baca = (k, bawaan) => { try { return JSON.parse(localStorage.getItem(k)) ?? bawaan; } catch { return bawaan; } };
let toko = baca("struk_toko", {}), riwayat = baca("struk_riwayat", []);
function simpan() {
  try {
    localStorage.setItem("struk_toko", JSON.stringify(toko));
    localStorage.setItem("struk_riwayat", JSON.stringify(riwayat));
    return true;
  } catch { return false; }
}
function pesan(t) { $("#pesan").textContent = t; $("#pesan").hidden = !t; }

// ----------------------------------------------------------------- Hitungan
function hitung() {
  const barang = [], salah = [], f = $("#form").elements;
  let total = 0, ribuan = 0;
  $$(".barang").forEach((el, i) => {
    const v = n => $(`[name=${n}]`, el).value.trim(), no = `Baris ${i + 1}: `;
    const nama = v("nama"), harga = angka(v("harga")), q = v("jumlah").replace(",", ".");
    if (!nama && !harga) return;                       // baris kosong diabaikan
    if (!nama) salah.push(no + "nama barang belum diisi.");
    if (!/^\d{1,6}(\.\d{1,3})?$/.test(q) || !Number(q)) return salah.push(no + "jumlah tidak valid.");
    const m = Math.round(q * 1000);                    // jumlah dalam perseribu, agar 1,5 kg tepat
    const nilai = Number((BigInt(m) * BigInt(harga) + 500n) / 1000n);
    barang.push({ nama, jumlah: m / 1000, harga, nilai });
    total += nilai; ribuan += m;
  });
  const kosong = !barang.length && !salah.length;
  if (kosong) salah.push("Isi minimal satu barang.");
  const { logo, ...infoToko } = toko;
  return { salah, kosong, isi: {
    toko: infoToko, pembeli: f.pembeli.value.trim(), alamat: f.alamat.value.trim(), kirim: f.kirim.value,
    lunas: f.lunas.value === "1", barang, jumlah: ribuan / 1000, total } };
}

// ------------------------------------------------------------ Tampilan struk
function struk(s) {
  // Diskon & ongkir hanya muncul pada struk lama yang sudah memakainya.
  const t = s.toko, ada = (v, h) => v ? h : "";
  return `<article class="struk">
  <div class="kop">${toko.logo ? `<img src="${aman(toko.logo)}" alt="${aman(t.nama)}">` : `<h2>${aman(t.nama || "Nama toko")}</h2>`}</div>
  ${ada(s.pembeli || s.alamat, `<div class="info"><span>Dikirim ke :</span><span>${aman(s.pembeli)}${ada(s.alamat, "<br>" + aman(s.alamat))}</span></div>`)}
  ${s.kirim ? `<div class="info"><span>Tanggal kirim :</span><span>${aman(tanggal(s.kirim))}</span></div>` : ""}
  <div class="info"><span>Status order :</span><b class="${s.lunas ? "lunas" : "belum"}">${s.lunas ? "Lunas" : "Belum lunas"}</b></div>
  <div class="toko">${ada(toko.logo, `<div>${aman(t.nama)}</div>`)}<div>${aman(t.telepon)}</div><div>${aman(t.alamat)}</div></div>
  <div class="ref">Ref. ${aman(s.ref || "(dibuat saat disimpan)")}</div>
  <table>
    <thead><tr><th>Barang</th><th>Jml</th><th>Harga</th><th>Total</th></tr></thead>
    <tbody>${s.barang.map(b => `<tr><td>${aman(b.nama)}${ada(b.diskon, `<small>Disc. -${uang(b.diskon)}</small>`)}</td><td>${aman(b.jumlah)}</td><td>${uang(b.harga)}</td><td>${uang(b.nilai)}</td></tr>`).join("")}</tbody>
    <tfoot>
      ${s.diskon ? `<tr><td colspan="3">Total diskon</td><td>-${uang(s.diskon)}</td></tr>` : ""}
      ${s.ongkir ? `<tr><td colspan="3">Biaya pengiriman</td><td>${uang(s.ongkir)}</td></tr>` : ""}
      <tr class="total"><td>Total</td><td>${aman(s.jumlah)}</td><td colspan="2">Rp ${uang(s.total)}</td></tr>
    </tfoot>
  </table>
  <div class="cap"><span>${s.lunas ? "LUNAS" : "BELUM LUNAS"}</span></div>
  <div class="kaki"><div>Tgl. ${waktu(s.dibuat || new Date())}</div>${ada(t.email, `<div>Email: ${aman(t.email)}</div>`)}<div>${aman(t.catatan)}</div></div>
</article>`;
}

// -------------------------------------------------------------- Buat struk
const form = $("#form"), daftar = $("#daftar");
function tambah(fokus) {
  daftar.append($("#baris").content.cloneNode(true));
  if (fokus) $("[name=nama]", daftar.lastElementChild).focus();
}
function pratinjau() {
  const { isi, salah, kosong } = hitung();
  $("#pratinjau").innerHTML = (salah.length && !kosong ? `<ul class="salah">${salah.map(p => `<li>${aman(p)}</li>`).join("")}</ul>` : "") + struk(isi);
}
let harga = new Map();
function muatSaran() {                                 // harga terakhir tiap barang
  harga = new Map(riwayat.flatMap(r => r.barang.map(b => [b.nama, b.harga])));
  $("#saran").innerHTML = [...harga.keys()].sort().map(n => `<option value="${aman(n)}">`).join("");
}
form.addEventListener("input", e => {
  const el = e.target;
  if (el.classList.contains("uang")) {                 // sisipkan pemisah ribuan, jaga kursor
    const sisa = el.value.slice(el.selectionStart).replace(/\D/g, "").length;
    el.value = uang(el.value);
    let p = el.value.length;
    for (let n = sisa; n > 0 && p > 0; ) if (/\d/.test(el.value[--p])) n--;
    el.setSelectionRange(p, p);
  }
  if (el.name === "nama" && harga.has(el.value)) $("[name=harga]", el.closest(".barang")).value = uang(harga.get(el.value));
  $("#galat").hidden = true;
  pratinjau();
});
daftar.addEventListener("click", e => {
  if (!e.target.matches(".hapus")) return;
  e.target.closest(".barang").remove();
  if (!daftar.children.length) tambah();
  pratinjau();
});
daftar.addEventListener("keydown", e => {              // Enter = barang baru
  if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); tambah(true); }
});
$("#tambah").onclick = () => tambah(true);
function kosongkan() { form.reset(); daftar.replaceChildren(); tambah(); }

form.addEventListener("submit", e => {
  e.preventDefault();
  const { isi, salah } = hitung(), galat = t => { $("#galat").textContent = t; $("#galat").hidden = false; };
  if (salah.length) return galat(salah.join(" "));
  const t = new Date(), huruf = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  isi.dibuat = t.toISOString();
  do isi.ref = `S-${dua(t.getFullYear() % 100)}${dua(t.getMonth() + 1)}${dua(t.getDate())}-` +
    [...crypto.getRandomValues(new Uint8Array(7))].map(n => huruf[n % 32]).join("");
  while (riwayat.some(r => r.ref === isi.ref));
  riwayat = [...baca("struk_riwayat", []), isi];       // baca ulang: aman bila dua tab terbuka
  if (!simpan()) { riwayat.pop(); return galat("Penyimpanan browser penuh atau dimatikan. Struk belum tersimpan."); }
  kosongkan();
  location.hash = "struk/" + isi.ref;
});

// ------------------------------------------------------------ Halaman struk
let kini;
async function buatGambar() {
  const k = await html2canvas($("#hasil .struk"), { scale: 3, backgroundColor: "#fff", logging: false });
  const blob = await new Promise(r => k.toBlob(r, "image/png"));
  return new File([blob], kini.ref + ".png", { type: "image/png" });
}
function unduh(file) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$("#gambar").onclick = async () => { try { unduh(await buatGambar()); } catch { pesan("Gambar gagal dibuat. Coba tombol Cetak / PDF."); } };
$("#cetak").onclick = () => print();
$("#baru").onclick = () => { location.hash = "buat"; };
$("#bagikan").hidden = !navigator.canShare?.({ files: [new File(["x"], "x.png", { type: "image/png" })] });
$("#bagikan").onclick = async () => {
  try { await navigator.share({ files: [await buatGambar()] }); }
  catch (e) { if (e.name !== "AbortError") pesan("Tidak bisa membagikan. Simpan gambarnya lalu kirim manual."); }
};

// ------------------------------------------------------------------ Riwayat
function tampilRiwayat() {
  const c = $("#cari").value.trim().toLowerCase();
  const cocok = riwayat.filter(r => (r.ref + " " + r.pembeli).toLowerCase().includes(c)).reverse();
  $("#rekaman").innerHTML = cocok.map(r => `<div class="rekam" data-ref="${aman(r.ref)}">
    <a href="#struk/${aman(r.ref)}">${aman(r.ref)}</a><span class="redup">${waktu(r.dibuat)}${r.pembeli ? " · " + aman(r.pembeli) : ""}</span><b>Rp ${uang(r.total)}</b>
    <div class="tombol"><span class="${r.lunas ? "lunas" : "belum"}">${r.lunas ? "Lunas" : "Belum lunas"}</span>
    <button class="polos" data-aksi="status">${r.lunas ? "Tandai belum lunas" : "Tandai lunas"}</button>
    <button class="polos merah" data-aksi="hapus">Hapus</button></div></div>`).join("") ||
    `<p class="redup">${c ? "Tidak ada struk yang cocok." : "Belum ada struk. Buat struk pertama dari menu Buat struk."}</p>`;
}
$("#cari").oninput = tampilRiwayat;
$("#rekaman").onclick = e => {
  const aksi = e.target.dataset.aksi;
  if (!aksi) return;
  const ref = e.target.closest(".rekam").dataset.ref;
  if (aksi === "hapus" && !confirm("Hapus struk ini? Tidak bisa dikembalikan.")) return;
  riwayat = baca("struk_riwayat", []);
  if (aksi === "hapus") riwayat = riwayat.filter(r => r.ref !== ref);
  else riwayat.forEach(r => { if (r.ref === ref) r.lunas = !r.lunas; });
  if (!simpan()) pesan("Perubahan gagal disimpan.");
  tampilRiwayat();
};

// --------------------------------------------------------- Toko & cadangan
const fToko = $("#form-toko");
async function kecilkan(file) {                        // logo maks. 400 px agar hemat tempat
  const g = await createImageBitmap(file), s = Math.min(1, 400 / Math.max(g.width, g.height));
  const k = document.createElement("canvas");
  k.width = Math.max(1, g.width * s); k.height = Math.max(1, g.height * s);
  k.getContext("2d").drawImage(g, 0, 0, k.width, k.height);
  return k.toDataURL("image/png");
}
function tampilToko() {
  for (const n of ["nama", "telepon", "alamat", "email", "catatan"]) fToko.elements[n].value = toko[n] || "";
  fToko.elements.logo.value = ""; fToko.elements.hapuslogo.checked = false;
  $("#cek-logo").hidden = !toko.logo;
}
fToko.addEventListener("submit", async e => {
  e.preventDefault();
  const f = fToko.elements, lama = toko, baruToko = { logo: f.hapuslogo.checked ? "" : toko.logo };
  for (const n of ["nama", "telepon", "alamat", "email", "catatan"]) baruToko[n] = f[n].value.trim();
  try { if (f.logo.files[0]) baruToko.logo = await kecilkan(f.logo.files[0]); }
  catch { return pesan("Logo tidak bisa dibaca. Gunakan file PNG, JPG, atau WEBP."); }
  toko = baruToko;
  if (!simpan()) { toko = lama; return pesan("Data toko gagal disimpan."); }
  $("#judul-toko").textContent = toko.nama; tampilToko(); pesan("Data toko tersimpan.");
});
$("#ekspor").onclick = () => unduh(new File([JSON.stringify({ toko, riwayat })], `cadangan-struk-${new Date().toLocaleDateString("sv")}.json`));
$("#impor").onclick = () => $("#berkas").click();
$("#berkas").onchange = async e => {
  const file = e.target.files[0];
  try {
    const d = JSON.parse(await file.text());
    if (!d.toko || !Array.isArray(d.riwayat) || !d.riwayat.every(r => r.ref && r.toko && Array.isArray(r.barang))) throw 0;
    if (confirm(`Ganti semua data di browser ini dengan cadangan berisi ${d.riwayat.length} struk?`)) {
      const lama = [toko, riwayat];
      toko = d.toko; riwayat = d.riwayat;
      if (simpan()) { halaman(); pesan("Cadangan dipulihkan."); } else { [toko, riwayat] = lama; pesan("Cadangan gagal disimpan."); }
    }
  } catch { pesan("File ini bukan cadangan struk yang valid."); }
  e.target.value = "";
};

// ----------------------------------------------------------------- Navigasi
function halaman() {
  let [h, ref] = location.hash.slice(1).split("/");
  pesan("");
  if (!toko.nama) { h = "toko"; pesan("Isi data toko Anda dulu, lalu mulai membuat struk."); }
  if (h === "struk") { kini = riwayat.find(r => r.ref === ref); if (!kini) h = "riwayat"; }
  if (!["buat", "struk", "riwayat", "toko"].includes(h)) h = "buat";
  $$("[data-hal]").forEach(s => { s.hidden = s.dataset.hal !== h; });
  $$("nav a").forEach(a => a.getAttribute("href") === "#" + h ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  $("#judul-toko").textContent = toko.nama || "Struk";
  if (h === "buat") { muatSaran(); pratinjau(); }
  if (h === "struk") $("#hasil").innerHTML = struk(kini);
  if (h === "riwayat") tampilRiwayat();
  if (h === "toko") tampilToko();
  scrollTo(0, 0);
}
addEventListener("hashchange", halaman);
addEventListener("storage", () => { toko = baca("struk_toko", {}); riwayat = baca("struk_riwayat", []); halaman(); });
tambah(); halaman();
