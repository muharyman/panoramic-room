/**
 * Panorama Viewer — Three.js 360° sphere renderer with controls
 */
import * as THREE from 'three';

export class PanoramaViewer {
    private container: HTMLElement;
    private isUserInteracting: boolean;
    private lon: number;
    private lat: number;
    private phi: number;
    private theta: number;
    private fov: number;
    private fovTarget: number;

    public autoRotate: boolean;
    private autoRotateSpeed: number;
    private autoRotateTimeout: number | null;
    private autoRotateDelay: number;

    private onPointerDownLon: number;
    private onPointerDownLat: number;
    private onPointerDownX: number;
    private onPointerDownY: number;

    private gyroEnabled: boolean;
    private deviceOrientation: DeviceOrientationEvent | null;
    private _gyroHandler: ((e: DeviceOrientationEvent) => void) | null;

    private _lastTouchDistance: number;

    private scene!: THREE.Scene;
    private camera!: THREE.PerspectiveCamera;
    private renderer!: THREE.WebGLRenderer;
    private sphere!: THREE.Mesh;
    private material!: THREE.MeshBasicMaterial;
    private textureLoader!: THREE.TextureLoader;
    private textureCache!: Map<string, THREE.Texture>;

    constructor(container: HTMLElement) {
        this.container = container;
        this.isUserInteracting = false;
        this.lon = 0;
        this.lat = 0;
        this.phi = 0;
        this.theta = 0;
        this.fov = 75;
        this.fovTarget = 75;
        this.autoRotate = true;
        this.autoRotateSpeed = 0.15;
        this.autoRotateTimeout = null;
        this.autoRotateDelay = 5000;
        this.onPointerDownLon = 0;
        this.onPointerDownLat = 0;
        this.onPointerDownX = 0;
        this.onPointerDownY = 0;
        this.gyroEnabled = false;
        this.deviceOrientation = null;
        this._gyroHandler = null;
        this._lastTouchDistance = 0;

        this._init();
        this._bindEvents();
        this._animate();
    }

    private _init(): void {
        // Scene
        this.scene = new THREE.Scene();

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            this.fov,
            window.innerWidth / window.innerHeight,
            0.1,
            1100
        );

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.container.appendChild(this.renderer.domElement);

        // Sphere geometry (inverted)
        const geometry = new THREE.SphereGeometry(500, 60, 40);
        geometry.scale(-1, 1, 1);

        // Material with placeholder
        this.material = new THREE.MeshBasicMaterial({
            color: 0x222230,
            side: THREE.FrontSide,
        });

        this.sphere = new THREE.Mesh(geometry, this.material);
        this.scene.add(this.sphere);

