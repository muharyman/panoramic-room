/**
 * UI Controls — handles all UI interactions
 */
import QRCode from 'qrcode';

export class UIControls {
    constructor(sceneManager, viewer) {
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
    _buildSceneBar() {
        const container = document.getElementById('scene-thumbnails');
        container.innerHTML = '';

        this.sceneManager.scenes.forEach((scene, index) => {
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
    _buildSceneListModal() {
        const grid = document.getElementById('scene-list-grid');
        grid.innerHTML = '';

        this.sceneManager.scenes.forEach((scene, index) => {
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
    async _switchScene(id) {
        if (!this.sceneManager.switchTo(id)) return;
        const scene = this.sceneManager.current;

        // Transition overlay
        const overlay = document.getElementById('transition-overlay');
        overlay.classList.add('active');

        await new Promise((r) => setTimeout(r, 400));

        // Load panorama
        await this.viewer.loadPanorama(scene.panorama);

        await new Promise((r) => setTimeout(r, 200));
        overlay.classList.remove('active');

        // Update active states
        this._updateActiveStates();
    }

    _updateActiveStates() {
        const currentId = this.sceneManager.current.id;

        // Thumbnail bar
        document.querySelectorAll('.scene-thumb').forEach((el) => {
            el.classList.toggle('active', el.dataset.id === currentId);
        });

        // Scene list grid
        document.querySelectorAll('.scene-list-item').forEach((el) => {
            el.classList.toggle('active', el.dataset.id === currentId);
        });

        // Scroll active thumbnail into view
        const activeTh = document.querySelector('.scene-thumb.active');
        if (activeTh) {
            activeTh.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
    }

    /* ── Control Buttons ── */
    _bindControls() {
        // Fullscreen
        document.getElementById('btn-fullscreen').addEventListener('click', () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => { });
                document.getElementById('btn-fullscreen').classList.add('active');
            } else {
                document.exitFullscreen();
                document.getElementById('btn-fullscreen').classList.remove('active');
            }
        });

        document.addEventListener('fullscreenchange', () => {
            document.getElementById('btn-fullscreen').classList.toggle('active', !!document.fullscreenElement);
        });

        // Music
        document.getElementById('btn-music').addEventListener('click', () => {
            this._toggleMusic();
        });

        // VR Mode
        document.getElementById('btn-vr').addEventListener('click', () => {
            this._toggleVR();
        });

        // Gyroscope
        document.getElementById('btn-gyro').addEventListener('click', () => {
            const enabled = this.viewer.toggleGyroscope();
            document.getElementById('btn-gyro').classList.toggle('active', enabled);
        });

        // Scene list button
        document.getElementById('btn-scene-list').addEventListener('click', () => {
            this._openModal('scene-list-modal');
        });

        // Share
        document.getElementById('btn-share').addEventListener('click', () => {
            this._openShareModal();
        });

        // Like
        document.getElementById('btn-like').addEventListener('click', () => {
            this._toggleLike();
        });

        // Copy link
        document.getElementById('btn-copy-link').addEventListener('click', () => {
            this._copyLink();
        });

        // Modal backdrop close
        document.querySelectorAll('.modal-backdrop').forEach((el) => {
            el.addEventListener('click', () => {
                el.closest('.modal').classList.add('hidden');
            });
        });

        // Keyboard: Escape to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
            }
        });
    }

    /* ── Music ── */
    _initAudio() {
        this.audio = new Audio('/audio/bgm.mp3');
        this.audio.loop = true;
        this.audio.volume = 0.3;
    }

    _toggleMusic() {
        const btn = document.getElementById('btn-music');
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
    _toggleVR() {
        const btn = document.getElementById('btn-vr');
        const container = document.getElementById('panorama-container');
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
    _toggleLike() {
        this.isLiked = !this.isLiked;
        if (this.isLiked) {
            this.likeCount++;
        } else {
            this.likeCount = Math.max(0, this.likeCount - 1);
        }
        document.getElementById('like-count').textContent = this.likeCount;
        document.getElementById('btn-like').classList.toggle('liked', this.isLiked);
    }

    /* ── View Counter ── */
    _initViewCounter() {
        const stored = parseInt(localStorage.getItem('vr-view-count') || '0', 10);
        const count = stored + 1;
        localStorage.setItem('vr-view-count', count.toString());
        document.getElementById('view-count').textContent = count.toLocaleString();
    }

    /* ── Share Modal ── */
    async _openShareModal() {
        const modal = document.getElementById('share-modal');
        modal.classList.remove('hidden');

        // Generate QR code
        const qrContainer = document.getElementById('share-qr');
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

        // Preview image
        const previewContainer = document.getElementById('share-preview-img');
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

    /* ── Copy Link ── */
    _copyLink() {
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
    _openModal(id) {
        document.getElementById(id).classList.remove('hidden');
    }

    _closeModal(id) {
        document.getElementById(id).classList.add('hidden');
    }

    /* ── Toast ── */
    _showToast(msg) {
        const toast = document.getElementById('toast');
        toast.textContent = msg;
        toast.classList.remove('hidden');
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
            toast.classList.add('hidden');
        }, 2500);
    }
}
