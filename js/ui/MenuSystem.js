import { dataLoader } from '../core/DataLoader.js';
import { audioManager } from '../core/AudioManager.js';

/**
 * Sistem Menu untuk Main Menu dan In-Game Tabbed Menu (SB2 Style)
 */
export class MenuSystem {
    constructor(player) {
        this.player = player;
        this.mainMenu = document.getElementById('main-menu');
        this.gameMenu = document.getElementById('game-menu');
        this.uiLayer = document.getElementById('ui-layer');
        this.playBtn = document.getElementById('play-btn');
        
        this.isMenuOpen = false;
        this.isGameStarted = false;
        this.currentTab = 'inventory';

        // Referensi ke UpgradeSystem (di-inject dari main.js)
        this.upgradeSystem = null;

        // Modal Elements
        this.modalOverlay = document.getElementById('item-modal-overlay');
        this.modalIcon = document.getElementById('modal-icon');
        this.modalTitle = document.getElementById('modal-title');
        this.modalCategory = document.getElementById('modal-category');
        this.modalReq = document.getElementById('modal-req');
        this.modalDmg = document.getElementById('modal-dmg');
        this.modalCrit = document.getElementById('modal-crit');
        this.modalAttr = document.getElementById('modal-attr');
        this.modalEquipBtn = document.getElementById('modal-equip-btn');
        this.modalEquipLeftBtn = document.getElementById('modal-equip-left-btn');
        this.modalCloseBtn = document.getElementById('modal-close-btn');

        this.init();
    }

