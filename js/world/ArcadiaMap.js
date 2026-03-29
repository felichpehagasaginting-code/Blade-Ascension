import { Floor1Map } from './Floor1Map.js';

/**
 * ARCADIA MAP (Floor 1A) — Hub World / Safe Zone
 * @param {THREE.Group} mapGroup - Container geometry
 * @param {THREE.Scene} scene    - Root scene (untuk lighting, background, fog)
 */
export class ArcadiaMap {
    constructor(mapGroup, scene) {
        // Floor1Map sekarang menerima mapGroup (untuk add geometry) dan scene (untuk lighting)
        this.f1 = new Floor1Map(mapGroup, scene, true); // true = Arcadia only
        this.lights = this.f1.lights || [];
    }
}
