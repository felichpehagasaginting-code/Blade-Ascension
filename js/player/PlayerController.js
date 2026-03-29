import * as THREE from 'three';

/**
 * =============================================================
 * PLAYER CONTROLLER — 100% Sesuai Swordburst 2
 * =============================================================
 * FIX: Sprint stamina drain continuous (7% max/s saat lari)
 * FIX: Spirit Dash = 25% flat cost (bukan %)
 * FIX: Roll = 15% flat cost + I-Frames
 * Tetap: Block F key, orbit camera, gravity
 * =============================================================
 */
export class PlayerController {
    constructor(player, camera, input, scene) {
        this.player = player;
        this.camera = camera;
        this.input  = input;
        this.scene  = scene;
        this.stats  = player.stats;

        // --- GROUND DETECTION (RAYCASTER) ---
        this.raycaster = new THREE.Raycaster();
        this.raycaster.ray.direction.set(0, -1, 0);

        // Kecepatan gerak (SB2: walk speed base)
        this.moveSpeed       = 8.0;
        this.sprintMultiplier = 1.6;

        // --- CAMERA ORBIT ---
        this.cameraDistance = 7.0;
        this.theta = 0;     // Horizontal (Yaw)
        this.phi   = Math.PI / 4; // Vertical (Pitch)

        // --- PHYSICS ---
        this.velocityY  = 0;
        this.gravity    = -28.0;
        this.jumpForce  = 12.0;
        this.isGrounded = true;

        // --- ROLL / DASH STATE ---
        this.isRolling    = false;
        this.rollTimer    = 0;
        this.ROLL_DURATION = 0.35; // detik
        this.ROLL_SPEED   = 22.0;

        // Cooldown dash (Spirit Dash)
        this.dashOnCooldown = false;
        this.DASH_COOLDOWN  = 3.0; // detik
        this.dashCooldownTimer = 0;

        // --- SPRINT STATE ---
        this.isSprinting = false;
        this.SPRINT_DRAIN_RATE = 7.0; // % max stamina per detik (SB2 accurate)

        // --- BLOCK ---
        this.blockIndicator = document.getElementById('block-indicator') || this._createBlockIndicator();

        // --- SCREEN SHAKE (SB2 Impact Feel) ---
        this.shakeIntensity = 0;
        this.shakeTimer     = 0;
        this.shakeOffset    = new THREE.Vector3();

        // Inisialisasi kamera
        this._updateCamera(0);

        console.log('[DEBUG] PlayerController (Sprint 7%/s, Roll I-Frames, F=Block, Shake Ready)');
    }

    _createBlockIndicator() {
        const el = document.createElement('div');
        el.id = 'block-indicator';
        el.style.cssText = `
            position: fixed; bottom: 110px; left: 50%;
            transform: translateX(-50%) skewX(-10deg);
            background: rgba(0,0,0,0.75);
            border: 1px solid #3498DB;
            color: #3498DB;
            padding: 6px 18px;
            font-size: 14px; font-weight: 700;
            letter-spacing: 2px;
            text-transform: uppercase;
            pointer-events: none;
            display: none;
            z-index: 500;
            font-family: 'Outfit', sans-serif;
            text-shadow: 0 0 8px rgba(52,152,219,0.6);
        `;
        el.textContent = '🛡️ BLOCKING';
        document.body.appendChild(el);
        return el;
    }

    update(deltaTime) {
        this._handleCameraRotation();
        this._handleMovement(deltaTime);
        this._updateCamera(deltaTime);

        // Update dash cooldown
        if (this.dashOnCooldown) {
            this.dashCooldownTimer -= deltaTime;
            if (this.dashCooldownTimer <= 0) {
                this.dashOnCooldown = false;
                this.dashCooldownTimer = 0;
            }
        }

        this.input.update();
    }

    _handleCameraRotation() {
        if (this.input.mouse.right || this.input.isShiftLocked) {
            this.theta -= this.input.mouse.deltaX * 0.003;
            this.phi   -= this.input.mouse.deltaY * 0.003;
            this.phi    = Math.max(0.08, Math.min(Math.PI * 0.47, this.phi));
        }

        if (this.input.mouse.wheelDelta !== 0) {
            this.cameraDistance += this.input.mouse.wheelDelta * 0.02;
            this.cameraDistance  = Math.max(3.0, Math.min(20.0, this.cameraDistance));
        }
    }

