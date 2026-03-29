import * as THREE from 'three';
import { BurstMode } from '../core/BurstMode.js';
import { audioManager } from '../core/AudioManager.js';

/**
 * =============================================================
 * SISTEM COMBAT — 100% Sesuai Swordburst 2
 * =============================================================
 * FIX: Dual Wield formula → (Right*60% + Left*40%) [STRICT SB2 RULE]
 * FIX: Critical color → Normal = MERAH, Crit = BIRU [SB2 Confirmed]
 * NEW: Burst Mode system (1.8 → 2.3 → 3.1 hits/s)
 * FIX: Hit rate per weapon type sesuai SB2
 * =============================================================
 */
export class PlayerCombat {
    constructor(player, input, scene, vfx) {
        this.player = player;
        this.input = input;
        this.scene = scene;
        this.vfx = vfx;
        this.stats = player.stats;

        // Referensi ke FloatingText (di-set dari main.js)
        this.floatingText = null;

        this.canAttack = true;
        this.attackCooldown = 0.55; // Di-override oleh BurstMode
        
        // Combo System (3 swing pattern setiap senjata)
        this.comboIndex = 0; 
        this.lastAttackTime = 0;
        this.comboResetDelay = 1.5; // SB2: combo reset setelah ~1.5 detik tanpa swing

        // Target tracking (untuk Target HUD)
        this.currentTarget = null;
        this.targetLockTimer = 0;
        this.TARGET_LOCK_DURATION = 5.0; // 5 detik tanpa hit = target hilang

        // === BURST MODE SYSTEM (SB2 Signature Feature) ===
        this.burstMode = new BurstMode();

        // Controller for Camera Shake
        this.controller = null;
        
        console.log('[DEBUG] Combat System Overhaul (Trails + Shake) Ready');
    }

    update(deltaTime) {
        const currentTime = Date.now();
        
        // Reset combo jika tidak menyerang cukup lama
        if (currentTime - this.lastAttackTime > this.comboResetDelay * 1000) {
            this.comboIndex = 0;
        }

        // Update Burst Mode timer
        this.burstMode.update(deltaTime);

        // Target lock timer
        if (this.currentTarget) {
            this.targetLockTimer -= deltaTime;
            if (this.targetLockTimer <= 0 || !this.currentTarget.alive) {
                this.clearTarget();
            }
        }

        // Left Click = Normal Attack (Keyboard/Mouse + Mobile Button)
        const isAttacking = this.input.mouse.left || this.input.isKeyDown('LeftClick');
        const isMenuOpen = this.menuSystem ? (this.menuSystem.isMenuOpen || !this.menuSystem.isGameStarted) : false;
        
        if (isAttacking && this.canAttack && !this.player.isBlocking && !isMenuOpen) {
            if (this.player.isSheathed) {
                this.player.toggleSheathe();
                // Opsional: Berikan sedikit jeda saat menghunus pedang?
                // SB2 biasanya membuat serangan pertama saat pedang dicabut berlaku seketika
            }
            this.performAttack();
        }
    }

    performAttack() {
        // Dapatkan weapon type untuk cooldown dari burst mode
        const weaponData = this.getActiveWeaponData();
        const wType = weaponData ? (weaponData.type || 'Longsword') : 'Longsword';

        // Cooldown dari BurstMode (agar akurat dengan SB2)
        this.attackCooldown = this.burstMode.getAttackCooldown(wType);
        
        this.canAttack = false;
        this.lastAttackTime = Date.now();
        
        // 1. Animasi ayunan & Trail
        this.player.playAttackAnimation(this.comboIndex);
        audioManager.playSynth('swing');
        
        if (this.vfx) {
            const wR = this.player.weaponRight;
            const wL = this.player.weaponLeft;
            const color = weaponData ? weaponData.color : '#FFFFFF';
            if (wR && wR.blade) this.vfx.addTrail(wR.blade, color);
            if (wL && wL.blade) this.vfx.addTrail(wL.blade, color);
            
            // Matikan trail setelah animasi swing selesai (SB2 style: brief trail)
            setTimeout(() => {
                if (wR && wR.blade) this.vfx.stopTrail(wR.blade);
                if (wL && wL.blade) this.vfx.stopTrail(wL.blade);
            }, 300);
        }
        
        // 2. Hit Detection
        this.checkHit();

        // 3. Update Combo (looping 0→1→2→3→0 sesuai SB2 4-step combo)
        this.comboIndex = (this.comboIndex + 1) % 4;

        // 4. Reset cooldown setelah selesai
        setTimeout(() => {
            this.canAttack = true;
        }, this.attackCooldown * 1000);
    }

