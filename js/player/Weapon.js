import * as THREE from 'three';
import { TextureGenerator } from '../utils/TextureGenerator.js';

/**
 * Konstruktor Senjata Mendetail (Multi-Part)
 */
export class Weapon extends THREE.Group {
    constructor(data = null) {
        super();
        this.weaponData = data || {
            id: 'default',
            name: 'Old Sword',
            type: '1H Sword',
            theme: 'Basic',
            color: '#bdc3c7'
        };
        
        // Materials
        this.initMaterials();
        this.createModel();
    }

    initMaterials() {
        const themeColor = new THREE.Color(this.weaponData.color || 0xbdc3c7);
        
        this.metalMat = new THREE.MeshStandardMaterial({ 
            color: themeColor, 
            metalness: 0.9, 
            roughness: 0.1,
            envMapIntensity: 1.0
        });

        // Add emissive for rare/legendary items
        if (this.weaponData.rarity === 'Legendary' || this.weaponData.rarity === 'Burst' || this.weaponData.rarity === 'Mythic') {
            this.metalMat.emissive = themeColor;
            this.metalMat.emissiveIntensity = 0.5;
        }

        // Additional materials created dynamically in createModel based on JSON config
    }

    createModel() {
        const config = this.weaponData.meshConfig || { 
            bladeLength: 2.6, bladeWidth: 0.25, guardWidth: 0.5, 
            guardColor: '#f1c40f', bladeColor: '#bdc3c7', curve: 0 
        };

        const guardColor = new THREE.Color(config.guardColor);
        this.guardMat = new THREE.MeshStandardMaterial({ color: guardColor, metalness: 0.8, roughness: 0.3 });
        
        const bladeColorHex = config.bladeColor || '#cccccc';
        this.customBladeMat = new THREE.MeshStandardMaterial({ 
            map: TextureGenerator.createMetalTexture(bladeColorHex), 
            metalness: 0.9, 
            roughness: 0.1,
            emissive: this.metalMat.emissive ? this.metalMat.emissive : null,
            emissiveIntensity: this.metalMat.emissiveIntensity || 0
        });

        this.hiltMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.8 });

        // 1. Blade (Bilah) - Tebal & Panjang dinamis
        let bLen = config.bladeLength || 1.8;
        let bWid = config.bladeWidth || 0.1;
        let bThick = 0.06;

        // Shape uniqueness heuristics
        if (this.weaponData.name.toLowerCase().includes("greatsword") || this.weaponData.type === "Greatsword") {
            bWid *= 2.5; 
            bThick *= 2.0;
        } else if (this.weaponData.name.toLowerCase().includes("rapier")) {
            bWid *= 0.3; 
        } else if (this.weaponData.name.toLowerCase().includes("katana")) {
            bWid *= 0.7; 
        } else if (this.weaponData.name.toLowerCase().includes("dagger") || this.weaponData.name.toLowerCase().includes("fang")) {
            bLen *= 0.5; 
        }

        const bladeGeo = new THREE.BoxGeometry(bThick, bLen, bWid); 
        this.blade = new THREE.Mesh(bladeGeo, this.customBladeMat);
        this.blade.position.y = bLen / 2;
        
        // Curvature simulasi katana vs broadsword
        if (config.curve) {
            this.blade.rotation.x = config.curve;
        }
        this.add(this.blade);

        // Ujung Pedang (Tip) - Menyesuaikan lebar pedang
        const tipGeo = new THREE.CylinderGeometry(0, 0.06, 0.3, 3);
        this.tip = new THREE.Mesh(tipGeo, this.customBladeMat);
        this.tip.position.y = bLen + 0.1;
        this.tip.rotation.y = Math.PI / 4;
        if (config.curve) this.tip.rotation.x = config.curve;
        this.add(this.tip);

        // 2. Guard (Tsuba/Crossguard) - Lebar dan tebal dinamis
        const guardGeo = new THREE.BoxGeometry(0.5, 0.15, config.guardWidth);
        this.guard = new THREE.Mesh(guardGeo, this.guardMat);
        this.guard.position.y = 0;
        this.add(this.guard);

        // 3. Tsuka (Gagang)
        const hiltGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8);
        this.hilt = new THREE.Mesh(hiltGeo, this.hiltMat);
        this.hilt.position.y = -0.45;
        this.add(this.hilt);

        // 4. Kashira (Pommel)
        const pommelGeo = new THREE.BoxGeometry(0.12, 0.1, 0.12);
        this.pommel = new THREE.Mesh(pommelGeo, this.guardMat);
        this.pommel.position.y = -0.9;
        this.add(this.pommel);

        // Shadow & Casting
        this.traverse(child => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
    }

    /**
     * Mendapatkan posisi ujung pedang untuk VFX Trail
     */
    getTipPosition() {
        const pos = new THREE.Vector3();
        this.tip.getWorldPosition(pos);
        return pos;
    }

    getBasePosition() {
        const pos = new THREE.Vector3();
        this.guard.getWorldPosition(pos);
        return pos;
    }
}
