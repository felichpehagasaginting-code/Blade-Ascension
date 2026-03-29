import * as THREE from 'three';
import { Game } from './core/Game.js';
import { Player } from './player/Player.js';
import { PlayerController } from './player/PlayerController.js';
import { PlayerCombat } from './player/PlayerCombat.js';
import { PlayerSkills } from './player/PlayerSkills.js';
import { VFXManager } from './core/VFXManager.js';
import { Enemy } from './enemies/Enemy.js';
import { HUD } from './ui/HUD.js';
import { MenuSystem } from './ui/MenuSystem.js';
import { SkillHotbar } from './ui/SkillHotbar.js';
import { FloatingText } from './ui/FloatingText.js';
import { DebugOverlay } from './ui/DebugOverlay.js';
import { UpgradeSystem } from './systems/UpgradeSystem.js';
import { dataLoader } from './core/DataLoader.js';
import { audioManager } from './core/AudioManager.js';
import { LootItem } from './world/LootItem.js';
import { SPAWN_ZONES } from './world/Floor1Map.js';
import { FloorManager } from './world/FloorManager.js';

/**
 * Entry Point — Blade Ascension
 * Floor 1: Virhst Woodlands & Arcadia (100% SB2 Accurate)
 */
async function init() {
    console.log('[DEBUG] Blade Ascension — Floor 1 SB2-Accurate Map Build');

    await dataLoader.loadAllData();

    const game = new Game();

    // === PLAYER ===
    const player = new Player();
    player.inventory = [];
    game.scene.add(player);

    // === FLOOR MANAGER ===
    const floorManager = new FloorManager(game, player);
    window.gameMapGroup = floorManager.mapGroup;

    // === SYSTEMS ===
    const skills = new PlayerSkills(player);
    player.skills = skills;
    const controller = new PlayerController(player, game.camera, game.input, game.scene);
    const vfx = new VFXManager(game.scene);
    window.gameVFX = vfx;
    const combat = new PlayerCombat(player, game.input, game.scene, vfx);
    const floatingText = new FloatingText();
    floatingText.setCamera(game.camera);
    combat.floatingText = floatingText;
    const upgradeSystem = new UpgradeSystem(player);
    player.upgradeSystem = upgradeSystem;

    game.addUpdatable(controller);
    game.addUpdatable(combat);
    game.addUpdatable({
        update: (dt) => {
            vfx.update(dt);
            floatingText.update();
            skills.update(dt);
        }
    });

    // === CREATOR STATS & INVENTORY (LVL 500 Update) ===
    player.stats.currentLevel = 500;
    player.stats.maxHP = 27600; // 155 + (499 * 55)
    player.stats.currentHP = player.stats.maxHP;
    player.stats.vel = 10000000000;

    if (dataLoader.weapons) {
        player.inventory = [...dataLoader.weapons];
        // Cari legendary tercepat, lalu equip
        const legendary = player.inventory.find(w => w.rarity === 'Legendary');
        if (legendary) player.equipWeapon(legendary.id, false);
    }
    skills.autoAssignSkills();

    // === HUD + MENU ===
    const hud = new HUD(player);
    hud.combat = combat;
    hud.update(); // Panggil paksa update pertama

    const menu = new MenuSystem(player);
    menu.upgradeSystem = upgradeSystem;
    combat.menuSystem = menu; // Inject menu to combat for attack-lock
    controller.menuSystem = menu; // Inject to controller for movement-lock if needed
    const skillHotbar = new SkillHotbar(skills, game.input);
    const debugOverlay = new DebugOverlay(player);

    const enemies = [];

    // Helper untuk mereset dan spawn musuh
    function clearEnemies() {
        enemies.forEach(e => {
            if (e.dispose) e.dispose();
            else e.alive = false;
            game.scene.remove(e);
        });
        enemies.length = 0;
    }

    window.gameEnemies = enemies;

    function spawnFloor1BEnemies() {
        function spawnAt(templateId, x, z) {
            const e = new Enemy(game.scene, player, templateId);
            e.setSpawnPosition(x, 0.1, z);
            game.scene.add(e);
            game.addUpdatable({ update: (dt) => e.update(dt, game.camera) });
            enemies.push(e);
            return e;
        }

        // Frenzy Boar
        SPAWN_ZONES.boarZone.forEach(p => spawnAt('frenzy_boar', p.x, p.z));

        // Hermit Crabs
        SPAWN_ZONES.hermitCrabZone.forEach(p => spawnAt('frenzy_boar', p.x, p.z));

        // Dire Wolf
        spawnAt('dire_wolf', SPAWN_ZONES.wolvesIsland.x, SPAWN_ZONES.wolvesIsland.z);

        // KOBOLD & RAHJIN REMOVED FROM WOODLANDS (Now in Dungeon)
    }

    function spawnDungeonEnemies() {
        function spawnInQuarters(templateId, x, z) {
            const e = new Enemy(game.scene, player, templateId);
            const elevation = (templateId === 'rahjin') ? 33.2 : 29.2;
            e.setSpawnPosition(x, elevation, z); // Elevation dungeon disesuaikan platform
            game.scene.add(e);
            game.addUpdatable({ update: (dt) => e.update(dt, game.camera) });
            enemies.push(e);
            return e;
        }

        // Ruined Kobolds guarding the throne
        SPAWN_ZONES.koboldZone.forEach(p => spawnInQuarters('ruined_kobold', p.x, p.z));

        // Rahjin the Boss
        const rahjin = spawnInQuarters('rahjin', SPAWN_ZONES.rahjin.x, SPAWN_ZONES.rahjin.z);
        console.log(`[DUNGEON] Rahjin spawned at ${SPAWN_ZONES.rahjin.x}, ${SPAWN_ZONES.rahjin.z}`);
    }

    let cachedPortals = [];

    window.addEventListener('level_up', (e) => {
        if (window.gameVFX) window.gameVFX.createLevelUpPillar(player.position);
        audioManager.playSynth('level_up');
    });

    window.addEventListener('map_loaded', (e) => {
        clearEnemies();

        // Reset physics agar tidak 'jatuh' menembus map baru jika sebelumnya sedang jatuh
        if (playerController) playerController.velocityY = 0;

        // Cache portals instead of traversing on every frame
        cachedPortals = [];
        window.gameMapGroup = floorManager.mapGroup;
        if (floorManager && floorManager.mapGroup) {
            floorManager.mapGroup.traverse(child => {
                if (child.userData?.isTeleport) cachedPortals.push(child);
            });
        }
        console.log(`[MAP_LOADED] ${e.detail.floorId} — Portals ditemukan: ${cachedPortals.length}`);

        if (e.detail.floorId === 'VirhstWoodlands') {
            spawnFloor1BEnemies();
        } else if (e.detail.floorId === 'KoboldQuarters') {
            spawnDungeonEnemies();
        }
    });

    let teleportCooldown = false; // Guard agar teleport tidak looping setiap frame

    game.addUpdatable({
        update: (dt) => {
            hud.update();
            skillHotbar.update();
            debugOverlay.update(dt, enemies.filter(e => e.alive).length);

            // Teleport Trigger Check — hanya aktif jika tidak sedang cooldown
            if (!teleportCooldown) {
                for (let p of cachedPortals) {
                    const pPos = new THREE.Vector3();
                    p.getWorldPosition(pPos);
                    if (player.position.distanceTo(pPos) < 5) {
                        teleportCooldown = true;
                        const ts = document.getElementById('teleport-screen');
                        const tt = document.getElementById('teleport-text');
                        if (ts) {
                            ts.style.display = 'flex';
                            tt.textContent = `MENUJU ${(p.userData.targetFloor).toUpperCase()}...`;
                        }
                        setTimeout(() => {
                            window.dispatchEvent(new CustomEvent('request_teleport', {
                                detail: { targetFloor: p.userData.targetFloor }
                            }));
                            if (ts) {
                                tt.textContent = 'MERENDER MAP BARU...';
                                setTimeout(() => ts.style.display = 'none', 1000);
                            }
                            // Reset cooldown setelah 3 detik (setelah map selesai load)
                            setTimeout(() => { teleportCooldown = false; }, 3000);
                        }, 500);
                        break;
                    }
                }
            }
        }
    });

    // === LOOT & EVENTS ===
    const activeLoots = [];

    window.addEventListener('enemy_died', (e) => {
        const { xp, vel, position, isBoss, drops, enemyName, level } = e.detail;

        player.stats.addXP(xp);
        player.stats.vel = Math.min(player.stats.vel + vel, 10_000_000_000);
        skills.autoAssignSkills();

        // 100% SB2 SHATTER DEATH EFFECT
        if (window.gameVFX) {
            const shatterColor = isBoss ? 0xF1C40F : 0x00E5FF;
            window.gameVFX.createShatter(position, shatterColor, isBoss ? 24 : 10);
        }

        console.log(`[KILL] ${enemyName} Lv.${level} | +${xp} XP | +${vel} VEL`);

        // Boss guaranteed drops
        if (isBoss && drops?.length > 0) {
            drops.forEach(dropId => {
                const dropData = dataLoader.weapons?.find(w => w.id === dropId);
                if (dropData) {
                    const loot = new LootItem(dropData, position);
                    game.scene.add(loot);
                    game.addUpdatable(loot);
                    activeLoots.push(loot);
                }
            });
        }

        // SB2 drop rates: Common 50%, Uncommon 30%, Rare 15%, Legendary 1.5%
        const roll = Math.random() * 100;
        const rarity = roll < 1.5 ? 'Legendary' : roll < 16.5 ? 'Rare' : roll < 46.5 ? 'Uncommon' : 'Common';
        const pool = dataLoader.weapons?.filter(w => w.rarity === rarity);
        if (pool?.length) {
            const drop = pool[Math.floor(Math.random() * pool.length)];
            const loot = new LootItem(drop, position);
            game.scene.add(loot);
            game.addUpdatable(loot);
            activeLoots.push(loot);
        }
    });

    window.addEventListener('skill_activated', (e) => {
        if (e.detail.skill.type === 'combat') combat.performSkillAttack(e.detail.skill);
    });

    game.addUpdatable({
        update: () => {
            for (let i = activeLoots.length - 1; i >= 0; i--) {
                const l = activeLoots[i];
                if (!l.isActive) continue;
                if (player.position.distanceTo(l.position) < l.pickupRadius) {
                    l.collect();
                    activeLoots.splice(i, 1);
                }
            }
        }
    });

    window.addEventListener('player_died', () => {
        if (window.gameVFX) {
            window.gameVFX.createShatter(player.position, 0xFF3333, 30);
        }
        player.shatterDeath?.();
        const ds = document.getElementById('death-screen');
        if (ds) ds.style.display = 'flex';
        setTimeout(() => window.location.reload(), 4000);
    });

    window.addEventListener('game_started', () => {
        game.start();
        console.log('[MAP] Floor 1 Ready: Arcadia → Virhst Woodlands → Beach → Wolves Island → Cliff Wall → Decaying Maze → Kobold Quarters → Rahjin');
    });

    // Start with Arcadia
    await floorManager.loadFloor('Arcadia');
}

if (document.readyState === 'complete' || document.readyState === 'interactive') {
    init();
} else {
    window.addEventListener('DOMContentLoaded', init);
}
