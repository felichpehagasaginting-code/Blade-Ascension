import { Floor1Map } from './Floor1Map.js';

/**
 * KOBOLD QUARTERS (Floor 1 Dungeon) — Boss Room - Rahjin the Thief King
 * @param {THREE.Group} mapGroup - Container geometry
 * @param {THREE.Scene} scene    - Root scene (untuk lighting, background, fog)
 */
export class KoboldQuartersMap {
    constructor(mapGroup, scene) {
        this.f1 = new Floor1Map(mapGroup, scene, 'Dungeon'); // 'Dungeon' = Kobold Quarters
        this.lights = this.f1.lights || [];
    }
}
