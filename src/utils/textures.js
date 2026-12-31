import * as THREE from 'three';

// Create a texture from canvas drawing
function createPixelTexture(drawFn) {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    
    // Disable image smoothing on the context
    ctx.imageSmoothingEnabled = false;
    
    // Draw the texture
    drawFn(ctx);
    
    const texture = new THREE.CanvasTexture(canvas);
    // NearestFilter keeps the retro pixel-art style sharp!
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
}

// Procedural textures map
export const textures = {};

// 1. Grass Top
textures.grassTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#55a630'; // Base green
    ctx.fillRect(0, 0, 16, 16);
    // Add noise
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.2) {
                ctx.fillStyle = '#3f7d20'; // Dark green
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.35) {
                ctx.fillStyle = '#70e000'; // Light green
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 2. Dirt (used for Grass bottom and Dirt block)
textures.dirt = createPixelTexture((ctx) => {
    ctx.fillStyle = '#8c5b36'; // Base brown
    ctx.fillRect(0, 0, 16, 16);
    // Add noise
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.25) {
                ctx.fillStyle = '#5c3d24'; // Dark brown
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.4) {
                ctx.fillStyle = '#b07d56'; // Light brown
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 3. Grass Side (top green hanging, bottom brown dirt)
textures.grassSide = createPixelTexture((ctx) => {
    // Fill with dirt first
    ctx.fillStyle = '#8c5b36';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.2) {
                ctx.fillStyle = '#5c3d24';
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.3) {
                ctx.fillStyle = '#b07d56';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    
    // Draw green grass hanging down
    ctx.fillStyle = '#55a630';
    for (let x = 0; x < 16; x++) {
        // Random hanging depth between 3 and 7 pixels
        const depth = 3 + Math.floor(Math.random() * 3);
        ctx.fillRect(x, 0, 1, depth);
        
        // Add random highlights
        if (Math.random() < 0.3) {
            ctx.fillStyle = '#70e000';
            ctx.fillRect(x, depth - 1, 1, 1);
            ctx.fillStyle = '#55a630'; // restore
        }
    }
});

// 4b. Cobblestone (rounded interlocking pebble mosaic matching classic Minecraft cobblestone)
textures.cobblestone = createPixelTexture((ctx) => {
    const palette = ['#4c4c4c', '#5c5c5c', '#6b6b6b', '#7c7c7c', '#909090', '#a6a6a6'];
    const rows = [
        '2343210134543210',
        '3454321245543212',
        '2343210134432101',
        '1221101223321012',
        '0100123432101233',
        '2212345543212344',
        '3323455432123454',
        '2212344321012343',
        '1101222110121221',
        '0122100123432100',
        '2344321234543211',
        '3455432345543222',
        '3443321234432111',
        '1221100122210012',
        '0101233210012332',
        '1212344321123443'
    ];
    for (let y = 0; y < 16; y++) {
        const row = rows[y];
        for (let x = 0; x < 16; x++) {
            ctx.fillStyle = palette[Number(row[x])] || '#7c7c7c';
            ctx.fillRect(x, y, 1, 1);
        }
    }
});

// 4. Stone
textures.stone = createPixelTexture((ctx) => {
    ctx.fillStyle = '#7c7c7c'; // Base gray
    ctx.fillRect(0, 0, 16, 16);
    // Add cobblestone-like cracks
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.18) {
                ctx.fillStyle = '#555555'; // Dark crack
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.3) {
                ctx.fillStyle = '#9e9e9e'; // Light highlight
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 5. Obsidian
textures.obsidian = createPixelTexture((ctx) => {
    ctx.fillStyle = '#10001f'; // Deep purple/black
    ctx.fillRect(0, 0, 16, 16);
    // Crystal highlights
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.08) {
                ctx.fillStyle = '#3c096c'; // Dark purple
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.15) {
                ctx.fillStyle = '#7b2cbf'; // Glowing magenta/purple
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.25) {
                ctx.fillStyle = '#05000a'; // Pure black
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 6. Wood Side (Bark)
textures.woodSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#5c3d24'; // Medium bark brown
    ctx.fillRect(0, 0, 16, 16);
    
    // Draw vertical ridges
    for (let x = 0; x < 16; x++) {
        if (x % 4 === 0 || x % 5 === 1) {
            ctx.fillStyle = '#3d2513'; // Dark ridge
            ctx.fillRect(x, 0, 1, 16);
        } else {
            ctx.fillStyle = '#6d4c33'; // Light ridge
            if (Math.random() < 0.3) {
                ctx.fillRect(x, Math.floor(Math.random() * 16), 1, 3);
            }
        }
    }
});

// 7. Wood Top (Log rings)
textures.woodTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#d7b899'; // Base light wood rings
    ctx.fillRect(0, 0, 16, 16);
    
    ctx.strokeStyle = '#a47c5c'; // Ring color
    ctx.lineWidth = 1;
    
    // Draw 3 nested squares representing tree rings
    ctx.strokeRect(2, 2, 12, 12);
    ctx.strokeRect(4, 4, 8, 8);
    ctx.strokeRect(6, 6, 4, 4);
    
    // Dark brown bark border
    ctx.fillStyle = '#3d2513';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
});

// 8. Leaf (with transparency)
textures.leaf = createPixelTexture((ctx) => {
    ctx.fillStyle = '#2d6a4f'; // Base dark green
    ctx.fillRect(0, 0, 16, 16);
    
    // Leaf clumps and transparent cutouts
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.25) {
                ctx.fillStyle = '#40916c'; // Light leaf
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.4) {
                ctx.fillStyle = '#1b4332'; // Deep shadow leaf
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.55) {
                // Cutout hole (transparent)
                ctx.clearRect(x, y, 1, 1);
            }
        }
    }
});

// 9. Brick
textures.brick = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b04a33'; // Red-orange brick
    ctx.fillRect(0, 0, 16, 16);
    
    // Grout lines (gray)
    ctx.fillStyle = '#c7c7c7';
    
    // Horizontal grout
    ctx.fillRect(0, 3, 16, 1);
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(0, 11, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    
    // Vertical grouts
    // Row 1 (0-2)
    ctx.fillRect(4, 0, 1, 3);
    ctx.fillRect(12, 0, 1, 3);
    // Row 2 (4-6)
    ctx.fillRect(0, 4, 1, 3);
    ctx.fillRect(8, 4, 1, 3);
    // Row 3 (8-10)
    ctx.fillRect(4, 8, 1, 3);
    ctx.fillRect(12, 8, 1, 3);
    // Row 4 (12-14)
    ctx.fillRect(0, 12, 1, 3);
    ctx.fillRect(8, 12, 1, 3);
    
    // Add brick details (noise / texture)
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            // Skip grout lines
            const isGrout = (y === 3 || y === 7 || y === 11 || y === 15 || 
                             (y < 3 && (x === 4 || x === 12)) ||
                             (y > 3 && y < 7 && (x === 0 || x === 8)) ||
                             (y > 7 && y < 11 && (x === 4 || x === 12)) ||
                             (y > 11 && y < 15 && (x === 0 || x === 8)));
                             
            if (!isGrout && Math.random() < 0.15) {
                ctx.fillStyle = '#822f1c'; // Dark brick smudge
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 10. Emerald
textures.emerald = createPixelTexture((ctx) => {
    ctx.fillStyle = '#06d6a0'; // Base mint emerald
    ctx.fillRect(0, 0, 16, 16);
    
    // Crystal highlights & border
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const isEdge = (x === 0 || y === 0 || x === 15 || y === 15);
            if (isEdge) {
                ctx.fillStyle = '#007254'; // Dark border
                ctx.fillRect(x, y, 1, 1);
            } else {
                const rand = Math.random();
                if (rand < 0.15) {
                    ctx.fillStyle = '#c7f9cc'; // Shiny bright highlight
                    ctx.fillRect(x, y, 1, 1);
                } else if (rand < 0.3) {
                    ctx.fillStyle = '#05b385'; // Deep green shading
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        }
    }
});

// 11. Diamond
textures.diamond = createPixelTexture((ctx) => {
    ctx.fillStyle = '#80e8ff'; // Base sky diamond
    ctx.fillRect(0, 0, 16, 16);
    
    // Highlights & border
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const isEdge = (x === 0 || y === 0 || x === 15 || y === 15);
            if (isEdge) {
                ctx.fillStyle = '#3ea8cf'; // Darker cyan border
                ctx.fillRect(x, y, 1, 1);
            } else {
                const rand = Math.random();
                if (rand < 0.18) {
                    ctx.fillStyle = '#ffffff'; // Sparkle highlight
                    ctx.fillRect(x, y, 1, 1);
                } else if (rand < 0.3) {
                    ctx.fillStyle = '#00b4d8'; // Darker blue core shadow
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        }
    }
});

// 12. Ender Block
textures.ender = createPixelTexture((ctx) => {
    ctx.fillStyle = '#1c0330'; // Deep dark ender
    ctx.fillRect(0, 0, 16, 16);
    
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const isEdge = (x === 0 || y === 0 || x === 15 || y === 15);
            if (isEdge) {
                ctx.fillStyle = '#0a0014'; // Black border
                ctx.fillRect(x, y, 1, 1);
            } else {
                const rand = Math.random();
                if (rand < 0.08) {
                    ctx.fillStyle = '#d90429'; // Portal red particle eye
                    ctx.fillRect(x, y, 1, 1);
                } else if (rand < 0.22) {
                    ctx.fillStyle = '#5a189a'; // Portal purple dust
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        }
    }
});

// 13. TNT Side
textures.tntSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#cc2a36'; // Red body
    ctx.fillRect(0, 0, 16, 16);
    
    // Draw white stripes (alternating dynamite sticks)
    ctx.fillStyle = '#e9d8a6';
    for (let x = 1; x < 16; x += 3) {
        ctx.fillRect(x, 0, 1, 5);
        ctx.fillRect(x, 11, 1, 5);
    }
    
    // Dark gray belt in the middle (Rows 5-10)
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(0, 5, 16, 6);
    
    // Draw "TNT" in black pixel letters (pixelated)
    ctx.fillStyle = '#ffffff';
    
    // Letter T
    ctx.fillRect(1, 6, 3, 1);
    ctx.fillRect(2, 7, 1, 3);
    
    // Letter N
    ctx.fillRect(5, 6, 1, 4);
    ctx.fillRect(6, 7, 1, 1);
    ctx.fillRect(7, 8, 1, 1);
    ctx.fillRect(8, 6, 1, 4);
    
    // Letter T
    ctx.fillRect(11, 6, 3, 1);
    ctx.fillRect(12, 7, 1, 3);
});

// 14. TNT Top
textures.tntTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#cc2a36'; // Red
    ctx.fillRect(0, 0, 16, 16);
    
    // Black grids (fuse bundles)
    ctx.fillStyle = '#000000';
    for (let x = 0; x < 16; x += 4) {
        ctx.fillRect(x, 0, 1, 16);
        ctx.fillRect(0, x, 16, 1);
    }
    
    // Center fuse block (gray circle & fuse)
    ctx.fillStyle = '#7c7c7c';
    ctx.fillRect(6, 6, 4, 4);
    
    ctx.fillStyle = '#ffffff'; // White fuse sumbu
    ctx.fillRect(8, 8, 1, 4);
});

