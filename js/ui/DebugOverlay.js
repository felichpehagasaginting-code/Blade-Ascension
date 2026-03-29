/**
 * Debug Overlay — Menampilkan FPS, posisi player, jumlah musuh aktif, dan stamina state
 * Toggle dengan F3
 */
export class DebugOverlay {
    constructor(player) {
        this.player = player;
        this.isVisible = false;

        // FPS tracking
        this.frames = 0;
        this.lastFPSUpdate = performance.now();
        this.currentFPS = 0;

        // Buat elemen HTML
        this.el = document.createElement('div');
        this.el.id = 'debug-overlay';
        this.el.style.cssText = `
            position: fixed;
            top: 80px;
            right: 25px;
            background: rgba(0, 0, 0, 0.75);
            color: #2ECC71;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            padding: 10px 14px;
            border: 1px solid rgba(46, 204, 113, 0.3);
            z-index: 9000;
            pointer-events: none;
            line-height: 1.6;
            display: none;
            min-width: 220px;
        `;
        document.body.appendChild(this.el);

        // Toggle listener
        window.addEventListener('keydown', (e) => {
            if (e.code === 'F3') {
                e.preventDefault();
                this.toggle();
            }
        });

        console.log('[DEBUG] Debug Overlay siap (tekan F3 untuk toggle)');
    }

    toggle() {
        this.isVisible = !this.isVisible;
        this.el.style.display = this.isVisible ? 'block' : 'none';
    }

    /**
     * Update overlay setiap frame
     * @param {number} deltaTime 
     * @param {number} enemyCount - Jumlah musuh aktif di scene
     */
    update(deltaTime, enemyCount = 0) {
        if (!this.isVisible) return;

        // Hitung FPS
        this.frames++;
        const now = performance.now();
        if (now - this.lastFPSUpdate >= 1000) {
            this.currentFPS = this.frames;
            this.frames = 0;
            this.lastFPSUpdate = now;
        }

        const stats = this.player.stats;
        const pos = this.player.position;

        this.el.innerHTML = `
            <span style="color:#F1C40F">▶ BLADE ASCENSION DEBUG</span>
            ─────────────────────
            FPS: <span style="color:${this.currentFPS >= 50 ? '#2ECC71' : '#E74C3C'}">${this.currentFPS}</span>
            ─────────────────────
            Pos X: ${pos.x.toFixed(1)}
            Pos Y: ${pos.y.toFixed(1)}
            Pos Z: ${pos.z.toFixed(1)}
            ─────────────────────
            Level: ${stats.currentLevel}
            HP: ${Math.ceil(stats.currentHP)}/${stats.maxHP}
            Stamina: ${Math.ceil(stats.currentStamina)}/${stats.maxStamina}
            XP: ${Math.floor(stats.currentXP)}/${stats.targetXP}
            Vel: ${stats.vel.toLocaleString()}
            ─────────────────────
            Enemies: ${enemyCount}
            Blocking: ${this.player.isBlocking ? '🛡️ YES' : 'NO'}
            Invincible: ${this.player.isInvincible ? '✨ YES' : 'NO'}
            Attacking: ${this.player.isAttacking ? '⚔️ YES' : 'NO'}
        `.split('\n').map(l => l.trim()).join('<br>');
    }
}
