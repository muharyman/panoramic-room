/**
 * UI Controls — handles all UI interactions
 */
import QRCode from 'qrcode';
import { SceneManager, Scene } from './scene-manager';
import { PanoramaViewer } from './panorama-viewer';

export class UIControls {
    private sceneManager: SceneManager;
    private viewer: PanoramaViewer;
    private isMusicPlaying: boolean;
    private audio: HTMLAudioElement | null;
    private isLiked: boolean;
    private likeCount: number;

    constructor(sceneManager: SceneManager, viewer: PanoramaViewer) {
        this.sceneManager = sceneManager;
        this.viewer = viewer;
        this.isMusicPlaying = false;
        this.audio = null;
        this.isLiked = false;
        this.likeCount = 0;

        this._buildSceneBar();
        this._buildSceneListModal();
        this._bindControls();
        this._initViewCounter();
        this._initAudio();
    }

    /* ── Scene Thumbnail Bar ── */
    private _buildSceneBar(): void {
        const container = document.getElementById('scene-thumbnails');
        if (!container) return;
        container.innerHTML = '';

        this.sceneManager.scenes.forEach((scene: Scene, index: number) => {
            const thumb = document.createElement('div');
            thumb.className = `scene-thumb${index === this.sceneManager.currentIndex ? ' active' : ''}`;
            thumb.dataset.id = scene.id;

            const img = document.createElement('img');
            img.className = 'scene-thumb-img';
            img.src = scene.thumbnail;
            img.alt = scene.name;
            img.loading = 'lazy';
            // Fallback for missing thumbnails
            img.onerror = () => {
                img.style.background = `linear-gradient(135deg, hsl(${index * 45}, 30%, 20%), hsl(${index * 45 + 40}, 25%, 15%))`;
                img.style.border = '1px solid rgba(255,255,255,0.1)';
                img.src = 'data:image/svg+xml,' + encodeURIComponent(
                    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="75" viewBox="0 0 120 75">
            <rect width="120" height="75" fill="hsl(${index * 45}, 25%, 18%)"/>
            <text x="60" y="42" fill="rgba(255,255,255,0.3)" font-size="10" text-anchor="middle" font-family="sans-serif">${scene.name}</text>
          </svg>`
                );
            };

            const label = document.createElement('span');
            label.className = 'scene-thumb-label';
            label.textContent = scene.name;

            thumb.appendChild(img);
            thumb.appendChild(label);
            container.appendChild(thumb);

            thumb.addEventListener('click', () => this._switchScene(scene.id));
        });
    }

    /* ── Scene List Modal ── */
    private _buildSceneListModal(): void {
        const grid = document.getElementById('scene-list-grid');
        if (!grid) return;
        grid.innerHTML = '';

        this.sceneManager.scenes.forEach((scene: Scene, index: number) => {
            const item = document.createElement('div');
            item.className = `scene-list-item${index === this.sceneManager.currentIndex ? ' active' : ''}`;
            item.dataset.id = scene.id;

            const img = document.createElement('img');
            img.src = scene.thumbnail;
            img.alt = scene.name;
            img.loading = 'lazy';
            img.onerror = () => {
                img.src = 'data:image/svg+xml,' + encodeURIComponent(
                    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="125" viewBox="0 0 200 125">
            <rect width="200" height="125" fill="hsl(${index * 45}, 25%, 18%)"/>
            <text x="100" y="68" fill="rgba(255,255,255,0.3)" font-size="14" text-anchor="middle" font-family="sans-serif">${scene.name}</text>
          </svg>`
                );
            };

            const label = document.createElement('span');
            label.textContent = scene.name;

            item.appendChild(img);
            item.appendChild(label);
            grid.appendChild(item);

            item.addEventListener('click', () => {
                this._switchScene(scene.id);
                this._closeModal('scene-list-modal');
            });
        });
    }

    /* ── Switch Scene ── */
    private async _switchScene(id: string): Promise<void> {
        if (!this.sceneManager.switchTo(id)) return;
        const scene = this.sceneManager.current;

        // Transition overlay
        const overlay = document.getElementById('transition-overlay');
        if (overlay) overlay.classList.add('active');

        await new Promise((r) => setTimeout(r, 400));

        // Load panorama
        await this.viewer.loadPanorama(scene.panorama);

        await new Promise((r) => setTimeout(r, 200));
        if (overlay) overlay.classList.remove('active');

        // Update active states
        this._updateActiveStates();
    }

