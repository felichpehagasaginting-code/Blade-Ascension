/**
 * Sistem Skill Player — Definisi, Cooldown, dan Aktivasi
 * Sesuai mekanik Swordburst 2
 */

// Definisi semua skill yang tersedia
const SKILL_DATABASE = {
    // === MOTION SKILLS (Default / Unlock by Level) ===
    sprint: {
        id: 'sprint',
        name: 'Sprint',
        type: 'motion',
        unlockLevel: 1,
        staminaCost: 0, // Drain continuous, bukan per-aktivasi
        cooldown: 0,
        description: 'Berlari cepat, drain stamina terus-menerus',
        icon: '🏃'
    },
    roll: {
        id: 'roll',
        name: 'Roll',
        type: 'motion',
        unlockLevel: 1,
        staminaCost: 15, // Flat cost
        cooldown: 0.8,
        description: 'Dodge roll ke depan, 0.5 detik I-Frames',
        icon: '🔄'
    },
    spirit_dash: {
        id: 'spirit_dash',
        name: 'Spirit Dash',
        type: 'motion',
        unlockLevel: 70,
        staminaCost: 25, // % of max
        cooldown: 3.0,
        description: 'Dash jarak jauh instan',
        icon: '💨'
    },

    // === COMBAT SKILLS (Unlock Level 22, tergantung weapon type) ===
    sweeping_strike: {
        id: 'sweeping_strike',
        name: 'Sweeping Strike',
        type: 'combat',
        weaponType: 'Longsword',
        unlockLevel: 22,
        staminaCost: 20,
        cooldown: 5.0,
        damageMultiplier: 3.0, // 300% damage
        hitAngle: Math.PI, // 180° wide sweep
        hitDistance: 6.0,
        animDuration: 0.6,
        description: 'Tebasan lebar 300% damage',
        icon: '⚔️'
    },
    whirlwind_spin: {
        id: 'whirlwind_spin',
        name: 'Whirlwind Spin',
        type: 'combat',
        weaponType: 'Dual Wield',
        unlockLevel: 22,
        staminaCost: 25,
        cooldown: 6.0,
        damageMultiplier: 3.3, // 330% damage
        hitAngle: Math.PI * 2, // 360°
        hitDistance: 5.0,
        animDuration: 0.8,
        description: 'Serangan berputar 360° 330% damage',
        icon: '🌀'
    },
    downward_smash: {
        id: 'downward_smash',
        name: 'Downward Smash',
        type: 'combat',
        weaponType: 'Greatsword',
        unlockLevel: 22,
        staminaCost: 30,
        cooldown: 7.0,
        damageMultiplier: 2.75, // 275% damage
        hitAngle: Math.PI * 0.8,
        hitDistance: 7.0,
        animDuration: 0.9,
        description: 'Hantaman besar 275% damage',
        icon: '🔨'
    },
    leaping_slash: {
        id: 'leaping_slash',
        name: 'Leaping Slash',
        type: 'combat',
        weaponType: 'Katana',
        unlockLevel: 22,
        staminaCost: 20,
        cooldown: 5.0,
        damageMultiplier: 3.3, // 330% damage
        hitAngle: Math.PI * 0.6,
        hitDistance: 5.5,
        animDuration: 0.5,
        description: 'Lompatan tebas 330% damage',
        icon: '🗡️'
    },
    piercing_dash: {
        id: 'piercing_dash',
        name: 'Piercing Dash',
        type: 'combat',
        weaponType: 'Rapier',
        unlockLevel: 22,
        staminaCost: 18,
        cooldown: 4.5,
        damageMultiplier: 3.2, // 320% damage
        hitAngle: Math.PI * 0.25,
        hitDistance: 8.0,
        animDuration: 0.4,
        description: 'Dash menusuk 320% damage',
        icon: '🏹'
    },
    beam_rush: {
        id: 'beam_rush',
        name: 'Beam Rush',
        type: 'combat',
        weaponType: 'Spear',
        unlockLevel: 22,
        staminaCost: 22,
        cooldown: 5.5,
        damageMultiplier: 3.0, // 300% damage
        hitAngle: Math.PI * 0.2,
        hitDistance: 10.0,
        animDuration: 0.6,
        description: 'Rush tusukan jarak jauh 300% damage',
        icon: '🔱'
    },

    // === DEFENSE ===
    block: {
        id: 'block',
        name: 'Block',
        type: 'defense',
        unlockLevel: 1,
        staminaCost: 0, // Drain continuous (10% per detik)
        cooldown: 0,
        damageReduction: 0.75, // Reduce 75%
        description: 'Menahan serangan, reduce 75% damage',
        icon: '🛡️'
    },

    // === SPECIAL SKILLS (Drop based) ===
    heal: {
        id: 'heal',
        name: 'Heal',
        type: 'special',
        unlockLevel: 50,
        staminaCost: 0,
        cooldown: 30.0,
        healPercent: 0.3, // 30% HP
        description: 'Pulih 30% HP',
        icon: '💚'
    },
    cursed_enhancement: {
        id: 'cursed_enhancement',
        name: 'Cursed Enhancement',
        type: 'special',
        unlockLevel: 1,
        unlockMethod: 'drop', // Harus didapat dari drop
        staminaCost: 0,
        cooldown: 60.0,
        damageBuffMultiplier: 3.2, // +220% = total 320%
        hpDrainPerSec: 0.03, // 3% HP per detik
        duration: 10.0,
        description: '+220% damage, drain 3% HP/detik',
        icon: '👿'
    }
};

