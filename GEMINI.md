============================================================
PROJECT: BLADE ASCENSION (WEB VERSION)
============================================================
Action RPG Third-Person
100% Clone of Roblox's Swordburst 2 Mechanics
Platform: Web (HTML5 / JavaScript / Three.js)
============================================================

1. GAME OVERVIEW & VISION
============================================================
Blade Ascension adalah game action RPG third-person yang mengadopsi 100% mekanik dari game Roblox "Swordburst 2". Semua sistem, formula damage, progression, dan feel gameplay harus identik dengan versi aslinya. Tidak boleh ada penyederhanaan atau perubahan mekanik inti.

Latar belakang: Pemain adalah seorang petualang yang harus menaiki menara/lantai demi lantai, mengalahkan musuh dan bos untuk mencapai puncak. Nama "Blade Ascension" mencerminkan perjalanan naik (ascension) menggunakan pedang (blade).

Target: Game dengan 11 floor, 6 tipe senjata, 11 skill, sistem leveling, upgrade system, dan ekonomi yang persis seperti Swordburst 2.

============================================================
2. CORE MECHANICS (WAJIB PERSIS)
============================================================

2.1 FLOOR PROGRESSION SYSTEM
Harus ada 11 floor dengan urutan dan karakteristik:

Floor 1A: Virhst Woodlands (Hutan) - Area awal, farming
Floor 1B: Arcadia (Kota Pedesaan) - Hub world, shop, dismantle
Floor 2: Redveil Grove (Hutan Merah) - Boss: Sa'jun the Centaurian Chieftain
Floor 3: Avalanche Expanse (Salju/Es)
Floor 4: Hidden Wilds (Hutan Lebat + Catacombs)
Floor 5: Desolate Dunes (Gurun Pasir)
Floor 6: Helmfirth (Kota Kuno) - NO BOSS, Hub advanced player, Crystal Forge
Floor 7: Entoloma Gloomlands (Hutan Jamur)
Floor 8: Blooming Plateau (Dataran Tinggi) - Terdapat Divine Garden, Bellesea Keep, Mechanical Labyrinth
Floor 9: Va' Rok (Neraka/Lava) - Boss: Mortis the Flaming Sear
Floor 10: Transylvania (Gothic/Vampir) - Boss: Baal, The Tormentor (800k HP)
Floor 11: Hypersiddia (Futuristik/Perkotaan) - Floor tertinggi saat ini

Rule Progression: Player HARUS mengalahkan boss floor N untuk unlock floor N+1. Floor 6 (Helmfirth) tidak punya boss, bisa diakses setelah floor 5.

2.2 COMBAT SYSTEM

Weapon Types & Attack Patterns:
- Longsword: Hit rate 16 hits/10 detik, Crit chance 12%, Attack pattern: 45° - 45° - 90°, Skill (lvl 22): Sweeping Strike (300% dmg)
- Dual Wield: Hit rate 16 hits/10 detik, Crit chance 12%, Attack pattern: 180° - 180° - 360°, Skill: Whirlwind Spin (330% dmg)
- Greatsword: Lebih lambat, Attack pattern: Wide arc, Skill: Downward Smash (275% dmg)
- Katana: Standard, Attack pattern: Fast slashes, Skill: Leaping Slash (330% dmg)
- Rapier: Standard, Attack pattern: Thrusts, Skill: Piercing Dash (320% dmg)
- Spear: Standard, Attack pattern: Long reach, Skill: Beam Rush

Dual Wield Damage Formula (KRUSIAL):
Total Damage = (Right Hand Damage × 60%) + (Left Hand Damage × 40%)
PERINGATAN: Jika player dual-wield dua senjata dengan damage berbeda, mereka akan kehilangan damage dibanding menggunakan senjata yang lebih kuat saja. Ini HARUS diimplementasikan dengan persis.

2.3 SKILL SYSTEM (Semua Skill Wajib Ada)

Motion Skills (Movement):
- Sprint: Default, meningkatkan movement speed, drain stamina
- Roll: Default, dodge roll ke depan, fixed stamina cost
- Spirit Dash: Level 70, dash cepat ke depan, 25% max stamina

