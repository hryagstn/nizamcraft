// Deterministic infinite chunked Open World generator (zero browser dependencies)
export const CHUNK_SIZE = 16;
export const OPEN_WORLD_HEIGHT = 24;
export const SEA_LEVEL = 6;

export const BIOME_LABELS = {
    ocean: 'Lautan',
    beach: 'Pantai',
    desert: 'Gurun',
    plains: 'Dataran',
    forest: 'Hutan',
    mountains: 'Pegunungan'
};

function hash2D(seed, x, z) {
    let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
    h = Math.imul(h ^ Math.imul(x, 0x27d4eb2f), 0x165667b1);
    h = Math.imul(h ^ Math.imul(z, 0xc2b2ae35), 0x85ebca6b);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12;
    return (h >>> 0) / 4294967296;
}

function hash3D(seed, x, y, z) {
    return hash2D(seed ^ Math.imul(y, 0x45d9f3b), x, z);
}

function smoothstep(t) {
    return t * t * (3 - 2 * t);
}

function valueNoise2D(seed, x, z) {
    const x0 = Math.floor(x);
    const z0 = Math.floor(z);
    const fx = smoothstep(x - x0);
    const fz = smoothstep(z - z0);
    const n00 = hash2D(seed, x0, z0);
    const n10 = hash2D(seed, x0 + 1, z0);
    const n01 = hash2D(seed, x0, z0 + 1);
    const n11 = hash2D(seed, x0 + 1, z0 + 1);
    const nx0 = n00 + (n10 - n00) * fx;
    const nx1 = n01 + (n11 - n01) * fx;
    return nx0 + (nx1 - nx0) * fz;
}

function fbm2D(seed, x, z, octaves = 3) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
        sum += valueNoise2D(seed + i * 1013, x * freq, z * freq) * amp;
        norm += amp;
        amp *= 0.5;
        freq *= 2;
    }
    return norm > 0 ? sum / norm : 0.5;
}

export function getOpenWorldBiome(seed, wx, wz) {
    const dist = Math.hypot(wx, wz);
    if (dist < 8) return 'plains';

    const elev = fbm2D(seed, wx * 0.014, wz * 0.014, 3);
    const moist = fbm2D(seed + 7919, wx * 0.011, wz * 0.011, 2);

    if (elev < 0.36) return 'ocean';
    if (elev < 0.41) return 'beach';
    if (elev > 0.67) return 'mountains';
    if (moist < 0.38) return 'desert';
    if (moist > 0.58) return 'forest';
    return 'plains';
}

export function getOpenWorldSurfaceY(seed, wx, wz) {
    const dist = Math.hypot(wx, wz);
    const elev = fbm2D(seed, wx * 0.014, wz * 0.014, 3);
    const detail = fbm2D(seed + 3571, wx * 0.045, wz * 0.045, 2) - 0.5;

    let h = 6;
    if (elev < 0.36) {
        h = 2 + (elev / 0.36) * 3.5;
    } else if (elev < 0.42) {
        h = 5.5 + ((elev - 0.36) / 0.06) * 1.2;
    } else if (elev > 0.66) {
        h = 9.5 + ((elev - 0.66) / 0.34) * 11.5;
    } else {
        h = 6 + ((elev - 0.42) / 0.24) * 3.8;
    }
    h += detail * 2.2;

    if (dist < 14) {
        const t = smoothstep(Math.max(0, Math.min(1, (dist - 6) / 8)));
        h = 6 + (h - 6) * t;
    }
    return Math.max(2, Math.min(OPEN_WORLD_HEIGHT - 5, Math.round(h)));
}

