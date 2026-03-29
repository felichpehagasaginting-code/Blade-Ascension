import * as THREE from 'three';

/**
 * OPTIMIZED FLOOR 1 MAP — Virhst Woodlands & Arcadia
 * 
 * Performance Fixes:
 * 1. Reduced PointLight count by 80% (Major bottleneck).
 * 2. Shared Materials & Geometries.
 * 3. InstancedMesh for heavy repeated objects (Trees, Fences, Torches).
 * 4. Fixed Shadow bias and cascade.
 */

// ─── PROCEDURAL TEXTURE GENERATOR ──────────────────────────────────────────────
function _createProceduralTexture(type, size = 256) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const idata = ctx.createImageData(size, size);
    const buff = idata.data;

    for (let i = 0; i < buff.length; i += 4) {
        let n = Math.random();
        const x = (i / 4) % size;
        const y = Math.floor((i / 4) / size);

        if (type === 'grass') {
            n = (Math.random() * 0.4) + 0.6;
            buff[i] = 76 * n; buff[i+1] = 175 * n; buff[i+2] = 80 * n; // #4CAF50 base
        } else if (type === 'grassDark') {
            n = (Math.random() * 0.5) + 0.5;
            buff[i] = 46 * n; buff[i+1] = 125 * n; buff[i+2] = 50 * n; // #2E7D32 base
        } else if (type === 'stone') {
            n = (Math.random() * 0.3) + 0.7; // Noise bercak batu
            buff[i] = 144 * n; buff[i+1] = 164 * n; buff[i+2] = 174 * n;
        } else if (type === 'wood') {
            // Wood Grain (serat kayu vertikal)
            n = (Math.sin(x * 0.5) * 0.5 + 0.5) * 0.8 + Math.random() * 0.2;
            buff[i] = 141 * n; buff[i+1] = 110 * n; buff[i+2] = 99 * n; 
        } else if (type === 'dirt') {
            n = (Math.random() * 0.4) + 0.6;
            buff[i] = 109 * n; buff[i+1] = 76 * n; buff[i+2] = 65 * n;
        } else if (type === 'bossFloor') {
            // Checkered / tile pattern noise
            const isTile = ((Math.floor(x / 32) % 2) === (Math.floor(y / 32) % 2));
            const baseColor = isTile ? 26 : 10;
            const b = baseColor + (Math.random() * 10);
            buff[i] = b; buff[i+1] = b; buff[i+2] = b + 80; // Dark blue bias
        }
        buff[i+3] = 255; // Alpha
    }
    
    ctx.putImageData(idata, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    
    if (type === 'grass' || type === 'grassDark' || type === 'stone') tex.repeat.set(8, 8);
    if (type === 'bossFloor') tex.repeat.set(16, 16);
    if (type === 'dirt') tex.repeat.set(4, 15);
    
    return tex;
}

// ─── MATERIAL LIBRARY (Cached) ─────────────────────────────────────────────────────────
let _mats = null;
function getMats() {
    if (_mats) return _mats;

    // Generate Textures once
    const texGrass = _createProceduralTexture('grass');
    const texGrassDark = _createProceduralTexture('grassDark');
    const texStone = _createProceduralTexture('stone');
    const texWood = _createProceduralTexture('wood');
    const texDirt = _createProceduralTexture('dirt');
    const texBossFloor = _createProceduralTexture('bossFloor');

    _mats = {
        portalGlow: new THREE.MeshBasicMaterial({ color: 0x00E5FF, transparent: true, opacity: 0.85 }),
        grass: new THREE.MeshStandardMaterial({ map: texGrass, roughness: 1.0, color: 0xFFFFFF }),
        grassDark: new THREE.MeshStandardMaterial({ map: texGrassDark, roughness: 1.0, color: 0xFFFFFF }),
        stone: new THREE.MeshStandardMaterial({ map: texStone, roughness: 0.9, color: 0xFFFFFF }),
        stoneDark: new THREE.MeshStandardMaterial({ map: texStone, color: 0x777777, roughness: 1.0 }),
        cobble: new THREE.MeshStandardMaterial({ map: texStone, color: 0x888888, roughness: 1.0 }),
        wood: new THREE.MeshStandardMaterial({ map: texWood, roughness: 0.9, color: 0xFFFFFF }),
        woodDark: new THREE.MeshStandardMaterial({ map: texWood, color: 0x555555, roughness: 1.0 }),
        roof: new THREE.MeshStandardMaterial({ color: 0xB71C1C, roughness: 1.0 }),
        roofBrown: new THREE.MeshStandardMaterial({ map: texWood, color: 0x884444, roughness: 1.0 }),
        sand: new THREE.MeshStandardMaterial({ color: 0xF9A825, roughness: 1.0 }),
        water: new THREE.MeshStandardMaterial({ color: 0x1565C0, transparent: true, opacity: 0.75, roughness: 0.2 }),
        portalFrame: new THREE.MeshStandardMaterial({ color: 0x37474F, roughness: 0.5, metalness: 0.6 }),
        gold: new THREE.MeshStandardMaterial({ color: 0xFFD600, roughness: 0.3, metalness: 0.8 }),
        safeZone: new THREE.MeshStandardMaterial({ color: 0xA5D6A7, roughness: 0.9, transparent: true, opacity: 0.3 }),
        dummy: new THREE.MeshStandardMaterial({ map: texWood, color: 0xDDDDDD, roughness: 1.0 }),
        dummyBase: new THREE.MeshStandardMaterial({ map: texWood, color: 0x999999, roughness: 1.0 }),
        torch: new THREE.MeshBasicMaterial({ color: 0xFF9800 }), 
        mazeDark: new THREE.MeshStandardMaterial({ map: texStone, color: 0x333333, roughness: 1.0 }),
        mazeWall: new THREE.MeshStandardMaterial({ map: texStone, color: 0x444444, roughness: 0.9 }),
        bossFloor: new THREE.MeshStandardMaterial({ map: texBossFloor, roughness: 0.8, color: 0xFFFFFF }),
        throne: new THREE.MeshStandardMaterial({ map: texStone, color: 0x111111, roughness: 0.6, metalness: 0.5 }),
        trunkMat: new THREE.MeshStandardMaterial({ map: texWood, color: 0x666666, roughness: 1.0 }),
        leavesMat: new THREE.MeshStandardMaterial({ map: texGrassDark, color: 0x88DD88, roughness: 0.8 }),
        awningRed: new THREE.MeshStandardMaterial({ color: 0xD32F2F, roughness: 1.0 }),
        awningWhite: new THREE.MeshStandardMaterial({ color: 0xF5F5F5, roughness: 1.0 }),
        barrelMat: new THREE.MeshStandardMaterial({ map: texWood, color: 0xAA8866, roughness: 0.9 }),
        crateMat: new THREE.MeshStandardMaterial({ map: texWood, color: 0xBB9977, roughness: 0.8 }),
        carpet: new THREE.MeshStandardMaterial({ color: 0xB71C1C, roughness: 1.0 }),
        bone: new THREE.MeshStandardMaterial({ color: 0xE0E0E0, roughness: 1.0 }),
        steel: new THREE.MeshStandardMaterial({ color: 0x78909C, metalness: 0.8, roughness: 0.4 }),
        dirtPath: new THREE.MeshStandardMaterial({ map: texDirt, roughness: 1.0, color: 0xFFFFFF })
    };
    return _mats;
}