Combat Skills (Unlock Level 22):
- Sweeping Strike (Longsword): 300% damage
- Whirlwind Spin (Dual Wield): 330% damage
- Downward Smash (Greatsword): 275% damage
- Leaping Slash (Katana): 330% damage
- Piercing Dash (Rapier): 320% damage
- Beam Rush (Spear): damage sesuai balancing

Defense:
- Block: Default, reduce incoming damage by 75%, drain stamina while active

Special Skills (Unlock via Item Drop):
- Heal: Level 50, recover 30% HP
- Cursed Enhancement: Drop, +220% damage, drain 3% HP per detik
- Summon Tree: Drop, recover stamina
- Summon Pistol: Drop, deal 24,000 damage

2.4 LEVEL & STAT SYSTEM

Formula:
Starting HP: 155
HP per Level: +55
Max Level: 250
Max HP: 155 + (249 × 55) = 13,850 HP

XP Progression:
- Level 1 → 2: 100 XP
- Level 2 → 3: 150 XP
- Level 3 → 4: 200 XP
- Exponential scaling setiap level
- End game (level 200+) bisa butuh 100,000+ XP per level

2.5 ITEM & RARITY SYSTEM

Rarity Colors (HEX Code):
- Common: #AEAEAE (Abu-abu)
- Uncommon: #2BAA44 (Hijau)
- Rare: #117CAE (Biru)
- Legendary: #FFA500 (Oranye/Emas)

Item Examples:
- Common: Steel Longsword, Iron Greatsword
- Uncommon: Cyclone Blade, Viper Fang
- Rare: Vindicator, Ethereal Edge, North Star
- Legendary: (nama sesuai balancing nanti)

2.6 UPGRADE SYSTEM (Crystal Forge)

Dismantle (Available di Arcadia & Helmfirth):
- Dismantle item → Upgrade Crystals sesuai rarity
- Common → 1 Common Crystal
- Uncommon → 1 Uncommon Crystal
- Rare → 1 Rare Crystal
- Legendary → 1 Legendary Crystal

Crystal Fusion (Khusus di Helmfirth - Floor 6):
- 10 Uncommon Crystals = 1 Rare Crystal
- 5 Rare Crystals = 1 Legendary Crystal

Upgrade:
- Upgrade senjata/armor menggunakan crystals untuk meningkatkan stats
- Setiap upgrade meningkatkan damage/defense sesuai persentase yang sudah ditentukan

2.7 ECONOMY SYSTEM

Currency: Vel
- Simbol: V
- Max Capacity: 10,000,000 (10 million)
- Cara Dapat: Drop musuh, sell item, trading

Trading System (Wajib Ada):
- Player bisa trade item antar player
- Trading Tax: 10% dari nilai transaksi (dibayar seller)
- Tax untuk mencegah inflasi dan menjaga stabilitas ekonomi

End-game Currency:
- Legendary Crystals dan Legendary swords menjadi standar trading untuk high-level player

2.8 MOVEMENT & STAMINA SYSTEM

Stamina Mechanics:
- Sprint: Continuous drain (5-10% per detik)
- Roll: Fixed cost (15-20% of max)
- Spirit Dash: 25% of max stamina
- Block: Continuous drain (10% per detik)
- Idle: Regenerates 5-10% per detik

Rules:
- Stamina tidak bisa negatif
- Jika stamina habis, player tidak bisa melakukan action yang butuh stamina sampai regenerasi cukup
- Stamina mulai regenerasi setelah 1 detik tidak melakukan action yang drain stamina

============================================================
3. UI/UX REQUIREMENTS
============================================================

3.1 HUD Elements (Harus Ada Semua):
- Health Bar (kiri bawah atau tengah bawah)
- Stamina Bar (di bawah health bar)
- XP Bar (bawah, penuh horizontal)
- Level Display (di samping XP bar)
- Skill Hotkeys (bawah tengah, 5-6 slot)
- Currency Display (Vel, pojok kanan atas)
- Minimap (opsional, pojok kanan bawah)

3.2 Menu Screens:
- Main Menu (dengan BGM)
- Character Menu (stats, equipment)
- Inventory Menu (item management)
- Skill Menu (daftar skill yang dimiliki)
- Shop Menu (beli item pakai Vel)
- Upgrade Menu (Crystal Forge)
- Settings Menu (audio, graphics, controls)

============================================================
4. AUDIO REQUIREMENTS
============================================================

