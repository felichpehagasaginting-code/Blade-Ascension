import * as THREE from 'three';

/**
 * =============================================================
 * SISTEM BURST MODE — 100% Sesuai Swordburst 2
 * =============================================================
 * - Base hit rate: 1.8 hits/detik
 * - Fase 1 (5 hits berturut): 2.3 hits/detik + vignette + kilat kuning
 * - Fase 2 (10 hits berturut): 3.1 hits/detik + efek lebih intens
 * - Reset: jika tidak deal damage selama 2 detik
 * =============================================================
 */
export class BurstMode {
    constructor() {
        // Fase burst (0 = off, 1 = burst 1, 2 = burst 2)
        this.phase = 0;

        // Total consecutive hit count
        this.hitCount = 0;

        // Timer sejak last hit (untuk reset)
        this.timeSinceLastHit = 0;
        this.RESET_TIME = 2.0; // detik tanpa damage → reset

        // Hit rates (hits per detik)
        this.BASE_RATE = 1.8;    // Base attack rate
        this.BURST1_RATE = 2.3;  // 5+ hits
        this.BURST2_RATE = 3.1;  // 10+ hits

        // VFX Elements
        this.vignetteEl = null;
        this.createVignette();

        // Partikel kilat kuning (aktif saat burst)
        this.lightningPool = [];
        this.createLightningPool();

        // State
        this.isActive = false;

        console.log('[DEBUG] BurstMode System (SB2 Accurate: 1.8 → 2.3 → 3.1 hits/s)');
    }

    /**
     * Membuat elemen vignette (layar gelap di pinggir saat burst)
     */
    createVignette() {
        this.vignetteEl = document.createElement('div');
        this.vignetteEl.id = 'burst-vignette';
        this.vignetteEl.style.cssText = `
            position: fixed;
            top: 0; left: 0; width: 100%; height: 100%;
            pointer-events: none;
            z-index: 50;
            opacity: 0;
            transition: opacity 0.3s ease;
            background: radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.7) 100%);
        `;
        document.body.appendChild(this.vignetteEl);
    }

    /**
     * Membuat pool kilat kuning (SB2: yellow lightning dari swing acak)
     */
    createLightningPool() {
        for (let i = 0; i < 5; i++) {
            const el = document.createElement('div');
            el.style.cssText = `
                position: fixed;
                pointer-events: none;
                z-index: 55;
                font-size: 28px;
                opacity: 0;
                color: #FFD700;
                text-shadow: 0 0 10px #FFD700, 0 0 20px #FFD700;
                user-select: none;
            `;
            el.textContent = '⚡';
            document.body.appendChild(el);
            this.lightningPool.push({ el, active: false });
        }
    }

    /**
     * Dipanggil setiap kali player berhasil deal damage
     * Increment hit counter dan update burst phase
     */
    onDamageDealt() {
        this.hitCount++;
        this.timeSinceLastHit = 0;

        const prev = this.phase;

        if (this.hitCount >= 10) {
            this.phase = 2;
        } else if (this.hitCount >= 5) {
            this.phase = 1;
        } else {
            this.phase = 0;
        }

        if (this.phase !== prev) {
            this.onPhaseChange(this.phase);
        }

        // Spawn kilat saat burst aktif
        if (this.phase > 0) {
            this.spawnLightning();
        }
    }

    /**
     * Dipanggil saat burst phase berubah
     */
    onPhaseChange(newPhase) {
        if (newPhase === 0) {
            this.vignetteEl.style.opacity = '0';
            this.isActive = false;
            console.log('[BURST] Burst Mode OFF');
        } else if (newPhase === 1) {
            this.vignetteEl.style.opacity = '0.6';
            this.isActive = true;
            console.log('[BURST] Phase 1 — 2.3 hits/s');
        } else if (newPhase === 2) {
            this.vignetteEl.style.opacity = '1.0';
            this.isActive = true;
            console.log('[BURST] Phase 2 — 3.1 hits/s (MAX)');
        }
    }

    /**
     * Spawn kilat kuning di posisi acak di layar
     */
    spawnLightning() {
        const slot = this.lightningPool.find(s => !s.active);
        if (!slot) return;

        slot.active = true;
        const x = 10 + Math.random() * (window.innerWidth - 80);
        const y = 10 + Math.random() * (window.innerHeight - 80);
        slot.el.style.left = `${x}px`;
        slot.el.style.top = `${y}px`;
        slot.el.style.opacity = '1';
        slot.el.style.transform = `rotate(${Math.random() * 60 - 30}deg) scale(${0.8 + Math.random() * 0.8})`;

        // Auto-fade
        setTimeout(() => {
            slot.el.style.opacity = '0';
            slot.active = false;
        }, 250 + Math.random() * 150);
    }

    /**
     * Mendapatkan attack rate saat ini (hits per detik)
     * @returns {number}
     */
    getCurrentHitRate() {
        if (this.phase === 2) return this.BURST2_RATE;
        if (this.phase === 1) return this.BURST1_RATE;
        return this.BASE_RATE;
    }

    /**
     * Mendapatkan attack cooldown saat ini (detik per hit)
     * @param {string} weaponType - Tipe weapon (modifikasi base rate)
     * @returns {number} cooldown dalam detik
     */
    getAttackCooldown(weaponType) {
        // Modifikasi per weapon type dari base 1.8/s
        let rate = this.getCurrentHitRate();

        // Greatsword lebih lambat dari base
        if (weaponType === 'Greatsword') rate *= 0.65;
        // Rapier sedikit lebih cepat
        else if (weaponType === 'Rapier') rate *= 1.1;
        // Katana sama dengan base, Longsword = base
        // Spear sedikit lebih lambat
        else if (weaponType === 'Spear') rate *= 0.85;

        return 1 / rate; // Cooldown = 1 / rate
    }

    /**
     * Update burst timer setiap frame
     * @param {number} deltaTime
     */
    update(deltaTime) {
        if (this.hitCount > 0) {
            this.timeSinceLastHit += deltaTime;

            // Reset jika tidak deal damage dalam RESET_TIME
            if (this.timeSinceLastHit >= this.RESET_TIME) {
                this.reset();
            }
        }
    }

    /**
     * Reset burst mode ke initial state
     */
    reset() {
        if (this.phase !== 0) {
            this.onPhaseChange(0);
        }
        this.hitCount = 0;
        this.timeSinceLastHit = 0;
        this.phase = 0;
        this.isActive = false;
    }

    /**
     * Destroy VFX elements
     */
    destroy() {
        this.vignetteEl?.remove();
        this.lightningPool.forEach(s => s.el?.remove());
    }
}
