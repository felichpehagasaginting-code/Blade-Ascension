import * as THREE from 'three';

/**
 * Representasi 3D dari Item yang dijatuhkan (Drop Loot)
 */
export class LootItem extends THREE.Group {
    constructor(weaponData, spawnPosition) {
        super();
        this.weaponData = weaponData;
        this.isLoot = true;
        this.pickupRadius = 2.0;
        this.isActive = true;

        this.position.copy(spawnPosition);
        // Posisi awal agak tinggi untuk efek jatuh
        this.position.y += 2;
        
        // --- Fisika Sederhana ---
        this.velocityY = 5; 
        this.gravity = -20;
        this.targetY = 0.5; // Mengapung sedikit di atas tanah

        this.createModel(weaponData);
    }

    createModel(data) {
        // Gunakan Base Color dari Rarity
        const themeColor = new THREE.Color(data.color || 0xffffff);

        // Core Gem (Octahedron bentuk berlian MMO standar)
        const gemGeo = new THREE.OctahedronGeometry(0.3, 0);
        const gemMat = new THREE.MeshStandardMaterial({
            color: themeColor,
            emissive: themeColor,
            emissiveIntensity: 0.8,
            metalness: 0.8,
            roughness: 0.2,
            transparent: true,
            opacity: 0.9
        });
        
        this.gem = new THREE.Mesh(gemGeo, gemMat);
        this.gem.castShadow = true;
        this.add(this.gem);

        // Halo/Aura Ring
        const ringGeo = new THREE.TorusGeometry(0.5, 0.02, 8, 24);
        const ringMat = new THREE.MeshBasicMaterial({ color: themeColor, side: THREE.DoubleSide });
        this.ring = new THREE.Mesh(ringGeo, ringMat);
        this.ring.rotation.x = Math.PI / 2;
        this.add(this.ring);

        // PointLight untuk mencerahkan area sekitar drop
        const light = new THREE.PointLight(themeColor, 1, 3);
        this.add(light);

        this.animationTime = 0;
    }

    update(deltaTime) {
        if (!this.isActive) return;

        // Fisika Jatuh (Bounce sederhana)
        if (this.position.y > this.targetY || this.velocityY > 0) {
            this.velocityY += this.gravity * deltaTime;
            this.position.y += this.velocityY * deltaTime;

            if (this.position.y <= this.targetY && this.velocityY < 0) {
                this.position.y = this.targetY;
                // Bouncing effect
                this.velocityY = -this.velocityY * 0.4;
                if (this.velocityY < 1) {
                    this.velocityY = 0; // Berhenti memantul
                }
            }
        }

        // Animasi Mengapung & Berputar
        this.animationTime += deltaTime;
        if (this.velocityY === 0) {
            // Hover
            this.gem.position.y = Math.sin(this.animationTime * 3) * 0.2;
        }
        
        this.gem.rotation.y += deltaTime * 2;
        this.ring.rotation.z -= deltaTime * 1;
        
        // Efek pulse aura
        const scale = 1.0 + Math.sin(this.animationTime * 5) * 0.1;
        this.ring.scale.set(scale, scale, scale);
    }

    collect() {
        this.isActive = false;
        // Animasi menghilang sebelum dihapus
        const scaleDown = setInterval(() => {
            if (!this.gem) {
                clearInterval(scaleDown);
                return;
            }
            this.gem.scale.multiplyScalar(0.8);
            this.ring.scale.multiplyScalar(0.8);
            if (this.gem.scale.x < 0.1) {
                clearInterval(scaleDown);
                // Trigger event global agar UI & Sistem mendeteksi barang masuk
                window.dispatchEvent(new CustomEvent('item_looted', { detail: { weaponData: this.weaponData } }));
                if(this.parent) this.parent.remove(this);
            }
        }, 30);
    }
}