export class PlayerSkills {
    constructor(player) {
        this.player = player;
        this.stats = player.stats;

        // Slots hotbar (5 slot, index 0-4)
        this.hotbarSlots = [null, null, null, null, null];

        // State cooldown per skill yang pernah di-assign
        this.cooldowns = {}; // { skillId: remainingCooldown }

        // Skill Lock State (selama combat skill animasi, stamina regen terkunci)
        this.isSkillActive = false;
        this.skillLockTimer = 0;

        // Active buff state
        this.activeBuffs = {};

        // Auto-assign default skills ke hotbar
        this.autoAssignSkills();

        console.log('[DEBUG] PlayerSkills diinisialisasi');
    }

    /**
     * Otomatis assign skill ke hotbar berdasarkan weapon type dan level
     */
    autoAssignSkills() {
        // Slot 0: Roll (selalu ada)
        this.assignToSlot(0, 'roll');

        // Slot 1: Block (selalu ada)
        this.assignToSlot(1, 'block');

        // Slot 2: Combat skill sesuai weapon type
        this.updateCombatSkillSlot();

        // Slot 3: Spirit Dash (jika level 70+)
        if (this.stats.currentLevel >= 70) {
            this.assignToSlot(3, 'spirit_dash');
        }

        // Slot 4: Heal (jika level 50+)
        if (this.stats.currentLevel >= 50) {
            this.assignToSlot(4, 'heal');
        }
    }

    /**
     * Update slot combat skill berdasarkan weapon type saat ini
     */
    updateCombatSkillSlot() {
        const weapon = this.player.weaponRight || this.player.weaponLeft;
        if (!weapon || !weapon.weaponData) return;

        const wType = weapon.weaponData.type || 'Longsword';
        const isDualWield = (this.player.weaponRight && this.player.weaponLeft);

        let combatSkillId = null;

        if (isDualWield) {
            combatSkillId = 'whirlwind_spin';
        } else if (wType === 'Greatsword') {
            combatSkillId = 'downward_smash';
        } else if (wType === 'Katana') {
            combatSkillId = 'leaping_slash';
        } else if (wType === 'Rapier') {
            combatSkillId = 'piercing_dash';
        } else if (wType === 'Spear') {
            combatSkillId = 'beam_rush';
        } else {
            // Default: Longsword / 1H Sword
            combatSkillId = 'sweeping_strike';
        }

        // Cek level requirement
        const skillData = SKILL_DATABASE[combatSkillId];
        if (skillData && this.stats.currentLevel >= skillData.unlockLevel) {
            this.assignToSlot(2, combatSkillId);
        } else {
            this.hotbarSlots[2] = null; // Belum unlock
        }
    }

    /**
     * Assign skill ke slot hotbar tertentu
     * @param {number} slotIndex - Index slot (0-4)
     * @param {string} skillId - ID skill dari database
     */
    assignToSlot(slotIndex, skillId) {
        const skillData = SKILL_DATABASE[skillId];
        if (!skillData) {
            console.log(`[WARNING] Skill '${skillId}' tidak ditemukan di database`);
            return;
        }
        this.hotbarSlots[slotIndex] = skillData;
        if (!this.cooldowns[skillId]) {
            this.cooldowns[skillId] = 0; // Init cooldown
        }
    }

