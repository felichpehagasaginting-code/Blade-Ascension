/**
 * UI Skill Hotbar — Menghubungkan keyboard 1-5 ke skill slots
 * Termasuk cooldown radial overlay dan tooltip
 */
export class SkillHotbar {
    constructor(playerSkills, input) {
        this.playerSkills = playerSkills;
        this.input = input;

        // Cache DOM slot references
        this.slots = document.querySelectorAll('.hotkey-slot');

        // Buat cooldown overlay dan icon untuk setiap slot
        this.slots.forEach((slot, index) => {
            // Skill icon text
            const iconEl = document.createElement('div');
            iconEl.className = 'skill-icon';
            iconEl.style.cssText = `
                font-size: 20px; 
                text-align: center;
                pointer-events: none;
            `;
            slot.appendChild(iconEl);

            // Cooldown overlay (radial sweep effect)
            const cdOverlay = document.createElement('div');
            cdOverlay.className = 'cd-overlay';
            cdOverlay.style.cssText = `
                position: absolute;
                top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0, 0, 0, 0.7);
                pointer-events: none;
                opacity: 0;
                display: flex;
                justify-content: center;
                align-items: center;
                font-size: 14px;
                font-weight: bold;
                color: white;
                text-shadow: 1px 1px 2px black;
            `;
            slot.appendChild(cdOverlay);

            // Lock overlay (untuk skill yang belum unlock)
            const lockOverlay = document.createElement('div');
            lockOverlay.className = 'lock-overlay';
            lockOverlay.style.cssText = `
                position: absolute;
                top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0, 0, 0, 0.8);
                pointer-events: none;
                display: none;
                justify-content: center;
                align-items: center;
                font-size: 16px;
            `;
            lockOverlay.textContent = '🔒';
            slot.appendChild(lockOverlay);

            // Tooltip (muncul saat hover)
            const tooltip = document.createElement('div');
            tooltip.className = 'skill-tooltip';
            tooltip.style.cssText = `
                position: absolute;
                bottom: 60px;
                left: 50%;
                transform: translateX(-50%) skewX(10deg);
                background: rgba(0, 0, 0, 0.95);
                border: 1px solid rgba(255, 255, 255, 0.2);
                color: white;
                padding: 8px 12px;
                font-size: 11px;
                white-space: nowrap;
                pointer-events: none;
                display: none;
                z-index: 100;
                font-family: 'Outfit', sans-serif;
            `;
            slot.appendChild(tooltip);

            // Hover events untuk tooltip
            slot.addEventListener('mouseenter', () => {
                tooltip.style.display = 'block';
            });
            slot.addEventListener('mouseleave', () => {
                tooltip.style.display = 'none';
            });
        });

        // Keyboard binding untuk slot 1-5
        window.addEventListener('keydown', (e) => {
            const key = e.code;
            let slotIndex = -1;

            if (key === 'Digit1') slotIndex = 0;
            else if (key === 'Digit2') slotIndex = 1;
            else if (key === 'Digit3') slotIndex = 2;
            else if (key === 'Digit4') slotIndex = 3;
            else if (key === 'Digit5') slotIndex = 4;

            if (slotIndex >= 0) {
                const result = this.playerSkills.activateSkill(slotIndex);
                if (result) {
                    // Flash animation pada slot saat skill aktif
                    this.flashSlot(slotIndex);
                }
            }
        });

        // Listen for skill activation events (untuk visual feedback)
        window.addEventListener('skill_activated', (e) => {
            const { slotIndex } = e.detail;
            this.flashSlot(slotIndex);
        });

        console.log('[DEBUG] SkillHotbar UI dihubungkan ke keyboard 1-5');
    }

    /**
     * Flash animation saat skill diaktifkan
     * @param {number} index - Slot index
     */
    flashSlot(index) {
        const slot = this.slots[index];
        if (!slot) return;

        slot.style.borderColor = '#F1C40F';
        slot.style.boxShadow = '0 0 20px rgba(241, 196, 15, 0.6)';
        
        setTimeout(() => {
            slot.style.borderColor = 'rgba(255, 255, 255, 0.15)';
            slot.style.boxShadow = 'none';
        }, 300);
    }

    /**
     * Update visual hotbar setiap frame (cooldown, icons, dll)
     */
    update() {
        const hotbarInfo = this.playerSkills.getHotbarInfo();

        hotbarInfo.forEach((info, index) => {
            const slot = this.slots[index];
            if (!slot) return;

            const iconEl = slot.querySelector('.skill-icon');
            const cdOverlay = slot.querySelector('.cd-overlay');
            const lockOverlay = slot.querySelector('.lock-overlay');
            const tooltip = slot.querySelector('.skill-tooltip');

            if (!info.skill) {
                // Slot kosong
                if (iconEl) iconEl.textContent = '';
                if (cdOverlay) cdOverlay.style.opacity = '0';
                if (lockOverlay) lockOverlay.style.display = 'none';
                if (tooltip) tooltip.textContent = 'Empty Slot';
                return;
            }

            const skill = info.skill;

            // Update icon
            if (iconEl) iconEl.textContent = skill.icon || '';

            // Update tooltip
            if (tooltip) {
                tooltip.innerHTML = `
                    <strong style="color: #F1C40F;">${skill.name}</strong><br>
                    ${skill.description}<br>
                    <span style="color: #3498DB;">Stamina: ${skill.staminaCost}%</span> | 
                    <span style="color: #E67E22;">CD: ${skill.cooldown}s</span>
                `;
            }

            // Update lock state
            if (info.locked) {
                if (lockOverlay) lockOverlay.style.display = 'flex';
                if (cdOverlay) cdOverlay.style.opacity = '0';
                return;
            } else {
                if (lockOverlay) lockOverlay.style.display = 'none';
            }

            // Update cooldown overlay
            if (info.cooldownRemaining > 0) {
                const cdPercent = info.cooldownRemaining / info.cooldownTotal;
                if (cdOverlay) {
                    cdOverlay.style.opacity = '1';
                    // Gunakan gradient clip sebagai visual cooldown sweep
                    cdOverlay.style.background = `linear-gradient(to top, 
                        rgba(0,0,0,0.7) ${cdPercent * 100}%, 
                        transparent ${cdPercent * 100}%)`;
                    cdOverlay.textContent = info.cooldownRemaining.toFixed(1);
                }
            } else {
                if (cdOverlay) {
                    cdOverlay.style.opacity = '0';
                    cdOverlay.textContent = '';
                }
            }
        });
    }
}
