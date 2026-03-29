/**
 * =============================================================
 * HUD MANAGER — 100% Sesuai Swordburst 2
 * =============================================================
 */
export class HUD {
    constructor(player) {
        this.player = player;
        this.stats  = player.stats;

        // Cache DOM Elements (Desktop & Mobile sets)
        this.healthBars      = document.querySelectorAll('.health-bar');
        this.healthValues    = document.querySelectorAll('[id^="health-value"]');
        this.staminaBars     = document.querySelectorAll('.stamina-bar');
        this.staminaValues   = document.querySelectorAll('[id^="stamina-value"]');
        this.xpBars          = document.querySelectorAll('.xp-bar');
        this.xpValues        = document.querySelectorAll('[id^="xp-value"]');
        
        this.levelValueTxts  = document.querySelectorAll('[id^="level-value"]');
        this.velValueTxt     = document.getElementById('vel-value');
        this.weaponNameTxts  = document.querySelectorAll('[id^="weapon-name"]');

        // Target HUD
        this.targetHud      = document.getElementById('target-hud');
        this.targetRank     = document.getElementById('target-rank');
        this.targetName     = document.getElementById('target-name');
        this.targetLevel    = document.getElementById('target-level');
        this.targetHpBar    = document.getElementById('target-hp-bar');
        this.targetHpValue  = document.getElementById('target-hp-value');

        // Minimap
        this.minimapMarker = document.querySelector('.minimap-player-marker');
        this.minimapLabel = document.querySelector('.minimap-label');

        // Buffs
        this.playerBuffs = document.querySelector('.player-buffs');

        // Chat
        this.chatMessagesGroup = document.querySelector('.chat-messages');
        this.chatInput = document.querySelector('.chat-input-box input');
        
        this._initChatInput();

        this.combat = null;
        this.targetVisible = false;

        // Caching
        this._lastHpPct = null;
        this._lastHpText = null;
        this._lastStPct = null;
        this._lastStText = null;
        this._lastXpPct = null;
        this._lastXpText = null;
        this._lastLvl = null;
        this._lastVel = null;
        this._lastWpnTxt = null;

        this.burstIndicator = this._createBurstIndicator();

        window.addEventListener('target_cleared', () => this.hideTargetHud());
        window.addEventListener('level_up', (e) => this._showLevelUpEffect(e.detail.level));
        window.addEventListener('crystals_updated', (e) => this._onCrystalsUpdated(e.detail.crystals));
        window.addEventListener('chat_message', (e) => this.addChatMessage(e.detail.sender, e.detail.text, e.detail.isSystem));
        
        window.addEventListener('map_loaded', (e) => {
            const mapNames = {
                'Arcadia': 'ARCADIA (SAFE ZONE)',
                'VirhstWoodlands': 'VIRHST WOODLANDS',
                'KoboldQuarters': 'KOBOLD QUARTERS'
            };
            const mapName = mapNames[e.detail.floorId] || e.detail.floorId.toUpperCase();
            if (this.minimapLabel) this.minimapLabel.innerText = mapName;
            this.addChatMessage('System', `Entered new area: ${mapName}`, true);
        });

        // Initialization styles
        this.healthBars.forEach(bar => {
            bar.style.background = 'linear-gradient(90deg, #A93226 0%, #E74C3C 100%)';
        });

        console.log('[DEBUG] HUD (Dual UI Support) diinisialisasi dengan fungsi penuh');
    }

