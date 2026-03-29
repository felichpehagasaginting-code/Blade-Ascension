---
trigger: always_on
---

PROJECT: BLADE ASCENSION (WEB VERSION)
Genre: Action RPG Third-Person
Target: 100% Clone of Roblox's Swordburst 2 Mechanics
Platform: Web (HTML5 / JavaScript / Three.js)
1. GAME OVERVIEW & VISION
============================================================
Blade Ascension adalah game action RPG third-person yang mengadopsi 100% mekanik dari game Roblox "Swordburst 2". Semua sistem, formula damage, progression, dan feel gameplay harus identik dengan versi aslinya. Tidak boleh ada penyederhanaan atau perubahan mekanik inti.

Visi Inti: Menghadirkan pengalaman grinding, farming bos, dan ekonomi yang digerakkan oleh pemain secara utuh di browser. Dedikasi pemain (playtime) berbanding lurus dengan kekuatan karakter dan kekayaan (Vel & Crystals).

============================================================

2. CORE MECHANICS & WORLD PROGRESSION
============================================================

2.1 FLOOR PROGRESSION & BOSS ECOLOGY (100% SB2 Accurate)
Pemain harus mengalahkan bos di lantai saat ini (minimal memberikan 5% total damage ke bos sebelum mati) untuk membuka akses teleportasi ke lantai berikutnya.

Floor 1A: Virhst Woodlands

Tema: Hutan Hijau / Tutorial.

Mobs: Frenzied Boar (Lv.1), Ruin Kobold (Lv.2), Leafray (Lv.3).

Mini-Boss: Dire Wolf.

Floor 1B: Arcadia

Tema: Kota Pedesaan (Safe Zone).

Fasilitas: Spawn utama, NPC Shop dasar, Dismantle Station, Trade Hub.

Floor 2: Redveil Grove

Tema: Hutan Merah Musim Gugur.

Mobs: Redveil Hound, Leaf Ogre.

Boss: Sa'jun the Centaurian Chieftain (Drop: Centaurian Halberd, Redveil Katana).

Floor 3: Avalanche Expanse

Tema: Dataran Es dan Salju (Mekanik: Sedikit sliding saat berjalan).

Mobs: Ice Walker, Snow Golem.

Boss: Ra'thae the Ice King (Drop: Frostblade, Ra'thae's Greatsword).

Floor 4: Hidden Wilds

Tema: Hutan Rawa / Catacombs.

Mobs: Forest Spider, Ruin Knight.

