/**
 * Scene Manager — manages scene data, preloading, and transitions
 */

export interface Scene {
    id: string;
    name: string;
    panorama: string;
    thumbnail: string;
}

export const SCENES: Scene[] = [
    {
        id: 'living-room',
        name: '1F Living Room',
        panorama: '/panoramas/living-room.jpg',
        thumbnail: '/thumbnails/living-room.jpg',
    },
    {
        id: 'kitchen',
        name: '1F Kitchen',
        panorama: '/panoramas/kitchen.jpg',
        thumbnail: '/thumbnails/kitchen.jpg',
    },
    {
        id: 'master-bedroom',
        name: '1F Master Bedroom',
        panorama: '/panoramas/master-bedroom.jpg',
        thumbnail: '/thumbnails/master-bedroom.jpg',
    },
    {
        id: 'living-room-2f',
        name: '2F Living Room',
        panorama: '/panoramas/living-room-2f.jpg',
        thumbnail: '/thumbnails/living-room-2f.jpg',
    },
    {
        id: 'guest-bedroom',
        name: '2F Guest Bedroom',
        panorama: '/panoramas/guest-bedroom.jpg',
        thumbnail: '/thumbnails/guest-bedroom.jpg',
    },
    {
        id: 'kids-room',
        name: '2F Kids Room',
        panorama: '/panoramas/kids-room.jpg',
        thumbnail: '/thumbnails/kids-room.jpg',
    },
    {
        id: 'master-bedroom-2f',
        name: '2F Master Bedroom',
        panorama: '/panoramas/master-bedroom-2f.jpg',
        thumbnail: '/thumbnails/master-bedroom-2f.jpg',
    },
    {
        id: 'bathroom',
        name: '2F Bathroom',
        panorama: '/panoramas/bathroom.jpg',
        thumbnail: '/thumbnails/bathroom.jpg',
    },
];

type ChangeListener = (scene: Scene) => void;

export class SceneManager {
    public scenes: Scene[];
    public currentIndex: number;
    private listeners: ChangeListener[];

    constructor() {
        this.scenes = SCENES;
        this.currentIndex = 0;
        this.listeners = [];
    }

    get current(): Scene {
        return this.scenes[this.currentIndex];
    }

    getById(id: string): Scene | undefined {
        return this.scenes.find((s) => s.id === id);
    }

    getIndexById(id: string): number {
        return this.scenes.findIndex((s) => s.id === id);
    }

    switchTo(id: string): boolean {
        const index = this.getIndexById(id);
        if (index === -1 || index === this.currentIndex) return false;
        this.currentIndex = index;
        this.listeners.forEach((fn) => fn(this.current));
        return true;
    }

    onChange(fn: ChangeListener): void {
        this.listeners.push(fn);
    }
}
