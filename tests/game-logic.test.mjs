import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { resolveSafePath } from '../server.js';

import {
    normalizeBlockType,
    parseBlockState,
    isSolidBlock,
    resolveSpawnEggTarget,
    PASSABLE_BLOCKS,
    TALL_BARRIER_BLOCKS,
    canBarrierConnectTo,
    isEntityTouchingWire,
    isBedrockGeneratorReaction,
    isBreakableBlock,
    stepFlightDoubleTap,
    cycleCameraMode,
    isThirdPersonCamera,
    normalizePlayerSkin,
    computeOrbitCameraOffset,
    dampScalar,
    stepSmoothAngle,
    stepSprintDoubleTap,
    stepHungerAndRegen,
    getIconHalfStates,
    getDimensionAutoSpawnTypes,
    checkGridAABB,
    rollUndergroundBlock,
    insertItemIntoSlots,
    moveSlotBetweenContainers,
    countEnchantingBookshelves,
    getEnchantTableOffers,
    applyEnchantTableOffer,
    combineAnvilItems,
    applyEnchantBookToItem,
    getEquipmentCategory,
    getMeleeStats,
    getMiningStats,
    getDrillTargetPositions,
    getBowStats,
    computeArmorReduction,
    computeThornsDamage,
    DEFAULT_HOTBAR_LOADOUT,
    HOTBAR_ITEMS,
    CHARACTER_ROSTER,
    createDefaultCharacterSettings,
    normalizeCharacterSettings,
    setAllCharactersEnabled,
    countEnabledCharacters,
    getEligibleSpawnTypes,
    GAME_MODES,
    isSurvivalLikeMode,
    ONE_BLOCK_POS,
    SKYBLOCK_TREE_POS,
    SKYBLOCK_CHEST_POS,
    createSkyblockStarterChestItems,
    findNetherPortalFrame,
    findCompletedEndPortalRing,
    ONE_BLOCK_PHASES,
    getOneBlockPhase,
    rollOneBlockType,
    rollOneBlockBonusItem,
    getModeStorageKeys,
    selectOrAssignHotbarSlot,
    CRAFTING_RECIPES,
    canCraftRecipeFromSlots,
    deductRecipeFromSlots,
    matchCraftingGrid,
    consumeCraftingGrid,
    returnGridToInventory,
    populateGridForRecipe,
    isRailBlock,
    computeInitialRailShape,
    computeRailShape,
    cycleRailShape,
    findRailAtCartPos,
    MINECART_MAX_SPEED,
    stepMinecartOnRail,
    computeRailLaunchVelocity,
    isRedstoneWireActive,
    isMechanismPowered,
    isPoweredRailActive,
    computeLaserFacing,
    computeLaserBeam,
    isEntityInLaserBeam,
    isEntityTouchingSaw,
    HOSTILE_MOBS,
    SEA_BEACH_START_Z,
    SEA_START_Z,
    GRAVITY_BLOCKS,
    isGravityBlock,
    shouldBlockFall,
    collectUnsupportedGravityBlocks,
    computePistonFacing,
    planPistonPush
} from '../src/utils/gameData.js';

test('normalizeBlockType keeps multi-word block names intact while stripping state suffixes', () => {
    assert.equal(normalizeBlockType('coal_ore'), 'coal_ore');
    assert.equal(normalizeBlockType('iron_ore'), 'iron_ore');
    assert.equal(normalizeBlockType('gold_ore'), 'gold_ore');
    assert.equal(normalizeBlockType('enchanting_table'), 'enchanting_table');
    assert.equal(normalizeBlockType('pressure_plate'), 'pressure_plate');
    assert.equal(normalizeBlockType('pressure_plate_on'), 'pressure_plate');
    assert.equal(normalizeBlockType('water_source'), 'water');
    assert.equal(normalizeBlockType('lava_3'), 'lava');
    assert.equal(normalizeBlockType('button_pressed'), 'button');
    assert.equal(normalizeBlockType('piston_extended'), 'piston');
});

test('checkGridAABB aligns hitboxes with centered [-0.5, +0.5] voxel meshes and ignores passable blocks', () => {
    const blocks = new Map([
        ['0,5,0', 'stone'],
        ['2,5,0', 'rail'],
        ['3,5,0', 'pressure_plate_on']
    ]);
    const getBlock = (x, y, z) => blocks.get(`${x},${y},${z}`) || null;

    // Standing flush on top of block y=5 (surface at 5.5) does not collide
    assert.equal(checkGridAABB(getBlock, 0, 5.5, 0, 0.3, 1.8), null);

    // Dipping below 5.5 collides with block y=5
    const hit = checkGridAABB(getBlock, 0, 5.42, 0, 0.3, 1.8);
    assert.deepEqual(hit, { x: 0, y: 5, z: 0, type: 'stone', topY: 5.5 });

    // Standing at x=0.85 (range [0.55, 1.15]) next to block x=0 ([-0.5, 0.5]) does not hit invisible +X wall
    assert.equal(checkGridAABB(getBlock, 0.85, 5.0, 0, 0.3, 1.8), null);

    // Entering [-0.5, 0.5] from negative X at x=-0.75 (range [-1.05, -0.45]) collides properly
    assert.notEqual(checkGridAABB(getBlock, -0.75, 5.0, 0, 0.3, 1.8), null);

    // Rails and pressure plates are passable
    assert.equal(isSolidBlock('rail'), false);
    assert.equal(checkGridAABB(getBlock, 2, 5.0, 0, 0.3, 1.8), null);
    assert.equal(checkGridAABB(getBlock, 3, 5.0, 0, 0.3, 1.8), null);
});

test('rollUndergroundBlock generates gold_ore, iron_ore, coal_ore, lapis_ore, and obsidian', () => {
    assert.equal(rollUndergroundBlock(0.5, 1, 0.05), 'obsidian');
    assert.equal(rollUndergroundBlock(0.01, 5, 0.9), 'gold_ore');
    assert.equal(rollUndergroundBlock(0.03, 5, 0.9), 'iron_ore');
    assert.equal(rollUndergroundBlock(0.07, 5, 0.9), 'coal_ore');
    assert.equal(rollUndergroundBlock(0.11, 5, 0.9), 'lapis_ore');
    assert.equal(rollUndergroundBlock(0.5, 5, 0.9), 'stone');
});

test('moveSlotBetweenContainers never stacks armor or enchanted books and preserves metadata', () => {
    const bag = [
        { type: 'helmet_iron', count: 1, enchants: { protection: 2 } },
        { type: 'helmet_iron', count: 1 },
        { type: 'diamond', count: 50 },
        { type: 'diamond', count: 20 }
    ];
    const chest = Array(4).fill(null);

    assert.equal(moveSlotBetweenContainers(bag, 0, chest), true);
    assert.equal(moveSlotBetweenContainers(bag, 1, chest), true);

    // Two helmets occupy two separate chest slots instead of merging into count: 2
    assert.equal(chest[0].count, 1);
    assert.deepEqual(chest[0].enchants, { protection: 2 });
    assert.equal(chest[1].count, 1);

    // Stackable diamonds cap at 64 and spill remainder
    assert.equal(moveSlotBetweenContainers(bag, 2, chest), true);
    assert.equal(moveSlotBetweenContainers(bag, 3, chest), true);
    assert.equal(chest[2].count, 64);
    assert.equal(chest[3].count, 6);
});

test('Enchanted books apply, combine equal levels, reject wrong gear, and boost combat/mining/armor stats', () => {
    const sword = { type: 'sword_diamond', count: 1 };
    const bookSharp1A = { type: 'enchanted_book', count: 1, enchant: { id: 'sharpness', level: 1 } };
    const bookSharp1B = { type: 'enchanted_book', count: 1, enchant: { id: 'sharpness', level: 1 } };
    const helmet = { type: 'helmet_diamond', count: 1 };

    // Reject sharpness on helmet
    assert.equal(applyEnchantBookToItem(helmet, bookSharp1A).ok, false);

    // Apply Sharpness I, then combine another Sharpness I -> Sharpness II
    assert.equal(applyEnchantBookToItem(sword, bookSharp1A).level, 1);
    assert.equal(applyEnchantBookToItem(sword, bookSharp1B).level, 2);
    assert.equal(getMeleeStats(sword).damage, 52 + 24);

    // Efficiency II on diamond pickaxe reaches instant 8-power break on obsidian
    const pickaxe = { type: 'pickaxe_diamond', count: 1, enchants: { efficiency: 2 } };
    assert.equal(getMiningStats(pickaxe).hitPower, 8);

    // Senapan Nuklir (bow) Power II + Fire Aspect I
    const bow = { type: 'bow', count: 1, enchants: { power: 2, fire_aspect: 1 } };
    const bowStats = getBowStats(bow);
    assert.equal(bowStats.damage, 140 + 70 + 15);
    assert.equal(bowStats.lifeSteal, 8);
    assert.equal(bowStats.isFire, true);
    assert.equal(bowStats.isNuclear, true);
    assert.equal(bowStats.blastRadius, 6.5);

    // Protection caps safely at 85%
    const maxArmor = {
        helmet: { type: 'helmet_diamond', count: 1, enchants: { protection: 3 } },
        chestplate: { type: 'chestplate_diamond', count: 1, enchants: { protection: 3 } },
        leggings: { type: 'leggings_diamond', count: 1, enchants: { protection: 3 } },
        boots: { type: 'boots_diamond', count: 1, enchants: { protection: 3 } }
    };
    assert.equal(computeArmorReduction(maxArmor), 0.85);
});

test('Crafting deducts split ingredient stacks cleanly', () => {
    const slots = [
        { type: 'obsidian', count: 2 },
        { type: 'obsidian', count: 2 },
        { type: 'diamond', count: 2 },
        { type: 'book', count: 1 }
    ];
    const enchTableRecipe = CRAFTING_RECIPES.find(r => r.id === 'enchanting_table');
    assert.equal(canCraftRecipeFromSlots(slots, enchTableRecipe), true);
    assert.equal(deductRecipeFromSlots(slots, enchTableRecipe), true);
    assert.deepEqual(slots, [null, null, null, null]);
    assert.equal(insertItemIntoSlots(slots, { type: 'enchanting_table', count: 1 }), 0);
    assert.equal(slots[0].type, 'enchanting_table');
});

test('Minecraft 2x2 and 3x3 crafting grid handles offset invariance, horizontal mirror, and grid gating', () => {
    // 1. Shapeless wood -> 4 planks in any 2x2 cell
    const handGrid = [null, null, null, { type: 'wood', count: 3 }];
    const plankMatch = matchCraftingGrid(handGrid, 2);
    assert.equal(plankMatch?.recipe.id, 'planks');
    assert.equal(plankMatch?.recipe.resultCount, 4);
    assert.equal(plankMatch?.maxBatches, 3);

    // 2. Shaped sticks ['P', 'P'] shifted to right column of 2x2 grid
    const stickRightCol = [null, { type: 'planks', count: 1 }, null, { type: 'planks', count: 1 }];
    assert.equal(matchCraftingGrid(stickRightCol, 2)?.recipe.id, 'stick');

    // 3. 3x3 Pickaxe blocked in 2x2 hand grid via populateGridForRecipe
    const bagForPickaxe = [
        { type: 'planks', count: 3 },
        { type: 'stick', count: 2 }
    ];
    const woodPickRecipe = CRAFTING_RECIPES.find(r => r.id === 'pickaxe_wood');
    const gated = populateGridForRecipe(bagForPickaxe, Array(4).fill(null), 2, woodPickRecipe);
    assert.equal(gated.ok, false);

    // 4. Populate 3x3 grid for wood pickaxe, match, and consume
    const tableGrid = Array(9).fill(null);
    const filled = populateGridForRecipe(bagForPickaxe, tableGrid, 3, woodPickRecipe);
    assert.equal(filled.ok, true);
    assert.equal(matchCraftingGrid(tableGrid, 3)?.recipe.id, 'pickaxe_wood');
    consumeCraftingGrid(tableGrid, 1);
    assert.ok(tableGrid.every(c => c === null));

    // 5. Horizontal mirror invariance for Bow ['CS ', 'C S', 'CS '] vs [' SC', 'S C', ' SC']
    const mirroredBowGrid = [
        { type: 'crop', count: 1 }, { type: 'stick', count: 1 }, null,
        { type: 'crop', count: 1 }, null, { type: 'stick', count: 1 },
        { type: 'crop', count: 1 }, { type: 'stick', count: 1 }, null
    ];
    assert.equal(matchCraftingGrid(mirroredBowGrid, 3)?.recipe.id, 'bow');

    // 6. returnGridToInventory restores all uncrafted cells cleanly
    const returnBag = Array(4).fill(null);
    returnGridToInventory(mirroredBowGrid, returnBag);
    assert.ok(mirroredBowGrid.every(c => c === null));
    assert.deepEqual(returnBag[0], { type: 'crop', count: 3 });
    assert.deepEqual(returnBag[1], { type: 'stick', count: 3 });
});

test('Minecraft Enchanting Table counts unobstructed bookshelves up to 15 and scales to Level 30', () => {
    const blocks = new Map([['0,7,0', 'enchanting_table']]);
    // Place 16 perimeter bookshelves on y=7; count must cap at 15
    for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
            if (Math.abs(dx) === 2 || Math.abs(dz) === 2) {
                blocks.set(`${dx},7,${dz}`, 'bookshelf');
            }
        }
    }
    const getBlock = (x, y, z) => blocks.get(`${x},${y},${z}`) || null;
    assert.equal(countEnchantingBookshelves(getBlock, 0, 7, 0), 15);

    // Obstructing the air ring at (1, 7, 0) blocks shelves behind (+2, 7, -1..1)
    for (const z of [-2, -1, 0, 1, 2]) {
        blocks.delete(`-2,7,${z}`);
    }
    const unobstructedCount = countEnchantingBookshelves(getBlock, 0, 7, 0);
    blocks.set('1,7,0', 'stone');
    const obstructedCount = countEnchantingBookshelves(getBlock, 0, 7, 0);
    assert.ok(obstructedCount < unobstructedCount);

    // Full 15-bookshelf offers reach Lv. 30 on Tier III and reject already-enchanted gear
    const cleanPick = { type: 'pickaxe_diamond', count: 1 };
    const tableRes = getEnchantTableOffers(cleanPick, 15, 4242);
    assert.equal(tableRes.eligible, true);
    assert.equal(tableRes.offers.length, 3);
    assert.equal(tableRes.offers[2].reqLevel, 30);
    assert.equal(tableRes.offers[2].lapisCost, 3);

    const enchantedPick = applyEnchantTableOffer(cleanPick, tableRes.offers[2]);
    assert.equal(getEnchantTableOffers(enchantedPick, 15, 4242).eligible, false);

    // Blank book enchants into an enchanted_book
    const blankBook = { type: 'book', count: 2 };
    const bookRes = getEnchantTableOffers(blankBook, 8, 999);
    assert.equal(bookRes.eligible, true);
    assert.equal(bookRes.offers.length, 3);
    const outBook = applyEnchantTableOffer(blankBook, bookRes.offers[1]);
    assert.equal(outBook.type, 'enchanted_book');
    assert.equal(outBook.count, 1);
});

test('Minecraft Anvil merges books/gear, enforces mutual exclusion, Prior Work XP penalty, and Fire/Thorns effects', () => {
    // 1. Two Sharpness II books -> Sharpness III book
    const b1 = { type: 'enchanted_book', count: 1, enchants: { sharpness: 2 } };
    const b2 = { type: 'enchanted_book', count: 1, enchants: { sharpness: 2 } };
    const mergedBookRes = combineAnvilItems(b1, b2);
    assert.equal(mergedBookRes.ok, true);
    assert.equal(mergedBookRes.resultItem.enchants.sharpness, 3);
    assert.equal(mergedBookRes.resultItem.anvilUses, 1);

    // 2. Mutual exclusion: Fortune vs Silk Touch on pickaxe
    const fortunePick = { type: 'pickaxe_diamond', count: 1, enchants: { fortune: 2 } };
    const silkBook = { type: 'enchanted_book', count: 1, enchants: { silk_touch: 1 } };
    const conflict = combineAnvilItems(fortunePick, silkBook);
    assert.equal(conflict.ok, false);
    assert.match(conflict.reason, /bertabrakan/i);

    // 3. Prior Work penalty >= 40 levels triggers Too Expensive
    const overworkedSword = { type: 'sword_diamond', count: 1, enchants: { sharpness: 1 }, anvilUses: 6 };
    const fireBook = { type: 'enchanted_book', count: 1, enchants: { fire_aspect: 1 } };
    const tooExpensive = combineAnvilItems(overworkedSword, fireBook);
    assert.equal(tooExpensive.ok, false);
    assert.match(tooExpensive.reason, /Terlalu Mahal/i);

    // 4. Silk Touch / Fortune mining stats & Fire Protection / Thorns armor stats
    assert.equal(getMiningStats({ type: 'pickaxe_iron', count: 1, enchants: { silk_touch: 1 } }).silkTouch, true);
    assert.equal(getMiningStats({ type: 'pickaxe_iron', count: 1, enchants: { fortune: 3 } }).fortuneLevel, 3);

    const fireArmor = {
        chestplate: { type: 'chestplate_iron', count: 1, enchants: { fire_protection: 3, thorns: 2 } }
    };
    assert.ok(computeArmorReduction(fireArmor, 'fire') > computeArmorReduction(fireArmor, 'normal'));
    assert.equal(computeThornsDamage(fireArmor), 12);
});

test('selectOrAssignHotbarSlot jumps to existing visible slot or assigns into active slot', () => {
    const loadout = [...DEFAULT_HOTBAR_LOADOUT];
    // On mobile (5 visible slots: grass, dirt, stone, wood, brick), selecting 'wood' jumps to index 3
    const existing = selectOrAssignHotbarSlot(loadout, 0, 5, 'wood');
    assert.deepEqual(existing, { nextIndex: 3, updated: false });

    // Selecting 'lava' (not in first 5 slots) places 'lava' into active slot 2
    const assigned = selectOrAssignHotbarSlot(loadout, 2, 5, 'lava');
    assert.deepEqual(assigned, { nextIndex: 2, updated: true });
    assert.equal(loadout[2], 'lava');
});

test('server resolveSafePath blocks path traversal and dotfiles', () => {
    assert.equal(resolveSafePath('/../../../../etc/passwd'), null);
    assert.equal(resolveSafePath('/%2e%2e/%2e%2e/etc/hosts'), null);
    assert.equal(resolveSafePath('/.git/config'), null);
    assert.equal(resolveSafePath('/.htaccess'), null);
    assert.equal(resolveSafePath('/.env'), null);
    assert.ok(resolveSafePath('/')?.endsWith(path.join('nizamcraft', 'index.html')));
    assert.ok(resolveSafePath('/src/main.js?v=4')?.endsWith(path.join('src', 'main.js')));
});