    /**
     * Mendapatkan weapon data aktif (kanan diutamakan)
     */
    getActiveWeaponData() {
        const weaponR = this.player.weaponRight;
        const weaponL = this.player.weaponLeft;
        return weaponR ? weaponR.weaponData : (weaponL ? weaponL.weaponData : null);
    }

    /**
     * Perform skill-based attack (dipanggil dari event skill_activated)
     * @param {object} skillData - Data skill dari database
     */
    performSkillAttack(skillData) {
        if (!skillData || skillData.type !== 'combat') return;
        if (this.player.isBlocking) return;
        
        const isMenuOpen = this.menuSystem ? (this.menuSystem.isMenuOpen || !this.menuSystem.isGameStarted) : false;
        if (isMenuOpen) return;

        this.canAttack = false;
        this.lastAttackTime = Date.now();

        // Animasi kombo terakhir (paling dramatis)
        this.player.playAttackAnimation(2);

        if (this.vfx) {
            const weaponData = this.getActiveWeaponData();
            const color = weaponData ? weaponData.color : '#FFFFFF';
            const wR = this.player.weaponRight;
            const wL = this.player.weaponLeft;
            if (wR && wR.blade) this.vfx.addTrail(wR.blade, color);
            if (wL && wL.blade) this.vfx.addTrail(wL.blade, color);
            
            setTimeout(() => {
                if (wR && wR.blade) this.vfx.stopTrail(wR.blade);
                if (wL && wL.blade) this.vfx.stopTrail(wL.blade);
            }, 400);
        }

        // Hit detection dengan parameter skill
        this.checkHitWithSkill(skillData);

        setTimeout(() => {
            this.canAttack = true;
        }, (skillData.animDuration || 0.6) * 1000);
    }

    /**
     * ============================================================
     * DAMAGE CALCULATION — 100% SB2 Formula
     * ============================================================
     * Dual Wield: (Right Damage + Left Damage) / 2 [SIMPLE AVERAGE]
     * Crit: 2x multiplier, warna BIRU di floating text
     * Normal: warna MERAH di floating text
     * ============================================================
     */
    calculateDamage(isCrit = false) {
        const weaponR = this.player.weaponRight;
        const weaponL = this.player.weaponLeft;

        let baseDamage = 0;
        let critChance = 0;

        // === DUAL WIELD: 60/40 Rule (Strict SB2 Mechanics) ===
        // PERINGATAN SB2: Jika equip weapon dengan beda base damage terlalu jauh, player malah rugi stat
        if (weaponR && weaponL) {
            const rDmg = weaponR.weaponData.damage || 0;
            const lDmg = weaponL.weaponData.damage || 0;
            baseDamage = (rDmg * 0.6) + (lDmg * 0.4);
            // Crit chance = max dari dua weapon
            critChance = Math.max(
                weaponR.weaponData.critChance || 0,
                weaponL.weaponData.critChance || 0
            );
        } else if (weaponR) {
            baseDamage = weaponR.weaponData.damage || 0;
            critChance = weaponR.weaponData.critChance || 0;
        } else if (weaponL) {
            baseDamage = weaponL.weaponData.damage || 0;
            critChance = weaponL.weaponData.critChance || 0;
        } else {
            // Tangan kosong
            baseDamage = 5;
            critChance = 0;
        }

        // Tambahkan bonus dari upgrade level (+4% per level untuk Common-Rare)
        const weapon = weaponR || weaponL;
        if (weapon && weapon.weaponData.upgradeLevel > 0) {
            const upgLevel = weapon.weaponData.upgradeLevel;
            const rarity = weapon.weaponData.rarity;
            let pctBonus = 0.04; // Default Common/Uncommon/Rare
            if (rarity === 'Legendary' || rarity === 'Tribute') pctBonus = 0.05;
            else if (rarity === 'Burst') pctBonus = 0.06;
            baseDamage = Math.floor(baseDamage * (1 + pctBonus * upgLevel));
        }

        // Crit Check (SB2: random based on critChance %)
        const didCrit = Math.random() * 100 < critChance;
        if (didCrit) {
            baseDamage = Math.floor(baseDamage * 2); // SB2: 2x crit damage
        }

        // Buff multiplier dari PlayerSkills (Cursed Enhancement dll)
        if (this.player.skills) {
            baseDamage = Math.floor(baseDamage * this.player.skills.getDamageMultiplier());
        }

        return { damage: baseDamage, isCrit: didCrit, critChance };
    }

