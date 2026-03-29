# Blade Ascension (Web Edition)

**Blade Ascension** adalah game Action RPG Third-Person berbasis web yang mengadopsi 100% mekanik dari game populer "Swordburst 2". Game ini dibangun menggunakan teknologi web modern untuk memberikan pengalaman bermain yang mulus langsung di browser.

## ⚔️ Fitur Utama (Phase 1)
- **Humanoid Blocky Character**: Model karakter 6-bagian khas Swordburst 2 dengan animasi berjalan dan berlari yang dinamis.
- **Third-Person Controller**: Kamera yang mengikuti karakter secara halus (Smooth Follow) dengan kontrol WASD + Mouse Look.
- **Modern HUD (Swordburst 2 Style)**: 
  - Desain *Slanted* (miring) yang ikonik.
  - Efek *Glassmorphism* transparan yang premium.
  - Stat Tracking (HP, Stamina, XP, Level, dan Vel).
- **Stamina System**: Mekanik sprint (Shift) yang mengonsumsi stamina secara real-time.

## 🚀 Teknologi
- **Core**: JavaScript ES6+ (Vanilla)
- **Rendering**: [Three.js](https://threejs.org/) (WebGL)
- **Physics**: [Cannon-es](https://github.com/pmndrs/cannon-es)
- **Audio**: [Howler.js](https://howlerjs.com/)
- **Build Tool**: [Vite](https://vitejs.dev/)

## 🛠️ Instalasi & Cara Menjalankan

### Prasyarat
- [Node.js](https://nodejs.org/) (versi 16 atau lebih baru)
- npm (atau pnpm/yarn)

### Langkah-langkah
1. Clone atau download repositori ini.
2. Buka terminal di direktori proyek.
3. Instal dependensi:
   ```bash
   npm install
   ```
4. Jalankan development server:
   ```bash
   npm run dev
   ```
5. Buka browser dan arahkan ke alamat yang muncul di terminal (biasanya `http://localhost:5173`).

## 🗺️ Roadmap Pengembangan
- **Phase 1 (Selesai)**: Dasar Engine, Controller, dan UI.
- **Phase 2 (Next)**: Sistem Senjata, AI Musuh, dan Leveling XP.
- **Phase 3**: Floor Progression (11 Lantai), Skill System, dan Item Drop.
- **Phase 4**: Upgrade System (Crystal Forge) dan Ekonomi Vel.
- **Phase 5**: Polish & SFX.

---
*Game ini dikembangkan sebagai penghormatan terhadap Swordburst 2 dengan optimasi untuk platform Web.*