4.1 BGM per Area:
- Main Menu: Epic orchestral
- Arcadia: Calm, peaceful town
- Virhst Woodlands: Adventure, forest vibe
- Redveil Grove: Mysterious, slightly tense
- Avalanche Expanse: Cold, ambient
- Desolate Dunes: Desert, lonely
- Helmfirth: Ancient, mysterious
- Entoloma Gloomlands: Eerie, mushroom forest
- Va' Rok: Intense, hellish
- Transylvania: Gothic, horror
- Hypersiddia: Futuristic, synthwave
- Boss Fight: Epic, intense

4.2 SFX (Sound Effects):
- Sword swing (berbeda tiap weapon type)
- Hit impact (tergantung armor musuh)
- Skill activation
- Level up sound
- Item pickup
- UI button click
- Healing sound

============================================================
5. TECHNICAL STACK (WEB VERSION)
============================================================
- Engine/Framework: Three.js (WebGL) untuk rendering 3D
- Physics: Cannon.es atau Ammo.js untuk deteksi tabrakan dan gerakan (opsional jika ingin real-time physics; bisa juga implementasi sederhana dengan raycasting dan bounding box)
- Bahasa: JavaScript (ES6+) – vanilla, tanpa framework besar
- Struktur: Modul ES6, event-driven
- Game Loop: requestAnimationFrame dengan fixed timestep (opsional)
- Input: Keyboard (WASD, tombol skill) + Mouse (camera look, click untuk serangan)
- Audio: Web Audio API atau Howler.js untuk manajemen suara
- Asset Loading: Three.js loaders (GLTFLoader, TextureLoader, AudioLoader)
- UI: HTML/CSS overlay (div, canvas) atau menggunakan Canvas 2D untuk HUD yang dinamis

============================================================
6. CODE STANDARDS (WEB VERSION – WAJIB DIIKUTI)
============================================================

6.1 File Structure:
blade-ascension-web/
├── index.html
├── css/
│   ├── main.css
│   └── hud.css
├── js/
│   ├── main.js                  # entry point, game loop, init
│   ├── core/
│   │   ├── game.js              # game state manager
│   │   ├── input.js             # keyboard/mouse handling
│   │   ├── audio.js             # BGM/SFX manager
│   │   └── utils.js             # helpers, math, object pooling
│   ├── player/
│   │   ├── Player.js            # karakter utama (extends Group)
│   │   ├── PlayerController.js  # movement, camera follow
│   │   ├── PlayerCombat.js      # serangan, hit detection
│   │   ├── PlayerStats.js       # HP, level, XP, stamina
│   │   └── PlayerSkills.js      # skill management
│   ├── enemies/
│   │   ├── Enemy.js             # base class untuk musuh
│   │   └── EnemyAI.js           # patrol, chase, attack
│   ├── systems/
│   │   ├── LevelSystem.js       # XP, level up
│   │   ├── InventorySystem.js   # item storage, equip
│   │   ├── UpgradeSystem.js     # crystal forge, dismantle
│   │   └── EconomySystem.js     # Vel, trading logic
│   ├── ui/
│   │   ├── HUD.js               # health/stamina/xp bars
│   │   ├── MenuManager.js       # semua menu overlay
│   │   └── SkillHotbar.js       # skill slot UI
│   └── world/
│       ├── FloorManager.js      # floor loading, progression
│       └── Environment.js       # terrain, decoration
├── assets/
│   ├── models/                  # .gltf, .glb
│   │   ├── characters/
│   │   ├── weapons/
│   │   ├── enemies/
│   │   └── environment/
│   ├── textures/
│   ├── audio/
│   │   ├── bgm/
│   │   └── sfx/
│   └── ui/                      # icon, font
└── lib/                         # three.js, cannon, howler, dll

6.2 Naming Convention:
- File & folder: kebab-case atau camelCase (bebas, konsisten)
- Variabel & fungsi: camelCase (playerHealth, calculateDamage)
- Kelas: PascalCase (PlayerController, EnemyBase)
- Konstanta: UPPER_SNAKE_CASE (MAX_LEVEL, DEFAULT_STAMINA)
- Event: gunakan CustomEvent dengan nama snake_case (health_changed, level_up)

6.3 Communication:
- Gunakan CustomEvent atau EventBus (singleton) untuk komunikasi antar modul
- Hindari referensi global berantai; gunakan dependency injection atau event
- Simpan state global di objek GameState (singleton)