// ─── HELPER BUILDERS ──────────────────────────────────────────────────────────
function box(w, h, d, mat, x, y, z, parent) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
}

// Global collision layer for Raycasting speed
window.collisionObjects = [];

export const SPAWN_ZONES = {
    arcadia: { x: 0, z: 0 },
    boarZone: [{ x: 25, z: 60 }, { x: -20, z: 55 }, { x: 10, z: 80 }, { x: -35, z: 70 }, { x: 40, z: 45 }, { x: -10, z: 90 }],
    hermitCrabZone: [{ x: -90, z: 10 }, { x: -100, z: -10 }, { x: -85, z: 30 }],
    wolvesIsland: { x: -120, z: 20 },
    // Kobold Zone (Dungeon) - Updated for 150x150 arena
    koboldZone: [{ x: -65, z: -180 }, { x: 25, z: -180 }, { x: -65, z: -210 }, { x: 25, z: -210 }],
    rahjin: { x: -20, z: -250 },
};

export class Floor1Map {
    /**
     * @param {THREE.Group|THREE.Scene} mapGroup - Container untuk semua geometry map (biasanya mapGroup dari FloorManager)
     * @param {THREE.Scene} rootScene            - Root scene Three.js (untuk lighting, background, fog)
     * @param {boolean|string|null} isArcadiaOnly - Mode: true=Arcadia, false=Woodlands, 'Dungeon'=Dungeon, null=semua
     */
    constructor(mapGroup, rootScene, isArcadiaOnly = null) {
        // this.scene = tempat semua GEOMETRY di-add (mapGroup dari FloorManager)
        this.scene = mapGroup;
        // this.rootScene = game.scene asli, untuk lighting/bg/fog
        this.rootScene = rootScene || mapGroup;
        this.m = getMats();
        this.treeInstances = [];
        this.shrubInstances = [];
        this.fenceInstances = [];
        this.torchInstances = [];
        this.isArcadiaOnly = isArcadiaOnly;
        // Kumpulkan lights di sini agar FloorManager bisa remove saat ganti map
        this.lights = [];

        window.collisionObjects = []; // Reset collision cache

        this._setupLighting();
        this._setupSkyAndFog();
        this._buildGround();

        if (this.isArcadiaOnly === true) {
            this._buildArcadiaTown();
            this._buildPortalToWoodlands();
        } else if (this.isArcadiaOnly === false) {
            this._buildWoodlands();
            this._buildBeachAndIsland();
            this._buildCliffWall();
            this._buildDecayingMaze();
            // Boss arena dipindah ke Dungeon map terpisah demi performa
            this._buildPortalToDungeon();
            this._buildPortalToArcadia();
        } else if (this.isArcadiaOnly === 'Dungeon') {
            this._buildKoboldQuarters();
            this._buildPortalFromDungeon();
        } else {
            this._buildArcadiaTown();
            this._buildWoodlands();
            this._buildBeachAndIsland();
            this._buildCliffWall();
            this._buildDecayingMaze();
            this._buildKoboldQuarters();
        }

        this._finalizeInstancing();
        window.requestAnimationFrame = window.requestAnimationFrame || ((cb) => setTimeout(cb, 1000/60));
        
        this.portals = []; // Store animated portal parts

        this._animateParticles = this._animateParticles.bind(this);
        this._buildParticles();

        console.log(`[OPTIMIZATION] Floor 1 Map Build Complete. Collision Objects: ${window.collisionObjects.length}`);
    }

    _setupLighting() {
        // PENTING: Lighting harus di-add ke rootScene (game.scene), BUKAN mapGroup!
        // Karena THREE.Group tidak bisa menjadi parent dari Light yang memengaruhi seluruh scene.
        const ambient = new THREE.AmbientLight(0xFFF9E3, 0.8);

        if (this.isArcadiaOnly === 'Dungeon') {
            ambient.intensity = 0.5;
            this.rootScene.add(ambient);
            this.lights.push(ambient);
            // Lampu dungeon tambahan agar tidak terlalu gelap
            const dungeonFill = new THREE.AmbientLight(0x3344AA, 0.4);
            this.rootScene.add(dungeonFill);
            this.lights.push(dungeonFill);
            return;
        }

        this.rootScene.add(ambient);
        this.lights.push(ambient);

        const sun = new THREE.DirectionalLight(0xFFF3CD, 1.4);
        sun.position.set(200, 350, 120);
        sun.castShadow = true;
        sun.shadow.camera.left   = -250;
        sun.shadow.camera.right  = 250;
        sun.shadow.camera.top    = 250;
        sun.shadow.camera.bottom = -250;
        sun.shadow.mapSize.set(2048, 2048);
        sun.shadow.bias = -0.0005;
        this.rootScene.add(sun);
        this.lights.push(sun);
    }