    private _updateActiveStates(): void {
        const currentId = this.sceneManager.current.id;

        // Thumbnail bar
        document.querySelectorAll('.scene-thumb').forEach((el) => {
            const element = el as HTMLElement;
            element.classList.toggle('active', element.dataset.id === currentId);
        });

        // Scene list grid
        document.querySelectorAll('.scene-list-item').forEach((el) => {
            const element = el as HTMLElement;
            element.classList.toggle('active', element.dataset.id === currentId);
        });

        // Scroll active thumbnail into view
        const activeTh = document.querySelector('.scene-thumb.active');
        if (activeTh) {
            activeTh.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
    }

    /* ── Control Buttons ── */
    private _bindControls(): void {
        // Fullscreen
        document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => { });
                document.getElementById('btn-fullscreen')?.classList.add('active');
            } else {
                document.exitFullscreen();
                document.getElementById('btn-fullscreen')?.classList.remove('active');
            }
        });

        document.addEventListener('fullscreenchange', () => {
            document.getElementById('btn-fullscreen')?.classList.toggle('active', !!document.fullscreenElement);
        });

        // Music
        document.getElementById('btn-music')?.addEventListener('click', () => {
            this._toggleMusic();
        });

        // VR Mode
        document.getElementById('btn-vr')?.addEventListener('click', () => {
            this._toggleVR();
        });

        // Gyroscope
        document.getElementById('btn-gyro')?.addEventListener('click', () => {
            const enabled = this.viewer.toggleGyroscope();
            document.getElementById('btn-gyro')?.classList.toggle('active', enabled);
        });

        // Scene list button
        document.getElementById('btn-scene-list')?.addEventListener('click', () => {
            this._openModal('scene-list-modal');
        });

        // Share
        document.getElementById('btn-share')?.addEventListener('click', () => {
            this._openShareModal();
        });

        // Like
        document.getElementById('btn-like')?.addEventListener('click', () => {
            this._toggleLike();
        });

        // Copy link
        document.getElementById('btn-copy-link')?.addEventListener('click', () => {
            this._copyLink();
        });

        // Modal backdrop close
        document.querySelectorAll('.modal-backdrop').forEach((el) => {
            el.addEventListener('click', () => {
                el.closest('.modal')?.classList.add('hidden');
            });
        });

        // Keyboard: Escape to close modals
        document.addEventListener('keydown', (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
            }
        });
    }

    /* ── Music ── */
    private _initAudio(): void {
        this.audio = new Audio('/audio/bgm.mp3');
        this.audio.loop = true;
        this.audio.volume = 0.3;
    }

    private _toggleMusic(): void {
        const btn = document.getElementById('btn-music');
        if (!this.audio || !btn) return;

        if (this.isMusicPlaying) {
            this.audio.pause();
            btn.classList.remove('active');
        } else {
            this.audio.play().catch(() => { });
            btn.classList.add('active');
        }
        this.isMusicPlaying = !this.isMusicPlaying;
    }

    /* ── VR Mode ── */
    private _toggleVR(): void {
        const btn = document.getElementById('btn-vr');
        const container = document.getElementById('panorama-container');
        if (!container || !btn) return;

        const isVR = container.classList.toggle('vr-mode');
        btn.classList.toggle('active', isVR);

        if (isVR) {
            // Split screen effect
            container.style.display = 'flex';
            // Clone canvas or adjust viewport
            // For simplicity, we add a CSS stereo effect
            const style = document.createElement('style');
            style.id = 'vr-style';
            style.textContent = `
        #panorama-container.vr-mode {
          display: flex;
        }
        #panorama-container.vr-mode canvas {
          width: 50% !important;
          border-right: 2px solid #000;
        }
      `;
            document.head.appendChild(style);
        } else {
            container.style.display = '';
            const vrStyle = document.getElementById('vr-style');
            if (vrStyle) vrStyle.remove();
        }
    }

    /* ── Like ── */
    private _toggleLike(): void {
        this.isLiked = !this.isLiked;
        if (this.isLiked) {
            this.likeCount++;
        } else {
            this.likeCount = Math.max(0, this.likeCount - 1);
        }

        const likeCountEl = document.getElementById('like-count');
        const btnLikeEl = document.getElementById('btn-like');

        if (likeCountEl) likeCountEl.textContent = this.likeCount.toString();
        if (btnLikeEl) btnLikeEl.classList.toggle('liked', this.isLiked);
    }

    /* ── View Counter ── */
    private _initViewCounter(): void {
        const stored = parseInt(localStorage.getItem('vr-view-count') || '0', 10);
        const count = stored + 1;
        localStorage.setItem('vr-view-count', count.toString());

        const viewCountEl = document.getElementById('view-count');
        if (viewCountEl) viewCountEl.textContent = count.toLocaleString();
    }

    /* ── Share Modal ── */
    private async _openShareModal(): Promise<void> {
        const modal = document.getElementById('share-modal');
        if (!modal) return;
        modal.classList.remove('hidden');

        // Generate QR code
        const qrContainer = document.getElementById('share-qr');
        if (qrContainer) {
            qrContainer.innerHTML = '';
            try {
                const canvas = await QRCode.toCanvas(window.location.href, {
                    width: 100,
                    margin: 1,
                    color: {
                        dark: '#333333',
                        light: '#ffffff',
                    },
                });
                canvas.style.borderRadius = '8px';
                qrContainer.appendChild(canvas);
            } catch (e) {
                console.error('QR generation failed:', e);
            }
        }

        // Preview image
        const previewContainer = document.getElementById('share-preview-img');
        if (previewContainer) {
            const scene = this.sceneManager.current;
            previewContainer.innerHTML = '';
            const img = document.createElement('img');
            img.src = scene.thumbnail;
            img.alt = scene.name;
            img.onerror = () => {
                previewContainer.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#f0f0f0;color:#999;font-size:13px;">${scene.name}</div>`;
            };
            previewContainer.appendChild(img);
        }
    }

    /* ── Copy Link ── */
    private _copyLink(): void {
        navigator.clipboard.writeText(window.location.href).then(() => {
            this._showToast('Link berhasil disalin!');
            this._closeModal('share-modal');
        }).catch(() => {
            // Fallback
            const input = document.createElement('input');
            input.value = window.location.href;
            document.body.appendChild(input);
            input.select();
            document.execCommand('copy');
            document.body.removeChild(input);
            this._showToast('Link berhasil disalin!');
            this._closeModal('share-modal');
        });
    }

    /* ── Modal Helpers ── */
    private _openModal(id: string): void {
        document.getElementById(id)?.classList.remove('hidden');
    }

    private _closeModal(id: string): void {
        document.getElementById(id)?.classList.add('hidden');
    }

    /* ── Toast ── */
    private _showToast(msg: string): void {
        const toast = document.getElementById('toast');
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.remove('hidden');
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
            toast.classList.add('hidden');
        }, 2500);
    }
}