test('World starts completely flat without trees, invalidates legacy pre-v2 saves, and renders all 34 block types', async () => {
    // Minimal DOM canvas + localStorage shim so textures.js and world.js load cleanly in Node
    const storageMap = new Map([
        ['nizamcraft-save', JSON.stringify({ width: 64, height: 24, depth: 64, grid: [[0, 'wood']] })],
        ['nizamcraft-player', JSON.stringify({ health: 40 })]
    ]);
    globalThis.document = {
        createElement() {
            return {
                width: 16,
                height: 16,
                getContext() {
                    return {
                        imageSmoothingEnabled: false,
                        fillStyle: '#000',
                        strokeStyle: '#000',
                        lineWidth: 1,
                        fillRect() {},
                        strokeRect() {},
                        clearRect() {}
                    };
                },
                toDataURL() {
                    return 'data:image/png;base64,AA==';
                }
            };
        }
    };
    globalThis.localStorage = {
        getItem(k) { return storageMap.has(k) ? storageMap.get(k) : null; },
        setItem(k, v) { storageMap.set(k, v); },
        removeItem(k) { storageMap.delete(k); }
    };

    const THREE = await import('three');
    const { World, WORLD_SAVE_VERSION } = await import('../src/world/world.js');

    const scene = new THREE.Scene();
    const world = new World(scene);

    // 1. Legacy v1/v2 save was automatically invalidated and cleared
    assert.equal(WORLD_SAVE_VERSION, 3);
    assert.equal(world.width, 96);
    assert.equal(world.depth, 96);
    assert.equal(world.loadedFromSave, false);
    assert.equal(storageMap.has('nizamcraft-player'), false);

    // 2. Surface is flat grass land (z < 22), sandy beach (22..24), and deep sea (z >= 25) with zero trees
    assert.equal(world.blockTypesList.length, 51);
    for (let x = -world.width / 2; x < world.width / 2; x++) {
        for (let z = -world.depth / 2; z < world.depth / 2; z++) {
            assert.equal(world.getBlockAt(x, 0, z), 'obsidian');
            if (z < SEA_BEACH_START_Z) {
                assert.equal(world.getBlockAt(x, 5, z), 'dirt');
                assert.equal(world.getBlockAt(x, 6, z), 'grass');
            } else if (z < SEA_START_Z) {
                assert.equal(world.getBlockAt(x, 5, z), 'sand');
                assert.equal(world.getBlockAt(x, 6, z), 'sand');
            } else {
                assert.equal(world.getBlockAt(x, 2, z), 'sand');
                for (let y = 3; y <= 6; y++) {
                    assert.equal(world.getBlockAt(x, y, z), 'water_source');
                }
            }
            for (let y = 7; y < world.height; y++) {
                assert.equal(world.getBlockAt(x, y, z), null);
            }
        }
    }
    assert.equal(world.grid.includes('wood'), false);
    assert.equal(world.grid.includes('leaf'), false);

    // 3. Saving writes v3 format which reloads cleanly on next boot
    assert.equal(world.save(), true);
    const reloadedScene = new THREE.Scene();
    const reloadedWorld = new World(reloadedScene);
    assert.equal(reloadedWorld.loadedFromSave, true);

    const camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 1000);
    camera.position.set(0, 23, 12);
    camera.lookAt(0, 22, 0);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();

    const projScreenMatrix = new THREE.Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse
    );
    const frustum = new THREE.Frustum().setFromProjectionMatrix(projScreenMatrix);

    // Simulate the initial start-screen WebGLRenderer frustum check when crafted/redstone meshes have count === 0
    for (const type of world.blockTypesList) {
        const mesh = world.instancedMeshMap.get(type);
        assert.ok(mesh, `Missing InstancedMesh for ${type}`);
        assert.equal(mesh.frustumCulled, false, `${type} should disable frustumCulled`);
        frustum.intersectsObject(mesh);
    }

    // Place every single one of the 34 block types in open sky above flat terrain and verify visibility
    let offset = -17;
    for (const type of world.blockTypesList) {
        const bx = offset;
        const by = 22;
        const bz = 0;
        offset += 1;

        assert.equal(world.addBlock(bx, by, bz, type), true, `Failed to place ${type}`);
        const mesh = world.instancedMeshMap.get(type);
        assert.ok(mesh.count > 0, `${type} mesh count remained 0 after placement`);
        assert.ok(mesh.boundingSphere && !mesh.boundingSphere.isEmpty(), `${type} boundingSphere is empty after placement`);

        // Aim camera at the newly placed block and confirm Three.js frustum test also passes
        camera.lookAt(bx, by, bz);
        camera.updateMatrixWorld();
        projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        frustum.setFromProjectionMatrix(projScreenMatrix);
        assert.equal(frustum.intersectsObject(mesh), true, `${type} was frustum-culled after placement`);
    }

    // Verify flat mechanism blocks sit flush on the cell floor [-0.5, < 0] with opaque side materials
    for (const thinType of ['rail', 'powered_rail', 'redstone', 'pressure_plate', 'button', 'lever']) {
        const mesh = world.instancedMeshMap.get(thinType);
        mesh.geometry.computeBoundingBox();
        assert.ok(Math.abs(mesh.geometry.boundingBox.min.y - (-0.5)) < 1e-6, `${thinType} does not sit on cell floor`);
        assert.ok(mesh.geometry.boundingBox.max.y < 0, `${thinType} floats too high in cell`);
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        assert.ok(mats.every(m => m.opacity !== 0), `${thinType} still has invisible opacity=0 side material`);
    }

    // Verify auxMeshMap instances for curved rail, sloped rail, active powered rail, curved powered rail, redstone_on, laser_on, saw_blade, extended piston+head, lever handle, and depressed plate
    assert.equal(world.addBlock(0, 10, 0, 'rail_ne', true), true);
    assert.equal(world.addBlock(2, 10, 0, 'rail_asc_n', true), true);
    assert.equal(world.addBlock(4, 10, 0, 'powered_rail_ns_on', true), true);
    assert.equal(world.addBlock(5, 10, 0, 'powered_rail_ne_on', true), true);
    assert.equal(world.addBlock(6, 10, 0, 'piston_e_extended', true), true);
    assert.equal(world.addBlock(7, 10, 0, 'piston_head_e', true), true);
    assert.equal(world.addBlock(8, 10, 0, 'lever_n_on', true), true);
    assert.equal(world.addBlock(10, 10, 0, 'pressure_plate_pressed', true), true);
    assert.equal(world.addBlock(12, 10, 0, 'redstone_on', true), true);
    assert.equal(world.addBlock(14, 10, 0, 'laser_e_on', true), true);
    assert.equal(world.addBlock(15, 10, 0, 'laser_up_on', true), true);
    assert.equal(world.addBlock(16, 10, 0, 'laser_down_on', true), true);
    assert.equal(world.addBlock(17, 10, 0, 'laser_ne_on', true), true);
    assert.equal(world.addBlock(18, 10, 0, 'laser_up_e_on', true), true);
    assert.equal(world.addBlock(20, 10, 0, 'saw', true), true);

    assert.ok(world.auxMeshMap.get('rail_curve').count >= 1);
    assert.ok(world.auxMeshMap.get('rail_slope').count >= 1);
    assert.ok(world.auxMeshMap.get('powered_rail_on').count >= 1);
    assert.ok(world.auxMeshMap.get('powered_rail_curve_on').count >= 1);
    assert.ok(world.auxMeshMap.get('redstone_on').count >= 1);
    assert.ok(world.auxMeshMap.get('laser_on').count >= 5);
    assert.ok(world.auxMeshMap.get('saw_blade').count >= 1);
    assert.ok(world.auxMeshMap.get('piston_ext_base').count >= 1);
    assert.ok(world.auxMeshMap.get('piston_head_plate').count >= 1);
    assert.ok(world.auxMeshMap.get('piston_head_rod').count >= 1);
    assert.ok(world.auxMeshMap.get('lever_handle_on').count >= 1);
    assert.ok(world.auxMeshMap.get('pressure_plate_depressed').count >= 1);

    const prevSawAngle = world.sawSpinAngle;
    world.updateAnimatedBlocks(0.05);
    assert.ok(world.sawSpinAngle > prevSawAngle);

    // Verify FallingBlock entity falls smoothly without early snapping, stacks cleanly, and migrates chest items
    const { FallingBlock } = await import('../src/entities/fallingBlock.js');
    const notified = [];
    const mockGame = {
        chests: { '-10,12,10': [{ type: 'diamond', count: 3 }] },
        onTopologyChanged(x, y, z) {
            notified.push([x, y, z]);
        }
    };

    // Single block at y = 7.4 above grass at y = 6 must keep falling (not snap early)
    const smoothCheck = new FallingBlock(-11, 7.45, 10, 'stone', scene, world, mockGame);
    assert.equal(smoothCheck.update(0.01), true);
    assert.ok(smoothCheck.y > 7.0 && smoothCheck.y < 7.45);
    smoothCheck.cleanup();

    // 3-block vertical stack (dirt, stone, chest with items) falls onto flat grass (y = 6) at y = 7, 8, 9
    let stack = [
        new FallingBlock(-10, 10, 10, 'dirt', scene, world, mockGame),
        new FallingBlock(-10, 11, 10, 'stone', scene, world, mockGame),
        new FallingBlock(-10, 12, 10, 'chest', scene, world, mockGame, mockGame.chests['-10,12,10'])
    ];
    delete mockGame.chests['-10,12,10'];

    for (let i = 0; i < 120 && stack.length > 0; i++) {
        stack.sort((a, b) => a.y - b.y);
        stack = stack.filter(fb => fb.update(0.05));
    }
    assert.equal(stack.length, 0);
    assert.equal(world.getBlockAt(-10, 7, 10), 'dirt');
    assert.equal(world.getBlockAt(-10, 8, 10), 'stone');
    assert.equal(world.getBlockAt(-10, 9, 10), 'chest');
    assert.deepEqual(mockGame.chests['-10,9,10'], [{ type: 'diamond', count: 3 }]);
    assert.deepEqual(notified, [
        [-10, 7, 10],
        [-10, 8, 10],
        [-10, 9, 10]
    ]);
});

test('parseBlockState handles rail shapes, slopes, powered rails, 6-dir levers and pistons', () => {
    assert.equal(normalizeBlockType('powered_rail_asc_e_on'), 'powered_rail');
    assert.equal(normalizeBlockType('piston_w_extended'), 'piston');
    assert.equal(normalizeBlockType('piston_head_down'), 'piston_head');
    assert.equal(normalizeBlockType('lever_s_on'), 'lever');

    assert.deepEqual(parseBlockState('powered_rail_asc_e_on'), {
        base: 'powered_rail',
        shape: 'asc_e',
        facing: 'up',
        active: true,
        extended: false,
        pressed: false
    });
    assert.deepEqual(parseBlockState('piston_n_extended'), {
        base: 'piston',
        shape: 'ns',
        facing: 'n',
        active: false,
        extended: true,
        pressed: false
    });
    assert.deepEqual(parseBlockState('lever_w_on'), {
        base: 'lever',
        shape: 'ns',
        facing: 'w',
        active: true,
        extended: false,
        pressed: false
    });
});

test('computeRailShape connects straight, curved corners, 45-degree slopes, and keeps powered rails uncurved', () => {
    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const getBlockAt = (x, y, z) => blocks.get(key(x, y, z)) || null;

    blocks.set(key(0, 7, 0), 'rail');
    blocks.set(key(0, 7, -1), 'rail');
    assert.equal(computeRailShape(getBlockAt, 0, 7, 0, true), 'ns');

    blocks.set(key(1, 7, 0), 'rail');
    assert.equal(computeRailShape(getBlockAt, 0, 7, 0, true), 'ne');
    assert.equal(computeRailShape(getBlockAt, 0, 7, 0, false), 'ns');

    blocks.set(key(0, 8, -1), 'rail');
    assert.equal(computeRailShape(getBlockAt, 0, 7, 0, true), 'asc_n');

    blocks.clear();
    blocks.set(key(0, 7, 0), 'rail');
    blocks.set(key(0, 7, 1), 'rail');
    blocks.set(key(-1, 7, 0), 'rail');
    assert.equal(computeRailShape(getBlockAt, 0, 7, 0, true), 'sw');
});

test('stepMinecartOnRail drives curves, slopes, powered rail launch/brake, and wall bounces', () => {
    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const getBlockAt = (x, y, z) => blocks.get(key(x, y, z)) || null;

    // 1. Powered rail with solid stopper launches stationary cart East
    blocks.set(key(-1, 7, 0), 'stone');
    blocks.set(key(0, 7, 0), 'powered_rail_ew_on');
    blocks.set(key(1, 7, 0), 'rail_ew');
    const rail0 = findRailAtCartPos(getBlockAt, 0, 6.56, 0);
    assert.equal(rail0.base, 'powered_rail');
    assert.equal(rail0.shape, 'ew');

    const launched = stepMinecartOnRail({
        x: 0, y: 6.56, z: 0, vx: 0, vz: 0, yaw: 0,
        rail: rail0, isPowered: true, riderInput: null, getBlockAt, dt: 0.04
    });
    assert.ok(launched.vx > 5, `Expected East launch > 5, got ${launched.vx}`);

    // 2. Unpowered powered rail brakes fast-moving cart
    const braked = stepMinecartOnRail({
        x: 0, y: 6.56, z: 0, vx: 6.0, vz: 0, yaw: Math.PI / 2,
        rail: { ...rail0, active: false }, isPowered: false, riderInput: null, getBlockAt, dt: 0.05
    });
    assert.ok(braked.vx < 5.5, `Expected brake < 5.5, got ${braked.vx}`);

    // 3. 90-degree curve ('se') smoothly redirects South -> East with speed preserved
    blocks.clear();
    blocks.set(key(0, 7, 0), 'rail_se');
    blocks.set(key(1, 7, 0), 'rail_ew');
    let state = { x: 0, y: 6.56, z: 0.45, vx: 0, vz: -5.0, yaw: Math.PI };
    for (let i = 0; i < 12; i++) {
        const r = findRailAtCartPos(getBlockAt, state.x, state.y, state.z);
        assert.ok(r, `Lost rail at step ${i}: (${state.x}, ${state.y}, ${state.z})`);
        state = stepMinecartOnRail({ ...state, rail: r, isPowered: false, getBlockAt, dt: 0.025 });
    }
    assert.ok(state.vx > 3.5 && state.x > 0.35, `Cart should turn East, got vx=${state.vx}, x=${state.x}`);

    // 4. Solid buffer block bounces cart back
    blocks.clear();
    blocks.set(key(0, 7, 0), 'rail_ns');
    blocks.set(key(0, 7, -1), 'stone');
    const hitWall = stepMinecartOnRail({
        x: 0, y: 6.56, z: -0.45, vx: 0, vz: -6.0, yaw: Math.PI,
        rail: { x: 0, y: 7, z: 0, base: 'rail', shape: 'ns', active: false },
        isPowered: false, getBlockAt, dt: 0.05
    });
    assert.equal(hitWall.bounced, true);
    assert.ok(hitWall.vz > 0, `Expected rebound +Z, got vz=${hitWall.vz}`);
});

test('redstone evaluator powers direct neighbors, attached blocks, and 8-rail powered chains', () => {
    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const getBlockAt = (x, y, z) => blocks.get(key(x, y, z)) || null;

    // Wall lever on stone pushes piston on opposite side of stone
    blocks.set(key(0, 7, 0), 'stone');
    blocks.set(key(-1, 7, 0), 'lever_w_on');
    blocks.set(key(1, 7, 0), 'piston_e');
    assert.equal(isMechanismPowered(getBlockAt, 1, 7, 0), true);

    blocks.set(key(-1, 7, 0), 'lever_w');
    assert.equal(isMechanismPowered(getBlockAt, 1, 7, 0), false);

    // Powered rail propagation reaches 64 rails, stops at 65th
    blocks.clear();
    for (let x = 0; x <= 65; x++) {
        blocks.set(key(x, 7, 0), 'powered_rail_ew');
    }
    blocks.set(key(0, 7, 1), 'lever_up_on');
    assert.equal(isPoweredRailActive(getBlockAt, 64, 7, 0), true);
    assert.equal(isPoweredRailActive(getBlockAt, 65, 7, 0), false);
});

test('planPistonPush handles 12-block push limit, immovable blocks, crushables, and camera facing', () => {
    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const getBlockAt = (x, y, z) => blocks.get(key(x, y, z)) || null;

    assert.equal(computePistonFacing({ x: 0, y: -0.9, z: -0.1 }), 'up');
    assert.equal(computePistonFacing({ x: 0, y: 0.9, z: -0.1 }), 'down');
    assert.equal(computePistonFacing({ x: -0.95, y: 0, z: 0 }), 'e');

    // 12 blocks succeed
    blocks.set(key(0, 7, 0), 'piston_e');
    for (let i = 1; i <= 12; i++) blocks.set(key(i, 7, 0), 'stone');
    const ok12 = planPistonPush(getBlockAt, 0, 7, 0, 'e', 12);
    assert.equal(ok12.canPush, true);
    assert.equal(ok12.pushCount, 12);

    // 13 blocks exceed limit
    blocks.set(key(13, 7, 0), 'stone');
    const fail13 = planPistonPush(getBlockAt, 0, 7, 0, 'e', 12);
    assert.equal(fail13.canPush, false);
    assert.equal(fail13.reason, 'limit');

    // Obsidian blocks push
    blocks.clear();
    blocks.set(key(0, 7, 0), 'piston_e');
    blocks.set(key(1, 7, 0), 'stone');
    blocks.set(key(2, 7, 0), 'obsidian');
    const failObs = planPistonPush(getBlockAt, 0, 7, 0, 'e', 12);
    assert.equal(failObs.canPush, false);
    assert.equal(failObs.reason, 'immovable');

    // Fragile rail gets marked as crushPos
    blocks.clear();
    blocks.set(key(0, 7, 0), 'piston_e');
    blocks.set(key(1, 7, 0), 'stone');
    blocks.set(key(2, 7, 0), 'rail_ew');
    const crush = planPistonPush(getBlockAt, 0, 7, 0, 'e', 12);
    assert.equal(crush.canPush, true);
    assert.equal(crush.pushCount, 1);
    assert.deepEqual(crush.crushPos, { x: 2, y: 7, z: 0, type: 'rail_ew' });
});

