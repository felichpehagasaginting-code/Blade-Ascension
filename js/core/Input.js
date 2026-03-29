/**
 * Manajer Input untuk kontrol keyboard dan mouse
 */
export class Input {
    constructor() {
        this.keys = {};
        this.lastKeys = {};
        this.mouse = {
            x: 0,
            y: 0,
            deltaX: 0,
            deltaY: 0,
            wheelDelta: 0,
            left: false,
            right: false
        };

        // --- MOBILE / TOUCH STATE ---
        this.isTouch = false;
        this.joystick = { x: 0, y: 0, active: false };
        this._setupTouchEvents();
        this._setupMobileButtons();

        // --- SHIFT LOCK STATE ---
        this.isShiftLocked = false;

        // Event listener untuk keyboard
        window.addEventListener('keydown', (e) => {
            if (e.code === 'ShiftLeft' || e.code === 'ControlLeft') {
                if (!this.keys[e.code]) {
                    this.toggleShiftLock();
                }
            }
            this.keys[e.code] = true;
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // Event listener untuk mouse
        window.addEventListener('mousemove', (e) => {
            // Posisi normalisasi (-1 ke 1)
            this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
            
            // Pergerakan Delta (untuk Rotasi Kamera)
            this.mouse.deltaX = e.movementX || 0;
            this.mouse.deltaY = e.movementY || 0;
        });

        window.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.mouse.left = true;
            if (e.button === 2) {
                this.mouse.right = true;
                // ROBLOX FEEL: Kunci kursor saat klik kanan ditahan
                document.body.requestPointerLock();
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouse.left = false;
            if (e.button === 2) {
                this.mouse.right = false;
                // Kembalikan kursor
                document.exitPointerLock();
            }
        });

        // Mencegah menu konteks klik kanan
        window.addEventListener('contextmenu', (e) => e.preventDefault());

        // Kamera Zoom In/Out
        window.addEventListener('wheel', (e) => {
            this.mouse.wheelDelta = e.deltaY;
        });
    }

    toggleShiftLock() {
        this.isShiftLocked = !this.isShiftLocked;
        const cursor = document.getElementById('shift-lock-cursor');
        if (cursor) {
            if (this.isShiftLocked) {
                cursor.style.display = 'block';
                cursor.classList.add('active');
                if (!this.isTouch) document.body.requestPointerLock();
            } else {
                cursor.style.display = 'none';
                cursor.classList.remove('active');
                if (!this.isTouch) document.exitPointerLock();
            }
        }
    }

    _setupTouchEvents() {
        const ring = document.getElementById('joystick-base');
        const knob = document.getElementById('joystick-knob');
        if (!ring || !knob) return;

        let joystickTouchId = null;
        let cameraTouchId = null;
        let lastTouchX = 0;
        let lastTouchY = 0;

        const updateJoystick = (touch) => {
            const rect = ring.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const dx = touch.clientX - centerX;
            const dy = touch.clientY - centerY;
            const dist = Math.sqrt(dx*dx + dy*dy);
            const maxDist = rect.width / 2;
            const angle = Math.atan2(dy, dx);
            const moveDist = Math.min(dist, maxDist);

            this.joystick.x = (moveDist / maxDist) * Math.cos(angle);
            this.joystick.y = (moveDist / maxDist) * Math.sin(angle);
            this.joystick.active = true;
            knob.style.transform = `translate(${this.joystick.x * (rect.width/3)}px, ${this.joystick.y * (rect.height/3)}px)`;
        };

        window.addEventListener('touchstart', (e) => {
            for (let i = 0; i < e.changedTouches.length; i++) {
                const touch = e.changedTouches[i];
                // Area Joystick (Sisi Kiri)
                if (touch.clientX < window.innerWidth / 2) {
                    if (joystickTouchId === null) {
                        joystickTouchId = touch.identifier;
                        updateJoystick(touch);
                        this.isTouch = true;
                    }
                } else {
                    // Area Kamera (Sisi Kanan)
                    if (cameraTouchId === null && !e.target.closest('.mobile-btn')) {
                        cameraTouchId = touch.identifier;
                        lastTouchX = touch.clientX;
                        lastTouchY = touch.clientY;
                        this.mouse.right = true;
                    }
                }
            }
        }, { passive: false });

        window.addEventListener('touchmove', (e) => {
            e.preventDefault();
            for (let i = 0; i < e.changedTouches.length; i++) {
                const touch = e.changedTouches[i];
                if (touch.identifier === joystickTouchId) {
                    updateJoystick(touch);
                } else if (touch.identifier === cameraTouchId) {
                    this.mouse.deltaX = (touch.clientX - lastTouchX) * 2.0;
                    this.mouse.deltaY = (touch.clientY - lastTouchY) * 2.0;
                    lastTouchX = touch.clientX;
                    lastTouchY = touch.clientY;
                }
            }
        }, { passive: false });

        window.addEventListener('touchend', (e) => {
            for (let i = 0; i < e.changedTouches.length; i++) {
                const touch = e.changedTouches[i];
                if (touch.identifier === joystickTouchId) {
                    joystickTouchId = null;
                    this.joystick.active = false;
                    this.joystick.x = 0;
                    this.joystick.y = 0;
                    knob.style.transform = `translate(0px, 0px)`;
                } else if (touch.identifier === cameraTouchId) {
                    cameraTouchId = null;
                    this.mouse.right = false;
                }
            }
        });
    }

    _setupMobileButtons() {
        const bind = (id, code) => {
            const btn = document.getElementById(id);
            if (!btn) return;
            btn.addEventListener('touchstart', (e) => { 
                e.preventDefault(); 
                this.keys[code] = true; 
                if (code === 'LeftClick') this.mouse.left = true;
            });
            btn.addEventListener('touchend', (e) => { 
                this.keys[code] = false; 
                if (code === 'LeftClick') this.mouse.left = false;
            });
        };

        bind('btn-attack', 'LeftClick');
        bind('btn-roll',   'KeyC');
        bind('btn-sprint', 'ShiftLeft');
        bind('btn-skill-1', 'Digit1');
        bind('btn-skill-2', 'Digit2');
        bind('btn-skill-3', 'Digit3');
    }

    /**
     * Mengecek apakah sebuah tombol sedang ditekan
     * @param {string} code - Kode tombol (misal: 'KeyW', 'Space')
     * @returns {boolean}
     */
    isKeyDown(code) {
        return !!this.keys[code];
    }

    /**
     * Mengecek apakah sebuah tombol baru saja ditekan di frame ini
     * @param {string} code 
     * @returns {boolean}
     */
    isKeyPressed(code) {
        return !!this.keys[code] && !this.lastKeys[code];
    }

    /**
     * Consume delta untuk mencegah pergerakan berlebih di frame berikutnya
     */
    update() {
        // Simpan state keys untuk frame berikutnya
        this.lastKeys = { ...this.keys };
        
        this.mouse.deltaX = 0;
        this.mouse.deltaY = 0;
        this.mouse.wheelDelta = 0;
    }
}