// 15. Water
textures.water = createPixelTexture((ctx) => {
    ctx.fillStyle = '#4cc9f0'; // Base blue
    ctx.fillRect(0, 0, 16, 16);
    
    // Wave lines
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const wave = Math.sin(x * 0.5) * 2;
            if (Math.abs(y - (8 + wave)) < 1.5 && Math.random() < 0.4) {
                ctx.fillStyle = '#4895ef'; // Light wave
                ctx.fillRect(x, y, 1, 1);
            } else if (Math.random() < 0.1) {
                ctx.fillStyle = '#4361ee'; // Deep blue shade
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 16. Lava
textures.lava = createPixelTexture((ctx) => {
    ctx.fillStyle = '#d90429'; // Dark red/orange base
    ctx.fillRect(0, 0, 16, 16);
    
    // Glowing currents
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.22) {
                ctx.fillStyle = '#f77f00'; // Orange flow
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.35) {
                ctx.fillStyle = '#fcbf49'; // Bright yellow spot
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.5) {
                ctx.fillStyle = '#9b2226'; // Crusty black-red spot
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 17. Quartz Block
textures.quartz = createPixelTexture((ctx) => {
    ctx.fillStyle = '#f5f4f0'; // Base creamy white
    ctx.fillRect(0, 0, 16, 16);
    
    // Draw clean borders (polished quartz look)
    ctx.fillStyle = '#e4dfd3'; 
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    
    // Subtle quartz streaks / crystal texture
    for (let x = 1; x < 15; x++) {
        for (let y = 1; y < 15; y++) {
            const rand = Math.random();
            if (rand < 0.15) {
                ctx.fillStyle = '#ffffff'; // bright highlight
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.08) {
                ctx.fillStyle = '#dbd6ca'; // subtle shadow
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 18. Sand
textures.sand = createPixelTexture((ctx) => {
    ctx.fillStyle = '#e5cca4'; // Sandy base yellow
    ctx.fillRect(0, 0, 16, 16);
    // Grainy texture noise
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.18) {
                ctx.fillStyle = '#d0b38c'; // Darker grain
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.3) {
                ctx.fillStyle = '#ebdcb9'; // Lighter grain
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 19. Farmland Top
textures.farmlandTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#4c321d'; // Dark fertile soil brown
    ctx.fillRect(0, 0, 16, 16);
    // Draw plowed parallel rows (stripes)
    ctx.fillStyle = '#2d1e10'; // Deep dark furrow rows
    for (let y = 0; y < 16; y += 4) {
        ctx.fillRect(0, y, 16, 2);
    }
    // Add soil noise
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            if (y % 4 !== 0 && Math.random() < 0.15) {
                ctx.fillStyle = '#65432a'; // Lighter soil clod
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 20. Farmland Side
textures.farmlandSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#8c5b36'; // Dirt base brown
    ctx.fillRect(0, 0, 16, 16);
    // Dirt noise
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.2) {
                ctx.fillStyle = '#5c3d24';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    // Top dark fertile soil layer (about 4 pixels deep)
    ctx.fillStyle = '#4c321d';
    ctx.fillRect(0, 0, 16, 4);
    for (let x = 0; x < 16; x++) {
        if (Math.random() < 0.4) {
            ctx.fillStyle = '#4c321d';
            ctx.fillRect(x, 4, 1, 1 + Math.floor(Math.random() * 2));
        }
    }
});

// 21. Lucky Block
textures.lucky = createPixelTexture((ctx) => {
    ctx.fillStyle = '#ffb703'; // Bright yellow base
    ctx.fillRect(0, 0, 16, 16);
    
    // Orange/Darker border
    ctx.fillStyle = '#fb8500';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    
    // Tiny dark rivets on the corners
    ctx.fillStyle = '#023047';
    ctx.fillRect(1, 1, 1, 1);
    ctx.fillRect(14, 1, 1, 1);
    ctx.fillRect(1, 14, 1, 1);
    ctx.fillRect(14, 14, 1, 1);
    
    // Draw white "?" pixel art in the center (coordinates 4x4 to 12x12)
    ctx.fillStyle = '#ffffff';
    // Top curve of "?"
    ctx.fillRect(5, 4, 6, 1);
    ctx.fillRect(4, 5, 2, 1);
    ctx.fillRect(10, 5, 2, 1);
    // Right side hook
    ctx.fillRect(10, 6, 2, 2);
    // Middle neck of "?"
    ctx.fillRect(8, 8, 2, 1);
    ctx.fillRect(7, 9, 2, 1);
    // Dot of "?"
    ctx.fillRect(7, 11, 2, 2);
    
    // Give "?" a nice dark orange drop-shadow for 3D effect
    ctx.fillStyle = '#d97706';
    ctx.fillRect(11, 5, 1, 1);
    ctx.fillRect(12, 6, 1, 2);
    ctx.fillRect(10, 8, 1, 1);
    ctx.fillRect(9, 9, 1, 1);
    ctx.fillRect(9, 11, 1, 2);
});

// 22. Magma Block
textures.magma = createPixelTexture((ctx) => {
    ctx.fillStyle = '#1a0d00'; // Dark dark grey/black basalt base
    ctx.fillRect(0, 0, 16, 16);
    // Draw bright lava cracks
    ctx.fillStyle = '#ff3700'; // Bright red
    ctx.fillRect(2, 0, 2, 16);
    ctx.fillRect(0, 5, 16, 2);
    ctx.fillRect(10, 0, 2, 16);
    ctx.fillRect(0, 11, 16, 2);
    
    // Glowing highlights
    ctx.fillStyle = '#ffa200'; // Yellow-orange glowing highlights
    ctx.fillRect(2, 2, 1, 1);
    ctx.fillRect(3, 12, 1, 1);
    ctx.fillRect(7, 5, 1, 1);
    ctx.fillRect(11, 6, 1, 1);
    ctx.fillRect(10, 14, 1, 1);
    ctx.fillRect(13, 11, 1, 1);
    
    // Some darker spots
    ctx.fillStyle = '#0a0500';
    ctx.fillRect(5, 8, 2, 2);
    ctx.fillRect(13, 2, 2, 2);
});

// 23. Crop (Wheat) block texture
textures.crop = createPixelTexture((ctx) => {
    ctx.clearRect(0, 0, 16, 16); // transparent background so we see the plant stalks
    
    // Some light green soil/moss highlights at base
    ctx.fillStyle = '#4c321d';
    ctx.fillRect(0, 15, 16, 1);
    
    ctx.fillStyle = '#55a630'; // green sprouts at the bottom
    ctx.fillRect(2, 11, 1, 4);
    ctx.fillRect(13, 10, 1, 5);
    ctx.fillRect(6, 12, 1, 3);
    ctx.fillRect(10, 11, 1, 4);

    ctx.fillStyle = '#ffd166'; // yellow/golden wheat tips
    ctx.fillRect(4, 4, 2, 11);
    ctx.fillRect(9, 2, 2, 13);
    
    // Draw some little leaves/ears
    ctx.fillStyle = '#fb8500'; // golden wheat grain leaves
    ctx.fillRect(2, 6, 2, 2);
    ctx.fillRect(11, 4, 2, 2);
    ctx.fillRect(7, 8, 2, 2);
    ctx.fillRect(6, 3, 2, 2);
});

// 24. Coal Ore
textures.coalOre = createPixelTexture((ctx) => {
    // Stone background
    ctx.fillStyle = '#8a8a8a';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.15) {
                ctx.fillStyle = '#6e6e6e';
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.25) {
                ctx.fillStyle = '#a6a6a6';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    // Coal spots (black/dark grey)
    ctx.fillStyle = '#262626';
    const spots = [[2,3], [3,3], [3,4], [7,8], [8,8], [8,9], [11,3], [12,4], [5,12], [6,12], [6,13], [10,11], [11,12]];
    spots.forEach(([sx, sy]) => {
        ctx.fillRect(sx, sy, 2, 1);
        ctx.fillRect(sx+1, sy+1, 1, 1);
    });
});

// 25. Iron Ore
textures.ironOre = createPixelTexture((ctx) => {
    // Stone background
    ctx.fillStyle = '#8a8a8a';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.15) {
                ctx.fillStyle = '#6e6e6e';
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.25) {
                ctx.fillStyle = '#a6a6a6';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    // Iron spots (peach/orange-brown)
    ctx.fillStyle = '#d4a373';
    const spots = [[3,2], [4,3], [7,6], [8,6], [12,5], [11,6], [5,11], [6,11], [10,10], [9,11]];
    spots.forEach(([sx, sy]) => {
        ctx.fillRect(sx, sy, 2, 1);
        ctx.fillRect(sx+1, sy+1, 1, 1);
    });
});

// 26. Gold Ore
textures.goldOre = createPixelTexture((ctx) => {
    // Stone background
    ctx.fillStyle = '#8a8a8a';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const rand = Math.random();
            if (rand < 0.15) {
                ctx.fillStyle = '#6e6e6e';
                ctx.fillRect(x, y, 1, 1);
            } else if (rand < 0.25) {
                ctx.fillStyle = '#a6a6a6';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    // Gold spots (bright yellow/gold)
    ctx.fillStyle = '#ffb703';
    const spots = [[2,4], [3,4], [7,7], [8,7], [13,4], [12,5], [4,12], [5,12], [11,11], [10,12]];
    spots.forEach(([sx, sy]) => {
        ctx.fillRect(sx, sy, 2, 1);
        ctx.fillRect(sx+1, sy+1, 1, 1);
    });
});

// 27. Chest Side
textures.chestSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#a06a42'; // Wood brown
    ctx.fillRect(0, 0, 16, 16);
    // Dark brown border lines
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillRect(0, 15, 16, 1);
    
    // Wood grain detail
    ctx.fillStyle = '#784f30';
    ctx.fillRect(2, 4, 12, 1);
    ctx.fillRect(2, 8, 12, 1);
    ctx.fillRect(2, 12, 12, 1);
});

// 28. Chest Top
textures.chestTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#8c5b36'; // Darker wood brown
    ctx.fillRect(0, 0, 16, 16);
    // Outer border
    ctx.fillStyle = '#4a2e1a';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillRect(0, 14, 16, 2);
});

// 29. Chest Front
textures.chestFront = createPixelTexture((ctx) => {
    ctx.fillStyle = '#a06a42'; // Wood brown
    ctx.fillRect(0, 0, 16, 16);
    
    // Dark brown border lines
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillRect(0, 15, 16, 1);
    
    // Wood grain lines
    ctx.fillStyle = '#784f30';
    ctx.fillRect(2, 4, 12, 1);
    ctx.fillRect(2, 8, 12, 1);
    ctx.fillRect(2, 12, 12, 1);
    
    // Silver Lock Latch
    ctx.fillStyle = '#cccccc';
    ctx.fillRect(7, 6, 2, 4);
    ctx.fillStyle = '#fb8500'; // Gold keyhole pin
    ctx.fillRect(7, 8, 2, 1);
});

// 30. Crafting Table Top
textures.craftingTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b07d56'; // Oak wood base
    ctx.fillRect(0, 0, 16, 16);
    // Draw 3x3 crafting grid
    ctx.fillStyle = '#5c3d24'; // Dark lines
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    
    // Draw grid slots
    ctx.fillStyle = '#4a2e1a';
    ctx.strokeRect(3, 3, 10, 10);
    ctx.fillRect(6, 3, 1, 10);
    ctx.fillRect(10, 3, 1, 10);
    ctx.fillRect(3, 6, 10, 1);
    ctx.fillRect(3, 10, 10, 1);
    
    // Draw some mini tools in slots
    ctx.fillStyle = '#ffb703'; // gold/brass
    ctx.fillRect(4, 4, 1, 1);
    ctx.fillStyle = '#7c7c7c'; // iron
    ctx.fillRect(11, 11, 2, 2);
});

// 31. Crafting Table Side
textures.craftingSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#8c5b36'; // Oak side
    ctx.fillRect(0, 0, 16, 16);
    
    // Borders
    ctx.fillStyle = '#5c3d24';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    
    // Draw hanging tools (saw & hammer)
    ctx.fillStyle = '#7c7c7c'; // Metal part of saw
    ctx.fillRect(3, 4, 1, 8);
    ctx.fillRect(4, 5, 1, 6);
    ctx.fillStyle = '#d7b899'; // Wood handle of saw
    ctx.fillRect(3, 12, 2, 2);
    
    ctx.fillStyle = '#ff5500'; // Hammer head
    ctx.fillRect(10, 5, 4, 2);
    ctx.fillStyle = '#d7b899'; // Hammer handle
    ctx.fillRect(11, 7, 1, 6);
});

// 32. Piston Top (Wooden Head)
textures.pistonTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#d7b899'; // Oak planks look
    ctx.fillRect(0, 0, 16, 16);
    // Draw rings or grid of wooden head
    ctx.fillStyle = '#8c5b36';
    ctx.strokeRect(2, 2, 12, 12);
    ctx.fillRect(7, 2, 2, 12);
    ctx.fillRect(2, 7, 12, 2);
    
    // Steel center
    ctx.fillStyle = '#7c7c7c';
    ctx.fillRect(6, 6, 4, 4);
});

// 33. Piston Side
textures.pistonSide = createPixelTexture((ctx) => {
    // Top 4 pixels is wood plate
    ctx.fillStyle = '#d7b899';
    ctx.fillRect(0, 0, 16, 4);
    ctx.fillStyle = '#8c5b36';
    ctx.fillRect(0, 3, 16, 1);
    
    // Bottom is cobblestone
    ctx.fillStyle = '#7c7c7c';
    ctx.fillRect(0, 4, 16, 12);
    for (let x = 0; x < 16; x++) {
        for (let y = 4; y < 16; y++) {
            if (Math.random() < 0.2) {
                ctx.fillStyle = '#555555';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    
    // Draw iron shaft mechanism in middle
    ctx.fillStyle = '#cccccc';
    ctx.fillRect(6, 4, 4, 8);
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(5, 5, 1, 6);
    ctx.fillRect(10, 5, 1, 6);
});

// 34. Piston Top Extended (Shows Piston shaft hole)
textures.pistonExtendedTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#7c7c7c'; // Basalt body
    ctx.fillRect(0, 0, 16, 16);
    // Central hole
    ctx.fillStyle = '#101010';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#cccccc'; // Shaft end
    ctx.fillRect(6, 6, 4, 4);
});

// 35. Rail Top
textures.railTop = createPixelTexture((ctx) => {
    ctx.clearRect(0, 0, 16, 16); // transparent background so we see block beneath it
    
    // Base wood sleepers/ties
    ctx.fillStyle = '#5c3d24'; // dark wood
    ctx.fillRect(1, 2, 14, 2);
    ctx.fillRect(1, 6, 14, 2);
    ctx.fillRect(1, 10, 14, 2);
    ctx.fillRect(1, 14, 14, 2);
    
    // Steel rails on left & right sides (column 3 and column 12)
    ctx.fillStyle = '#cccccc';
    ctx.fillRect(2, 0, 2, 16);
    ctx.fillRect(12, 0, 2, 16);
    // Highlights
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 0, 1, 16);
    ctx.fillRect(13, 0, 1, 16);
});

// 35b. Rail Corner Top (North y=0 to East x=15)
textures.railCorner = createPixelTexture((ctx) => {
    ctx.clearRect(0, 0, 16, 16);

    // Diagonal wood sleepers
    ctx.fillStyle = '#5c3d24';
    ctx.fillRect(1, 2, 13, 2);
    ctx.fillRect(3, 6, 12, 2);
    ctx.fillRect(6, 10, 9, 2);
    ctx.fillRect(10, 13, 5, 2);

    // Inner rail curve (aligns with x=12..13 at y=0 and y=2..3 at x=15)
    ctx.fillStyle = '#cccccc';
    ctx.fillRect(12, 0, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(13, 0, 3, 2);
    ctx.clearRect(14, 0, 2, 2);

    // Outer rail curve (aligns with x=2..3 at y=0 and y=12..13 at x=15)
    ctx.fillStyle = '#cccccc';
    ctx.fillRect(2, 0, 2, 6);
    ctx.fillRect(3, 5, 2, 4);
    ctx.fillRect(4, 8, 3, 3);
    ctx.fillRect(6, 10, 4, 3);
    ctx.fillRect(9, 12, 7, 2);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 0, 1, 5);
    ctx.fillRect(4, 5, 1, 3);
    ctx.fillRect(5, 8, 2, 2);
    ctx.fillRect(7, 10, 3, 2);
    ctx.fillRect(10, 12, 6, 1);
});

// 35c. Powered Rail (Unpowered & Active)
function drawPoweredRail(ctx, isActive) {
    ctx.clearRect(0, 0, 16, 16);

    // Wood sleepers
    ctx.fillStyle = '#5c3d24';
    ctx.fillRect(1, 2, 14, 2);
    ctx.fillRect(1, 6, 14, 2);
    ctx.fillRect(1, 10, 14, 2);
    ctx.fillRect(1, 14, 14, 2);

    // Golden rails (columns 2..3 and 12..13)
    ctx.fillStyle = '#eab308';
    ctx.fillRect(2, 0, 2, 16);
    ctx.fillRect(12, 0, 2, 16);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(3, 0, 1, 16);
    ctx.fillRect(13, 0, 1, 16);

    // Center redstone track
    ctx.fillStyle = isActive ? '#dc2626' : '#4c1d1d';
    ctx.fillRect(6, 0, 4, 16);
    ctx.fillStyle = isActive ? '#fca5a5' : '#7f1d1d';
    ctx.fillRect(7, 0, 2, 16);
}

textures.poweredRailOff = createPixelTexture((ctx) => drawPoweredRail(ctx, false));
textures.poweredRailOn = createPixelTexture((ctx) => drawPoweredRail(ctx, true));

function drawPoweredRailCurve(ctx, isActive) {
    ctx.clearRect(0, 0, 16, 16);

    // Diagonal wood sleepers
    ctx.fillStyle = '#5c3d24';
    ctx.fillRect(1, 2, 13, 2);
    ctx.fillRect(3, 6, 12, 2);
    ctx.fillRect(6, 10, 9, 2);
    ctx.fillRect(10, 13, 5, 2);

    // Center redstone strip along corner
    ctx.fillStyle = isActive ? '#dc2626' : '#4c1d1d';
    ctx.fillRect(7, 0, 2, 7);
    ctx.fillRect(8, 7, 8, 2);
    ctx.fillStyle = isActive ? '#fca5a5' : '#7f1d1d';
    ctx.fillRect(7, 1, 1, 5);
    ctx.fillRect(9, 7, 6, 1);

    // Inner gold rail curve
    ctx.fillStyle = '#eab308';
    ctx.fillRect(12, 0, 4, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(13, 0, 3, 2);
    ctx.clearRect(14, 0, 2, 2);

    // Outer gold rail curve
    ctx.fillStyle = '#eab308';
    ctx.fillRect(2, 0, 2, 6);
    ctx.fillRect(3, 5, 2, 4);
    ctx.fillRect(4, 8, 3, 3);
    ctx.fillRect(6, 10, 4, 3);
    ctx.fillRect(9, 12, 7, 2);

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(3, 0, 1, 5);
    ctx.fillRect(4, 5, 1, 3);
    ctx.fillRect(5, 8, 2, 2);
    ctx.fillRect(7, 10, 3, 2);
    ctx.fillRect(10, 12, 6, 1);
}

textures.poweredRailCurveOff = createPixelTexture((ctx) => drawPoweredRailCurve(ctx, false));
textures.poweredRailCurveOn = createPixelTexture((ctx) => drawPoweredRailCurve(ctx, true));

// 36. Pressure Plate Top
textures.pressurePlateTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#8c5b36'; // Oak wood plate
    ctx.fillRect(0, 0, 16, 16);
    
    // Inset edge
    ctx.fillStyle = '#5c3d24';
    ctx.strokeRect(2, 2, 12, 12);
    
    ctx.fillStyle = '#b07d56'; // highlighted center
    ctx.fillRect(3, 3, 10, 10);
});

// 37. Button Top
textures.buttonTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#7c7c7c'; // stone button
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#9c6644'; // wood button center
    ctx.fillRect(5, 5, 6, 6);
    ctx.fillStyle = '#6d4c33';
    ctx.strokeRect(5, 5, 6, 6);
});

