/**
 * =============================================================
 * UPGRADE SYSTEM — 100% Sesuai Swordburst 2
 * =============================================================
 * DISMANTLE: Item → Crystal sesuai rarity
 *   Common   → 1 Common Crystal
 *   Uncommon → 1 Uncommon Crystal
 *   Rare     → 1 Rare Crystal
 *   Legendary → 1 Legendary Crystal
 *
 * CRYSTAL FUSION (Helmfirth Exclusive):
 *   10 Uncommon = 1 Rare
 *   5 Rare = 1 Legendary
 *
 * WEAPON UPGRADE Formula (+4%/5%/6% per level):
 *   Common/Uncommon/Rare: +4% base damage per level (max +10)
 *   Legendary/Tribute:    +5% base damage per level (max +20)
 *   Burst:                +6% base damage per level (max +25)
 *   → Selalu round down
 * =============================================================
 */
export class UpgradeSystem {
    constructor(player) {
        this.player = player;
        this.stats  = player.stats;

        // Crystal inventory player
        this.crystals = {
            common:    0,
            uncommon:  0,
            rare:      0,
            legendary: 0
        };

        // Bonus per upgrade level berdasarkan rarity
        this.UPGRADE_BONUS = {
            'Common':    0.04,
            'Uncommon':  0.04,
            'Rare':      0.04,
            'Legendary': 0.05,
            'Tribute':   0.05,
            'Burst':     0.06
        };

        // Max upgrade level per rarity
        this.MAX_UPGRADE = {
            'Common':    10,
            'Uncommon':  10,
            'Rare':      15,
            'Legendary': 20,
            'Tribute':   20,
            'Burst':     25
        };

        console.log('[DEBUG] UpgradeSystem (SB2: Dismantle + Crystal Forge) diinisialisasi');
    }

    /**
     * Menghancurkan item menjadi crystal sesuai rarity
     * @param {object} weaponData - Data senjata dari inventory
     * @returns {string} - Pesan hasil dismantle
     */
    dismantle(weaponData) {
        if (!weaponData) return 'Item tidak valid';

        const rarity = weaponData.rarity?.toLowerCase() || 'common';
        
        // Mapping rarity → crystal type
        const crystalMap = {
            common:    'common',
            uncommon:  'uncommon',
            rare:      'rare',
            legendary: 'legendary',
            tribute:   'legendary',
            burst:     'legendary'
        };

        const crystalType = crystalMap[rarity] || 'common';
        this.crystals[crystalType]++;

        // Hapus dari inventory player
        const idx = this.player.inventory.indexOf(weaponData);
        if (idx !== -1) this.player.inventory.splice(idx, 1);

        console.log(`[DISMANTLE] ${weaponData.name} → 1 ${crystalType} Crystal | Total: ${JSON.stringify(this.crystals)}`);

        // Dispatch event untuk update UI
        window.dispatchEvent(new CustomEvent('crystals_updated', {
            detail: { crystals: { ...this.crystals } }
        }));

        return `${weaponData.name} dihancurkan → 1 ${crystalType.charAt(0).toUpperCase() + crystalType.slice(1)} Crystal`;
    }

    /**
     * Fusi crystal (Crystal Forge — hanya di Helmfirth / Floor 6)
     * 10 Uncommon → 1 Rare
     * 5 Rare → 1 Legendary
     * @param {string} recipe - 'uncommon_to_rare' | 'rare_to_legendary'
     * @returns {string} Pesan hasil fusi
     */
    fuseCrystals(recipe) {
        if (recipe === 'uncommon_to_rare') {
            if (this.crystals.uncommon < 10) {
                return `Crystal tidak cukup. Butuh 10 Uncommon, punya ${this.crystals.uncommon}`;
            }
            this.crystals.uncommon -= 10;
            this.crystals.rare++;
            console.log('[CRYSTAL FORGE] 10 Uncommon → 1 Rare Crystal');
        } else if (recipe === 'rare_to_legendary') {
            if (this.crystals.rare < 5) {
                return `Crystal tidak cukup. Butuh 5 Rare, punya ${this.crystals.rare}`;
            }
            this.crystals.rare -= 5;
            this.crystals.legendary++;
            console.log('[CRYSTAL FORGE] 5 Rare → 1 Legendary Crystal');
        } else {
            return 'Resep tidak dikenal';
        }

        window.dispatchEvent(new CustomEvent('crystals_updated', {
            detail: { crystals: { ...this.crystals } }
        }));

        return 'Crystal Fusion berhasil!';
    }

    /**
     * Upgrade senjata +1 level menggunakan crystal yang sesuai
     * @param {object} weaponData - Data senjata (dari inventory)
     * @returns {string} Pesan hasil upgrade
     */
    upgradeWeapon(weaponData) {
        if (!weaponData) return 'Weapon tidak valid';

        const rarity      = weaponData.rarity || 'Common';
        const maxUpgrade  = this.MAX_UPGRADE[rarity] || 10;
        const currentUpg  = weaponData.upgradeLevel || 0;

        if (currentUpg >= maxUpgrade) {
            return `${weaponData.name} sudah max upgrade (+${maxUpgrade})`;
        }

        // Crystal yang dibutuhkan per upgrade = 1 crystal sesuai rarity
        const crystalType = rarity.toLowerCase() === 'legendary' ? 'legendary' :
                            rarity.toLowerCase() === 'rare'      ? 'rare'      :
                            rarity.toLowerCase() === 'uncommon'  ? 'uncommon'  : 'common';

        if (this.crystals[crystalType] < 1) {
            return `Crystal tidak cukup. Butuh 1 ${rarity} Crystal`;
        }

        // Kurangi crystal
        this.crystals[crystalType]--;

        // Hitung damage baru (round down, SB2 formula)
        const bonusPct    = this.UPGRADE_BONUS[rarity] || 0.04;
        const baseDamage  = weaponData.baseDamage || weaponData.damage;
        
        // Simpan base damage jika belum ada
        if (!weaponData.baseDamage) weaponData.baseDamage = weaponData.damage;

        weaponData.upgradeLevel++;
        // SB2: damage = floor(baseDamage * (1 + bonusPct * level))
        weaponData.damage = Math.floor(baseDamage * (1 + bonusPct * weaponData.upgradeLevel));

        console.log(`[UPGRADE] ${weaponData.name} +${weaponData.upgradeLevel} | Damage: ${baseDamage} → ${weaponData.damage} (+${Math.floor(bonusPct*100)}%/level)`);

        window.dispatchEvent(new CustomEvent('crystals_updated', {
            detail: { crystals: { ...this.crystals } }
        }));

        return `${weaponData.name} berhasil di-upgrade ke +${weaponData.upgradeLevel}! Damage: ${weaponData.damage}`;
    }

    /**
     * Mendapatkan informasi crystal saat ini
     * @returns {object}
     */
    getCrystals() {
        return { ...this.crystals };
    }

    /**
     * Menghitung preview damage setelah upgrade
     * @param {object} weaponData
     * @returns {number}
     */
    previewUpgrade(weaponData) {
        if (!weaponData) return 0;
        const rarity   = weaponData.rarity || 'Common';
        const bonus    = this.UPGRADE_BONUS[rarity] || 0.04;
        const base     = weaponData.baseDamage || weaponData.damage;
        const nextLevel = (weaponData.upgradeLevel || 0) + 1;
        return Math.floor(base * (1 + bonus * nextLevel));
    }
}
