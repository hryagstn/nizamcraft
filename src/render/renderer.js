// Renderer setup and scene initialization
import * as THREE from 'three';

export class GameRenderer {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.lights = {};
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

        // 5. Setup Window Resize Handler
        window.addEventListener('resize', this.onWindowResize.bind(this));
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
        this.lights.directional = dirLight;
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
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
        if (this.lights.ambient) {
            this.lights.ambient.color.setHex(isNether ? 0xff9b71 : (isEnd ? 0xc4b5fd : 0xffffff));
            this.lights.ambient.intensity = isNether ? 0.58 : (isEnd ? 0.55 : 0.4);
        }
        if (this.lights.directional) {
            this.lights.directional.color.setHex(isNether ? 0xffb480 : (isEnd ? 0xe9d5ff : 0xffffff));
            this.lights.directional.intensity = isNether ? 0.78 : (isEnd ? 0.85 : 0.8);
        }
    }

    render() {
        this.onBeforeRender?.();
        try {
            this.renderer.render(this.scene, this.camera);
        } finally {
            this.onAfterRender?.();
        }
    }
}