// 38. Lever Top
textures.leverTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#5c3d24'; // wood base
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#7c7c7c'; // cobblestone block base
    ctx.fillRect(4, 4, 8, 8);
    // Draw handle pointing diagonally
    ctx.fillStyle = '#cccccc'; // iron shaft
    ctx.fillRect(7, 2, 2, 6);
    ctx.fillStyle = '#ff5500'; // red handle tip
    ctx.fillRect(7, 0, 2, 2);
});

// 39. Dispenser Front
textures.dispenserFront = createPixelTexture((ctx) => {
    ctx.fillStyle = '#7c7c7c'; // Cobblestone background
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            if (Math.random() < 0.2) {
                ctx.fillStyle = '#555555';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    // Draw the dispenser circle face mouth (diameter 6)
    ctx.fillStyle = '#1e1e1e'; // deep mouth hole
    ctx.fillRect(5, 5, 6, 6);
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(6, 6, 4, 4);
    
    // Draw redstone detail eyes
    ctx.fillStyle = '#d90429'; // redstone red
    ctx.fillRect(3, 11, 2, 2);
    ctx.fillRect(11, 11, 2, 2);
});

// 40. Enchanting Table Top (Crimson velvet cloth, diamond corners, open spellbook)
textures.enchantingTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#1b0b2e'; // Deep obsidian base
    ctx.fillRect(0, 0, 16, 16);

    // Crimson cloth diamond carpet
    ctx.fillStyle = '#9d0208';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#d00000';
    ctx.fillRect(3, 3, 10, 10);

    // Cyan diamond corner inlays
    ctx.fillStyle = '#48cae4';
    ctx.fillRect(1, 1, 2, 2);
    ctx.fillRect(13, 1, 2, 2);
    ctx.fillRect(1, 13, 2, 2);
    ctx.fillRect(13, 13, 2, 2);

    // Open golden-bound spellbook in center
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(4, 5, 8, 6);
    ctx.fillStyle = '#fefae0';
    ctx.fillRect(5, 6, 3, 4);
    ctx.fillRect(8, 6, 3, 4);
    ctx.fillStyle = '#9d4edd';
    ctx.fillRect(6, 7, 1, 2);
    ctx.fillRect(9, 7, 1, 2);
});