test('minecart stays on open-end rails, launches from button trigger, and completes 360-degree loops', () => {
    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const getBlockAt = (x, y, z) => blocks.get(key(x, y, z)) || null;

    // 1. Open-end straight rail never derails cart
    blocks.set(key(0, 7, 0), 'rail_ew');
    let endState = { x: 0.2, y: 6.56, z: 0, vx: 8.0, vz: 0, yaw: Math.PI / 2 };
    for (let i = 0; i < 15; i++) {
        const r = findRailAtCartPos(getBlockAt, endState.x, endState.y, endState.z);
        assert.ok(r, `Cart derailed off open rail at step ${i}`);
        endState = stepMinecartOnRail({ ...endState, rail: r, isPowered: false, getBlockAt, dt: 0.05 });
    }
    assert.ok(endState.x <= 0.45 && endState.vx === 0);

    // 2. Open-end curved rail never derails cart
    blocks.clear();
    blocks.set(key(0, 7, 0), 'rail_se');
    let curveEnd = { x: 0, y: 6.56, z: 0.4, vx: 0, vz: -7.0, yaw: Math.PI };
    for (let i = 0; i < 15; i++) {
        const r = findRailAtCartPos(getBlockAt, curveEnd.x, curveEnd.y, curveEnd.z);
        assert.ok(r, `Cart derailed off open curved rail at step ${i}`);
        curveEnd = stepMinecartOnRail({ ...curveEnd, rail: r, isPowered: false, getBlockAt, dt: 0.05 });
    }
    assert.ok(findRailAtCartPos(getBlockAt, curveEnd.x, curveEnd.y, curveEnd.z));

    // 3. Button near start rail launches stationary minecart toward continuing track
    blocks.clear();
    blocks.set(key(0, 7, 0), 'rail_ew');
    blocks.set(key(1, 7, 0), 'rail_ew');
    blocks.set(key(0, 7, 1), 'button_up_pressed');
    const launch = computeRailLaunchVelocity(getBlockAt, { x: 0, y: 7, z: 0, base: 'rail', shape: 'ew' }, 0, 1, 8.5);
    assert.equal(launch.vx, 8.5);
    assert.equal(launch.vz, 0);

    // 4. 2x2 closed 360-degree loop runs full orbit without derailing
    blocks.clear();
    blocks.set(key(0, 7, 0), 'rail_se');
    blocks.set(key(1, 7, 0), 'rail_sw');
    blocks.set(key(1, 7, 1), 'rail_nw');
    blocks.set(key(0, 7, 1), 'rail_ne');
    let loopState = { x: 0, y: 6.56, z: 0.4, vx: 0, vz: -10.0, yaw: Math.PI };
    const visited = new Set();
    for (let i = 0; i < 80; i++) {
        const r = findRailAtCartPos(getBlockAt, loopState.x, loopState.y, loopState.z);
        assert.ok(r, `Lost rail on 360 loop at step ${i}`);
        visited.add(`${r.x},${r.z}`);
        loopState = stepMinecartOnRail({ ...loopState, rail: r, isPowered: false, getBlockAt, dt: 0.025 });
    }
    assert.equal(visited.size, 4);

    // 5. Default launch speed and reduced max Minecart speed clamp
    const defaultLaunch = computeRailLaunchVelocity(getBlockAt, { x: 0, y: 7, z: 0, base: 'rail', shape: 'ew' }, 0, 1);
    assert.equal(defaultLaunch.vx, 5.5);
    let fastState = { x: 0, y: 6.56, z: 0, vx: 6.0, vz: 0, yaw: Math.PI / 2 };
    blocks.set(key(0, 7, 0), 'powered_rail_ew_on');
    for (let i = 0; i < 20; i++) {
        fastState = stepMinecartOnRail({
            ...fastState,
            rail: { x: 0, y: 7, z: 0, base: 'powered_rail', shape: 'ew', active: true },
            isPowered: true,
            getBlockAt: null,
            dt: 0.04
        });
    }
    assert.ok(Math.abs(fastState.vx) <= MINECART_MAX_SPEED + 1e-6, `Expected speed capped at ${MINECART_MAX_SPEED}, got ${fastState.vx}`);

    let manualState = { x: 0, y: 6.56, z: 0, vx: 0, vz: 0, yaw: Math.PI / 2 };
    for (let i = 0; i < 30; i++) {
        manualState = stepMinecartOnRail({
            ...manualState,
            rail: { x: 0, y: 7, z: 0, base: 'rail', shape: 'ew', active: false },
            isPowered: false,
            riderInput: { wishX: 1, wishZ: 0 },
            getBlockAt: null,
            dt: 0.04
        });
    }
    assert.ok(manualState.vx > 3.5 && manualState.vx < 5.0, `Expected gentle manual Minecart cruise < 5.0, got ${manualState.vx}`);

    // 6. Manual rail cycling & T-junction curve preservation
    blocks.set(key(-1, 7, 0), 'rail_ew');
    assert.equal(computeRailShape(getBlockAt, 0, 7, 0, true, 'se'), 'se');
    assert.equal(cycleRailShape(getBlockAt, 0, 7, 0, 'se', true), 'ew');
    assert.equal(cycleRailShape(getBlockAt, 0, 7, 0, 'ew', true), 'sw');
    assert.equal(cycleRailShape(getBlockAt, 0, 7, 0, 'sw', true), 'se');
});

test('gravity blocks detach only for sand while structural blocks like obsidian portals stay suspended', () => {
    assert.equal(GRAVITY_BLOCKS.has('sand'), true);
    assert.equal(isGravityBlock('sand'), true, 'Expected sand to be gravity-enabled');

    for (const nonGravity of [
        'obsidian', 'stone', 'cobblestone', 'grass', 'dirt', 'wood', 'planks',
        'end_portal_frame', 'end_portal_frame_on', 'netherrack', 'nether_brick',
        'tnt', 'chest', 'laser_e', 'saw', 'piston_e', 'piston_head_e', 'piston_e_extended',
        'water_source', 'lava_source', 'nether_portal_ew', 'end_portal',
        'rail_ns', 'powered_rail_ew', 'redstone_on', 'lever_up', 'crop'
    ]) {
        assert.equal(isGravityBlock(nonGravity), false, `Expected ${nonGravity} not to fall`);
    }

    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const getBlockAt = (x, y, z) => blocks.get(key(x, y, z)) || null;

    // Standing 4x5 Obsidian Nether Portal frame (top lintel hovers over air at y=11)
    for (const px of [10, 11]) {
        blocks.set(key(px, 7, 0), 'obsidian');
        blocks.set(key(px, 11, 0), 'obsidian');
    }
    for (let py = 8; py <= 10; py++) {
        blocks.set(key(9, py, 0), 'obsidian');
        blocks.set(key(12, py, 0), 'obsidian');
    }
    assert.equal(shouldBlockFall(getBlockAt, 10, 11, 0), false);
    assert.deepEqual(collectUnsupportedGravityBlocks(getBlockAt, 10, 7, 0, 2, 23), []);

    // Stacked sand column above stone falls once bottom stone support is removed
    blocks.set(key(0, 6, 0), 'stone');
    blocks.set(key(0, 7, 0), 'sand');
    blocks.set(key(0, 8, 0), 'sand');
    blocks.set(key(0, 9, 0), 'obsidian'); // Structural obsidian above sand must stay suspended
    assert.equal(shouldBlockFall(getBlockAt, 0, 7, 0), false);
    assert.deepEqual(collectUnsupportedGravityBlocks(getBlockAt, 0, 6, 0, 1, 23), []);

    blocks.delete(key(0, 6, 0));
    assert.equal(shouldBlockFall(getBlockAt, 0, 7, 0), true);
    const falling = collectUnsupportedGravityBlocks(getBlockAt, 0, 6, 0, 1, 23);
    assert.deepEqual(
        falling.map(b => [b.x, b.y, b.z, b.type]),
        [
            [0, 7, 0, 'sand'],
            [0, 8, 0, 'sand']
        ]
    );
});

test('rollercoaster rails align to look direction, curve powered rails, propagate power, and bank turns', () => {
    assert.equal(computeInitialRailShape({ x: 0.9, y: 0, z: 0.2 }), 'ew');
    assert.equal(computeInitialRailShape({ x: 0.1, y: 0, z: -0.9 }), 'ns');

    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const getBlockAt = (x, y, z) => blocks.get(key(x, y, z)) || null;

    // Curved powered rail loop with lever at start propagates around curves
    blocks.set(key(0, 7, 0), 'powered_rail_se');
    blocks.set(key(1, 7, 0), 'powered_rail_sw');
    blocks.set(key(1, 7, 1), 'powered_rail_nw');
    blocks.set(key(0, 7, 1), 'powered_rail_ne');
    blocks.set(key(0, 7, -1), 'lever_up_on');
    assert.equal(isPoweredRailActive(getBlockAt, 1, 7, 1), true);

    // Powered curved rail boosts and banks the minecart cleanly
    const boosted = stepMinecartOnRail({
        x: 0.1, y: 6.56, z: 0.4, vx: 0, vz: -6.0, yaw: Math.PI,
        rail: { x: 0, y: 7, z: 0, base: 'powered_rail', shape: 'se', active: true },
        isPowered: true, getBlockAt, dt: 0.04
    });
    assert.ok(Math.hypot(boosted.vx, boosted.vz) > 6.1);
    assert.notEqual(boosted.bank, 0);

    // Unpowered curved powered rail applies braking
    const braked = stepMinecartOnRail({
        x: 0.1, y: 6.56, z: 0.4, vx: 0, vz: -6.0, yaw: Math.PI,
        rail: { x: 0, y: 7, z: 0, base: 'powered_rail', shape: 'se', active: false },
        isPowered: false, getBlockAt, dt: 0.05
    });
    assert.ok(Math.hypot(braked.vx, braked.vz) < 5.5);
});

test('redstone circuits power laser blocks across up to 15 hops and laser beams stop on solid blocks', () => {
    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const getBlockAt = (x, y, z) => blocks.get(key(x, y, z)) || null;

    blocks.set(key(0, 7, 0), 'lever_up_on');
    for (let x = 1; x <= 6; x++) {
        blocks.set(key(x, 7 + (x >= 4 ? 1 : 0), 0), 'redstone');
    }
    blocks.set(key(7, 8, 0), 'laser_e');

    assert.equal(isRedstoneWireActive(getBlockAt, 6, 8, 0), true);
    assert.equal(isMechanismPowered(getBlockAt, 7, 8, 0), true);

    // Turning off lever shuts down wire and laser
    blocks.set(key(0, 7, 0), 'lever_up');
    assert.equal(isRedstoneWireActive(getBlockAt, 6, 8, 0), false);
    assert.equal(isMechanismPowered(getBlockAt, 7, 8, 0), false);

    // Laser beam extends through open air/passable blocks and stops at solid block
    blocks.clear();
    blocks.set(key(0, 7, 0), 'laser_e_on');
    blocks.set(key(2, 7, 0), 'rail_ew');
    blocks.set(key(4, 7, 0), 'stone');
    const beam = computeLaserBeam(getBlockAt, 0, 7, 0, 'e', 20);
    assert.equal(beam.length, 3);
    assert.deepEqual(beam.hitBlock, { x: 4, y: 7, z: 0, type: 'stone' });
    assert.equal(isEntityInLaserBeam(2, 6.6, 0, 0.3, 1.8, beam), true);
    assert.equal(isEntityInLaserBeam(5, 6.6, 0, 0.3, 1.8, beam), false);
});

test('spinning saw detects entity contact on top and sides', () => {
    const blocks = new Map([['3,7,3', 'saw']]);
    const getBlockAt = (x, y, z) => blocks.get(`${x},${y},${z}`) || null;

    assert.equal(isEntityTouchingSaw(getBlockAt, 3, 7.5, 3, 0.3, 1.8), true);
    assert.equal(isEntityTouchingSaw(getBlockAt, 3.6, 7.0, 3, 0.3, 1.8), true);
    assert.equal(isEntityTouchingSaw(getBlockAt, 5, 7.5, 3, 0.3, 1.8), false);
});

test('omnidirectional lasers aim up, down, and diagonally and block on airtight diagonal corners', () => {
    assert.equal(computeLaserFacing({ x: 0, y: -0.95, z: 0 }), 'up');
    assert.equal(computeLaserFacing({ x: 0, y: 0.95, z: 0 }), 'down');
    assert.equal(computeLaserFacing({ x: -0.7, y: 0, z: 0.7 }), 'ne');
    assert.equal(computeLaserFacing({ x: -0.7, y: -0.7, z: 0 }), 'up_e');
    assert.equal(computeLaserFacing({ x: 0, y: 0.7, z: -0.7 }), 'down_s');

    assert.equal(parseBlockState('laser_up_e_on').facing, 'up_e');
    assert.equal(parseBlockState('laser_down_n').facing, 'down_n');
    assert.equal(parseBlockState('laser_ne_on').facing, 'ne');

    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const getBlockAt = (x, y, z) => blocks.get(key(x, y, z)) || null;

    // Vertical up & down beams
    blocks.set(key(0, 7, 0), 'laser_up_on');
    blocks.set(key(0, 11, 0), 'stone');
    const upBeam = computeLaserBeam(getBlockAt, 0, 7, 0, 'up', 20);
    assert.equal(upBeam.length, 3);
    assert.deepEqual(upBeam.hitBlock, { x: 0, y: 11, z: 0, type: 'stone' });

    blocks.set(key(2, 10, 0), 'laser_down_on');
    blocks.set(key(2, 6, 0), 'grass');
    const downBeam = computeLaserBeam(getBlockAt, 2, 10, 0, 'down', 20);
    assert.equal(downBeam.length, 3);
    assert.deepEqual(downBeam.hitBlock, { x: 2, y: 6, z: 0, type: 'grass' });

    // Upward diagonal beam (up_e) hits diagonal entity & stops on solid block
    blocks.clear();
    blocks.set(key(0, 7, 0), 'laser_up_e_on');
    blocks.set(key(3, 10, 0), 'stone');
    const diagBeam = computeLaserBeam(getBlockAt, 0, 7, 0, 'up_e', 20);
    assert.equal(diagBeam.length, 2);
    assert.ok(Math.abs(diagBeam.worldLength - 2 * Math.SQRT2) < 1e-6);
    assert.equal(isEntityInLaserBeam(2, 8.6, 0, 0.3, 1.8, diagBeam), true);
    assert.equal(isEntityInLaserBeam(2, 6.5, 0, 0.3, 1.8, diagBeam), false);
    assert.equal(isEntityInLaserBeam(4, 10.6, 0, 0.3, 1.8, diagBeam), false);

    // Horizontal diagonal (ne) cannot pass through airtight corner walls
    blocks.clear();
    blocks.set(key(0, 7, 0), 'laser_ne_on');
    blocks.set(key(1, 7, 0), 'stone');
    blocks.set(key(0, 7, -1), 'stone');
    const blockedCorner = computeLaserBeam(getBlockAt, 0, 7, 0, 'ne', 20);
    assert.equal(blockedCorner.length, 0);
    assert.ok(blockedCorner.hitBlock);
});

test('TrainEater and SeaEater bosses are hostile, instantiate cleanly, and update in land and sea zones', async () => {
    assert.equal(HOSTILE_MOBS.has('traineater'), true);
    assert.equal(HOSTILE_MOBS.has('seaeater'), true);

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { TrainEater, SeaEater } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    const mockGame = { player: null, mobs: [], particles: [] };

    const trainEater = new TrainEater(0, 7, -10, scene, world, mockGame);
    const seaEater = new SeaEater(0, 2.6, 36, scene, world, mockGame);
    mockGame.mobs.push(trainEater, seaEater);

    for (let i = 0; i < 10; i++) {
        trainEater.update(0.05);
        seaEater.update(0.05);
    }

    assert.equal(trainEater.hp, 600);
    assert.equal(seaEater.hp, 650);
    assert.equal(trainEater.tailSegments.length, 4);
    assert.ok(trainEater.lureFigure);
    assert.ok(trainEater.jawGroup);
    assert.equal(seaEater.tailSegments.length, 2);
    assert.ok(seaEater.leftLimb);
    assert.ok(seaEater.rightLimb);
    assert.equal(seaEater.gravity, 0);

    trainEater.cleanupMesh();
    seaEater.cleanupMesh();
});

