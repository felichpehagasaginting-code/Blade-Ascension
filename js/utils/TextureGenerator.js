import * as THREE from 'three';

export const TextureGenerator = {
    /**
     * Membuat tekstur rumput berbintik alami (Procedural Noise)
     */
    createGrassTexture: function() {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        // Base color
        ctx.fillStyle = '#55aa33';
        ctx.fillRect(0, 0, 512, 512);

        // Add noise
        for (let i = 0; i < 15000; i++) {
            ctx.fillStyle = Math.random() > 0.5 ? '#4b982d' : '#60b83b'; // Variasi warna rumput
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const size = Math.random() * 3 + 1;
            ctx.fillRect(x, y, size, size);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(50, 50); // Agar ukuran bintik pas di ground besar
        return texture;
    },

    /**
     * Membuat tekstur metal bergaris/berkarat untuk pedang
     */
    createMetalTexture: function(colorHex = '#aaaaaa') {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = colorHex;
        ctx.fillRect(0, 0, 256, 256);

        // Scratch / Guratan tipis (Metal grain)
        ctx.fillStyle = 'rgba(0,0,0,0.05)';
        for (let i = 0; i < 1000; i++) {
            const y = Math.random() * 256;
            ctx.fillRect(0, y, 256, Math.random() * 2);
        }

        // Highlight
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        for (let i = 0; i < 1000; i++) {
            const y = Math.random() * 256;
            ctx.fillRect(0, y, 256, Math.random() * 2);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }
};