// 41. Enchanting Table Side (Obsidian pedestal, crimson cloth drape, glowing runes)
textures.enchantingSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#150626';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 4; y < 16; y++) {
            if ((x + y) % 5 === 0) {
                ctx.fillStyle = '#3c096c';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }

    // Top crimson cloth band + gold trim
    ctx.fillStyle = '#b5171e';
    ctx.fillRect(0, 0, 16, 4);
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(0, 4, 16, 1);
    ctx.fillRect(6, 4, 4, 3);

    // Cyan diamond side gems
    ctx.fillStyle = '#48cae4';
    ctx.fillRect(2, 8, 2, 3);
    ctx.fillRect(12, 8, 2, 3);
});

// 42. Oak Wood Planks
textures.planks = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b88b58';
    ctx.fillRect(0, 0, 16, 16);

    ctx.fillStyle = '#7f5539';
    ctx.fillRect(0, 3, 16, 1);
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(0, 11, 16, 1);
    ctx.fillRect(0, 15, 16, 1);

    ctx.fillRect(7, 0, 1, 3);
    ctx.fillRect(13, 4, 1, 3);
    ctx.fillRect(4, 8, 1, 3);
    ctx.fillRect(10, 12, 1, 3);

    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            if (y % 4 === 3) continue;
            const r = Math.random();
            if (r < 0.14) {
                ctx.fillStyle = '#cfa372';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.24) {
                ctx.fillStyle = '#9c6b3e';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 43. Bookshelf Side (Oak frame + two rows of colorful spellbooks)
textures.bookshelfSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b88b58';
    ctx.fillRect(0, 0, 16, 16);

    ctx.fillStyle = '#7f5539';
    ctx.fillRect(0, 2, 16, 1);
    ctx.fillRect(0, 7, 16, 2);
    ctx.fillRect(0, 14, 16, 1);

    ctx.fillStyle = '#24160e';
    ctx.fillRect(1, 3, 14, 4);
    ctx.fillRect(1, 9, 14, 5);

    const spinesTop = ['#b91c1c', '#1d4ed8', '#047857', '#d97706', '#7e22ce', '#be123c'];
    let sx = 1;
    spinesTop.forEach((col, i) => {
        const w = i % 2 === 0 ? 2 : 2;
        if (sx + w <= 15) {
            ctx.fillStyle = col;
            ctx.fillRect(sx, 3, w, 4);
            ctx.fillStyle = '#fde68a';
            ctx.fillRect(sx, 4, w, 1);
            sx += w + (i === 2 ? 1 : 0);
        }
    });

    const spinesBot = ['#0f766e', '#a16207', '#4338ca', '#9f1239', '#15803d', '#6d28d9'];
    sx = 1;
    spinesBot.forEach((col, i) => {
        const w = 2;
        if (sx + w <= 15) {
            ctx.fillStyle = col;
            ctx.fillRect(sx, 9 + (i % 2), w, 5 - (i % 2));
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(sx, 11, w, 1);
            sx += w + (i === 1 || i === 4 ? 1 : 0);
        }
    });
});

// 44. Lapis Lazuli Ore (deterministic classic Minecraft sapphire veins)
textures.lapisOre = createPixelTexture((ctx) => {
    const stone = ['#5a5a5a', '#6e6e6e', '#808080', '#949494'];
    const lapis = ['#102b7a', '#1b44b3', '#2c63e0', '#5c8dff'];
    const rows = [
        '2122321221223121',
        '12L1221012122122',
        '2LL2M212B221L212',
        '1212212BBH21LL21',
        '21221012BM121212',
        '101M212122122101',
        '21BBL21221M2B221',
        '122BH21012BBH212',
        '21212212212B2121',
        '121221LL21212212',
        '221012BM22121012',
        '122122121M22L221',
        '212BB2122BBL2122',
        '121BH21012BH2121',
        '2121221212122122',
        '1221012212212212'
    ];
    for (let y = 0; y < 16; y++) {
        const row = rows[y];
        for (let x = 0; x < 16; x++) {
            const ch = row[x];
            if (ch === 'L') ctx.fillStyle = lapis[0];
            else if (ch === 'B') ctx.fillStyle = lapis[1];
            else if (ch === 'M') ctx.fillStyle = lapis[2];
            else if (ch === 'H') ctx.fillStyle = lapis[3];
            else ctx.fillStyle = stone[Number(ch)] || '#7c7c7c';
            ctx.fillRect(x, y, 1, 1);
        }
    }
});

// 45. Redstone Wire (Off & On)
function drawRedstoneWire(ctx, isActive) {
    ctx.clearRect(0, 0, 16, 16);
    ctx.fillStyle = isActive ? '#dc2626' : '#581111';
    ctx.fillRect(6, 0, 4, 16);
    ctx.fillRect(0, 6, 16, 4);
    ctx.fillRect(5, 5, 6, 6);
    ctx.fillStyle = isActive ? '#f87171' : '#7f1d1d';
    ctx.fillRect(7, 0, 2, 16);
    ctx.fillRect(0, 7, 16, 2);
    if (isActive) {
        ctx.fillStyle = '#fecaca';
        ctx.fillRect(7, 7, 2, 2);
    }
}

textures.redstoneOff = createPixelTexture((ctx) => drawRedstoneWire(ctx, false));
textures.redstoneOn = createPixelTexture((ctx) => drawRedstoneWire(ctx, true));

// 46. Laser Emitter Textures (Side + Front Off/On)
textures.laserSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#27272a';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#3f3f46';
    ctx.strokeRect(1, 1, 14, 14);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(2, 7, 12, 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(6, 6, 4, 4);
});

function drawLaserFront(ctx, isActive) {
    ctx.fillStyle = '#27272a';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#52525b';
    ctx.strokeRect(1, 1, 14, 14);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = isActive ? '#ef4444' : '#450a0a';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = isActive ? '#fca5a5' : '#7f1d1d';
    ctx.fillRect(5, 5, 6, 6);
    if (isActive) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(6, 6, 4, 4);
    }
}

textures.laserFrontOff = createPixelTexture((ctx) => drawLaserFront(ctx, false));
textures.laserFrontOn = createPixelTexture((ctx) => drawLaserFront(ctx, true));

// 47. Spinning Saw Block Textures (Side, Top, Circular Blade)
textures.sawSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(0, 10, 16, 6);
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, 0, 16, 3);
    ctx.fillStyle = '#374151';
    ctx.fillRect(5, 4, 6, 6);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(7, 6, 2, 2);
});

textures.sawTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#6b7280';
    ctx.strokeRect(1, 1, 14, 14);
    ctx.fillStyle = '#111827';
    ctx.fillRect(7, 2, 2, 12);
});

textures.sawBlade = createPixelTexture((ctx) => {
    ctx.clearRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const dx = x - 7.5;
            const dy = y - 7.5;
            const r = Math.hypot(dx, dy);
            if (r > 7.4) continue;
            const angle = Math.atan2(dy, dx);
            const tooth = Math.sin(angle * 8) > 0.25;
            if (r > 5.8 && !tooth) continue;
            if (r <= 2.1) {
                ctx.fillStyle = '#dc2626';
            } else if (r > 5.6) {
                ctx.fillStyle = '#f8fafc';
            } else {
                ctx.fillStyle = ((x + y) % 2 === 0) ? '#cbd5e1' : '#94a3b8';
            }
            ctx.fillRect(x, y, 1, 1);
        }
    }
});