test('Charles, InfectedOcean, InfectedSky, JJ, Mikey, RedSun, LunarMoon, and CursedThomas register factions, eggs, and update cleanly', async () => {
    const newHostiles = ['charles', 'infectedocean', 'infectedsky', 'redsun', 'lunarmoon', 'cursedthomas'];
    for (const id of newHostiles) {
        assert.equal(HOSTILE_MOBS.has(id), true, `Expected ${id} in HOSTILE_MOBS`);
    }
    assert.equal(HOSTILE_MOBS.has('jj'), false);
    assert.equal(HOSTILE_MOBS.has('mikey'), false);

    const expectedEggs = [
        'spawn_charles',
        'spawn_infectedocean',
        'spawn_infectedsky',
        'spawn_jj',
        'spawn_mikey',
        'spawn_redsun',
        'spawn_lunarmoon',
        'spawn_cursedthomas'
    ];
    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    for (const eggType of expectedEggs) {
        assert.ok(hotbarByType.has(eggType), `Expected ${eggType} in HOTBAR_ITEMS`);
        assert.ok(ITEM_CATALOG[eggType], `Expected ${eggType} in ITEM_CATALOG`);
    }
    assert.equal(ITEM_CATALOG.spawn_jj.color, '#ef4444');
    assert.equal(ITEM_CATALOG.spawn_mikey.color, '#22c55e');
    assert.ok(textures.jjTorsoFront);
    assert.ok(textures.mikeyBelly);
    assert.ok(textures.mikeyShell);

    const keys = HOTBAR_ITEMS.map(item => item.key.toLowerCase());
    assert.equal(new Set(keys).size, keys.length, 'Expected unique hotbar shortcut keys');

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const {
        Charles, InfectedOcean, InfectedSky,
        JJ, Mikey, RedSun, LunarMoon, CursedThomas, Arrow
    } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    const mockGame = { player: null, mobs: [], particles: [], arrows: [] };

    const charles = new Charles(0, 7, -12, scene, world, mockGame);
    const infectedOcean = new InfectedOcean(0, 2.6, 36, scene, world, mockGame);
    const infectedSky = new InfectedSky(-10, 14, -10, scene, world, mockGame);
    const jj = new JJ(2, 7, 2, scene, world, mockGame);
    const mikey = new Mikey(-2, 7, 2, scene, world, mockGame);
    const redSun = new RedSun(14, 15, -14, scene, world, mockGame);
    const lunarMoon = new LunarMoon(-14, 15, 14, scene, world, mockGame);
    const cursedThomas = new CursedThomas(10, 7, -10, scene, world, mockGame);

    const roster = [charles, infectedOcean, infectedSky, jj, mikey, redSun, lunarMoon, cursedThomas];
    mockGame.mobs.push(...roster);

    for (let i = 0; i < 10; i++) {
        for (const mob of roster) {
            mob.update(0.05);
        }
    }

    assert.equal(charles.spiderLegs.length, 8);
    assert.ok(charles.jawGroup);
    assert.equal(infectedOcean.tentacles.length, 6);
    assert.ok(infectedOcean.jawGroup);
    assert.equal(infectedOcean.gravity, 0);
    assert.equal(infectedSky.tendrils.length, 8);
    assert.equal(infectedSky.gravity, 0);
    assert.equal(jj.isFriendly, true);
    assert.equal(mikey.isFriendly, true);
    assert.ok(jj.swordGroup);
    assert.ok(mikey.swordGroup);
    assert.ok(redSun.coronaGroup);
    assert.equal(redSun.gravity, 0);
    assert.equal(lunarMoon.orbitRocks.length, 6);
    assert.equal(lunarMoon.gravity, 0);
    assert.equal(cursedThomas.spiderLegs.length, 6);
    assert.ok(cursedThomas.abdomen);
    assert.ok(cursedThomas.neckGroup);

    // Exercise active simulation: JJ & Mikey help fight hostile mobs like Iron Golem,
    // never hurt player or friends, and ignore player-fired shots
    let playerHitCount = 0;
    mockGame.player = {
        position: new THREE.Vector3(0, 7, 0),
        velocity: new THREE.Vector3(),
        width: 0.6,
        height: 1.8,
        takeDamage() { playerHitCount++; }
    };
    const nearbyEnemy = new Charles(2.6, 7, 2.2, scene, world, mockGame);
    mockGame.mobs.push(nearbyEnemy);
    const prevEnemyHp = nearbyEnemy.hp;
    const prevJjHp = jj.hp;
    const prevMikeyHp = mikey.hp;

    for (let i = 0; i < 12; i++) {
        jj.update(0.08);
        mikey.update(0.08);
        infectedSky.update(0.08);
        redSun.update(0.08);
        lunarMoon.update(0.08);
    }
    assert.ok(nearbyEnemy.hp < prevEnemyHp, 'Expected JJ & Mikey to damage nearby hostile mob');
    assert.equal(playerHitCount, 0, 'Expected JJ & Mikey never to damage player');
    assert.equal(jj.hp, prevJjHp, 'Expected JJ not to be hurt by Mikey');
    assert.equal(mikey.hp, prevMikeyHp, 'Expected Mikey not to be hurt by JJ');

    const friendlyArrow = new Arrow(
        new THREE.Vector3(jj.position.x, jj.position.y + 0.9, jj.position.z - 0.5),
        new THREE.Vector3(jj.position.x, jj.position.y + 0.9, jj.position.z + 1.5),
        scene, world, mockGame, 'player', getBowStats(null)
    );
    for (let i = 0; i < 6; i++) {
        friendlyArrow.update(0.05);
    }
    friendlyArrow.destroy();
    assert.equal(jj.hp, prevJjHp, 'Expected player shot not to hurt JJ');
    assert.equal(mikey.hp, prevMikeyHp, 'Expected player shot not to hurt Mikey');

    for (const arrow of mockGame.arrows) {
        arrow.update(0.05);
        arrow.destroy();
    }

    nearbyEnemy.cleanupMesh();
    for (const mob of roster) {
        mob.cleanupMesh();
    }
});

test('BananaKid, Carrie, Buu, Cookie, and Penduduk support mini scaling and defender combat AI', async () => {
    const peacefulIds = ['bananakid', 'carrie', 'buu', 'cookie', 'penduduk'];
    for (const id of peacefulIds) {
        assert.equal(HOSTILE_MOBS.has(id), false, `Expected ${id} NOT to be in HOSTILE_MOBS`);
    }

    const expectedEggs = [
        'spawn_bananakid',
        'spawn_carrie',
        'spawn_buu',
        'spawn_cookie',
        'spawn_penduduk'
    ];
    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    for (const eggType of expectedEggs) {
        assert.ok(hotbarByType.has(eggType), `Expected ${eggType} in HOTBAR_ITEMS`);
        assert.ok(ITEM_CATALOG[eggType], `Expected ${eggType} in ITEM_CATALOG`);
    }

    for (const texKey of [
        'bananaBody',
        'bananaLegFront',
        'carrieScarf',
        'buuHairSide',
        'buuTorsoFront',
        'cookieTorsoFront',
        'cookieLimb',
        'villagerSkin',
        'villagerRobe'
    ]) {
        assert.ok(textures[texKey], `Expected textures.${texKey} to exist`);
    }

    const keys = HOTBAR_ITEMS.map(item => item.key.toLowerCase());
    assert.equal(new Set(keys).size, keys.length, 'Expected unique hotbar shortcut keys');
    for (const eggType of expectedEggs) {
        const item = hotbarByType.get(eggType);
        assert.equal(/[<>&]/.test(item.key), false, `Expected HTML-safe key for ${item.type}`);
    }

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const {
        BananaKid, Carrie, Buu, Cookie, Penduduk, Charles, Arrow
    } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    let playerHitCount = 0;
    const mockGame = {
        player: {
            position: new THREE.Vector3(0, 7, 0),
            velocity: new THREE.Vector3(),
            width: 0.6,
            height: 1.8,
            takeDamage() { playerHitCount++; }
        },
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };

    const bananakid = new BananaKid(2, 7, 2, scene, world, mockGame);
    const carrie = new Carrie(-2, 7, 2, scene, world, mockGame);
    const buu = new Buu(3, 7, -2, scene, world, mockGame);
    const cookie = new Cookie(-3, 7, -2, scene, world, mockGame);
    const penduduk = new Penduduk(4, 7, 0, scene, world, mockGame);
    const nearbyEnemy = new Charles(2.6, 7, 2.2, scene, world, mockGame);
    const prevEnemyHp = nearbyEnemy.hp;

    const friends = [bananakid, carrie, buu, cookie, penduduk];
    mockGame.mobs.push(...friends, nearbyEnemy);

    assert.ok(buu.flowerGroup, 'Expected Buu to hold a red poppy flower');
    assert.ok(penduduk.foldedArms, 'Expected Penduduk to have folded crossed arms');
    assert.equal(penduduk.followPlayer, false, 'Expected Penduduk to wander calmly rather than follow player');
    assert.equal(penduduk.combatStyle, 'none', 'Expected Penduduk to stay non-combatant');

    // Carrie & Cookie use mini scale like their original proportions
    assert.equal(carrie.modelScale, 0.55);
    assert.equal(carrie.mesh.scale.y, 0.55);
    assert.ok(carrie.height < 1.1, 'Expected mini Carrie height < 1.1');
    assert.equal(cookie.modelScale, 0.52);
    assert.equal(cookie.mesh.scale.y, 0.52);
    assert.ok(cookie.height < 1.0, 'Expected mini Cookie height < 1.0');

    // Combat styles match Iron Golem (melee) & Snow Golem (ranged)
    assert.equal(bananakid.combatStyle, 'melee');
    assert.equal(buu.combatStyle, 'melee');
    assert.equal(carrie.combatStyle, 'ranged');
    assert.equal(cookie.combatStyle, 'ranged');

    for (const friend of friends) {
        assert.equal(friend.isFriendly, true, `Expected ${friend.type} to have isFriendly = true`);
    }

    for (let i = 0; i < 18; i++) {
        for (const friend of friends) {
            friend.update(0.08);
        }
        for (let j = mockGame.arrows.length - 1; j >= 0; j--) {
            if (!mockGame.arrows[j].update(0.08)) {
                mockGame.arrows.splice(j, 1);
            }
        }
    }

    assert.ok(nearbyEnemy.hp < prevEnemyHp, 'Expected Maizen defenders to damage nearby hostile mob');
    assert.equal(playerHitCount, 0, 'Expected friendly characters never to damage player');

    // Verify Penduduk alone stays completely passive
    const calmGame = {
        player: mockGame.player,
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };
    const soloPenduduk = new Penduduk(0, 7, 0, scene, world, calmGame);
    const soloHostile = new Charles(1.5, 7, 0, scene, world, calmGame);
    calmGame.mobs.push(soloPenduduk, soloHostile);
    const soloHostileHp = soloHostile.hp;
    for (let i = 0; i < 10; i++) {
        soloPenduduk.update(0.08);
    }
    assert.equal(soloHostile.hp, soloHostileHp, 'Expected Penduduk never to attack mobs');
    soloPenduduk.cleanupMesh();
    soloHostile.cleanupMesh();

    for (const friend of friends) {
        const prevHp = friend.hp;
        const arrow = new Arrow(
            new THREE.Vector3(friend.position.x, friend.position.y + 0.4, friend.position.z - 0.5),
            new THREE.Vector3(friend.position.x, friend.position.y + 0.4, friend.position.z + 1.5),
            scene, world, mockGame, 'player', { damage: 25 }
        );
        for (let i = 0; i < 6; i++) {
            arrow.update(0.05);
        }
        arrow.destroy();
        assert.equal(friend.hp, prevHp, `Expected player shot not to hurt ${friend.type}`);
    }

    for (const shot of mockGame.arrows) {
        shot.destroy();
    }
    nearbyEnemy.cleanupMesh();
    for (const friend of friends) {
        friend.cleanupMesh();
    }
});

test('Senapan Nuklir deals massive AoE nuclear damage to hostiles without hurting player or allies', async () => {
    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    assert.equal(ITEM_CATALOG.bow.name, 'Senapan Nuklir');
    assert.equal(ITEM_CATALOG.bow.icon, 'radiation');

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { Zombie, JJ, Carrie, Penduduk, Arrow } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    let playerHitCount = 0;
    const mockGame = {
        player: {
            position: new THREE.Vector3(0, 7, 0),
            velocity: new THREE.Vector3(),
            width: 0.6,
            height: 1.8,
            takeDamage() { playerHitCount++; },
            heal() {}
        },
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };

    const z1 = new Zombie(0, 7, 4, scene, world, mockGame);
    const z2 = new Zombie(2.5, 7, 4, scene, world, mockGame);
    const allyJJ = new JJ(-1.5, 7, 4, scene, world, mockGame);
    const allyCarrie = new Carrie(1.2, 7, 4, scene, world, mockGame);
    const villager = new Penduduk(0.5, 7, 5, scene, world, mockGame);

    mockGame.mobs.push(z1, z2, allyJJ, allyCarrie, villager);

    const prevZ1 = z1.hp;
    const prevZ2 = z2.hp;
    const prevJJ = allyJJ.hp;
    const prevCarrie = allyCarrie.hp;
    const prevVillager = villager.hp;

    const nukeShot = new Arrow(
        new THREE.Vector3(0, 7.9, 2),
        new THREE.Vector3(0, 7.9, 5),
        scene, world, mockGame, 'player', getBowStats(null)
    );
    assert.equal(nukeShot.isNuclear, true);

    for (let i = 0; i < 12; i++) {
        if (!nukeShot.update(0.05)) break;
    }

    assert.ok(z1.hp < prevZ1, 'Expected direct hostile target to take nuclear damage');
    assert.ok(z2.hp < prevZ2, 'Expected nearby hostile mob to take nuclear blast AoE damage');
    assert.equal(allyJJ.hp, prevJJ, 'Expected Senapan Nuklir never to hurt JJ');
    assert.equal(allyCarrie.hp, prevCarrie, 'Expected Senapan Nuklir never to hurt Carrie');
    assert.equal(villager.hp, prevVillager, 'Expected Senapan Nuklir never to hurt Penduduk');
    assert.equal(playerHitCount, 0, 'Expected Senapan Nuklir never to hurt player');

    for (const mob of [...mockGame.mobs]) {
        mob.cleanupMesh();
    }
    for (const p of mockGame.particles) {
        scene.remove(p.mesh);
        p.material?.dispose();
    }
});

test('Character roster switch helpers default all 39 characters to OFF and filter spawns safely', () => {
    assert.equal(CHARACTER_ROSTER.length, 39);
    const rosterTypes = CHARACTER_ROSTER.map(c => c.type);
    assert.equal(new Set(rosterTypes).size, 39, 'Expected 39 unique character types in CHARACTER_ROSTER');

    for (const id of ['bananakid', 'carrie', 'buu', 'cookie', 'penduduk', 'steve', 'alex', 'pikachu', 'megatron', 'sandworm', 'optimus', 'bloop', 'whaleeater', 'enderman', 'blaze', 'enderdragon', 'sirenhead', 'househead']) {
        assert.ok(rosterTypes.includes(id), `Expected ${id} in CHARACTER_ROSTER`);
    }

    const defaults = createDefaultCharacterSettings();
    assert.equal(countEnabledCharacters(defaults), 0, 'Expected all characters OFF by default');
    for (const id of rosterTypes) {
        assert.equal(defaults[id], false);
    }
    assert.deepEqual(getEligibleSpawnTypes(defaults, []), []);

    const normalized = normalizeCharacterSettings({
        bananakid: true,
        penduduk: 1,
        unknown_mob: true
    });
    assert.equal(normalized.bananakid, true);
    assert.equal(normalized.penduduk, true);
    assert.equal(normalized.jj, false);
    assert.equal('unknown_mob' in normalized, false);
    assert.equal(countEnabledCharacters(normalized), 2);

    const eligibleBefore = getEligibleSpawnTypes(normalized, ['bananakid']);
    assert.equal(eligibleBefore.includes('bananakid'), false, 'Unique enabled character already alive should not respawn');
    assert.equal(eligibleBefore.includes('penduduk'), true, 'Non-unique enabled character can still spawn');

    const allOn = setAllCharactersEnabled(defaults, true);
    assert.equal(countEnabledCharacters(allOn), 39);
    const allOff = setAllCharactersEnabled(allOn, false);
    assert.equal(countEnabledCharacters(allOff), 0);
});

test('Steve, Alex, Sandworm, and Optimus register factions, textures, eggs, and combat AI cleanly', async () => {
    assert.equal(HOSTILE_MOBS.has('sandworm'), true);
    for (const friendlyId of ['steve', 'alex', 'optimus']) {
        assert.equal(HOSTILE_MOBS.has(friendlyId), false, `Expected ${friendlyId} NOT in HOSTILE_MOBS`);
    }

    const expectedEggs = ['spawn_steve', 'spawn_alex', 'spawn_sandworm', 'spawn_optimus'];
    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    for (const eggType of expectedEggs) {
        assert.ok(hotbarByType.has(eggType), `Expected ${eggType} in HOTBAR_ITEMS`);
        assert.ok(ITEM_CATALOG[eggType], `Expected ${eggType} in ITEM_CATALOG`);
        assert.equal(/[<>&]/.test(hotbarByType.get(eggType).key), false);
    }
    const keys = HOTBAR_ITEMS.map(item => item.key.toLowerCase());
    assert.equal(new Set(keys).size, keys.length, 'Expected unique hotbar shortcut keys');

    for (const texKey of [
        'steveHairSide',
        'steveTorsoFront',
        'alexHairSide',
        'alexTorsoFront',
        'sandwormSkin',
        'sandwormMaw',
        'optimusChest',
        'optimusGrill'
    ]) {
        assert.ok(textures[texKey], `Expected textures.${texKey} to exist`);
    }

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { Steve, Alex, Sandworm, Optimus, Arrow } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    let playerHitCount = 0;
    const mockGame = {
        player: {
            position: new THREE.Vector3(0, 7, 0),
            velocity: new THREE.Vector3(),
            width: 0.6,
            height: 1.8,
            takeDamage() { playerHitCount++; }
        },
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };

    const steve = new Steve(1, 7, 1, scene, world, mockGame);
    const alex = new Alex(-1, 7, 1, scene, world, mockGame);
    const optimus = new Optimus(0, 7, 2.2, scene, world, mockGame);
    const sandworm = new Sandworm(0.5, 7, 2.6, scene, world, mockGame);
    mockGame.mobs.push(steve, alex, optimus, sandworm);

    assert.equal(sandworm.wormSegments.length, 5);
    assert.ok(sandworm.mawGroup);
    assert.ok(optimus.blasterGroup);
    assert.ok(optimus.height > 2.5);
    assert.equal(steve.isFriendly, true);
    assert.equal(alex.isFriendly, true);
    assert.equal(optimus.isFriendly, true);

    const prevWormHp = sandworm.hp;
    const prevSteveHp = steve.hp;
    const prevAlexHp = alex.hp;
    const prevOptimusHp = optimus.hp;

    for (let i = 0; i < 14; i++) {
        steve.update(0.08);
        alex.update(0.08);
        optimus.update(0.08);
    }

    assert.ok(sandworm.hp < prevWormHp, 'Expected Steve, Alex, and Optimus to damage hostile Sandworm');
    assert.equal(playerHitCount, 0, 'Expected friendly characters never to damage player');

    for (let i = 0; i < 6; i++) {
        sandworm.update(0.08);
    }
    assert.ok(playerHitCount > 0, 'Expected hostile Sandworm boss to attack nearby player');

    for (const friend of [steve, alex, optimus]) {
        const beforeHp = friend.hp;
        const shot = new Arrow(
            new THREE.Vector3(friend.position.x, friend.position.y + 0.9, friend.position.z - 0.5),
            new THREE.Vector3(friend.position.x, friend.position.y + 0.9, friend.position.z + 1.5),
            scene, world, mockGame, 'player', getBowStats(null)
        );
        for (let i = 0; i < 6; i++) {
            shot.update(0.05);
        }
        shot.destroy();
        assert.equal(friend.hp, beforeHp, `Expected Senapan Nuklir never to hurt ${friend.type}`);
    }
    assert.ok(prevSteveHp > 0 && prevAlexHp > 0 && prevOptimusHp > 0);

    for (const m of mockGame.mobs) m.cleanupMesh();
    for (const p of mockGame.particles) {
        scene.remove(p.mesh);
        p.material?.dispose();
    }
});