6.4 Comments:
- Semua fungsi kompleks wajib ada komentar
- Komentar dalam BAHASA INDONESIA
- Gunakan JSDoc untuk fungsi publik, contoh:
  /**
   * Menghitung final damage setelah mempertimbangkan defense, kritikal, dan buff/debuff
   * @param {number} baseDamage - Damage dasar dari senjata
   * @param {number} enemyDefense - Nilai defense musuh
   * @param {boolean} isCritical - Apakah serangan critical hit
   * @returns {number} Final damage yang akan diterima musuh
   */

6.5 Performance Guidelines:
- Gunakan object pooling untuk partikel, proyektil, dan efek
- Batch rendering dengan instanced mesh jika perlu
- Hindari alokasi berlebihan di game loop
- Gunakan requestAnimationFrame untuk update, dan pisahkan update logika dari render
- Cache referensi DOM dan Three.js objects

6.6 Debug:
- Gunakan console.log dengan prefix [DEBUG], [WARNING], atau [ERROR]
- Tampilkan info debug (FPS, posisi, status) di pojok layar saat development
- Sediakan toggle untuk menampilkan bounding box, raycast hit, dll.

============================================================
7. UI COLOR PALETTE (Blade Ascension Identity)
============================================================
Primary Color: #2C3E66 (Deep Blue)
Secondary: #E67E22 (Orange/Amber - aksen seperti blade)
Accent: #F1C40F (Gold - untuk Legendary items)
Background: #1A1A2E (Dark)
Text: #ECF0F1 (Light)
Health Bar: #E74C3C (Red)
Stamina Bar: #3498DB (Blue)
XP Bar: #2ECC71 (Green)
Vel Icon/Color: #F1C40F (Gold)

============================================================
8. DEVELOPMENT PRIORITY ORDER (TETAP SAMA)
============================================================
Phase 1 (Dasar):
  1. Setup Three.js scene, camera, basic player cube dengan gerakan WASD
  2. Third-person camera follow (mouse look optional)
  3. Satu musuh sederhana (cube) dengan AI follow dan serangan dasar
  4. Health system, death, respawn

Phase 2 (Progression):
  5. Level system + XP (dari mengalahkan musuh)
  6. 2-3 tipe senjata (ganti model dan attack pattern)
  7. Basic UI: health, stamina, XP bars (HTML/CSS overlay)

Phase 3 (Core Mechanics):
  8. Semua 6 weapon types dengan attack pattern dan hit detection
  9. Skill system (motion skills: sprint, roll, spirit dash)
  10. Stamina system dengan drain dan regenerasi

Phase 4 (Content):
  11. 3 floor pertama + musuh sesuai tema
  12. Item system (drop, inventory sederhana)
  13. Shop + ekonomi Vel

Phase 5 (Advanced):
  14. Upgrade system (dismantle + crystal forge)
  15. Semua 11 skill (termasuk combat skills, special skills)
  16. Trading system (untuk multiplayer, atau simulated jika single-player)

Phase 6 (Polish):
  17. Semua 11 floor lengkap dengan environment, musuh, boss
  18. BGM + SFX dengan Web Audio
  19. UI final polish, menu lengkap, settings

============================================================
9. AI ASSISTANT INSTRUCTIONS (WEB VERSION)
============================================================
- Selalu generate kode dalam JavaScript (ES6+) dengan komentar dalam Bahasa Indonesia.
- Gunakan Three.js untuk semua hal 3D (scene, camera, meshes, lights).
- Gunakan modul ES6 (import/export) untuk memisahkan kode.
- Untuk komunikasi antar modul, gunakan EventBus pattern atau CustomEvent.
- Jangan gunakan library yang terlalu berat; prioritaskan vanilla JS + Three.js.
- Jika ada physics yang kompleks, gunakan Cannon.es (sederhana) atau Ammo.js.
- Semua asset (model, suara) harus di-load secara asinkron dengan loading indicator.
- Pastikan kode dapat dijalankan di browser modern tanpa build step (atau dengan build sederhana).
- Selalu test logika secara mental sebelum memberikan output.
- Jika ada error, berikan solusi perbaikan.
- Jawab dalam Bahasa Indonesia.