// 48. Train Eater Fleshy Crimson Meat Texture
textures.trainEaterFlesh = createPixelTexture((ctx) => {
    ctx.fillStyle = '#8b1a1a';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const r = Math.random();
            if (r < 0.25) {
                ctx.fillStyle = '#5e0e0e';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.5) {
                ctx.fillStyle = '#b22222';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.65) {
                ctx.fillStyle = '#d46a6a';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    // Pale sinew / vein streaks
    ctx.fillStyle = '#d98a8a';
    ctx.fillRect(2, 3, 4, 1);
    ctx.fillRect(9, 10, 5, 1);
    ctx.fillRect(4, 13, 3, 1);
});

// 49. Sea Eater Weathered Grey-Green Skin & Pitch-Black Maw
textures.seaEaterSkin = createPixelTexture((ctx) => {
    ctx.fillStyle = '#4f6363';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const r = Math.random();
            if (r < 0.28) {
                ctx.fillStyle = '#3d5050';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.48) {
                ctx.fillStyle = '#607673';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.6) {
                ctx.fillStyle = '#2c3a3a';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

textures.seaEaterMaw = createPixelTexture((ctx) => {
    ctx.fillStyle = '#050809';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const r = Math.random();
            if (r < 0.25) {
                ctx.fillStyle = '#0c1316';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.36) {
                ctx.fillStyle = '#162024';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 50. Charles Weathered Crimson Locomotive Metal
textures.charlesRedMetal = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const r = Math.random();
            if (r < 0.2) {
                ctx.fillStyle = '#7f1d1d';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.32) {
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.42) {
                ctx.fillStyle = '#18181b';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    ctx.fillStyle = '#27272a';
    ctx.fillRect(1, 1, 1, 1);
    ctx.fillRect(14, 1, 1, 1);
    ctx.fillRect(1, 14, 1, 1);
    ctx.fillRect(14, 14, 1, 1);
});

// 51. Charles Pale Nightmare Face
textures.charlesFace = createPixelTexture((ctx) => {
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, 16, 16);
    // Pale circular face base
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(3, 1, 10, 14);
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillRect(1, 4, 14, 8);
    // Cheek shadow & grime
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(2, 10, 2, 3);
    ctx.fillRect(12, 10, 2, 3);
    // Arched sinister brows
    ctx.fillStyle = '#09090b';
    ctx.fillRect(3, 3, 3, 1);
    ctx.fillRect(10, 3, 3, 1);
    // Dark sunken eye sockets with bloodshot sclera + tiny dark pupils
    ctx.fillStyle = '#18181b';
    ctx.fillRect(2, 5, 4, 3);
    ctx.fillRect(10, 5, 4, 3);
    ctx.fillStyle = '#fee2e2';
    ctx.fillRect(3, 6, 2, 1);
    ctx.fillRect(11, 6, 2, 1);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(4, 6, 1, 1);
    ctx.fillRect(11, 6, 1, 1);
    // Tiny nose
    ctx.fillStyle = '#64748b';
    ctx.fillRect(7, 7, 2, 2);
    // Wide crimson-stained jagged grin
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(2, 9, 12, 5);
    ctx.fillRect(4, 14, 8, 1);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(3, 10, 10, 3);
    // Jagged sharp white teeth
    ctx.fillStyle = '#f8fafc';
    for (let x = 3; x <= 11; x += 2) {
        ctx.fillRect(x, 10, 1, 2);
        ctx.fillRect(x + 1, 11, 1, 2);
    }
});

// 52. Infected Ocean Weathered Ship Hull
textures.infectedShipHull = createPixelTexture((ctx) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const r = Math.random();
            if (r < 0.2) {
                ctx.fillStyle = '#94a3b8';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.34) {
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.4) {
                ctx.fillStyle = '#64748b';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
});

// 53. Infected Ocean Crimson Kraken Tentacle Skin
textures.infectedOceanTentacle = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const r = Math.random();
            if (r < 0.25) {
                ctx.fillStyle = '#7f1d1d';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.48) {
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.58) {
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 54. Infected Sky Cracked White Plane Skin
textures.infectedPlaneSkin = createPixelTexture((ctx) => {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            if (Math.random() < 0.16) {
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    // Dark jagged infection cracks
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(2, 2, 3, 1);
    ctx.fillRect(4, 3, 2, 2);
    ctx.fillRect(5, 5, 1, 3);
    ctx.fillRect(10, 8, 4, 1);
    ctx.fillRect(11, 9, 1, 3);
    ctx.fillRect(9, 12, 3, 1);
    ctx.fillStyle = '#475569';
    ctx.fillRect(1, 11, 3, 1);
    ctx.fillRect(12, 3, 2, 1);
});

// 55. Infected Sky Spiral Jet Turbine Intake
textures.infectedPlaneTurbine = createPixelTexture((ctx) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    // White spiral fan blades
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(7, 7, 2, 2);
    ctx.fillRect(7, 2, 2, 5);
    ctx.fillRect(9, 2, 3, 2);
    ctx.fillRect(7, 9, 2, 5);
    ctx.fillRect(4, 12, 3, 2);
    ctx.fillRect(2, 7, 5, 2);
    ctx.fillRect(2, 4, 2, 3);
    ctx.fillRect(9, 7, 5, 2);
    ctx.fillRect(12, 9, 2, 3);
});

// 56. Mikey Turtle Yellow Belly & Checkered Shell
textures.mikeyBelly = createPixelTexture((ctx) => {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillRect(0, 5, 16, 1);
    ctx.fillRect(0, 10, 16, 1);
    ctx.fillRect(7, 0, 2, 16);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(3, 2, 3, 2);
    ctx.fillRect(10, 2, 3, 2);
    ctx.fillRect(3, 7, 3, 2);
    ctx.fillRect(10, 7, 3, 2);
});

textures.mikeyShell = createPixelTexture((ctx) => {
    ctx.fillStyle = '#5c4d21';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x += 4) {
        for (let y = 0; y < 16; y += 4) {
            ctx.fillStyle = ((x + y) / 4) % 2 === 0 ? '#6b5b2a' : '#4a3f1c';
            ctx.fillRect(x, y, 4, 4);
        }
    }
    ctx.fillStyle = '#362d13';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
});

// 57. JJ Open Red Hoodie Over White Shirt
textures.jjTorsoFront = createPixelTexture((ctx) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    // White inner t-shirt strip
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(5, 0, 6, 16);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(5, 0, 1, 16);
    ctx.fillRect(10, 0, 1, 16);
    // Black jacket hem accents
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 14, 5, 2);
    ctx.fillRect(11, 14, 5, 2);
});

// 58. Red Sun Blazing Pink/Magenta Solar Face & Surface
textures.redSunFace = createPixelTexture((ctx) => {
    ctx.fillStyle = '#f43f8e';
    ctx.fillRect(0, 0, 16, 16);
    // White-hot solar halo rim
    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(1, 14, 14, 1);
    // Mottled magenta-violet blotches
    ctx.fillStyle = '#db2777';
    ctx.fillRect(2, 2, 3, 2);
    ctx.fillRect(11, 2, 3, 2);
    // Slanted dark violet eye sockets with blazing white eyes
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(2, 4, 4, 4);
    ctx.fillRect(10, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 5, 3, 2);
    ctx.fillRect(10, 5, 3, 2);
    // Wide sinister dark-violet mouth with glowing jagged teeth
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(2, 9, 12, 5);
    ctx.fillRect(4, 14, 8, 1);
    ctx.fillStyle = '#ffffff';
    for (let x = 3; x <= 11; x += 2) {
        ctx.fillRect(x, 9, 1, 2);
        ctx.fillRect(x + 1, 12, 1, 2);
    }
});

textures.redSunSurface = createPixelTexture((ctx) => {
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const r = Math.random();
            if (r < 0.3) {
                ctx.fillStyle = '#ff2a6d';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.55) {
                ctx.fillStyle = '#f472b6';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.65) {
                ctx.fillStyle = '#fff1f2';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

// 59. Lunar Moon Cratered Surface & Red-Eyed Menacing Face
textures.lunarMoonCrater = createPixelTexture((ctx) => {
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const r = Math.random();
            if (r < 0.25) {
                ctx.fillStyle = '#78716c';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.45) {
                ctx.fillStyle = '#d6d3d1';
                ctx.fillRect(x, y, 1, 1);
            } else if (r < 0.55) {
                ctx.fillStyle = '#57534e';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    // Deep crater circles
    ctx.fillStyle = '#44403c';
    ctx.fillRect(2, 3, 3, 3);
    ctx.fillRect(10, 10, 4, 3);
    ctx.fillRect(9, 2, 2, 2);
});

textures.lunarMoonFace = createPixelTexture((ctx) => {
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(0, 0, 16, 16);
    //Rocky crater speckles
    ctx.fillStyle = '#78716c';
    ctx.fillRect(1, 1, 3, 2);
    ctx.fillRect(12, 2, 3, 2);
    ctx.fillRect(0, 11, 2, 3);
    ctx.fillRect(14, 10, 2, 4);
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(5, 1, 6, 2);
    // Sunken black eye sockets + piercing glowing red eyes
    ctx.fillStyle = '#09090b';
    ctx.fillRect(2, 4, 4, 4);
    ctx.fillRect(10, 4, 4, 4);
    ctx.fillStyle = '#ff1e1e';
    ctx.fillRect(3, 5, 2, 2);
    ctx.fillRect(11, 5, 2, 2);
    // Gaunt skull nose cavity
    ctx.fillStyle = '#292524';
    ctx.fillRect(7, 7, 2, 2);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(7, 8, 2, 1);
    // Wide black grimace filled with uneven yellow teeth
    ctx.fillStyle = '#09090b';
    ctx.fillRect(2, 10, 12, 4);
    ctx.fillStyle = '#fde047';
    for (let x = 3; x <= 11; x += 2) {
        ctx.fillRect(x, 10, 1, 2);
        ctx.fillRect(x + 1, 12, 1, 2);
    }
});

// 60. Cursed Thomas Sky-Blue Hull & Red-Eyed Pale Face
textures.cursedThomasBlue = createPixelTexture((ctx) => {
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(1, 14, 14, 1);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(7, 0, 1, 16);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 15, 16, 1);
});

textures.cursedThomasFace = createPixelTexture((ctx) => {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 16, 16);
    // Pale grey circular Thomas face
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(3, 1, 10, 14);
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillRect(1, 4, 14, 8);
    ctx.fillStyle = '#a1a1aa';
    ctx.fillRect(2, 11, 12, 2);
    // Dark brows
    ctx.fillStyle = '#27272a';
    ctx.fillRect(3, 4, 3, 1);
    ctx.fillRect(10, 4, 3, 1);
    // Glowing bright red eyes
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(3, 5, 3, 3);
    ctx.fillRect(10, 5, 3, 3);
    ctx.fillStyle = '#ff1e1e';
    ctx.fillRect(4, 6, 2, 2);
    ctx.fillRect(10, 6, 2, 2);
    // Grey nose + unsettling smile
    ctx.fillStyle = '#71717a';
    ctx.fillRect(7, 8, 2, 2);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(4, 11, 8, 1);
    ctx.fillRect(3, 10, 1, 1);
    ctx.fillRect(12, 10, 1, 1);
});

// 61. BananaKid Bright Yellow Peel & Knee-Spot Leg
textures.bananaBody = createPixelTexture((ctx) => {
    ctx.fillStyle = '#f0e11c';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#dfd012';
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillStyle = '#f8ec52';
    ctx.fillRect(4, 2, 2, 12);
    ctx.fillRect(10, 3, 2, 10);
});

textures.bananaLegFront = createPixelTexture((ctx) => {
    ctx.fillStyle = '#f0e11c';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#dfd012';
    ctx.fillRect(0, 0, 2, 14);
    ctx.fillRect(14, 0, 2, 14);
    ctx.fillStyle = '#f8ec52';
    ctx.fillRect(4, 1, 8, 3);
    // Dark brown square knee spot
    ctx.fillStyle = '#5c3310';
    ctx.fillRect(4, 6, 8, 5);
    ctx.fillStyle = '#3f2209';
    ctx.fillRect(5, 7, 6, 3);
    // Dark brown sole band
    ctx.fillStyle = '#5c3310';
    ctx.fillRect(0, 14, 16, 2);
});

// 62. Carrie Crimson Scarf Knit
textures.carrieScarf = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(0, 13, 16, 3);
    ctx.fillRect(3, 5, 3, 2);
    ctx.fillRect(10, 8, 4, 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(1, 3, 4, 2);
    ctx.fillRect(8, 3, 5, 2);
    ctx.fillRect(5, 10, 4, 2);
});

// 63. Buu Stepped Hair Side & Cyan Shirt with Belt
textures.buuHairSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#c69c82';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#543c26';
    ctx.fillRect(0, 0, 16, 5);
    ctx.fillRect(0, 5, 6, 5);
    ctx.fillRect(0, 10, 3, 2);
    ctx.fillStyle = '#3f2b1a';
    ctx.fillRect(2, 2, 4, 2);
    ctx.fillRect(10, 1, 3, 2);
});

textures.buuTorsoFront = createPixelTexture((ctx) => {
    ctx.fillStyle = '#26b5a5';
    ctx.fillRect(0, 0, 16, 11);
    ctx.fillStyle = '#1f9e90';
    ctx.fillRect(0, 0, 2, 11);
    ctx.fillRect(14, 0, 2, 11);
    ctx.fillStyle = '#38cfc0';
    ctx.fillRect(5, 2, 6, 2);
    // Dark belt with golden center buckle
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 11, 16, 2);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(6, 11, 4, 2);
    // Indigo-purple pants waistband
    ctx.fillStyle = '#52478c';
    ctx.fillRect(0, 13, 16, 3);
});

// 64. Cookie Gingerbread Torso & Icing Limbs
textures.cookieTorsoFront = createPixelTexture((ctx) => {
    ctx.fillStyle = '#635042';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#7a6454';
    ctx.fillRect(1, 2, 2, 2);
    ctx.fillRect(12, 3, 2, 2);
    ctx.fillRect(3, 8, 2, 2);
    ctx.fillRect(11, 9, 2, 2);
    // Two stacked purple square buttons
    ctx.fillStyle = '#8b5cf6';
    ctx.fillRect(6, 2, 4, 4);
    ctx.fillRect(6, 7, 4, 4);
    ctx.fillStyle = '#a78bfa';
    ctx.fillRect(6, 2, 4, 1);
    ctx.fillRect(6, 7, 4, 1);
    // Cream-white zigzag icing stripe along waist
    ctx.fillStyle = '#d6cec6';
    for (let x = 0; x < 16; x += 2) {
        const y = (x / 2) % 2 === 0 ? 12 : 13;
        ctx.fillRect(x, y, 2, 2);
    }
});

textures.cookieLimb = createPixelTexture((ctx) => {
    ctx.fillStyle = '#635042';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#7a6454';
    ctx.fillRect(2, 2, 2, 2);
    ctx.fillRect(10, 5, 2, 2);
    ctx.fillRect(4, 8, 2, 2);
    // Cream-white zigzag icing cuff
    ctx.fillStyle = '#d6cec6';
    for (let x = 0; x < 16; x += 2) {
        const y = (x / 2) % 2 === 0 ? 11 : 12;
        ctx.fillRect(x, y, 2, 2);
    }
});

// 65. Penduduk (Villager) Tan Skin & Brown Robe
textures.villagerSkin = createPixelTexture((ctx) => {
    ctx.fillStyle = '#a67758';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#956749';
    ctx.fillRect(1, 2, 3, 2);
    ctx.fillRect(10, 4, 3, 2);
    ctx.fillRect(4, 11, 4, 2);
    ctx.fillStyle = '#b48464';
    ctx.fillRect(6, 1, 3, 2);
    ctx.fillRect(11, 9, 3, 2);
});

textures.villagerRobe = createPixelTexture((ctx) => {
    ctx.fillStyle = '#4a3529';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#5e4536';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(2, 4, 3, 4);
    ctx.fillRect(11, 4, 3, 4);
    ctx.fillStyle = '#33231a';
    ctx.fillRect(6, 0, 4, 16);
    ctx.fillRect(0, 14, 16, 2);
});

// 66. Steve Classic Hair Side & Cyan V-Neck Shirt
textures.steveHairSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b58567';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#432d1c';
    ctx.fillRect(0, 0, 16, 5);
    ctx.fillRect(0, 5, 5, 5);
    ctx.fillRect(0, 10, 3, 2);
    ctx.fillStyle = '#312013';
    ctx.fillRect(2, 2, 4, 2);
    ctx.fillRect(10, 1, 3, 2);
});

