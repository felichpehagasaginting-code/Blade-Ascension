import * as THREE from 'three';
import { Input } from './Input.js';
// Floor1Map di-load dari main.js

/**
 * Manajer State Game Advanced, Scene, dan Game Loop
 */
export class Game {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: "high-performance", 
            precision: "highp",                  
            stencil: false,                      
            depth: true,
            logarithmicDepthBuffer: false         // Optimized: Matikan karena merusak performa di GPU mobile/menengah
        });

        // Optimasi Rendering Loop - Kap pixel ratio untuk mencegah overhead resolusi retina
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; 
        this.renderer.sortObjects = true; // Diaktifkan kembali untuk transparansi yang benar (Alpha map)
        this.renderer.outputEncoding = THREE.sRGBEncoding; // Gamma correction standar modern

        this.input = new Input(); 
        document.getElementById('game-container').appendChild(this.renderer.domElement);

        // Environment/Map di-load dari main.js (Floor1Map)

        this.updatables = [];
        window.addEventListener('resize', this.onWindowResize.bind(this));

        console.log('[DEBUG] Game Engine (World Expansion) Ready');

        // ==========================================
        // DETEKSI MOBILE & TOUCH UI
        // ==========================================
        this._setupMobileAutoDetect();

        // ==========================================
        // DETEKSI GPU RENDERING (SOFTWARE VS HARDWARE)
        // ==========================================
        const gl = this.renderer.getContext();
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
            const vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
            const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
            console.log(`[GPU INFO] Vendor: ${vendor}`);
            console.log(`[GPU INFO] Renderer: ${renderer}`);

            const isSoftwareRenderer = /swiftshader|llvmpipe|software/i.test(renderer);
            const isIntel = /intel/i.test(renderer) && !/nvidia|rx|radeon/i.test(renderer);

            if (isSoftwareRenderer) {
                this._showGPUWarning("CPU / Software", renderer);
            } else if (isIntel) {
                // RTX tidak kerja, browser pakai Intel iGPU
                this._showGPUWarning("Integrated GPU (Intel)", renderer);
            }
        }
    }

    _setupMobileAutoDetect() {
        const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
        const mobileUI = document.getElementById('mobile-ui');
        
        if (isTouch && mobileUI) {
            mobileUI.style.display = 'block';
            console.log('[DEBUG] Mobile Device Detected — UI Enabled');
        }

        // Jika terdeteksi pergerakan joystick, pastikan UI muncul (fail-safe)
        window.addEventListener('touchstart', () => {
            if (mobileUI && mobileUI.style.display === 'none') {
                mobileUI.style.display = 'block';
            }
        }, { once: true });
    }

    _showGPUWarning(type, name) {
        const div = document.createElement('div');
        div.style.cssText = `
            position: fixed; top: 10%; left: 50%; transform: translateX(-50%); 
            background: rgba(200, 0, 0, 0.9); color: white; padding: 25px; 
            font-family: 'Outfit', sans-serif; border-radius: 10px; z-index: 100000;
            box-shadow: 0 0 20px red; text-align: center; max-width: 600px; border: 2px solid white;
        `;
        div.innerHTML = `
            <h2 style="margin:0 0 10px 0; color: #FFF;">⚠️ PERINGATAN GPU ⚠️</h2>
            <p style="font-size: 16px;">Browser Anda saat ini dirender menggunakan <b>${type}</b>.<br>
            (<span style="color:#FFD700">${name}</span>)</p>
            <p style="font-size: 14px; text-align: left; background: #333; padding: 10px; border-radius: 5px;">
                <b>Solusi untuk OS LINUX Anda:</b><br><br>
                1. Buka <b>chrome://flags</b> (Chrome/Brave) atau <b>about:config</b> (Firefox)<br>
                2. Cari & aktifkan: <b>Override software rendering list</b> (#ignore-gpu-blocklist)<br>
                3. Pastikan "Hardware Acceleration" <b>diaktifkan</b> di Settings browser Anda.<br>
                4. Jika memakai laptop dual-GPU (Intel+RTX), tutup browser Anda dan jalankan lewat terminal dengan perintah:<br>
                <code style="color:#00E5FF;">prime-run google-chrome</code> atau <br>
                <code style="color:#00E5FF;">__NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia google-chrome</code><br><br>
                <i>Refresh halaman ini setelah hardware acceleration aktif!</i>
            </p>
            <button onclick="this.parentElement.remove()" style="padding: 10px 20px; font-weight:bold; cursor:pointer; background:white; color:red; border:none; border-radius:5px;">Sembunyikan Peringatan</button>
        `;
        document.body.appendChild(div);
    }



    addUpdatable(object) {
        this.updatables.push(object);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    start() {
        let lastTime = performance.now();
        const animate = (time) => {
            const deltaTime = (time - lastTime) / 1000;
            lastTime = time;

            // Limit deltaTime agar tidak melonjak saat tab tidak aktif
            const dt = Math.min(deltaTime, 0.1);

            for (const object of this.updatables) {
                if (object.update) object.update(dt, this.camera);
            }

            this.renderer.render(this.scene, this.camera);
            requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
    }
}