        // Texture loader
        this.textureLoader = new THREE.TextureLoader();
        this.textureCache = new Map();
    }

    private _bindEvents(): void {
        const el = this.renderer.domElement;

        // Mouse
        el.addEventListener('pointerdown', (e: PointerEvent) => this._onPointerDown(e));
        el.addEventListener('pointermove', (e: PointerEvent) => this._onPointerMove(e));
        el.addEventListener('pointerup', () => this._onPointerUp());

        // Scroll / pinch zoom
        el.addEventListener('wheel', (e: WheelEvent) => this._onWheel(e), { passive: false });

        // Touch for pinch zoom
        el.addEventListener('touchstart', (e: TouchEvent) => this._onTouchStart(e), { passive: false });
        el.addEventListener('touchmove', (e: TouchEvent) => this._onTouchMove(e), { passive: false });
        el.addEventListener('touchend', () => this._onTouchEnd());

        // Resize
        window.addEventListener('resize', () => this._onResize());
    }

    private _onPointerDown(e: PointerEvent): void {
        this.isUserInteracting = true;
        this.onPointerDownX = e.clientX;
        this.onPointerDownY = e.clientY;
        this.onPointerDownLon = this.lon;
        this.onPointerDownLat = this.lat;
        this._stopAutoRotate();
    }

    private _onPointerMove(e: PointerEvent): void {
        if (!this.isUserInteracting) return;
        const sensitivity = this.fov / 500;
        this.lon = (this.onPointerDownX - e.clientX) * sensitivity + this.onPointerDownLon;
        this.lat = (e.clientY - this.onPointerDownY) * sensitivity + this.onPointerDownLat;
    }

    private _onPointerUp(): void {
        this.isUserInteracting = false;
        this._scheduleAutoRotate();
    }

    private _onWheel(e: WheelEvent): void {
        e.preventDefault();
        this.fovTarget = THREE.MathUtils.clamp(this.fovTarget + e.deltaY * 0.05, 30, 100);
        this._stopAutoRotate();
        this._scheduleAutoRotate();
    }

    private _onTouchStart(e: TouchEvent): void {
        if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            this._lastTouchDistance = Math.sqrt(dx * dx + dy * dy);
        }
    }

    private _onTouchMove(e: TouchEvent): void {
        if (e.touches.length === 2) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const delta = this._lastTouchDistance - dist;
            this.fovTarget = THREE.MathUtils.clamp(this.fovTarget + delta * 0.1, 30, 100);
            this._lastTouchDistance = dist;
        }
    }

    private _onTouchEnd(): void {
        this._lastTouchDistance = 0;
    }

    private _onResize(): void {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    private _stopAutoRotate(): void {
        if (this.autoRotateTimeout !== null) {
            clearTimeout(this.autoRotateTimeout);
            this.autoRotateTimeout = null;
        }
        this.autoRotate = false;
    }

    private _scheduleAutoRotate(): void {
        if (this.autoRotateTimeout !== null) clearTimeout(this.autoRotateTimeout);
        this.autoRotateTimeout = window.setTimeout(() => {
            this.autoRotate = true;
        }, this.autoRotateDelay);
    }

    private _animate(): void {
        requestAnimationFrame(() => this._animate());

        // Auto-rotate
        if (this.autoRotate && !this.isUserInteracting && !this.gyroEnabled) {
            this.lon += this.autoRotateSpeed;
        }

        // Gyroscope
        if (this.gyroEnabled && this.deviceOrientation) {
            const { alpha, beta } = this.deviceOrientation;
            if (alpha !== null && beta !== null) {
                this.lon = alpha;
                this.lat = beta - 90;
            }
        }

        // Smooth FOV
        this.fov += (this.fovTarget - this.fov) * 0.05;
        this.camera.fov = this.fov;
        this.camera.updateProjectionMatrix();

        // Clamp latitude
        this.lat = Math.max(-85, Math.min(85, this.lat));

        // Convert to radians
        this.phi = THREE.MathUtils.degToRad(90 - this.lat);
        this.theta = THREE.MathUtils.degToRad(this.lon);

        // Camera look target
        const target = new THREE.Vector3();
        target.setFromSphericalCoords(1, this.phi, this.theta);
        this.camera.lookAt(target);

        this.renderer.render(this.scene, this.camera);
    }

    /**
     * Load a panorama image and apply it to the sphere
     */
    public loadPanorama(url: string): Promise<void> {
        return new Promise((resolve) => {
            // Check cache
            if (this.textureCache.has(url)) {
                this.material.map = this.textureCache.get(url) as THREE.Texture;
                this.material.color.set(0xffffff);
                this.material.needsUpdate = true;
                resolve();
                return;
            }

            this.textureLoader.load(
                url,
                (texture: THREE.Texture) => {
                    texture.colorSpace = THREE.SRGBColorSpace;
                    texture.minFilter = THREE.LinearFilter;
                    texture.magFilter = THREE.LinearFilter;
                    this.textureCache.set(url, texture);
                    this.material.map = texture;
                    this.material.color.set(0xffffff);
                    this.material.needsUpdate = true;
                    resolve();
                },
                undefined,
                (err) => {
                    // If panorama fails to load, create a procedural one
                    console.warn('Panorama load failed, using procedural:', err);
                    this._applyProceduralPanorama(url);
                    resolve();
                }
            );
        });
    }

    /**
     * Create a procedural panorama when no image is available
     */
    private _applyProceduralPanorama(id: string): void {
        const canvas = document.createElement('canvas');
        canvas.width = 2048;
        canvas.height = 1024;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Create gradient based on scene id hash
        let hue = 0;
        for (let i = 0; i < id.length; i++) {
            hue = (hue + id.charCodeAt(i) * 37) % 360;
        }

        // Background gradient
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, `hsl(${hue}, 25%, 15%)`);
        grad.addColorStop(0.5, `hsl(${(hue + 40) % 360}, 30%, 22%)`);
        grad.addColorStop(1, `hsl(${(hue + 80) % 360}, 20%, 12%)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Floor line
        ctx.strokeStyle = `hsla(${hue}, 40%, 40%, 0.3)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height * 0.65);
        ctx.lineTo(canvas.width, canvas.height * 0.65);
        ctx.stroke();

        // Grid lines for room feel
        ctx.strokeStyle = `hsla(${hue}, 30%, 35%, 0.15)`;
        ctx.lineWidth = 1;
        for (let x = 0; x < canvas.width; x += 128) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
        }
        for (let y = 0; y < canvas.height; y += 128) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }

        // Room label
        ctx.fillStyle = `hsla(${hue}, 50%, 70%, 0.6)`;
        ctx.font = 'bold 48px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = id.replace(/-/g, ' ').toUpperCase().replace('/PANORAMAS/', '').replace('.JPG', '');
        ctx.fillText(label, canvas.width / 2, canvas.height / 2 - 30);

        ctx.fillStyle = `hsla(${hue}, 40%, 60%, 0.4)`;
        ctx.font = '24px Inter, sans-serif';
        ctx.fillText('360° PANORAMA', canvas.width / 2, canvas.height / 2 + 30);

        // Ceiling lights
        for (let i = 0; i < 5; i++) {
            const cx = (canvas.width / 6) * (i + 1);
            const cy = canvas.height * 0.15;
            const radGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 60);
            radGrad.addColorStop(0, `hsla(45, 80%, 90%, 0.4)`);
            radGrad.addColorStop(1, `hsla(45, 80%, 90%, 0)`);
            ctx.fillStyle = radGrad;
            ctx.fillRect(cx - 60, cy - 60, 120, 120);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        this.textureCache.set(id, texture);
        this.material.map = texture;
        this.material.color.set(0xffffff);
        this.material.needsUpdate = true;
    }

    /**
     * Preload a panorama into cache
     */
    public preload(url: string): Promise<void> {
        if (this.textureCache.has(url)) return Promise.resolve();
        return new Promise((resolve) => {
            this.textureLoader.load(
                url,
                (texture: THREE.Texture) => {
                    texture.colorSpace = THREE.SRGBColorSpace;
                    this.textureCache.set(url, texture);
                    resolve();
                },
                undefined,
                () => resolve()
            );
        });
    }

    /**
     * Enable/disable gyroscope
     */
    public toggleGyroscope(): boolean {
        if (!this.gyroEnabled) {
            if (typeof (DeviceOrientationEvent as any) !== 'undefined' &&
                typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
                (DeviceOrientationEvent as any).requestPermission()
                    .then((state: string) => {
                        if (state === 'granted') {
                            this._enableGyro();
                        }
                    })
                    .catch(console.error);
            } else {
                this._enableGyro();
            }
        } else {
            this.gyroEnabled = false;
            if (this._gyroHandler) {
                window.removeEventListener('deviceorientation', this._gyroHandler);
            }
        }
        return this.gyroEnabled;
    }

    private _enableGyro(): void {
        this.gyroEnabled = true;
        this._gyroHandler = (e: DeviceOrientationEvent) => {
            this.deviceOrientation = e;
        };
        window.addEventListener('deviceorientation', this._gyroHandler);
    }

    public dispose(): void {
        this.renderer.dispose();
        this.textureCache.forEach((t) => t.dispose());
        this.textureCache.clear();
    }
}