test('Game Mode selector & Minecraft One Block Survival helpers isolate saves and progress phases', async () => {
    assert.deepEqual(Object.values(GAME_MODES), ['openworld', 'skyblock', 'survival']);
    assert.equal(GAME_MODES.FREEPLAY, undefined);
    const openKeys = getModeStorageKeys(GAME_MODES.OPENWORLD);
    const survKeys = getModeStorageKeys(GAME_MODES.SURVIVAL);
    assert.equal(openKeys.world, 'nizamcraft-save-openworld');
    assert.equal(getModeStorageKeys('freeplay').world, 'nizamcraft-save-openworld');
    assert.equal(survKeys.world, 'nizamcraft-save-survival');
    assert.notEqual(openKeys.player, survKeys.player);
    assert.notEqual(openKeys.chests, survKeys.chests);

    assert.equal(ONE_BLOCK_PHASES.length, 5);
    assert.equal(getOneBlockPhase(0).name, 'Dataran');
    assert.equal(getOneBlockPhase(0).nextThreshold, 15);
    assert.equal(getOneBlockPhase(15).name, 'Tambang Batu');
    assert.equal(getOneBlockPhase(35).name, 'Gua Mulia');
    assert.equal(getOneBlockPhase(60).name, 'Nether & Magma');
    assert.equal(getOneBlockPhase(90).name, 'End & Master');
    assert.equal(getOneBlockPhase(90).nextThreshold, null);

    const THREE = await import('three');
    const { World, BLOCK_TYPES } = await import('../src/world/world.js');

    for (const count of [0, 15, 35, 60, 90]) {
        for (const r of [0, 0.25, 0.5, 0.75, 0.99]) {
            const rolled = rollOneBlockType(count, () => r);
            assert.ok(BLOCK_TYPES[rolled], `Expected valid BLOCK_TYPES entry for rolled One Block ${rolled}`);
        }
    }

    assert.equal(rollOneBlockBonusItem(0), null);
    assert.equal(rollOneBlockBonusItem(7), null);
    const bonus12 = rollOneBlockBonusItem(12, () => 0);
    assert.ok(bonus12 && bonus12.type && bonus12.count > 0);

    const storage = new Map();
    const prevLS = globalThis.localStorage;
    globalThis.localStorage = {
        getItem: (k) => storage.has(k) ? storage.get(k) : null,
        setItem: (k, v) => storage.set(k, String(v)),
        removeItem: (k) => storage.delete(k)
    };

    try {
        const scene = new THREE.Scene();
        const world = new World(scene);
        world.generateOpenWorld(4242);
        world.save(openKeys.world);

        world.generateOneBlockTerrain('grass');
        assert.equal(world.getBlockAt(ONE_BLOCK_POS.x, ONE_BLOCK_POS.y, ONE_BLOCK_POS.z), 'grass');
        assert.equal(world.getBlockAt(1, 6, 0), null);
        assert.equal(world.getBlockAt(0, 5, 0), null);
        assert.equal(world.getBlockAt(0, 6, 1), null);
        world.save(survKeys.world);

        // Reloading Open World must restore infinite terrain untouched by Survival One Block save
        assert.equal(world.load(openKeys.world), true);
        assert.equal(world.isInfinite, true);
        assert.equal(world.getBlockAt(1, 6, 0), 'grass');
        assert.equal(world.getBlockAt(0, 0, 0), 'bedrock');

        // Reloading Survival returns strictly the One Block
        assert.equal(world.load(survKeys.world), true);
        assert.equal(world.getBlockAt(ONE_BLOCK_POS.x, ONE_BLOCK_POS.y, ONE_BLOCK_POS.z), 'grass');
        assert.equal(world.getBlockAt(1, 6, 0), null);
    } finally {
        globalThis.localStorage = prevLS;
    }
});

test('Bloop character registers as hostile deep-sea boss with mesh and combat AI', async () => {
    assert.equal(HOSTILE_MOBS.has('bloop'), true);
    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    assert.ok(hotbarByType.has('spawn_bloop'));
    assert.ok(ITEM_CATALOG.spawn_bloop);
    assert.ok(textures.bloopSkin);
    assert.ok(textures.bloopMaw);

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { Bloop, Optimus } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    let playerHitCount = 0;
    const mockGame = {
        player: {
            position: new THREE.Vector3(0, 7, 0),
            velocity: new THREE.Vector3(),
            width: 0.6,
            height: 1.8,
            takeDamage() { playerHitCount++; }
        },
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };

    const bloop = new Bloop(0, 7, 2.5, scene, world, mockGame);
    const optimus = new Optimus(0, 7, 0.8, scene, world, mockGame);
    mockGame.mobs.push(bloop, optimus);

    assert.ok(bloop.mawGroup);
    assert.ok(bloop.leftFin && bloop.rightFin);
    assert.equal(bloop.tailSegments.length, 3);

    const prevBloopHp = bloop.hp;
    for (let i = 0; i < 14; i++) {
        optimus.update(0.08);
    }
    assert.ok(bloop.hp < prevBloopHp, 'Expected friendly protector to fight hostile Bloop');

    for (let i = 0; i < 8; i++) {
        bloop.update(0.08);
    }
    assert.ok(playerHitCount > 0, 'Expected Bloop to attack nearby player');

    for (const m of mockGame.mobs) m.cleanupMesh();
    for (const p of mockGame.particles) {
        scene.remove(p.mesh);
        p.material?.dispose();
    }
});

test('Cobblestone block, classic generator physics, obsidian rule, and stone-substitute crafting', async () => {
    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    assert.ok(hotbarByType.has('cobblestone'));
    assert.ok(ITEM_CATALOG.cobblestone);
    assert.ok(textures.cobblestone);

    const THREE = await import('three');
    const { World, BLOCK_TYPES } = await import('../src/world/world.js');
    assert.ok(BLOCK_TYPES.cobblestone);

    const scene = new THREE.Scene();
    const world = new World(scene);

    // 1. Classic 4-block step-down SkyBlock Cobblestone Generator at y=12 (air above regular world):
    // Water(0,12,0) -> Pit(1,12,0 with pit at 1,11,0) -> Gap(2,12,0) <- Lava(3,12,0)
    world.generateSkyblockTerrain();
    for (let x = -1; x <= 4; x++) {
        for (let z = -1; z <= 1; z++) {
            for (let y = 10; y <= 14; y++) {
                world.removeBlock(x, y, z, true, true);
            }
            world.addBlock(x, 10, z, 'dirt', true, true);
            const isBoundary = x === -1 || x === 4 || z === -1 || z === 1;
            if (isBoundary) {
                world.addBlock(x, 11, z, 'dirt', true, true);
                world.addBlock(x, 12, z, 'dirt', true, true);
            } else if (x !== 1) {
                world.addBlock(x, 11, z, 'dirt', true, true);
            }
        }
    }
    world.addBlock(0, 12, 0, 'water_source', true, true);
    world.addBlock(3, 12, 0, 'lava_source', true, true);
    world.updateMesh();

    for (let tick = 0; tick < 6; tick++) {
        world.tickLiquids();
    }
    assert.equal(world.getBlockAt(2, 12, 0), 'cobblestone', 'Expected 4-block generator to form cobblestone');
    assert.equal(world.getBlockAt(3, 12, 0), 'lava_source', 'Expected lava_source to stay intact');
    assert.equal(world.getBlockAt(0, 12, 0), 'water_source', 'Expected water_source to stay intact');

    // Mine generated cobblestone and verify it regenerates cleanly without turning lava into obsidian
    world.removeBlock(2, 12, 0, true);
    for (let tick = 0; tick < 4; tick++) {
        world.tickLiquids();
    }
    assert.equal(world.getBlockAt(2, 12, 0), 'cobblestone', 'Expected generator to regenerate cobblestone after mining');
    assert.equal(world.getBlockAt(3, 12, 0), 'lava_source');

    // 2. 3-block same-tick stream collision (lava_source | air | water_source) -> cobblestone
    for (let x = 8; x <= 12; x++) {
        for (let z = -1; z <= 1; z++) {
            world.addBlock(x, 11, z, 'dirt', true, true);
            if (x === 8 || x === 12 || z === -1 || z === 1) {
                world.addBlock(x, 12, z, 'dirt', true, true);
            }
        }
    }
    world.addBlock(9, 12, 0, 'lava_source', true, true);
    world.addBlock(11, 12, 0, 'water_source', true, true);
    world.updateMesh();
    world.tickLiquids();
    assert.equal(world.getBlockAt(10, 12, 0), 'cobblestone', 'Expected opposing streams colliding to form cobblestone');
    assert.equal(world.getBlockAt(9, 12, 0), 'lava_source');

    // 3. Vertical flowing lava landing onto water_source -> cobblestone
    world.addBlock(16, 11, 0, 'dirt', true, true);
    world.addBlock(16, 12, 0, 'water_source', true, true);
    world.addBlock(16, 13, 0, 'lava_4', true, true);
    world.updateMesh();
    world.tickLiquids();
    assert.equal(world.getBlockAt(16, 12, 0), 'cobblestone', 'Expected vertical lava falling on water_source to form cobblestone');

    // 4. Direct water touching lava_source -> obsidian
    world.addBlock(20, 11, 0, 'dirt', true, true);
    world.addBlock(21, 11, 0, 'dirt', true, true);
    world.addBlock(20, 12, 0, 'lava_source', true, true);
    world.addBlock(21, 12, 0, 'water_source', true, true);
    world.updateMesh();
    world.tickLiquids();
    assert.equal(world.getBlockAt(20, 12, 0), 'obsidian', 'Expected water touching lava_source to form obsidian');

    // 4. Crafting stone tools with cobblestone
    const stonePick = CRAFTING_RECIPES.find(r => r.id === 'pickaxe_stone');
    const cobbleGrid = [
        'cobblestone', 'cobblestone', 'cobblestone',
        null, 'stick', null,
        null, 'stick', null
    ];
    const matched = matchCraftingGrid(cobbleGrid, 3);
    assert.equal(matched?.recipe.id, 'pickaxe_stone');

    const bag = [{ type: 'cobblestone', count: 3 }, { type: 'stick', count: 2 }, null, null];
    assert.equal(canCraftRecipeFromSlots(bag, stonePick), true);
    const gridOut = Array(9).fill(null);
    const populated = populateGridForRecipe(bag, gridOut, 3, stonePick);
    assert.equal(populated.ok, true);
    assert.equal(gridOut[0]?.type, 'cobblestone');
    assert.equal(matchCraftingGrid(gridOut, 3)?.recipe.id, 'pickaxe_stone');
    returnGridToInventory(gridOut, bag);
    assert.equal(deductRecipeFromSlots(bag, stonePick), true);
});

test('SkyBlock mode generates L-shaped island, tree, starter chest with Lava+Water, and isolated storage', async () => {
    assert.equal(GAME_MODES.SKYBLOCK, 'skyblock');
    assert.equal(isSurvivalLikeMode(GAME_MODES.SKYBLOCK), true);
    assert.equal(isSurvivalLikeMode(GAME_MODES.SURVIVAL), true);
    assert.equal(isSurvivalLikeMode(GAME_MODES.OPENWORLD), false);

    const skyKeys = getModeStorageKeys(GAME_MODES.SKYBLOCK);
    assert.equal(skyKeys.world, 'nizamcraft-save-skyblock');
    assert.equal(skyKeys.player, 'nizamcraft-player-skyblock');
    assert.equal(skyKeys.chests, 'nizamcraft-chests-skyblock');

    const starterItems = createSkyblockStarterChestItems();
    assert.equal(starterItems.length, 18);
    assert.equal(starterItems[0]?.type, 'lava');
    assert.ok(starterItems[0].count >= 1);
    assert.equal(starterItems[1]?.type, 'water');
    assert.ok(starterItems[1].count >= 1);

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const scene = new THREE.Scene();
    const world = new World(scene);
    world.generateSkyblockTerrain();

    // Grass top on L-island, dirt beneath, cutout corner empty, void below y=4
    assert.equal(world.getBlockAt(0, 6, 0), 'grass');
    assert.equal(world.getBlockAt(0, 5, 0), 'dirt');
    assert.equal(world.getBlockAt(0, 4, 0), 'dirt');
    assert.equal(world.getBlockAt(0, 3, 0), null);
    assert.equal(world.getBlockAt(1, 6, 0), null, 'Expected L-shaped cutout corner at (1,6,0) to be air');
    assert.equal(world.getBlockAt(SKYBLOCK_TREE_POS.x, SKYBLOCK_TREE_POS.y, SKYBLOCK_TREE_POS.z), 'wood');
    assert.equal(world.getBlockAt(SKYBLOCK_TREE_POS.x, SKYBLOCK_TREE_POS.y + 4, SKYBLOCK_TREE_POS.z), 'leaf');
    assert.equal(world.getBlockAt(SKYBLOCK_CHEST_POS.x, SKYBLOCK_CHEST_POS.y, SKYBLOCK_CHEST_POS.z), 'chest');

    // Placing starter Water & Lava on SkyBlock renders visible liquid meshes immediately
    assert.equal(world.addBlock(0, 7, 0, 'water'), true);
    assert.equal(world.addBlock(-1, 7, 1, 'lava'), true);
    assert.equal(world.getBlockAt(0, 7, 0), 'water_source');
    assert.equal(world.getBlockAt(-1, 7, 1), 'lava_source');
    assert.ok(world.instancedMeshMap.get('water').count > 0, 'Expected visible Water mesh instance on SkyBlock');
    assert.ok(world.instancedMeshMap.get('lava').count > 0, 'Expected visible Lava mesh instance on SkyBlock');

    const { Player } = await import('../src/player/player.js');
    assert.equal(typeof Player.prototype.resetSkyblockInventory, 'function');
});

test('Whale Eater character registers as hostile crimson kraken boss with 8 tentacles and combat AI', async () => {
    assert.equal(HOSTILE_MOBS.has('whaleeater'), true);
    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    assert.ok(hotbarByType.has('spawn_whaleeater'));
    assert.equal(hotbarByType.get('spawn_whaleeater')?.key, 'F12');
    assert.ok(ITEM_CATALOG.spawn_whaleeater);
    assert.ok(textures.whaleEaterSkin);
    assert.ok(textures.whaleEaterEye);

    const keys = HOTBAR_ITEMS.map(item => item.key.toLowerCase());
    assert.equal(new Set(keys).size, keys.length, 'Expected unique hotbar shortcut keys');

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { WhaleEater, Optimus } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    let playerHitCount = 0;
    const mockGame = {
        player: {
            position: new THREE.Vector3(0, 7, 0),
            velocity: new THREE.Vector3(),
            width: 0.6,
            height: 1.8,
            takeDamage() { playerHitCount++; }
        },
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };

    const whaleEater = new WhaleEater(0, 7, 2.5, scene, world, mockGame);
    const optimus = new Optimus(0, 7, 0.8, scene, world, mockGame);
    mockGame.mobs.push(whaleEater, optimus);

    assert.ok(whaleEater.headGroup);
    assert.equal(whaleEater.tentacles.length, 8);

    const prevHp = whaleEater.hp;
    for (let i = 0; i < 14; i++) {
        optimus.update(0.08);
    }
    assert.ok(whaleEater.hp < prevHp, 'Expected friendly protector to fight hostile Whale Eater');

    for (let i = 0; i < 8; i++) {
        whaleEater.update(0.08);
    }
    assert.ok(playerHitCount > 0, 'Expected Whale Eater to attack nearby player');

    for (const m of mockGame.mobs) m.cleanupMesh();
    for (const p of mockGame.particles) {
        scene.remove(p.mesh);
        p.material?.dispose();
    }
});

test('Enderman, Blaze, Ender Dragon, End Portal Frame ring, Nether dimension, and easy Minecart hitbox work', async () => {
    for (const id of ['enderman', 'blaze', 'enderdragon']) {
        assert.equal(HOSTILE_MOBS.has(id), true, `Expected ${id} in HOSTILE_MOBS`);
    }
    assert.equal(PASSABLE_BLOCKS.has('nether_portal'), true);
    assert.equal(PASSABLE_BLOCKS.has('end_portal'), true);

    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    for (const type of ['end_portal_frame', 'eye_of_ender', 'netherrack', 'glowstone', 'nether_brick', 'spawn_enderman', 'spawn_blaze', 'spawn_enderdragon']) {
        assert.ok(hotbarByType.has(type), `Expected ${type} in HOTBAR_ITEMS`);
        assert.ok(ITEM_CATALOG[type], `Expected ${type} in ITEM_CATALOG`);
    }
    assert.ok(ITEM_CATALOG.end_portal, 'Expected end_portal in ITEM_CATALOG');
    assert.ok(CRAFTING_RECIPES.some(r => r.result === 'eye_of_ender'), 'Expected Mata Ender recipe in CRAFTING_RECIPES');
    const keys = HOTBAR_ITEMS.map(item => item.key.toLowerCase());
    assert.equal(new Set(keys).size, keys.length, 'Expected unique hotbar shortcut keys');

    for (const texKey of [
        'endPortalFrameTop', 'endPortalFrameSide', 'eyeOfEnder', 'endPortal', 'netherPortal', 'netherrack',
        'glowstone', 'netherBrick', 'endermanSkin', 'endermanFace',
        'blazeHead', 'blazeRod', 'enderDragonSkin', 'enderDragonWing'
    ]) {
        assert.ok(textures[texKey], `Expected textures.${texKey}`);
    }

    const THREE = await import('three');
    const { World, BLOCK_TYPES } = await import('../src/world/world.js');
    const { Enderman, Blaze, EnderDragon, Minecart } = await import('../src/entities/mob.js');
    for (const b of ['end_portal_frame', 'end_portal', 'nether_portal', 'netherrack', 'glowstone', 'nether_brick']) {
        assert.ok(BLOCK_TYPES[b], `Expected BLOCK_TYPES.${b}`);
    }

    const scene = new THREE.Scene();
    const world = new World(scene);
    let playerDamage = 0;
    const mockGame = {
        player: {
            position: new THREE.Vector3(0, 7, 0),
            velocity: new THREE.Vector3(),
            width: 0.6,
            height: 1.8,
            takeDamage() { playerDamage++; }
        },
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };

    const enderman = new Enderman(10, 7, 0, scene, world, mockGame);
    const blaze = new Blaze(0, 9, 4, scene, world, mockGame);
    const dragon = new EnderDragon(0, 14, 6, scene, world, mockGame);
    const cart = new Minecart(2, 7, 2, scene, world, mockGame);
    mockGame.mobs.push(enderman, blaze, dragon, cart);

    assert.equal(blaze.blazeRods.length, 12);
    assert.ok(dragon.leftWing && dragon.rightWing && dragon.jawGroup);
    assert.equal(dragon.tailSegments.length, 6);
    assert.ok(cart.pickHitbox, 'Expected Minecart to include generous pickHitbox');

    // Enderman teleports out of water when placed in ocean zone
    enderman.position.set(0, 6.5, 30);
    enderman.teleportCooldown = 0;
    enderman.update(0.08);
    assert.notEqual(Math.round(enderman.position.z), 30, 'Expected Enderman to teleport away from water');

    // Blaze fires fireballs & Ender Dragon fires dragon fireballs
    blaze.shootCooldown = 0;
    dragon.shootCooldown = 0;
    for (let i = 0; i < 6; i++) {
        blaze.update(0.08);
        dragon.update(0.08);
    }
    assert.ok(mockGame.arrows.some(a => a.isFireball), 'Expected Blaze to fire fireball projectiles');
    assert.ok(mockGame.arrows.some(a => a.isDragonFireball), 'Expected Ender Dragon to fire dragon fireball projectiles');
    assert.equal(playerDamage >= 0, true);

    for (const arr of mockGame.arrows) arr.destroy();
    for (const m of mockGame.mobs) m.cleanupMesh();
    for (const p of mockGame.particles) {
        scene.remove(p.mesh);
        p.material?.dispose();
    }

    // End Portal 5x5 ring & Nether Portal obsidian frame validation
    world.generateOneBlockTerrain('grass');
    const ringCoords = [
        [-1, -2], [0, -2], [1, -2],
        [2, -1], [2, 0], [2, 1],
        [-1, 2], [0, 2], [1, 2],
        [-2, -1], [-2, 0], [-2, 1]
    ];
    for (const [rx, rz] of ringCoords) {
        world.addBlock(rx, 8, rz, 'end_portal_frame_on', true, true);
    }
    const ring = findCompletedEndPortalRing(world.boundGetBlockAt, 2, 8, 0);
    assert.ok(ring && ring.interior.length === 9, 'Expected 5x5 active End Portal Frame ring to be detected');
    for (const cell of ring.interior) {
        assert.equal(world.addBlock(cell.x, cell.y, cell.z, 'end_portal', true, true), true);
        assert.equal(world.getBlockAt(cell.x, cell.y, cell.z), 'end_portal');
    }

    // Cornerless 10-obsidian 4x5 Nether Portal frame (valid!) vs incomplete frame (null)
    for (const px of [10, 11]) {
        world.addBlock(px, 10, 0, 'obsidian', true, true);
        world.addBlock(px, 14, 0, 'obsidian', true, true);
    }
    for (let py = 11; py <= 13; py++) {
        world.addBlock(9, py, 0, 'obsidian', true, true);
        world.addBlock(12, py, 0, 'obsidian', true, true);
    }
    const frame = findNetherPortalFrame(world.boundGetBlockAt, 10, 11, 0);
    assert.ok(frame && frame.axis === 'ew' && frame.interior.length === 6, 'Expected valid EW Nether Portal frame');

    world.removeBlock(10, 14, 0, true, true);
    assert.equal(findNetherPortalFrame(world.boundGetBlockAt, 10, 11, 0), null, 'Broken top frame should return null');

    // Nether terrain & storage isolation
    const netherKeys = getModeStorageKeys(GAME_MODES.OPENWORLD, 'nether');
    const overKeys = getModeStorageKeys(GAME_MODES.OPENWORLD, 'overworld');
    assert.equal(netherKeys.world, 'nizamcraft-save-openworld-nether');
    assert.equal(netherKeys.player, overKeys.player, 'Player inventory carries between Overworld and Nether');

    world.generateNetherTerrain();
    assert.equal(world.getBlockAt(0, 6, 0), 'netherrack');
    assert.equal(world.getBlockAt(0, 7, -3), 'obsidian');
    assert.equal(world.getBlockAt(0, 8, -3), 'nether_portal_ew');
    assert.equal(world.getBlockAt(12, 7, 0), 'nether_brick');
});