export function generateOpenWorldChunk(seed, cx, cz, height = OPEN_WORLD_HEIGHT, blockDeltas = null) {
    const size = CHUNK_SIZE;
    const data = new Array(size * height * size);
    const baseWX = cx * size;
    const baseWZ = cz * size;
    const setLocal = (lx, ly, lz, type) => {
        if (lx < 0 || lx >= size || ly < 0 || ly >= height || lz < 0 || lz >= size) return;
        data[(lx * height + ly) * size + lz] = type;
    };

    const treeSpots = [];

    for (let lx = 0; lx < size; lx++) {
        const wx = baseWX + lx;
        for (let lz = 0; lz < size; lz++) {
            const wz = baseWZ + lz;
            const biome = getOpenWorldBiome(seed, wx, wz);
            const surfaceY = Math.min(height - 5, getOpenWorldSurfaceY(seed, wx, wz));

            setLocal(lx, 0, lz, 'bedrock');

            for (let y = 1; y <= surfaceY; y++) {
                if (y === surfaceY) {
                    if (biome === 'ocean' || biome === 'beach' || biome === 'desert') {
                        setLocal(lx, y, lz, 'sand');
                    } else if (biome === 'mountains' && y >= 12) {
                        const oreR = hash3D(seed + 19, wx, y, wz);
                        if (oreR < 0.04) setLocal(lx, y, lz, 'emerald');
                        else if (oreR < 0.14) setLocal(lx, y, lz, 'cobblestone');
                        else setLocal(lx, y, lz, 'stone');
                    } else {
                        setLocal(lx, y, lz, 'grass');
                    }
                } else if (y >= surfaceY - 2) {
                    if (biome === 'ocean' || biome === 'beach' || biome === 'desert') {
                        setLocal(lx, y, lz, 'sand');
                    } else if (biome === 'mountains' && surfaceY >= 12) {
                        setLocal(lx, y, lz, 'stone');
                    } else {
                        setLocal(lx, y, lz, 'dirt');
                    }
                } else {
                    const oreR = hash3D(seed + 97, wx, y, wz);
                    if (y === 1 && oreR < 0.09) setLocal(lx, y, lz, 'obsidian');
                    else if (y === 1 && oreR > 0.965) setLocal(lx, y, lz, 'lava_source');
                    else if (y <= 3 && oreR < 0.028) setLocal(lx, y, lz, 'diamond');
                    else if (biome === 'mountains' && oreR < 0.045) setLocal(lx, y, lz, 'emerald');
                    else if (oreR < 0.065) setLocal(lx, y, lz, 'gold_ore');
                    else if (oreR < 0.105) setLocal(lx, y, lz, 'lapis_ore');
                    else if (oreR < 0.16) setLocal(lx, y, lz, 'iron_ore');
                    else if (oreR < 0.23) setLocal(lx, y, lz, 'coal_ore');
                    else setLocal(lx, y, lz, 'stone');
                }
            }

            if (biome === 'ocean' && surfaceY < SEA_LEVEL) {
                for (let y = surfaceY + 1; y <= SEA_LEVEL; y++) {
                    setLocal(lx, y, lz, 'water_source');
                }
            }

            // Place trees strictly inside [2..13] so canopies never clip across chunk boundaries
            if (
                lx >= 2 && lx <= size - 3 &&
                lz >= 2 && lz <= size - 3 &&
                surfaceY >= SEA_LEVEL &&
                surfaceY + 6 < height &&
                Math.hypot(wx, wz) >= 10
            ) {
                const tr = hash2D(seed + 5113, wx, wz);
                if ((biome === 'forest' && tr < 0.085) || (biome === 'plains' && tr < 0.012)) {
                    treeSpots.push([lx, surfaceY + 1, lz, tr > 0.04 ? 5 : 4]);
                }
            }
        }
    }

    for (const [tx, ty, tz, trunkH] of treeSpots) {
        for (let dy = 0; dy < trunkH; dy++) {
            setLocal(tx, ty + dy, tz, 'wood');
        }
        for (const [dy, rad, trim] of [[trunkH - 2, 2, false], [trunkH - 1, 2, true], [trunkH, 1, true]]) {
            for (let ox = -rad; ox <= rad; ox++) {
                for (let oz = -rad; oz <= rad; oz++) {
                    if (trim && Math.abs(ox) === rad && Math.abs(oz) === rad) continue;
                    const idx = ((tx + ox) * height + (ty + dy)) * size + (tz + oz);
                    if (data[idx] === undefined) {
                        data[idx] = 'leaf';
                    }
                }
            }
        }
    }

    if (blockDeltas && blockDeltas.size > 0) {
        for (const [key, val] of blockDeltas.entries()) {
            const parts = key.split(',');
            const wx = Number(parts[0]);
            const wy = Number(parts[1]);
            const wz = Number(parts[2]);
            if (
                wx >= baseWX && wx < baseWX + size &&
                wz >= baseWZ && wz < baseWZ + size &&
                wy >= 0 && wy < height
            ) {
                setLocal(wx - baseWX, wy, wz - baseWZ, val === null ? undefined : val);
            }
        }
    }

    return data;
}
