import * as THREE from 'three';

/**
 * =============================================================
 * ENEMY SYSTEM — 100% Sesuai Swordburst 2 Floor 1
 * =============================================================
 * Data Akurat (SB2 Fandom Wiki):
 *
 * FLOOR 1A — Virhst Woodlands:
 *   Frenzy Boar      → HP: 50,   XP: 1,  DMG: 15, Lv.1-3
 *   Ruined Kobold     → HP: 475,  XP: 15, DMG: 55, Lv.5-8
 *   Dire Wolf (Mini)  → HP: 800,  XP: 30, DMG: 80, Lv.10
 *   BOSS: Rahjin the Thief King → HP: 3500, XP: 55, DMG: 120, Lv.15
 *         Drop: Gear Axe (Uncommon), Ruined Greatsword
 * =============================================================
 */

// Tabel enemy yang akurat dengan SB2
const ENEMY_TEMPLATES = {
    frenzy_boar: {
        name: 'Frenzy Boar',
        hp: 50,
        xpReward: 1,
        damage: 15,
        level: 1,
        levelRange: [1, 3],
        speed: 3.5,
        aggroRadius: 12,
        attackRange: 2.5,
        attackCooldown: 1.5,
        velReward: 2,
        color: 0x8B4513,
        type: 'boar'
    },
    ruined_kobold: {
        name: 'Ruined Kobold Knight',
        hp: 475,
        xpReward: 15,
        damage: 55,
        level: 5,
        levelRange: [5, 8],
        speed: 4.0,
        aggroRadius: 14,
        attackRange: 2.8,
        attackCooldown: 1.2,
        velReward: 12,
        color: 0x4E342E,
        type: 'kobold'
    },
    dire_wolf: {
        name: 'Dire Wolf',
        hp: 800,
        xpReward: 30,
        damage: 80,
        level: 10,
        levelRange: [10, 10],
        speed: 5.5,
        aggroRadius: 18,
        attackRange: 3.0,
        attackCooldown: 1.0,
        velReward: 25,
        color: 0x424242,
        type: 'wolf',
        isBoss: true
    },
    rahjin: {
        name: "Rahjin the Thief King",
        hp: 3500,
        xpReward: 55,
        damage: 120,
        level: 15,
        levelRange: [15, 15],
        speed: 4.5,
        aggroRadius: 20,
        attackRange: 4.0,
        attackCooldown: 0.8,
        velReward: 500,
        color: 0x6A0DAD,
        type: 'rahjin',
        isBoss: true,
        drops: ['gear_axe', 'ruined_greatsword']
    }
};

export class Enemy extends THREE.Group {
    /**
     * @param {THREE.Scene} scene
     * @param {object} player
     * @param {string} templateId - Key dari ENEMY_TEMPLATES
     */
    constructor(scene, player, templateId = 'frenzy_boar') {
        super();
        this.scene = scene;
        this.player = player;
        this.isEnemy = true;

        // Ambil template dari database (akurat SB2)
        const tmpl = ENEMY_TEMPLATES[templateId] || ENEMY_TEMPLATES.frenzy_boar;
        this.templateId = templateId;

        // Level acak dalam range template
        const [minLv, maxLv] = tmpl.levelRange;
        this.level = Math.floor(Math.random() * (maxLv - minLv + 1)) + minLv;

        // Scale stats berdasarkan level (level 1 sebagai baseline)
        const lvScale = 1 + (this.level - tmpl.levelRange[0]) * 0.15;
        this.maxHP        = Math.floor(tmpl.hp * lvScale);
        this.currentHP    = this.maxHP;
        this.damage       = Math.floor(tmpl.damage * lvScale);
        this.xpReward     = tmpl.xpReward;
        this.velReward    = tmpl.velReward;
        this.enemyName    = tmpl.name;
        this.isBoss       = tmpl.isBoss || false;
        this.drops        = tmpl.drops || [];

        // AI timing
        this.speed         = tmpl.speed;
        this.aggroRadius   = tmpl.aggroRadius;
        this.attackRange   = tmpl.attackRange;
        this.attackCooldownMax = tmpl.attackCooldown;
        this.attackCooldown    = 0;

        // State
        this.alive     = true;
        this.isAggro   = false;
        
        // === SB2 AGGRO SYSTEM ===
        this.aggroTable = new Map(); // Store { playerId: { damage: 0, lastHit: 0 } }
        this.aggroDecayTime = 5000;  // 5 detik reset jika tidak memukul
        this.currentTargetPlayer = player; // Default ke player utama

        // --- Bangun Visual ---
        this.group = new THREE.Group();
        this.add(this.group);
        this._buildMesh(tmpl);

        // --- Label HTML (nama + HP mini bar) ---
        this._createLabel();
        
        // Simpan posisi awal untuk respawn yang akurat
        this.spawnX = 0;
        this.spawnY = 0;
        this.spawnZ = 0;

        console.log(`[DEBUG] Enemy spawned: ${this.enemyName} Lv.${this.level} HP:${this.maxHP}`);
    }
    
