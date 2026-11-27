import * as THREE from 'three';

/**
 * Renders nav_msgs/OccupancyGrid (/map) onto a single DataTexture plane mesh.
 * Zero per-cell meshes.
 */
export function createOccupancyGridLayer() {
  const group = new THREE.Group();
  group.name = 'OccupancyGridLayer';

  let texture = null;
  let mesh = null;
  let lastWidth = 0;
  let lastHeight = 0;
  let lastStamp = 0;

  const ensureMesh = (width, height, resolution, originX, originY) => {
    if (mesh && lastWidth === width && lastHeight === height) {
      return;
    }
    if (mesh) {
      group.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      texture?.dispose();
    }

    const data = new Uint8Array(width * height * 4);
    texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.needsUpdate = true;

    const geo = new THREE.PlaneGeometry(width * resolution, height * resolution);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });

    mesh = new THREE.Mesh(geo, mat);
    // Center of grid in Three.js space
    const centerX = originX + (width * resolution) / 2;
    const centerY = originY + (height * resolution) / 2;
    mesh.position.set(centerX, 0.002, -centerY);
    group.add(mesh);

    lastWidth = width;
    lastHeight = height;
  };

  return {
    group,
    update(snapshot) {
      const map = snapshot.map;
      if (!map || !map.data || map.stampMs === lastStamp) return;

      lastStamp = map.stampMs;
      const { width, height, resolution, originX = -5, originY = -5, data } = map;
      ensureMesh(width, height, resolution, originX, originY);

      const texData = texture.image.data;
      const len = Math.min(data.length, width * height);
      for (let i = 0; i < len; i++) {
        const val = data[i];
        const idx = i * 4;
        if (val < 0) {
          // Unknown (-1)
          texData[idx] = 20;
          texData[idx + 1] = 24;
          texData[idx + 2] = 34;
          texData[idx + 3] = 80;
        } else if (val >= 65) {
          // Occupied
          texData[idx] = 226;
          texData[idx + 1] = 232;
          texData[idx + 2] = 240;
          texData[idx + 3] = 220;
        } else {
          // Free
          texData[idx] = 15;
          texData[idx + 1] = 23;
          texData[idx + 2] = 42;
          texData[idx + 3] = 40;
        }
      }
      texture.needsUpdate = true;
    },
    dispose() {
      if (mesh) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      texture?.dispose();
    },
  };
}
