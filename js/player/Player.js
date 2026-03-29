import * as THREE from 'three';
import { PlayerStats } from './PlayerStats.js';
import { Weapon } from './Weapon.js';
import { dataLoader } from '../core/DataLoader.js';

/**
 * Representasi Humanoid Blocky Advanced (Roblox/SB2 Style)
 */
export class Player extends THREE.Group {
    constructor() {
        super();
        this.stats = new PlayerStats(this);

        // Material Dasar (Roblox Aesthetic)
        this.skinMat = new THREE.MeshStandardMaterial({ color: 0xFAD7B0, roughness: 0.9 }); // Skin tone standard
        this.shirtMat = new THREE.MeshStandardMaterial({ color: 0x2C3E50, roughness: 0.8 }); // Biru Gelap
        this.pantsMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 }); // Hitam
        this.hairMat = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 1.0 }); // Rambut Coklat
        this.capeMat = new THREE.MeshStandardMaterial({ color: 0x8E44AD, roughness: 0.7, side: THREE.DoubleSide }); // Jubah ungu

        // --- BODY GROUP (Untuk rotasi Spin/Whirlwind) ---
        this.bodyGroup = new THREE.Group();
        this.add(this.bodyGroup);

        // --- BODY PARTS (R6 Proportions) ---
        // Torso (Shirt)
        this.torso = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 0.5), this.shirtMat);
        this.torso.position.y = 1.6;
        this.torso.castShadow = true;
        this.bodyGroup.add(this.torso);

        // Kepala
        this.head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), this.skinMat);
        this.head.position.y = 2.5;
        this.head.castShadow = true;
        this.bodyGroup.add(this.head);

        // --- FACE DETAILS ---
        const faceGroup = new THREE.Group();
        this.head.add(faceGroup);
        // Mata
        const eyeGeo = new THREE.BoxGeometry(0.12, 0.12, 0.05);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
        leftEye.position.set(-0.15, 0.1, 0.33);
        faceGroup.add(leftEye);
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
        rightEye.position.set(0.15, 0.1, 0.33);
        faceGroup.add(rightEye);

        // Senyum (Smile)
        const mouthGeo = new THREE.BoxGeometry(0.3, 0.05, 0.05);
        const mouthMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const mouth = new THREE.Mesh(mouthGeo, mouthMat);
        mouth.position.set(0, -0.15, 0.33);
        faceGroup.add(mouth);

        // --- HAIR ---
        // Rambut kotak ala Bacon Hair / Blocky style
        const hairBase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.2, 0.75), this.hairMat);
        hairBase.position.y = 0.35;
        this.head.add(hairBase);
        const hairSpike = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.4), this.hairMat);
        hairSpike.position.set(0.1, 0.5, 0.1);
        hairSpike.rotation.y = Math.PI / 4;
        this.head.add(hairSpike);

        // --- BACK ACCESSORY (Cape) ---
        const capeGeo = new THREE.PlaneGeometry(0.9, 1.4);
        this.cape = new THREE.Mesh(capeGeo, this.capeMat);
        this.cape.position.set(0, 1.6, -0.26);
        this.cape.rotation.x = -0.1; // Sedikit mengembang ke belakang
        this.bodyGroup.add(this.cape);

        // Arms (Pivot di bahu)
        this.leftArmGroup = new THREE.Group();
        this.leftArmGroup.position.set(-0.75, 2.1, 0);
        this.bodyGroup.add(this.leftArmGroup);
        const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1, 0.45), this.skinMat);
        leftArm.position.y = -0.4;
        this.leftArmGroup.add(leftArm);

        this.rightArmGroup = new THREE.Group();
        this.rightArmGroup.position.set(0.75, 2.1, 0);
        this.bodyGroup.add(this.rightArmGroup);
        const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1, 0.45), this.skinMat);
        rightArm.position.y = -0.4;
        this.rightArmGroup.add(rightArm);

        // Legs
        this.leftLegGroup = new THREE.Group();
        this.leftLegGroup.position.set(-0.25, 1, 0);
        this.bodyGroup.add(this.leftLegGroup);
        const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1, 0.48), this.pantsMat);
        leftLeg.position.y = -0.4;
        this.leftLegGroup.add(leftLeg);

        this.rightLegGroup = new THREE.Group();
        this.rightLegGroup.position.set(0.25, 1, 0);
        this.bodyGroup.add(this.rightLegGroup);
        const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1, 0.48), this.pantsMat);
        rightLeg.position.y = -0.4;
        this.rightLegGroup.add(rightLeg);

        // --- Inventory & Economy ---
        const defaultWeapon = dataLoader.getWeaponById('steel_longsword');
        this.inventory = defaultWeapon ? [defaultWeapon] : [];

        // --- DETAILED WEAPON (Refactor Phase 8: Dual Wield) ---
        this.weaponRight = null;
        this.weaponLeft = null;
        this.equipWeapon('steel_longsword', false);

        // Animation States & Velocity Tracking
        this.walkCycle = 0;
        this.attackTime = 0;
        this.isAttacking = false;
        this.currentCombo = 0;
        
        // Physics logic variables for advanced procedural IK
        this.currentSpeed = 0;
        this.targetCapeRot = -0.1;
        this.targetTorsoTwist = 0;
        this.headBob = 0;

        // Sheathe State (Pedang disimpan)
        this.isSheathed = false;

        // Combat States (diakses oleh Controller, Combat, dan Debug Overlay)
        this.isBlocking = false;
        this.isInvincible = false;
        this.skills = null; // Akan di-set dari main.js

        // Death State
        this.shatterPieces = [];
        this.isDead = false;
    }

    equipWeapon(id, isLeft = false) {
        // Otomatis tarik pedang kalau ganti senjata
        if (this.isSheathed) this.toggleSheathe();

        const data = dataLoader.getWeaponById(id);
        if (!data) return;

        const newWeapon = new Weapon(data);
        const isTwoHanded = (data.type === 'Greatsword' || data.type === 'Spear');

        if (isTwoHanded) {
            // Lepas kedua tangan jika memasang senjata 2H
            if (this.weaponRight) { 
                if (window.gameVFX) window.gameVFX.removeLegendaryAura(this.weaponRight);
                this.rightArmGroup.remove(this.weaponRight); 
                this.weaponRight = null; 
            }
            if (this.weaponLeft) { 
                if (window.gameVFX) window.gameVFX.removeLegendaryAura(this.weaponLeft);
                this.leftArmGroup.remove(this.weaponLeft); 
                this.weaponLeft = null; 
            }
            
            this.weaponRight = newWeapon;
            if (data.rarity === 'Legendary' && window.gameVFX) {
                // Aura menempel pada bilah (blade), bukan keseluruhan group senjata
                window.gameVFX.createLegendaryAura(this.weaponRight.blade, data.color || '#FFA500');
            }
            // Posisi 2H biasanya lebih ke tengah/depan
            this.weaponRight.position.set(0, -0.5, 0.4);
            this.weaponRight.rotation.x = Math.PI / 2;
            this.rightArmGroup.add(this.weaponRight);
            this.isTwoHanded = true;
            console.log(`[DEBUG] Equipped 2H Weapon: ${data.name}`);
        } else {
            // Senjata 1H / Katana / Dual Wield / Rapier
            // Lepas senjata 2H jika ada
            if (this.isTwoHanded) {
                if (this.weaponRight) { 
                    if (window.gameVFX) window.gameVFX.removeLegendaryAura(this.weaponRight.blade);
                    this.rightArmGroup.remove(this.weaponRight); 
                    this.weaponRight = null; 
                }
                this.isTwoHanded = false;
            }

            if (isLeft) {
                if (this.weaponLeft) {
                    if (window.gameVFX) window.gameVFX.removeLegendaryAura(this.weaponLeft.blade);
                    this.leftArmGroup.remove(this.weaponLeft);
                }
                this.weaponLeft = newWeapon;
                if (data.rarity === 'Legendary' && window.gameVFX) {
                    window.gameVFX.createLegendaryAura(this.weaponLeft.blade, data.color || '#FFA500');
                }
                this.weaponLeft.position.set(-0.1, -0.5, 0.4);
                this.weaponLeft.rotation.x = Math.PI / 2;
                this.leftArmGroup.add(this.weaponLeft);
                console.log(`[DEBUG] Equipped Left hand: ${data.name}`);
            } else {
                if (this.weaponRight) {
                    if (window.gameVFX) window.gameVFX.removeLegendaryAura(this.weaponRight.blade);
                    this.rightArmGroup.remove(this.weaponRight);
                }
                this.weaponRight = newWeapon;
                if (data.rarity === 'Legendary' && window.gameVFX) {
                    window.gameVFX.createLegendaryAura(this.weaponRight.blade, data.color || '#FFA500');
                }
                this.weaponRight.position.set(0.1, -0.5, 0.4);
                this.weaponRight.rotation.x = Math.PI / 2;
                this.rightArmGroup.add(this.weaponRight);
                console.log(`[DEBUG] Equipped Right hand: ${data.name}`);
            }
        }
    }

    /**
     * Menyimpan/menarik pedang (Sheathe / Draw).
     * Saat disimpan, senjata dipindah ke bodyGroup (Punggung/Pinggang).
     */
    toggleSheathe() {
        this.isSheathed = !this.isSheathed;

        if (this.isSheathed) {
            // Pindahkan senjata ke punggung / pinggang
            if (this.weaponRight) {
                this.rightArmGroup.remove(this.weaponRight);
                this.torso.add(this.weaponRight); // Menempel di badan

                if (this.isTwoHanded) {
                    this.weaponRight.position.set(0, 0, -0.4); // Di punggung
                    this.weaponRight.rotation.set(0, 0, Math.PI / 1.2);
                } else {
                    this.weaponRight.position.set(0.6, -0.4, 0); // Di pinggang kanan
                    this.weaponRight.rotation.set(-Math.PI / 4, 0, 0);
                }
            }
            if (this.weaponLeft) {
                this.leftArmGroup.remove(this.weaponLeft);
                this.torso.add(this.weaponLeft); // Menempel di badan
                this.weaponLeft.position.set(-0.6, -0.4, 0); // Di pinggang kiri
                this.weaponLeft.rotation.set(-Math.PI / 4, 0, 0);
            }
            console.log('[DEBUG] Weapons Sheathed');
        } else {
            // Kembalikan ke tangan
            if (this.weaponRight) {
                this.torso.remove(this.weaponRight);
                this.rightArmGroup.add(this.weaponRight);
                if (this.isTwoHanded) {
                    this.weaponRight.position.set(0, -0.5, 0.4);
                    this.weaponRight.rotation.set(Math.PI / 2, 0, 0);
                } else {
                    this.weaponRight.position.set(0.1, -0.5, 0.4);
                    this.weaponRight.rotation.set(Math.PI / 2, 0, 0);
                }
            }
            if (this.weaponLeft) {
                this.torso.remove(this.weaponLeft);
                this.leftArmGroup.add(this.weaponLeft);
                this.weaponLeft.position.set(-0.1, -0.5, 0.4);
                this.weaponLeft.rotation.set(Math.PI / 2, 0, 0);
            }
            console.log('[DEBUG] Weapons Drawn');
        }
    }

    playAttackAnimation(comboIndex) {
        this.isAttacking = true;
        this.attackTime = 0;
        this.currentCombo = comboIndex;
    }

    updateAnimation(deltaTime, isMoving, moveSpeed, isSprinting = false) {
        if (this.isDead) {
            this.handleShatterAnimation(deltaTime);
            return;
        }

        // Simpan kecepatan aktif untuk interpolasi
        this.currentSpeed = THREE.MathUtils.lerp(this.currentSpeed, isMoving ? moveSpeed : 0, 10 * deltaTime);

        const wType = this.weaponRight ? (this.weaponRight.weaponData.type || 'Longsword') : 'Longsword';
        const isDual = (this.weaponRight && this.weaponLeft);
        
        // --- DYNAMIC POSTURE & CAPE PHYSICS ---
        // Cape flutter based on speed
        this.targetCapeRot = isMoving ? (isSprinting ? -0.8 : -0.4) : -0.1;
        this.cape.rotation.x = THREE.MathUtils.lerp(this.cape.rotation.x, this.targetCapeRot + (Math.sin(performance.now() * 0.01) * 0.05 * (this.currentSpeed/10)), 5 * deltaTime);

        // Leaning based on sprint
        if (isSprinting && (wType === 'Katana' || isDual)) {
            // Naruto sprint untuk Katana/Dual Wield
            this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, 0.45, 8 * deltaTime);
            this.cape.rotation.x = THREE.MathUtils.lerp(this.cape.rotation.x, -1.2, 8 * deltaTime);
        } else if (isMoving) {
            this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, isSprinting ? 0.3 : 0.1, 8 * deltaTime);
        } else {
            this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, 0, 8 * deltaTime);
        }

        if (this.isAttacking) {
            this.handleAttackAnimation(deltaTime);
        } else {
            this.handleMoveAnimation(deltaTime, isMoving, this.currentSpeed);
        }
    }

    handleAttackAnimation(deltaTime) {
        this.attackTime += deltaTime * 12.5;

        if (this.attackTime > Math.PI) {
            this.isAttacking = false;
            this.attackTime = 0;
            // Reset transforms with smooth lerp back to neutral
            this.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.bodyGroup.rotation.y, 0, 15 * deltaTime);
            this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, 0, 15 * deltaTime);
            return;
        }

        const isDual = (this.weaponRight && this.weaponLeft);
        const wType = this.weaponRight ? (this.weaponRight.weaponData.type || 'Longsword') : 'Longsword';
        const sine = Math.sin(this.attackTime);
        const linear = this.attackTime / Math.PI;

        // --- KNIGHTLY BODY WEIGHT --- 
        // Karaketer sedikit menunduk/condong saat menyerang agar terlihat bertenaga
        this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, 0.2 * sine, 15 * deltaTime);

        if (isDual) {
            if (this.currentCombo === 0) {
                this.bodyGroup.rotation.y = -sine * 0.8;
                this.rightArmGroup.rotation.x = -Math.PI/2 - sine * 1.5;
                this.rightArmGroup.rotation.y = -sine * 1.2;
            } else if (this.currentCombo === 1) {
                this.bodyGroup.rotation.y = sine * 0.8;
                this.leftArmGroup.rotation.x = -Math.PI/2 - sine * 1.5;
                this.leftArmGroup.rotation.y = sine * 1.2;
            } else if (this.currentCombo === 2) {
                this.bodyGroup.rotation.y = linear * Math.PI * 2;
                this.rightArmGroup.rotation.x = -Math.PI/2;
                this.leftArmGroup.rotation.x = -Math.PI/2;
                this.rightArmGroup.rotation.z = Math.PI/3;
                this.leftArmGroup.rotation.z = -Math.PI/3;
            } else {
                this.bodyGroup.rotation.y = -sine * 0.4;
                this.rightArmGroup.rotation.x = -sine * 2.5;
                this.leftArmGroup.rotation.x = -sine * 2.5;
            }
        } else {
            switch(wType) {
                case 'Greatsword':
                    this.bodyGroup.rotation.y = (this.currentCombo % 2 === 0 ? -1 : 1) * sine * 0.8;
                    this.rightArmGroup.rotation.x = -sine * 2.8;
                    this.rightArmGroup.rotation.z = (this.currentCombo % 2 === 0 ? 0.4 : -0.4) * sine;
                    if (this.currentCombo === 3) this.bodyGroup.rotation.x = sine * 0.5; // Power Slam lean
                    break;
                case 'Katana':
                case 'Longsword':
                    const dir = (this.currentCombo % 2 === 0 ? 1 : -1);
                    this.bodyGroup.rotation.y = -dir * sine * 0.6;
                    this.rightArmGroup.rotation.x = -Math.PI/4 - sine * 2.2;
                    this.rightArmGroup.rotation.y = dir * sine * 1.0;
                    break;
                case 'Rapier':
                case 'Spear':
                    this.rightArmGroup.rotation.x = -Math.PI/2;
                    this.rightArmGroup.position.z = sine * (wType === 'Spear' ? 2.0 : 1.2);
                    this.bodyGroup.rotation.y = -sine * 0.2;
                    break;
            }
        }
    }

    handleMoveAnimation(deltaTime, isMoving, currentSpeed) {
        const isDual = (this.weaponRight && this.weaponLeft);
        const wType = this.weaponRight ? (this.weaponRight.weaponData.type || 'Greatsword') : 'Longsword';

        if (isMoving && currentSpeed > 0.1) {
            // Skalakan walk cycle dengan kecepatan
            this.walkCycle += deltaTime * currentSpeed * 1.5;
            
            // Variabel kinetik
            const sinPhase = Math.sin(this.walkCycle); // Siklus utama (kiri-kanan)
            const cosPhase = Math.cos(this.walkCycle);
            const doublePhase = Math.sin(this.walkCycle * 2); // Siklus pantulan lutut (atas-bawah)
            
            // --- PROCEDURAL BODY BOBBING ---
            // Tubuh memantul 2x setiap langkah (saat kaki memijak)
            this.bodyGroup.position.y = THREE.MathUtils.lerp(this.bodyGroup.position.y, Math.abs(doublePhase) * 0.15, 12 * deltaTime);
            
            // Torso Twisting: Dada berputar berlawanan dari kaki yang melangkah
            this.targetTorsoTwist = -sinPhase * 0.15;
            this.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.bodyGroup.rotation.y, this.targetTorsoTwist + (sinPhase * 0.1), 10 * deltaTime);
            
            // Swaying: Tubuh sedikit condong ke kiri dan kanan saat bertumpu
            this.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.bodyGroup.rotation.z, cosPhase * 0.05, 10 * deltaTime);

            // --- HEAD TRACKING ---
            // Kepala berlawanan dari twist pinggang agar tetap menghadap depan
            this.head.rotation.y = THREE.MathUtils.lerp(this.head.rotation.y, -this.bodyGroup.rotation.y * 0.8, 10 * deltaTime);
            // Rotasi kepala ringan ke arah lari
            this.head.rotation.x = THREE.MathUtils.lerp(this.head.rotation.x, (currentSpeed > 10 ? 0.2 : 0) + Math.abs(cosPhase)*0.05, 10 * deltaTime);
            this.head.rotation.z = THREE.MathUtils.lerp(this.head.rotation.z, -cosPhase * 0.02, 10 * deltaTime);

            // --- LEGS ANIMATION (Pseudo-IK Arc) ---
            // Mengangkat kaki lebih dinamis daripada rotasi linear, baseY = 1.0
            this.leftLegGroup.rotation.x = sinPhase * 0.7;
            this.leftLegGroup.position.y = 1.0 + Math.max(0, -sinPhase * 0.3); // Angkat sedikit saat melangkah ke depan
            
            this.rightLegGroup.rotation.x = -sinPhase * 0.7;
            this.rightLegGroup.position.y = 1.0 + Math.max(0, sinPhase * 0.3);
            
            // --- ARMS SWINGING ---
            if (!isDual) {
                // Tangan kiri mengayun berlawanan kaki kiri
                this.leftArmGroup.rotation.x = -sinPhase * 0.8;
                this.leftArmGroup.rotation.z = Math.abs(sinPhase) * 0.1; // Mengayun keluar sedikit
                
                if (!this.isSheathed) {
                    // Jika membawa pedang satu tangan, tangan kanan mengayun santai tapi lebih rendah
                    this.rightArmGroup.rotation.x = THREE.MathUtils.lerp(this.rightArmGroup.rotation.x, sinPhase * 0.4 - 0.4, 10 * deltaTime);
                    this.rightArmGroup.rotation.z = THREE.MathUtils.lerp(this.rightArmGroup.rotation.z, 0.1, 10 * deltaTime);
                } else {
                    this.rightArmGroup.rotation.x = sinPhase * 0.8;
                    this.rightArmGroup.rotation.z = -Math.abs(sinPhase) * 0.1;
                }
            } else {
                // Katana / Dual sprint style (Menahan tangan di belakang ala ninja)
                if (currentSpeed > 10) {
                    this.leftArmGroup.rotation.x = THREE.MathUtils.lerp(this.leftArmGroup.rotation.x, 1.2, 10 * deltaTime);
                    this.rightArmGroup.rotation.x = THREE.MathUtils.lerp(this.rightArmGroup.rotation.x, 1.2, 10 * deltaTime);
                    this.leftArmGroup.rotation.z = THREE.MathUtils.lerp(this.leftArmGroup.rotation.z, 0.5, 10 * deltaTime);
                    this.rightArmGroup.rotation.z = THREE.MathUtils.lerp(this.rightArmGroup.rotation.z, -0.5, 10 * deltaTime);
                } else {
                    this.leftArmGroup.rotation.x = THREE.MathUtils.lerp(this.leftArmGroup.rotation.x, -sinPhase * 0.3 + 0.4, 10 * deltaTime);
                    this.rightArmGroup.rotation.x = THREE.MathUtils.lerp(this.rightArmGroup.rotation.x, sinPhase * 0.3 + 0.4, 10 * deltaTime);
                }
            }
        } else {
            // === IDLE REFINEMENT (Bernapas & Bersiap) ===
            const time = performance.now();
            const breath = Math.sin(time * 0.002);
            
            // Posisi dan rotasi kembali tenang berlahan
            this.bodyGroup.position.y = THREE.MathUtils.lerp(this.bodyGroup.position.y, 0, 5 * deltaTime);
            this.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.bodyGroup.rotation.y, 0, 5 * deltaTime);
            this.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.bodyGroup.rotation.z, 0, 5 * deltaTime);
            
            // Efek dada mengembang saat bernapas
            this.torso.scale.z = 1.0 + (breath * 0.05);
            this.torso.scale.y = 1.0 + (breath * 0.02);
            
            // Chest dip/rise
            this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, 0.02 * breath, 5 * deltaTime);
            
            // Kepala rileks
            this.head.rotation.set(0,0,0);
            
            this.leftLegGroup.rotation.x = THREE.MathUtils.lerp(this.leftLegGroup.rotation.x, 0, 10 * deltaTime);
            this.rightLegGroup.rotation.x = THREE.MathUtils.lerp(this.rightLegGroup.rotation.x, 0, 10 * deltaTime);
            this.leftLegGroup.position.y = THREE.MathUtils.lerp(this.leftLegGroup.position.y, 1.0, 10 * deltaTime);
            this.rightLegGroup.position.y = THREE.MathUtils.lerp(this.rightLegGroup.position.y, 1.0, 10 * deltaTime);
            this.walkCycle = 0;

            if (this.isSheathed) {
                // Lengan santai & sinkron dengan napas
                this.leftArmGroup.rotation.set(0, 0, breath * 0.02);
                this.rightArmGroup.rotation.set(0, 0, -breath * 0.02);
                return;
            }

            if (isDual) {
                // Dual Wield: Crossed Ready Stance (Siaga tinggi)
                this.leftArmGroup.rotation.x = THREE.MathUtils.lerp(this.leftArmGroup.rotation.x, -0.7 + (breath * 0.05), 8 * deltaTime);
                this.leftArmGroup.rotation.y = THREE.MathUtils.lerp(this.leftArmGroup.rotation.y, 0.4, 8 * deltaTime);
                this.leftArmGroup.rotation.z = THREE.MathUtils.lerp(this.leftArmGroup.rotation.z, 0.5, 8 * deltaTime);

                this.rightArmGroup.rotation.x = THREE.MathUtils.lerp(this.rightArmGroup.rotation.x, -0.7 + (breath * 0.05), 8 * deltaTime);
                this.rightArmGroup.rotation.y = THREE.MathUtils.lerp(this.rightArmGroup.rotation.y, -0.4, 8 * deltaTime);
                this.rightArmGroup.rotation.z = THREE.MathUtils.lerp(this.rightArmGroup.rotation.z, -0.5, 8 * deltaTime);
            } else if (wType === 'Greatsword') {
                // Greatsword: Disandarkan di bahu dengan gagah
                this.rightArmGroup.rotation.x = THREE.MathUtils.lerp(this.rightArmGroup.rotation.x, -2.4 + (breath * 0.02), 8 * deltaTime);
                this.rightArmGroup.rotation.y = THREE.MathUtils.lerp(this.rightArmGroup.rotation.y, 0, 8 * deltaTime);
                this.rightArmGroup.rotation.z = THREE.MathUtils.lerp(this.rightArmGroup.rotation.z, -0.6, 8 * deltaTime);
                
                this.leftArmGroup.rotation.x = THREE.MathUtils.lerp(this.leftArmGroup.rotation.x, 0.2 + (breath * 0.05), 8 * deltaTime);
                this.leftArmGroup.rotation.z = THREE.MathUtils.lerp(this.leftArmGroup.rotation.z, 0.1, 8 * deltaTime);
            } else {
                // Default: Pedang diayun pelan 
                this.rightArmGroup.rotation.x = THREE.MathUtils.lerp(this.rightArmGroup.rotation.x, -0.5 + (breath * 0.05), 8 * deltaTime);
                this.rightArmGroup.rotation.y = THREE.MathUtils.lerp(this.rightArmGroup.rotation.y, -0.2, 8 * deltaTime);
                this.rightArmGroup.rotation.z = THREE.MathUtils.lerp(this.rightArmGroup.rotation.z, -0.1, 8 * deltaTime);

                this.leftArmGroup.rotation.x = THREE.MathUtils.lerp(this.leftArmGroup.rotation.x, 0.2 + (breath * 0.03), 8 * deltaTime);
                this.leftArmGroup.rotation.y = THREE.MathUtils.lerp(this.leftArmGroup.rotation.y, 0, 8 * deltaTime);
                this.leftArmGroup.rotation.z = THREE.MathUtils.lerp(this.leftArmGroup.rotation.z, 0.1, 8 * deltaTime);
            }
        }
    }

    shatterDeath() {
        if (this.isDead) return;
        this.isDead = true;

        // Kumpulkan semua body part utama
        const parts = [
            this.head, this.torso, this.cape,
            this.leftArmGroup.children[0], this.rightArmGroup.children[0], // Lengan
            this.leftLegGroup.children[0], this.rightLegGroup.children[0]  // Kaki
        ];

        // Pisahkan dari struktur hierarki agar bisa terpental bebas
        const worldPos = new THREE.Vector3();
        this.getWorldPosition(worldPos);

        parts.forEach(part => {
            if (!part) return;
            const partWorldPos = new THREE.Vector3();
            part.getWorldPosition(partWorldPos);

            // Re-parent ke Scene langsung
            part.parent.remove(part);
            this.parent.add(part); 
            part.position.copy(partWorldPos);

            // Beri vektor fisika acak (Velocity & Angular Velocity)
            part.userData.velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 15, // X
                Math.random() * 15 + 5,     // Y (Meloncat ke atas)
                (Math.random() - 0.5) * 15  // Z
            );
            part.userData.angularVelocity = new THREE.Vector3(
                Math.random() * 10,
                Math.random() * 10,
                Math.random() * 10
            );

            this.shatterPieces.push(part);
        });

        // Lempar senjata juga jika ada
        if (this.weaponRight) {
            const wPos = new THREE.Vector3();
            this.weaponRight.getWorldPosition(wPos);
            this.weaponRight.parent.remove(this.weaponRight);
            this.parent.add(this.weaponRight);
            this.weaponRight.position.copy(wPos);
            this.weaponRight.userData.velocity = new THREE.Vector3(0, 5, 0);
            this.weaponRight.userData.angularVelocity = new THREE.Vector3(10, 0, 5);
            this.shatterPieces.push(this.weaponRight);
        }
        if (this.weaponLeft) {
            const wPos = new THREE.Vector3();
            this.weaponLeft.getWorldPosition(wPos);
            this.weaponLeft.parent.remove(this.weaponLeft);
            this.parent.add(this.weaponLeft);
            this.weaponLeft.position.copy(wPos);
            this.weaponLeft.userData.velocity = new THREE.Vector3(0, 5, -5);
            this.weaponLeft.userData.angularVelocity = new THREE.Vector3(-10, 0, 5);
            this.shatterPieces.push(this.weaponLeft);
        }
    }

    handleShatterAnimation(deltaTime) {
        const gravity = -40; // Gaya tarik bumi kuat
        const floorY = 0.5; // Batas lantai

        this.shatterPieces.forEach(part => {
            // Terapkan gravitasi ke vektor kecepatan Y
            part.userData.velocity.y += gravity * deltaTime;

            // Bergerak
            part.position.addScaledVector(part.userData.velocity, deltaTime);

            // Berputar
            part.rotation.x += part.userData.angularVelocity.x * deltaTime;
            part.rotation.y += part.userData.angularVelocity.y * deltaTime;
            part.rotation.z += part.userData.angularVelocity.z * deltaTime;

            // Pantulan di lantai (Bouncing)
            if (part.position.y <= floorY) {
                part.position.y = floorY;
                part.userData.velocity.y *= -0.5; // Redaman pantulan
                part.userData.velocity.x *= 0.8; // Friksi lantai
                part.userData.velocity.z *= 0.8;
                part.userData.angularVelocity.multiplyScalar(0.8);
            }
        });
    }
}