test('Sandworm burrows underground, End dimension/End Stone work, SirenHead & HouseHead bosses and Hand Drill work', async () => {
    assert.equal(HOSTILE_MOBS.has('sirenhead'), true);
    assert.equal(HOSTILE_MOBS.has('househead'), true);
    assert.equal(getEquipmentCategory('hand_drill'), 'pickaxe');
    assert.equal(getMeleeStats({ type: 'hand_drill' }).damage, 46);
    assert.equal(getMiningStats({ type: 'hand_drill' }).drillArea, 1);
    assert.equal(getMiningStats({ type: 'hand_drill' }).hitPower, 6);

    const yDrill = getDrillTargetPositions({ x: 5, y: 8, z: -2 }, { x: 0, y: 1, z: 0 });
    assert.equal(yDrill.length, 9);
    assert.deepEqual(yDrill[0], { x: 5, y: 8, z: -2 });
    assert.ok(yDrill.every(p => p.y === 8), 'Y-normal drill breaks 3x3 horizontal slab');

    const zDrill = getDrillTargetPositions({ x: 5, y: 8, z: -2 }, { x: 0, y: 0, z: 1 });
    assert.equal(zDrill.length, 9);
    assert.ok(zDrill.every(p => p.z === -2), 'Z-normal drill breaks 3x3 vertical wall');

    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    for (const type of ['end_stone', 'hand_drill', 'spawn_sirenhead', 'spawn_househead']) {
        assert.ok(hotbarByType.has(type), `Expected ${type} in HOTBAR_ITEMS`);
        assert.ok(ITEM_CATALOG[type], `Expected ${type} in ITEM_CATALOG`);
    }
    assert.ok(CRAFTING_RECIPES.some(r => r.result === 'hand_drill'), 'Expected hand_drill recipe');
    for (const texKey of ['endStone', 'sirenHeadSkin', 'sirenSpeaker', 'houseHeadWall', 'houseHeadRoof', 'houseHeadWindow']) {
        assert.ok(textures[texKey], `Expected textures.${texKey}`);
    }

    const THREE = await import('three');
    const { World, BLOCK_TYPES } = await import('../src/world/world.js');
    const { Sandworm, SirenHead, HouseHead } = await import('../src/entities/mob.js');
    assert.ok(BLOCK_TYPES.end_stone, 'Expected BLOCK_TYPES.end_stone');

    const scene = new THREE.Scene();
    const world = new World(scene);
    let hits = 0;
    const mockGame = {
        player: {
            position: new THREE.Vector3(0, 7, 0),
            velocity: new THREE.Vector3(),
            width: 0.6,
            height: 1.8,
            takeDamage() { hits++; }
        },
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };

    // 1. Sandworm burrow & erupt cycle + damage immunity while underground
    const worm = new Sandworm(12, 7, 0, scene, world, mockGame);
    mockGame.mobs.push(worm);
    assert.equal(worm.burrowState, 'surface');
    worm.burrowTimer = 0;
    worm.update(0.05);
    assert.equal(worm.burrowState, 'submerging');
    for (let i = 0; i < 25 && worm.burrowState === 'submerging'; i++) {
        worm.update(0.08);
    }
    assert.equal(worm.burrowState, 'underground');
    assert.equal(worm.bodyGroup.visible, false);
    const hpUnderground = worm.hp;
    worm.takeDamage(40);
    assert.equal(worm.hp, hpUnderground, 'Expected burrowed Sandworm to evade damage underground');

    worm.burrowTimer = 0;
    worm.update(0.08);
    assert.equal(worm.burrowState, 'emerging');
    assert.equal(worm.bodyGroup.visible, true);
    for (let i = 0; i < 20 && worm.burrowState === 'emerging'; i++) {
        worm.update(0.08);
    }
    assert.equal(worm.burrowState, 'surface');

    // 2. SirenHead & HouseHead instantiation + special ability updates
    const siren = new SirenHead(6, 7, 0, scene, world, mockGame);
    const house = new HouseHead(-6, 7, 0, scene, world, mockGame);
    mockGame.mobs.push(siren, house);
    assert.ok(siren.leftSiren && siren.rightSiren);
    assert.equal(house.spiderLegs.length, 8);
    siren.sonicCooldown = 0;
    house.stompCooldown = 0;
    for (let i = 0; i < 5; i++) {
        siren.update(0.08);
        house.update(0.08);
    }
    assert.ok(hits > 0, 'Expected SirenHead Sonic Blast & HouseHead Stomp to hit nearby player');

    for (const m of mockGame.mobs) m.cleanupMesh();
    for (const p of mockGame.particles) {
        scene.remove(p.mesh);
        p.material?.dispose();
    }

    // 3. Generalized 4x4 (2x2 interior) End Portal ring & 4x4 (2x2 interior) Nether Portal frame + End terrain
    world.generateOneBlockTerrain('grass');
    const smallEndCoords = [
        [4, 8, 4], [5, 8, 4],
        [4, 8, 7], [5, 8, 7],
        [3, 8, 5], [3, 8, 6],
        [6, 8, 5], [6, 8, 6]
    ];
    for (const [ex, ey, ez] of smallEndCoords) {
        world.addBlock(ex, ey, ez, 'end_portal_frame_on', true, true);
    }
    const smallRing = findCompletedEndPortalRing(world.boundGetBlockAt, 4, 8, 4);
    assert.ok(smallRing && smallRing.interior.length === 4, 'Expected flexible 4x4 (2x2 interior) End Portal ring to validate');

    for (const px of [10, 11]) {
        world.addBlock(px, 10, 0, 'obsidian', true, true);
        world.addBlock(px, 13, 0, 'obsidian', true, true);
    }
    for (let py = 11; py <= 12; py++) {
        world.addBlock(9, py, 0, 'obsidian', true, true);
        world.addBlock(12, py, 0, 'obsidian', true, true);
    }
    const smallNether = findNetherPortalFrame(world.boundGetBlockAt, 10, 11, 0);
    assert.ok(smallNether && smallNether.interior.length === 4, 'Expected flexible 2x2 interior Nether Portal frame to validate');

    const endKeys = getModeStorageKeys(GAME_MODES.OPENWORLD, 'end');
    const overKeys = getModeStorageKeys(GAME_MODES.OPENWORLD, 'overworld');
    assert.equal(endKeys.world, 'nizamcraft-save-openworld-end');
    assert.equal(endKeys.player, overKeys.player);

    world.generateEndTerrain();
    assert.equal(world.getBlockAt(0, 6, 0), 'end_portal');
    assert.equal(world.getBlockAt(2, 6, 0), 'end_portal_frame_on');
    assert.equal(world.getBlockAt(6, 6, 0), 'end_stone');
    assert.equal(world.getBlockAt(15, 10, 0), 'obsidian');
});

test('Pikachu ally, Fence block, and Wire barrier block register, auto-connect, collide at 1.5 height, and deal contact damage', async () => {
    assert.equal(HOSTILE_MOBS.has('pikachu'), false);
    assert.equal(TALL_BARRIER_BLOCKS.has('fence'), true);
    assert.equal(TALL_BARRIER_BLOCKS.has('wire'), true);
    assert.equal(canBarrierConnectTo('fence'), true);
    assert.equal(canBarrierConnectTo('wire'), true);
    assert.equal(canBarrierConnectTo('stone'), true);
    assert.equal(canBarrierConnectTo('water'), false);
    assert.equal(canBarrierConnectTo('piston_head'), false);

    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    for (const type of ['fence', 'wire', 'spawn_pikachu']) {
        assert.ok(hotbarByType.has(type), `Expected ${type} in HOTBAR_ITEMS`);
        assert.ok(ITEM_CATALOG[type], `Expected ${type} in ITEM_CATALOG`);
    }
    const keys = HOTBAR_ITEMS.map(item => item.key.toLowerCase());
    assert.equal(new Set(keys).size, keys.length, 'Expected unique hotbar shortcut keys');

    for (const texKey of ['fencePost', 'fenceIcon', 'wirePost', 'wire', 'pikachuFace', 'pikachuTop']) {
        assert.ok(textures[texKey], `Expected textures.${texKey}`);
    }

    // 3x3 Crafting recipes for fence and wire
    const fenceGrid = [
        null, null, null,
        'planks', 'stick', 'planks',
        'planks', 'stick', 'planks'
    ];
    assert.equal(matchCraftingGrid(fenceGrid, 3)?.recipe.id, 'fence');
    const wireGrid = [
        null, null, null,
        'iron_ingot', 'iron_ingot', 'iron_ingot',
        'iron_ingot', 'iron_ingot', 'iron_ingot'
    ];
    assert.equal(matchCraftingGrid(wireGrid, 3)?.recipe.id, 'wire');

    const THREE = await import('three');
    const { World, BLOCK_TYPES } = await import('../src/world/world.js');
    const { Pikachu, Zombie, Skeleton, JJ, Chicken, IronGolem, ElectricBolt } = await import('../src/entities/mob.js');
    assert.ok(BLOCK_TYPES.fence && BLOCK_TYPES.wire);

    const scene = new THREE.Scene();
    const world = new World(scene);
    world.generateOneBlockTerrain('grass');

    // Standalone fence: 1 post, 0 rails
    world.addBlock(0, 7, 0, 'fence', true);
    assert.equal(world.instancedMeshMap.get('fence').count, 1);
    assert.equal(world.auxMeshMap.get('fence_rail_upper').count, 0);
    assert.equal(world.auxMeshMap.get('fence_rail_lower').count, 0);

    // Adjacent fence: 2 posts, 2 upper rails, 2 lower rails
    world.addBlock(1, 7, 0, 'fence', true);
    assert.equal(world.instancedMeshMap.get('fence').count, 2);
    assert.equal(world.auxMeshMap.get('fence_rail_upper').count, 2);
    assert.equal(world.auxMeshMap.get('fence_rail_lower').count, 2);

    // Standalone wire: 1 post, 2 panels (E+W default)
    world.addBlock(5, 7, 5, 'wire', true);
    assert.equal(world.instancedMeshMap.get('wire').count, 1);
    assert.equal(world.auxMeshMap.get('wire_panel').count, 2);

    // Wire adjacent to fence auto-connects both sides
    world.addBlock(2, 7, 0, 'wire', true);
    assert.equal(world.instancedMeshMap.get('wire').count, 2);
    assert.equal(world.auxMeshMap.get('fence_rail_upper').count, 3);
    assert.equal(world.auxMeshMap.get('fence_rail_lower').count, 3);
    assert.equal(world.auxMeshMap.get('wire_panel').count, 3);

    // 1.5-block tall barrier collision: blocks jump peak at y = 7.4, clears at y = 8.0
    const hitBarrier = checkGridAABB(world.boundGetBlockAt, 0, 7.4, 0, 0.3, 1.8);
    assert.ok(hitBarrier && hitBarrier.type === 'fence');
    assert.equal(hitBarrier.topY, 8.0);
    assert.equal(checkGridAABB(world.boundGetBlockAt, 0, 8.0, 0, 0.3, 1.8), null);

    // Wire contact hazard triggers on top and side press, ignores safe distance (0.15)
    assert.equal(isEntityTouchingWire(world.boundGetBlockAt, 5, 8.0, 5, 0.3, 1.8), true);
    assert.equal(isEntityTouchingWire(world.boundGetBlockAt, 5.82, 7.0, 5, 0.3, 1.8), true);
    assert.equal(isEntityTouchingWire(world.boundGetBlockAt, 5.95, 7.0, 5, 0.3, 1.8), false);

    // Pikachu Iron Golem-style non-aggression & electric powers (Thunderbolt chain + Sky Thunder Strike AoE)
    let playerHits = 0;
    const mockGame = {
        player: {
            position: new THREE.Vector3(0, 7, 0),
            velocity: new THREE.Vector3(),
            width: 0.6,
            height: 1.8,
            takeDamage() { playerHits++; }
        },
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };

    const pikachu = new Pikachu(0, 7, 0, scene, world, mockGame);
    const jj = new JJ(1, 7, 0, scene, world, mockGame);
    const chicken = new Chicken(-1, 7, 0, scene, world, mockGame);
    const golem = new IronGolem(0, 7, -1, scene, world, mockGame);
    mockGame.mobs.push(pikachu, jj, chicken, golem);

    assert.ok(pikachu.lEar && pikachu.rEar && pikachu.tailGroup);
    assert.ok(pikachu.flLeg && pikachu.frLeg && pikachu.blLeg && pikachu.brLeg);
    assert.equal(pikachu.isFriendly, true);
    assert.equal(pikachu.hp, 300);

    // 1. Peaceful mode: never attacks player, friends, animals, or golems
    for (let i = 0; i < 12; i++) {
        pikachu.update(0.08);
    }
    assert.equal(mockGame.arrows.length, 0, 'Expected Pikachu never to attack non-hostile characters');
    assert.equal(playerHits, 0);
    assert.equal(jj.hp, jj.maxHp);
    assert.equal(chicken.hp, chicken.maxHp);
    assert.equal(golem.hp, golem.maxHp);

    // 2. Thunderbolt + Chain Lightning hits primary Zombie and chains to nearby Skeleton
    const zombie = new Zombie(0, 7, 8, scene, world, mockGame);
    const skeleton = new Skeleton(2, 7, 8, scene, world, mockGame);
    mockGame.mobs.push(zombie, skeleton);
    pikachu.thunderCooldown = 99;
    pikachu.attackCooldown = 0;
    for (let i = 0; i < 4; i++) {
        pikachu.update(0.08);
    }
    assert.ok(
        mockGame.arrows.some(a => a instanceof ElectricBolt && a.isElectric && a.color === 0xfde047),
        'Expected Pikachu to cast golden ElectricBolt Thunderbolt'
    );
    assert.ok(zombie.hp < zombie.maxHp, 'Expected Thunderbolt to damage Zombie');
    assert.ok(skeleton.hp < skeleton.maxHp, 'Expected chain lightning to jump to nearby Skeleton');

    // 3. Sky Thunder Strike AoE hits hostile Zombie heavily without hurting nearby JJ, Chicken, or player
    const closeZombie = new Zombie(0, 7, 4, scene, world, mockGame);
    jj.position.set(1, 7, 4);
    chicken.position.set(-1, 7, 4);
    pikachu.position.set(0, 7, 0);
    pikachu.thunderCooldown = 0;
    pikachu.attackCooldown = 0;
    mockGame.mobs.push(closeZombie);
    for (let i = 0; i < 4; i++) {
        pikachu.update(0.08);
    }
    assert.ok(closeZombie.hp <= 45, `Expected Thunder Strike to deal heavy damage to close Zombie, got hp=${closeZombie.hp}`);
    assert.equal(jj.hp, jj.maxHp, 'Expected Thunder Strike AoE never to hurt JJ');
    assert.equal(chicken.hp, chicken.maxHp, 'Expected Thunder Strike AoE never to hurt Chicken');
    assert.equal(playerHits, 0, 'Expected Thunder Strike AoE never to hurt player');

    for (const arr of mockGame.arrows) arr.destroy();
    for (const m of mockGame.mobs) m.cleanupMesh();
    for (const p of mockGame.particles) {
        scene.remove(p.mesh);
        p.material?.dispose();
    }
});

