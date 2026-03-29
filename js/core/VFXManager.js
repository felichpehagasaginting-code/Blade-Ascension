import * as THREE from 'three';

/**
 * Optimized Manajer Efek Visual (Sword Trail & Particles)
 * Menggunakan InstancedMesh untuk performa maksimal (SB2 Accurate)
 */
export class VFXManager {
    constructor(scene) {
        this.scene = scene;
        this.trails = [];
        this.auras = []; 
        
        // --- PARTICLE INSTANCING ---
        this.maxParticles = 1000;
        this.particleGeo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
        this.particleMat = new THREE.MeshBasicMaterial({ 
            transparent: true, 
            vertexColors: false, 
            opacity: 1.0,
            blending: THREE.AdditiveBlending 
        });
        
        this.instancedParticles = new THREE.InstancedMesh(this.particleGeo, this.particleMat, this.maxParticles);
        this.instancedParticles.frustumCulled = false;
        this.scene.add(this.instancedParticles);
        
        // Particle State Data
        this.particleData = []; // Array of { life, velocity, position, color, initialLife }
        
        // Initialize particle matrices to stay hidden (at 0, -100, 0)
        const dummy = new THREE.Object3D();
        dummy.position.set(0, -100, 0);
        dummy.updateMatrix();
        for (let i = 0; i < this.maxParticles; i++) {
            this.instancedParticles.setMatrixAt(i, dummy.matrix);
            this.particleData.push({ active: false, life: 0 });
        }
        this.nextParticleId = 0;

        // Custom FX (Level Up Pillar, etc)
        this.auras = [];
        this.customFx = [];
        this.trails = []; // Jejak pedang aktif

        // Materis dasar untuk Shatter (Blocky Death)
        this.shatterMat = new THREE.MeshBasicMaterial({ 
            color: 0x00E5FF, 
            transparent: true, 
            opacity: 0.6,
            side: THREE.DoubleSide
        });

        console.log('[DEBUG] VFX Manager — Overhaul (Trails & Shatter) Ready');
    }

    /**
     * Spawn partikel ter-optimasi dari pool
     */
    spawnParticle(position, color, velocity, life = 1.0) {
        const id = this.nextParticleId;
        const data = this.particleData[id];
        
        data.active = true;
        data.position = position.clone();
        data.velocity = velocity.clone();
        data.life = life;
        data.initialLife = life;
        data.color = new THREE.Color(color);
        
        // Update Instance Color (Requires Three.js r146+)
        if (this.instancedParticles.setColorAt) {
            this.instancedParticles.setColorAt(id, data.color);
        }

        this.nextParticleId = (this.nextParticleId + 1) % this.maxParticles;
    }

