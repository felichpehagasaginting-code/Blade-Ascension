import * as THREE from 'three';

/**
 * =============================================================
 * FLOATING DAMAGE TEXT — 100% Sesuai Swordburst 2
 * =============================================================
 * SB2 Warna yang Benar (berdasarkan gameplay/wiki):
 *   - Normal Hit → MERAH (#FF4444)
 *   - Critical Hit → BIRU CERAH (#55AAFF) 
 * 
 * Object Pool: 30 elemen pre-allocated untuk performa optimal
 * =============================================================
 */

const POOL_SIZE = 30;
const FLOAT_DURATION = 1.0; // detik
const FLOAT_SPEED = 70;     // piksel per detik ke atas

export class FloatingText {
    constructor() {
        this.pool = [];
        this.activeTexts = [];
        this.camera = null;

        this.container = document.createElement('div');
        this.container.id = 'floating-text-container';
        this.container.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            pointer-events: none; z-index: 500; overflow: hidden;
        `;
        document.body.appendChild(this.container);

        // Pre-alokasi pool elemen
        for (let i = 0; i < POOL_SIZE; i++) {
            const el = document.createElement('div');
            el.className = 'floating-dmg-text';
            el.style.cssText = `
                position: absolute;
                font-family: 'Outfit', 'Arial Black', sans-serif;
                font-weight: 900;
                text-shadow: 1px 1px 3px rgba(0,0,0,0.9), -1px -1px 3px rgba(0,0,0,0.9);
                pointer-events: none;
                top: 0; left: 0;
                transform: translate(-50%, -50%);
                white-space: nowrap;
                opacity: 0;
                will-change: transform, opacity;
            `;
            this.container.appendChild(el);
            this.pool.push(el);
        }

        console.log('[DEBUG] FloatingText (SB2: Red=Normal, Blue=Crit) Pool dibuat');
    }

    setCamera(camera) {
        this.camera = camera;
    }

    /**
     * Spawn floating damage text di posisi 3D
     * @param {THREE.Vector3} worldPosition - Posisi 3D (atas kepala musuh)
     * @param {number} damage - Nilai damage
     * @param {boolean} isCrit - Critical hit?
     */
    spawn(worldPosition, damage, isCrit = false) {
        if (!this.camera) return;

        const el = this.pool.pop();
        if (!el) {
            // Pool habis, recycle yang paling tua
            const oldest = this.activeTexts.shift();
            if (oldest) {
                oldest.el.style.opacity = '0';
                this.pool.push(oldest.el);
            }
            return;
        }

        const dmgText = Math.round(damage).toLocaleString();

        if (isCrit) {
            // === SB2 CRITICAL = BIRU CERAH ===
            el.textContent = dmgText;
            el.style.color = '#55AAFF'; // SB2 blue crit
            el.style.fontSize = '26px';
            el.style.filter = 'drop-shadow(0 0 5px rgba(85, 170, 255, 0.9))';
        } else {
            // === SB2 NORMAL = MERAH ===
            el.textContent = dmgText;
            el.style.color = '#FF4444'; // SB2 red normal
            el.style.fontSize = '18px';
            el.style.filter = 'none';
        }

        // Proyeksi 3D → 2D
        const screenPos = this.projectToScreen(worldPosition);
        if (!screenPos) {
            this.pool.push(el);
            return;
        }

        // Sedikit offset horizontal acak (agar tidak tumpang tindih)
        const offsetX = (Math.random() - 0.5) * 35;

        // Gunakan transform alih-alih left/top untuk performa
        el.style.transform = `translate(${screenPos.x + offsetX}px, ${screenPos.y}px) translate(-50%, -50%)`;
        el.style.opacity = '1';

        this.activeTexts.push({
            el,
            startTime: performance.now(),
            startX: screenPos.x + offsetX,
            startY: screenPos.y,
            isCrit
        });
    }

    projectToScreen(worldPos) {
        const vector = worldPos.clone().project(this.camera);
        if (vector.z > 1) return null; // Di belakang kamera
        return {
            x: (vector.x * 0.5 + 0.5) * window.innerWidth,
            y: (vector.y * -0.5 + 0.5) * window.innerHeight
        };
    }

    update() {
        const now = performance.now();

        for (let i = this.activeTexts.length - 1; i >= 0; i--) {
            const item = this.activeTexts[i];
            const elapsed = (now - item.startTime) / 1000;
            const progress = elapsed / FLOAT_DURATION;

            if (progress >= 1) {
                item.el.style.opacity = '0';
                this.pool.push(item.el);
                this.activeTexts.splice(i, 1);
                continue;
            }

            // Float naik + fade out
            const yOffset = elapsed * FLOAT_SPEED;
            const opacity = 1 - progress; // Linear fade (SB2 style)
            const scale = item.isCrit
                ? 1.0 + Math.sin(progress * Math.PI) * 0.25  // Crit: sedikit bounce
                : 1.0; // Normal: ukuran tetap

            item.el.style.opacity = `${opacity}`;
            item.el.style.transform = `translate(${item.startX}px, ${item.startY - yOffset}px) translate(-50%, -50%) scale(${scale})`;
        }
    }
}
