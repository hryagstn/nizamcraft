// Player character, first-person controls and collision detection
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { sounds } from '../utils/audio.js';
import { textures } from '../utils/textures.js';
import {
    normalizeBlockType,
    isSolidBlock,
    TALL_BARRIER_BLOCKS,
    computeArmorReduction,
    computeThornsDamage,
    stepFlightDoubleTap,
    stepSprintDoubleTap,
    stepHungerAndRegen,
    cycleCameraMode,
    isThirdPersonCamera,
    computeOrbitCameraOffset,
    dampScalar,
    stepSmoothAngle,
    normalizePlayerSkin,
    CHARACTER_ROSTER
} from '../utils/gameData.js';

const MODAL_IDS = [
    'play-overlay',
    'inventory-modal',
    'crafting-modal',
    'enchant-modal',
    'block-picker-modal',
    'characters-modal'
];

export function isAnyOverlayOpen() {
    for (const id of MODAL_IDS) {
        const el = document.getElementById(id);
        if (el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none') {
            return true;
        }
    }
    return false;
}

export function flashScreen(background, holdMs = 90, fadeMs = 200) {
    const flash = document.createElement('div');
    flash.className = 'screen-flash-overlay';
    flash.style.background = background;
    flash.style.transition = `opacity ${fadeMs}ms ease-out`;
    document.body.appendChild(flash);

    setTimeout(() => {
        flash.style.opacity = '0';
        setTimeout(() => {
            if (flash.parentNode) flash.parentNode.removeChild(flash);
        }, fadeMs);
    }, holdMs);
}

export class Player {
    constructor(camera, domElement, world) {
        this.camera = camera;
        this.world = world;

        this.controls = new PointerLockControls(this.camera, domElement);

        this.width = 0.6;
        this.height = 1.8;
        this.eyeHeight = 1.6;

        this.position = new THREE.Vector3(0, 10, 0);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.isGrounded = false;

        this.health = 100;
        this.maxHealth = 100;
        this.xp = 0;
        this.xpLevel = 5;
        this.enchantSeed = Math.floor(Math.random() * 100000) + 1;
        this.lavaDamageTimer = 0;
        this.magmaDamageTimer = 0;
        this.witherTimer = 0;
        this.witherDamageAccumulator = 0;

        // Tas (Inventory) - 24 slots
        this.inventory = Array(24).fill(null);
        this.resetDefaultInventory();

        // Armor slots
        this.armor = {
            helmet: null,
            chestplate: null,
            leggings: null,
            boots: null
        };

        this.walkSpeed = 4.5;
        this.jumpStrength = 6.2;
        this.gravity = -18.0;

        this.isFlying = false;
        this.flySpeed = 7.8;
        this.flyVerticalSpeed = 5.6;
        this._lastSpaceTapMs = 0;

        this.cameraMode = 'first';
        this.thirdPersonDistance = 3.6;
        this.orbitYaw = 0;
        this.orbitPitch = 0.16;
        this._smoothOrbitYaw = 0;
        this._smoothOrbitPitch = 0.16;
        this._smoothCamDist = 0;
        this._renderedCamDist = 0;
        this._smoothAvatarYaw = 0;
        this._orbitZoomOffset = 0;
        this._lastDt = 1 / 60;
        this.isOrbiting = false;
        this.isFreeOrbit = false;
        this._orbitKeyDownMs = 0;
        this._orbitArrowKeys = { left: false, right: false, up: false, down: false };
        this._orbitHoldDir = 0;
        this.onOrbitModeChange = null;
        this._savedCamPos = new THREE.Vector3();
        this._savedCamQuat = new THREE.Quaternion();
        this._lockedAimQuat = new THREE.Quaternion();
        this._focusPos = new THREE.Vector3();
        this._orbitDir = new THREE.Vector3();
        this._renderCamApplied = false;
        this.characterSkin = 'steve';
        this._avatarInstance = null;
        this._avatarVisualHeight = 1.8;
        this._avatarVisualWidth = 0.6;
        this._avatarVisualDepth = 0.6;
        this.handMesh = null;
        this.avatarGroup = null;
        this.avatarHead = null;
        this.avatarLArm = null;
        this.avatarRArm = null;
        this.avatarLLeg = null;
        this.avatarRLeg = null;
        this._avatarHeldSlot = null;
        this._avatarHeldItem = null;
        this._avatarRightArm = null;
        this._avatarLeftArm = null;
        this.avatarWalkPhase = 0;
        this.hunger = 20;
        this.maxHunger = 20;
        this.isSurvivalMode = false;
        this.isSprinting = false;
        this.isSneaking = false;
        this._lastWTapMs = 0;
        this._bobPhase = 0;
        this._bobAmount = 0;
        this._equipAnim = 0;
        this._smoothEyeHeight = this.eyeHeight;
        this._smoothFov = 75;
        this._baseHandPos = new THREE.Vector3(0.58, -0.52, -1.02);
        this._baseHandRot = new THREE.Euler(0, 0, 0);
        this.onFlightChange = null;
        this.onCameraModeChange = null;
        this.onSkinChange = null;
        this._eyePos = new THREE.Vector3();
        this._lookDir = new THREE.Vector3();

        this.keys = {
            forward: false,
            backward: false,
            left: false,
            right: false,
            jump: false,
            shift: false,
            ctrl: false,
            descend: false
        };

        this.minHeightLimit = -10;

        this.handContainer = null;
        this.heldItem = null;
        this._heldItemType = undefined;
        this._heldItemEnchanted = false;
        this.isSwinging = false;
        this.swingTimer = 0;
        this.swingDuration = 0.22;
        this.toastTimer = null;
        this.onBeforeRespawn = null;

        this.setupInput();

        this.isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
        if (this.isTouch) {
            this.setupTouchInput();
        }

        this.respawn();
    }

    resetDefaultInventory() {
        this.xp = 0;
        this.xpLevel = 5;
        this.enchantSeed = Math.floor(Math.random() * 100000) + 1;
        this.inventory = Array(24).fill(null);
        this.inventory[0] = { type: 'sword_iron', count: 1 };
        this.inventory[1] = { type: 'pickaxe_iron', count: 1 };
        this.inventory[2] = { type: 'bow', count: 1 };
        this.inventory[3] = {
            type: 'enchanted_book',
            count: 1,
            enchants: { sharpness: 1 },
            enchant: { id: 'sharpness', level: 1 }
        };
        this.inventory[4] = { type: 'wood', count: 16 };
        this.inventory[5] = { type: 'iron_ingot', count: 6 };
        this.inventory[6] = { type: 'lapis', count: 12 };
        this.inventory[7] = { type: 'diamond', count: 4 };
        this.inventory[8] = { type: 'book', count: 4 };
        this.inventory[9] = { type: 'bookshelf', count: 6 };
        this.inventory[10] = { type: 'crafting', count: 1 };
        this.inventory[11] = { type: 'enchanting_table', count: 1 };
        this.inventory[12] = { type: 'golden_apple', count: 3 };
        this.inventory[13] = { type: 'coal', count: 8 };
        this.inventory[14] = { type: 'minecart', count: 1 };
        this.inventory[15] = { type: 'rail', count: 16 };
        this.inventory[16] = { type: 'powered_rail', count: 4 };
        this.inventory[17] = { type: 'piston', count: 2 };
        this.inventory[18] = { type: 'lever', count: 2 };
        this.inventory[19] = { type: 'pressure_plate', count: 2 };
        this.inventory[20] = { type: 'redstone', count: 16 };
        this.inventory[21] = { type: 'laser', count: 2 };
        this.inventory[22] = { type: 'saw', count: 2 };
        this.inventory[23] = { type: 'sand', count: 16 };
    }

    resetSurvivalInventory() {
        this.xp = 0;
        this.xpLevel = 0;
        this.enchantSeed = Math.floor(Math.random() * 100000) + 1;
        this.inventory = Array(24).fill(null);
        this.inventory[0] = { type: 'pickaxe_wood', count: 1 };
        this.inventory[1] = { type: 'golden_apple', count: 1 };
        this.armor = { helmet: null, chestplate: null, leggings: null, boots: null };
    }

    resetSkyblockInventory() {
        this.xp = 0;
        this.xpLevel = 0;
        this.enchantSeed = Math.floor(Math.random() * 100000) + 1;
        this.inventory = Array(24).fill(null);
        this.inventory[0] = { type: 'pickaxe_wood', count: 1 };
        this.inventory[1] = { type: 'water', count: 2 };
        this.inventory[2] = { type: 'lava', count: 2 };
        this.inventory[3] = { type: 'dirt', count: 8 };
        this.inventory[4] = { type: 'golden_apple', count: 2 };
        this.armor = { helmet: null, chestplate: null, leggings: null, boots: null };
    }

    respawn() {
        this.onBeforeRespawn?.();
        let startX = 0;
        let startZ = 0;
        if (this.world.isInfinite) {
            this.world.updateChunksAround?.(0, 0, true);
        }
        let topY = null;
        for (let y = this.world.height - 1; y >= 0; y--) {
            const b = this.world.getBlockAt(startX, y, startZ);
            if (isSolidBlock(b)) {
                topY = TALL_BARRIER_BLOCKS.has(normalizeBlockType(b)) ? y + 1.0 : y + 0.5;
                break;
            }
        }
        if (topY === null) {
            outer: for (let r = 1; r <= 6; r++) {
                for (let dx = -r; dx <= r; dx++) {
                    for (let dz = -r; dz <= r; dz++) {
                        for (let y = this.world.height - 1; y >= 0; y--) {
                            const b = this.world.getBlockAt(dx, y, dz);
                            if (isSolidBlock(b)) {
                                startX = dx;
                                startZ = dz;
                                topY = TALL_BARRIER_BLOCKS.has(normalizeBlockType(b)) ? y + 1.0 : y + 0.5;
                                break outer;
                            }
                        }
                    }
                }
            }
        }
        if (topY === null) topY = 6;

        this.position.set(startX, topY + 1.5, startZ);
        this.velocity.set(0, 0, 0);
        this.isGrounded = false;
        this.setFlying(false, true);
        this.health = 100;
        this.hunger = this.maxHunger;
        this.isSprinting = false;
        this.isSneaking = false;
        this._smoothEyeHeight = this.eyeHeight;
        this.witherTimer = 0;
        this.camera.position.set(this.position.x, this.position.y + this.eyeHeight, this.position.z);
    }