    init() {
        // Play Button Click
        this.playBtn.addEventListener('click', () => {
            audioManager.playSynth('click');
            this.startGame();
        });

        // Tab Switching
        const tabs = document.querySelectorAll('.tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                audioManager.playSynth('click');
                const targetId = tab.getAttribute('data-tab');
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                this.currentTab = targetId;
                if (this.currentTab === 'inventory') {
                    this.renderWeaponInventory();
                } else if (this.currentTab === 'store') {
                    this.renderStore();
                } else if (this.currentTab === 'travel') {
                    this.renderTravelMenu();
                } else {
                    const inventoryContent = document.querySelector('.inventory-grid');
                    if(inventoryContent) inventoryContent.innerHTML = `<div style="color:white; grid-column:span 6; text-align:center;">Tab ${targetId.toUpperCase()} Under Construction</div>`;
                }
            });
        });

        // Dengarkan Drop Loot Masuk
        window.addEventListener('item_looted', (e) => {
            const weaponData = e.detail.weaponData;
            this.player.inventory.push(weaponData);
            audioManager.playSynth('pickup');
            // Tambahkan sedikit Vel saat looting
            this.player.stats.vel += weaponData.level * 10;
        });

        // Keyboard listener for Menu (M)
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyM' && this.isGameStarted) {
                this.toggleGameMenu();
            }
            if (e.code === 'Escape' && this.isMenuOpen) {
                this.toggleGameMenu();
            }
        });

        // Mobile Menu Button Listener
        const mobileMenuBtn = document.getElementById('btn-menu');
        if (mobileMenuBtn) {
            mobileMenuBtn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                audioManager.playSynth('click');
                this.toggleGameMenu();
            });
        }

        // Global Event for Side Menu UI Buttons
        window.addEventListener('toggle_menu', (e) => {
            const targetTabId = e.detail;
            if (!this.isMenuOpen) {
                this.toggleGameMenu();
            }
            const tabs = document.querySelectorAll('.tab');
            tabs.forEach(tab => {
                if (tab.getAttribute('data-tab') === targetTabId) tab.click();
            });
        });
    }

    startGame() {
        this.isGameStarted = true;
        this.mainMenu.style.display = 'none';
        this.uiLayer.style.display = 'block';
        
        // Dispatch event so Game components know it started
        window.dispatchEvent(new CustomEvent('game_started'));
    }

    toggleGameMenu() {
        this.isMenuOpen = !this.isMenuOpen;
        this.gameMenu.style.display = this.isMenuOpen ? 'flex' : 'none';
        
        if (this.isMenuOpen) {
            document.exitPointerLock();
            if (this.currentTab === 'inventory') this.renderWeaponInventory();
            else if (this.currentTab === 'store') this.renderStore();
            else if (this.currentTab === 'travel') this.renderTravelMenu();
        } else {
            this.modalOverlay.style.display = 'none';
        }
    }

    openItemModal(weapon, isStoreItem) {
        this.modalOverlay.style.display = 'flex';

        const upg = weapon.upgradeLevel || 0;
        const upgSuffix = upg > 0 ? ` +${upg}` : '';
        
        // Render SVG Icon untuk Modal
        const iconSvg = this._getWeaponIconSvg(weapon.type, weapon.color, 80);
        this.modalIcon.innerHTML = iconSvg;
        this.modalIcon.style.background = `radial-gradient(circle, ${weapon.color}55 0%, transparent 70%)`;
        
        this.modalTitle.innerText = weapon.name + upgSuffix;
        this.modalCategory.innerText = weapon.type;
        this.modalReq.innerText = `[Lv. ${weapon.level}] ${weapon.rarity}`;
        this.modalReq.style.color = weapon.color;
        
        this.modalDmg.innerText    = weapon.damage;
        this.modalCrit.innerText   = `${weapon.critChance}%`;
        this.modalAttr.innerText   = weapon.attribute || 'None';

        // Remove old event listeners by cloning
        const newBtnR = this.modalEquipBtn.cloneNode(true);
        this.modalEquipBtn.parentNode.replaceChild(newBtnR, this.modalEquipBtn);
        this.modalEquipBtn = newBtnR;

        const newBtnL = this.modalEquipLeftBtn.cloneNode(true);
        this.modalEquipLeftBtn.parentNode.replaceChild(newBtnL, this.modalEquipLeftBtn);
        this.modalEquipLeftBtn = newBtnL;

        // === DISMANTLE BUTTON (SB2: selalu ada di inventory modal) ===
        let dismantleBtn = document.getElementById('modal-dismantle-btn');
        if (!dismantleBtn) {
            dismantleBtn = document.createElement('button');
            dismantleBtn.id = 'modal-dismantle-btn';
            dismantleBtn.style.cssText = `
                padding: 8px 16px;
                background: transparent;
                border: 1px solid #E74C3C;
                color: #E74C3C;
                font-family: 'Outfit', sans-serif;
                font-size: 11px;
                font-weight: 700;
                letter-spacing: 1px;
                text-transform: uppercase;
                cursor: pointer;
                border-radius: 3px;
                transition: all 0.2s;
            `;
            dismantleBtn.onmouseenter = () => { dismantleBtn.style.background = '#E74C3C'; dismantleBtn.style.color = '#FFF'; };
            dismantleBtn.onmouseleave = () => { dismantleBtn.style.background = 'transparent'; dismantleBtn.style.color = '#E74C3C'; };
            // Tambah setelah equip buttons
            this.modalEquipBtn.parentNode.appendChild(dismantleBtn);
        }

        if (isStoreItem) {
            this.modalEquipLeftBtn.style.display = 'none';
            dismantleBtn.style.display = 'none';

            const price = weapon.level * 150;
            this.modalEquipBtn.innerText = `BUY (V ${price.toLocaleString()})`;
            this.modalEquipBtn.onclick = () => {
                if (this.player.stats.vel >= price) {
                    this.player.stats.vel -= price;
                    this.player.inventory.push({ ...weapon }); // Clone agar tidak shared
                    this.modalOverlay.style.display = 'none';
                    if (this.currentTab === 'store') this.renderStore();
                    console.log(`[SHOP] Bought ${weapon.name} for V${price}`);
                } else {
                    alert(`Vel tidak cukup! Butuh V${price.toLocaleString()}`);
                }
            };
        } else {
            // Inventory item
            this.modalEquipLeftBtn.style.display = 'block';
            dismantleBtn.style.display = 'inline-block';

            // Cegah dismantle senjata yang sedang equipped
            const isEquipped = (
                this.player.weaponRight?.weaponData?.id === weapon.id ||
                this.player.weaponLeft?.weaponData?.id  === weapon.id
            );
            dismantleBtn.textContent = isEquipped ? '⛔ EQUIPPED' : 'DISMANTLE';
            dismantleBtn.style.borderColor = isEquipped ? '#888' : '#E74C3C';
            dismantleBtn.style.color       = isEquipped ? '#888' : '#E74C3C';

            dismantleBtn.onclick = () => {
                if (isEquipped) return;
                if (!this.upgradeSystem) {
                    alert('Upgrade System belum aktif');
                    return;
                }
                const result = this.upgradeSystem.dismantle(weapon);
                alert(result);
                this.modalOverlay.style.display = 'none';
                this.renderWeaponInventory();
            };

            this.modalEquipBtn.innerText = 'EQUIP RIGHT';
            this.modalEquipBtn.onclick = () => {
                this.player.equipWeapon(weapon.id, false);
                this.modalOverlay.style.display = 'none';
                this.toggleGameMenu();
            };

            this.modalEquipLeftBtn.onclick = () => {
                this.player.equipWeapon(weapon.id, true);
                this.modalOverlay.style.display = 'none';
                this.toggleGameMenu();
            };
        }

        this.modalCloseBtn.onclick = () => {
            this.modalOverlay.style.display = 'none';
        };
    }

    renderWeaponInventory() {
        const inventoryContent = document.querySelector('.inventory-grid');
        if (!inventoryContent) return;

        inventoryContent.innerHTML = ''; // Clear previous

        // Ambil ID yang sedang terpasang
        const rightId = this.player.weaponRight?.weaponData.id;
        const leftId = this.player.weaponLeft?.weaponData.id;

        this.player.inventory.forEach((weapon, index) => {
            const item = document.createElement('div');
            item.className = 'inventory-item';
            item.style.borderColor = weapon.color;

            let equippedTag = '';
            if (weapon.id === rightId) {
                equippedTag = '<div class="item-equipped-tag" style="background:#E67E22;">R</div>';
            } else if (weapon.id === leftId) {
                equippedTag = '<div class="item-equipped-tag" style="background:#3498DB;">L</div>';
            }

            // Tampilkan upgrade suffix (SB2: +X)
            const upg = weapon.upgradeLevel || 0;
            const upgLabel = upg > 0 ? `<div style="position:absolute;top:-14px;left:50%;transform:translateX(-50%);font-size:10px;color:#FFD700;font-weight:900;white-space:nowrap;">+${upg}</div>` : '';

            // Render SVG Icon untuk Grid
            const iconSvg = this._getWeaponIconSvg(weapon.type, '#FFF', 45); // Icon putih di atas bg berwarna

            item.innerHTML = `
                ${equippedTag}
                ${upgLabel}
                <div class="item-icon" style="background: radial-gradient(circle, ${weapon.color}99 0%, ${weapon.color}33 100%); display:flex; align-items:center; justify-content:center; box-shadow: inset 0 0 10px rgba(0,0,0,0.5);">
                    ${iconSvg}
                </div>
                <div class="item-level" style="background:rgba(0,0,0,0.7); width:100%; text-align:center; font-size:9px;">Lv. ${weapon.level}</div>
            `;

            item.addEventListener('click', () => {
                this.openItemModal(weapon, false);
            });

            inventoryContent.appendChild(item);
        });
    }

    renderStore() {
        const inventoryContent = document.querySelector('.inventory-grid');
        if (!inventoryContent) return;

        inventoryContent.innerHTML = ''; 

        dataLoader.weapons.forEach(weapon => {
            const item = document.createElement('div');
            item.className = 'inventory-item';
            item.style.borderColor = weapon.color;
            
            // Harga buatan (scaled with level)
            const price = weapon.level * 150;
            const iconSvg = this._getWeaponIconSvg(weapon.type, weapon.color, 45);
            
            item.innerHTML = `
                <div class="item-icon" style="background: radial-gradient(circle, ${weapon.color}33 0%, transparent 70%); display:flex; align-items:center; justify-content:center;">
                    ${iconSvg}
                </div>
                <div class="item-level">Lv. ${weapon.level}</div>
                <div style="position:absolute; top:-15px; font-size:10px; color:#F1C40F; width:100%; text-align:center; white-space:nowrap; background:rgba(0,0,0,0.5)">V ${price}</div>
            `;

            item.addEventListener('click', () => {
                this.openItemModal(weapon, true);
            });

            inventoryContent.appendChild(item);
        });
    }

    renderTravelMenu() {
        const contentArea = document.querySelector('.inventory-grid');
        if (!contentArea) return;

        contentArea.innerHTML = '';
        contentArea.style.display = 'grid';
        contentArea.style.gridTemplateColumns = 'repeat(auto-fill, minmax(140px, 1fr))';
        contentArea.style.gap = '15px';
        contentArea.style.padding = '10px';

        const floors = [
            { id: 'Arcadia', name: 'Floor 1B: Arcadia', status: 'Available', color: '#3498DB' },
            { id: 'VirhstWoodlands', name: 'Floor 1A: Virhst', status: 'Available', color: '#2ECC71' },
            { id: 'KoboldQuarters', name: 'Dungeon: Kobold Quarters', status: 'Boss Room', color: '#E74C3C' },
            { id: 'f2', name: 'Floor 2: Redveil', status: 'Coming Soon', color: '#E74C3C' },
            { id: 'f3', name: 'Floor 3: Avalanche', status: 'Coming Soon', color: '#ECF0F1' },
            { id: 'f4', name: 'Floor 4: Hidden', status: 'Coming Soon', color: '#273c75' },
            { id: 'f5', name: 'Floor 5: Desolate', status: 'Coming Soon', color: '#f1c40f' },
            { id: 'f6', name: 'Floor 6: Helmfirth', status: 'Coming Soon', color: '#95afc0' },
            { id: 'f7', name: 'Floor 7: Entoloma', status: 'Coming Soon', color: '#6ab04c' },
            { id: 'f8', name: 'Floor 8: Plateau', status: 'Coming Soon', color: '#badc58' },
            { id: 'f9', name: 'Floor 9: Va\' Rok', status: 'Coming Soon', color: '#eb4d4b' },
            { id: 'f10', name: 'Floor 10: Transylvania', status: 'Coming Soon', color: '#686de0' },
            { id: 'f11', name: 'Floor 11: Hypersiddia', status: 'Coming Soon', color: '#00d2d3' }
        ];

        floors.forEach(floor => {
            const card = document.createElement('div');
            const isSoon = floor.status === 'Coming Soon';
            card.className = 'travel-card';
            card.style.cssText = `
                background: rgba(0,0,0,0.6);
                border: 2px solid ${isSoon ? '#333' : floor.color};
                border-radius: 8px;
                padding: 15px;
                text-align: center;
                cursor: ${isSoon ? 'default' : 'pointer'};
                transition: all 0.2s;
                opacity: ${isSoon ? 0.5 : 1};
                position: relative;
                overflow: hidden;
            `;

            if (!isSoon) {
                card.onmouseenter = () => {
                    card.style.background = floor.color + '33';
                    card.style.transform = 'translateY(-3px)';
                    card.style.boxShadow = `0 5px 15px ${floor.color}44`;
                };
                card.onmouseleave = () => {
                    card.style.background = 'rgba(0,0,0,0.6)';
                    card.style.transform = 'translateY(0)';
                    card.style.boxShadow = 'none';
                };
                card.onclick = () => {
                    this.toggleGameMenu();
                    const ts = document.getElementById('teleport-screen');
                    const tt = document.getElementById('teleport-text');
                    if (ts) {
                        ts.style.display = 'flex';
                        tt.textContent = `TELEPORTING TO ${floor.name.toUpperCase()}...`;
                    }
                    setTimeout(() => {
                        window.dispatchEvent(new CustomEvent('request_teleport', { 
                            detail: { targetFloor: floor.id } 
                        }));

                        if (ts) {
                             tt.textContent = "ARRIVED!";
                             setTimeout(() => ts.style.display = 'none', 1000);
                        }
                    }, 800);
                };
            }

            card.innerHTML = `
                <div style="font-weight:bold; color:${isSoon ? '#888' : '#FFF'}; font-size:13px; margin-bottom:5px;">${floor.name}</div>
                <div style="font-size:10px; color:${isSoon ? '#555' : floor.color}; text-transform:uppercase; letter-spacing:1px;">${floor.status}</div>
            `;

            contentArea.appendChild(card);
        });
    }

    /**
     * Helper untuk generate SVG Icon Pedang secara dinamis
     */
    _getWeaponIconSvg(type, color, size) {
        let path = '';
        // Path SVG sederhana untuk berbagai tipe senjata
        if (type === 'Greatsword') {
            path = '<path d="M12 2L9 5V14L10 15V19L12 22L14 19V15L15 14V5L12 2Z" fill="' + color + '" stroke="white" stroke-width="0.5"/>';
        } else if (type === 'Katana') {
            path = '<path d="M18 2C17 3 10 10 6 15L4 18L5 19L8 17C13 13 20 6 21 5C22 4 20 1 18 2Z" fill="' + color + '" stroke="white" stroke-width="0.5"/>';
        } else if (type === 'Rapier' || type === 'Spear') {
            path = '<path d="M12 2L11 4V16L10 17H14L13 16V4L12 2Z" fill="' + color + '" stroke="white" stroke-width="0.5"/>';
        } else { // Longsword / Default
            path = '<path d="M12 2L10 4V14L8 15V17L12 16L16 17V15L14 14V4L12 2Z" fill="' + color + '" stroke="white" stroke-width="0.5"/>';
        }

        return `
            <svg width="${size}" height="${size}" viewBox="0 0 24 24" style="filter: drop-shadow(0 0 5px ${color});">
                ${path}
            </svg>
        `;
    }
}