    _handleMovement(deltaTime) {
        let inputX = (this.input.isKeyDown('KeyD') ? 1 : 0) - (this.input.isKeyDown('KeyA') ? 1 : 0);
        let inputZ = (this.input.isKeyDown('KeyS') ? 1 : 0) - (this.input.isKeyDown('KeyW') ? 1 : 0);
        
        // --- MOBILE JOYSTICK BLENDING ---
        if (this.input.joystick.active) {
            inputX = this.input.joystick.x;
            inputZ = this.input.joystick.y;
        }

        const hasInput = (Math.abs(inputX) > 0.05 || Math.abs(inputZ) > 0.05);

        // ==========================================
        // BLOCK — Tombol F (SB2 style: immobilize)
        // ==========================================
        const wasBlocking        = this.stats.isBlocking;
        this.stats.isBlocking    = this.input.isKeyDown('KeyF') && this.stats.currentStamina > 0;
        this.player.isBlocking   = this.stats.isBlocking;

        if (this.blockIndicator) {
            this.blockIndicator.style.display = this.stats.isBlocking ? 'block' : 'none';
        }

        // Saat blocking, hanya gravitasi yang berjalan
        if (this.stats.isBlocking) {
            this._handleJumpGravity(deltaTime);
            this.stats.updateStamina(deltaTime, false);
            if (this.player.updateAnimation) this.player.updateAnimation(deltaTime, false, 0, false);
            return;
        }

        // Gravitasi
        this._handleJumpGravity(deltaTime);

        // ==========================================
        // SHEATHE — Q key
        // ==========================================
        if (this.input.isKeyPressed('KeyQ')) {
            this.player.toggleSheathe();
        }

        // ==========================================
        // ROLL — C key (I-Frames 0.5s)
        // ==========================================
        if (this.input.isKeyPressed('KeyC') && !this.isRolling) {
            if (this.stats.useStamina(15)) { // 15% flat cost
                this.isRolling = true;
                this.rollTimer = this.ROLL_DURATION;
                this.stats.activateIFrames(0.5); // 0.5s I-Frames
            }
        }

        // ==========================================
        // SPIRIT DASH — E key (Level 70, 25% stamina)
        // ==========================================
        if (this.input.isKeyPressed('KeyE') && !this.dashOnCooldown) {
            if (this.stats.currentLevel >= 70 && this.stats.useStamina(25)) {
                const dashDir = new THREE.Vector3(0, 0, 1).applyQuaternion(this.player.quaternion);
                this.player.position.add(dashDir.multiplyScalar(14));
                this.dashOnCooldown   = true;
                this.dashCooldownTimer = this.DASH_COOLDOWN;
                console.log('[DEBUG] Spirit Dash! (25 stamina, 3s CD)');
            }
        }

        // Proses roll
        if (this.isRolling) {
            this.rollTimer -= deltaTime;
            if (this.rollTimer <= 0) this.isRolling = false;

            const rollDir = new THREE.Vector3(0, 0, 1).applyQuaternion(this.player.quaternion);
            this.player.position.add(rollDir.multiplyScalar(this.ROLL_SPEED * deltaTime));

            if (this.player.updateAnimation) this.player.updateAnimation(deltaTime, true, this.ROLL_SPEED, false);
            this.stats.updateStamina(deltaTime, true);
            return;
        }

        // ==========================================
        // SPRINT — Shift (drain 7%/s = SB2 accurate)
        // ==========================================
        this.isSprinting = this.input.isKeyDown('ShiftLeft') && hasInput && this.stats.currentStamina > 0;

        const isSkillLocked = this.player.skills ? this.player.skills.isSkillActive : false;

        if (this.isSprinting) {
            // Drain stamina 7% per detik saat sprint
            const drain = (this.SPRINT_DRAIN_RATE / 100) * this.stats.maxStamina * deltaTime;
            this.stats.currentStamina = Math.max(0, this.stats.currentStamina - drain);
            this.stats.lastStaminaActionTime = Date.now();
        }

        this.stats.updateStamina(deltaTime, this.isSprinting, isSkillLocked);

        const currentSpeed = this.moveSpeed * (this.isSprinting ? this.sprintMultiplier : 1.0);

        if (this.player.updateAnimation) {
            this.player.updateAnimation(deltaTime, hasInput, hasInput ? currentSpeed : 0, this.isSprinting);
        }

        // Gerak horizontal
        if (hasInput) {
            const moveDir    = new THREE.Vector3(inputX, 0, inputZ).normalize();
            
            let targetRot = 0;
            if (this.input.isShiftLocked) {
                targetRot = this.theta + Math.PI; // Karakter mengarah ke depan menjauhi kamera
            } else {
                targetRot  = Math.atan2(moveDir.x, moveDir.z) + this.theta;
            }

            this.player.rotation.y = THREE.MathUtils.lerp(
                this.player.rotation.y, targetRot, 15 * deltaTime
            );

            // Arah gerak (velocity) tetap sesuai tombol WASD
            const moveAngle = Math.atan2(moveDir.x, moveDir.z) + this.theta;
            const velocity = new THREE.Vector3(
                Math.sin(moveAngle) * currentSpeed * deltaTime,
                0,
                Math.cos(moveAngle) * currentSpeed * deltaTime
            );
            this.player.position.add(velocity);
        } else if (this.input.isShiftLocked) {
            // Tetap putar badan ngikut kamera walau ga gerak
            this.player.rotation.y = THREE.MathUtils.lerp(
                this.player.rotation.y, this.theta + Math.PI, 15 * deltaTime
            );
        }
    }