    getEyePosition(out = new THREE.Vector3()) {
        return out.set(this.position.x, this.position.y + this.eyeHeight, this.position.z);
    }

    setFlying(enabled, silent = false) {
        const next = Boolean(enabled);
        if (this.isFlying === next) return;
        this.isFlying = next;
        this.velocity.y = 0;
        this.onFlightChange?.(this.isFlying);
        if (!silent) {
            this.showNotification(this.isFlying ? 'Mode Terbang AKTIF (Spasi naik · Shift turun)' : 'Mode Terbang dimatikan.');
        }
    }

    toggleFlying() {
        this.setFlying(!this.isFlying);
    }

    isOrbitActive() {
        return isThirdPersonCamera(this.cameraMode) && (this.isOrbiting || this.isFreeOrbit);
    }

    toggleFreeOrbit(forceState) {
        if (forceState === undefined && !isThirdPersonCamera(this.cameraMode)) {
            this.setCameraMode('third_back', true);
        }
        const next = forceState !== undefined ? Boolean(forceState) : !this.isFreeOrbit;
        if (next && !isThirdPersonCamera(this.cameraMode)) {
            this.setCameraMode('third_back', true);
        }
        this.isFreeOrbit = next;
        this.onOrbitModeChange?.(this.isFreeOrbit);
        this.showNotification(
            this.isFreeOrbit
                ? 'Putar Bebas 360° AKTIF (Gerak Mouse / Scroll Zoom · Tekan C untuk keluar)'
                : 'Putar Bebas dimatikan.'
        );
    }

    setCameraMode(mode, silent = false) {
        const next = mode === 'third'
            ? 'third_back'
            : (mode === 'third_back' || mode === 'third_front' ? mode : 'first');
        const wasThird = isThirdPersonCamera(this.cameraMode);
        this.cameraMode = next;
        if (next === 'third_back') {
            this.orbitYaw = 0;
            this.orbitPitch = 0.16;
        } else if (next === 'third_front') {
            this.orbitYaw = Math.PI;
            this.orbitPitch = 0.16;
        } else {
            this.isOrbiting = false;
            this.isFreeOrbit = false;
            this._orbitHoldDir = 0;
            if (this._orbitArrowKeys) {
                this._orbitArrowKeys.left = false;
                this._orbitArrowKeys.right = false;
                this._orbitArrowKeys.up = false;
                this._orbitArrowKeys.down = false;
            }
            this.onOrbitModeChange?.(false);
        }
        const inThird = isThirdPersonCamera(next);
        if (typeof this._smoothCamDist === 'number') {
            if (inThird && !wasThird) {
                this._smoothCamDist = Math.max(this._smoothCamDist, 0.9);
            }
            if (this.avatarGroup && inThird) this.avatarGroup.visible = true;
            if (this.handContainer && inThird) this.handContainer.visible = false;
        } else {
            if (this.handContainer) this.handContainer.visible = !inThird;
            if (this.avatarGroup) this.avatarGroup.visible = inThird;
        }
        this.onCameraModeChange?.(this.cameraMode);
        if (!silent) {
            const msg = next === 'first'
                ? 'Kamera: Orang Pertama (POV 1)'
                : (next === 'third_front'
                    ? 'Kamera: Orang Ketiga Depan (◄►▲▼ Putar · C Putar Bebas)'
                    : 'Kamera: Orang Ketiga Belakang (◄►▲▼ Putar · C Putar Bebas)');
            this.showNotification(msg);
        }
    }

    toggleCameraMode() {
        this.setCameraMode(cycleCameraMode(this.cameraMode));
    }

    adjustOrbitZoom(delta) {
        this._orbitZoomOffset = Math.max(-1.6, Math.min(3.5, (this._orbitZoomOffset || 0) + delta));
    }

    rotateOrbit(deltaYaw, deltaPitch = 0) {
        if (!isThirdPersonCamera(this.cameraMode)) {
            this.setCameraMode('third_back', true);
        }
        this.orbitYaw = (this.orbitYaw + deltaYaw) % (Math.PI * 2);
        this.orbitPitch = Math.max(-0.55, Math.min(0.95, this.orbitPitch + deltaPitch));
    }