test('Bedrock, Bedrock Generator, Lapis Lazuli blocks, 3rd-person POV, and Flying work cleanly', async () => {
    assert.equal(isBedrockGeneratorReaction('bedrock'), true);
    assert.equal(isBedrockGeneratorReaction('ender'), true);
    assert.equal(isBedrockGeneratorReaction('stone'), false);
    assert.equal(isBreakableBlock('bedrock'), false);
    assert.equal(isBreakableBlock('obsidian'), true);

    // Double-tap flight toggle & camera mode cycling
    const tap1 = stepFlightDoubleTap(0, 1000, false);
    assert.deepEqual(tap1, { nextFlying: false, nextLastTapMs: 1000, toggled: false });
    const tap2 = stepFlightDoubleTap(1000, 1200, false);
    assert.deepEqual(tap2, { nextFlying: true, nextLastTapMs: 0, toggled: true });
    const tapSlow = stepFlightDoubleTap(1000, 1500, true);
    assert.deepEqual(tapSlow, { nextFlying: true, nextLastTapMs: 1500, toggled: false });
    assert.equal(cycleCameraMode('first'), 'third_back');
    assert.equal(cycleCameraMode('third_back'), 'third_front');
    assert.equal(cycleCameraMode('third_front'), 'first');

    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    for (const type of ['bedrock', 'bedrock_generator', 'lapis_ore', 'lapis_block']) {
        assert.ok(hotbarByType.has(type), `Expected ${type} in HOTBAR_ITEMS`);
        assert.ok(ITEM_CATALOG[type], `Expected ${type} in ITEM_CATALOG`);
    }
    const keys = HOTBAR_ITEMS.map(item => item.key.toLowerCase());
    assert.equal(new Set(keys).size, keys.length, 'Expected unique hotbar shortcut keys');
    assert.equal(keys.includes('f5'), false, 'Expected F5 key reserved for 3rd-person POV');

    for (const texKey of ['bedrock', 'bedrockGeneratorTop', 'bedrockGeneratorSide', 'lapisOre', 'lapisBlock', 'playerFace']) {
        assert.ok(textures[texKey], `Expected textures.${texKey}`);
    }

    // Crafting recipes for Lapis Lazuli Block (2-way) and Bedrock Generator
    assert.equal(matchCraftingGrid([
        'lapis', 'lapis', 'lapis',
        'lapis', 'lapis', 'lapis',
        'lapis', 'lapis', 'lapis'
    ], 3)?.recipe.id, 'lapis_block');
    assert.equal(matchCraftingGrid(['lapis_block', null, null, null], 2)?.recipe.id, 'lapis_from_block');
    assert.equal(matchCraftingGrid([
        'obsidian', 'obsidian', 'obsidian',
        'diamond', 'magma', 'diamond',
        'obsidian', 'redstone', 'obsidian'
    ], 3)?.recipe.id, 'bedrock_generator');

    const THREE = await import('three');
    const { World, BLOCK_TYPES } = await import('../src/world/world.js');
    const { Player } = await import('../src/player/player.js');
    assert.ok(BLOCK_TYPES.bedrock && BLOCK_TYPES.bedrock_generator && BLOCK_TYPES.lapis_block);

    const scene = new THREE.Scene();
    const world = new World(scene);
    world.generateOneBlockTerrain('grass');

    // Piston cannot push bedrock
    world.addBlock(0, 7, 0, 'bedrock', true);
    const pushPlan = planPistonPush(world.boundGetBlockAt, 0, 7, -1, 's');
    assert.equal(pushPlan.canPush, false);
    assert.equal(pushPlan.reason, 'immovable');

    // Dedicated Bedrock Generator creates bedrock on tickLiquids() and right-click trigger
    world.addBlock(3, 7, 3, 'bedrock_generator', true);
    assert.equal(world.getBlockAt(3, 8, 3), null);
    world.tickLiquids();
    assert.equal(world.getBlockAt(3, 8, 3), 'bedrock');

    world.removeBlock(3, 8, 3, true);
    assert.equal(world.triggerBedrockGeneratorAt(3, 7, 3), true);
    assert.equal(world.getBlockAt(3, 8, 3), 'bedrock');
    assert.equal(world.triggerBedrockGeneratorAt(3, 7, 3), false);

    // Liquid Bedrock Generator rule: lava_source + water_ over ender/bedrock produces bedrock
    world.addBlock(8, 6, 8, 'ender', true);
    world.addBlock(8, 7, 8, 'lava_source', true);
    world.addBlock(9, 7, 8, 'water_source', true);
    world.tickLiquids();
    assert.equal(world.getBlockAt(8, 7, 8), 'bedrock');

    // Normal lava_source + water_ over stone still produces obsidian
    world.addBlock(12, 6, 8, 'stone', true);
    world.addBlock(12, 7, 8, 'lava_source', true);
    world.addBlock(13, 7, 8, 'water_source', true);
    world.tickLiquids();
    assert.equal(world.getBlockAt(12, 7, 8), 'obsidian');

    // TNT explosion destroys bedrock while obsidian resists TNT and manual dig stays blocked
    const { PrimedTNT } = await import('../src/entities/tnt.js');
    const tntGame = { particles: [], tnts: [], mobs: [], player: null };
    world.addBlock(0, 7, 0, 'bedrock', true);
    world.addBlock(1, 7, 0, 'obsidian', true);
    new PrimedTNT(0, 8, 0, scene, world, tntGame).explode();
    assert.equal(world.getBlockAt(0, 7, 0), null);
    assert.equal(world.getBlockAt(1, 7, 0), 'obsidian');
    assert.equal(isBreakableBlock('bedrock'), false);
    for (const p of tntGame.particles) {
        scene.remove(p.mesh);
        p.material?.dispose();
    }

    // Player flying, cameraMode toggle, and getEyePosition contract
    assert.equal(typeof Player.prototype.toggleFlying, 'function');
    assert.equal(typeof Player.prototype.toggleCameraMode, 'function');
    assert.equal(typeof Player.prototype.getEyePosition, 'function');
    const mockPlayer = Object.create(Player.prototype);
    mockPlayer.position = new THREE.Vector3(2, 10, -3);
    mockPlayer.velocity = new THREE.Vector3(0, -5, 0);
    mockPlayer.eyeHeight = 1.6;
    mockPlayer.isFlying = false;
    mockPlayer.cameraMode = 'first';
    mockPlayer.handContainer = { visible: true };
    mockPlayer.avatarGroup = { visible: false };
    mockPlayer.showNotification = () => {};
    mockPlayer.toggleFlying();
    assert.equal(mockPlayer.isFlying, true);
    assert.equal(mockPlayer.velocity.y, 0);
    mockPlayer.toggleCameraMode();
    assert.equal(mockPlayer.cameraMode, 'third_back');
    assert.equal(mockPlayer.handContainer.visible, false);
    assert.equal(mockPlayer.avatarGroup.visible, true);
    mockPlayer.toggleCameraMode();
    assert.equal(mockPlayer.cameraMode, 'third_front');
    assert.equal(mockPlayer.handContainer.visible, false);
    assert.equal(mockPlayer.avatarGroup.visible, true);
    mockPlayer.toggleCameraMode();
    assert.equal(mockPlayer.cameraMode, 'first');
    assert.equal(mockPlayer.handContainer.visible, true);
    assert.equal(mockPlayer.avatarGroup.visible, false);
    const eye = mockPlayer.getEyePosition();
    assert.equal(eye.x, 2);
    assert.equal(eye.y, 11.6);
    assert.equal(eye.z, -3);
});

test('Megatron hostile boss matches Optimus height, carries Fusion Cannon, and fights Optimus', async () => {
    assert.equal(HOSTILE_MOBS.has('megatron'), true);
    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const { textures } = await import('../src/utils/textures.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    assert.ok(hotbarByType.has('spawn_megatron'));
    assert.ok(ITEM_CATALOG.spawn_megatron);
    const keys = HOTBAR_ITEMS.map(item => item.key.toLowerCase());
    assert.equal(new Set(keys).size, keys.length, 'Expected unique hotbar shortcut keys');
    for (const texKey of ['megatronChest', 'megatronWaist', 'megatronFace']) {
        assert.ok(textures[texKey], `Expected textures.${texKey}`);
    }

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { Megatron, Optimus, Arrow } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    const mockGame = {
        player: {
            position: new THREE.Vector3(40, 7, 40),
            velocity: new THREE.Vector3(),
            width: 0.6,
            height: 1.8,
            takeDamage() {}
        },
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };

    const optimus = new Optimus(0, 7, 0, scene, world, mockGame);
    const megatron = new Megatron(0, 7, 10, scene, world, mockGame);
    mockGame.mobs.push(optimus, megatron);

    assert.equal(megatron.height, optimus.height, 'Expected Megatron height to match Optimus');
    assert.equal(megatron.width, optimus.width);
    assert.ok(megatron.fusionCannon);

    megatron.cannonCooldown = 0;
    for (let i = 0; i < 6; i++) {
        megatron.update(0.08);
    }
    assert.ok(
        mockGame.arrows.some(a => a instanceof Arrow && a.isFusionBlast),
        'Expected Megatron to fire Fusion Cannon blast at Optimus'
    );

    for (const arr of mockGame.arrows) arr.destroy();
    for (const m of mockGame.mobs) m.cleanupMesh();
    for (const p of mockGame.particles) {
        scene.remove(p.mesh);
        p.material?.dispose();
    }
});

test('Chicken, Pig, and Cow manual spawn eggs register uniquely and instantiate cleanly', async () => {
    const { ITEM_CATALOG } = await import('../src/utils/icons.js');
    const hotbarByType = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
    for (const type of ['spawn_chicken', 'spawn_pig', 'spawn_cow']) {
        assert.ok(hotbarByType.has(type), `Expected ${type} in HOTBAR_ITEMS`);
        assert.ok(ITEM_CATALOG[type], `Expected ${type} in ITEM_CATALOG`);
    }
    const keys = HOTBAR_ITEMS.map(item => item.key.toLowerCase());
    assert.equal(new Set(keys).size, keys.length, 'Expected unique hotbar shortcut keys');

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { Chicken, Pig, Cow } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    const mockGame = {
        player: { position: new THREE.Vector3(0, 7, 0), velocity: new THREE.Vector3(), width: 0.6, height: 1.8, takeDamage() {} },
        mobs: [],
        particles: [],
        arrows: [],
        showNotification() {},
        onMobDefeated() {}
    };

    const animals = [
        new Chicken(0, 7, 0, scene, world, mockGame),
        new Pig(2, 7, 0, scene, world, mockGame),
        new Cow(4, 7, 0, scene, world, mockGame)
    ];
    assert.deepEqual(animals.map(a => a.type), ['chicken', 'pig', 'cow']);
    for (const a of animals) a.cleanupMesh();

    assert.deepEqual(getDimensionAutoSpawnTypes('nether'), ['blaze']);
    assert.deepEqual(getDimensionAutoSpawnTypes('end'), ['enderdragon']);
    assert.deepEqual(getDimensionAutoSpawnTypes('overworld'), []);
});

test('360 orbit camera restores aim quaternion and player can switch skins to existing characters', async () => {
    assert.equal(isThirdPersonCamera('first'), false);
    assert.equal(isThirdPersonCamera('third_back'), true);
    assert.equal(isThirdPersonCamera('third_front'), true);
    assert.equal(normalizePlayerSkin('pikachu'), 'pikachu');
    assert.equal(normalizePlayerSkin('megatron'), 'megatron');
    assert.equal(normalizePlayerSkin('nonexistent_skin'), 'steve');

    // Orbit offset math across 4 cardinal angles around aimYaw = 0 (looking -Z)
    const back = computeOrbitCameraOffset(0, 0, 0, 0, 4);
    const front = computeOrbitCameraOffset(0, 0, Math.PI, 0, 4);
    const left = computeOrbitCameraOffset(0, 0, Math.PI / 2, 0, 4);
    const right = computeOrbitCameraOffset(0, 0, -Math.PI / 2, 0, 4);
    assert.ok(back.z < -3.9, `Expected back offset along -Z when aimYaw=0, got ${back.z}`);
    assert.ok(front.z > 3.9, `Expected front offset along +Z, got ${front.z}`);
    assert.ok(left.x < -3.9, `Expected quarter-turn offset along -X, got ${left.x}`);
    assert.ok(right.x > 3.9, `Expected negative quarter-turn offset along +X, got ${right.x}`);

    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { Player } = await import('../src/player/player.js');
    const { Steve, Pikachu, Megatron, Chicken, EnderDragon } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    const camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 1000);
    camera.position.set(0, 8.6, 0);
    camera.quaternion.setFromEuler(new THREE.Euler(0.1, 0.4, 0, 'YXZ'));

    const mockPlayer = Object.create(Player.prototype);
    mockPlayer.world = world;
    mockPlayer.camera = camera;
    mockPlayer.position = new THREE.Vector3(0, 7, 0);
    mockPlayer.eyeHeight = 1.6;
    mockPlayer.cameraMode = 'third_front';
    mockPlayer.orbitYaw = Math.PI;
    mockPlayer.orbitPitch = 0.2;
    mockPlayer.thirdPersonDistance = 4.0;
    mockPlayer.handContainer = { visible: false };
    mockPlayer.handMesh = { material: { color: new THREE.Color(0xe0a96d) } };
    mockPlayer.avatarGroup = new THREE.Group();
    mockPlayer._avatarInstance = null;
    mockPlayer._avatarVisualHeight = 1.8;
    mockPlayer._savedCamPos = new THREE.Vector3();
    mockPlayer._savedCamQuat = new THREE.Quaternion();
    mockPlayer._focusPos = new THREE.Vector3();
    mockPlayer._orbitDir = new THREE.Vector3();
    mockPlayer._lookDir = new THREE.Vector3();
    mockPlayer._renderCamApplied = false;
    mockPlayer.showNotification = () => {};

    // Render camera rotates to front, then restoreAimCamera restores exact aim pos & quaternion
    const origPos = camera.position.clone();
    const origQuat = camera.quaternion.clone();
    mockPlayer.rotateOrbit(Math.PI / 4, 0.1);
    mockPlayer.applyRenderCamera();
    assert.ok(camera.position.distanceTo(origPos) > 1.0, 'Expected render camera to orbit away from eyes');
    mockPlayer.restoreAimCamera();
    assert.ok(camera.position.distanceTo(origPos) < 1e-5, 'Expected exact eye position restored');
    assert.ok(Math.abs(camera.quaternion.dot(origQuat)) > 0.99999, 'Expected exact aim quaternion restored');

    // Switch playable skin across biped, quadruped, giant mech, animal, and boss dragon
    // Offset avatarGroup far from origin & rotate it to guard against world-space Box3 underground bug
    mockPlayer.position.set(12, 15, -8);
    for (const [id, Cls] of [
        ['steve', Steve],
        ['pikachu', Pikachu],
        ['megatron', Megatron],
        ['chicken', Chicken],
        ['enderdragon', EnderDragon]
    ]) {
        mockPlayer.avatarGroup.position.set(12, 15, -8);
        mockPlayer.avatarGroup.rotation.y = 1.2;
        mockPlayer.setCharacterSkin(id, Cls, true);
        assert.equal(mockPlayer.characterSkin, id);
        assert.ok(mockPlayer._avatarInstance, `Expected 3D avatar instance for ${id}`);
        mockPlayer.avatarGroup.updateMatrixWorld(true);
        const worldBox = new THREE.Box3().setFromObject(mockPlayer.avatarGroup);
        const worldCenter = new THREE.Vector3();
        worldBox.getCenter(worldCenter);
        const size = new THREE.Vector3();
        worldBox.getSize(size);
        assert.ok(worldBox.min.y >= 14.9 && worldBox.min.y <= 15.2, `Expected ${id} world min.y grounded near 15.0 (got ${worldBox.min.y})`);
        assert.ok(Math.abs(worldCenter.x - 12) < 0.2 && Math.abs(worldCenter.z - (-8)) < 0.2, `Expected ${id} centered at (12, -8), got (${worldCenter.x}, ${worldCenter.z})`);
        assert.ok(size.y <= 3.25, `Expected ${id} avatar auto-scaled to fit viewport (height=${size.y})`);
    }
    mockPlayer._avatarInstance?.cleanupMesh?.();

    // Free-orbit toggle state transitions & cleanup when returning to first-person
    mockPlayer.isOrbiting = false;
    mockPlayer.isFreeOrbit = false;
    mockPlayer.cameraMode = 'first';
    assert.equal(mockPlayer.isOrbitActive(), false);
    mockPlayer.toggleFreeOrbit();
    assert.equal(mockPlayer.cameraMode, 'third_back');
    assert.equal(mockPlayer.isFreeOrbit, true);
    assert.equal(mockPlayer.isOrbitActive(), true);
    mockPlayer.setCameraMode('first', true);
    assert.equal(mockPlayer.isFreeOrbit, false);
    assert.equal(mockPlayer.isOrbitActive(), false);
});

test('smooth camera damping, sprint double-tap, hunger/regen, icon half states, and reserved desktop keys', async () => {
    // dampScalar moves monotonically toward target and returns current when dt <= 0
    assert.equal(dampScalar(0, 10, 12, 0), 0);
    const d1 = dampScalar(0, 10, 12, 0.05);
    assert.ok(d1 > 0 && d1 < 10, `Expected smooth intermediate damp value, got ${d1}`);
    const d2 = dampScalar(d1, 10, 12, 0.05);
    assert.ok(d2 > d1 && d2 < 10);

    // stepSmoothAngle takes shortest wrap path across +/- PI
    const wrapped = stepSmoothAngle(Math.PI - 0.1, -Math.PI + 0.1, 15, 0.05);
    assert.ok(wrapped > Math.PI - 0.1, `Expected shortest wrap forward across +PI, got ${wrapped}`);

    // Double-tap W sprint helper
    const firstTap = stepSprintDoubleTap(0, 1000);
    assert.equal(firstTap.sprinting, false);
    const secondTap = stepSprintDoubleTap(firstTap.nextLastTapMs, 1180);
    assert.equal(secondTap.sprinting, true);
    assert.equal(stepSprintDoubleTap(1000, 1500).sprinting, false);

    // Hunger drain in survival & full-hunger regeneration
    const freeplayRegen = stepHungerAndRegen({ health: 80, hunger: 20, isSurvival: false, isMoving: true, isSprinting: true, dt: 1 });
    assert.equal(freeplayRegen.hunger, 20);
    assert.ok(freeplayRegen.health > 80);

    const survSprint = stepHungerAndRegen({ health: 80, hunger: 20, isSurvival: true, isMoving: true, isSprinting: true, dt: 2 });
    assert.ok(survSprint.hunger < 20, 'Expected hunger to drain when sprinting in survival');
    assert.ok(survSprint.health > 80, 'Expected health to regenerate when hunger >= 18');

    // Half-icon states (10 icons = 20 half-units)
    assert.deepEqual(getIconHalfStates(0, 100, 10), Array(10).fill('empty'));
    assert.deepEqual(getIconHalfStates(100, 100, 10), Array(10).fill('full'));
    const halfState = getIconHalfStates(5, 100, 10);
    assert.equal(halfState[0], 'half');
    assert.equal(halfState[1], 'empty');

    // Desktop shortcut reservation & uniqueness
    const keys = HOTBAR_ITEMS.map(item => item.key.toLowerCase());
    assert.equal(new Set(keys).size, keys.length, 'Expected unique hotbar shortcut keys');
    for (const reserved of ['f5', 'k', 'v', 'c']) {
        assert.equal(keys.includes(reserved), false, `Expected ${reserved.toUpperCase()} reserved for desktop controls`);
    }

    // Orbit zoom offset clamping
    const { Player } = await import('../src/player/player.js');
    const mockPlayer = Object.create(Player.prototype);
    mockPlayer._orbitZoomOffset = 0;
    mockPlayer.adjustOrbitZoom(-10);
    assert.equal(mockPlayer._orbitZoomOffset, -1.6);
    mockPlayer.adjustOrbitZoom(20);
    assert.equal(mockPlayer._orbitZoomOffset, 3.5);
});