    /**
     * Membuat Partikel Percikan (Hit Sparks) - SB2 Style
     */
    createHitSpark(position) {
        const count = 8;
        const color = 0xffa500; 
        
        for (let i = 0; i < count; i++) {
            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * 12,
                (Math.random() - 0.5) * 12,
                (Math.random() - 0.5) * 12
            );
            this.spawnParticle(position, color, vel, 0.6 + Math.random() * 0.4);
        }
    }

    /**
     * Partikel melayang untuk Legendary Aura
     */
    createParticle(position, color, speed = 5) {
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * speed,
            Math.random() * speed,
            (Math.random() - 0.5) * speed
        );
        this.spawnParticle(position, color, vel, 1.0 + Math.random());
    }

    /**
     * Membuat Sword Trail untuk senjata tertentu
     */
    createSwordTrail(player) {
        const trail = new SwordTrail(this.scene, player);
        this.trails.push(trail);
        return trail;
    }

    /**
     * Efek Pecah (Shatter Death) — Ikonik SB2
     * Memecah objek menjadi kubus-kubus transparan yang berhamburan
     */
    createShatter(position, color = 0x00E5FF, count = 8) {
        const mat = this.shatterMat.clone();
        mat.color.set(color);
        
        const group = new THREE.Group();
        this.scene.add(group);
        
        const cubes = [];
        for (let i = 0; i < count; i++) {
            const size = 0.3 + Math.random() * 0.4;
            const cube = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat);
            cube.position.set(
                (Math.random() - 0.5) * 1.5,
                (Math.random() - 0.5) * 2.5,
                (Math.random() - 0.5) * 1.5
            );
            
            // Random velocity vectors
            cube.userData.vel = new THREE.Vector3(
                (Math.random() - 0.5) * 6,
                2 + Math.random() * 8,
                (Math.random() - 0.5) * 6
            );
            cube.userData.rotVel = new THREE.Vector3(
                Math.random() * 10,
                Math.random() * 10,
                Math.random() * 10
            );

            group.add(cube);
            cubes.push(cube);
        }
        group.position.copy(position);

        const fx = {
            life: 2.0,
            update: (dt) => {
                fx.life -= dt;
                const alpha = Math.max(0, fx.life / 2.0);
                mat.opacity = alpha * 0.6;

                cubes.forEach(c => {
                    c.position.add(c.userData.vel.clone().multiplyScalar(dt));
                    c.rotation.x += c.userData.rotVel.x * dt;
                    c.rotation.y += c.userData.rotVel.y * dt;
                    c.rotation.z += c.userData.rotVel.z * dt;
                    // Gravity
                    c.userData.vel.y -= 15 * dt;
                });

                if (fx.life <= 0) {
                    this.scene.remove(group);
                    mat.dispose();
                    return false;
                }
                return true;
            }
        };
        this.customFx.push(fx);
    }

    /**
     * Mendaftarkan trail baru untuk senjata
     * @param {THREE.Object3D} blade - Mesh pedang
     * @param {string} color - Warna jejak
     */
    addTrail(blade, color = 0xffffff) {
        // Cek jika trail sudah ada
        if (this.trails.find(t => t.blade === blade)) return;

        const maxPoints = 12; // Panjang jejak (frame)
        const geometry = new THREE.PlaneGeometry(1, 1, 1, maxPoints - 1);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.frustumCulled = false;
        this.scene.add(mesh);

        this.trails.push({
            blade: blade,
            mesh: mesh,
            points: [], // Array pasang Vector3 {base, tip}
            maxPoints: maxPoints,
            active: true
        });
    }

    /**
     * Menghentikan trail secara halus
     */
    stopTrail(blade) {
        const t = this.trails.find(trail => trail.blade === blade);
        if (t) t.active = false;
    }

    _updateTrails(dt) {
        for (let i = this.trails.length - 1; i >= 0; i--) {
            const t = this.trails[i];
            
            // Tracking posisi baru dari bilah (base dan tip)
            if (t.active) {
                const base = new THREE.Vector3(0, -1, 0); // Asumsi local origin bilah di base
                const tip = new THREE.Vector3(0, 3, 0);   // Asumsi panjang bilah 4 unit local
                t.blade.localToWorld(base);
                t.blade.localToWorld(tip);
                
                t.points.unshift({ base, tip });
                if (t.points.length > t.maxPoints) t.points.pop();
            } else {
                // Jika sudah non-aktif, kurangi poin sampai habis (fading out)
                t.points.pop();
                if (t.points.length < 2) {
                    this.scene.remove(t.mesh);
                    t.mesh.geometry.dispose();
                    t.mesh.material.dispose();
                    this.trails.splice(i, 1);
                    continue;
                }
            }

            // Update Geometri Mesh Ribbon
            const geo = t.mesh.geometry;
            const posAttr = geo.attributes.position;
            
            for (let j = 0; j < t.maxPoints; j++) {
                const point = t.points[j] || t.points[t.points.length -1];
                if (!point) continue;

                // Index vertex PlaneGeometry (2 vertex per segmen)
                posAttr.setXYZ(j * 2, point.base.x, point.base.y, point.base.z);
                posAttr.setXYZ(j * 2 + 1, point.tip.x, point.tip.y, point.tip.z);
            }
            posAttr.needsUpdate = true;
            
            // Fade opacity berdasarkan umur trail
            t.mesh.material.opacity = (t.points.length / t.maxPoints) * 0.4;
        }
    }

    /**
     * Efek Pilar Cahaya Emas saat Level Up (SB2 Signature)
     */
    createLevelUpPillar(position) {
        // Pillar tetap menggunakan mesh sendiri karena besar dan unik
        const group = new THREE.Group();
        this.scene.add(group);

        const geo = new THREE.CylinderGeometry(2, 2.5, 40, 16, 1, true);
        const mat = new THREE.MeshBasicMaterial({
            color: 0xFFD700,
            transparent: true,
            opacity: 0.7,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        });
        const pillar = new THREE.Mesh(geo, mat);
        pillar.position.copy(position);
        pillar.position.y += 18;
        group.add(pillar);

        const fx = {
            life: 2.0,
            update: (dt) => {
                fx.life -= dt;
                pillar.rotation.y += dt * 5;
                pillar.scale.x = fx.life * 0.8;
                pillar.scale.z = fx.life * 0.8;
                mat.opacity = (fx.life / 2.0) * 0.5;
                if (fx.life <= 0) {
                    this.scene.remove(group);
                    return false;
                }
                return true;
            }
        };
        this.customFx.push(fx);

        // Spawn gold particles bursting up
        for (let i = 0; i < 40; i++) {
            this.createParticle(position.clone().add(new THREE.Vector3(0, 1, 0)), 0xFFD700, 8);
        }
    }

    /**
     * Efek Shockwave Lantai (Greatsword Slam / Boss Attack)
     */
    createShockwave(position, color = 0xffffff, size = 5) {
        const geo = new THREE.RingGeometry(0.1, 0.2, 32);
        const mat = new THREE.MeshBasicMaterial({ 
            color: color, 
            transparent: true, 
            opacity: 0.8, 
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(position);
        mesh.position.y += 0.1;
        mesh.rotation.x = -Math.PI / 2;
        this.scene.add(mesh);

        const fx = {
            life: 0.5,
            update: (dt) => {
                fx.life -= dt;
                const scale = (1.0 - (fx.life / 0.5)) * size;
                mesh.scale.set(scale, scale, 1);
                mat.opacity = (fx.life / 0.5) * 0.8;
                if (fx.life <= 0) {
                    this.scene.remove(mesh);
                    mesh.geometry.dispose();
                    mat.dispose();
                    return false;
                }
                return true;
            }
        };
        this.customFx.push(fx);
    }

    createLegendaryAura(object3d, color = 0xFFA500) {
        if (this.auras.find(a => a.target === object3d)) return;
        this.auras.push({
            target: object3d,
            color: color,
            timer: 0
        });
    }

    removeLegendaryAura(object3d) {
        this.auras = this.auras.filter(a => a.target !== object3d);
    }

    update(deltaTime) {
        // 1. Update Trails
        this._updateTrails(deltaTime);

        // 2. Update Auras
        this.auras.forEach(aura => {
            aura.timer -= deltaTime;
            if (aura.timer <= 0) {
                const pos = new THREE.Vector3();
                aura.target.getWorldPosition(pos);
                // Tambahkan sedikit offset acak di sepanjang pedang
                pos.y += (Math.random() - 0.5) * 2;
                this.createParticle(pos, aura.color, 1.5);
                aura.timer = 0.12; 
            }
        });

        // 3. Update Instanced Particles
        const dummy = new THREE.Object3D();
        let needsColorUpdate = false;

        for (let i = 0; i < this.maxParticles; i++) {
            const data = this.particleData[i];
            if (!data.active) continue;

            data.life -= deltaTime;
            if (data.life <= 0) {
                data.active = false;
                dummy.position.set(0, -100, 0); // Hide below floor
            } else {
                // Physics
                data.position.add(data.velocity.clone().multiplyScalar(deltaTime));
                data.velocity.y -= 9.8 * deltaTime * 0.5; // Gravity
                
                dummy.position.copy(data.position);
                const scale = data.life / data.initialLife;
                dummy.scale.set(scale, scale, scale);
                dummy.rotation.x += deltaTime * 2;
                dummy.rotation.y += deltaTime * 2;
            }
            dummy.updateMatrix();
            this.instancedParticles.setMatrixAt(i, dummy.matrix);
            needsColorUpdate = true;
        }

        this.instancedParticles.instanceMatrix.needsUpdate = true;
        if (this.instancedParticles.instanceColor) {
            this.instancedParticles.instanceColor.needsUpdate = true;
        }

        // 4. Update Custom FX (Pillars etc)
        for (let i = this.customFx.length - 1; i >= 0; i--) {
            if (!this.customFx[i].update(deltaTime)) {
                this.customFx.splice(i, 1);
            }
        }
    }
}

/**
 * Sword Trail Renderer
 */
class SwordTrail {
    constructor(scene, player) {
        this.scene = scene;
        this.player = player;
        this.maxPoints = 20;
        this.points = [];
        this.active = false;

        this.geometry = new THREE.BufferGeometry();
        this.material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.35,
            blending: THREE.AdditiveBlending
        });

        this.mesh = new THREE.Mesh(this.geometry, this.material);
        this.mesh.frustumCulled = false;
        this.scene.add(this.mesh);
        
        // Caching Typed Arrays for performance
        this.posAttr = new Float32Array(this.maxPoints * 2 * 3);
        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.posAttr, 3));
    }

    activate() { this.active = true; this.points = []; }
    deactivate() { 
        this.active = false; 
        this.points = []; 
        this.geometry.setIndex([]); 
    }

    update() {
        if (!this.player.isAttacking) {
            if (this.active) this.deactivate();
            return;
        }

        const weapon = this.player.weaponRight || this.player.weaponLeft;
        if (!weapon || !weapon.tip || !weapon.guard) {
            if (this.active) this.deactivate();
            return;
        }

        if (!this.active) this.activate();

        const tipPos = new THREE.Vector3();
        const basePos = new THREE.Vector3();
        weapon.tip.getWorldPosition(tipPos);
        weapon.guard.getWorldPosition(basePos);

        this.points.push({ tip: tipPos.clone(), base: basePos.clone() });
        if (this.points.length > this.maxPoints) this.points.shift();

        this.updateGeometry();
    }

    updateGeometry() {
        if (this.points.length < 2) return;

        const indices = [];
        for (let i = 0; i < this.points.length; i++) {
            const p = this.points[i];
            const idx = i * 2;
            this.posAttr[idx * 3]     = p.base.x;
            this.posAttr[idx * 3 + 1] = p.base.y;
            this.posAttr[idx * 3 + 2] = p.base.z;
            this.posAttr[(idx + 1) * 3]     = p.tip.x;
            this.posAttr[(idx + 1) * 3 + 1] = p.tip.y;
            this.posAttr[(idx + 1) * 3 + 2] = p.tip.z;
        }

        for (let i = 0; i < (this.points.length - 1) * 2; i += 2) {
            indices.push(i, i + 1, i + 2);
            indices.push(i + 1, i + 3, i + 2);
        }

        this.geometry.setIndex(indices);
        this.geometry.attributes.position.needsUpdate = true;
    }
}