    _initChatInput() {
        if (!this.chatInput) return;
        
        window.addEventListener('keydown', (e) => {
            if (e.key === '/') {
                e.preventDefault();
                if (document.pointerLockElement) document.exitPointerLock();
                this.chatInput.disabled = false;
                this.chatInput.focus();
            }
        });
        
        this.chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                if (this.chatInput.value.trim().length > 0) {
                    this.addChatMessage('YOU', this.chatInput.value, false);
                }
                this.chatInput.value = '';
                this.chatInput.blur();
                this.chatInput.disabled = true;
            }
        });
    }

    addChatMessage(sender, text, isSystem = false) {
        if (!this.chatMessagesGroup) return;
        const msgEl = document.createElement('div');
        msgEl.className = 'chat-msg';
        
        if (isSystem) {
            msgEl.innerHTML = `<span class="chat-system">[System]:</span> ${text}`;
        } else {
            msgEl.innerHTML = `<span style="font-weight:700; color:#3498DB">[${sender}]:</span> <span>${text}</span>`;
        }
        
        this.chatMessagesGroup.appendChild(msgEl);
        // Autoscroll
        this.chatMessagesGroup.scrollTop = this.chatMessagesGroup.scrollHeight;
    }

    _createBurstIndicator() {
        const el = document.createElement('div');
        el.id = 'burst-indicator';
        el.style.cssText = `
            position: fixed;
            bottom: 98px;
            left: 50%;
            transform: translateX(-50%);
            pointer-events: none;
            z-index: 300;
            display: none;
            align-items: center;
            gap: 6px;
            font-family: 'Outfit', sans-serif;
            font-size: 12px;
            font-weight: 700;
            letter-spacing: 1.5px;
            text-transform: uppercase;
            text-shadow: 1px 1px 3px black;
            color: #FFD700;
        `;
        el.innerHTML = `<span id="burst-icon">⚡</span><span id="burst-text">BURST +0.5/s</span>`;
        document.body.appendChild(el);
        return el;
    }

    updateBurstIndicator(phase) {
        if (!this.burstIndicator) return;
        const text = document.getElementById('burst-text');
        const icon = document.getElementById('burst-icon');
        if (phase === 0) {
            this.burstIndicator.style.display = 'none';
        } else if (phase === 1) {
            this.burstIndicator.style.display = 'flex';
            this.burstIndicator.style.color = '#FFD700';
            if(text) text.textContent = 'BURST +0.5/s ';
            if(icon) icon.textContent = '⚡';
        } else if (phase === 2) {
            this.burstIndicator.style.display = 'flex';
            this.burstIndicator.style.color = '#FF6B35';
            if(text) text.textContent = 'MAX BURST +1.3/s ';
            if(icon) icon.textContent = '⚡⚡';
        }
    }

    update() {
        if (!this.stats) return;

        // HP
        const hpPct = Math.max(0, (this.stats.currentHP / this.stats.maxHP) * 100);
        const hpText = `${Math.ceil(this.stats.currentHP)} / ${this.stats.maxHP}`;
        if (this._lastHpPct !== hpPct) {
            this.healthBars.forEach(bar => bar.style.width = `${hpPct}%`);
            this._lastHpPct = hpPct;
        }
        if (this._lastHpText !== hpText) {
            this.healthValues.forEach(txt => txt.innerText = hpText);
            this._lastHpText = hpText;
        }

        // STAMINA
        const stPct = Math.max(0, (this.stats.currentStamina / this.stats.maxStamina) * 100);
        const stText = `${Math.floor(this.stats.currentStamina)} / ${this.stats.maxStamina}`;
        if (this._lastStPct !== stPct) {
            this.staminaBars.forEach(bar => bar.style.width = `${stPct}%`);
            this._lastStPct = stPct;
        }
        if (this._lastStText !== stText) {
            this.staminaValues.forEach(txt => txt.innerText = stText);
            this._lastStText = stText;
        }

        // XP
        const xpPct = this.stats.targetXP > 0 ? ((this.stats.currentXP / this.stats.targetXP) * 100) : 0;
        const xpText = `${Math.floor(this.stats.currentXP)} / ${this.stats.targetXP} XP`;
        if (this._lastXpPct !== xpPct) {
            this.xpBars.forEach(bar => bar.style.width = `${xpPct}%`);
            this._lastXpPct = xpPct;
        }
        if (this._lastXpText !== xpText) {
            this.xpValues.forEach(txt => txt.innerText = xpText);
            this._lastXpText = xpText;
        }

        // LEVEL & VEL
        if (this._lastLvl !== this.stats.currentLevel) {
            this.levelValueTxts.forEach(txt => txt.innerText = this.stats.currentLevel);
            this._lastLvl = this.stats.currentLevel;
        }
        if (this._lastVel !== this.stats.vel) {
            if (this.velValueTxt) this.velValueTxt.innerText = this.stats.vel.toLocaleString();
            this._lastVel = this.stats.vel;
        }

        // WEAPON NAME
        const weaponR = this.player.weaponRight;
        const weaponL = this.player.weaponLeft;
        const activeWeapon = weaponR || weaponL;
        if (activeWeapon?.weaponData) {
            const upg = activeWeapon.weaponData.upgradeLevel || 0;
            const upgSuffix = upg > 0 ? ` +${upg}` : '';
            let newWpnTxt = '';

            if (weaponR && weaponL) {
                const rUpg = weaponR.weaponData.upgradeLevel || 0;
                const lUpg = weaponL.weaponData.upgradeLevel || 0;
                newWpnTxt = `${weaponR.weaponData.name}${rUpg > 0 ? '+'+rUpg : ''} + ${weaponL.weaponData.name}${lUpg > 0 ? '+'+lUpg : ''}`;
            } else {
                newWpnTxt = `${activeWeapon.weaponData.name}${upgSuffix}`;
            }

            if (this._lastWpnTxt !== newWpnTxt) {
                this.weaponNameTxts.forEach(txt => {
                    txt.innerText = newWpnTxt;
                    txt.style.color = activeWeapon.weaponData.color || '#FFFFFF';
                });
                this._lastWpnTxt = newWpnTxt;
            }
        }

        // TARGET
        if (this.combat?.currentTarget?.alive) {
            const info = this.combat.getTargetInfo();
            if (info) this._updateTargetHud(info);
        }

        // BURST
        if (this.combat?.burstMode) {
            this.updateBurstIndicator(this.combat.burstMode.phase);
        }

        // MINIMAP ROTATION
        if (this.minimapMarker && this.player) {
            const rotY = this.player.rotation.y;
            this.minimapMarker.style.transform = `translate(-50%, -50%) rotate(${rotY}rad)`;
        }

        // PLAYER BUFFS STATUS
        if (this.playerBuffs && this.stats) {
            this.playerBuffs.innerHTML = '';
            if (this.stats.isBlocking) {
                this.playerBuffs.innerHTML += `<div class="buff-icon" title="Blocking" style="border-color:#3498DB; color:#3498DB; box-shadow:0 0 5px rgba(52,152,219,0.5)">🛡️</div>`;
            }
            if (this.combat?.burstMode?.phase > 0) {
                this.playerBuffs.innerHTML += `<div class="buff-icon" title="Burst Active" style="border-color:#FFD700; color:#FFD700; box-shadow:0 0 5px rgba(255,215,0,0.5)">⚡</div>`;
            }
            if (this.stats.currentStamina < this.stats.maxStamina) {
                this.playerBuffs.innerHTML += `<div class="buff-icon" title="Regenerating">🔄</div>`;
            }
        }
    }

    _updateTargetHud(info) {
        if (!this.targetHud) return;
        const infoEl = this.targetHud.querySelector('.target-info');
        if (!this.targetVisible) {
            this.targetHud.style.display = 'flex';
            this.targetVisible = true;
            if(infoEl) infoEl.style.animation = 'targetPop 0.3s cubic-bezier(0.18, 0.89, 0.32, 1.28)';
        }
        
        const isBoss = info.name.toLowerCase().includes('king') || info.maxHP > 1000;
        
        if (this.targetRank) {
            this.targetRank.innerText = isBoss ? '💀' : '⚔️';
            this.targetRank.style.filter = isBoss ? 'drop-shadow(0 0 5px red)' : 'none';
        }

        if (this.targetName) {
            this.targetName.innerText = info.name;
            this.targetName.style.color = isBoss ? '#E74C3C' : '#FFF';
        }
        if (this.targetLevel) this.targetLevel.innerText = `[Lv. ${info.level}]`;
        const hpPct = (info.currentHP / info.maxHP) * 100;
        if (this.targetHpBar) {
            this.targetHpBar.style.width = `${Math.max(0, hpPct)}%`;
            this.targetHpBar.style.background = isBoss ? 'linear-gradient(90deg, #F1C40F, #E74C3C)' : '#E74C3C';
        }
        if (this.targetHpValue) this.targetHpValue.innerText = `${Math.ceil(info.currentHP)} / ${Math.ceil(info.maxHP)}`;

        // TARGET BUFFS
        const targetStatusBar = this.targetHud.querySelector('.target-status-bar');
        if (targetStatusBar) {
            targetStatusBar.innerHTML = '';
            // SB2 Boss Enrage gimmick
            if (isBoss) {
                targetStatusBar.innerHTML = `<div class="buff-icon" title="Boss Armor" style="border-color:#E74C3C; font-size:10px;">🔥</div>`;
                if (info.currentHP < info.maxHP * 0.3) {
                     targetStatusBar.innerHTML += `<div class="buff-icon" title="Enraged" style="border-color:#8e44ad; font-size:10px;">💢</div>`;
                }
            }
        }
    }

    hideTargetHud() {
        if (this.targetHud) this.targetHud.style.display = 'none';
        this.targetVisible = false;
    }

    _showLevelUpEffect(newLevel) {
        const badges = document.querySelectorAll('.level-badge');
        badges.forEach(badge => {
            badge.style.borderColor  = '#F1C40F';
            badge.style.boxShadow    = '0 0 25px rgba(241,196,15,0.8)';
            setTimeout(() => {
                badge.style.borderColor = 'rgba(255,255,255,0.2)';
                badge.style.boxShadow   = 'none';
            }, 1800);
        });

        const lvTxt = document.createElement('div');
        lvTxt.style.cssText = `
            position: fixed; top: 35%; left: 50%; transform: translate(-50%, -50%);
            font-family: 'Outfit',sans-serif; font-size: 32px; font-weight: 900;
            color: #FFD700; text-shadow: 0 0 20px rgba(255,215,0,0.9), 2px 2px 4px black;
            pointer-events: none; z-index: 9999;
            animation: levelUpFade 2.5s ease-out forwards;
        `;
        lvTxt.textContent = `✨ LEVEL UP! ${newLevel} ✨`;
        document.body.appendChild(lvTxt);

        if (!document.getElementById('levelup-style')) {
            const style = document.createElement('style');
            style.id = 'levelup-style';
            style.textContent = `@keyframes levelUpFade { 0% { opacity:1; } 100% { opacity:0; transform:translate(-50%,-80%); } }`;
            document.head.appendChild(style);
        }
        setTimeout(() => lvTxt.remove(), 2500);
    }

    _onCrystalsUpdated(crystals) {
        const els = document.querySelectorAll('[id^="crystal-display"]');
        els.forEach(el => {
            el.innerHTML = `
                <span style="color:#AEAEAE">◆${crystals.common}</span>
                <span style="color:#2BAA44">◆${crystals.uncommon}</span>
                <span style="color:#117CAE">◆${crystals.rare}</span>
                <span style="color:#FFA500">◆${crystals.legendary}</span>
            `;
        });
    }
}
