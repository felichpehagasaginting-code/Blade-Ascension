/**
 * Logika HP, Level, XP, dan Stamina sesuai formula Swordburst 2
 * Phase 3.5: Ditambahkan Block & I-Frames support
 */
export class PlayerStats {
    constructor(player) {
        this.player = player;
        this.maxLevel = 500;
        this.currentLevel = 1;
        this.currentXP = 0;
        this.targetXP = 100;

        this.maxHP = 155;
        this.currentHP = 155;

        this.maxStamina = 100;
        this.currentStamina = 100;
        
        this.vel = 0;
        this.isStaminaRegenActive = true;
        this.lastStaminaActionTime = 0;

        // --- BLOCK & I-FRAME STATE ---
        this.isBlocking = false;
        this.isInvincible = false;     // I-Frames aktif saat Roll
        this.invincibleTimer = 0;       // Sisa waktu I-Frames (detik)
        this.blockDrainRate = 10;       // % stamina per detik saat blocking

        // --- HP REGEN STATE ---
        this.lastCombatTime = 0;        // Kapan terakhir memukul/dipukul

        console.log('[DEBUG] Player Stats diinisialisasi (Block & I-Frames Active)');
    }

    /**
     * Menghitung Max HP berdasarkan level
     * Formula: 155 + (level - 1) * 55
     */
    calculateMaxHP() {
        this.maxHP = 155 + (this.currentLevel - 1) * 55;
    }

    /**
     * Menghitung target XP untuk level berikutnya
     * Exponential scaling yang lebih realistis
     */
    calculateTargetXP() {
        // Base 100, naik ~50% setiap 10 level (mendekati exponential SB2)
        this.targetXP = Math.floor(100 * Math.pow(1.04, this.currentLevel - 1) + (this.currentLevel - 1) * 50);
    }

    /**
     * Menambahkan XP dan cek level up
     * @param {number} amount
     */
    addXP(amount) {
        this.currentXP += amount;
        while (this.currentXP >= this.targetXP && this.currentLevel < this.maxLevel) {
            this.currentXP -= this.targetXP;
            this.levelUp();
        }
    }

    levelUp() {
        this.currentLevel++;
        this.calculateMaxHP();
        this.calculateTargetXP();
        this.currentHP = this.maxHP; // Full heal saat level up

        // Dispatch event untuk UI dan VFX
        window.dispatchEvent(new CustomEvent('level_up', { 
            detail: { level: this.currentLevel, maxHP: this.maxHP } 
        }));
        
        console.log(`[DEBUG] Level Up! Level: ${this.currentLevel} | HP: ${this.maxHP} | Next XP: ${this.targetXP}`);
    }

    /**
     * Menerima damage dengan mempertimbangkan Block dan I-Frames
     * @param {number} amount - Damage mentah dari musuh
     */
    takeDamage(amount) {
        // I-Frames: Kebal total (Roll dodge)
        if (this.isInvincible) {
            console.log('[DEBUG] Damage blocked by I-Frames!');
            return;
        }

        // Block: Reduce damage 75%
        let finalDamage = amount;
        if (this.isBlocking && this.currentStamina > 0) {
            finalDamage = amount * 0.25; // Hanya 25% damage yang tembus
            console.log(`[DEBUG] Block! Damage reduced: ${amount} → ${Math.round(finalDamage)}`);
        }

        this.currentHP -= finalDamage;
        
        // Dispatch event untuk floating damage text dan visual feedback
        window.dispatchEvent(new CustomEvent('player_hit', { 
            detail: { damage: finalDamage, blocked: this.isBlocking } 
        }));

        if (this.currentHP <= 0) {
            this.currentHP = 0;
            console.log("[DEBUG] Player Died! Respawning...");
            window.dispatchEvent(new Event('player_died'));
        }
    }

    /**
     * Mengaktifkan I-Frames (dipanggil oleh Roll)
     * @param {number} duration - Durasi invincibility dalam detik (default 0.5)
     */
    activateIFrames(duration = 0.5) {
        this.isInvincible = true;
        this.invincibleTimer = duration;
        console.log(`[DEBUG] I-Frames aktif! (${duration}s)`);
    }

    /**
     * Update stamina, I-Frames, dan block drain tiap frame
     * @param {number} deltaTime
     * @param {boolean} isDraining - Apakah stamina sedang berkurang (sprint/roll)
     * @param {boolean} isSkillLocked - Apakah stamina regen terkunci oleh combat skill
     */
    updateStamina(deltaTime, isDraining, isSkillLocked = false) {
        // Update I-Frames timer
        if (this.isInvincible) {
            this.invincibleTimer -= deltaTime;
            if (this.invincibleTimer <= 0) {
                this.isInvincible = false;
                this.invincibleTimer = 0;
            }
        }

        // Block stamina drain (10% max stamina per detik)
        if (this.isBlocking) {
            const blockDrain = (this.blockDrainRate / 100) * this.maxStamina * deltaTime;
            this.currentStamina = Math.max(0, this.currentStamina - blockDrain);
            
            // Jika stamina habis, hentikan block
            if (this.currentStamina <= 0) {
                this.isBlocking = false;
                console.log('[DEBUG] Block berhenti — Stamina habis!');
            }
            this.lastStaminaActionTime = Date.now();
            return; // Tidak regen saat blocking
        }

        if (isDraining) {
            this.lastStaminaActionTime = Date.now();
        } else if (!isSkillLocked) {
            // Regenerasi stamina jika tidak ada drain dan tidak di-lock oleh skill
            const timeSinceLastAction = (Date.now() - this.lastStaminaActionTime) / 1000;
            if (timeSinceLastAction >= 1.0) {
                this.currentStamina = Math.min(this.maxStamina, this.currentStamina + (this.maxStamina * 0.08 * deltaTime));
            }
        }

        // --- REGENERASI HP OTOMATIS (SB2 Accurate) ---
        // Basic regen: 5% dari Max HP setiap detik
        // Legendary regen: 10% (tambahan 5%)
        // Syarat: Tidak sedang menyerang atau diserang dalam 5 detik terakhir
        const timeSinceCombat = (Date.now() - this.lastCombatTime) / 1000;
        if (timeSinceCombat >= 5.0 && this.currentHP < this.maxHP) {
            let hpRegenRatePct = 0.05; // 5% per detik

            // Pengecekan pedang legendary
            let hasLegendary = false;
            if (this.player) {
                if (this.player.weaponRight && this.player.weaponRight.weaponData.rarity === 'Legendary') hasLegendary = true;
                if (this.player.weaponLeft && this.player.weaponLeft.weaponData.rarity === 'Legendary') hasLegendary = true;
            }

            if (hasLegendary) {
                hpRegenRatePct += 0.05; // +5% menjadi total 10%
            }

            const hpRegenAmt = this.maxHP * hpRegenRatePct;
            this.currentHP = Math.min(this.maxHP, this.currentHP + hpRegenAmt * deltaTime);
        }
    }

    /**
     * Mengeset waktu terakhir bertempur (dipanggil saat memukul atau dipukul)
     */
    triggerCombatState() {
        this.lastCombatTime = Date.now();
    }

    /**
     * Menggunakan stamina
     * @param {number} amount 
     * @returns {boolean} Apakah stamina cukup
     */
    useStamina(amount) {
        if (this.currentStamina >= amount) {
            this.currentStamina -= amount;
            this.lastStaminaActionTime = Date.now();
            return true;
        }
        return false;
    }
}
