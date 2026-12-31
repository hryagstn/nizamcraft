// Renderer setup and scene initialization
import * as THREE from 'three';

export class GameRenderer {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.handScene = null;
        this.handCamera = null;
        this.handLights = {};
        this.renderer = null;
        this.lights = {};
        this.cloudGroup = null;
        this.onBeforeRender = null;
        this.onAfterRender = null;
        
        this.init();
    }

    init() {
        // 1. Create Scene with Sky Color
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky Blue
        
        // Add beautiful atmosphere fog
        this.scene.fog = new THREE.FogExp2(0x87CEEB, 0.013);

        // 2. Create Camera
        this.camera = new THREE.PerspectiveCamera(
            75, 
            window.innerWidth / window.innerHeight, 
            0.1, 
            1000
        );

        // 3. Create WebGL Renderer with mobile optimizations
        const isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.innerWidth < 950;
        this.renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: "high-performance" });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(isMobile ? 1.0 : Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = !isMobile;
        if (!isMobile) {
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        }
        
        // Append renderer to body
        document.body.appendChild(this.renderer.domElement);

        // 4. Setup lighting (Ambient + Directional with shadows)
        this.setupLights();
        this.setupClouds();
        this.setupHandOverlay();

        // 5. Setup Window Resize Handler
        window.addEventListener('resize', this.onWindowResize.bind(this));
    }

    setupClouds() {
        const group = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.78
        });
        const specs = [
            [-58, -50, 14, 7], [-26, -54, 18, 8], [12, -46, 12, 6], [44, -52, 16, 9],
            [-52, -20, 16, 8], [-12, -16, 11, 7], [24, -22, 20, 9], [56, -14, 13, 6],
            [-62, 16, 15, 7], [-22, 18, 17, 8], [16, 14, 13, 6], [52, 20, 19, 9],
            [-46, 48, 12, 7], [-6, 54, 18, 8], [28, 46, 15, 7], [60, 52, 14, 6]
        ];
        for (const [x, z, w, d] of specs) {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), mat);
            mesh.position.set(x, 27, z);
            group.add(mesh);
        }
        this.cloudGroup = group;
        this.scene.add(group);
    }

    updateEnvironment(dt, anchorPos = null) {
        const ax = anchorPos ? anchorPos.x : 0;
        const az = anchorPos ? anchorPos.z : 0;
        if (this.lights.directional && anchorPos) {
            const tx = Math.round(ax);
            const tz = Math.round(az);
            this.lights.directional.target.position.set(tx, 0, tz);
            this.lights.directional.position.set(tx + 20, 40, tz + 20);
        }
        if (!this.cloudGroup || !this.cloudGroup.visible || !Number.isFinite(dt) || dt <= 0) return;
        const drift = 0.85 * dt;
        const span = 72;
        for (const cloud of this.cloudGroup.children) {
            cloud.position.x += drift;
            if (cloud.position.x > ax + span) cloud.position.x -= span * 2;
            else if (cloud.position.x < ax - span) cloud.position.x += span * 2;
            if (cloud.position.z > az + span) cloud.position.z -= span * 2;
            else if (cloud.position.z < az - span) cloud.position.z += span * 2;
        }
    }

    setupLights() {
        // Ambient Light - soft environment fill
        this.lights.ambient = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(this.lights.ambient);

        // Directional Light - simulates the Sun
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(20, 40, 20);
        
        const isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.innerWidth < 950;
        dirLight.castShadow = !isMobile;
        
        if (!isMobile) {
            // Optimize shadow maps for voxel grid performance
            dirLight.shadow.mapSize.width = 1024;
            dirLight.shadow.mapSize.height = 1024;
            dirLight.shadow.camera.near = 0.5;
            dirLight.shadow.camera.far = 140;
            
            const d = 48; // Orthographic coverage
            dirLight.shadow.camera.left = -d;
            dirLight.shadow.camera.right = d;
            dirLight.shadow.camera.top = d;
            dirLight.shadow.camera.bottom = -d;
            dirLight.shadow.bias = -0.0005;
        }

        this.scene.add(dirLight);
        this.scene.add(dirLight.target);
        this.lights.directional = dirLight;
    }

    setupHandOverlay() {
        this.handScene = new THREE.Scene();
        this.handCamera = new THREE.PerspectiveCamera(
            70,
            window.innerWidth / window.innerHeight,
            0.01,
            20
        );
        this.handLights.ambient = new THREE.AmbientLight(0xffffff, 0.55);
        this.handLights.directional = new THREE.DirectionalLight(0xffffff, 0.85);
        this.handLights.directional.position.set(3, 6, 4);
        this.handScene.add(this.handLights.ambient, this.handLights.directional);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        if (this.handCamera) {
            this.handCamera.aspect = window.innerWidth / window.innerHeight;
            this.handCamera.updateProjectionMatrix();
        }
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    setDimensionTheme(dimension = 'overworld') {
        const isNether = dimension === 'nether';
        const isEnd = dimension === 'end';
        if (this.scene) {
            const bgColor = isNether ? 0x3b0b0c : (isEnd ? 0x0c0618 : 0x87CEEB);
            const fogColor = isNether ? 0x4a0e10 : (isEnd ? 0x130824 : 0x87CEEB);
            const fogDensity = isNether ? 0.022 : (isEnd ? 0.017 : 0.013);
            this.scene.background = new THREE.Color(bgColor);
            this.scene.fog = new THREE.FogExp2(fogColor, fogDensity);
        }
        if (this.cloudGroup) {
            this.cloudGroup.visible = dimension === 'overworld';
        }
        if (this.lights.ambient) {
            this.lights.ambient.color.setHex(isNether ? 0xff9b71 : (isEnd ? 0xc4b5fd : 0xffffff));
            this.lights.ambient.intensity = isNether ? 0.58 : (isEnd ? 0.55 : 0.4);
        }
        if (this.lights.directional) {
            this.lights.directional.color.setHex(isNether ? 0xffb480 : (isEnd ? 0xe9d5ff : 0xffffff));
            this.lights.directional.intensity = isNether ? 0.78 : (isEnd ? 0.85 : 0.8);
        }
        if (this.handLights.ambient) {
            this.handLights.ambient.color.setHex(isNether ? 0xffb088 : (isEnd ? 0xd8b4fe : 0xffffff));
            this.handLights.ambient.intensity = isNether ? 0.65 : (isEnd ? 0.62 : 0.55);
        }
        if (this.handLights.directional) {
            this.handLights.directional.color.setHex(isNether ? 0xffc090 : (isEnd ? 0xe9d5ff : 0xffffff));
            this.handLights.directional.intensity = isNether ? 0.82 : (isEnd ? 0.88 : 0.85);
        }
    }

    render() {
        this.onBeforeRender?.();
        try {
            this.renderer.render(this.scene, this.camera);
            if (this.handScene && this.handCamera && this.handScene.children.some(c => c.visible && c.isGroup)) {
                this.renderer.autoClear = false;
                this.renderer.clearDepth();
                this.renderer.render(this.handScene, this.handCamera);
                this.renderer.autoClear = true;
            }
        } finally {
            this.renderer.autoClear = true;
            this.onAfterRender?.();
        }
    }
}