test('POV 1 hand stays visible and renders every held item consistently without unnecessary rebuilds', async () => {
    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { Player } = await import('../src/player/player.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    const camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 1000);

    const p = Object.create(Player.prototype);
    const handScene = new THREE.Scene();
    p.world = world;
    p.camera = camera;
    p.cameraMode = 'first';
    p._baseHandPos = new THREE.Vector3(0.58, -0.52, -1.02);
    p._baseHandRot = new THREE.Euler(0, 0, 0);
    p.heldItem = null;
    p._heldItemType = undefined;
    p._heldItemEnchanted = false;
    p.avatarGroup = null;
    p.initHand(scene, handScene);
    assert.equal(p.handContainer.parent, handScene, 'Expected handContainer mounted in dedicated overlay handScene');

    // Empty hand keeps arm visible in bold diagonal pose and clears heldItem
    p.updateHeldItem(null, false);
    assert.equal(p.handMesh.visible, true);
    assert.equal(p.heldItem, null);

    // Held block uses authentic Minecraft-scale isometric size (>= 0.3)
    p.updateHeldItem('grass', false);
    assert.equal(p.handMesh.visible, true);
    const blockBox = new THREE.Box3().setFromObject(p.heldItem);
    const blockSize = new THREE.Vector3();
    blockBox.getSize(blockSize);
    assert.ok(blockSize.x >= 0.3 && blockSize.y >= 0.3, `Expected Minecraft-scale held block >= 0.3, got (${blockSize.x}, ${blockSize.y})`);

    const samples = [
        'grass', 'bedrock', 'fence', 'wire',
        'sword_diamond', 'pickaxe_iron', 'bow', 'hand_drill',
        'golden_apple', 'coal', 'iron_ingot', 'gold_ingot',
        'lapis', 'enchanted_book', 'spawn_pikachu', 'chestplate_diamond'
    ];
    for (const itemType of samples) {
        p.updateHeldItem(itemType, itemType === 'sword_diamond');
        assert.equal(p.handMesh.visible, true, `Expected handMesh visible while holding ${itemType}`);
        assert.ok(p.heldItem, `Expected heldItem mesh for ${itemType}`);
        assert.equal(p.heldItem.parent, p.handContainer, `Expected ${itemType} attached to handContainer`);
    }

    // Re-applying identical (type, isEnchanted) does not rebuild the mesh
    p.updateHeldItem('grass', false);
    const prevHeld = p.heldItem;
    p.updateHeldItem('grass', false);
    assert.equal(p.heldItem, prevHeld, 'Expected heldItem reused when type & enchant unchanged');

    // Clearing back to empty hand leaves arm visible
    p.updateHeldItem(null, false);
    assert.equal(p.handMesh.visible, true);
    assert.equal(p.heldItem, null);
});

test('POV 1, POV 2, and POV 3 hands stay synchronized on anatomical right arm with no NPC swords', async () => {
    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { Player } = await import('../src/player/player.js');
    const { JJ, Mikey, Steve, WitherSkeleton, Pikachu, Chicken, EnderDragon } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const handScene = new THREE.Scene();
    const world = new World(scene);
    const camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 1000);

    const p = Object.create(Player.prototype);
    p.world = world;
    p.camera = camera;
    p.position = new THREE.Vector3(0, 7, 0);
    p.cameraMode = 'third_back';
    p._baseHandPos = new THREE.Vector3(0.58, -0.52, -1.02);
    p._baseHandRot = new THREE.Euler(0, 0, 0);
    p.heldItem = null;
    p._heldItemType = undefined;
    p._heldItemEnchanted = false;
    p._avatarInstance = null;
    p._avatarHeldSlot = null;
    p._avatarHeldItem = null;
    p._avatarRightArm = null;
    p._avatarLeftArm = null;
    p._avatarVisualHeight = 1.8;
    p.avatarGroup = null;
    p.showNotification = () => {};
    p.initHand(scene, handScene);

    // Start holding 'dirt' and verify both POV 1 and POV 2/3 hold it on anatomical RIGHT arm
    p.updateHeldItem('dirt', false);
    assert.ok(p.heldItem, 'Expected POV 1 holding dirt');
    assert.ok(p._avatarHeldItem, 'Expected POV 2/3 avatar holding dirt');
    assert.equal(p._avatarHeldSlot.parent, p._avatarRightArm);
    assert.ok(p._avatarRightArm.position.x < 0, 'Expected anatomical right arm on negative X');

    // Switch across biped, NPC sword-holders, and quadruped skins while holding 'dirt'
    for (const [id, Cls, expectBiped] of [
        ['jj', JJ, true],
        ['mikey', Mikey, true],
        ['steve', Steve, true],
        ['witherskeleton', WitherSkeleton, false],
        ['pikachu', Pikachu, false]
    ]) {
        p.setCharacterSkin(id, Cls, true);
        assert.equal(p._avatarInstance.swordGroup ?? null, null, `Expected hardcoded NPC sword stripped for ${id}`);
        assert.ok(p._avatarHeldItem, `Expected ${id} avatar to keep holding dirt after skin switch`);
        assert.equal(p._avatarHeldItem.parent, p._avatarHeldSlot);
        if (expectBiped) {
            assert.ok(p._avatarRightArm, `Expected anatomical right arm detected for ${id}`);
            assert.ok(p._avatarRightArm.position.x < 0, `Expected ${id} right arm on negative X (not left hand)`);
            assert.equal(p._avatarHeldSlot.parent, p._avatarRightArm);
        }
    }

    // Non-biped held slot scales dynamically with body width (clamped)
    p.setCharacterSkin('chicken', Chicken, true);
    const chickenSlotX = p._avatarHeldSlot.position.x;
    assert.ok(p._avatarHeldItem, 'Expected Chicken holding dirt');
    p.setCharacterSkin('enderdragon', EnderDragon, true);
    const dragonSlotX = p._avatarHeldSlot.position.x;
    assert.ok(p._avatarHeldItem, 'Expected EnderDragon holding dirt');
    assert.ok(dragonSlotX < chickenSlotX, `Expected EnderDragon slot (${dragonSlotX}) further right than Chicken (${chickenSlotX})`);
    assert.ok(dragonSlotX >= -1.25 && dragonSlotX <= -0.45, `Expected EnderDragon slot X clamped in [-1.25, -0.45], got ${dragonSlotX}`);

    // Switch to sword updates both, clearing to null clears both
    p.updateHeldItem('sword_diamond', true);
    assert.ok(p.heldItem && p._avatarHeldItem, 'Expected sword synced to both POV 1 and POV 2/3');
    p.updateHeldItem(null, false);
    assert.equal(p.heldItem, null);
    assert.equal(p._avatarHeldItem, null, 'Expected avatar hand emptied when hotbar slot is empty');
    p._avatarInstance?.cleanupMesh?.();
});

test('minecart keeps momentum around 5x5 rollercoaster turns while holding W, on powered corner entry, and on perpendicular rails', () => {
    const blocks = new Map();
    const key = (x, y, z) => `${x},${y},${z}`;
    const getBlockAt = (x, y, z) => blocks.get(key(x, y, z)) || null;

    // 1. 5x5 rectangular rollercoaster loop while holding W with fixed North camera (wishZ = -1)
    for (let x = 0; x <= 4; x++) {
        blocks.set(key(x, 7, 0), 'rail_ew');
        blocks.set(key(x, 7, 4), 'rail_ew');
    }
    for (let z = 0; z <= 4; z++) {
        blocks.set(key(0, 7, z), 'rail_ns');
        blocks.set(key(4, 7, z), 'rail_ns');
    }
    blocks.set(key(0, 7, 0), 'rail_se');
    blocks.set(key(4, 7, 0), 'rail_sw');
    blocks.set(key(4, 7, 4), 'rail_nw');
    blocks.set(key(0, 7, 4), 'rail_ne');

    let loop = { x: 0, y: 6.56, z: 3, vx: 0, vz: -5.0, yaw: Math.PI };
    const cornersVisited = new Set();
    let minSpeed = Infinity;
    for (let i = 0; i < 160; i++) {
        const r = findRailAtCartPos(getBlockAt, loop.x, loop.y, loop.z);
        assert.ok(r, `Derailed on 5x5 rollercoaster loop at step ${i}`);
        if (['se', 'sw', 'nw', 'ne'].includes(r.shape)) cornersVisited.add(r.shape);
        loop = stepMinecartOnRail({
            ...loop,
            rail: r,
            isPowered: false,
            riderInput: { wishX: 0, wishZ: -1, throttle: 1 },
            getBlockAt,
            dt: 0.033
        });
        minSpeed = Math.min(minSpeed, Math.hypot(loop.vx, loop.vz));
    }
    assert.equal(cornersVisited.size, 4, `Expected all 4 corners visited, got ${[...cornersVisited]}`);
    assert.ok(minSpeed > 3.5, `Expected cart never to stall on turns while holding W, minSpeed=${minSpeed}`);

    // 2. Crossing from normal rail into active powered corner mid-frame does not brake
    blocks.set(key(0, 7, 0), 'powered_rail_se_on');
    blocks.set(key(-1, 7, 0), 'lever_up_on');
    const enterPwr = stepMinecartOnRail({
        x: 0, y: 6.56, z: 0.55, vx: 0, vz: -6.0, yaw: Math.PI,
        rail: findRailAtCartPos(getBlockAt, 0, 6.56, 0.55),
        isPowered: false,
        getBlockAt,
        dt: 0.04
    });
    assert.ok(Math.hypot(enterPwr.vx, enterPwr.vz) >= 5.95, `Expected no phantom brake on active powered corner entry, got ${Math.hypot(enterPwr.vx, enterPwr.vz)}`);

    // 3. Entering a perpendicular straight rail redirects momentum along the open track instead of stopping
    blocks.clear();
    blocks.set(key(0, 7, 0), 'rail_ew');
    blocks.set(key(1, 7, 0), 'rail_ns');
    blocks.set(key(1, 7, 1), 'rail_ns');
    let perp = { x: 0.45, y: 6.56, z: 0, vx: 6.0, vz: 0, yaw: Math.PI / 2 };
    for (let i = 0; i < 6; i++) {
        const r = findRailAtCartPos(getBlockAt, perp.x, perp.y, perp.z);
        perp = stepMinecartOnRail({ ...perp, rail: r, isPowered: false, getBlockAt, dt: 0.033 });
    }
    assert.ok(perp.vz > 4.0, `Expected perpendicular entry redirected South (+Z), got vz=${perp.vz}`);
});

test('Open World generates deterministic infinite chunks with biomes, bedrock, delta saves, and 64-hop redstone', async () => {
    const {
        CHUNK_SIZE,
        BIOME_LABELS,
        getOpenWorldBiome,
        getOpenWorldSurfaceY,
        generateOpenWorldChunk
    } = await import('../src/utils/openWorld.js');
    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');

    // 1. Storage key isolation for Open World mode
    const owKeys = getModeStorageKeys(GAME_MODES.OPENWORLD);
    assert.equal(owKeys.world, 'nizamcraft-save-openworld');
    assert.equal(owKeys.player, 'nizamcraft-player-openworld');

    // 2. Deterministic multi-biome terrain across a wide scan
    const seenBiomes = new Set();
    const seed = 424242;
    for (let x = -400; x <= 400; x += 20) {
        for (let z = -400; z <= 400; z += 20) {
            const b = getOpenWorldBiome(seed, x, z);
            assert.ok(BIOME_LABELS[b], `Unexpected biome: ${b}`);
            seenBiomes.add(b);
        }
    }
    assert.ok(seenBiomes.size >= 4, `Expected >= 4 distinct biomes across Open World, got ${[...seenBiomes]}`);
    assert.equal(getOpenWorldBiome(seed, 0, 0), 'plains');
    assert.equal(getOpenWorldSurfaceY(seed, 0, 0), 6);

    const chunkA = generateOpenWorldChunk(seed, 5, -3, 24);
    const chunkB = generateOpenWorldChunk(seed, 5, -3, 24);
    assert.equal(chunkA.length, CHUNK_SIZE * 24 * CHUNK_SIZE);
    assert.deepEqual(chunkA, chunkB, 'Expected chunk generation to be deterministic for same seed');

    // 3. Infinite chunk streaming far from origin + delta persistence across unload & save/load
    const scene = new THREE.Scene();
    const world = new World(scene);
    world.generateOpenWorld(seed);
    assert.equal(world.isInfinite, true);
    assert.equal(world.getBlockAt(0, 0, 0), 'bedrock');

    world.updateChunksAround(500, -400, false);
    assert.equal(world.getBlockAt(500, 0, -400), 'bedrock');
    world.addBlock(500, 18, -400, 'diamond', true, true);
    assert.equal(world.getBlockAt(500, 18, -400), 'diamond');

    // Travel away so chunk unloads, then come back -> diamond edit still exists
    world.updateChunksAround(-600, 600, false);
    assert.equal(world.getBlockAt(500, 18, -400), null);
    world.updateChunksAround(500, -400, false);
    assert.equal(world.getBlockAt(500, 18, -400), 'diamond');

    // Delta save & reload restores edits without storing entire terrain grid
    assert.equal(world.save(owKeys.world), true);
    const rawSaved = JSON.parse(globalThis.localStorage.getItem(owKeys.world));
    assert.equal(rawSaved.infinite, true);
    assert.equal(rawSaved.seed, seed);
    assert.ok(rawSaved.deltas.length >= 1);

    const reloaded = new World(scene);
    assert.equal(reloaded.load(owKeys.world), true);
    assert.equal(reloaded.isInfinite, true);
    reloaded.updateChunksAround(500, -400, false);
    assert.equal(reloaded.getBlockAt(500, 18, -400), 'diamond');

    // 4. Redstone wire default reach now extends to 64 hops from the first powered wire (x=1 -> x=65 active, x=66 inactive)
    const blocks = new Map();
    const k = (x, y, z) => `${x},${y},${z}`;
    blocks.set(k(0, 7, 0), 'lever_up_on');
    for (let x = 1; x <= 66; x++) blocks.set(k(x, 7, 0), 'redstone');
    const getAt = (x, y, z) => blocks.get(k(x, y, z)) || null;
    assert.equal(isRedstoneWireActive(getAt, 65, 7, 0), true);
    assert.equal(isRedstoneWireActive(getAt, 66, 7, 0), false);
});

test('Spawn eggs resolve mid-air throws and spawned mobs stay near player in Open World', async () => {
    // 1. resolveSpawnEggTarget places on hit face, snaps mid-air throws to surface + 1, and falls back over void
    const hitPos = resolveSpawnEggTarget(
        () => null,
        { x: 0, y: 8, z: 0 },
        { x: 0, y: 0, z: -1 },
        { position: { x: 10, y: 6, z: -4 }, normal: { x: 0, y: 1, z: 0 } }
    );
    assert.deepEqual(hitPos, { x: 10, y: 7, z: -4 });

    const surfaceGetAt = (x, y, z) => (x === 0 && z === -4 && y <= 6 ? 'grass' : null);
    const snappedPos = resolveSpawnEggTarget(
        surfaceGetAt,
        { x: 0, y: 8, z: 0 },
        { x: 0, y: -0.2, z: -1 },
        null,
        { throwDistance: 4, worldHeight: 24 }
    );
    assert.deepEqual(snappedPos, { x: 0, y: 7, z: -4 });

    const fallbackPos = resolveSpawnEggTarget(
        () => null,
        { x: 5, y: 9, z: 5 },
        { x: 1, y: 0, z: 0 },
        null,
        { throwDistance: 3.5, worldHeight: 24 }
    );
    assert.deepEqual(fallbackPos, { x: 9, y: 8, z: 5 });

    // 2. Open World mobs spawned far from origin stay near (220, -180) instead of clamping to [-48, 48]
    const THREE = await import('three');
    const { World } = await import('../src/world/world.js');
    const { Chicken, Pikachu, Enderman, EnderDragon } = await import('../src/entities/mob.js');

    const scene = new THREE.Scene();
    const world = new World(scene);
    world.generateOpenWorld(7777);
    world.updateChunksAround(220, -180, true);

    const mockGame = {
        mobs: [],
        particles: [],
        arrows: [],
        player: { position: new THREE.Vector3(220, 10, -180), width: 0.6, height: 1.8, takeDamage() {} },
        showNotification() {}
    };

    const chicken = new Chicken(220, 10, -180, scene, world, mockGame);
    const pikachu = new Pikachu(221, 10, -180, scene, world, mockGame);
    const enderman = new Enderman(222, 10, -180, scene, world, mockGame);
    const dragon = new EnderDragon(220, 15, -180, scene, world, mockGame);
    mockGame.mobs.push(chicken, pikachu, enderman, dragon);

    for (let step = 0; step < 5; step++) {
        for (const mob of mockGame.mobs) mob.update(0.05);
    }
    for (const mob of mockGame.mobs) {
        assert.ok(
            Math.hypot(mob.position.x - 220, mob.position.z - (-180)) < 45,
            `Expected ${mob.type} to stay near Open World spawn (220, -180), got (${mob.position.x}, ${mob.position.z})`
        );
    }

    enderman.teleportNear(220, -180, 3, 9);
    assert.ok(
        Math.hypot(enderman.position.x - 220, enderman.position.z - (-180)) < 25,
        `Expected Enderman teleport to stay near (220, -180), got (${enderman.position.x}, ${enderman.position.z})`
    );

    for (const mob of mockGame.mobs) mob.cleanupMesh();
});