textures.steveTorsoFront = createPixelTexture((ctx) => {
    ctx.fillStyle = '#14b8b8';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#0f9a9a';
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillStyle = '#25cccc';
    ctx.fillRect(4, 5, 8, 3);
    // V-neck skin collar
    ctx.fillStyle = '#b58567';
    ctx.fillRect(5, 0, 6, 2);
    ctx.fillRect(6, 2, 4, 1);
    // Asymmetrical indigo pants tuck
    ctx.fillStyle = '#4736a8';
    ctx.fillRect(0, 13, 6, 3);
    ctx.fillRect(12, 14, 4, 2);
});

// 67. Alex Ginger Hair Side & Sage-Green Tunic
textures.alexHairSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#f8d7be';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#ea7a26';
    ctx.fillRect(0, 0, 16, 4);
    ctx.fillRect(0, 4, 6, 8);
    ctx.fillRect(0, 12, 4, 4);
    ctx.fillStyle = '#f5983d';
    ctx.fillRect(2, 2, 5, 2);
    ctx.fillRect(1, 7, 3, 4);
});

textures.alexTorsoFront = createPixelTexture((ctx) => {
    ctx.fillStyle = '#73b06b';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#5f9658';
    ctx.fillRect(0, 0, 2, 14);
    ctx.fillRect(14, 0, 2, 14);
    // Fair collar + cascading ginger hair lock on left shoulder
    ctx.fillStyle = '#f8d7be';
    ctx.fillRect(5, 0, 6, 2);
    ctx.fillRect(6, 2, 4, 1);
    ctx.fillStyle = '#ea7a26';
    ctx.fillRect(10, 0, 4, 5);
    ctx.fillRect(11, 5, 2, 2);
    // Dark forest-green belt
    ctx.fillStyle = '#1f4d28';
    ctx.fillRect(0, 11, 16, 2);
    // Lower brown trouser waistband edge
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(0, 14, 16, 2);
});

// 68. Sandworm Earthy Ribbed Hide & Crimson Funnel Maw
textures.sandwormSkin = createPixelTexture((ctx) => {
    ctx.fillStyle = '#6b4c35';
    ctx.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) {
        ctx.fillStyle = '#4f3624';
        ctx.fillRect(0, y, 16, 1);
        ctx.fillStyle = '#856347';
        ctx.fillRect(0, y + 2, 16, 1);
    }
    ctx.fillStyle = '#5c402c';
    ctx.fillRect(3, 1, 2, 1);
    ctx.fillRect(11, 5, 3, 1);
    ctx.fillRect(6, 9, 2, 1);
    ctx.fillRect(12, 13, 2, 1);
});

textures.sandwormMaw = createPixelTexture((ctx) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#5c0a0e';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#180608';
    ctx.fillRect(6, 6, 4, 4);
    // Pale grey fang flecks around inner maw
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(2, 7, 1, 2);
    ctx.fillRect(13, 7, 1, 2);
    ctx.fillRect(7, 2, 2, 1);
    ctx.fillRect(7, 13, 2, 1);
    ctx.fillRect(4, 4, 1, 1);
    ctx.fillRect(11, 4, 1, 1);
    ctx.fillRect(4, 11, 1, 1);
    ctx.fillRect(11, 11, 1, 1);
});

// 69. Optimus Prime Red Cab Chest & Silver Radiator Grill
textures.optimusChest = createPixelTexture((ctx) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(7, 2, 2, 9);
    // Two glowing cyan-blue truck windshields
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(1, 2, 5, 5);
    ctx.fillRect(10, 2, 5, 5);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(2, 3, 3, 3);
    ctx.fillRect(11, 3, 3, 3);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(2, 3, 1, 2);
    ctx.fillRect(11, 3, 1, 2);
    // White truck bumper stripes & silver center grill
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 8, 5, 2);
    ctx.fillRect(11, 8, 5, 2);
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(5, 10, 6, 6);
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(5, 12, 6, 1);
    ctx.fillRect(5, 14, 6, 1);
});

textures.optimusGrill = createPixelTexture((ctx) => {
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, 0, 16, 16);
    for (let y = 1; y < 16; y += 3) {
        ctx.fillStyle = '#6b7280';
        ctx.fillRect(2, y, 12, 1);
        ctx.fillStyle = '#d1d5db';
        ctx.fillRect(3, y + 1, 10, 1);
    }
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
});

// 70. Bloop Colossal Slate-Blue Leviathan Skin & Cavernous Mouth
textures.bloopSkin = createPixelTexture((ctx) => {
    ctx.fillStyle = '#627c91';
    ctx.fillRect(0, 0, 16, 16);
    const patches = [
        [1, 1, 4, 3, '#51697d'],
        [8, 2, 5, 3, '#7490a6'],
        [2, 7, 5, 3, '#4c6375'],
        [10, 8, 4, 3, '#546d80'],
        [0, 12, 6, 3, '#728da3'],
        [8, 12, 5, 3, '#485e70']
    ];
    for (const [x, y, w, h, c] of patches) {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, w, h);
    }
    ctx.fillStyle = '#3b4e5e';
    ctx.fillRect(0, 5, 16, 1);
    ctx.fillRect(0, 11, 16, 1);
    ctx.fillRect(6, 0, 1, 6);
    ctx.fillRect(11, 6, 1, 5);
});

textures.bloopMaw = createPixelTexture((ctx) => {
    ctx.fillStyle = '#18222e';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#0c1118';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#05070a';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(2, 1, 2, 1);
    ctx.fillRect(6, 1, 2, 1);
    ctx.fillRect(11, 1, 2, 1);
    ctx.fillRect(3, 14, 2, 1);
    ctx.fillRect(8, 14, 2, 1);
    ctx.fillRect(12, 14, 2, 1);
});

// 71. Whale Eater Crimson Mottled Octopus Hide & Yellow-Brown Banded Eye
textures.whaleEaterSkin = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 16, 16);

    const brightPatches = [
        [1, 1, 4, 3, '#dc2626'],
        [7, 0, 5, 3, '#dc2626'],
        [13, 2, 3, 3, '#ea580c'],
        [2, 5, 4, 4, '#ea580c'],
        [8, 6, 4, 3, '#dc2626'],
        [0, 10, 5, 3, '#dc2626'],
        [7, 11, 5, 3, '#ea580c'],
        [13, 9, 3, 4, '#dc2626']
    ];
    for (const [x, y, w, h, c] of brightPatches) {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, w, h);
    }

    const darkPatches = [
        [5, 2, 2, 3, '#7f1d1d'],
        [12, 5, 2, 3, '#991b1b'],
        [0, 5, 2, 3, '#7f1d1d'],
        [6, 8, 2, 3, '#991b1b'],
        [5, 13, 3, 3, '#7f1d1d'],
        [11, 14, 3, 2, '#991b1b']
    ];
    for (const [x, y, w, h, c] of darkPatches) {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, w, h);
    }
});

textures.whaleEaterEye = createPixelTexture((ctx) => {
    // Top bright yellow band
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 0, 16, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 4, 16, 2);
    // Horizontal dark brown-black pupil slit across center
    ctx.fillStyle = '#2b1408';
    ctx.fillRect(0, 6, 16, 5);
    ctx.fillStyle = '#1c0c04';
    ctx.fillRect(2, 7, 12, 3);
    // Warm amber-gold lower band
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 11, 16, 5);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 14, 16, 2);
});

// 72. End Portal Frame (Top & Side)
textures.endPortalFrameTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#2b5d57';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#163230';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    // Cream end-stone ornamental inlay ring
    ctx.fillStyle = '#d9d59e';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#3b7a6f';
    ctx.fillRect(3, 3, 10, 10);
    // Dark central socket
    ctx.fillStyle = '#081615';
    ctx.fillRect(5, 5, 6, 6);
    ctx.fillStyle = '#5eead4';
    for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) {
        ctx.fillRect(x, y, 1, 1);
    }
});

textures.endPortalFrameSide = createPixelTexture((ctx) => {
    // Pale sandy end-stone lower body
    ctx.fillStyle = '#d9d59e';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#c4bf86';
    for (const [x, y] of [[2, 9], [6, 11], [11, 10], [4, 14], [13, 13], [9, 14]]) {
        ctx.fillRect(x, y, 2, 1);
    }
    // Upper teal-slate trim with dark border
    ctx.fillStyle = '#2b5d57';
    ctx.fillRect(0, 0, 16, 6);
    ctx.fillStyle = '#163230';
    ctx.fillRect(0, 5, 16, 2);
    ctx.fillRect(0, 0, 1, 7);
    ctx.fillRect(15, 0, 1, 7);
    ctx.fillStyle = '#d9d59e';
    ctx.fillRect(2, 2, 12, 2);
});

// 73. Nether Portal Vortex
textures.netherPortal = createPixelTexture((ctx) => {
    ctx.fillStyle = '#6d28d9';
    ctx.fillRect(0, 0, 16, 16);
    const swirls = [
        [1, 1, 6, 3, '#9333ea'],
        [8, 2, 6, 4, '#c084fc'],
        [2, 5, 5, 5, '#c084fc'],
        [7, 6, 4, 4, '#e879f9'],
        [11, 7, 4, 5, '#9333ea'],
        [1, 11, 6, 4, '#9333ea'],
        [8, 11, 6, 3, '#e879f9']
    ];
    for (const [x, y, w, h, c] of swirls) {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, w, h);
    }
    ctx.fillStyle = '#581c87';
    for (const [x, y] of [[0, 4], [14, 0], [5, 10], [10, 14]]) {
        ctx.fillRect(x, y, 2, 2);
    }
});