    _handleJumpGravity(deltaTime) {
        if (this.input.isKeyDown('Space') && this.isGrounded) {
            this.velocityY  = this.jumpForce;
            this.isGrounded = false;
        }

        // Optimized Floor Height check via Raycast (SB2 Accurate gravity/collision)
        let floorHeight = 0;
        
        const collisionTarget = window.collisionObjects || (window.gameMapGroup ? window.gameMapGroup.children : []);
        
        if (collisionTarget.length > 0) {
            // Pre-allocate rayOrigin to avoid GC collection in high-frequency loop
            if (!this._rayOrigin) this._rayOrigin = new THREE.Vector3();
            this._rayOrigin.copy(this.player.position);
            this._rayOrigin.y += 2.0; 

            this.raycaster.ray.origin.copy(this._rayOrigin);
            this.raycaster.far = 30.0; // Reasonable distance for collision
            
            // Intersect only objects in the cached collision layer (much faster)
            const intersects = this.raycaster.intersectObjects(collisionTarget, true);
            let validHit = null;
            
            for (let i = 0; i < intersects.length; i++) {
                const object = intersects[i].object;
                if (!object.userData.isTeleport && !object.userData.isZoneTrigger) {
                    validHit = intersects[i];
                    break;
                }
            }

            if (validHit) {
                floorHeight = validHit.point.y;
            }
        }
        
        // Terapkan Physics Y-Axis
        this.velocityY += this.gravity * deltaTime;
        const nextY = this.player.position.y + this.velocityY * deltaTime;

        // Snapping and grounded detection
        if (nextY <= floorHeight) {
            this.player.position.y = floorHeight;
            this.velocityY  = 0;
            this.isGrounded = true;
        } else {
            // Check if walking up stairs smoothly
            if (this.isGrounded && floorHeight > this.player.position.y && floorHeight - this.player.position.y < 3.0) {
                this.player.position.y = THREE.MathUtils.lerp(this.player.position.y, floorHeight, 15 * deltaTime);
            } else {
                this.player.position.y = nextY;
                if (this.player.position.y > floorHeight + 0.1) {
                    this.isGrounded = false;
                }
            }
        }
    }

    /**
     * Efek Goncangan Kamera (Screen Shake)
     * @param {number} intensity - Besaran getaran (0.1 - 0.5 biasa, >1 kuat)
     * @param {number} duration - Durasi dalam detik
     */
    shake(intensity, duration) {
        this.shakeIntensity = intensity;
        this.shakeTimer     = duration;
    }

    _applyScreenShake(deltaTime) {
        if (this.shakeTimer > 0) {
            this.shakeTimer -= deltaTime;
            const progress = this.shakeTimer / 0.5; // Normalisasi (asumsi durasi rata-rata 0.5s)
            const strength = this.shakeIntensity * Math.min(1.0, progress);

            this.shakeOffset.set(
                (Math.random() - 0.5) * strength,
                (Math.random() - 0.5) * strength,
                (Math.random() - 0.5) * strength
            );

            if (this.shakeTimer <= 0) {
                this.shakeOffset.set(0, 0, 0);
            }
        } else {
            this.shakeOffset.set(0, 0, 0);
        }
    }

    _updateCamera(deltaTime) {
        this._applyScreenShake(deltaTime);

        // Shift Lock Offset: kamera sedikit di kanan bahu
        let offsetX = 0;
        let offsetY = 0;
        if (this.input.isShiftLocked) {
            offsetX = 2.0; // Geser unit ke kanan
            offsetY = 1.0;
        }

        const offset = new THREE.Vector3(
            this.cameraDistance * Math.sin(this.phi) * Math.sin(this.theta),
            this.cameraDistance * Math.cos(this.phi),
            this.cameraDistance * Math.sin(this.phi) * Math.cos(this.theta)
        );

        // Terapkan local offset (Shift Lock) ke posisi kamera
        const rightVec = new THREE.Vector3(Math.cos(this.theta), 0, -Math.sin(this.theta));
        const upVec = new THREE.Vector3(0, 1, 0);

        const shiftedBase = this.player.position.clone()
            .add(rightVec.multiplyScalar(offsetX))
            .add(upVec.multiplyScalar(offsetY));

        const target = shiftedBase.clone().add(offset).add(this.shakeOffset);
        const lerpFactor = deltaTime > 0 ? Math.min(1, 15 * deltaTime) : 1;
        this.camera.position.lerp(target, lerpFactor);

        const lookAt = shiftedBase.clone().add(this.shakeOffset);
        lookAt.y += 2.0;
        this.camera.lookAt(lookAt);
    }
}