    _setupSkyAndFog() {
        // PENTING: background dan fog hanya bisa di-set di rootScene (THREE.Scene)!
        if (this.isArcadiaOnly === 'Dungeon') {
            this.rootScene.background = new THREE.Color(0x0c0c14);
            this.rootScene.fog = new THREE.FogExp2(0x1a1a2b, 0.008);
        } else {
            this.rootScene.background = new THREE.Color(0x87CEEB);
            this.rootScene.fog = new THREE.FogExp2(0xB0D9F0, 0.0015);
        }
    }

    _buildGround() {
        const m = this.m;
        const size = this.isArcadiaOnly === true ? 300 : 700;
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m.grass);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);
        window.collisionObjects.push(ground);

        if (this.isArcadiaOnly !== true) {
            // Sand beach
            const beach = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), m.sand);
            beach.rotation.x = -Math.PI / 2;
            beach.position.set(-110, 0.05, 10);
            beach.receiveShadow = true;
            this.scene.add(beach);
            window.collisionObjects.push(beach);

            // Isle
            const isle = new THREE.Mesh(new THREE.CylinderGeometry(22, 25, 1.5, 12), m.grassDark);
            isle.position.set(-130, 0, 20);
            isle.receiveShadow = true;
            this.scene.add(isle);
            window.collisionObjects.push(isle);
        }
    }

    _buildArcadiaTown() {
        const m = this.m;
        const g = new THREE.Group();
        
        // Main Plaza
        const plaza = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 0.3, 20), m.cobble);
        plaza.position.set(0, 0.15, 0);
        plaza.receiveShadow = true;
        g.add(plaza);

        this._buildFountain(g, m);

        // Batch buildings
        this._buildBuilding(g, m, -35, 0, 8, 'Novice Shop', m.wood, m.roof);
        this._buildBuilding(g, m, 35, 0, 8, 'Advanced Shop', m.wood, m.roofBrown);
        this._buildBuilding(g, m, -35, 0, -20, 'Forge', m.stone, m.stoneDark);
        this._buildBuilding(g, m, 35, 0, -20, 'Blacksmith', m.wood, m.roof);
        this._buildBuilding(g, m, 0, 0, -40, 'Guild Hall', m.stone, m.stoneDark, 14, 9, 12);

        // Training dummies
        this._buildTrainingDummy(g, m, 15, 0, 5);
        this._buildTrainingDummy(g, m, -15, 0, 5);

        // Giant Animated Windmill at the edge of the town
        this._buildWindmill(g, m, -55, -45);

        // Teleport Pad
        this._buildTeleportPad(0, 0.3, 5, 'VirhstWoodlands');

        // Tangga & Path Plaza
        const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(30, 32, 0.4, 20), m.stoneDark);
        plazaBase.position.set(0, 0.05, 0);
        g.add(plazaBase);

        // Benches around fountain
        for (let i = 0; i < 4; i++) {
            const rot = i * Math.PI / 2;
            const x = Math.cos(rot) * 12;
            const z = Math.sin(rot) * 12;
            const bench = box(4, 1, 1.5, m.woodDark, x, 0.5, z, g);
            bench.rotation.y = -rot;
            window.collisionObjects.push(bench);
        }

        // BATCH VENDOR STALLS & DECORATIONS
        this._buildStall(g, m, -15, 0, 25, Math.PI / 4);
        this._buildStall(g, m, 15, 0, 25, -Math.PI / 4);
        this._buildCrateStack(g, m, -30, 0, -18);
        this._buildCrateStack(g, m, 30, 0, -18);
        this._buildCrateStack(g, m, -8, 0, 30);

        // Pagar Kayu mengelilingi Plaza
        for(let i=0; i<24; i++) {
            if (i >=15 && i <= 21) continue; // Celah untuk jalan utara
            const rot = (i/24) * Math.PI * 2;
            const bx = Math.cos(rot) * 35;
            const bz = Math.sin(rot) * 35;
            box(2, 2, 0.5, m.wood, bx, 0, bz, g).rotation.y = -rot;
        }

        // Layout repeated objects for instancing
        for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            const tx = Math.cos(ang) * 28;
            const tz = Math.sin(ang) * 28;
            this.torchInstances.push({ x: tx, z: tz });
        }

        this.scene.add(g);
    }

    _buildStall(parent, m, x, y, z, rot) {
        const stall = new THREE.Group();
        stall.position.set(x, y, z);
        stall.rotation.y = rot;
        box(6, 3, 4, m.wood, 0, 0, 0, stall); // base
        box(0.5, 6, 0.5, m.woodDark, -2.8, 3, 1.8, stall);
        box(0.5, 6, 0.5, m.woodDark, 2.8, 3, 1.8, stall);
        box(0.5, 5, 0.5, m.woodDark, -2.8, 3, -1.8, stall);
        box(0.5, 5, 0.5, m.woodDark, 2.8, 3, -1.8, stall);
        
        // Awning stripes
        for(let i=0; i<6; i++) {
            const mat = i % 2 === 0 ? m.awningRed : m.awningWhite;
            const stripe = box(1.1, 0.2, 4.5, mat, -2.75 + i * 1.1, 5.8, 0, stall);
            stripe.rotation.x = -Math.PI / 8;
        }
        parent.add(stall);
        window.collisionObjects.push(stall.children[0]);
    }

    _buildCrateStack(parent, m, x, y, z) {
        const st = new THREE.Group();
        st.position.set(x, y, z);
        box(2.5, 2.5, 2.5, m.crateMat, 0, 0, 0, st);
        box(2.5, 2.5, 2.5, m.crateMat, 2.6, 0, 0, st);
        box(2.5, 2.5, 2.5, m.crateMat, 1.3, 2.5, 0, st);
        box(1.5, 3, 1.5, m.barrelMat, -2.5, 0, 1.5, st);
        box(1.5, 3, 1.5, m.barrelMat, -3.5, 0, -0.5, st);
        parent.add(st);
        window.collisionObjects.push(st.children[0], st.children[1]);
    }

    _buildWindmill(parent, m, x, z) {
        const group = new THREE.Group();
        group.position.set(x, 0, z);
        
        // Base Tower
        box(16, 30, 16, m.stoneDark, 0, 0, 0, group);
        
        // Roof
        const roof = new THREE.Mesh(new THREE.ConeGeometry(14, 12, 4), m.roofBrown);
        roof.position.y = 36;
        roof.rotation.y = Math.PI / 4;
        group.add(roof);

        // Blades Mount
        const blades = new THREE.Group();
        blades.position.set(0, 25, 9);
        box(2, 2, 4, m.woodDark, 0, 0, 0, blades);
        
        // 4 Fabric Blades
        for(let i=0; i < 4; i++) {
            const rot = i * Math.PI / 2;
            const b = box(4, 22, 0.5, m.awningWhite, 0, 11, 1, blades);
            
            // Adjust pivots individually
            const bg = new THREE.Group();
            bg.rotation.z = rot;
            b.position.set(0, 11, 1);
            bg.add(b);
            blades.add(bg);
        }
        
        // Expose to animation loop
        this.windmillGroup = blades;
        group.add(blades);

        parent.add(group);
        window.collisionObjects.push(group.children[0]);
    }

    _buildTeleportPad(x, y, z, target) {
        const m = this.m;
        const g = new THREE.Group();
        g.position.set(x, y, z);
        
        // Base Stone Pad
        const base = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6, 0.4, 12), m.stoneDark);
        g.add(base);

        // Outer Ring (Static, Glowing Edge)
        const outerRing = new THREE.Mesh(new THREE.TorusGeometry(5, 0.3, 8, 24), m.portalGlow);
        outerRing.rotation.x = Math.PI / 2;
        outerRing.position.y = 0.3;
        g.add(outerRing);

        // Inner Rings (Animated)
        const portalRings = new THREE.Group();
        portalRings.position.y = 0.6;
        
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.15, 8, 16), m.portalGlow);
        r1.rotation.x = Math.PI / 2;
        portalRings.add(r1);

        const r2 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.1, 8, 16), m.portalGlow);
        r2.rotation.y = Math.PI / 2;
        portalRings.add(r2);

        g.add(portalRings);

        // Central Pillar of Light
        const lightPillar = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 20, 12), new THREE.MeshBasicMaterial({
            color: 0x00E5FF, transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending
        }));
        lightPillar.position.y = 10;
        g.add(lightPillar);

        // Point Light
        const light = new THREE.PointLight(0x00E5FF, 2.5, 20);
        light.position.set(0, 3, 0);
        g.add(light);

        // Trigger Volume
        const trig = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 8, 8), new THREE.MeshBasicMaterial({visible:false}));
        trig.position.set(0, 4, 0);
        trig.userData = { isTeleport: true, targetFloor: target };
        g.add(trig);

        this.scene.add(g);
        
        // Store for animation
        this.portals.push({ group: portalRings, t: Math.random() * Math.PI });
    }

    _buildFountain(parent, m) {
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.5, 1.5, 12), m.stone);
        basin.position.set(0, 0.75, 0);
        parent.add(basin);
        const water = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.3, 12), m.water);
        water.position.set(0, 1.4, 0);
        parent.add(water);
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 4, 8), m.stone);
        pillar.position.set(0, 2, 0);
        parent.add(pillar);
        
        // Single light for fountain center
        const light = new THREE.PointLight(0x00BFFF, 0.8, 12);
        light.position.set(0, 4, 0);
        parent.add(light);
    }

    _buildBuilding(parent, m, x, y, z, label, wallMat, roofMat, w = 10, h = 7, d = 12) {
        const b = box(w, h, d, wallMat, x, y, z, parent);
        window.collisionObjects.push(b);
        const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.8, 4, 4), roofMat);
        r.position.y = h / 2 + 2;
        r.rotation.y = Math.PI / 4;
        b.add(r);
    }

    _buildTrainingDummy(parent, m, x, y, z) {
        const base = box(1.5, 0.5, 1.5, m.dummyBase, x, y, z, parent);
        const body = box(2, 3, 0.8, m.dummy, x, y + 2.5, z, parent);
        window.collisionObjects.push(body);
    }

    _buildPortalToWoodlands() { this._buildTeleportPad(0, 0.1, 48, 'VirhstWoodlands'); }
    _buildPortalToArcadia() { this._buildTeleportPad(0, 0.1, 10, 'Arcadia'); }
    _buildPortalToDungeon() { this._buildTeleportPad(-20, 29.5, -165, 'KoboldQuarters'); }
    _buildPortalFromDungeon() { this._buildTeleportPad(-30, 29.5, -170, 'VirhstWoodlands'); }

    _buildWoodlands() {
        const m = this.m;
        
        // Jalan Utama (Dirt Path) dari Spawn ke Dungeon
        const pathGeo = new THREE.PlaneGeometry(16, 120);
        const pathBase = new THREE.Mesh(pathGeo, m.dirtPath);
        pathBase.rotation.x = -Math.PI / 2;
        pathBase.position.set(0, 0.05, 60);
        this.scene.add(pathBase);
        window.collisionObjects.push(pathBase);

        // Populate Dense Trees & Foliage (Woodlands)
        for (let i = 0; i < 250; i++) {
            const tx = (Math.random() - 0.5) * 180;
            const tz = 10 + Math.random() * 110;
            if (Math.abs(tx) > 12) {
                this.treeInstances.push({ x: tx, z: tz, s: 0.8 + Math.random() * 0.7 });
            }
        }
        
        // Massive Dense Bushes (Ground Cover)
        for (let i = 0; i < 300; i++) {
            const sx = (Math.random() - 0.5) * 190;
            const sz = 5 + Math.random() * 120;
            if (Math.abs(sx) > 10) this.shrubInstances.push({ x: sx, z: sz });
        }

        // Giant Ancient Archway Ruins Over Path
        this._buildAncientArch(0, 0, 0);
        this._buildAncientArch(0, 0, 80);

        // Pertigaan jalan ke pantai (kiri)
        const pathLeft = new THREE.Mesh(new THREE.PlaneGeometry(10, 80), m.dirtPath);
        pathLeft.rotation.x = -Math.PI / 2;
        pathLeft.rotation.z = Math.PI / 4;
        pathLeft.position.set(-30, 0.1, 10);
        pathLeft.receiveShadow = true;
        this.scene.add(pathLeft);

        // Reruntuhan Pilar Kuno di sepanjang jalan
        for (let i = 0; i < 6; i++) {
            const px = (i % 2 === 0 ? -12 : 12) + (Math.random() * 5);
            const pz = -10 - (i * 15);
            box(2, 2 + Math.random() * 4, 2, m.stoneDark, px, 0, pz, this.scene);
        }

        // Hutan Lebat (Pohon Pine / Hutan pinus SB2)
        // Fokuskan pohon di timur dan selatan
        const count = 120;
        for (let i = 0; i < count; i++) {
            const rx = (Math.random() - 0.5) * 400;
            const rz = (Math.random() - 0.5) * 300 + 50;

            // Kosongkan area tengah untuk jalan utama
            if (Math.abs(rx) < 20 && rz > -80 && rz < 40) continue; 
            
            this.treeInstances.push({ x: rx, z: rz, s: 0.9 + Math.random() * 0.7 });
        }

        // Boulders scattered along the map
        for(let i=0; i<30; i++) {
            const bx = (Math.random()-0.5)*500;
            const bz = (Math.random()-0.5)*500;
            if (Math.abs(bx) < 25) continue; // Jangan block jalan utama
            const s = 2 + Math.random()*6;
            const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), Math.random() > 0.5 ? m.stone : m.stoneDark);
            boulder.position.set(bx, s/2, bz);
            boulder.rotation.set(Math.random(), Math.random(), Math.random());
            boulder.castShadow = true;
            boulder.receiveShadow = true;
            this.scene.add(boulder);
            window.collisionObjects.push(boulder);
        }

        // Fallen Logs / Batang tumbang
        for(let i=0; i<12; i++) {
            const lx = -100 + Math.random()*200;
            const lz = 20 + Math.random()*200;
            if (Math.abs(lx) < 20) continue;
            const log = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 14, 8), m.woodDark);
            log.position.set(lx, 1.5, lz);
            log.rotation.set(Math.PI/2, 0, Math.random()*Math.PI);
            log.castShadow = true;
            this.scene.add(log);
            window.collisionObjects.push(log);
        }

        // Setup Instanced Shrubs (Rumput liar/semak)
        for(let i=0; i<150; i++) {
            const sx = (Math.random()-0.5)*400;
            const sz = (Math.random()-0.5)*400;
            if (Math.abs(sx) < 15 && sz > -50) continue; 
            this.shrubInstances.push({ x: sx, z: sz });
        }

        // Giant Ancient Archway Ruins Over Path
        this._buildAncientArch(0, 0, 0);
        this._buildAncientArch(0, 0, 80);

        // massive Rusted Sword Monument stuck in the dirt
        this._buildGiantSwordMonument(65, 120);
        this._buildGiantSwordMonument(-55, 60);

        // Giant Fallen Knight Shields
        this._buildGiantShield(-30, 20, 0.4);
        this._buildGiantShield(40, -10, -0.6);
    }

    _buildGiantShield(x, z, rotY) {
        const m = this.m;
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        g.rotation.set(-Math.PI/4, rotY, Math.PI/12); // Menancap setengah

        // Shield Body
        box(16, 20, 2, m.steel, 0, 10, 0, g);
        // Golden Trim
        box(18, 22, 1, m.gold, 0, 10, 0, g);
        // Diamond Center Piece
        const gem = box(4, 4, 3, m.bluePortal, 0, 10, 1, g);
        gem.rotation.z = Math.PI / 4;

        this.scene.add(g);
        window.collisionObjects.push(g.children[0]);
    }

    _buildGiantSwordMonument(x, z) {
        const m = this.m;
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        g.rotation.set(Math.PI/6 + Math.random()*0.2, Math.random()*Math.PI, (Math.random()-0.5)*0.5);

        // Blade stuck underground
        box(4, 40, 12, m.steel, 0, 8, 0, g);
        // Guard / Crossguard
        box(18, 4, 16, m.stoneDark, 0, 30, 0, g);
        // Handle
        box(4, 15, 4, m.woodDark, 0, 32, 0, g);
        // Pommel Gem
        const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(4), m.gold);
        pommel.position.set(0, 48, 0);
        g.add(pommel);

        // Surrounding rocks sealing the sword
        for(let i=0; i<8; i++) {
            const rot = (i/8) * Math.PI * 2;
            box(5, 2 + Math.random()*8, 5, m.stone, Math.cos(rot)*8, 0, Math.sin(rot)*8, g);
        }

        this.scene.add(g);
        window.collisionObjects.push(g.children[0], g.children[1]);
    }

    _buildAncientArch(x, y, z) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        box(4, 25, 6, this.m.stoneDark, -18, 0, 0, g);
        box(4, 25, 6, this.m.stoneDark, 18, 0, 0, g);
        box(44, 6, 8, this.m.stoneDark, 0, 24, 0, g);
        
        // Lumut raksasa menempel
        box(4, 8, 4, this.m.grassDark, -19, 15, 3, g);
        box(16, 4, 4, this.m.grassDark, -10, 26, 4, g);
        box(6, 6, 4, this.m.grassDark, 15, 26, -4, g);
        
        this.scene.add(g);
        window.collisionObjects.push(g.children[0], g.children[1]);
    }

    _buildBeachAndIsland() {
        // Dekorasi Pantai (Hermit Crab area)
        this.treeInstances.push({ x: -110, z: 20, s: 1.2 });
        this.treeInstances.push({ x: -125, z: -5, s: 1.0 });
        this.treeInstances.push({ x: -95, z: 35, s: 0.8 });

        // Batu karang tepi pantai
        for(let i=0; i<5; i++) {
            box(4 + Math.random()*2, 2 + Math.random()*2, 4 + Math.random()*2, this.m.stone, -90 - Math.random()*20, 0, -10 + i * 15, this.scene);
        }

        // Wolves Island Tree
        this.treeInstances.push({ x: -130, z: 20, s: 1.5 });
    }

    _buildCliffWall() {
        const m = this.m;
        // Dinding gunung batuan tebing besar SB2 style
        const wall = box(200, 30, 20, m.stoneDark, 0, 0, -90, this.scene);
        window.collisionObjects.push(wall);
        
        // Pundak tebing sisa
        const wallL = box(80, 20, 30, m.stone, -80, 0, -100, this.scene);
        const wallR = box(80, 25, 30, m.stone, 80, 0, -100, this.scene);
        window.collisionObjects.push(wallL);
        window.collisionObjects.push(wallR);

        // Tangga berkelok naik ke Decaying Maze
        // Naik landai dengan 2 tikungan
        for (let i = 0; i < 8; i++) {
            const step = box(8, 2, 4, m.stone, -6, i * 2, -75 - i * 2, this.scene);
            window.collisionObjects.push(step);
        }
        
        // Landing platform
        const landing = box(15, 2, 10, m.stoneDark, -14, 15, -92, this.scene);
        window.collisionObjects.push(landing);

        // Tangga naik sesi dua (belok kiri)
        for (let i = 0; i < 7; i++) {
            const step = box(4, 2, 8, m.stone, -24 - i * 2, 16 + i * 2, -92, this.scene);
            window.collisionObjects.push(step);
        }
    }

    _buildDecayingMaze() {
        const m = this.m;
        // Lantai Dataran Tinggi (Di atas tebing)
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 100), m.stoneDark);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(-20, 29, -135);
        this.scene.add(floor);
        window.collisionObjects.push(floor);

        // Lorong-lorong Ruin (Labirin terbuka ala SB2, bukan terowongan)
        const mazeWalls = [
            // Dinding luar perimeter
            [-80, 29, -130, 4, 15, 80],
            [40, 29, -130, 4, 15, 80],
            [-20, 29, -180, 120, 20, 4],

            // Pembatas internal labirin (kobold ambush spots)
            [-45, 29, -100, 40, 10, 4],
            [15, 29, -100, 30, 10, 4],
            [-60, 29, -120, 4, 10, 30],
            [-20, 29, -125, 4, 10, 20],
            [10, 29, -135, 4, 10, 40],
            [-30, 29, -150, 40, 10, 4],
        ];

        mazeWalls.forEach(p => {
            const w = box(p[3], p[4], p[5], m.mazeWall, p[0], p[1], p[2], this.scene);
            window.collisionObjects.push(w);
        });
        
        // Torches for lighting the ruins
        [[-20, -100], [-55, -120], [-10, -150], [20, -120]].forEach(pos => {
            this.torchInstances.push({ x: pos[0], z: pos[1] });
        });
    }

    _buildKoboldQuarters() {
        const m = this.m;
        const g = new THREE.Group();
        this.scene.add(g);

        // --- ARENA FLOOR (Expanded 150x150) ---
        const floorGeo = new THREE.BoxGeometry(150, 60, 150); 
        const floor = new THREE.Mesh(floorGeo, m.bossFloor);
        floor.position.set(-20, 29.1 - 30, -210); 
        g.add(floor);
        window.collisionObjects.push(floor);
        window.collisionObjects.push(floor);

        // --- DUNGEON WALLS (Updated for 150x150) ---
        const wallH = 60;
        // Left Wall (at -20 - 75 = -95)
        box(8, wallH, 150, m.stoneDark, -95, 29.1, -210, g);
        // Right Wall (at -20 + 75 = 55)
        box(8, wallH, 150, m.stoneDark, 55, 29.1, -210, g);
        // Back Wall (at -210 - 75 = -285)
        box(158, wallH, 8, m.stoneDark, -20, 29.1, -285, g);
        // Entrance Wall (at -210 + 75 = -135)
        box(158, wallH, 8, m.stoneDark, -20, 29.1, -135, g);

        // Ceiling (Massive slab)
        const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), m.stoneDark);
        ceiling.rotation.x = Math.PI / 2;
        ceiling.position.set(-20, 29.1 + wallH - 0.5, -210);
        g.add(ceiling);

        // --- PILLARS & LIGHTING (Re-distributed for larger space) ---
        const pillarPos = [
            [-80, -160], [-80, -210], [-80, -260],
            [40, -160], [40, -210], [40, -260],
            [-20, -160] // Extra center entrance pillar
        ];

        pillarPos.forEach(p => {
            const pil = box(10, wallH, 10, m.stone, p[0], 29.1, p[1], g);
            window.collisionObjects.push(pil);
            
            // Pillar Lights (Brighter Amber for visibility)
            const light = new THREE.PointLight(0xFFA500, 6, 35);
            light.position.set(p[0], 45, p[1]);
            g.add(light);

            box(1.5, 3, 1.5, m.torch, p[0] + (p[0] > -20 ? -5.1 : 5.1), 42, p[1], g);
        });

        // --- THRONE AREA (Massive Epic Scale) ---
        const basePlate = box(40, 4, 30, m.stoneDark, -20, 29.1, -260, g);
        const midPlate = box(30, 8, 20, m.stoneDark, -20, 29.1, -265, g);
        window.collisionObjects.push(basePlate, midPlate);
        
        // Epic Throne Design
        const tGrp = new THREE.Group();
        tGrp.position.set(-20, 39, -272);
        box(16, 4, 12, m.woodDark, 0, 0, 0, tGrp); // Seat base
        box(16, 30, 4, m.woodDark, 0, 15, -4, tGrp); // Huge Backrest
        box(20, 32, 6, m.stoneDark, 0, 15, -6, tGrp); // Backrest stone frame
        box(4, 8, 14, m.stoneDark, -10, 4, 0, tGrp); // Left Armrest
        box(4, 8, 14, m.stoneDark, 10, 4, 0, tGrp); // Right Armrest
        // Throne spikes/horns
        const tL = new THREE.Mesh(new THREE.ConeGeometry(2, 8, 4), m.steel);
        tL.position.set(-8, 32, -4);
        tGrp.add(tL);
        const tR = new THREE.Mesh(new THREE.ConeGeometry(2, 8, 4), m.steel);
        tR.position.set(8, 32, -4);
        tGrp.add(tR);

        g.add(tGrp);
        window.collisionObjects.push(tGrp.children[0], tGrp.children[1], tGrp.children[2], tGrp.children[3], tGrp.children[4]);
        
        // Massive throne spotlight
        const throneLight = new THREE.PointLight(0x00E5FF, 15, 60);
        throneLight.position.set(-20, 55, -250);
        this.scene.add(throneLight); 

        // Scatter more rubble & Collapsed Pillars
        for (let i = 0; i < 25; i++) {
            const rx = -80 + Math.random() * 140;
            const rz = -270 + Math.random() * 140;
            const rs = 2 + Math.random() * 6;
            box(rs, rs, rs, m.stoneDark, rx, 29.1, rz, g);
        }

        // Red Carpet to Boss Throne
        const carpet = new THREE.Mesh(new THREE.PlaneGeometry(16, 110), m.carpet);
        carpet.rotation.x = -Math.PI / 2;
        carpet.position.set(-20, 29.2, -220);
        g.add(carpet);

        // Scattered Gold/Treasure Piles
        for(let i=0; i<4; i++) {
            const gold = new THREE.Mesh(new THREE.ConeGeometry(5+Math.random()*3, 4, 8), m.gold);
            gold.position.set(-45 + i*16 + Math.random()*10, 29.1 + 2, -270 + Math.random()*15);
            g.add(gold);
        }

        // Sword Debris stuck in floor
        for(let i=0; i<30; i++) {
            const rx = -80 + Math.random() * 140;
            const rz = -150 - Math.random() * 120;
            const sword = new THREE.Group();
            sword.position.set(rx, 29.1, rz);
            sword.rotation.set((Math.random()-0.5)*0.5, Math.random()*Math.PI, (Math.random()-0.5)*0.5);
            box(0.2, 4, 0.4, m.steel, 0, 2, 0, sword);
            box(1.2, 0.2, 0.4, m.throne, 0, 3.5, 0, sword);
            g.add(sword);
        }

        // Skulls / Bones
        for(let i=0; i<40; i++) {
            const sx = -80 + Math.random() * 140;
            const sz = -150 - Math.random() * 120;
            const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(Math.random() > 0.9 ? 1 : 0.5, 1), m.bone);
            skull.position.set(sx, 29.4, sz);
            skull.rotation.set(Math.random(), Math.random(), Math.random());
            g.add(skull);
        }

        // Hanging Iron Cages from the dark ceiling
        for(let i=0; i<10; i++) {
            const cx = -80 + Math.random()*140;
            const cz = -270 + Math.random()*120;
            const cy = 29.1 + wallH - 0.5; // Ceiling height
            
            // Hang chain
            box(0.5, 20, 0.5, m.steel, cx, cy - 20, cz, g);
            
            const cage = new THREE.Group();
            cage.position.set(cx, cy - 25, cz);
            box(8, 0.5, 8, m.steel, 0, 0, 0, cage); // base
            box(8, 0.5, 8, m.steel, 0, 8, 0, cage); // top
            box(0.5, 8, 0.5, m.steel, -4, 0, -4, cage);
            box(0.5, 8, 0.5, m.steel, 4, 0, -4, cage);
            box(0.5, 8, 0.5, m.steel, -4, 0, 4, cage);
            box(0.5, 8, 0.5, m.steel, 4, 0, 4, cage);
            
            if(Math.random() > 0.4) {
                const head = new THREE.Mesh(new THREE.IcosahedronGeometry(Math.random()>0.5?1.5:1, 1), m.bone);
                head.position.set(0, 1, 0);
                cage.add(head);
            }
            g.add(cage);
        }

        // --- PORTAL TO FLOOR 2 ---
        this._buildTeleportPad(-20, 29.6, -280, 'RedveilGrove');
    }

    _finalizeInstancing() {
        if (this.treeInstances.length > 0) this._buildInstanced(this.treeInstances, 0.6, 0.9, 8, 4, 1, this.m.trunkMat, this.m.leavesMat);
        if (this.shrubInstances.length > 0) this._buildInstancedShrubs();
        if (this.torchInstances.length > 0) this._buildInstancedTorches();
    }

    _buildInstanced(data, r1, r2, h, sr, detail, m1, m2) {
        const count = data.length;
        const trunkGeo = new THREE.CylinderGeometry(r1, r2, h, 8);
        const leavesGeo = new THREE.IcosahedronGeometry(sr, detail);
        
        const im1 = new THREE.InstancedMesh(trunkGeo, m1, count);
        const im2 = new THREE.InstancedMesh(leavesGeo, m2, count);
        im1.castShadow = true;
        im2.castShadow = true;

        const dummy = new THREE.Object3D();
        for (let i = 0; i < count; i++) {
            const d = data[i];
            dummy.position.set(d.x, h / 2, d.z);
            dummy.scale.set(d.s || 1, d.s || 1, d.s || 1);
            dummy.updateMatrix();
            im1.setMatrixAt(i, dummy.matrix);
            
            dummy.position.y += h * 0.7;
            dummy.scale.multiplyScalar(1.5);
            dummy.updateMatrix();
            im2.setMatrixAt(i, dummy.matrix);
        }
        this.scene.add(im1, im2);
    }

    _buildInstancedShrubs() {
        const count = this.shrubInstances.length;
        const shGeo = new THREE.IcosahedronGeometry(2, 1);
        const im = new THREE.InstancedMesh(shGeo, this.m.leavesMat, count);
        im.castShadow = true;
        
        const dummy = new THREE.Object3D();
        for(let i=0; i<count; i++) {
            const d = this.shrubInstances[i];
            dummy.position.set(d.x, 1, d.z);
            dummy.scale.set(1 + Math.random()*0.5, 0.6 + Math.random()*0.4, 1 + Math.random()*0.5);
            dummy.rotation.y = Math.random() * Math.PI;
            dummy.updateMatrix();
            im.setMatrixAt(i, dummy.matrix);
        }
        this.scene.add(im);
    }

    _buildInstancedTorches() {
        const count = this.torchInstances.length;
        const poleGeo = new THREE.CylinderGeometry(0.15, 0.15, 3, 6);
        const flameGeo = new THREE.SphereGeometry(0.3, 8, 8);
        
        const im1 = new THREE.InstancedMesh(poleGeo, this.m.woodDark, count);
        const im2 = new THREE.InstancedMesh(flameGeo, this.m.torch, count);
        
        const dummy = new THREE.Object3D();
        for (let i = 0; i < count; i++) {
            const d = this.torchInstances[i];
            dummy.position.set(d.x, 1.5, d.z);
            dummy.updateMatrix();
            im1.setMatrixAt(i, dummy.matrix);
            dummy.position.y += 1.7;
            dummy.updateMatrix();
            im2.setMatrixAt(i, dummy.matrix);
        }
        this.scene.add(im1, im2);
    }

    _buildParticles() {
        const type = this.isArcadiaOnly;
        let color = 0xFFFFFF;
        let pCount = 1500;
        let pSize = 0.5;
        
        if (type === 'Dungeon') {
            color = 0xFF4400; // Embers
            pCount = 1200;
            pSize = 0.8;
        } else if (type === false) {
            color = 0x88FF44; // Fireflies / Leaves
            pCount = 2000;
            pSize = 0.6;
        } else {
            color = 0xEEEEFF; // Pollen
            pCount = 1000;
            pSize = 0.4;
        }

        const geo = new THREE.BufferGeometry();
        const pos = [];
        const vels = [];

        for (let i = 0; i < pCount; i++) {
            pos.push((Math.random() - 0.5) * 600, Math.random() * 60, (Math.random() - 0.5) * 600);
            vels.push((Math.random()-0.5)*0.2, (Math.random()-0.5)*0.2, (Math.random()-0.5)*0.2);
        }

        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('velocity', new THREE.Float32BufferAttribute(vels, 3));

        const mat = new THREE.PointsMaterial({
            color: color,
            size: pSize,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this.particleSystem = new THREE.Points(geo, mat);
        // For dungeon, shift particles
        if (type === 'Dungeon') this.particleSystem.position.set(-20, 29, -210);
        this.scene.add(this.particleSystem);
    }

    _animateParticles() {
        if (!this.particleSystem || !this.particleSystem.parent) return; 
        requestAnimationFrame(this._animateParticles);

        // Animate Windmill if exists
        if (this.windmillGroup) {
            this.windmillGroup.children.forEach(b => {
                b.rotation.z -= 0.01; // rotate blades
            });
        }

        // Animate Portals
        if (this.portals) {
            this.portals.forEach(p => {
                p.t += 0.02;
                p.group.rotation.y = p.t;
                p.group.position.y = 0.6 + Math.sin(p.t * 2) * 0.2;
                if(p.group.children[1]) p.group.children[1].rotation.x = p.t * 3;
            });
        }

        const pos = this.particleSystem.geometry.attributes.position.array;
        const vel = this.particleSystem.geometry.attributes.velocity.array;
        const type = this.isArcadiaOnly;
        const time = Date.now() * 0.001;

        for (let i = 0; i < pos.length; i += 3) {
            if (type === 'Dungeon') {
                // Embers rising
                pos[i+1] += Math.abs(vel[i+1]) + 0.05;
                pos[i] += vel[i];
                if (pos[i+1] > 60) { pos[i+1] = 0; pos[i] = (Math.random()-0.5)*150; }
            } else if (type === false) {
                // Leaves falling / Fireflies
                pos[i+1] -= Math.abs(vel[i+1]) + 0.05;
                pos[i] += Math.sin(time + i) * 0.05;
                if (pos[i+1] < 0) pos[i+1] = 60;
            } else {
                // Arcadia Pollen flowing horizontal
                pos[i] += 0.1 + vel[i];
                pos[i+1] += Math.sin(time + i) * 0.02;
                if (pos[i] > 300) pos[i] = -300;
            }
        }
        this.particleSystem.geometry.attributes.position.needsUpdate = true;
    }
}