// 74. Netherrack, Glowstone & Nether Brick
textures.netherrack = createPixelTexture((ctx) => {
    ctx.fillStyle = '#6e2626';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 16; y++) {
            const h = (x * 7 + y * 13) % 11;
            if (h < 3) {
                ctx.fillStyle = '#521818';
                ctx.fillRect(x, y, 1, 1);
            } else if (h >= 8) {
                ctx.fillStyle = '#8c3737';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
});

textures.glowstone = createPixelTexture((ctx) => {
    ctx.fillStyle = '#f5b82e';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillRect(7, 2, 2, 12);
    ctx.fillRect(2, 7, 12, 2);
    ctx.fillStyle = '#78350f';
    for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14], [7, 7]]) {
        ctx.fillRect(x, y, 1, 1);
    }
    ctx.fillStyle = '#fde047';
    for (const [x, y, w, h] of [[2, 2, 4, 4], [10, 2, 4, 4], [2, 10, 4, 4], [10, 10, 4, 4]]) {
        ctx.fillRect(x, y, w, h);
    }
});

textures.netherBrick = createPixelTexture((ctx) => {
    ctx.fillStyle = '#3b161b';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#220a0d';
    ctx.fillRect(0, 3, 16, 1);
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(0, 11, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(4, 0, 1, 3);
    ctx.fillRect(12, 0, 1, 3);
    ctx.fillRect(0, 4, 1, 3);
    ctx.fillRect(8, 4, 1, 3);
    ctx.fillRect(4, 8, 1, 3);
    ctx.fillRect(12, 8, 1, 3);
    ctx.fillRect(8, 12, 1, 3);
    ctx.fillStyle = '#4e1f26';
    for (const [x, y] of [[1, 1], [9, 1], [3, 5], [11, 5], [1, 9], [10, 13]]) {
        ctx.fillRect(x, y, 2, 1);
    }
});

// 75. Enderman Skin & Face
textures.endermanSkin = createPixelTexture((ctx) => {
    ctx.fillStyle = '#0b0b0f';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#191922';
    for (const [x, y] of [[2, 2], [9, 3], [5, 7], [13, 6], [3, 12], [11, 13], [7, 14]]) {
        ctx.fillRect(x, y, 2, 2);
    }
});

textures.endermanFace = createPixelTexture((ctx) => {
    ctx.fillStyle = '#0b0b0f';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#191922';
    ctx.fillRect(2, 2, 3, 2);
    ctx.fillRect(11, 3, 3, 2);
    // Glowing magenta-purple eyes with pale pupils
    ctx.fillStyle = '#d946ef';
    ctx.fillRect(1, 7, 5, 2);
    ctx.fillRect(10, 7, 5, 2);
    ctx.fillStyle = '#f5d0fe';
    ctx.fillRect(3, 7, 2, 2);
    ctx.fillRect(11, 7, 2, 2);
});

// 76. Blaze Head & Rod
textures.blazeHead = createPixelTexture((ctx) => {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 0, 16, 7);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 7, 16, 4);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(0, 11, 16, 3);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(0, 14, 16, 2);
    // White outer corners + dark brown eyes
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(2, 6, 4, 2);
    ctx.fillRect(10, 6, 4, 2);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(3, 6, 2, 2);
    ctx.fillRect(11, 6, 2, 2);
});

textures.blazeRod = createPixelTexture((ctx) => {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 0, 16, 5);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 5, 16, 5);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(0, 10, 16, 4);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(0, 14, 16, 2);
});

// 77. Ender Dragon Skin & Wing
textures.enderDragonSkin = createPixelTexture((ctx) => {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#27272a';
    for (const [x, y, w, h] of [[1, 1, 5, 3], [9, 2, 5, 3], [2, 7, 6, 3], [10, 8, 4, 4], [3, 12, 5, 3]]) {
        ctx.fillRect(x, y, w, h);
    }
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 5, 16, 1);
    ctx.fillRect(0, 11, 16, 1);
});

textures.enderDragonWing = createPixelTexture((ctx) => {
    ctx.fillStyle = '#140c1f';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(7, 0, 1, 16);
    ctx.fillStyle = '#1f1030';
    ctx.fillRect(2, 3, 4, 3);
    ctx.fillRect(10, 9, 4, 4);
});

// 78. Eye of Ender (Mata Ender) & End Portal Surface
textures.eyeOfEnder = createPixelTexture((ctx) => {
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#0d9488';
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#020617';
    ctx.fillRect(7, 4, 2, 8);
    ctx.fillStyle = '#ecfdf5';
    ctx.fillRect(5, 5, 2, 2);
});

textures.endPortal = createPixelTexture((ctx) => {
    ctx.fillStyle = '#04030c';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#0f172a';
    for (const [x, y, w, h] of [[1, 2, 6, 3], [8, 6, 6, 4], [2, 11, 7, 3]]) {
        ctx.fillRect(x, y, w, h);
    }
    ctx.fillStyle = '#22d3ee';
    for (const [x, y] of [[2, 3], [11, 2], [6, 9], [13, 12], [4, 14]]) {
        ctx.fillRect(x, y, 1, 1);
    }
    ctx.fillStyle = '#a855f7';
    for (const [x, y] of [[4, 6], [9, 4], [12, 8], [3, 11], [10, 14]]) {
        ctx.fillRect(x, y, 1, 1);
    }
    ctx.fillStyle = '#34d399';
    for (const [x, y] of [[7, 2], [1, 8], [14, 5], [8, 12]]) {
        ctx.fillRect(x, y, 1, 1);
    }
});

// 79. End Stone, Siren Head & House Head Textures
textures.endStone = createPixelTexture((ctx) => {
    ctx.fillStyle = '#ded89e';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#c8bf7d';
    for (const [x, y, w, h] of [[1, 2, 4, 3], [8, 1, 5, 3], [3, 8, 5, 4], [10, 9, 4, 4]]) {
        ctx.fillRect(x, y, w, h);
    }
    ctx.fillStyle = '#b6ab67';
    for (const [x, y] of [[2, 3], [10, 2], [5, 10], [12, 11], [7, 6]]) {
        ctx.fillRect(x, y, 2, 1);
    }
    ctx.fillStyle = '#ece7b8';
    for (const [x, y] of [[6, 3], [14, 4], [2, 13], [9, 7]]) {
        ctx.fillRect(x, y, 2, 1);
    }
});

textures.sirenHeadSkin = createPixelTexture((ctx) => {
    ctx.fillStyle = '#4a2723';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#331917';
    for (const y of [1, 4, 7, 10, 13]) {
        ctx.fillRect(0, y, 16, 1);
    }
    ctx.fillRect(7, 0, 2, 16);
    ctx.fillStyle = '#61342f';
    for (const [x, y, w] of [[2, 2, 4], [10, 2, 4], [1, 5, 5], [10, 5, 5], [2, 8, 4], [10, 8, 4], [3, 11, 3], [10, 11, 3]]) {
        ctx.fillRect(x, y, w, 2);
    }
});

textures.sirenSpeaker = createPixelTexture((ctx) => {
    ctx.fillStyle = '#141215';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#050507';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#272226';
    ctx.fillRect(1, 1, 14, 1);
    ctx.fillRect(1, 14, 14, 1);
    // Top & bottom jagged white teeth inside megaphone speaker cavity
    ctx.fillStyle = '#f8fafc';
    for (const x of [3, 6, 9, 12]) {
        ctx.fillRect(x, 3, 2, 2);
        ctx.fillRect(x, 11, 2, 2);
    }
});

textures.houseHeadWall = createPixelTexture((ctx) => {
    ctx.fillStyle = '#4e3522';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#3a2617';
    for (const y of [0, 4, 8, 12]) {
        ctx.fillRect(0, y, 16, 1);
    }
    ctx.fillStyle = '#26170d';
    for (const [x, y] of [[3, 1], [11, 5], [6, 9], [13, 13]]) {
        ctx.fillRect(x, y, 1, 3);
    }
    ctx.fillStyle = '#5e4029';
    ctx.fillRect(1, 2, 6, 1);
    ctx.fillRect(8, 10, 6, 1);
});

textures.houseHeadRoof = createPixelTexture((ctx) => {
    ctx.fillStyle = '#3b2718';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#2b1b10';
    for (const y of [2, 6, 10, 14]) {
        ctx.fillRect(0, y, 16, 1);
    }
    ctx.fillStyle = '#573a25';
    for (let x = 0; x < 16; x += 4) {
        ctx.fillRect(x, 0, 2, 2);
        ctx.fillRect((x + 2) % 16, 8, 2, 2);
    }
});

textures.houseHeadWindow = createPixelTexture((ctx) => {
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(2, 10, 12, 4);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(3, 3, 4, 4);
    ctx.fillStyle = '#3b2718';
    ctx.fillRect(7, 2, 2, 12);
    ctx.fillRect(2, 7, 12, 2);
});

// 80. Fence (Wood Post & Icon), Wire (Post & Barbed Chain-Link), and Pikachu
textures.fencePost = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b07d56';
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x++) {
        if (x === 0 || x === 15) {
            ctx.fillStyle = '#6d4c33';
            ctx.fillRect(x, 0, 1, 16);
        } else if (x === 3 || x === 9 || x === 12) {
            ctx.fillStyle = '#8c5b36';
            ctx.fillRect(x, 0, 1, 16);
        } else if (x === 5 || x === 11) {
            ctx.fillStyle = '#c29563';
            ctx.fillRect(x, 0, 1, 16);
        }
    }
    ctx.fillStyle = '#6d4c33';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
});

textures.fenceIcon = createPixelTexture((ctx) => {
    ctx.clearRect(0, 0, 16, 16);
    // Horizontal rails
    ctx.fillStyle = '#8c5b36';
    ctx.fillRect(0, 4, 16, 3);
    ctx.fillRect(0, 10, 16, 3);
    ctx.fillStyle = '#c29563';
    ctx.fillRect(0, 4, 16, 1);
    ctx.fillRect(0, 10, 16, 1);
    ctx.fillStyle = '#6d4c33';
    ctx.fillRect(0, 6, 16, 1);
    ctx.fillRect(0, 12, 16, 1);
    // Two vertical oak posts
    ctx.fillStyle = '#b07d56';
    ctx.fillRect(2, 1, 3, 14);
    ctx.fillRect(11, 1, 3, 14);
    ctx.fillStyle = '#c29563';
    ctx.fillRect(2, 1, 1, 14);
    ctx.fillRect(11, 1, 1, 14);
    ctx.fillStyle = '#6d4c33';
    ctx.fillRect(4, 1, 1, 14);
    ctx.fillRect(13, 1, 1, 14);
    ctx.fillRect(2, 1, 3, 1);
    ctx.fillRect(11, 1, 3, 1);
});

textures.wirePost = createPixelTexture((ctx) => {
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(3, 0, 3, 16);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(4, 0, 1, 16);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(13, 0, 3, 16);
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
});

textures.wire = createPixelTexture((ctx) => {
    ctx.clearRect(0, 0, 16, 16);
    // Horizontal steel strands (top, middle, bottom)
    for (const y of [2, 8, 13]) {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(0, y, 16, 1);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(0, y - 1, 16, 1);
    }
    // Diagonal criss-cross chain-link wires
    for (let i = 0; i < 16; i++) {
        const y1 = (i * 2) % 16;
        const y2 = 15 - y1;
        ctx.fillStyle = i % 2 === 0 ? '#cbd5e1' : '#475569';
        ctx.fillRect(i, y1, 1, 1);
        ctx.fillRect(i, y2, 1, 1);
        if (i + 1 < 16) {
            ctx.fillStyle = '#64748b';
            ctx.fillRect(i, (y1 + 8) % 16, 1, 1);
            ctx.fillRect(i, (y2 + 8) % 16, 1, 1);
        }
    }
    // Metallic barb spikes along top wire and cross-points
    for (const [bx, by] of [[3, 1], [11, 1], [4, 7], [12, 7], [7, 12]]) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx - 1, by, 3, 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(bx, by - 1, 1, 2);
        ctx.fillRect(bx + 1, by + 1, 1, 1);
    }
});

