import * as THREE from 'three';
import { TextureGenerator } from '../utils/TextureGenerator.js';

/**
 * Manajer Lingkungan 3D Modular (Theme: Virhst Woodlands / Siang Hari)
 */
export class Environment {
    constructor(scene) {
        this.scene = scene;
        
        // --- PENCAHAYAAN (Matahari Siang) ---
        // Ambient Light putih/kuning cerah
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.7));
        
        // Directional Light (Matahari utama)
        this.sunLight = new THREE.DirectionalLight(0xfffae6, 1.5); // Sedikit kekuningan
        this.sunLight.position.set(200, 300, 100);
        this.sunLight.castShadow = true;
        
        // Atur kualitas bayangan matahari untuk map luas
        this.sunLight.shadow.camera.left = -200;
        this.sunLight.shadow.camera.right = 200;
        this.sunLight.shadow.camera.top = 200;
        this.sunLight.shadow.camera.bottom = -200;
        this.sunLight.shadow.mapSize.width = 4096;
        this.sunLight.shadow.mapSize.height = 4096;
        this.sunLight.shadow.bias = -0.0005;
        this.scene.add(this.sunLight);

        // --- BACKGROUND & KABUT ---
        // Langit biru cerah
        this.scene.background = new THREE.Color(0x87CEEB); 
        this.scene.fog = new THREE.FogExp2(0x87CEEB, 0.002); // Kabut tipis menyatu dengan langit

        // --- LANTAI (Hamparan Rumput) ---
        const groundGeo = new THREE.PlaneGeometry(1000, 1000);
        // Material hijau rumput cerah procedurals
        const groundMat = new THREE.MeshStandardMaterial({ 
            map: TextureGenerator.createGrassTexture(),
            roughness: 0.9,
            metalness: 0.1
        });
        this.ground = new THREE.Mesh(groundGeo, groundMat);
        this.ground.rotation.x = -Math.PI / 2;
        this.ground.receiveShadow = true;
        this.scene.add(this.ground);

        // --- DEKORASI (Pohon Woodlands) ---
        this.generateTrees();
        
        // --- BANGUNAN PETA (Pedesaan Arcadia/Virhst) ---
        this.generateTown();
    }

    generateTrees() {
        const treeCount = 150; // Jumlah pohon di map
        const radiusMap = 400;

        // Material untuk pohon bisa digunakan ulang demi performa
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 1.0 }); // Coklat batang
        const leavesMat = new THREE.MeshStandardMaterial({ color: 0x228B22, roughness: 0.8 }); // Hijau daun gelap

        const trunkGeo = new THREE.CylinderGeometry(1, 1.5, 10, 8);
        const leavesGeo = new THREE.DodecahedronGeometry(4, 1); // Bentuk daun low-poly bagus
        
        // Helper Object3D untuk grouping
        const forestGroup = new THREE.Group();

        for (let i = 0; i < treeCount; i++) {
            // Posisi acak melingkar
            const angle = Math.random() * Math.PI * 2;
            // Biarkan area radius 30 tengah kosong untuk spawn player
            const r = 30 + Math.random() * (radiusMap - 30);
            
            const x = Math.cos(angle) * r;
            const z = Math.sin(angle) * r;

            // Buat Mesh Batang
            const trunk = new THREE.Mesh(trunkGeo, trunkMat);
            trunk.position.set(x, 5, z); // Setengah dari tinggi batang(10) adalah 5
            trunk.castShadow = true;
            trunk.receiveShadow = true;
            
            // Variasi rotasi dan skala acak
            trunk.rotation.y = Math.random() * Math.PI;
            const scale = 0.8 + Math.random() * 0.6;
            trunk.scale.set(scale, scale, scale);

            // Buat Mesh Daun
            const leaves = new THREE.Mesh(leavesGeo, leavesMat);
            // Angkat ke atas pucuk batang
            leaves.position.set(0, 6, 0); 
            leaves.castShadow = true;
            
            trunk.add(leaves); // Grouping daun ke batang
            forestGroup.add(trunk);
        }

        this.scene.add(forestGroup);
        console.log('[DEBUG] Virhst Woodlands Environment Loaded');
    }

    generateTown() {
        const townGroup = new THREE.Group();
        
        // Materials Blocky / Roblox Aesthetic
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x8B5A2B, roughness: 0.9 });
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x800000, roughness: 1.0 }); // Atap merah tua
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7F8C8D, roughness: 0.8 });
        const portalGlowMat = new THREE.MeshBasicMaterial({ color: 0x00BFFF, transparent: true, opacity: 0.8 });

        // 1. Jalan Bebatuan (Cobblestone Path) dari tengah spawn ke depan
        const pathGeo = new THREE.PlaneGeometry(10, 60);
        const pathMat = new THREE.MeshStandardMaterial({ color: 0x95A5A6, roughness: 0.9 });
        const path = new THREE.Mesh(pathGeo, pathMat);
        path.rotation.x = -Math.PI / 2;
        path.position.set(0, 0.05, -20); // Sedikit di atas rumput
        path.receiveShadow = true;
        townGroup.add(path);

        // 2. Portal Monolith (Ujung Jalan)
        const portalPillarGeo = new THREE.BoxGeometry(3, 15, 3);
        const pLeft = new THREE.Mesh(portalPillarGeo, stoneMat);
        pLeft.position.set(-6, 7.5, -45);
        pLeft.castShadow = true;
        pLeft.receiveShadow = true;
        
        const pRight = new THREE.Mesh(portalPillarGeo, stoneMat);
        pRight.position.set(6, 7.5, -45);
        pRight.castShadow = true;
        pRight.receiveShadow = true;

        const pTopGeo = new THREE.BoxGeometry(15, 3, 3);
        const pTop = new THREE.Mesh(pTopGeo, stoneMat);
        pTop.position.set(0, 16.5, -45);
        pTop.castShadow = true;

        const portalGateGeo = new THREE.PlaneGeometry(9, 15);
        const portalGate = new THREE.Mesh(portalGateGeo, portalGlowMat);
        portalGate.position.set(0, 7.5, -45);
        
        townGroup.add(pLeft, pRight, pTop, portalGate);

        // 3. Rumah-rumah Desa (Roblox Style Box + Cone)
        const housePositions = [
            { x: -15, z: -10, rot: Math.PI / 2 },
            { x: 15, z: -10, rot: -Math.PI / 2 },
            { x: -18, z: -25, rot: Math.PI / 3 },
            { x: 18, z: -25, rot: -Math.PI / 3 }
        ];

        const houseBaseGeo = new THREE.BoxGeometry(8, 6, 10);
        const roofGeo = new THREE.ConeGeometry(7, 4, 4);

        housePositions.forEach(pos => {
            const hBase = new THREE.Mesh(houseBaseGeo, woodMat);
            hBase.position.set(pos.x, 3, pos.z);
            hBase.rotation.y = pos.rot;
            hBase.castShadow = true;
            hBase.receiveShadow = true;

            const hRoof = new THREE.Mesh(roofGeo, roofMat);
            hRoof.position.set(0, 5, 0); 
            hRoof.rotation.y = Math.PI / 4; // Pyramid fix angle
            hBase.add(hRoof);

            // Pintu
            const doorGeo = new THREE.BoxGeometry(2, 4, 0.2);
            const doorMat = new THREE.MeshStandardMaterial({ color: 0x5C4033 });
            const door = new THREE.Mesh(doorGeo, doorMat);
            door.position.set(0, -1, 5.01);
            hBase.add(door);

            townGroup.add(hBase);
        });

        this.scene.add(townGroup);
        console.log('[DEBUG] Arcadia Village Infrastructure Loaded');
    }
}