    flipOrbitFrontBack() {
        if (!isThirdPersonCamera(this.cameraMode)) {
            this.setCameraMode('third_front', true);
            return;
        }
        const norm = ((this.orbitYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const showingFront = norm > Math.PI * 0.5 && norm < Math.PI * 1.5;
        this.setCameraMode(showingFront ? 'third_back' : 'third_front', true);
    }

    setOrbitHold(dir) {
        this._orbitHoldDir = Math.sign(dir || 0);
    }

    applyRenderCamera() {
        this._savedCamPos.copy(this.camera.position);
        this._savedCamQuat.copy(this.camera.quaternion);
        const hasSmooth = typeof this._smoothCamDist === 'number';
        const effDist = hasSmooth
            ? this._smoothCamDist
            : (isThirdPersonCamera(this.cameraMode) ? this.thirdPersonDistance : 0);
        if (effDist <= 0.04) {
            this._renderCamApplied = false;
            return;
        }
        const effYaw = typeof this._smoothOrbitYaw === 'number' ? this._smoothOrbitYaw : this.orbitYaw;
        const effPitch = typeof this._smoothOrbitPitch === 'number' ? this._smoothOrbitPitch : this.orbitPitch;
        this._renderCamApplied = true;
        this.camera.getWorldDirection(this._lookDir);
        const aimYaw = Math.atan2(this._lookDir.x, this._lookDir.z);
        const aimPitch = Math.asin(Math.max(-0.95, Math.min(0.95, this._lookDir.y)));
        const focusY = this.position.y + Math.min(2.1, this._avatarVisualHeight * 0.68);
        this._focusPos.set(this.position.x, focusY, this.position.z);

        const off = computeOrbitCameraOffset(aimYaw, aimPitch, effYaw, effPitch, effDist);
        this._orbitDir.set(off.dirX, off.dirY, off.dirZ).normalize();
        const camHit = this.world?.raycastBlock?.(this._focusPos, this._orbitDir, effDist);
        const targetSafeDist = camHit ? Math.max(0.75, camHit.distance - 0.32) : effDist;
        let finalDist = targetSafeDist;
        if (hasSmooth) {
            const dt = Number.isFinite(this._lastDt) && this._lastDt > 0 ? this._lastDt : (1 / 60);
            const cur = typeof this._renderedCamDist === 'number' ? this._renderedCamDist : targetSafeDist;
            const lambda = targetSafeDist < cur ? 28 : 10;
            finalDist = dampScalar(cur, targetSafeDist, lambda, dt);
            this._renderedCamDist = finalDist;
        }

        this.camera.position.copy(this._focusPos).addScaledVector(this._orbitDir, finalDist);
        this.camera.lookAt(this._focusPos);
    }

    restoreAimCamera() {
        if (!this._renderCamApplied) return;
        this.camera.position.copy(this._savedCamPos);
        this.camera.quaternion.copy(this._savedCamQuat);
        this._renderCamApplied = false;
    }

    setCharacterSkin(type, MobClass = null, silent = false) {
        const skinType = normalizePlayerSkin(type);
        const prevInst = this._avatarInstance;
        if (prevInst) {
            prevInst.cleanupMesh?.();
            this._avatarInstance = null;
        }
        if (this.avatarGroup) {
            while (this.avatarGroup.children.length > 0) {
                const child = this.avatarGroup.children[0];
                this.avatarGroup.remove(child);
                child.traverse?.(node => {
                    if (node.isMesh && node.geometry) node.geometry.dispose();
                });
            }
            this.avatarHead = null;
            this.avatarLArm = null;
            this.avatarRArm = null;
            this.avatarLLeg = null;
            this.avatarRLeg = null;

            if (MobClass) {
                const mockGame = {
                    player: this,
                    mobs: [],
                    particles: [],
                    arrows: [],
                    showNotification() {},
                    onMobDefeated() {}
                };
                // Measure inside an isolated origin group so avatarGroup's world Y/rotation never corrupts Box3 grounding
                const measureRoot = new THREE.Group();
                const inst = new MobClass(0, 0, 0, measureRoot, this.world, mockGame);
                // Strip hardcoded NPC weapons so player skin always reflects the active hotbar item
                if (inst.swordGroup) {
                    inst.swordGroup.parent?.remove(inst.swordGroup);
                    inst.swordGroup = null;
                }
                inst.mesh.position.set(0, 0, 0);
                inst.mesh.rotation.set(0, 0, 0);
                inst.mesh.scale.set(1, 1, 1);
                measureRoot.updateMatrixWorld?.(true);

                const box = new THREE.Box3().setFromObject(inst.mesh);
                const size = new THREE.Vector3();
                const center = new THREE.Vector3();
                box.getSize(size);
                box.getCenter(center);
                const maxH = 3.1;
                const maxW = 3.4;
                const horizMax = Math.max(size.x, size.z, 0.01);
                const vertMax = Math.max(size.y, 0.01);
                const scale = Math.min(vertMax > maxH ? maxH / vertMax : 1, horizMax > maxW ? maxW / horizMax : 1, 1);
                inst.mesh.scale.multiplyScalar(scale);
                inst.mesh.position.set(
                    Number.isFinite(center.x) ? -center.x * scale : 0,
                    Number.isFinite(box.min.y) ? -box.min.y * scale : 0,
                    Number.isFinite(center.z) ? -center.z * scale : 0
                );
                measureRoot.remove(inst.mesh);
                this.avatarGroup.add(inst.mesh);
                inst.scene = this.avatarGroup;

                this._avatarVisualHeight = Math.max(0.8, vertMax * scale);
                this._avatarVisualWidth = Math.max(0.6, size.x * scale);
                this._avatarVisualDepth = Math.max(0.6, size.z * scale);
                this.thirdPersonDistance = Math.max(3.6, Math.min(5.6, this._avatarVisualHeight * 1.48));
                this._avatarInstance = inst;
            } else {
                this._buildDefaultSteveAvatar(this.avatarGroup);
                this._avatarVisualHeight = 1.8;
                this._avatarVisualWidth = 0.6;
                this._avatarVisualDepth = 0.6;
                this.thirdPersonDistance = 3.6;
            }
            if (this.position) {
                this.avatarGroup.position.copy(this.position);
            }
            const inThird = isThirdPersonCamera(this.cameraMode);
            this.avatarGroup.visible = inThird;
            if (inThird && typeof this._smoothCamDist === 'number') {
                this._smoothCamDist = Math.max(this._smoothCamDist, 1.0);
                if (this.handContainer) this.handContainer.visible = false;
            }
            this._setupAvatarHands();
        }

        this.characterSkin = skinType;
        if (this.handMesh?.material?.color) {
            const rosterEntry = CHARACTER_ROSTER.find(e => e.type === skinType);
            const handColor = skinType === 'steve' ? 0xffffff : (rosterEntry?.color || 0xe0a96d);
            this.handMesh.material.color.set(handColor);
        }
        this.onSkinChange?.(skinType);
        if (!silent) {
            const entry = CHARACTER_ROSTER.find(e => e.type === skinType);
            this.showNotification(`Karakter pemain diganti ke ${entry?.name || skinType}!`);
        }
    }

    setupInput() {
        const onKeyDown = (event) => {
            if (isAnyOverlayOpen()) return;

            if (isThirdPersonCamera(this.cameraMode) && document.body.classList.contains('in-game')) {
                if (event.code === 'ArrowLeft') {
                    event.preventDefault();
                    this._orbitArrowKeys.left = true;
                    return;
                }
                if (event.code === 'ArrowRight') {
                    event.preventDefault();
                    this._orbitArrowKeys.right = true;
                    return;
                }
                if (event.code === 'ArrowUp') {
                    event.preventDefault();
                    this._orbitArrowKeys.up = true;
                    return;
                }
                if (event.code === 'ArrowDown') {
                    event.preventDefault();
                    this._orbitArrowKeys.down = true;
                    return;
                }
            }

            if (!this.controls.isLocked) return;

            switch (event.code) {
                case 'KeyW':
                case 'ArrowUp':
                    if (event.code === 'KeyW' && !event.repeat && !this.keys.forward) {
                        const tap = stepSprintDoubleTap(this._lastWTapMs, performance.now());
                        this._lastWTapMs = tap.nextLastTapMs;
                        if (tap.sprinting && !this.isSneaking && (!this.isSurvivalMode || this.hunger > 6)) {
                            this.isSprinting = true;
                        }
                    }
                    this.keys.forward = true;
                    break;
                case 'KeyS':
                case 'ArrowDown':
                    this.keys.backward = true;
                    break;
                case 'KeyA':
                case 'ArrowLeft':
                    this.keys.left = true;
                    break;
                case 'KeyD':
                case 'ArrowRight':
                    this.keys.right = true;
                    break;
                case 'Space':
                    if (!event.repeat && !this.ridingMinecart) {
                        const tap = stepFlightDoubleTap(this._lastSpaceTapMs, performance.now(), this.isFlying);
                        this._lastSpaceTapMs = tap.nextLastTapMs;
                        if (tap.toggled) {
                            this.setFlying(tap.nextFlying);
                        }
                    }
                    this.keys.jump = true;
                    break;
                case 'ShiftLeft':
                case 'ShiftRight':
                    this.keys.shift = true;
                    break;
                case 'ControlLeft':
                case 'ControlRight':
                    this.keys.ctrl = true;
                    break;
                case 'KeyC':
                    if (!event.repeat && isThirdPersonCamera(this.cameraMode)) {
                        event.preventDefault();
                        this._orbitKeyDownMs = performance.now();
                        this.isOrbiting = true;
                        this._lockedAimQuat.copy(this.camera.quaternion);
                    }
                    break;
                case 'AltLeft':
                case 'AltRight':
                    if (isThirdPersonCamera(this.cameraMode)) {
                        event.preventDefault();
                        if (!this.isOrbiting) {
                            this.isOrbiting = true;
                            this._lockedAimQuat.copy(this.camera.quaternion);
                        }
                    }
                    break;
            }
        };

        const onKeyUp = (event) => {
            switch (event.code) {
                case 'KeyW':
                    this.keys.forward = false;
                    this.isSprinting = false;
                    break;
                case 'ArrowUp':
                    this.keys.forward = false;
                    this._orbitArrowKeys.up = false;
                    this.isSprinting = false;
                    break;
                case 'KeyS':
                    this.keys.backward = false;
                    break;
                case 'ArrowDown':
                    this.keys.backward = false;
                    this._orbitArrowKeys.down = false;
                    break;
                case 'KeyA':
                    this.keys.left = false;
                    break;
                case 'ArrowLeft':
                    this.keys.left = false;
                    this._orbitArrowKeys.left = false;
                    break;
                case 'KeyD':
                    this.keys.right = false;
                    break;
                case 'ArrowRight':
                    this.keys.right = false;
                    this._orbitArrowKeys.right = false;
                    break;
                case 'Space':
                    this.keys.jump = false;
                    break;
                case 'ShiftLeft':
                case 'ShiftRight':
                    this.keys.shift = false;
                    break;
                case 'ControlLeft':
                case 'ControlRight':
                    this.keys.ctrl = false;
                    break;
                case 'KeyC':
                    this.isOrbiting = false;
                    if (this._orbitKeyDownMs > 0 && (performance.now() - this._orbitKeyDownMs) < 240 && isThirdPersonCamera(this.cameraMode)) {
                        this.toggleFreeOrbit();
                    }
                    this._orbitKeyDownMs = 0;
                    break;
                case 'AltLeft':
                case 'AltRight':
                    this.isOrbiting = false;
                    break;
            }
        };

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', () => {
            this.isOrbiting = false;
            this._orbitKeyDownMs = 0;
            this._orbitHoldDir = 0;
            this._orbitArrowKeys.left = false;
            this._orbitArrowKeys.right = false;
            this._orbitArrowKeys.up = false;
            this._orbitArrowKeys.down = false;
            this.keys.ctrl = false;
            this.isSprinting = false;
            this.isSneaking = false;
        });
        window.addEventListener('mousedown', (e) => {
            if (e.button === 1 && this.controls.isLocked && isThirdPersonCamera(this.cameraMode) && !isAnyOverlayOpen()) {
                e.preventDefault();
                this.isOrbiting = true;
                this._lockedAimQuat.copy(this.camera.quaternion);
            }
        });
        window.addEventListener('mouseup', (e) => {
            if (e.button === 1) {
                this.isOrbiting = false;
            }
        });
        // Window capture phase intercepts mousemove before Three.js PointerLockControls on document
        window.addEventListener('mousemove', (e) => {
            if (this.isOrbitActive() && this.controls.isLocked && !isAnyOverlayOpen()) {
                e.stopImmediatePropagation();
                this.rotateOrbit(-(e.movementX || 0) * 0.0065, (e.movementY || 0) * 0.0055);
            }
        }, { capture: true });
    }

    checkCollisions(pos, preferTop = true) {
        return this.world.checkAABB(pos.x, pos.y, pos.z, this.width / 2, this.height, false, preferTop);
    }

