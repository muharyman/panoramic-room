/**
 * Main Entry Point — VR 360° Panorama Virtual Tour
 */
import { PanoramaViewer } from './panorama-viewer';
import { SceneManager } from './scene-manager';
import { UIControls } from './ui-controls';

async function init(): Promise<void> {
    const loadingScreen = document.getElementById('loading-screen');
    const progressBar = document.getElementById('progress-bar');
    const container = document.getElementById('panorama-container');

    if (!container || !progressBar || !loadingScreen) {
        console.error("Required DOM elements not found!");
        return;
    }

    // Initialize
    const sceneManager = new SceneManager();
    const viewer = new PanoramaViewer(container);

    // Show progress
    progressBar.style.width = '30%';

    // Load first panorama
    const firstScene = sceneManager.current;
    await viewer.loadPanorama(firstScene.panorama);
    progressBar.style.width = '70%';

    // Initialize UI
    new UIControls(sceneManager, viewer);
    progressBar.style.width = '90%';

    // Preload adjacent scenes (lazy)
    setTimeout(() => {
        sceneManager.scenes.slice(1, 4).forEach((scene) => {
            viewer.preload(scene.panorama);
        });
    }, 2000);

    // Hide loading screen
    progressBar.style.width = '100%';
    await new Promise((r) => setTimeout(r, 500));
    loadingScreen.classList.add('hidden');

    // Start auto-rotate after a moment
    viewer.autoRotate = true;
}

// Start
init().catch(console.error);
