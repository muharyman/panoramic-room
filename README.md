# Virtual Tour 360° — Villa Panorama

Sebuah proyek website virtual tour 360° interaktif berbasis **Three.js** dan **Vite**, meniru simulasi panorama interaktif seperti pada [referensi justeasy.cn](https://vr.justeasy.cn/view/4173o24p49e73011-1768276120.html).

## Fitur Utama
- **360° Panorama Viewer**: Menggunakan Three.js untuk merender gambar equirectangular pada _inverted sphere_.
- **Navigasi Interaktif**: Mendukung drag (mouse/touch) untuk memutar kamera dan scroll/pinch untuk zoom.
- **Transisi Antar Ruangan**: Efek transisi yang mulus saat berpindah antar panorama.
- **Scene Selector**: Thumbnail navigasi di bagian bawah untuk memilih ruangan.
- **Auto-rotate**: Kamera berputar otomatis saat pengguna menganggur.
- **Dukungan Gyroscope**: Menyesuaikan orientasi berdasarkan sensor gerak di perangkat mobile.
- **Mode VR**: Split-screen stereo untuk digunakan dengan kacamata VR.
- **Share Modal & QR Code**: Membagikan link panorama secara langsung lengkap dengan QR Code yang digenerate otomatis.

## Teknologi
- **Vite** — Build tool yang cepat.
- **Three.js** — Library 3D WebGL untuk merender sphere 360°.
- **HTML/CSS/Vanilla JS** — Tanpa framework berat, DOM dimanipulasi secara langsung.
- **QRCode.js** — Untung menghasilkan QR code pada popup share.

## Cara Menjalankan Project

1. Pastikan Anda telah menginstal **Node.js**.
2. Clone repositori ini:
   ```bash
   git clone https://github.com/muharyman/panoramic-room.git
   cd panoramic-room
   ```
3. Instal semua dependensi:
   ```bash
   npm install
   ```
4. Jalankan server pengembangan (development server):
   ```bash
   npm run dev
   ```
5. Buka browser dan arahkan ke alamat yang ditunjukkan (biasanya `http://localhost:5173`).

## Cara Mengganti Foto Panorama 360°

Semua data ruangan (scene) diatur di dalam `src/scene-manager.js`. 
Untuk menambahkan gambar:

1. Siapkan foto panorama 360° Anda (proyeksi **Equirectangular**). Format yang disarankan adalah JPG dengan rasio aspek 2:1 (misal: 4096×2048 px).
2. Simpan gambar tersebut ke dalam folder `public/panoramas/`.
3. Buat preview kecil/thumbnail dari gambar tersebut (misal: 300×200 px) dan simpan di folder `public/thumbnails/`.
4. Jika ingin mengubah namanya, silakan modifikasi array `SCENES` di `src/scene-manager.js`.

_Selamat bereksplorasi!_