    _hasGroundSupportAt(x, z) {
        const y = this.position.y - 0.65;
        const r = 0.26;
        for (const [ox, oz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
            const b = this.world.getBlockAt(Math.round(x + ox), Math.round(y), Math.round(z + oz));
            if (isSolidBlock(b)) return true;
        }
        return false;
    }

    updateCameraVisuals(dt, horizSpeed = 0) {
        if (isThirdPersonCamera(this.cameraMode)) {
            if (this._orbitHoldDir !== 0) {
                this.rotateOrbit(this._orbitHoldDir * 2.4 * dt, 0);
            }
            const arrowYaw = (this._orbitArrowKeys?.left ? 1 : 0) - (this._orbitArrowKeys?.right ? 1 : 0);
            const arrowPitch = (this._orbitArrowKeys?.up ? 1 : 0) - (this._orbitArrowKeys?.down ? 1 : 0);
            if (arrowYaw !== 0 || arrowPitch !== 0) {
                this.rotateOrbit(arrowYaw * 2.6 * dt, arrowPitch * 1.45 * dt);
            }
        }

        const targetCamDist = isThirdPersonCamera(this.cameraMode)
            ? Math.max(2.0, Math.min(7.5, this.thirdPersonDistance + (this._orbitZoomOffset || 0)))
            : 0;
        this._smoothCamDist = dampScalar(this._smoothCamDist ?? targetCamDist, targetCamDist, 13, dt);
        this._smoothOrbitYaw = stepSmoothAngle(this._smoothOrbitYaw ?? this.orbitYaw, this.orbitYaw, 14, dt);
        this._smoothOrbitPitch = dampScalar(this._smoothOrbitPitch ?? this.orbitPitch, this.orbitPitch, 14, dt);

        const showAvatar = this._smoothCamDist > 0.35;
        if (this.avatarGroup) this.avatarGroup.visible = showAvatar;
        if (this.handContainer) this.handContainer.visible = !showAvatar;

        this.camera.getWorldDirection(this._lookDir);
        if (this.avatarGroup) {
            this.avatarGroup.position.copy(this.position);
            const lookYaw = Math.atan2(this._lookDir.x, this._lookDir.z);
            const targetAvatarYaw = (showAvatar && horizSpeed > 0.45 && Math.abs(this.orbitYaw) > 0.4)
                ? Math.atan2(this.velocity.x, this.velocity.z)
                : lookYaw;
            this._smoothAvatarYaw = stepSmoothAngle(this._smoothAvatarYaw ?? targetAvatarYaw, targetAvatarYaw, 12, dt);
            this.avatarGroup.rotation.y = this._smoothAvatarYaw;
        }
    }

    update(dt) {
        this._lastDt = dt;
        if (isAnyOverlayOpen()) {
            this.keys.forward = false;
            this.keys.backward = false;
            this.keys.left = false;
            this.keys.right = false;
            this.keys.jump = false;
            this.keys.shift = false;
            this.keys.ctrl = false;
            this.isSprinting = false;
            this.isSneaking = false;
            this.isOrbiting = false;
            return;
        }

        if (this.ridingMinecart) {
            if (this.keys.jump || this.keys.shift) {
                this.ridingMinecart.dismountRider();
                this.keys.jump = false;
                this.keys.shift = false;
                return;
            }

            const camDir = new THREE.Vector3();
            this.camera.getWorldDirection(camDir);
            camDir.y = 0;
            if (camDir.lengthSq() > 1e-6) camDir.normalize();

            const drive = (this.keys.forward ? 1 : 0) - (this.keys.backward ? 1 : 0);
            this.ridingMinecart.riderInput = drive !== 0
                ? { wishX: camDir.x * drive, wishZ: camDir.z * drive, throttle: drive }
                : null;
            this.ridingMinecart.syncRider(dt);
            return;
        }

        if (!this.controls.isLocked && !this.isTouch) {
            this.updateCameraVisuals(dt, 0);
            return;
        }

        // 1. Detect if player is in water or lava
        let inWater = false;
        let inLava = false;
        const gridX = Math.round(this.position.x);
        const feetY = Math.round(this.position.y);
        const headY = Math.round(this.position.y + this.eyeHeight);
        const gridZ = Math.round(this.position.z);

        for (let y = feetY; y <= headY; y++) {
            const block = this.world.getBlockAt(gridX, y, gridZ);
            if (block) {
                if (block.startsWith('water')) inWater = true;
                if (block.startsWith('lava')) inLava = true;
            }
        }

        if (inLava) {
            this.lavaDamageTimer += dt;
            if (this.lavaDamageTimer >= 0.5) {
                this.takeDamage(15, 'fire');
                this.lavaDamageTimer = 0;
            }
        } else {
            this.lavaDamageTimer = 0;
        }

        if (this.isGrounded) {
            const blockUnder = this.world.getBlockAt(
                Math.round(this.position.x),
                Math.round(this.position.y - 0.55),
                Math.round(this.position.z)
            );
            if (blockUnder === 'magma') {
                this.magmaDamageTimer += dt;
                if (this.magmaDamageTimer >= 0.5) {
                    this.takeDamage(6, 'fire');
                    this.magmaDamageTimer = 0;
                    this.world.spawnBlockBreakParticles(
                        Math.round(this.position.x),
                        Math.round(this.position.y),
                        Math.round(this.position.z),
                        'magma'
                    );
                }
            } else {
                this.magmaDamageTimer = 0;
            }
        } else {
            this.magmaDamageTimer = 0;
        }

        if (this.witherTimer > 0) {
            this.witherTimer -= dt;
            this.witherDamageAccumulator += dt;
            if (this.witherDamageAccumulator >= 0.75) {
                this.takeDamage(4);
                this.witherDamageAccumulator = 0;
                flashScreen('rgba(10, 10, 10, 0.45)', 80, 200);
            }
        } else {
            this.witherTimer = 0;
            this.witherDamageAccumulator = 0;
        }

        const wasGrounded = this.isGrounded;
        this.isSneaking = !this.isFlying && this.keys.shift;
        if (this.keys.forward && !this.isSneaking && (!this.isSurvivalMode || this.hunger > 6)) {
            if (this.keys.ctrl) this.isSprinting = true;
        } else {
            this.isSprinting = false;
        }

        let currentSpeed = this.walkSpeed;
        let currentGravity = this.gravity;

        if (this.isFlying) {
            currentSpeed = this.flySpeed * (this.keys.ctrl ? 1.35 : 1.0);
            currentGravity = 0;
        } else if (inWater) {
            currentSpeed = 2.2;
            currentGravity = -3.0;
        } else if (inLava) {
            currentSpeed = 1.3;
            currentGravity = -1.8;
        } else if (this.isSneaking) {
            currentSpeed = 2.1;
        } else if (this.isSprinting) {
            currentSpeed = this.walkSpeed * 1.42;
        }

        const moveDirection = new THREE.Vector3();
        const camDirection = new THREE.Vector3();
        this.camera.getWorldDirection(camDirection);
        camDirection.y = 0;
        camDirection.normalize();

        const camRight = new THREE.Vector3();
        camRight.crossVectors(camDirection, new THREE.Vector3(0, 1, 0)).normalize();

        if (this.keys.forward) moveDirection.add(camDirection);
        if (this.keys.backward) moveDirection.sub(camDirection);
        if (this.keys.right) moveDirection.add(camRight);
        if (this.keys.left) moveDirection.sub(camRight);

        if (moveDirection.lengthSq() > 0) moveDirection.normalize();

        this.velocity.x = moveDirection.x * currentSpeed;
        this.velocity.z = moveDirection.z * currentSpeed;

        if (this.isFlying) {
            const up = this.keys.jump ? this.flyVerticalSpeed : 0;
            const down = (this.keys.shift || this.keys.descend) ? this.flyVerticalSpeed : 0;
            this.velocity.y = up - down;
        } else {
            this.velocity.y += currentGravity * dt;

            if (this.keys.jump) {
                if (inWater) {
                    this.velocity.y = 2.4;
                } else if (inLava) {
                    this.velocity.y = 1.0;
                } else if (this.isGrounded) {
                    this.velocity.y = this.jumpStrength;
                    this.isGrounded = false;
                }
            }
        }

        const nextPos = this.position.clone();

        nextPos.x += this.velocity.x * dt;
        if (this.checkCollisions(nextPos) || (this.isSneaking && wasGrounded && !this._hasGroundSupportAt(nextPos.x, this.position.z))) {
            nextPos.x = this.position.x;
            this.velocity.x = 0;
        }

        nextPos.z += this.velocity.z * dt;
        if (this.checkCollisions(nextPos) || (this.isSneaking && wasGrounded && !this._hasGroundSupportAt(nextPos.x, nextPos.z))) {
            nextPos.z = this.position.z;
            this.velocity.z = 0;
        }

        this.isGrounded = false;
        nextPos.y += this.velocity.y * dt;

        const verticalHit = this.checkCollisions(nextPos, this.velocity.y <= 0);
        if (verticalHit) {
            if (this.velocity.y < 0) {
                nextPos.y = verticalHit.topY ?? (verticalHit.y + 0.5);
                this.isGrounded = true;
                if (this.isFlying) {
                    this.setFlying(false, true);
                }
            } else if (this.velocity.y > 0) {
                nextPos.y = verticalHit.y - 0.5 - this.height;
            }
            this.velocity.y = 0;
        }

        if (this.isFlying) {
            nextPos.y = Math.min(nextPos.y, this.world.height + 6);
        }

        if (!this.world.isInfinite) {
            const halfWidth = this.world.width / 2;
            const halfDepth = this.world.depth / 2;
            const boundaryBuffer = 0.35;

            if (nextPos.x < -halfWidth + boundaryBuffer) {
                nextPos.x = -halfWidth + boundaryBuffer;
                this.velocity.x = 0;
            } else if (nextPos.x > halfWidth - boundaryBuffer) {
                nextPos.x = halfWidth - boundaryBuffer;
                this.velocity.x = 0;
            }

            if (nextPos.z < -halfDepth + boundaryBuffer) {
                nextPos.z = -halfDepth + boundaryBuffer;
                this.velocity.z = 0;
            } else if (nextPos.z > halfDepth - boundaryBuffer) {
                nextPos.z = halfDepth - boundaryBuffer;
                this.velocity.z = 0;
            }
        }

        this.position.copy(nextPos);

        if (this.position.y < this.minHeightLimit) {
            this.respawn();
            this.showNotification('Kamu terjatuh ke Void dan kembali ke titik awal.');
        }

        const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
        const hungerTick = stepHungerAndRegen({
            health: this.health,
            maxHealth: this.maxHealth,
            hunger: this.hunger,
            maxHunger: this.maxHunger,
            isSurvival: this.isSurvivalMode,
            isMoving: horizSpeed > 0.25,
            isSprinting: this.isSprinting && horizSpeed > 0.25,
            dt
        });
        this.health = hungerTick.health;
        this.hunger = hungerTick.hunger;

        const targetEyeH = this.isSneaking ? 1.38 : this.eyeHeight;
        this._smoothEyeHeight = dampScalar(this._smoothEyeHeight, targetEyeH, 14, dt);

        const targetFov = (this.isSprinting || (this.isFlying && this.keys.ctrl && horizSpeed > 0.4)) ? 84 : 75;
        this._smoothFov = dampScalar(this._smoothFov, targetFov, 10, dt);
        if (Math.abs(this.camera.fov - this._smoothFov) > 0.05) {
            this.camera.fov = this._smoothFov;
            this.camera.updateProjectionMatrix();
        }

        this.updateCameraVisuals(dt, horizSpeed);

        const bobActive = this.isGrounded && !this.isFlying && horizSpeed > 0.35;
        if (bobActive) {
            this._bobPhase += dt * (this.isSprinting ? 11.5 : (this.isSneaking ? 5.2 : 8.5));
        }
        this._bobAmount = dampScalar(this._bobAmount, bobActive ? 1 : 0, 10, dt);
        const camBobY = this._smoothCamDist <= 0.1 ? Math.abs(Math.sin(this._bobPhase)) * 0.045 * this._bobAmount : 0;

        this.camera.position.set(this.position.x, this.position.y + this._smoothEyeHeight + camBobY, this.position.z);

        if (this.avatarGroup) {
            if (horizSpeed > 0.2) {
                this.avatarWalkPhase += dt * (this.isFlying ? 4.5 : (this.isSprinting ? 11.2 : 8.5));
            }
            const swing = horizSpeed > 0.2 ? Math.sin(this.avatarWalkPhase) * (this.isFlying ? 0.22 : 0.6) : 0;
            const inst = this._avatarInstance;

            if (inst) {
                if (inst.lLeg && inst.rLeg) {
                    inst.lLeg.rotation.x = this.isFlying ? 0.18 + swing * 0.4 : swing;
                    inst.rLeg.rotation.x = this.isFlying ? 0.18 - swing * 0.4 : -swing;
                }
                if (this._avatarLeftArm && this._avatarRightArm) {
                    this._avatarLeftArm.rotation.x = this.isFlying ? -0.35 + swing * 0.3 : -swing * 0.85;
                    if (this.isSwinging) {
                        const progress = this.swingTimer / this.swingDuration;
                        this._avatarRightArm.rotation.x = -Math.sin(progress * Math.PI) * 1.4 - 0.35;
                    } else {
                        this._avatarRightArm.rotation.x = this.isFlying ? -0.35 - swing * 0.3 : swing * 0.85;
                    }
                }
                if (inst.flLeg && inst.frLeg && inst.blLeg && inst.brLeg) {
                    inst.flLeg.rotation.x = swing;
                    inst.brLeg.rotation.x = swing;
                    inst.frLeg.rotation.x = -swing;
                    inst.blLeg.rotation.x = -swing;
                }
                if (inst.tailGroup) {
                    inst.tailGroup.rotation.z = Math.sin(this.avatarWalkPhase * 1.2) * 0.18;
                }
                if (inst.leftWing && inst.rightWing) {
                    const flap = Math.sin(this.avatarWalkPhase * 1.1 + performance.now() * 0.005) * 0.42;
                    inst.leftWing.rotation.z = flap;
                    inst.rightWing.rotation.z = -flap;
                }
                if (Array.isArray(inst.spiderLegs)) {
                    inst.spiderLegs.forEach((leg, idx) => {
                        if (leg?.rotation) leg.rotation.x = (idx % 2 === 0 ? 1 : -1) * swing * 0.45;
                    });
                }
                if (Array.isArray(inst.blazeRods)) {
                    inst.blazeRods.forEach((rod, idx) => {
                        if (rod?.position) {
                            const angle = performance.now() * 0.003 + idx * ((Math.PI * 2) / inst.blazeRods.length);
                            const r = idx < 4 ? 0.55 : 0.82;
                            rod.position.x = Math.cos(angle) * r;
                            rod.position.z = Math.sin(angle) * r;
                        }
                    });
                }
            } else {
                if (this.avatarHead) {
                    this.avatarHead.rotation.x = -Math.asin(Math.max(-0.95, Math.min(0.95, this._lookDir.y)));
                }
                if (this.avatarLLeg && this.avatarRLeg) {
                    this.avatarLLeg.rotation.x = this.isFlying ? 0.18 + swing * 0.4 : swing;
                    this.avatarRLeg.rotation.x = this.isFlying ? 0.18 - swing * 0.4 : -swing;
                }
                if (this._avatarLeftArm && this._avatarRightArm) {
                    this._avatarLeftArm.rotation.x = this.isFlying ? -0.35 + swing * 0.3 : -swing * 0.85;
                    if (this.isSwinging) {
                        const progress = this.swingTimer / this.swingDuration;
                        this._avatarRightArm.rotation.x = -Math.sin(progress * Math.PI) * 1.4 - 0.35;
                    } else {
                        this._avatarRightArm.rotation.x = this.isFlying ? -0.35 - swing * 0.3 : swing * 0.85;
                    }
                }
            }
        }

        if (this.drillBitMesh) {
            this.drillBitMesh.rotation.z += dt * (this.isSwinging ? 22.0 : 5.5);
        }

        this._equipAnim = Math.max(0, this._equipAnim - dt * 5.5);
        if (this.handContainer) {
            const bobX = -Math.cos(this._bobPhase) * 0.045 * this._bobAmount;
            const bobY = -Math.abs(Math.sin(this._bobPhase)) * 0.045 * this._bobAmount;
            const equipDrop = (this._equipAnim * this._equipAnim) * 0.42;
            if (this.isSwinging) {
                this.swingTimer += dt;
                if (this.swingTimer >= this.swingDuration) {
                    this.isSwinging = false;
                    this.handContainer.position.set(
                        this._baseHandPos.x + bobX,
                        this._baseHandPos.y + bobY - equipDrop,
                        this._baseHandPos.z
                    );
                    this.handContainer.rotation.copy(this._baseHandRot);
                } else {
                    const progress = Math.min(1, this.swingTimer / this.swingDuration);
                    const swingEase = Math.sin(Math.sqrt(progress) * Math.PI);
                    this.handContainer.position.set(
                        this._baseHandPos.x - 0.28 * swingEase + bobX,
                        this._baseHandPos.y + 0.12 * Math.sin(progress * Math.PI) + bobY - equipDrop,
                        this._baseHandPos.z - 0.14 * swingEase
                    );
                    this.handContainer.rotation.set(
                        this._baseHandRot.x - 0.62 * swingEase,
                        this._baseHandRot.y + 0.52 * swingEase,
                        this._baseHandRot.z + 0.30 * swingEase
                    );
                }
            } else {
                this.handContainer.position.set(
                    this._baseHandPos.x + bobX,
                    this._baseHandPos.y + bobY - equipDrop,
                    this._baseHandPos.z
                );
                this.handContainer.rotation.copy(this._baseHandRot);
            }
        }
    }

    getArmorReduction(damageSource = 'normal') {
        return computeArmorReduction(this.armor, damageSource);
    }

    takeDamage(amount, damageSource = 'normal', attackerMob = null) {
        if (this.health <= 0) return;

        const reduction = this.getArmorReduction(damageSource);
        const finalDamage = amount * (1 - reduction);
        this.health = Math.max(0, this.health - finalDamage);

        if (attackerMob && typeof attackerMob.takeDamage === 'function' && attackerMob.hp > 0) {
            const thornsDamage = computeThornsDamage(this.armor);
            if (thornsDamage > 0) {
                attackerMob.takeDamage(thornsDamage);
            }
        }

        sounds.playHurtSound();
        flashScreen('rgba(255, 0, 0, 0.28)', 80, 200);

        if (this.health <= 0) {
            this.die();
        }
    }

    heal(amount) {
        if (this.health <= 0) return;
        this.health = Math.min(this.maxHealth, this.health + amount);
        flashScreen('rgba(0, 255, 128, 0.16)', 100, 200);
    }

    die() {
        sounds.playExplosionSound();
        this.showNotification('Kamu gugur dan kembali ke titik spawn.');
        this.respawn();
    }

    showNotification(message) {
        const toast = document.getElementById('toast-msg');
        if (toast) {
            toast.textContent = message;
            toast.classList.add('show');
            if (this.toastTimer) clearTimeout(this.toastTimer);
            this.toastTimer = setTimeout(() => {
                toast.classList.remove('show');
            }, 2800);
        }
    }

    setupTouchInput() {
        document.body.classList.add('is-mobile');

        const joystickBase = document.getElementById('mobile-joystick-base');
        const joystickHandle = document.getElementById('mobile-joystick-handle');
        const jumpBtn = document.getElementById('mobile-btn-jump');
        const descendBtn = document.getElementById('mobile-btn-descend');

        if (!joystickBase || !joystickHandle || !jumpBtn) return;

        let joystickTouchId = null;
        let joystickStartX = 0;
        let joystickStartY = 0;
        const maxJoystickDistance = 42;

        let lookTouchId = null;
        let lastLookX = 0;
        let lastLookY = 0;

        jumpBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            jumpBtn.classList.add('active');
            if (!this.ridingMinecart) {
                const tap = stepFlightDoubleTap(this._lastSpaceTapMs, performance.now(), this.isFlying);
                this._lastSpaceTapMs = tap.nextLastTapMs;
                if (tap.toggled) {
                    this.setFlying(tap.nextFlying);
                }
            }
            this.keys.jump = true;
        });
        jumpBtn.addEventListener('touchend', (e) => {
            e.preventDefault();
            jumpBtn.classList.remove('active');
            this.keys.jump = false;
        });
        jumpBtn.addEventListener('touchcancel', (e) => {
            e.preventDefault();
            jumpBtn.classList.remove('active');
            this.keys.jump = false;
        });