    setSpawnPosition(x, y, z) {
        this.spawnX = x;
        this.spawnY = y;
        this.spawnZ = z;
        this.position.set(x, y, z);
    }

    // ====================================================
    // BUILD MESH — Sesuai Tipe Enemy
    // ====================================================
    _buildMesh(tmpl) {
        switch (tmpl.type) {
            case 'boar':   this._buildBoar(tmpl.color); break;
            case 'kobold': this._buildKobold(tmpl.color); break;
            case 'wolf':   this._buildWolf(tmpl.color); break;
            case 'rahjin': this._buildRahjin(tmpl.color); break;
            default:       this._buildBoar(tmpl.color);
        }

        // Cache material asli untuk restore setelah flicker
        this.originalMats = [];
        this.traverse((obj) => {
            if (obj.isMesh) this.originalMats.push({ mesh: obj, mat: obj.material });
        });
        this.hitMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    }

    _buildBoar(color) {
        const mat  = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 2.2), mat);
        body.position.y = 0.8; body.castShadow = true;
        this.group.add(body);

        // Moncong
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.7), mat);
        snout.position.set(0, 0, 1.2); body.add(snout);

        // Gading
        const tuskMat = new THREE.MeshStandardMaterial({ color: 0xFFFDE7 });
        const tuskGeo = new THREE.ConeGeometry(0.08, 0.5, 4);
        [-0.3, 0.3].forEach(x => {
            const t = new THREE.Mesh(tuskGeo, tuskMat);
            t.position.set(x, 0.15, 1.5);
            t.rotation.x = Math.PI / 2.2;
            body.add(t);
        });

        // Kaki (4 kaki)
        const legGeo = new THREE.BoxGeometry(0.35, 0.75, 0.35);
        [[-0.5,0.35,0.7],[0.5,0.35,0.7],[-0.5,0.35,-0.7],[0.5,0.35,-0.7]].forEach(([x,y,z]) => {
            const leg = new THREE.Mesh(legGeo, mat);
            leg.position.set(x, y, z); leg.castShadow = true;
            this.group.add(leg);
        });
    }

    _buildKobold(color) {
        const mat    = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
        const armMat = new THREE.MeshStandardMaterial({ color: 0x78909C });

        // Badan humanoid kecil
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.6), mat);
        body.position.y = 1.2; body.castShadow = true;
        this.group.add(body);

        // Kepala
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), mat);
        head.position.y = 1.05; head.castShadow = true;
        body.add(head);

        // Telinga runcing
        const earGeo = new THREE.ConeGeometry(0.12, 0.35, 4);
        [-0.25, 0.25].forEach(x => {
            const ear = new THREE.Mesh(earGeo, mat);
            ear.position.set(x, 0.5, 0);
            head.add(ear);
        });

        // Tangan memegang pedang
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.8, 0.25), armMat);
        arm.position.set(0.55, 0, 0); arm.castShadow = true;
        body.add(arm);

        // Kaki
        [[-0.2, 0.6, 0], [0.2, 0.6, 0]].forEach(([x,y,z]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.75, 0.3), mat);
            leg.position.set(x, -y, z); leg.castShadow = true;
            this.group.add(leg);
        });
    }

    _buildWolf(color) {
        const mat    = new THREE.MeshStandardMaterial({ color, roughness: 1.0 });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xFF3D00 });

        // Badan besar memanjang
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 3.0), mat);
        body.position.y = 1.2; body.castShadow = true;
        this.group.add(body);

        // Kepala
        const head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), mat);
        head.position.set(0, 0.3, 1.5); head.castShadow = true;
        body.add(head);

        // Moncong panjang
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 1.0), mat);
        snout.position.set(0, -0.15, 1.0); body.add(snout);

        // Mata merah
        const eyeGeo = new THREE.BoxGeometry(0.2, 0.2, 0.1);
        [-0.35, 0.35].forEach(x => {
            const eye = new THREE.Mesh(eyeGeo, eyeMat);
            eye.position.set(x, 0.1, 0.65); head.add(eye);
        });

        // Kaki (4)
        [[-0.7,0.6,0.9],[0.7,0.6,0.9],[-0.7,0.6,-0.9],[0.7,0.6,-0.9]].forEach(([x,y,z]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, 0.4), mat);
            leg.position.set(x, -y, z); leg.castShadow = true;
            this.group.add(leg);
        });

        // Ekor
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 1.0), mat);
        tail.position.set(0, 0.5, -1.7);
        tail.rotation.x = -Math.PI / 6;
        body.add(tail);
    }

    _buildRahjin(color) {
        // Boss: Rahjin the Thief King — Lebih besar, armor gelap, jubah
        const bodyMat   = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.4 });
        const armorMat  = new THREE.MeshStandardMaterial({ color: 0x212121, roughness: 0.5, metalness: 0.6 });
        const cloakMat  = new THREE.MeshStandardMaterial({ color: 0x4A148C, roughness: 0.9 });
        const eyeMat    = new THREE.MeshBasicMaterial({ color: 0xFF1744 });
        const crownMat  = new THREE.MeshStandardMaterial({ color: 0xFFD600, metalness: 0.8 });

        // Badan besar bos (1.5× ukuran normal)
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.0, 0.9), bodyMat);
        body.position.y = 2.5; body.castShadow = true;
        this.group.add(body);

        // Armor dada
        const chest = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.5), armorMat);
        chest.position.set(0, 0.3, 0.45); body.add(chest);

        // Jubah (jubah gelap di belakang)
        const cloak = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, 0.3), cloakMat);
        cloak.position.set(0, -0.2, -0.6);
        body.add(cloak);

        // Kepala dengan mahkota
        const head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.0), bodyMat);
        head.position.y = 1.55; head.castShadow = true;
        body.add(head);

        // Mahkota emas
        const crownGeo = new THREE.BoxGeometry(1.2, 0.35, 1.1);
        const crown = new THREE.Mesh(crownGeo, crownMat);
        crown.position.y = 0.7; head.add(crown);

        // Duri mahkota
        for (let i = 0; i < 5; i++) {
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 4), crownMat);
            spike.position.set(-0.5 + i * 0.25, 0.33, 0);
            crown.add(spike);
        }

        // Mata merah menyala
        const eyeGeo = new THREE.BoxGeometry(0.25, 0.2, 0.12);
        [-0.28, 0.28].forEach(x => {
            const eye = new THREE.Mesh(eyeGeo, eyeMat);
            eye.position.set(x, 0.1, 0.52); head.add(eye);
        });

        // Lengan+pauldron
        [[-0.9, 0],[0.9, 0]].forEach(([x, _]) => {
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, 0.45), bodyMat);
            arm.position.set(x, 0.1, 0);
            body.add(arm);
            const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.7), armorMat);
            pauldron.position.set(0, 0.8, 0); arm.add(pauldron);
        });

        // Kaki
        [[-0.45, 0],[0.45, 0]].forEach(([x, _]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.4, 0.55), bodyMat);
            leg.position.set(x, -1.7, 0);
            body.add(leg);
            const boot = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.7), armorMat);
            boot.position.y = -0.9; leg.add(boot);
        });

        // Efek glow Boss
        const bossGlow = new THREE.PointLight(0x9C27B0, 2.0, 8);
        bossGlow.position.set(0, 2, 0);
        this.add(bossGlow);

        console.log('[DEBUG] Rahjin the Thief King mesh built');
    }

    // ====================================================
    // LABEL HTML
    // ====================================================
    _createLabel() {
        this.labelDiv = document.createElement('div');
        this.labelDiv.style.cssText = `
            position: fixed;
            pointer-events: none;
            text-align: center;
            font-family: 'Outfit', sans-serif;
            top: 0; left: 0;
            transform: translate(-50%, -50%);
            z-index: 200;
        `;
        this._updateLabel();
        document.body.appendChild(this.labelDiv);
    }

    _updateLabel() {
        if (!this.labelDiv) return;
        const hpPct = Math.max(0, (this.currentHP / this.maxHP) * 100);
        const nameColor = this.isBoss ? '#FF1744' : (hpPct < 30 ? '#FF7043' : '#FFFFFF');
        const levelColor = this.isBoss ? '#FFD600' : '#FFA500';
        const prefix = this.isBoss ? '👑 ' : '';

        this.labelDiv.innerHTML = `
            <div style="
                font-size:${this.isBoss ? '14px' : '11px'};
                font-weight:700;
                color:${nameColor};
                text-shadow:1px 1px 3px rgba(0,0,0,1), -1px -1px 3px rgba(0,0,0,1);
                margin-bottom:2px;
            ">${prefix}<span style="color:${levelColor}">[Lv.${this.level}]</span> ${this.enemyName}</div>
            <div style="
                width:${this.isBoss ? '90px' : '60px'};
                height:${this.isBoss ? '5px' : '3px'};
                background:rgba(0,0,0,0.6);
                border:1px solid rgba(255,255,255,0.2);
                margin:0 auto;
                border-radius:2px;
                overflow:hidden;
            ">
                <div style="
                    width:${hpPct}%;
                    height:100%;
                    background:${hpPct > 50 ? '#E74C3C' : hpPct > 25 ? '#FF6B35' : '#FF1744'};
                    transition:width 0.15s;
                "></div>
            </div>
        `;
    }

    // ====================================================
    // COMBAT
    // ====================================================
    takeDamage(damage, sourcePlayer = this.player) {
        if (!this.alive) return;
 
        this.currentHP -= damage;
        
        // Update Aggro Table (SB2: Aggro goes to highest DPS in 5s)
        const now = Date.now();
        const playerId = sourcePlayer.id || 'player_1';
        if (!this.aggroTable.has(playerId)) {
            this.aggroTable.set(playerId, { damage: 0, lastHit: now });
        }
        const data = this.aggroTable.get(playerId);
        data.damage += damage;
        data.lastHit = now;

        this._updateLabel();
        this._flickerHit();

        if (this.currentHP <= 0) {
            this.currentHP = 0;
            this.die();
        }
    }

    _flickerHit() {
        this.traverse((obj) => { if (obj.isMesh) obj.material = this.hitMat; });
        setTimeout(() => {
            if (!this.alive) return;
            this.originalMats.forEach(({ mesh, mat }) => { if (mesh) mesh.material = mat; });
        }, 80);
    }

    die() {
        this.alive = false;
        console.log(`[DEBUG] ${this.enemyName} Lv.${this.level} defeated! XP:${this.xpReward} VEL:${this.velReward}`);

        window.dispatchEvent(new CustomEvent('enemy_died', {
            detail: {
                xp:         this.xpReward,
                vel:        this.velReward,
                position:   this.position.clone(),
                enemyName:  this.enemyName,
                level:      this.level,
                isBoss:     this.isBoss,
                drops:      this.drops
            }
        }));

        this.visible = false;
        if (this.labelDiv) this.labelDiv.style.display = 'none';

        // Boss tidak respawn otomatis (respawn 60 detik)
        const respawnTime = this.isBoss ? 60000 : 8000;
        this._respawnTimeout = setTimeout(() => this.respawn(), respawnTime);
    }

    respawn() {
        if (this.alive) return;
        const tmpl = ENEMY_TEMPLATES[this.templateId] || ENEMY_TEMPLATES.frenzy_boar;
        const [minLv, maxLv] = tmpl.levelRange;
        this.level = Math.floor(Math.random() * (maxLv - minLv + 1)) + minLv;

        const lvScale = 1 + (this.level - tmpl.levelRange[0]) * 0.15;
        this.maxHP     = Math.floor(tmpl.hp * lvScale);
        this.currentHP = this.maxHP;
        this.damage    = Math.floor(tmpl.damage * lvScale);
        this.velReward = tmpl.velReward;

        this._updateLabel();
        if (this.labelDiv) this.labelDiv.style.display = 'block';

        // Restore material asli
        this.originalMats.forEach(({ mesh, mat }) => { if (mesh) mesh.material = mat; });

        this.alive = true;
        this.visible = true;

        // Kembali ke posisi spawn asli (FIX: Jangan ke 0,0,0)
        this.position.set(this.spawnX, this.spawnY, this.spawnZ);
        this.isAggro = false;

        console.log(`[DEBUG] ${this.enemyName} Lv.${this.level} respawned at original spawn`);
    }

    // ====================================================
    // CLEANUP
    // ====================================================
    dispose() {
        this.alive = false;
        if (this._respawnTimeout) clearTimeout(this._respawnTimeout);
        if (this.labelDiv) {
            this.labelDiv.remove();
            this.labelDiv = null;
        }
    }

    // ====================================================
    // UPDATE — AI + Label Projection
    // ====================================================
    update(deltaTime, camera) {
        if (!this.alive) return;
        this._updateAggroTarget();
        this._handleAI(deltaTime);
        this._updateLabelPosition(camera);
    }

    _updateAggroTarget() {
        if (!this.isBoss) return; // Mobs biasa menargetkan player terdekat (default)
        
        const now = Date.now();
        let maxDmg = -1;
        let topPlayer = this.player;

        for (const [id, data] of this.aggroTable) {
            // Decay aggro jika sudah lebih dari 5 detik
            if (now - data.lastHit > this.aggroDecayTime) {
                data.damage = 0;
                continue;
            }

            if (data.damage > maxDmg) {
                maxDmg = data.damage;
                // Dalam single player, ini selalu player[0], tapi logika siap untuk multiplayer
                topPlayer = this.player; 
            }
        }
        
        this.currentTargetPlayer = topPlayer;
    }

    _handleAI(deltaTime) {
        if (!this.currentTargetPlayer || this.currentTargetPlayer.isDead) return;
 
        const dist = this.position.distanceTo(this.currentTargetPlayer.position);
 
        // Cek aggro
        if (dist < this.aggroRadius && !this.isAggro) this.isAggro = true;
        if (dist > this.aggroRadius * 1.5) this.isAggro = false;
 
        if (!this.isAggro) return;
 
        if (dist <= this.attackRange) {
            // Serang Player
            this.attackCooldown -= deltaTime;
            if (this.attackCooldown <= 0) {
                this.currentTargetPlayer.stats.takeDamage(this.damage);
                this.attackCooldown = this.attackCooldownMax;
            }
        } else if (dist <= this.aggroRadius) {
            // Kejar Player
            this.attackCooldown -= deltaTime;
            const dir = this.currentTargetPlayer.position.clone().sub(this.position).normalize();
            dir.y = 0;
            this.position.add(dir.multiplyScalar(this.speed * deltaTime));
            this.lookAt(this.currentTargetPlayer.position.x, this.position.y, this.currentTargetPlayer.position.z);
        }
    }

    _updateLabelPosition(camera) {
        if (!camera || !this.labelDiv) return;

        const headPos = this.position.clone();
        headPos.y += this.isBoss ? 6.0 : 3.5;

        const vector = headPos.clone().project(camera);

        if (vector.z < 1) {
            const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
            const y = (vector.y * -0.5 + 0.5) * window.innerHeight;
            this.labelDiv.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
            this.labelDiv.style.display = 'block';
        } else {
            this.labelDiv.style.display = 'none';
        }
    }
}

/**
 * Factory function untuk spawn enemy berdasarkan tipe
 * @param {THREE.Scene} scene 
 * @param {object} player 
 * @param {string} templateId 
 * @returns {Enemy}
 */
export function spawnEnemy(scene, player, templateId) {
    return new Enemy(scene, player, templateId);
}

export { ENEMY_TEMPLATES };
