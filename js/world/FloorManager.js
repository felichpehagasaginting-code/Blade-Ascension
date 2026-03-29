import * as THREE from 'three';
import { ArcadiaMap } from './ArcadiaMap.js';
import { VirhstWoodlandsMap } from './VirhstWoodlandsMap.js';
import { KoboldQuartersMap } from './KoboldQuartersMap.js';

/**
 * FloorManager — Mengatur loading, clearing, dan transisi antar map.
 * 
 * ARSITEKTUR:
 * - this.mapGroup  : THREE.Group yang di-attach ke game.scene. HANYA berisi geometry map.
 * - this.game.scene: Scene utama Three.js. Digunakan untuk lighting, background, fog.
 * 
 * KENAPA DIPISAH:
 * AmbientLight, DirectionalLight, fog, dan background TIDAK bisa di-attach ke Group biasa.
 * Mereka HARUS ada di root Scene. Tapi untuk bersih/mudah dihapus saat ganti map,
 * kita menyimpan referensi lights dan menghapusnya secara manual di clearMap().
 */
export class FloorManager {
    constructor(game, player) {
        this.game   = game;
        this.player = player;
        this.currentMap  = null;
        this.currentLights = []; // Track lights agar bisa dihapus saat ganti map

        // mapGroup: container untuk semua geometry map (bisa di-clear sekaligus)
        this.mapGroup = new THREE.Group();
        this.game.scene.add(this.mapGroup);

        // Set background & fog default di scene utama
        this.game.scene.background = new THREE.Color(0x87CEEB);
        this.game.scene.fog = new THREE.FogExp2(0xB0D9F0, 0.0015);

        this.onTeleport = this.onTeleport.bind(this);
        window.addEventListener('request_teleport', this.onTeleport);
    }

    onTeleport(e) {
        const targetFloor = e.detail.targetFloor;
        console.log(`[TELEPORT] Menuju ke: ${targetFloor}`);
        this.loadFloor(targetFloor);
    }

    /**
     * Load map berdasarkan floorId.
     * Selalu clear map lama dulu, lalu bangun yang baru.
     */
    async loadFloor(floorId) {
        this.clearMap();

        // Tiap map diberi akses ke mapGroup (untuk geometry) DAN game.scene (untuk lighting)
        if (floorId === 'Arcadia') {
            this.currentMap = new ArcadiaMap(this.mapGroup, this.game.scene);
            this.currentLights = this.currentMap.lights || [];
            // Spawn di tengah desa, dijauhkan dari portal woodlands agar tidak auto-teleport (dist > 5)
            this.player.position.set(0, 5, -15);
            if (this.player.velocity) this.player.velocity.set(0, 0, 0);

        } else if (floorId === 'VirhstWoodlands') {
            this.currentMap = new VirhstWoodlandsMap(this.mapGroup, this.game.scene);
            this.currentLights = this.currentMap.lights || [];
            // Spawn di awal hutan
            this.player.position.set(0, 5, 20);
            if (this.player.velocity) this.player.velocity.set(0, 0, 0);

        } else if (floorId === 'KoboldQuarters') {
            this.currentMap = new KoboldQuartersMap(this.mapGroup, this.game.scene);
            this.currentLights = this.currentMap.lights || [];
            // Spawn di dalam dungeon, tepat setelah gerbang (arena di z = -135 s/d -285)
            // Y diset ke 31.0 agar player mendarat di floor (29.1) tanpa jatuh terlalu cepat
            this.player.position.set(-20, 31, -150);
            if (this.player.velocity) this.player.velocity.set(0, 0, 0);

        } else {
            console.warn(`[FloorManager] Floor tidak dikenal: ${floorId}`);
            return;
        }

        window.dispatchEvent(new CustomEvent('map_loaded', { detail: { floorId } }));
        console.log(`[FloorManager] Map '${floorId}' berhasil dimuat.`);
    }

    /**
     * Hapus semua geometry map (mapGroup) dan lights dari scene utama.
     */
    clearMap() {
        // Hapus semua geometry dalam mapGroup
        while (this.mapGroup.children.length > 0) {
            const obj = this.mapGroup.children[0];
            this.mapGroup.remove(obj);
        }

        // Hapus lights yang terdaftar dari scene utama
        this.currentLights.forEach(light => this.game.scene.remove(light));
        this.currentLights = [];

        // Reset collision objects agar tidak ada ghost collision
        window.collisionObjects = [];

        window.dispatchEvent(new CustomEvent('map_cleared'));
        console.log('[FloorManager] Map sebelumnya telah dibersihkan.');
    }
}