        if (descendBtn) {
            descendBtn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                descendBtn.classList.add('active');
                this.keys.descend = true;
            });
            descendBtn.addEventListener('touchend', (e) => {
                e.preventDefault();
                descendBtn.classList.remove('active');
                this.keys.descend = false;
            });
            descendBtn.addEventListener('touchcancel', (e) => {
                e.preventDefault();
                descendBtn.classList.remove('active');
                this.keys.descend = false;
            });
        }

        window.addEventListener('touchstart', (e) => {
            if (isAnyOverlayOpen()) return;

            const isInteractive = e.target.closest('button') ||
                                  e.target.closest('.hotbar-slot') ||
                                  e.target.closest('#hotbar-wrapper') ||
                                  e.target.closest('#actions-panel');
            if (!isInteractive) {
                e.preventDefault();
            }

            for (let i = 0; i < e.changedTouches.length; i++) {
                const touch = e.changedTouches[i];
                const clientX = touch.clientX;
                const clientY = touch.clientY;

                if (isInteractive) continue;

                if (clientX < window.innerWidth * 0.42) {
                    if (joystickTouchId === null) {
                        joystickTouchId = touch.identifier;
                        const rect = joystickBase.getBoundingClientRect();
                        joystickStartX = rect.left + rect.width / 2;
                        joystickStartY = rect.top + rect.height / 2;
                    }
                } else if (lookTouchId === null) {
                    lookTouchId = touch.identifier;
                    lastLookX = clientX;
                    lastLookY = clientY;
                }
            }
        }, { passive: false });

        window.addEventListener('touchmove', (e) => {
            if (isAnyOverlayOpen()) return;

            const isHotbar = e.target.closest('#hotbar-container');
            if (!isHotbar) {
                e.preventDefault();
            }

            for (let i = 0; i < e.touches.length; i++) {
                const touch = e.touches[i];

                if (touch.identifier === joystickTouchId) {
                    let dx = touch.clientX - joystickStartX;
                    let dy = touch.clientY - joystickStartY;

                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist > maxJoystickDistance) {
                        dx = (dx / dist) * maxJoystickDistance;
                        dy = (dy / dist) * maxJoystickDistance;
                    }

                    joystickHandle.style.transform = `translate(${dx}px, ${dy}px)`;
                    joystickHandle.style.transition = 'none';

                    const normalizedX = dx / maxJoystickDistance;
                    const normalizedY = dy / maxJoystickDistance;

                    this.keys.left = normalizedX < -0.25;
                    this.keys.right = normalizedX > 0.25;
                    this.keys.forward = normalizedY < -0.25;
                    this.keys.backward = normalizedY > 0.25;
                }

                if (touch.identifier === lookTouchId) {
                    const dx = touch.clientX - lastLookX;
                    const dy = touch.clientY - lastLookY;

                    const sensitivity = 0.005;
                    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
                    euler.setFromQuaternion(this.camera.quaternion);

                    euler.y -= dx * sensitivity;
                    euler.x -= dy * sensitivity;
                    euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x));
                    this.camera.quaternion.setFromEuler(euler);

                    lastLookX = touch.clientX;
                    lastLookY = touch.clientY;
                }
            }
        }, { passive: false });

        const endTouch = (touch) => {
            if (touch.identifier === joystickTouchId) {
                joystickHandle.style.transform = 'translate(0px, 0px)';
                joystickHandle.style.transition = 'transform 0.15s ease';
                this.keys.left = false;
                this.keys.right = false;
                this.keys.forward = false;
                this.keys.backward = false;
                joystickTouchId = null;
            }
            if (touch.identifier === lookTouchId) {
                lookTouchId = null;
            }
        };

        window.addEventListener('touchend', (e) => {
            for (let i = 0; i < e.changedTouches.length; i++) {
                endTouch(e.changedTouches[i]);
            }
        });

        window.addEventListener('touchcancel', (e) => {
            for (let i = 0; i < e.changedTouches.length; i++) {
                endTouch(e.changedTouches[i]);
            }
        });
    }

    initHand(scene, handScene = null) {
        this.handContainer = new THREE.Group();
        this.handContainer.position.copy(this._baseHandPos);
        this.handContainer.rotation.copy(this._baseHandRot);

        const handGeo = new THREE.BoxGeometry(0.28, 0.28, 0.88);
        const handMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: textures.playerArm });
        const handMesh = new THREE.Mesh(handGeo, handMat);
        handMesh.position.set(0.14, -0.10, 0.16);
        handMesh.rotation.set(-0.46, 0.42, 0.34);
        this.handMesh = handMesh;
        this.handContainer.add(handMesh);

        if (handScene) {
            handScene.add(this.handContainer);
        } else {
            this.camera.add(this.handContainer);
        }
        scene.add(this.camera);

        this.initAvatar(scene);
        this.updateHeldItem('grass', false);
    }

    initAvatar(scene) {
        if (this.avatarGroup) return;
        const group = new THREE.Group();
        this._buildDefaultSteveAvatar(group);
        group.visible = isThirdPersonCamera(this.cameraMode);
        this.avatarGroup = group;
        this._setupAvatarHands();
        scene.add(group);
    }

    _setupAvatarHands() {
        if (this._avatarHeldItem) {
            this._avatarHeldSlot?.remove(this._avatarHeldItem);
            this.disposeHeldObject(this._avatarHeldItem);
            this._avatarHeldItem = null;
        }
        if (this._avatarHeldSlot?.parent) {
            this._avatarHeldSlot.parent.remove(this._avatarHeldSlot);
        }
        this._avatarHeldSlot = null;
        this._avatarRightArm = null;
        this._avatarLeftArm = null;
        if (!this.avatarGroup) return;

        const inst = this._avatarInstance;
        const armA = inst ? inst.lArm : this.avatarLArm;
        const armB = inst ? inst.rArm : this.avatarRArm;

        // Avatars face +Z, so anatomical RIGHT hand is at smaller X (negative X) and LEFT is at positive X
        if (armA && armB && armA.position && armB.position) {
            if (armA.position.x <= armB.position.x) {
                this._avatarRightArm = armA;
                this._avatarLeftArm = armB;
            } else {
                this._avatarRightArm = armB;
                this._avatarLeftArm = armA;
            }
        }

        const slot = new THREE.Group();
        // Flip Y by PI so items whose front points -Z in POV 1 point forward +Z with the avatar
        slot.rotation.y = Math.PI;

        if (this._avatarRightArm) {
            let handY = -0.58;
            if (this._avatarRightArm.children?.length > 0) {
                let minY = Infinity;
                for (const child of this._avatarRightArm.children) {
                    if (child.isMesh && child.geometry) {
                        child.geometry.computeBoundingBox?.();
                        const bb = child.geometry.boundingBox;
                        if (bb) minY = Math.min(minY, child.position.y + bb.min.y);
                    }
                }
                if (Number.isFinite(minY) && minY < 0) handY = minY + 0.08;
            }
            slot.position.set(0, handY, 0.16);
            this._avatarRightArm.add(slot);
        } else {
            const halfW = (this._avatarVisualWidth || 0.6) * 0.5;
            const halfD = (this._avatarVisualDepth || 0.6) * 0.5;
            slot.position.set(
                -Math.min(1.25, halfW + 0.16),
                Math.min(1.45, (this._avatarVisualHeight || 1.8) * 0.48),
                Math.min(1.35, halfD * 0.7 + 0.20)
            );
            this.avatarGroup.add(slot);
        }

        this._avatarHeldSlot = slot;
        this._syncAvatarHeldItem();
    }

    _syncAvatarHeldItem() {
        if (!this._avatarHeldSlot) return;
        if (this._avatarHeldItem) {
            this._avatarHeldSlot.remove(this._avatarHeldItem);
            this.disposeHeldObject(this._avatarHeldItem);
            this._avatarHeldItem = null;
        }
        if (!this._heldItemType) return;
        const built = this._createHeldItemMesh(this._heldItemType, this._heldItemEnchanted, 'third');
        if (built?.mesh) {
            this._avatarHeldItem = built.mesh;
            this._avatarHeldSlot.add(built.mesh);
        }
    }

    _buildDefaultSteveAvatar(group) {
        const skinMat = new THREE.MeshLambertMaterial({ color: 0xb58567 });
        const hairMat = new THREE.MeshLambertMaterial({ color: 0x432d1c });
        const faceMat = new THREE.MeshLambertMaterial({ map: textures.playerFace });
        const shirtMat = new THREE.MeshLambertMaterial({ color: 0x14b8b8 });
        const pantsMat = new THREE.MeshLambertMaterial({ color: 0x3b2f8c });
        const shoeMat = new THREE.MeshLambertMaterial({ color: 0x4b5563 });

        const headGrp = new THREE.Group();
        headGrp.position.set(0, 1.56, 0);
        const headMats = [skinMat, skinMat, hairMat, skinMat, faceMat, hairMat];
        const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), headMats);
        headMesh.castShadow = true;
        headGrp.add(headMesh);
        group.add(headGrp);
        this.avatarHead = headGrp;

        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.68, 0.26), shirtMat);
        torso.position.set(0, 0.98, 0);
        torso.castShadow = true;
        group.add(torso);

        const makeArm = (px) => {
            const armGrp = new THREE.Group();
            armGrp.position.set(px, 1.28, 0);
            const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.18), shirtMat);
            sleeve.position.set(0, -0.17, 0);
            sleeve.castShadow = true;
            const hand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.18), skinMat);
            hand.position.set(0, -0.48, 0);
            hand.castShadow = true;
            armGrp.add(sleeve, hand);
            group.add(armGrp);
            return armGrp;
        };
        this.avatarLArm = makeArm(-0.34);
        this.avatarRArm = makeArm(0.34);

        const makeLeg = (px) => {
            const legGrp = new THREE.Group();
            legGrp.position.set(px, 0.64, 0);
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.50, 0.20), pantsMat);
            leg.position.set(0, -0.25, 0);
            leg.castShadow = true;
            const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.22), shoeMat);
            shoe.position.set(0, -0.57, 0.01);
            shoe.castShadow = true;
            legGrp.add(leg, shoe);
            group.add(legGrp);
            return legGrp;
        };
        this.avatarLLeg = makeLeg(-0.12);
        this.avatarRLeg = makeLeg(0.12);
    }

    disposeHeldObject(obj) {
        if (!obj) return;
        obj.traverse(child => {
            if (child.isMesh) {
                if (child.geometry) child.geometry.dispose();
                if (!child.userData.sharedMaterial && child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            }
        });
    }

    updateHeldItem(type, isEnchanted = false) {
        if (!this.handContainer) return;

        const nextType = type || null;
        const nextEnch = Boolean(isEnchanted);
        if (this.handMesh) {
            this.handMesh.visible = true;
            if (!nextType) {
                this.handMesh.position.set(0.14, -0.10, 0.16);
                this.handMesh.rotation.set(-0.46, 0.42, 0.34);
            } else {
                this.handMesh.position.set(0.22, -0.22, 0.24);
                this.handMesh.rotation.set(-0.42, 0.36, 0.28);
            }
        }
        if (this._heldItemType === nextType && this._heldItemEnchanted === nextEnch) {
            return;
        }
        this._heldItemType = nextType;
        this._heldItemEnchanted = nextEnch;

        if (this.heldItem) {
            this.handContainer.remove(this.heldItem);
            this.disposeHeldObject(this.heldItem);
            this.heldItem = null;
        }
        this.drillBitMesh = null;
        this._equipAnim = 1.0;

        if (nextType) {
            const built = this._createHeldItemMesh(nextType, nextEnch, 'first');
            if (built?.mesh) {
                this.heldItem = built.mesh;
                this.drillBitMesh = built.drillBit || null;
                this.handContainer.add(this.heldItem);
            }
        }
        this._syncAvatarHeldItem();
    }

    _createHeldItemMesh(type, isEnchanted = false, mode = 'first') {
        const glintEmissive = isEnchanted ? new THREE.Color(0x9d4edd) : new THREE.Color(0x000000);
        const glintIntensity = isEnchanted ? 0.55 : 0;
        let heldMesh = null;
        let drillBit = null;
        let kind = 'item';
        let firstPos = [-0.06, 0.14, -0.08];
        let firstRot = [0.2, 0.4, 0.1];

        if (type === 'bow') {
            const group = new THREE.Group();
            const bodyMat = new THREE.MeshLambertMaterial({
                color: 0x27272a,
                emissive: glintEmissive,
                emissiveIntensity: glintIntensity
            });
            const barrelMat = new THREE.MeshLambertMaterial({
                color: 0x3f3f46,
                emissive: glintEmissive,
                emissiveIntensity: glintIntensity
            });
            const hazardMat = new THREE.MeshLambertMaterial({
                color: 0xfacc15,
                emissive: glintEmissive,
                emissiveIntensity: glintIntensity
            });
            const stockMat = new THREE.MeshLambertMaterial({
                color: 0x334155,
                emissive: glintEmissive,
                emissiveIntensity: glintIntensity
            });
            const coreMat = new THREE.MeshBasicMaterial({ color: 0x84cc16 });
            const scopeGlowMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });

            const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.052, 0.14), bodyMat);
            receiver.position.set(0, 0, 0);
            const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.15), barrelMat);
            barrel.position.set(0, 0.006, -0.14);
            const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.035), bodyMat);
            muzzle.position.set(0, 0.006, -0.22);
            const hazardBand = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.038, 0.025), hazardMat);
            hazardBand.position.set(0, 0.006, -0.11);
            const uraniumCore = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.022, 0.075), coreMat);
            uraniumCore.position.set(0, 0.004, -0.01);
            const scopeRail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.085), bodyMat);
            scopeRail.position.set(0, 0.038, -0.02);
            const scopeLens = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.01), scopeGlowMat);
            scopeLens.position.set(0, 0.038, -0.066);
            const grip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.068, 0.034), bodyMat);
            grip.position.set(0, -0.05, 0.035);
            grip.rotation.x = 0.24;
            const stock = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.056, 0.095), stockMat);
            stock.position.set(0, -0.01, 0.11);

            group.add(receiver, barrel, muzzle, hazardBand, uraniumCore, scopeRail, scopeLens, grip, stock);
            heldMesh = group;
            kind = 'tool';
            firstPos = [-0.06, 0.16, -0.08];
            firstRot = [0.05, 0.08, 0];
        } else if (type.startsWith('sword_')) {
            const group = new THREE.Group();
            const matColor = type.includes('diamond')
                ? 0x38bdf8
                : type.includes('iron')
                    ? 0xd4d4d8
                    : type.includes('stone')
                        ? 0x94a3b8
                        : 0xb07d56;
            const bladeMat = new THREE.MeshLambertMaterial({
                color: matColor,
                emissive: glintEmissive,
                emissiveIntensity: glintIntensity
            });
            const hiltMat = new THREE.MeshLambertMaterial({ color: 0x6d4c33 });

            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.19, 0.032), bladeMat);
            blade.position.set(0, 0.08, 0);
            const guard = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.08), hiltMat);
            guard.position.set(0, -0.015, 0);
            const grip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.06, 0.018), hiltMat);
            grip.position.set(0, -0.05, 0);

            group.add(blade, guard, grip);
            heldMesh = group;
            kind = 'tool';
            firstPos = [-0.06, 0.18, -0.08];
            firstRot = [-0.35, 0.3, 0];
        } else if (type.startsWith('pickaxe_')) {
            const group = new THREE.Group();
            const matColor = type.includes('diamond')
                ? 0x38bdf8
                : type.includes('iron')
                    ? 0xd4d4d8
                    : type.includes('stone')
                        ? 0x94a3b8
                        : 0xb07d56;
            const headMat = new THREE.MeshLambertMaterial({
                color: matColor,
                emissive: glintEmissive,
                emissiveIntensity: glintIntensity
            });
            const stickMat = new THREE.MeshLambertMaterial({ color: 0x784f30 });

            const stick = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.18, 0.016), stickMat);
            stick.position.set(0, 0.04, 0);
            const head = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.03, 0.13), headMat);
            head.position.set(0, 0.12, 0);

            group.add(stick, head);
            heldMesh = group;
            kind = 'tool';
            firstPos = [-0.06, 0.16, -0.08];
            firstRot = [-0.3, 0.35, 0];
        } else if (type === 'stick') {
            const stickMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
            const stick = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.17, 0.016), stickMat);
            heldMesh = stick;
            kind = 'tool';
            firstPos = [-0.06, 0.16, -0.08];
            firstRot = [-0.35, 0.25, 0.2];
        } else if (type === 'golden_apple') {
            const appleGroup = new THREE.Group();
            const fruit = new THREE.Mesh(
                new THREE.BoxGeometry(0.085, 0.085, 0.085),
                new THREE.MeshLambertMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.28 })
            );
            const stem = new THREE.Mesh(
                new THREE.BoxGeometry(0.014, 0.03, 0.014),
                new THREE.MeshLambertMaterial({ color: 0x6b3a12 })
            );
            stem.position.set(0, 0.055, 0);
            const leaf = new THREE.Mesh(
                new THREE.BoxGeometry(0.03, 0.014, 0.02),
                new THREE.MeshLambertMaterial({ color: 0x22c55e })
            );
            leaf.position.set(0.02, 0.055, 0);
            appleGroup.add(fruit, stem, leaf);
            heldMesh = appleGroup;
            firstRot = [0.18, 0.38, 0.08];
        } else if (type === 'coal') {
            heldMesh = new THREE.Mesh(
                new THREE.BoxGeometry(0.075, 0.065, 0.06),
                new THREE.MeshLambertMaterial({ color: 0x262626 })
            );
            firstRot = [0.2, 0.4, 0.15];
        } else if (type === 'iron_ingot' || type === 'gold_ingot') {
            heldMesh = new THREE.Mesh(
                new THREE.BoxGeometry(0.095, 0.036, 0.055),
                new THREE.MeshLambertMaterial({ color: type === 'gold_ingot' ? 0xfbbf24 : 0xe2e8f0 })
            );
            firstRot = [0.2, 0.45, 0.1];
        } else if (
            type.startsWith('helmet_') ||
            type.startsWith('chestplate_') ||
            type.startsWith('leggings_') ||
            type.startsWith('boots_')
        ) {
            const armorColor = type.includes('diamond')
                ? 0x38bdf8
                : (type.includes('gold') ? 0xfbbf24 : 0xd4d4d8);
            const armorMat = new THREE.MeshLambertMaterial({
                color: armorColor,
                emissive: glintEmissive,
                emissiveIntensity: glintIntensity
            });
            const armorDims = type.startsWith('helmet_')
                ? [0.09, 0.075, 0.09]
                : (type.startsWith('chestplate_')
                    ? [0.10, 0.10, 0.05]
                    : (type.startsWith('leggings_') ? [0.085, 0.10, 0.045] : [0.09, 0.055, 0.075]));
            heldMesh = new THREE.Mesh(new THREE.BoxGeometry(armorDims[0], armorDims[1], armorDims[2]), armorMat);
            firstRot = [0.18, 0.42, 0.08];
        } else if (type === 'lapis') {
            const lapisMat = new THREE.MeshLambertMaterial({ color: 0x2563eb });
            heldMesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.07, 0.025), lapisMat);
            firstRot = [0.2, 0.4, 0.15];
        } else if (type === 'book' || type === 'enchanted_book') {
            const group = new THREE.Group();
            const coverMat = new THREE.MeshLambertMaterial({
                color: type === 'enchanted_book' ? 0x6d28d9 : 0x92400e,
                emissive: type === 'enchanted_book' ? new THREE.Color(0x9d4edd) : new THREE.Color(0x000000),
                emissiveIntensity: type === 'enchanted_book' ? 0.6 : 0
            });
            const pageMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
            const cover = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.024), coverMat);
            const pages = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.082, 0.018), pageMat);
            pages.position.set(0.004, 0, 0);
            group.add(cover, pages);

            heldMesh = group;
            firstRot = [0.25, 0.45, 0.1];
        } else if (type === 'eye_of_ender') {
            const eyeMat = new THREE.MeshLambertMaterial({
                map: textures.eyeOfEnder,
                emissive: new THREE.Color(0x059669),
                emissiveIntensity: 0.65
            });
            const eyeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.065), eyeMat);
            heldMesh = eyeMesh;
            firstRot = [0.25, 0.45, 0.15];
        } else if (type === 'hand_drill') {
            const drillGroup = new THREE.Group();
            const bodyMat = new THREE.MeshLambertMaterial({
                color: 0xf59e0b,
                emissive: glintEmissive,
                emissiveIntensity: glintIntensity
            });
            const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
            const chuckMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
            const tipMat = new THREE.MeshLambertMaterial({
                color: 0x38bdf8,
                emissive: glintEmissive,
                emissiveIntensity: glintIntensity
            });

            const body = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.064, 0.13), bodyMat);
            const handle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.078, 0.038), darkMat);
            handle.position.set(0, -0.056, 0.032);
            handle.rotation.x = 0.2;
            const chuck = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.046, 0.034), chuckMat);
            chuck.position.set(0, 0, -0.08);

            const bitGroup = new THREE.Group();
            bitGroup.position.set(0, 0, -0.135);
            const bitBase = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.075), tipMat);
            const bitTip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.06), chuckMat);
            bitTip.position.set(0, 0, -0.055);
            bitGroup.add(bitBase, bitTip);
            drillBit = bitGroup;

            drillGroup.add(body, handle, chuck, bitGroup);
            heldMesh = drillGroup;
            kind = 'tool';
            firstPos = [-0.06, 0.16, -0.08];
            firstRot = [0.08, 0.1, 0];
        } else if (type === 'minecart') {
            const cartGroup = new THREE.Group();
            const ironMat = new THREE.MeshLambertMaterial({ color: 0x8b95a5 });
            const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
            const base = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.095), darkMat);
            const front = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.012), ironMat);
            front.position.set(0, 0.02, 0.042);
            const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.012), ironMat);
            back.position.set(0, 0.02, -0.042);
            const left = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.04, 0.084), ironMat);
            left.position.set(-0.034, 0.02, 0);
            const right = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.04, 0.084), ironMat);
            right.position.set(0.034, 0.02, 0);
            cartGroup.add(base, front, back, left, right);
            heldMesh = cartGroup;
        } else if (type.startsWith('spawn_')) {
            const SPAWN_EGG_COLORS = {
                spawn_irongolem: { shell: 0xdcdcdc, spot: 0x990000 },
                spawn_snowgolem: { shell: 0xe0e2db, spot: 0xff7a00 },
                spawn_traineater: { shell: 0x9b1c1c, spot: 0xf5e9a6 },
                spawn_seaeater: { shell: 0x4f6363, spot: 0x0b1012 },
                spawn_charles: { shell: 0xb91c1c, spot: 0xf8fafc },
                spawn_infectedocean: { shell: 0x991b1b, spot: 0xcbd5e1 },
                spawn_infectedsky: { shell: 0xe2e8f0, spot: 0xe11d48 },
                spawn_jj: { shell: 0xdc2626, spot: 0x38bdf8 },
                spawn_mikey: { shell: 0x22c55e, spot: 0xeab308 },
                spawn_redsun: { shell: 0xff2a6d, spot: 0xffffff },
                spawn_lunarmoon: { shell: 0xa8a29e, spot: 0xef4444 },
                spawn_cursedthomas: { shell: 0x0ea5e9, spot: 0xef4444 },
                spawn_bananakid: { shell: 0xfacc15, spot: 0x6b3a12 },
                spawn_carrie: { shell: 0xf8fafc, spot: 0xb91c1c },
                spawn_buu: { shell: 0x14b8a6, spot: 0x52478c },
                spawn_cookie: { shell: 0x635042, spot: 0x8b5cf6 },
                spawn_penduduk: { shell: 0x6d4c3d, spot: 0x16a34a },
                spawn_steve: { shell: 0x14b8b8, spot: 0x4736a8 },
                spawn_alex: { shell: 0xea7a26, spot: 0x73b06b },
                spawn_sandworm: { shell: 0x6b4c35, spot: 0xdc2626 },
                spawn_optimus: { shell: 0xdc2626, spot: 0x1d4ed8 },
                spawn_bloop: { shell: 0x5a7384, spot: 0xf8fafc },
                spawn_whaleeater: { shell: 0xb91c1c, spot: 0xfacc15 },
                spawn_enderman: { shell: 0x111116, spot: 0xd946ef },
                spawn_blaze: { shell: 0xf59e0b, spot: 0xfef08a },
                spawn_enderdragon: { shell: 0x18181b, spot: 0xc026d3 },
                spawn_sirenhead: { shell: 0x4a2723, spot: 0x111114 },
                spawn_househead: { shell: 0x4e3522, spot: 0xfde047 },
                spawn_pikachu: { shell: 0xfacc15, spot: 0xdc2626 },
                spawn_megatron: { shell: 0x71717a, spot: 0x9333ea },
                spawn_chicken: { shell: 0xa1a1aa, spot: 0xdc2626 },
                spawn_pig: { shell: 0xf472b6, spot: 0xbe185d },
                spawn_cow: { shell: 0x44403c, spot: 0xe7e5e4 }
            };
            const eggColors = SPAWN_EGG_COLORS[type] || { shell: 0xdcdcdc, spot: 0x990000 };
            const eggGroup = new THREE.Group();
            const eggGeo = new THREE.BoxGeometry(0.05, 0.07, 0.05);
            const eggMat = new THREE.MeshLambertMaterial({ color: eggColors.shell });
            const eggMesh = new THREE.Mesh(eggGeo, eggMat);
            eggGroup.add(eggMesh);

            const spotGeo = new THREE.BoxGeometry(0.015, 0.015, 0.015);
            const spotMat = new THREE.MeshBasicMaterial({ color: eggColors.spot });

            const spot1 = new THREE.Mesh(spotGeo, spotMat.clone());
            spot1.position.set(0.015, 0.02, 0.015);
            const spot2 = new THREE.Mesh(spotGeo.clone(), spotMat.clone());
            spot2.position.set(-0.015, -0.01, -0.015);
            eggGroup.add(spot1, spot2);
            spotMat.dispose();

            heldMesh = eggGroup;
        } else {
            const baseType = normalizeBlockType(type);
            const instMesh = this.world.instancedMeshMap.get(baseType);
            if (instMesh) {
                if (baseType === 'fence') {
                    const fenceGroup = new THREE.Group();
                    const postGeo = new THREE.BoxGeometry(0.022, 0.09, 0.022);
                    const railGeo = new THREE.BoxGeometry(0.012, 0.016, 0.095);
                    const lPost = new THREE.Mesh(postGeo, instMesh.material);
                    lPost.position.set(0, 0, -0.028);
                    lPost.userData.sharedMaterial = true;
                    const rPost = new THREE.Mesh(postGeo.clone(), instMesh.material);
                    rPost.position.set(0, 0, 0.028);
                    rPost.userData.sharedMaterial = true;
                    const upperRail = new THREE.Mesh(railGeo, instMesh.material);
                    upperRail.position.set(0, 0.022, 0);
                    upperRail.userData.sharedMaterial = true;
                    const lowerRail = new THREE.Mesh(railGeo.clone(), instMesh.material);
                    lowerRail.position.set(0, -0.016, 0);
                    lowerRail.userData.sharedMaterial = true;
                    fenceGroup.add(lPost, rPost, upperRail, lowerRail);
                    heldMesh = fenceGroup;
                    kind = 'thin';
                } else if (baseType === 'wire') {
                    const wireMat = this.world.auxMeshMap.get('wire_panel')?.material || instMesh.material;
                    const geo = new THREE.BoxGeometry(0.016, 0.09, 0.095);
                    heldMesh = new THREE.Mesh(geo, wireMat);
                    heldMesh.userData.sharedMaterial = true;
                    kind = 'thin';
                } else {
                    const heldDims = {
                        rail: [0.35, 0.05, 0.35],
                        powered_rail: [0.35, 0.05, 0.35],
                        redstone: [0.32, 0.045, 0.32],
                        saw: [0.32, 0.18, 0.32],
                        pressure_plate: [0.32, 0.07, 0.32],
                        button: [0.19, 0.10, 0.16],
                        lever: [0.24, 0.14, 0.24]
                    }[baseType] || [0.36, 0.36, 0.36];
                    const geo = new THREE.BoxGeometry(heldDims[0], heldDims[1], heldDims[2]);
                    heldMesh = new THREE.Mesh(geo, instMesh.material);
                    heldMesh.userData.sharedMaterial = true;
                    kind = 'block';
                }
                firstPos = [-0.08, 0.14, -0.06];
                firstRot = [0.18, Math.PI / 4, 0.04];
            } else {
                const fallbackMat = new THREE.MeshLambertMaterial({
                    color: 0xd4d4d8,
                    emissive: glintEmissive,
                    emissiveIntensity: glintIntensity
                });
                heldMesh = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.085), fallbackMat);
            }
        }

        if (!heldMesh) return null;
        if (mode === 'third') {
            const thirdScale = kind === 'thin' ? 2.5 : (kind === 'tool' ? 2.1 : (kind === 'block' ? 0.78 : 1.9));
            heldMesh.scale.setScalar(thirdScale);
            heldMesh.position.set(0, 0, 0);
            heldMesh.rotation.set(kind === 'tool' ? 0.15 : 0.12, kind === 'block' ? Math.PI / 4 : 0, 0);
        } else {
            const firstScale = kind === 'thin' ? 3.2 : (kind === 'tool' ? 2.4 : (kind === 'block' ? 1.0 : 2.3));
            heldMesh.scale.setScalar(firstScale);
            heldMesh.position.set(firstPos[0], firstPos[1], firstPos[2]);
            heldMesh.rotation.set(firstRot[0], firstRot[1], firstRot[2]);
        }
        return { mesh: heldMesh, drillBit };
    }

    swing() {
        if (this.isSwinging) return;
        this.isSwinging = true;
        this.swingTimer = 0;
    }
}