textures.pikachuFace = createPixelTexture((ctx) => {
    ctx.fillStyle = '#ffe119';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 15, 16, 1);
    // Vertical rectangular eyes
    for (const ex of [3, 11]) {
        ctx.fillStyle = '#1c140d';
        ctx.fillRect(ex, 6, 2, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex, 7, 2, 2);
    }
    // Tiny dark nose
    ctx.fillStyle = '#1c140d';
    ctx.fillRect(7, 9, 2, 1);
    // Cute small open orange/peach mouth
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(6, 11, 4, 1);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(6, 12, 4, 1);
    // Bright crimson-red rectangular cheeks
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 11, 3, 4);
    ctx.fillRect(13, 11, 3, 4);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 14, 3, 1);
    ctx.fillRect(13, 14, 3, 1);
});

textures.pikachuTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#ffe119';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#6b3a12';
    ctx.fillRect(0, 2, 16, 3);
    ctx.fillRect(0, 6, 16, 3);
});

// 81. Bedrock, Bedrock Generator, Lapis Lazuli Block & Third-Person Player Face
textures.bedrock = createPixelTexture((ctx) => {
    const palette = ['#161616', '#303030', '#525252', '#787878', '#a0a0a0'];
    const rows = [
        '1320124321023410',
        '0112343210123321',
        '2301210123432102',
        '3410102314320123',
        '2102341201213410',
        '0233210134102321',
        '1012012321021234',
        '2341231012343102',
        '3210142301210231',
        '0123210123432100',
        '1301023412013421',
        '2412310231022130',
        '0134201324101234',
        '1201342101234102',
        '3012103423102310',
        '2130210132014201'
    ];
    for (let y = 0; y < 16; y++) {
        const row = rows[y];
        for (let x = 0; x < 16; x++) {
            ctx.fillStyle = palette[Number(row[x])] || '#525252';
            ctx.fillRect(x, y, 1, 1);
        }
    }
});

textures.lapisBlock = createPixelTexture((ctx) => {
    const palette = ['#122b66', '#193c8f', '#2452bd', '#346be0', '#4b83f2'];
    const rows = [
        '1121121221211211',
        '1223221122321121',
        '2232122321222321',
        '1121123421122211',
        '1212212212213422',
        '2232121121222311',
        '1243212232121221',
        '1122122342112212',
        '2121221221223211',
        '1223212112342122',
        '1122122321221221',
        '2211213422122321',
        '1223212212212211',
        '1122121223211221',
        '1211222122122111',
        '1121121121121121'
    ];
    for (let y = 0; y < 16; y++) {
        const row = rows[y];
        for (let x = 0; x < 16; x++) {
            ctx.fillStyle = palette[Number(row[x])] || '#2452bd';
            ctx.fillRect(x, y, 1, 1);
        }
    }
    ctx.strokeStyle = '#15337a';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, 15, 15);
});

textures.bedrockGeneratorTop = createPixelTexture((ctx) => {
    ctx.fillStyle = '#303030';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#161616';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillStyle = '#787878';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#1f1638';
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = '#7c3aed';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(6, 6, 4, 4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(7, 7, 2, 2);
    // Corner rivets
    ctx.fillStyle = '#a0a0a0';
    for (const [rx, ry] of [[1, 1], [14, 1], [1, 14], [14, 14]]) {
        ctx.fillRect(rx, ry, 1, 1);
    }
});

textures.bedrockGeneratorSide = createPixelTexture((ctx) => {
    ctx.fillStyle = '#303030';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#161616';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillStyle = '#525252';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#787878';
    ctx.fillRect(2, 2, 12, 1);
    ctx.fillRect(2, 13, 12, 1);
    // Left lava conduit
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(2, 4, 4, 8);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(3, 5, 2, 6);
    // Right water conduit
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(10, 4, 4, 8);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(11, 5, 2, 6);
    // Center violet forge core
    ctx.fillStyle = '#1f1638';
    ctx.fillRect(6, 4, 4, 8);
    ctx.fillStyle = '#7c3aed';
    ctx.fillRect(7, 5, 2, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(7, 7, 2, 2);
});

textures.playerFace = createPixelTexture((ctx) => {
    ctx.fillStyle = '#b58567';
    ctx.fillRect(0, 0, 16, 16);
    // Dark brown hair bangs
    ctx.fillStyle = '#432d1c';
    ctx.fillRect(0, 0, 16, 4);
    ctx.fillRect(0, 4, 2, 2);
    ctx.fillRect(14, 4, 2, 2);
    // White sclera + indigo eyes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 8, 2, 2);
    ctx.fillRect(12, 8, 2, 2);
    ctx.fillStyle = '#4338ca';
    ctx.fillRect(4, 8, 2, 2);
    ctx.fillRect(10, 8, 2, 2);
    // Nose & beard
    ctx.fillStyle = '#8f5d42';
    ctx.fillRect(6, 10, 4, 2);
    ctx.fillStyle = '#432d1c';
    ctx.fillRect(4, 12, 8, 4);
    ctx.fillStyle = '#9c684b';
    ctx.fillRect(6, 12, 4, 2);
});

// 82. Megatron G1 Armor (Chest Crest, Ribbed Waist, and Helmet Face)
textures.megatronChest = createPixelTexture((ctx) => {
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#b4bcc7';
    ctx.fillRect(1, 1, 14, 2);
    ctx.fillStyle = '#52525b';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    // Iconic purple Decepticon crest centered on chest
    ctx.fillStyle = '#7e22ce';
    ctx.fillRect(4, 3, 2, 2);
    ctx.fillRect(10, 3, 2, 2);
    ctx.fillRect(7, 3, 2, 2);
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(4, 5, 8, 2);
    ctx.fillRect(5, 7, 6, 3);
    ctx.fillRect(6, 10, 4, 2);
    ctx.fillRect(7, 12, 2, 1);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(5, 6, 2, 1);
    ctx.fillRect(9, 6, 2, 1);
    ctx.fillRect(7, 8, 2, 2);
    // Dark inner eye cutouts on emblem
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(6, 7, 1, 1);
    ctx.fillRect(9, 7, 1, 1);
});

textures.megatronWaist = createPixelTexture((ctx) => {
    ctx.fillStyle = '#52525b';
    ctx.fillRect(0, 0, 16, 16);
    // Crimson inner-side armor accents
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    // Ribbed mechanical horizontal grill bars
    for (const y of [2, 6, 10]) {
        ctx.fillStyle = '#27272a';
        ctx.fillRect(2, y, 12, 2);
        ctx.fillStyle = '#71717a';
        ctx.fillRect(3, y - 1, 10, 1);
    }
    ctx.fillStyle = '#18181b';
    ctx.fillRect(2, 13, 12, 3);
    // Small glowing cyan energy core dot
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(7, 11, 2, 2);
});

textures.megatronFace = createPixelTexture((ctx) => {
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, 0, 16, 16);
    // G1 helmet brow & dark side seams
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(0, 0, 16, 4);
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(4, 1, 8, 2);
    // Shadow visor recess & fierce red eyes
    ctx.fillStyle = '#18181b';
    ctx.fillRect(3, 5, 10, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(3, 6, 3, 2);
    ctx.fillRect(10, 6, 3, 2);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(4, 6, 1, 1);
    ctx.fillRect(11, 6, 1, 1);
    // Nose ridge & stern mouth slit
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(7, 7, 2, 3);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(5, 12, 6, 1);
    ctx.fillStyle = '#52525b';
    ctx.fillRect(6, 14, 4, 1);
});

const BLOCK_TEXTURE_KEY = {
    grass: 'grassSide',
    dirt: 'dirt',
    stone: 'stone',
    cobblestone: 'cobblestone',
    obsidian: 'obsidian',
    bedrock: 'bedrock',
    bedrock_generator: 'bedrockGeneratorTop',
    lapis_block: 'lapisBlock',
    end_portal_frame: 'endPortalFrameTop',
    eye_of_ender: 'eyeOfEnder',
    end_portal: 'endPortal',
    nether_portal: 'netherPortal',
    netherrack: 'netherrack',
    glowstone: 'glowstone',
    nether_brick: 'netherBrick',
    end_stone: 'endStone',
    wood: 'woodSide',
    planks: 'planks',
    bookshelf: 'bookshelfSide',
    leaf: 'leaf',
    brick: 'brick',
    emerald: 'emerald',
    diamond: 'diamond',
    ender: 'ender',
    tnt: 'tntSide',
    water: 'water',
    lava: 'lava',
    quartz: 'quartz',
    sand: 'sand',
    farmland: 'farmlandTop',
    lucky: 'lucky',
    magma: 'magma',
    crop: 'crop',
    coal_ore: 'coalOre',
    iron_ore: 'ironOre',
    gold_ore: 'goldOre',
    lapis_ore: 'lapisOre',
    chest: 'chestFront',
    crafting: 'craftingTop',
    enchanting_table: 'enchantingTop',
    piston: 'pistonSide',
    rail: 'railTop',
    powered_rail: 'poweredRailOn',
    redstone: 'redstoneOn',
    laser: 'laserFrontOn',
    saw: 'sawBlade',
    fence: 'fenceIcon',
    wire: 'wire',
    pressure_plate: 'pressurePlateTop',
    button: 'buttonTop',
    lever: 'leverTop',
    dispenser: 'dispenserFront'
};

const previewUrlCache = new Map();

export function getBlockPreviewDataURL(type) {
    if (!type) return null;
    if (previewUrlCache.has(type)) return previewUrlCache.get(type);
    const texKey = BLOCK_TEXTURE_KEY[type];
    const tex = texKey ? textures[texKey] : null;
    if (!tex || !tex.image || typeof tex.image.toDataURL !== 'function') return null;
    const url = tex.image.toDataURL();
    previewUrlCache.set(type, url);
    return url;
}

// Minecraft Steve pixel forearm texture (uses fillRect only for test canvas mock compatibility)
textures.playerArm = createPixelTexture((ctx) => {
    const base = '#c28d6b';
    const mid = '#b47f5d';
    const shade = '#a06c4b';
    const deep = '#8c5a3c';
    const sleeve = '#14b8b8';
    const sleeveDark = '#0e8f8f';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
            const h = (x * 7 + y * 13) % 11;
            if (h === 0 || h === 1) ctx.fillStyle = shade;
            else if (h === 2 || h === 3 || h === 4) ctx.fillStyle = mid;
            else if (h === 5) ctx.fillStyle = '#cf9c7a';
            else continue;
            ctx.fillRect(x, y, 1, 1);
        }
    }
    ctx.fillStyle = deep;
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillStyle = sleeve;
    ctx.fillRect(0, 0, 16, 4);
    ctx.fillStyle = sleeveDark;
    ctx.fillRect(0, 3, 16, 1);
});


