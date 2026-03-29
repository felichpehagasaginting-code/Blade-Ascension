import { Floor1Map } from './Floor1Map.js';

/**
 * VIRHST WOODLANDS MAP (Floor 1B) — Combat Zone
 * @param {THREE.Group} mapGroup - Container geometry
 * @param {THREE.Scene} scene    - Root scene (untuk lighting, background, fog)
 */
export class VirhstWoodlandsMap {
    constructor(mapGroup, scene) {
        this.f1 = new Floor1Map(mapGroup, scene, false); // false = Virhst Woodlands only
        this.lights = this.f1.lights || [];
    }
}