    checkHit() {
        const weaponData = this.getActiveWeaponData();
        const weaponR = this.player.weaponRight;
        const weaponL = this.player.weaponLeft;

        // Tentukan radius dan sudut serang berdasarkan weapon type
        const wType = weaponData ? (weaponData.type || 'Longsword') : 'Longsword';
        const wName = weaponData ? weaponData.name.toLowerCase() : '';

        // Hit geometry per weapon type (sesuai SB2 attack patterns)
        let hitDistance, attackAngle;

        switch (true) {
            case (wType === 'Greatsword'):
                hitDistance = 7.5; // Greatswords hit very long and wide
                attackAngle = Math.PI * 0.85; // Wide arc ~150°
                break;
            case (wType === 'Rapier' || wName.includes('rapier')):
                hitDistance = 8.5; // Longest range
                attackAngle = Math.PI * 0.15; // 27° very narrow thrust
                break;
            case (wType === 'Spear' || wName.includes('spear')):
                hitDistance = 9.5; 
                attackAngle = Math.PI * 0.1; // Straight beam reach
                break;
            case (wType === 'Katana' || wName.includes('katana')):
                hitDistance = 5.5;
                attackAngle = Math.PI * 0.6; // ~108° fast slashes
                break;
            case (weaponR && weaponL): // Dual Wield
                hitDistance = 4.8;
                // SB2 Dual Wield pattern: 180° - 180° - 360° - 360°
                if (this.comboIndex >= 2) attackAngle = Math.PI * 2; // Full spin hitbox
                else attackAngle = Math.PI; // 180° front arc
                break;
            default: // Longsword / 1H Sword
                hitDistance = 5.2;
                // SB2 Longsword pattern: 45° - 45° - 90° - 135°
                if (this.comboIndex === 3) attackAngle = Math.PI * 0.75; // 135° sweeping strike finish
                else if (this.comboIndex === 2) attackAngle = Math.PI * 0.5; // 90°
                else attackAngle = Math.PI * 0.25; // 45° quick slash
                break;
        }

        const playerPos = this.player.position.clone();
        const playerForward = new THREE.Vector3(0, 0, 1).applyQuaternion(this.player.quaternion);

        let hitAnything = false;

        const enemies = window.gameEnemies || [];
        for (const object of enemies) {
            if (!object.isEnemy || !object.alive) continue;

            const toEnemy = object.position.clone().sub(playerPos);
            const distance = toEnemy.length();

            if (distance > hitDistance) continue;

            toEnemy.normalize();
            const dot = playerForward.dot(toEnemy);
            const angle = Math.acos(Math.min(1, Math.max(-1, dot)));

            if (angle <= attackAngle / 2) {
                const { damage, isCrit } = this.calculateDamage();

                // Combo multiplier (hit ke-3 sedikit lebih kuat)
                const finalDamage = (this.comboIndex === 0) ? Math.floor(damage * 1.5) : damage;

                // Hit Effects
                if (this.vfx) {
                    this.vfx.createHitSpark(object.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
                }
                audioManager.playSynth('hit');

                // === SB2 FLOATING TEXT: MERAH=Normal, BIRU=Crit ===
                this.spawnDamageText(object, finalDamage, isCrit);

                // Set target dan update burst
                this.setTarget(object);
                this.burstMode.onDamageDealt(); // Increment burst hit counter

                // --- SHAKE CAMERA ---
                if (this.controller) {
                    const shakeInt = isCrit ? 0.4 : 0.15;
                    this.controller.shake(shakeInt, 0.2);
                }

                this.onHitEnemy(object, finalDamage);
                hitAnything = true;
            }
        }

        return hitAnything;
    }

    checkHitWithSkill(skillData) {
        const playerPos = this.player.position.clone();
        const playerForward = new THREE.Vector3(0, 0, 1).applyQuaternion(this.player.quaternion);

        const enemies = window.gameEnemies || [];
        for (const object of enemies) {
            if (!object.isEnemy || !object.alive) continue;

            const toEnemy = object.position.clone().sub(playerPos);
            const distance = toEnemy.length();

            if (distance > skillData.hitDistance) continue;

            toEnemy.normalize();
            const dot = playerForward.dot(toEnemy);
            const angle = Math.acos(Math.min(1, Math.max(-1, dot)));

            if (angle <= skillData.hitAngle / 2) {
                const { damage, isCrit } = this.calculateDamage();
                const finalDamage = Math.floor(damage * skillData.damageMultiplier);

                if (this.vfx) {
                    this.vfx.createHitSpark(object.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
                }

                this.spawnDamageText(object, finalDamage, isCrit);
                this.setTarget(object);
                this.burstMode.onDamageDealt();
                this.onHitEnemy(object, finalDamage);
            }
        }
    }

    /**
     * Spawn floating damage text
     * SB2 Warna: MERAH untuk normal, BIRU untuk critical
     */
    spawnDamageText(enemy, damage, isCrit) {
        if (!this.floatingText) return;
        const textPos = enemy.position.clone();
        textPos.y += 3.2;
        this.floatingText.spawn(textPos, damage, isCrit);
    }

    setTarget(enemy) {
        this.currentTarget = enemy;
        this.targetLockTimer = this.TARGET_LOCK_DURATION;

        window.dispatchEvent(new CustomEvent('target_set', { 
            detail: { 
                enemy: enemy,
                name: enemy.enemyName || 'Unknown',
                level: enemy.level || 1,
                currentHP: enemy.currentHP,
                maxHP: enemy.maxHP
            } 
        }));
    }

    clearTarget() {
        this.currentTarget = null;
        this.targetLockTimer = 0;
        this.burstMode.reset(); // Burst juga reset saat target hilang
        window.dispatchEvent(new CustomEvent('target_cleared'));
    }

    getTargetInfo() {
        if (!this.currentTarget || !this.currentTarget.alive) return null;
        return {
            name: this.currentTarget.enemyName || 'Unknown',
            level: this.currentTarget.level || 1,
            currentHP: this.currentTarget.currentHP,
            maxHP: this.currentTarget.maxHP
        };
    }

    onHitEnemy(enemy, damage) {
        if (enemy.takeDamage) {
            enemy.takeDamage(damage);
        }
    }

    /**
     * Mendapatkan burst phase saat ini untuk HUD
     */
    getBurstPhase() {
        return this.burstMode.phase;
    }
}