Boss: Rotting Ogre (Drop: Ogre's Club, Wilds Blade).

Floor 5: Desolate Dunes

Tema: Gurun Pasir dan Reruntuhan Mesir.

Mobs: Desert Vulture, Sand Scorpion.

Boss: Irath the Lion (Drop: Lion's Mane Sword, Desert Scimitar).

Floor 6: Helmfirth

Tema: Kota Kuno di dalam Gua (Safe Zone / Advanced Hub).

Fasilitas: Crystal Forge (Fitur eksklusif upgrade), Dismantle Station.

Catatan: Tidak ada bos, lantai relaksasi dan pusat ekonomi mid-game.

Floor 7: Entoloma Gloomlands

Tema: Hutan Jamur Bercahaya (Bioluminescent).

Mobs: Gloom Shroom, Toxic Spore.

Boss: Smight (Drop: Smight's Crusher, Gloom Blade).

Floor 8: Blooming Plateau

Tema: Dataran Tinggi / Kuil Kuno (Bellesea Keep).

Mobs: Plateau Knight, Mechanical Guard.

Boss: Gathane (Drop: Gathane's Judgement).

Floor 9: Va' Rok

Tema: Neraka / Lava Bawah Tanah.

Mobs: Magma Fiend, Fire Demon.

Boss: Mortis the Flaming Sear (Drop: Sear's Edge - Senjata Legendary favorit).

Floor 10: Transylvania

Tema: Kastil Gothic / Vampir / Horor.

Mobs: Blood Bat, Vampire Knight.

Boss: Baal, The Tormentor (HP 800,000+). Membutuhkan party besar.

Floor 11: Hypersiddia

Tema: Kota Futuristik / Cyberpunk.

Mobs: Cyber-Soldier, Mecha-Drone.

Boss: The Overseer (Mekanik: AoE Laser mematikan, HP Jutaan).

2.2 COMBAT & WEAPON SYSTEM (Identik SB2)

Hitbox & Collision: Ayunan pedang menggunakan sistem Raycasting dari pangkal ke ujung pedang selama animasi swing. Jika menyentuh bounding box musuh, terhitung hit.

Jump Attacks: Pemain bebas melompat dan menyerang secara bersamaan.

Aggro System: Bos menargetkan pemain yang memberikan damage tertinggi (DPS) dalam 5 detik terakhir. Mobs biasa menargetkan pemain terdekat yang masuk aggro radius.

Weapon Types & Attack Patterns:

Longsword: Hit rate 16 hits/10s, Crit 12%. Pola: 45° - 45° - 90°. (Skill Lv.22: Sweeping Strike - 300% dmg).

Dual Wield: Pola: 180° - 180° - 360°. (Skill: Whirlwind Spin - 330% dmg).

Formula Wajib: Total Damage = (Tangan Kanan × 60%) + (Tangan Kiri × 40%).

Greatsword: Lambat, jangkauan area luas (Wide Arc). (Skill: Downward Smash - 275% dmg).

Katana: Animasi tebasan cepat. (Skill: Leaping Slash - 330% dmg).

Rapier: Animasi menusuk lurus, jangkauan sempit tapi panjang. (Skill: Piercing Dash - 320% dmg).

Spear: Jangkauan terjauh. (Skill: Beam Rush).

2.3 SKILL & STAMINA SYSTEM

Stamina Lock: Saat menggunakan Combat Skill, regenerasi stamina terkunci (berhenti) selama animasi berlangsung + 1 detik delay.

I-Frames (Invincibility Frames): Skill Roll (menghindar) memberikan 0.5 detik I-Frames. Wajib dikuasai pemain untuk menghindari serangan bos besar seperti Baal atau Mortis.

Movement Skills:

Sprint: Drain 5-10% max stamina per detik.

Roll: Biaya flat 15% max stamina.

Spirit Dash (Lv. 70): Dash jarak jauh instan, biaya 25% max stamina.

Special Skills (Drop dari Boss/Event):

Heal (Lv. 50): Pulih 30% HP (Cooldown 30 detik).

Cursed Enhancement: Buff +220% damage, tapi menguras 3% HP per detik saat aktif.

Summon Tree: Memunculkan pohon untuk regenerasi stamina area (Party buff).

2.4 LEVEL & STAT FORMULA

Max Level: 250

Base HP: 155 HP (Lv. 1)

HP per Level: +55 HP

Max HP Calculation: 155 + (249 × 55) = 13,850 HP.

Death Penalty: Jika mati (HP = 0), karakter pecah menjadi piksel (shatter effect khas Roblox) dan respawn di Teleport Pad lantai tersebut. Tidak ada pengurangan XP, Vel, atau drop item.

2.5 ITEM RARITY & DROP RATE STANDARDS
Setiap musuh yang dibunuh memiliki peluang menjatuhkan loot bag. Rarity ditentukan oleh warna name tag item:

Common (#AEAEAE): 50% Drop rate.

Uncommon (#2BAA44): 30% Drop rate.

Rare (#117CAE): 15% Drop rate.

Legendary (#FFA500): 1% - 3% (Mobs Biasa), 0.1% - 0.5% (Boss Eksklusif).

Aura (Particle Effects): Senjata Legendary end-game memiliki aura efek visual (Api, Es, Petir, Void) yang sangat dicari untuk flexing di Arcadia.

2.6 UPGRADE & ECONOMY SYSTEM

Currency: Vel (V). Max cap: 10,000,000,000.

Dismantle System: Item yang tidak dipakai dilebur menjadi Upgrade Crystals (Common Item = Common Crystal, dst).

Crystal Forge (Helmfirth Exclusive):

10 Uncommon Crystals = 1 Rare Crystal.

5 Rare Crystals = 1 Legendary Crystal.

Weapon Upgrades: Senjata bisa di-upgrade dari +1 hingga +10. Setiap +1 meningkatkan base damage sebesar persentase tertentu (misal 5-10%).

Trading System:

Wajib ada Trade Window 2 sisi.

3-Second Rule: Setelah kedua pihak klik "Accept", ada countdown 3 detik. Jika ada yang merubah item/uang, hitungan batal (anti-scam).

Trading Tax: 10% dari total Vel yang ditransaksikan.

============================================================

3. UI/UX REQUIREMENTS (HUD & MENUS)
============================================================

Floating Damage Text: Angka damage muncul di atas kepala target. Putih (Normal), Kuning/Merah (Critical).

HUD Utama:

Health Bar: Merah (#E74C3C), menampilkan "Current HP / Max HP".

Stamina Bar: Biru (#3498DB), persis di bawah HP.

XP Bar: Hijau (#2ECC71), membentang horizontal di bawah layar.

Level Badge: Lingkaran dengan angka level di sebelah kiri XP bar.

Skill Hotbar: 1-6 slots untuk equip skill aktif.

Target HUD: Saat mengenai musuh, Health Bar musuh muncul di atas-tengah layar (Nama, Level, Angka HP akurat).

Party UI: Daftar anggota party di kiri layar (Nama & % HP real-time).

Leaderboard: Tabel player list di kanan atas (seperti default Roblox) menampilkan Nama dan Level pemain di server tersebut.

============================================================

4. ANIMATION & AUDIO REQUIREMENTS
============================================================

Animations:

Idle: Senjata besar (Greatsword) disandarkan di pundak. Dual Wield dengan posisi tangan menyilang santai.

Running: Saat sprint menggunakan Katana atau Dual Wield, posisi badan sedikit menunduk condong ke depan.

Audio (SFX):

Hit Impact: Suara tebasan daging/besi (tergantung musuh).

Level Up: Suara orkestra epik singkat + Particle light pillar emas menyelimuti karakter.

Footsteps: Dinamis (rumput, batu, es, kayu) menggunakan Web Audio API.

============================================================

5. TECHNICAL STACK (WEB VERSION)
============================================================

Graphics: Three.js (WebGL).

Optimization: Wajib menggunakan InstancedMesh di Three.js untuk pohon, batu, dan rumput. Jika menggunakan mesh terpisah, FPS akan turun drastis di map seperti Hidden Wilds.

Physics/Collision: Cannon.es atau simulasi Raycasting internal (untuk menghemat resource browser).

Models: Format .GLB yang dikompresi dengan DracoLoader untuk mempercepat loading awal.

Architecture: JavaScript Vanilla (ES6+) berbasis Modular Event-Driven.

============================================================


6.2 Performance Guidelines:

Object Pooling: Floating text dan hit particle dilarang di-instansiasi baru berulang kali. Gunakan sistem pool/recycle.

EventBus: Gunakan CustomEvent JS murni untuk interaksi antar file. Contoh: document.dispatchEvent(new CustomEvent('enemy_died', {detail: {xp: 150}}))

============================================================

7. DEVELOPMENT PRIORITY ORDER
============================================================

Phase 1 (Core Engine): Three.js Scene, Third-Person Camera yang smooth, gerakan WASD, 1 model pedang dasar, hitbox raycasting.

Phase 2 (RPG Elements): HP, Stamina drain/regen, kalkulasi damage, monster target dummy, floating text.

Phase 3 (Progression): XP System, Level Up, Drop Loot Bag, UI Inventory dasar.

Phase 4 (Content F1-F3): Build map Arcadia, Virhst Woodlands, Redveil. Implementasi bos Sa'jun.

Phase 5 (Economy & Skills): Vel system, NPC Shop, Dismantle, Skill Hotbar (Roll, Sprint, Sweeping Strike).

Phase 6 (Polish): Particle effects, Aura legendaris, BGM, SFX, kompresi aset.