    /**
     * Aktivasi skill di slot tertentu
     * @param {number} slotIndex - Index slot (0-4)
     * @returns {object|null} - Skill data jika berhasil, null jika gagal
     */
    activateSkill(slotIndex) {
        const skill = this.hotbarSlots[slotIndex];
        if (!skill) {
            console.log(`[DEBUG] Slot ${slotIndex + 1} kosong`);
            return null;
        }

        // Cek level requirement
        if (this.stats.currentLevel < skill.unlockLevel) {
            console.log(`[DEBUG] Skill ${skill.name} butuh level ${skill.unlockLevel}`);
            return null;
        }

        // Cek cooldown
        if (this.cooldowns[skill.id] > 0) {
            console.log(`[DEBUG] Skill ${skill.name} masih cooldown: ${this.cooldowns[skill.id].toFixed(1)}s`);
            return null;
        }

        // Cek stamina
        if (skill.staminaCost > 0 && !this.stats.useStamina(skill.staminaCost)) {
            console.log(`[DEBUG] Stamina tidak cukup untuk ${skill.name}`);
            return null;
        }

        // Aktivasi berhasil!
        this.cooldowns[skill.id] = skill.cooldown;

        // Jika combat skill, lock stamina regen
        if (skill.type === 'combat') {
            this.isSkillActive = true;
            this.skillLockTimer = (skill.animDuration || 0.5) + 1.0; // Animasi + 1 detik delay
            console.log(`[DEBUG] Combat Skill: ${skill.name} activated! (${skill.damageMultiplier * 100}% damage)`);
        }

        // Handle special skill effects
        if (skill.id === 'heal') {
            const healAmount = this.stats.maxHP * skill.healPercent;
            this.stats.currentHP = Math.min(this.stats.maxHP, this.stats.currentHP + healAmount);
            console.log(`[DEBUG] Heal: +${Math.round(healAmount)} HP`);
        }

        if (skill.id === 'cursed_enhancement') {
            this.activeBuffs['cursed_enhancement'] = {
                timer: skill.duration,
                damageMultiplier: skill.damageBuffMultiplier,
                hpDrain: skill.hpDrainPerSec
            };
            console.log('[DEBUG] Cursed Enhancement ACTIVATED! (+220% DMG, -3% HP/s)');
        }

        // Dispatch event untuk UI update
        window.dispatchEvent(new CustomEvent('skill_activated', { 
            detail: { skill: skill, slotIndex: slotIndex } 
        }));

        return skill;
    }

    /**
     * Mendapatkan total damage multiplier dari buff aktif
     * @returns {number}
     */
    getDamageMultiplier() {
        let multiplier = 1.0;
        if (this.activeBuffs['cursed_enhancement']) {
            multiplier *= this.activeBuffs['cursed_enhancement'].damageMultiplier;
        }
        return multiplier;
    }

    /**
     * Update cooldown dan buff timers setiap frame
     * @param {number} deltaTime
     */
    update(deltaTime) {
        // Update cooldowns
        for (const skillId in this.cooldowns) {
            if (this.cooldowns[skillId] > 0) {
                this.cooldowns[skillId] = Math.max(0, this.cooldowns[skillId] - deltaTime);
            }
        }

        // Update skill lock timer (stamina regen lock)
        if (this.isSkillActive) {
            this.skillLockTimer -= deltaTime;
            if (this.skillLockTimer <= 0) {
                this.isSkillActive = false;
                this.skillLockTimer = 0;
            }
        }

        // Update active buffs
        for (const buffId in this.activeBuffs) {
            const buff = this.activeBuffs[buffId];
            buff.timer -= deltaTime;

            // Apply HP drain jika ada (Cursed Enhancement)
            if (buff.hpDrain) {
                const drainAmount = this.stats.maxHP * buff.hpDrain * deltaTime;
                this.stats.currentHP = Math.max(1, this.stats.currentHP - drainAmount);
            }

            if (buff.timer <= 0) {
                delete this.activeBuffs[buffId];
                console.log(`[DEBUG] Buff '${buffId}' berakhir`);
            }
        }
    }

    /**
     * Mendapatkan info slot untuk rendering UI
     * @returns {Array} Array of { skill, cooldownRemaining, cooldownTotal }
     */
    getHotbarInfo() {
        return this.hotbarSlots.map((skill, index) => {
            if (!skill) return { skill: null, cooldownRemaining: 0, cooldownTotal: 0, locked: false };
            
            const isLocked = this.stats.currentLevel < skill.unlockLevel;
            return {
                skill: skill,
                cooldownRemaining: this.cooldowns[skill.id] || 0,
                cooldownTotal: skill.cooldown,
                locked: isLocked
            };
        });
    }
}
