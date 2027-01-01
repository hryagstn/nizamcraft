// NizamCraft x Maizen World - Main Entry Point
import * as THREE from 'three';
import { GameRenderer } from './render/renderer.js';
import { World } from './world/world.js';
import { Player, isAnyOverlayOpen, flashScreen } from './player/player.js';
import {
    Zombie, Creeper, Skeleton, Arrow, IronGolem, SnowGolem,
    Chicken, Pig, Cow, BloodGolem, GiantIronGolem, WitherSkeleton, Minecart,
    TrainEater, SeaEater, Charles, InfectedOcean, InfectedSky,
    JJ, Mikey, BananaKid, Carrie, Buu, Cookie, Penduduk,
    RedSun, LunarMoon, CursedThomas,
    Steve, Alex, Sandworm, Optimus, Bloop, WhaleEater,
    Enderman, Blaze, EnderDragon, SirenHead, HouseHead, Pikachu, Megatron
} from './entities/mob.js';
import { PrimedTNT } from './entities/tnt.js';
import { FallingBlock } from './entities/fallingBlock.js';
import { sounds } from './utils/audio.js';
import { svgIcon, getItemName, getItemVisualHTML } from './utils/icons.js';
import { getOpenWorldBiome, BIOME_LABELS } from './utils/openWorld.js';
import {
    normalizeBlockType,
    parseBlockState,
    DIRECTION_VECTORS,
    LASER_FACING_ORDER,
    SEA_BEACH_START_Z,
    SEA_START_Z,
    isSolidBlock,
    resolveSpawnEggTarget,
    isBreakableBlock,
    entityOverlapsBlock,
    collectUnsupportedGravityBlocks,
    isRailBlock,
    computeInitialRailShape,
    computeRailShape,
    cycleRailShape,
    findRailAtCartPos,
    computeRailLaunchVelocity,
    getAttachedSupportPos,
    isRedstoneWireActive,
    isMechanismPowered,
    isPoweredRailActive,
    REDSTONE_MAX_HOPS,
    POWERED_RAIL_MAX_HOPS,
    computeLaserFacing,
    computeLaserBeam,
    isEntityInLaserBeam,
    isEntityTouchingSaw,
    isEntityTouchingWire,
    computePistonFacing,
    planPistonPush,
    getEquipmentCategory,
    getArmorSlotName,
    insertItemIntoSlots,
    moveSlotBetweenContainers,
    ENCHANTMENTS,
    ROMAN_NUMERALS,
    getItemEnchants,
    hasAnyEnchant,
    formatEnchantList,
    getXpForNextLevel,
    grantXpToState,
    countEnchantingBookshelves,
    getEnchantTableOffers,
    applyEnchantTableOffer,
    combineAnvilItems,
    getMeleeStats,
    getMiningStats,
    getDrillTargetPositions,
    getBowStats,
    GAME_MODES,
    isSurvivalLikeMode,
    ONE_BLOCK_POS,
    SKYBLOCK_CHEST_POS,
    createSkyblockStarterChestItems,
    findNetherPortalFrame,
    findCompletedEndPortalRing,
    getOneBlockPhase,
    rollOneBlockType,
    rollOneBlockBonusItem,
    getModeStorageKeys,
    DEFAULT_HOTBAR_LOADOUT,
    selectOrAssignHotbarSlot,
    HOTBAR_ITEMS,
    CHARACTER_ROSTER,
    normalizePlayerSkin,
    isThirdPersonCamera,
    getIconHalfStates,
    createDefaultCharacterSettings,
    normalizeCharacterSettings,
    setAllCharactersEnabled,
    countEnabledCharacters,
    getEligibleSpawnTypes,
    CRAFTING_RECIPES,
    countInventoryMaterials,
    canCraftRecipeFromSlots,
    deductRecipeFromSlots,
    matchCraftingGrid,
    consumeCraftingGrid,
    returnGridToInventory,
    populateGridForRecipe
} from './utils/gameData.js';

// Hydrate static [data-icon] placeholders with Lucide SVGs
document.querySelectorAll('[data-icon]').forEach(el => {
    const iconName = el.getAttribute('data-icon');
    el.innerHTML = svgIcon(iconName, 18);
});

const HOTBAR_BY_TYPE = new Map(HOTBAR_ITEMS.map(item => [item.type, item]));
const CHARACTER_BY_TYPE = new Map(CHARACTER_ROSTER.map(char => [char.type, char]));
const CHARACTER_SETTINGS_KEY = 'nizamcraft-characters';
const PLAYER_SKIN_KEY = 'nizamcraft-player-skin';
let activeCharactersTab = 'spawn';

const game = {
    player: null,
    mobs: [],
    tnts: [],
    fallingBlocks: [],
    particles: [],
    arrows: [],
    chests: {},
    blockHits: {},
    onTopologyChanged(x, y, z, radius = 1) {
        onWorldTopologyChanged(x, y, z, radius);
    },
    showNotification(message) {
        if (this.player) {
            this.player.showNotification(message);
        }
    },
    onMobDefeated(mobType) {
        const lootingLevel = getMeleeStats(getActiveHeldItem()).lootingLevel || 0;
        const bossRewards = {
            bloodgolem: { xp: 35, apex: false },
            witherskeleton: { xp: 35, apex: false },
            traineater: { xp: 45, apex: true, bonusItem: 'iron_ingot', bonusCount: 4 },
            seaeater: { xp: 50, apex: true, bonusItem: 'emerald', bonusCount: 2 },
            charles: { xp: 45, apex: true, bonusItem: 'iron_ingot', bonusCount: 4 },
            infectedocean: { xp: 50, apex: true, bonusItem: 'emerald', bonusCount: 2 },
            infectedsky: { xp: 48, apex: true, bonusItem: 'gold_ingot', bonusCount: 3 },
            redsun: { xp: 55, apex: true, bonusItem: 'gold_ingot', bonusCount: 3 },
            lunarmoon: { xp: 55, apex: true, bonusItem: 'gold_ingot', bonusCount: 3 },
            cursedthomas: { xp: 48, apex: true, bonusItem: 'iron_ingot', bonusCount: 4 },
            sandworm: { xp: 60, apex: true, bonusItem: 'gold_ingot', bonusCount: 4 },
            bloop: { xp: 65, apex: true, bonusItem: 'emerald', bonusCount: 4 },
            whaleeater: { xp: 68, apex: true, bonusItem: 'emerald', bonusCount: 4 },
            enderdragon: { xp: 100, apex: true, bonusItem: 'ender', bonusCount: 4 },
            sirenhead: { xp: 72, apex: true, bonusItem: 'iron_ingot', bonusCount: 5 },
            househead: { xp: 80, apex: true, bonusItem: 'wood', bonusCount: 12 },
            megatron: { xp: 75, apex: true, bonusItem: 'iron_ingot', bonusCount: 6 }
        };
        const reward = bossRewards[mobType];
        if (reward) {
            const bossPool = ['sharpness', 'protection', 'power', 'fire_aspect', 'fortune'];
            const pick = bossPool[Math.floor(Math.random() * bossPool.length)];
            const lvl = Math.min(ENCHANTMENTS[pick].maxLevel, 2);
            addItemToInventory('enchanted_book', 1, {
                enchants: { [pick]: lvl },
                enchant: { id: pick, level: lvl }
            });
            addItemToInventory('diamond', (reward.apex ? 3 : 2) + lootingLevel);
            if (reward.bonusItem) {
                addItemToInventory(reward.bonusItem, reward.bonusCount + lootingLevel);
            }
            grantPlayerXp(reward.xp);
            sounds.playEnchantSound();
            this.showNotification(
                `${mobType.toUpperCase()} tumbang. Dapat Buku Enchant (${ENCHANTMENTS[pick].name} ${ROMAN_NUMERALS[lvl]}), Berlian, dan +${reward.xp} XP.`
            );
        } else if (mobType === 'enderman' || mobType === 'blaze') {
            grantPlayerXp(18);
            if (mobType === 'enderman') {
                addItemToInventory('ender', 1 + (lootingLevel > 0 ? 1 : 0));
            } else {
                addItemToInventory('coal', 1 + lootingLevel);
                if (Math.random() < 0.65) addItemToInventory('gold_ingot', 1);
            }
            this.showNotification(`${mobType.toUpperCase()} dikalahkan (+18 XP).`);
        } else if (mobType === 'zombie' || mobType === 'skeleton' || mobType === 'creeper') {
            grantPlayerXp(12);
            if (Math.random() < 0.4 + lootingLevel * 0.25) {
                const drops = ['iron_ingot', 'lapis', 'coal'];
                const dropType = drops[Math.floor(Math.random() * drops.length)];
                const qty = 1 + (lootingLevel > 0 ? Math.floor(Math.random() * (lootingLevel + 1)) : 0);
                addItemToInventory(dropType, qty);
            }
            this.showNotification(`${mobType.toUpperCase()} dikalahkan (+12 XP).`);
        } else {
            grantPlayerXp(4);
            if (mobType === 'chicken' || mobType === 'pig' || mobType === 'cow') {
                addItemToInventory('crop', 1 + lootingLevel);
            }
            this.showNotification(`${mobType.toUpperCase()} dikalahkan (+4 XP).`);
        }
    }
};

// 1. Initialize Renderer, World, and Player
const gameRenderer = new GameRenderer();
const scene = gameRenderer.scene;
const camera = gameRenderer.camera;
const renderer = gameRenderer.renderer;

const world = new World(scene, { skipInitialTerrain: true });
world.game = game;

const player = new Player(camera, renderer.domElement, world);
game.player = player;
player.initHand(scene, gameRenderer.handScene);

// Game Mode State: 'openworld' | 'skyblock' | 'survival' (One Block)
const GAME_MODE_STORAGE_KEY = 'nizamcraft-mode';

function loadSavedGameMode() {
    try {
        const saved = localStorage.getItem(GAME_MODE_STORAGE_KEY);
        if (saved === GAME_MODES.SURVIVAL) return GAME_MODES.SURVIVAL;
        if (saved === GAME_MODES.SKYBLOCK) return GAME_MODES.SKYBLOCK;
        return GAME_MODES.OPENWORLD;
    } catch {
        return GAME_MODES.OPENWORLD;
    }
}

let gameMode = loadSavedGameMode();
let oneBlockMined = 0;
let currentDimension = 'overworld';
let overworldReturnPos = null;
let portalChargeTimer = 0;
let portalCooldown = 0;
let _lastOpenWorldHudKey = '';

function isOpenWorldMode() {
    return gameMode === GAME_MODES.OPENWORLD;
}

function isOneBlockMode() {
    return gameMode === GAME_MODES.SURVIVAL;
}

function isSkyblockMode() {
    return gameMode === GAME_MODES.SKYBLOCK;
}

function isSurvivalRulesMode() {
    return isSurvivalLikeMode(gameMode);
}

function ensureOneBlockExists() {
    if (!isOneBlockMode()) return;
    const block = world.getBlockAt(ONE_BLOCK_POS.x, ONE_BLOCK_POS.y, ONE_BLOCK_POS.z);
    if (!isSolidBlock(block)) {
        world.addBlock(
            ONE_BLOCK_POS.x,
            ONE_BLOCK_POS.y,
            ONE_BLOCK_POS.z,
            rollOneBlockType(oneBlockMined),
            true
        );
    }
}

function ensureSkyblockSpawnSafe() {
    if (!isSkyblockMode()) return;
    for (let dx = -6; dx <= 6; dx++) {
        for (let dz = -6; dz <= 6; dz++) {
            for (let y = world.height - 1; y >= 1; y--) {
                if (isSolidBlock(world.getBlockAt(dx, y, dz))) return;
            }
        }
    }
    world.addBlock(0, 6, 0, 'grass', true);
}

function ensureSkyblockStarterResources() {
    if (!isSkyblockMode()) return;
    const chestKey = `${SKYBLOCK_CHEST_POS.x},${SKYBLOCK_CHEST_POS.y},${SKYBLOCK_CHEST_POS.z}`;
    const hasChestBlock = normalizeBlockType(world.getBlockAt(SKYBLOCK_CHEST_POS.x, SKYBLOCK_CHEST_POS.y, SKYBLOCK_CHEST_POS.z)) === 'chest';
    if (hasChestBlock) {
        const curChest = game.chests[chestKey];
        if (!Array.isArray(curChest) || curChest.every(slot => !slot)) {
            game.chests[chestKey] = createSkyblockStarterChestItems();
        }
    }

    const hasTypeInSlots = (slots, targetType) => Array.isArray(slots) && slots.some(s => s && s.type === targetType && (s.count || 0) > 0);
    const hasTypeInChests = (targetType) => Object.values(game.chests || {}).some(slots => hasTypeInSlots(slots, targetType));
    const hasTypeInWorld = (prefix) => world.grid.some(t => typeof t === 'string' && t.startsWith(prefix));

    if (!hasTypeInSlots(player.inventory, 'water') && !hasTypeInChests('water') && !hasTypeInWorld('water')) {
        insertItemIntoSlots(player.inventory, { type: 'water', count: 2 });
    }
    if (!hasTypeInSlots(player.inventory, 'lava') && !hasTypeInChests('lava') && !hasTypeInWorld('lava')) {
        insertItemIntoSlots(player.inventory, { type: 'lava', count: 2 });
    }
}

player.onBeforeRespawn = () => {
    if (isOneBlockMode()) {
        ensureOneBlockExists();
    } else if (isSkyblockMode()) {
        ensureSkyblockSpawnSafe();
    }
};

// Active Loadout & Selection State (9 slots Desktop / 5 slots Mobile)
let hotbarLoadout = [...DEFAULT_HOTBAR_LOADOUT];
let activeHotbarIndex = 0;
let selectedBlockType = hotbarLoadout[0];
let equippedBagSlot = null;
let currentChestPos = null;
let selectedInventorySlot = null;
let lastWorkbenchTab = 'crafting';

// Modal & Workbench states
let activePickerCategory = 'all';
let activeCraftCategory = 'all';
let craftReadyOnly = false;
let craftStackMode = false;
let craftGridSize = 2;
let craftGrid = Array(4).fill(null);
let selectedCraftMaterial = null;

let activeEnchantTablePos = null;
let selectedTableCandidateRef = null;
let anvilTargetRef = null;
let anvilSacrificeRef = null;

function flushCraftingGridToInventory() {
    if (!craftGrid || !player?.inventory) return;
    const hasItems = craftGrid.some(cell => cell && cell.count > 0);
    if (!hasItems) return;
    returnGridToInventory(craftGrid, player.inventory);
    updateInventoryUI();
}

function getVisibleHotbarCount() {
    return (player.isTouch || window.innerWidth <= 950) ? 5 : 9;
}

function getActiveHeldItem() {
    if (isSurvivalRulesMode()) {
        const slotIdx = equippedBagSlot !== null ? equippedBagSlot : activeHotbarIndex;
        const bagItem = player.inventory[slotIdx];
        if (bagItem) return bagItem;
        if (equippedBagSlot !== null) equippedBagSlot = null;
        return { type: null, count: 0 };
    }
    if (equippedBagSlot !== null) {
        const bagItem = player.inventory[equippedBagSlot];
        if (bagItem) return bagItem;
        equippedBagSlot = null;
    }
    return { type: selectedBlockType, count: 1 };
}

function findPlayerBowItem() {
    const held = getActiveHeldItem();
    if (held && held.type === 'bow') return held;
    for (const slot of player.inventory) {
        if (slot && slot.type === 'bow') return slot;
    }
    return null;
}

// ==========================================
// MODAL & POINTER LOCK COORDINATION
// ==========================================

const GAMEPLAY_MODAL_IDS = [
    'inventory-modal',
    'crafting-modal',
    'enchant-modal',
    'block-picker-modal',
    'characters-modal'
];

function isGameplayModalOpen() {
    return GAMEPLAY_MODAL_IDS.some(id => {
        const el = document.getElementById(id);
        return el && el.style.display !== 'none';
    });
}

function openGameplayModal(targetId) {
    if (targetId !== 'crafting-modal') {
        flushCraftingGridToInventory();
    }
    GAMEPLAY_MODAL_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = id === targetId ? 'flex' : 'none';
    });
    if (targetId !== 'inventory-modal') {
        currentChestPos = null;
    }
    if (!player.isTouch && player.controls.isLocked) {
        player.controls.unlock();
    }
}

function closeAllGameplayModals(relock = true) {
    const wasOpen = isGameplayModalOpen();
    flushCraftingGridToInventory();
    GAMEPLAY_MODAL_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
    currentChestPos = null;
    selectedInventorySlot = null;

    if (wasOpen && relock && !player.isTouch && document.body.classList.contains('in-game')) {
        player.controls.lock();
    }
}

// ==========================================
// FULLSCREEN & START / PAUSE OVERLAY
// ==========================================

const playOverlay = document.getElementById('play-overlay');
const playButton = document.getElementById('play-button');
const overlaySubtitle = document.getElementById('overlay-subtitle');

let hasGameStarted = false;
let mobSpawnIntervalId = null;

function safeRequestFullscreen(element) {
    if (!element) return Promise.reject(new Error('No element'));
    const fn = element.requestFullscreen || element.webkitRequestFullscreen || element.mozRequestFullScreen || element.msRequestFullscreen;
    return fn ? fn.call(element) : Promise.reject(new Error('Fullscreen unsupported'));
}

function safeExitFullscreen() {
    const fn = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
    return fn ? fn.call(document) : Promise.reject(new Error('Fullscreen unsupported'));
}

function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
}

function startGameSessionIfNeeded() {
    if (hasGameStarted) {
        clock.getDelta();
        return;
    }
    hasGameStarted = true;
    if (playButton) playButton.textContent = 'Lanjutkan Permainan';
    if (overlaySubtitle) {
        overlaySubtitle.textContent = 'Permainan dijeda. Simpan progres, atur layar penuh, atau lanjutkan petualangan.';
    }
    spawnInitialMobs();
    startMobSpawner();
    clock.start();
    clock.getDelta();
    requestAnimationFrame(animate);
}

function enterGame() {
    closeAllGameplayModals(false);
    document.body.classList.add('in-game');
    startGameSessionIfNeeded();

    if (playOverlay) {
        playOverlay.style.opacity = '0';
        setTimeout(() => {
            playOverlay.style.display = 'none';
        }, 240);
    }

    if (!player.isTouch) {
        player.controls.lock();
    } else if (!isFullscreen()) {
        safeRequestFullscreen(document.documentElement).then(() => {
            if (screen.orientation && screen.orientation.lock) {
                screen.orientation.lock('landscape').catch(() => {});
            }
        }).catch(() => {
            const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
            const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
            if (isIOS && isSafari) {
                game.showNotification("Ketuk ikon 'aA' di Safari lalu pilih 'Sembunyikan Toolbar' untuk layar penuh.");
            }
        });
    }
}

function exitGame() {
    closeAllGameplayModals(false);
    document.body.classList.remove('in-game');

    if (!player.isTouch && player.controls.isLocked) {
        player.controls.unlock();
    }
    if (playOverlay) {
        playOverlay.style.display = 'flex';
        playOverlay.offsetHeight;
        playOverlay.style.opacity = '1';
    }
}

if (playButton && playOverlay) {
    playButton.addEventListener('click', enterGame);

    player.controls.addEventListener('lock', () => {
        document.body.classList.add('in-game');
        startGameSessionIfNeeded();
        if (playOverlay) {
            playOverlay.style.opacity = '0';
            setTimeout(() => {
                if (player.controls.isLocked) {
                    playOverlay.style.display = 'none';
                }
            }, 240);
        }
    });

    player.controls.addEventListener('unlock', () => {
        if (isGameplayModalOpen()) return;
        exitGame();
    });
}

// ==========================================
// SAVE / LOAD / RESET
// ==========================================

function saveAllState(silent = false) {
    flushCraftingGridToInventory();
    const keys = getModeStorageKeys(gameMode, currentDimension);
    const worldSaved = world.save(keys.world);
    if (!worldSaved) {
        if (!silent) game.showNotification('Gagal menyimpan dunia.');
        return false;
    }
    try {
        const playerState = {
            position: { x: player.position.x, y: player.position.y, z: player.position.z },
            health: player.health,
            hunger: player.hunger,
            xp: player.xp,
            xpLevel: player.xpLevel,
            enchantSeed: player.enchantSeed,
            inventory: player.inventory,
            armor: player.armor,
            hotbarLoadout,
            oneBlockMined
        };
        localStorage.setItem(keys.player, JSON.stringify(playerState));
        localStorage.setItem(keys.chests, JSON.stringify(game.chests));
        if (!silent) game.showNotification('Dunia, Tas, Zirah, dan Level XP tersimpan.');
        return true;
    } catch (err) {
        console.error('Failed to save player/chests:', err);
        if (!silent) game.showNotification('Gagal menyimpan progres pemain.');
        return false;
    }
}

function restorePlayerAndChests(keys = getModeStorageKeys(gameMode, currentDimension)) {
    try {
        const playerSaved = localStorage.getItem(keys.player);
        if (playerSaved) {
            const data = JSON.parse(playerSaved);
            if (data.position) {
                player.position.set(data.position.x, data.position.y, data.position.z);
                player.camera.position.set(data.position.x, data.position.y + player.eyeHeight, data.position.z);
            }
            player.health = data.health !== undefined ? data.health : 100;
            player.hunger = Number.isFinite(data.hunger) ? data.hunger : player.maxHunger;
            player.xp = data.xp !== undefined ? data.xp : 0;
            player.xpLevel = data.xpLevel !== undefined ? data.xpLevel : (isSurvivalRulesMode() ? 0 : 5);
            player.enchantSeed = data.enchantSeed || (Math.floor(Math.random() * 100000) + 1);
            player.velocity.set(0, 0, 0);
            player.isGrounded = false;
            if (Array.isArray(data.inventory) && data.inventory.length === 24) {
                player.inventory = data.inventory;
            }
            if (data.armor) {
                player.armor = {
                    helmet: data.armor.helmet || null,
                    chestplate: data.armor.chestplate || null,
                    leggings: data.armor.leggings || null,
                    boots: data.armor.boots || null
                };
            }
            if (Array.isArray(data.hotbarLoadout) && data.hotbarLoadout.length === 9) {
                hotbarLoadout = data.hotbarLoadout;
                selectedBlockType = hotbarLoadout[activeHotbarIndex] || hotbarLoadout[0];
            }
            oneBlockMined = Number.isFinite(data.oneBlockMined) ? Math.max(0, data.oneBlockMined) : 0;
        }
        const chestsSaved = localStorage.getItem(keys.chests);
        game.chests = chestsSaved ? JSON.parse(chestsSaved) : {};
    } catch (err) {
        console.error('Failed to restore player/chests:', err);
    }
}

function updateOneBlockBadgeUI() {
    const badge = document.getElementById('oneblock-badge');
    const text = document.getElementById('oneblock-badge-text');
    if (!badge || !text) return;
    if (isOneBlockMode()) {
        const phase = getOneBlockPhase(oneBlockMined);
        badge.classList.remove('skyblock-mode', 'openworld-mode');
        badge.style.display = 'inline-flex';
        text.textContent = phase.nextThreshold !== null
            ? `1 Blok · ${phase.name} (${oneBlockMined}/${phase.nextThreshold})`
            : `1 Blok · ${phase.name} (${oneBlockMined})`;
    } else if (isSkyblockMode()) {
        badge.classList.remove('openworld-mode');
        badge.classList.add('skyblock-mode');
        badge.style.display = 'inline-flex';
        text.textContent = 'SkyBlock · Pulau Melayang';
    } else if (isOpenWorldMode() && world.isInfinite) {
        const px = Math.round(player.position.x);
        const py = Math.round(player.position.y);
        const pz = Math.round(player.position.z);
        const biome = getOpenWorldBiome(world.seed, px, pz);
        badge.classList.remove('skyblock-mode');
        badge.classList.add('openworld-mode');
        badge.style.display = 'inline-flex';
        text.textContent = `Open World · ${BIOME_LABELS[biome] || biome} (${px}, ${py}, ${pz})`;
    } else {
        badge.classList.remove('skyblock-mode', 'openworld-mode');
        badge.style.display = 'none';
    }
}

function syncModeUI() {
    player.isSurvivalMode = isSurvivalRulesMode();
    document.querySelectorAll('#game-mode-switch .mode-pill-btn').forEach(btn => {
        const btnMode = btn.getAttribute('data-mode');
        const isCurrent = btnMode === gameMode;
        btn.classList.toggle('openworld-active', isCurrent && btnMode === GAME_MODES.OPENWORLD);
        btn.classList.toggle('skyblock-active', isCurrent && btnMode === GAME_MODES.SKYBLOCK);
        btn.classList.toggle('survival-active', isCurrent && btnMode === GAME_MODES.SURVIVAL);
        btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
    });

    const pickerBtn = document.getElementById('open-block-picker-btn');
    if (pickerBtn) {
        pickerBtn.style.display = isSurvivalRulesMode() ? 'none' : 'flex';
    }

    if (overlaySubtitle) {
        if (isOneBlockMode()) {
            overlaySubtitle.textContent = 'Survival Mode (1 Blok): tambang 1 blok melayang untuk mengumpulkan sumber daya, bangun pulau, dan bertahan hidup!';
        } else if (isSkyblockMode()) {
            overlaySubtitle.textContent = 'Mode SkyBlock: pulau melayang dengan pohon & peti Air+Lava untuk membuat Generator Cobblestone.';
        } else if (hasGameStarted) {
            overlaySubtitle.textContent = 'Permainan dijeda. Simpan progres, atur layar penuh, atau lanjutkan petualangan.';
        } else {
            overlaySubtitle.textContent = 'Mode Open World: jelajahi dunia voxel tak terbatas, tambang bijih, dan bangun sesuka hati.';
        }
    }

    updateOneBlockBadgeUI();
    updateDimensionBadgeUI();
    buildHotbarDOM();
    syncHeldVisual();
}

function updateDimensionBadgeUI() {
    const badge = document.getElementById('dimension-badge');
    const textEl = document.getElementById('dimension-badge-text');
    if (!badge) return;
    if (currentDimension === 'overworld') {
        badge.style.display = 'none';
        badge.classList.remove('end-dimension');
        return;
    }
    badge.style.display = 'inline-flex';
    const isEnd = currentDimension === 'end';
    badge.classList.toggle('end-dimension', isEnd);
    if (textEl) {
        textEl.textContent = isEnd ? 'Dunia The End' : 'Dunia Nether';
    }
}

const manualRailLocks = new Set();
const RAIL_SHAPE_LABELS = {
    ns: 'Lurus Utara-Selatan (NS)',
    ew: 'Lurus Timur-Barat (EW)',
    ne: 'Belok Utara-Timur (NE)',
    nw: 'Belok Utara-Barat (NW)',
    sw: 'Belok Selatan-Barat (SW)',
    se: 'Belok Selatan-Timur (SE)'
};

function loadModeState(mode) {
    currentDimension = 'overworld';
    overworldReturnPos = null;
    portalChargeTimer = 0;
    portalCooldown = 0;
    manualRailLocks.clear();
    gameRenderer.setDimensionTheme('overworld');
    const keys = getModeStorageKeys(mode, 'overworld');
    oneBlockMined = 0;
    equippedBagSlot = null;
    activeHotbarIndex = 0;
    game.blockHits = {};
    craftGrid = Array(craftGridSize * craftGridSize).fill(null);
    player.ridingMinecart = null;

    if (world.load(keys.world)) {
        if (isSurvivalLikeMode(mode)) {
            if (mode === GAME_MODES.SKYBLOCK) {
                player.resetSkyblockInventory();
            } else {
                player.resetSurvivalInventory();
                ensureOneBlockExists();
            }
        } else {
            player.resetDefaultInventory();
            hotbarLoadout = [...DEFAULT_HOTBAR_LOADOUT];
        }
        restorePlayerAndChests(keys);
        if (world.isInfinite) {
            world.updateChunksAround(player.position.x, player.position.z, true);
        }
        if (isSurvivalLikeMode(mode)) {
            if (mode === GAME_MODES.SURVIVAL) ensureOneBlockExists();
            if (mode === GAME_MODES.SKYBLOCK) ensureSkyblockStarterResources();
            selectedBlockType = player.inventory[0]?.type || null;
        }
    } else {
        game.chests = {};
        if (mode === GAME_MODES.SURVIVAL) {
            world.generateOneBlockTerrain('grass');
            player.resetSurvivalInventory();
            selectedBlockType = player.inventory[0]?.type || null;
        } else if (mode === GAME_MODES.SKYBLOCK) {
            world.generateSkyblockTerrain();
            const chestKey = `${SKYBLOCK_CHEST_POS.x},${SKYBLOCK_CHEST_POS.y},${SKYBLOCK_CHEST_POS.z}`;
            game.chests[chestKey] = createSkyblockStarterChestItems();
            player.resetSkyblockInventory();
            selectedBlockType = player.inventory[0]?.type || null;
        } else {
            world.generateOpenWorld();
            player.resetDefaultInventory();
            hotbarLoadout = [...DEFAULT_HOTBAR_LOADOUT];
            selectedBlockType = hotbarLoadout[0];
        }
        player.respawn();
    }
    syncLaserBeams();
}

function switchGameMode(nextMode) {
    if (
        nextMode !== GAME_MODES.OPENWORLD &&
        nextMode !== GAME_MODES.SKYBLOCK &&
        nextMode !== GAME_MODES.SURVIVAL
    ) return;
    if (nextMode === gameMode) return;

    if (hasGameStarted) {
        saveAllState(true);
    }

    game.mobs.forEach(mob => mob.cleanupMesh?.());
    game.mobs = [];
    game.tnts.forEach(tnt => tnt.cleanup?.());
    game.tnts = [];
    game.fallingBlocks.forEach(fb => fb.cleanup?.());
    game.fallingBlocks = [];
    game.arrows.forEach(arr => arr.destroy?.());
    game.arrows = [];

    gameMode = nextMode;
    try {
        localStorage.setItem(GAME_MODE_STORAGE_KEY, gameMode);
    } catch {}

    loadModeState(gameMode);

    if (hasGameStarted) {
        spawnInitialMobs();
    } else {
        gameRenderer.render();
    }

    syncModeUI();
    updateArmorUI();
    updateHealthUI();
    updateXpUI();
    updateInventoryUI();
    game.showNotification(
        isOneBlockMode()
            ? 'Survival Mode (1 Blok) aktif!'
            : isSkyblockMode()
                ? 'Mode SkyBlock aktif! Buka peti untuk Air & Lava.'
                : 'Mode Open World aktif! Dunia voxel tak terbatas.'
    );
}

function handleLoad() {
    craftGrid = Array(craftGridSize * craftGridSize).fill(null);
    const keys = getModeStorageKeys(gameMode, currentDimension);
    if (world.load(keys.world)) {
        game.fallingBlocks.forEach(fb => fb.cleanup?.());
        game.fallingBlocks = [];
        restorePlayerAndChests(keys);
        if (isOneBlockMode()) {
            ensureOneBlockExists();
        }
        syncLaserBeams();
        syncModeUI();
        updateArmorUI();
        updateHealthUI();
        updateXpUI();
        updateInventoryUI();
        if (!hasGameStarted) gameRenderer.render();
        game.showNotification('Dunia dan perlengkapan berhasil dimuat.');
    } else {
        game.showNotification('Belum ada data dunia tersimpan.');
    }
}

function handleReset() {
    const promptMsg = isOneBlockMode()
        ? 'Atur ulang dunia Survival 1 Blok ke kondisi awal dan kosongkan Tas?'
        : isSkyblockMode()
            ? 'Atur ulang pulau SkyBlock ke kondisi awal dan isi ulang peti pemula?'
            : 'Atur ulang dunia Open World ke seed baru dan kembali ke perlengkapan awal?';
    if (!confirm(promptMsg)) return;

    game.mobs.forEach(mob => mob.cleanupMesh?.());
    game.mobs = [];
    game.tnts.forEach(tnt => tnt.cleanup?.());
    game.tnts = [];
    game.fallingBlocks.forEach(fb => fb.cleanup?.());
    game.fallingBlocks = [];
    game.arrows.forEach(arr => arr.destroy?.());
    game.arrows = [];
    game.chests = {};
    game.blockHits = {};
    manualRailLocks.clear();

    craftGrid = Array(craftGridSize * craftGridSize).fill(null);
    player.ridingMinecart = null;
    oneBlockMined = 0;
    equippedBagSlot = null;
    currentDimension = 'overworld';
    overworldReturnPos = null;
    portalChargeTimer = 0;
    portalCooldown = 0;
    gameRenderer.setDimensionTheme('overworld');

    const keys = getModeStorageKeys(gameMode, 'overworld');
    if (isOneBlockMode()) {
        player.resetSurvivalInventory();
        world.reset(GAME_MODES.SURVIVAL, keys.world);
    } else if (isSkyblockMode()) {
        player.resetSkyblockInventory();
        world.reset(GAME_MODES.SKYBLOCK, keys.world);
        const chestKey = `${SKYBLOCK_CHEST_POS.x},${SKYBLOCK_CHEST_POS.y},${SKYBLOCK_CHEST_POS.z}`;
        game.chests[chestKey] = createSkyblockStarterChestItems();
    } else {
        player.resetDefaultInventory();
        hotbarLoadout = [...DEFAULT_HOTBAR_LOADOUT];
        world.reset(GAME_MODES.OPENWORLD, keys.world);
    }
    player.armor = { helmet: null, chestplate: null, leggings: null, boots: null };

    syncLaserBeams();
    player.respawn();
    if (hasGameStarted) {
        spawnInitialMobs();
    } else {
        gameRenderer.render();
    }
    syncModeUI();
    selectHotbarSlot(0);
    updateArmorUI();
    updateHealthUI();
    updateXpUI();
    updateInventoryUI();
    saveAllState(true);
    game.showNotification(
        isOneBlockMode()
            ? 'Dunia Survival 1 Blok baru berhasil dibuat.'
            : isSkyblockMode()
                ? 'Pulau SkyBlock baru berhasil dibuat.'
                : 'Dunia Open World baru berhasil dibuat.'
    );
}

function handleFullscreen() {
    if (!isFullscreen()) {
        safeRequestFullscreen(document.documentElement).catch(() => {});
    } else {
        safeExitFullscreen().catch(() => {});
    }
}

document.getElementById('overlay-save-btn')?.addEventListener('click', () => saveAllState(false));
document.getElementById('overlay-load-btn')?.addEventListener('click', handleLoad);
document.getElementById('overlay-respawn-btn')?.addEventListener('click', () => {
    player.respawn();
    if (!hasGameStarted) {
        gameRenderer.render();
        game.showNotification('Posisi awal disiapkan.');
    } else {
        game.showNotification('Kembali ke titik spawn.');
        enterGame();
    }
});
document.getElementById('overlay-fullscreen-btn')?.addEventListener('click', handleFullscreen);
document.getElementById('overlay-reset-btn')?.addEventListener('click', handleReset);

window.addEventListener('beforeunload', () => {
    if (hasGameStarted) {
        saveAllState(true);
    }
});

// ==========================================
// DYNAMIC 9/5-SLOT LOADOUT HOTBAR & BLOCK PICKER
// ==========================================

const hotbarContainer = document.getElementById('hotbar-container');
const heldBadge = document.getElementById('held-item-badge');
const heldBadgeIcon = document.getElementById('held-item-badge-icon');
const heldBadgeName = document.getElementById('held-item-badge-name');
const hotbarItemToast = document.getElementById('hotbar-item-toast');
let hotbarToastTimer = null;

function showHotbarItemToast(label) {
    if (!hotbarItemToast) return;
    if (!label) {
        hotbarItemToast.classList.remove('show');
        return;
    }
    hotbarItemToast.textContent = label;
    hotbarItemToast.classList.add('show');
    if (hotbarToastTimer) clearTimeout(hotbarToastTimer);
    hotbarToastTimer = setTimeout(() => {
        hotbarItemToast.classList.remove('show');
    }, 2200);
}

function buildHotbarDOM() {
    if (!hotbarContainer) return;
    hotbarContainer.innerHTML = '';

    if (isSurvivalRulesMode()) {
        const slotCount = getVisibleHotbarCount();
        for (let index = 0; index < slotCount; index++) {
            const item = player.inventory[index];
            const isActive = equippedBagSlot === null && index === activeHotbarIndex;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'hotbar-slot' + (isActive ? ' active' : '') + (item ? '' : ' empty-slot');
            btn.dataset.index = String(index);
            btn.setAttribute('role', 'option');
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
            if (item) {
                btn.title = `${getItemName(item.type)} (${item.count}) — [${index + 1}]`;
                btn.innerHTML = `
                    <div class="block-preview">${getItemVisualHTML(item.type, 30)}</div>
                    ${item.count > 1 ? `<span class="slot-count">${item.count}</span>` : ''}
                `;
            } else {
                btn.title = `Slot Kosong (${index + 1})`;
            }
            btn.addEventListener('click', () => {
                selectHotbarSlot(index);
            });
            hotbarContainer.appendChild(btn);
        }
        return;
    }

    hotbarLoadout.forEach((type, index) => {
        const meta = HOTBAR_BY_TYPE.get(type) || { type, label: getItemName(type), nameId: getItemName(type) };
        const isActive = equippedBagSlot === null && index === activeHotbarIndex;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hotbar-slot' + (isActive ? ' active' : '');
        btn.dataset.index = String(index);
        btn.title = `${meta.nameId} (${index + 1})`;
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        btn.innerHTML = `<div class="block-preview">${getItemVisualHTML(type, 30)}</div>`;
        btn.addEventListener('click', () => {
            selectHotbarSlot(index);
        });
        hotbarContainer.appendChild(btn);
    });
}

function syncHeldVisual() {
    const held = getActiveHeldItem();
    selectedBlockType = held.type || null;
    const enchanted = hasAnyEnchant(held);
    player.updateHeldItem(held.type, enchanted);

    if (heldBadge && heldBadgeIcon && heldBadgeName) {
        const showBadge =
            (equippedBagSlot !== null && player.inventory[equippedBagSlot]) ||
            (isSurvivalRulesMode() && held.type && enchanted);
        if (showBadge) {
            const enchText = formatEnchantList(held).join(', ');
            heldBadge.style.display = 'inline-flex';
            heldBadgeIcon.innerHTML = getItemVisualHTML(held.type, 16);
            heldBadgeName.textContent = enchText
                ? `${getItemName(held.type)} · ${enchText}`
                : getItemName(held.type);
        } else {
            heldBadge.style.display = 'none';
        }
    }
}

function selectHotbarSlot(index) {
    const visibleCount = getVisibleHotbarCount();
    if (index < 0 || index >= visibleCount) return;
    activeHotbarIndex = index;
    equippedBagSlot = null;
    selectedBlockType = isSurvivalRulesMode()
        ? (player.inventory[index]?.type || null)
        : hotbarLoadout[index];

    const slots = hotbarContainer ? hotbarContainer.querySelectorAll('.hotbar-slot') : [];
    slots.forEach((slotEl, i) => {
        const isActive = i === index;
        slotEl.classList.toggle('active', isActive);
        slotEl.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    syncHeldVisual();
    showHotbarItemToast(selectedBlockType ? getItemName(selectedBlockType) : '');
}

function pickBlockIntoLoadout(blockType) {
    const visibleCount = getVisibleHotbarCount();
    const { nextIndex, updated } = selectOrAssignHotbarSlot(
        hotbarLoadout,
        activeHotbarIndex,
        visibleCount,
        blockType
    );
    activeHotbarIndex = nextIndex;
    equippedBagSlot = null;
    selectedBlockType = blockType;
    if (updated) {
        buildHotbarDOM();
    } else {
        selectHotbarSlot(nextIndex);
    }
    syncHeldVisual();
    showHotbarItemToast(getItemName(blockType));
}

function equipBagItemToHand(slotIndex) {
    const item = player.inventory[slotIndex];
    if (!item) return;
    equippedBagSlot = slotIndex;
    selectedBlockType = item.type;
    showHotbarItemToast(getItemName(item.type));

    const slots = hotbarContainer ? hotbarContainer.querySelectorAll('.hotbar-slot') : [];
    slots.forEach(slotEl => {
        slotEl.classList.remove('active');
        slotEl.setAttribute('aria-selected', 'false');
    });

    syncHeldVisual();
    closeAllGameplayModals(true);
    game.showNotification(`Memegang ${getItemName(item.type)} di tangan.`);
}

function renderBlockPicker() {
    const grid = document.getElementById('block-picker-grid');
    if (!grid) return;
    grid.innerHTML = '';

    HOTBAR_ITEMS.forEach(entry => {
        if (activePickerCategory !== 'all' && entry.category !== activePickerCategory) return;
        const isCurrent = equippedBagSlot === null && selectedBlockType === entry.type;
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'picker-tile' + (isCurrent ? ' active' : '');
        tile.innerHTML = `
            <div class="block-preview">${getItemVisualHTML(entry.type, 28)}</div>
            <span class="picker-tile-name">${entry.nameId}</span>
            <span class="picker-tile-key">Tombol: ${entry.key}</span>
        `;
        tile.addEventListener('click', () => {
            sounds.playClickSound();
            pickBlockIntoLoadout(entry.type);
            closeAllGameplayModals(true);
            game.showNotification(`Slot #${activeHotbarIndex + 1}: ${entry.nameId}`);
        });
        grid.appendChild(tile);
    });
}

function toggleBlockPicker() {
    if (isSurvivalRulesMode()) {
        game.showNotification(
            isSkyblockMode()
                ? 'Mode SkyBlock: kumpulkan blok & bahan dari pulau lalu buka Tas [E].'
                : 'Mode Survival: kumpulkan blok dari 1 Blok & buka Tas [E].'
        );
        return;
    }
    const modal = document.getElementById('block-picker-modal');
    if (!modal) return;
    if (modal.style.display !== 'none') {
        closeAllGameplayModals(true);
    } else {
        openGameplayModal('block-picker-modal');
        renderBlockPicker();
    }
}

document.getElementById('open-block-picker-btn')?.addEventListener('click', toggleBlockPicker);
document.getElementById('close-picker-btn')?.addEventListener('click', () => closeAllGameplayModals(true));
document.querySelectorAll('#picker-category-tabs .filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('#picker-category-tabs .filter-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activePickerCategory = tab.getAttribute('data-cat') || 'all';
        renderBlockPicker();
    });
});

// ==========================================
// CHARACTER ON/OFF SWITCH SETTINGS (DEFAULT ALL OFF)
// ==========================================

let activeCharacterGroup = 'all';
let characterSearchQuery = '';

function loadCharacterSettings() {
    try {
        const raw = localStorage.getItem(CHARACTER_SETTINGS_KEY);
        if (!raw) return createDefaultCharacterSettings();
        return normalizeCharacterSettings(JSON.parse(raw));
    } catch {
        return createDefaultCharacterSettings();
    }
}

let characterSettings = loadCharacterSettings();

function saveCharacterSettings() {
    try {
        localStorage.setItem(CHARACTER_SETTINGS_KEY, JSON.stringify(characterSettings));
    } catch (err) {
        console.error('Failed to save character settings:', err);
    }
}

function isCharacterEnabled(type) {
    return Boolean(characterSettings[type]);
}

function despawnCharacterType(type) {
    for (let i = game.mobs.length - 1; i >= 0; i--) {
        const mob = game.mobs[i];
        if (mob && mob.type === type) {
            mob.cleanupMesh?.();
            game.mobs.splice(i, 1);
        }
    }
}

function syncPlayerSkinLabels() {
    const skinType = player?.characterSkin || 'steve';
    const meta = CHARACTER_BY_TYPE.get(skinType);
    const label = meta ? meta.name : skinType;
    const overlaySkinName = document.getElementById('overlay-skin-name');
    if (overlaySkinName) overlaySkinName.textContent = label;
    const invSkinName = document.getElementById('player-skin-label');
    if (invSkinName) invSkinName.textContent = label;
}

function renderCharacterToggleUI() {
    const activeCount = countEnabledCharacters(characterSettings);
    const totalCount = CHARACTER_ROSTER.length;

    const countPill = document.getElementById('overlay-characters-count');
    if (countPill) {
        countPill.textContent = `${activeCount}/${totalCount}`;
        countPill.classList.toggle('has-active', activeCount > 0);
    }

    syncPlayerSkinLabels();

    const activeBadge = document.getElementById('characters-active-badge');
    const isPlayerTab = activeCharactersTab === 'player';
    if (activeBadge) {
        if (isPlayerTab) {
            const meta = CHARACTER_BY_TYPE.get(player?.characterSkin || 'steve');
            activeBadge.textContent = `Aktif: ${meta?.name || 'Steve'}`;
            activeBadge.classList.add('emerald');
        } else {
            activeBadge.textContent = `${activeCount} / ${totalCount} Aktif`;
            activeBadge.classList.toggle('emerald', activeCount > 0);
        }
    }

    const bulkActions = document.querySelector('#characters-modal .characters-bulk-actions');
    if (bulkActions) {
        bulkActions.style.display = isPlayerTab ? 'none' : 'inline-flex';
    }

    const tabPlayer = document.getElementById('char-tab-player');
    const tabSpawn = document.getElementById('char-tab-spawn');
    if (tabPlayer && tabSpawn) {
        tabPlayer.classList.toggle('active', isPlayerTab);
        tabPlayer.setAttribute('aria-selected', isPlayerTab ? 'true' : 'false');
        tabSpawn.classList.toggle('active', !isPlayerTab);
        tabSpawn.setAttribute('aria-selected', !isPlayerTab ? 'true' : 'false');
    }

    const footerTip = document.querySelector('#characters-modal .modal-footer .info-tip');
    if (footerTip) {
        footerTip.textContent = isPlayerTab
            ? 'Pilih karakter (pintasan K). Gunakan V/F5 untuk POV, tahan C atau Alt+Mouse untuk putar 360°.'
            : 'Semua karakter bawaan OFF. Nyalakan karakter yang ingin dimunculkan di dunia.';
    }

    const grid = document.getElementById('characters-toggle-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const query = characterSearchQuery.trim().toLowerCase();

    CHARACTER_ROSTER.forEach(entry => {
        if (activeCharacterGroup !== 'all' && entry.group !== activeCharacterGroup) return;
        if (query && !entry.name.toLowerCase().includes(query) && !entry.role.toLowerCase().includes(query) && !entry.type.toLowerCase().includes(query)) return;
        const btn = document.createElement('button');
        btn.type = 'button';

        if (isPlayerTab) {
            const isActiveSkin = (player?.characterSkin || 'steve') === entry.type;
            btn.className = 'character-toggle-card' + (isActiveSkin ? ' is-on is-player-skin' : '');
            btn.setAttribute('aria-pressed', isActiveSkin ? 'true' : 'false');
            btn.innerHTML = `
                <span class="char-card-left">
                    <span class="char-swatch" style="background:${entry.color};"></span>
                    <span class="char-meta">
                        <span class="char-name">${entry.name}</span>
                        <span class="char-role">${entry.role}</span>
                    </span>
                </span>
                <span class="toggle-pill">${isActiveSkin ? 'AKTIF' : 'PAKAI'}</span>
            `;
            btn.addEventListener('click', () => {
                sounds.playClickSound();
                const MobCls = ALL_CHARACTER_CLASSES[entry.type];
                player.setCharacterSkin(entry.type, MobCls);
                const inGameNow = document.body.classList.contains('in-game');
                if (inGameNow) {
                    if (player.cameraMode === 'first') {
                        player.setCameraMode('third_front', true);
                    }
                    player.updateCameraVisuals?.(0.016, 0);
                    gameRenderer.render();
                    const modal = document.getElementById('characters-modal');
                    if (modal) modal.style.display = 'none';
                    syncPlayerSkinLabels();
                    if (!player.isTouch) {
                        player.controls.lock?.();
                    }
                } else {
                    gameRenderer.render();
                    renderCharacterToggleUI();
                }
            });
        } else {
            const enabled = isCharacterEnabled(entry.type);
            btn.className = 'character-toggle-card' + (enabled ? ' is-on' : '');
            btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
            btn.innerHTML = `
                <span class="char-card-left">
                    <span class="char-swatch" style="background:${entry.color};"></span>
                    <span class="char-meta">
                        <span class="char-name">${entry.name}</span>
                        <span class="char-role">${entry.role}</span>
                    </span>
                </span>
                <span class="toggle-pill">${enabled ? 'ON' : 'OFF'}</span>
            `;
            btn.addEventListener('click', () => {
                sounds.playClickSound();
                setCharacterEnabled(entry.type, !isCharacterEnabled(entry.type));
            });
        }
        grid.appendChild(btn);
    });
}

function setCharacterEnabled(type, enabled) {
    const nextEnabled = Boolean(enabled);
    characterSettings[type] = nextEnabled;
    saveCharacterSettings();

    if (hasGameStarted) {
        if (nextEnabled) {
            const exists = game.mobs.some(m => m.type === type);
            if (!exists) {
                spawnMob(type);
            }
        } else {
            despawnCharacterType(type);
        }
        if (!document.body.classList.contains('in-game')) {
            gameRenderer.render();
        }
    }

    renderCharacterToggleUI();
}

function applyBulkCharacterToggle(enabled) {
    const nextEnabled = Boolean(enabled);
    characterSettings = setAllCharactersEnabled(characterSettings, nextEnabled);
    saveCharacterSettings();

    if (hasGameStarted) {
        if (!nextEnabled) {
            for (let i = game.mobs.length - 1; i >= 0; i--) {
                const mob = game.mobs[i];
                if (mob && mob.type !== 'minecart') {
                    mob.cleanupMesh?.();
                    game.mobs.splice(i, 1);
                }
            }
        } else {
            spawnInitialMobs();
        }
        if (!document.body.classList.contains('in-game')) {
            gameRenderer.render();
        }
    }

    renderCharacterToggleUI();
    game.showNotification(nextEnabled ? 'Semua karakter diaktifkan.' : 'Semua karakter dimatikan.');
}

function openCharactersModal(tab = 'spawn') {
    const modal = document.getElementById('characters-modal');
    if (!modal) return;
    activeCharactersTab = tab === 'player' ? 'player' : 'spawn';
    characterSearchQuery = '';
    const searchInput = document.getElementById('character-search-input');
    if (searchInput) searchInput.value = '';
    if (document.body.classList.contains('in-game')) {
        openGameplayModal('characters-modal');
    } else {
        modal.style.display = 'flex';
    }
    renderCharacterToggleUI();
    if (!player.isTouch && searchInput) {
        setTimeout(() => searchInput.focus(), 20);
    }
}

function closeCharactersModal() {
    const modal = document.getElementById('characters-modal');
    if (modal) modal.style.display = 'none';
    if (document.body.classList.contains('in-game') && !isGameplayModalOpen() && !player.isTouch) {
        player.controls.lock?.();
    }
}

document.getElementById('character-search-input')?.addEventListener('input', (e) => {
    characterSearchQuery = e.target.value || '';
    renderCharacterToggleUI();
});
document.getElementById('character-search-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && activeCharactersTab === 'player') {
        const firstCard = document.querySelector('#characters-toggle-grid .character-toggle-card');
        if (firstCard) {
            e.preventDefault();
            firstCard.click();
        }
    }
});

document.getElementById('overlay-skin-btn')?.addEventListener('click', () => {
    sounds.playClickSound();
    openCharactersModal('player');
});
document.getElementById('overlay-characters-btn')?.addEventListener('click', () => {
    sounds.playClickSound();
    openCharactersModal('spawn');
});
document.getElementById('inventory-skin-btn')?.addEventListener('click', () => {
    sounds.playClickSound();
    closeAllGameplayModals(false);
    openCharactersModal('player');
});
document.getElementById('char-tab-player')?.addEventListener('click', () => {
    sounds.playClickSound();
    activeCharactersTab = 'player';
    renderCharacterToggleUI();
});
document.getElementById('char-tab-spawn')?.addEventListener('click', () => {
    sounds.playClickSound();
    activeCharactersTab = 'spawn';
    renderCharacterToggleUI();
});
document.getElementById('close-characters-btn')?.addEventListener('click', closeCharactersModal);
document.getElementById('characters-modal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
        closeCharactersModal();
    }
});
document.querySelectorAll('#characters-category-tabs .filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('#characters-category-tabs .filter-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeCharacterGroup = tab.getAttribute('data-char-group') || 'all';
        renderCharacterToggleUI();
    });
});
document.getElementById('characters-all-on-btn')?.addEventListener('click', () => {
    sounds.playClickSound();
    applyBulkCharacterToggle(true);
});
document.getElementById('characters-all-off-btn')?.addEventListener('click', () => {
    sounds.playClickSound();
    applyBulkCharacterToggle(false);
});
renderCharacterToggleUI();

document.querySelectorAll('#game-mode-switch .mode-pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const nextMode = btn.getAttribute('data-mode');
        if (nextMode && nextMode !== gameMode) {
            sounds.playClickSound();
            switchGameMode(nextMode);
        }
    });
});

window.addEventListener('contextmenu', (e) => e.preventDefault(), { capture: true });
window.addEventListener('wheel', (e) => {
    if (e.ctrlKey) e.preventDefault();
}, { passive: false });

// ==========================================
// TARGETING & CONTEXTUAL HUD MORPHING
// ==========================================

const raycaster = new THREE.Raycaster();
const screenCenter = new THREE.Vector2(0, 0);
const lookDirVec = new THREE.Vector3();

let activePlantTarget = null;
const contextPromptEl = document.getElementById('context-prompt');
const mobilePrimaryBtn = document.getElementById('mobile-btn-primary');
const mobileSecondaryBtn = document.getElementById('mobile-btn-secondary');
const mobileAuxBtn = document.getElementById('mobile-btn-aux');
const mobileMinecartBtn = document.getElementById('mobile-minecart-btn');
const mobileMinecartLabel = document.getElementById('mobile-minecart-label');
const mobilePrimaryIcon = document.getElementById('mobile-icon-primary');
const mobileSecondaryIcon = document.getElementById('mobile-icon-secondary');
const mobileAuxIcon = document.getElementById('mobile-icon-aux');

let lastPrimaryIconName = 'pickaxe';
let lastSecondaryIconName = 'box';
let lastAuxIconName = 'radiation';
let lastPromptText = '';

const INTERACTIVE_PROMPT_LABELS = {
    chest: '[Klik Kanan / .] Buka Peti',
    crafting: '[Klik Kanan / .] Meja Crafting',
    enchanting_table: '[Klik Kanan / .] Meja Enchant',
    end_portal_frame: '[Klik Kanan / .] Pasang Mata Ender',
    nether_portal: '[Klik Kanan / Masuk] Portal Nether',
    end_portal: '[Klik Kanan / Masuk] Portal The End',
    lever: '[Klik Kanan / .] Saklar',
    button: '[Klik Kanan / .] Tekan Tombol',
    dispenser: '[Klik Kanan / .] Aktifkan Dispenser',
    tnt: '[Klik / .] Sulut TNT',
    rail: '[Klik Kanan / .] Putar Arah Rel (pegang Rel/Alat)',
    powered_rail: '[Klik Kanan / .] Putar Arah Rel (pegang Rel/Alat)',
    laser: '[Klik Kanan / .] Putar Arah Laser'
};

const RIDEABLE_INTERACT_BLOCKS = new Set(['lever', 'button', 'dispenser', 'tnt', 'nether_portal', 'end_portal']);

function findNearestBoardableMinecart(maxDist = 3.8) {
    let best = null;
    let bestDist = maxDist;
    for (const mob of game.mobs) {
        if (!mob || mob.type !== 'minecart' || mob.rider) continue;
        const d = player.position.distanceTo(mob.position);
        if (d < bestDist) {
            bestDist = d;
            best = mob;
        }
    }
    return best;
}

function mountMinecart(cart) {
    if (!cart || cart.rider) return false;
    cart.rider = player;
    player.ridingMinecart = cart;
    sounds.playClickSound();
    game.showNotification('Menaiki Minecart. Gunakan W/S untuk melaju, Spasi / Enter untuk turun.');
    return true;
}

function tryActivateNetherPortalAround(cx, cy, cz) {
    const probes = [];
    for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
                probes.push({ x: cx + dx, y: cy + dy, z: cz + dz });
            }
        }
    }
    for (const p of probes) {
        const frame = findNetherPortalFrame(world.boundGetBlockAt, p.x, p.y, p.z);
        if (!frame) continue;
        const portalType = `nether_portal_${frame.axis}`;
        let litAny = false;
        for (const cell of frame.interior) {
            if (world.getBlockAt(cell.x, cell.y, cell.z) !== portalType) {
                world.addBlock(cell.x, cell.y, cell.z, portalType, true, true);
                litAny = true;
            }
        }
        if (litAny) {
            world.updateMesh();
            sounds.playEnchantSound();
            for (const cell of frame.interior) {
                world.spawnCropParticles(cell.x, cell.y + 0.5, cell.z, 0xc084fc);
            }
            game.showNotification('Portal Nether menyala! Masuki portal atau klik kanan untuk berpindah ke Nether.');
            return true;
        }
    }
    return false;
}

function cleanupBrokenNetherPortalsAround(cx, cy, cz) {
    const queue = [];
    const visited = new Set();
    for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
                const bx = cx + dx;
                const by = cy + dy;
                const bz = cz + dz;
                if (normalizeBlockType(world.getBlockAt(bx, by, bz)) === 'nether_portal') {
                    const key = `${bx},${by},${bz}`;
                    if (!visited.has(key)) {
                        visited.add(key);
                        queue.push({ x: bx, y: by, z: bz });
                    }
                }
            }
        }
    }
    const toClear = [];
    while (queue.length > 0) {
        const cur = queue.shift();
        if (!findNetherPortalFrame(world.boundGetBlockAt, cur.x, cur.y, cur.z)) {
            toClear.push(cur);
        }
        for (const d of Object.values(DIRECTION_VECTORS)) {
            const nx = cur.x + d.x;
            const ny = cur.y + d.y;
            const nz = cur.z + d.z;
            const key = `${nx},${ny},${nz}`;
            if (visited.has(key)) continue;
            if (normalizeBlockType(world.getBlockAt(nx, ny, nz)) === 'nether_portal') {
                visited.add(key);
                queue.push({ x: nx, y: ny, z: nz });
            }
        }
    }
    if (toClear.length > 0) {
        for (const pt of toClear) {
            world.removeBlock(pt.x, pt.y, pt.z, true, true);
        }
        world.updateMesh();
    }
}

function findEndPortalRingNear(fx, fy, fz) {
    for (const [ox, oz] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const ring = findCompletedEndPortalRing(world.boundGetBlockAt, fx + ox, fy, fz + oz);
        if (ring) return ring;
    }
    return null;
}

function isEndPortalCellInCompletedRing(bx, by, bz) {
    for (let step = 1; step <= 4; step++) {
        if (world.getBlockAt(bx - step, by, bz) !== 'end_portal_frame_on') continue;
        const ring = findCompletedEndPortalRing(world.boundGetBlockAt, bx - step, by, bz);
        if (ring && ring.interior.some(c => c.x === bx && c.y === by && c.z === bz)) {
            return true;
        }
    }
    return false;
}

function cleanupBrokenEndPortalsAround(cx, cy, cz) {
    let changed = false;
    for (let dx = -5; dx <= 5; dx++) {
        for (let dz = -5; dz <= 5; dz++) {
            const bx = cx + dx;
            const bz = cz + dz;
            if (normalizeBlockType(world.getBlockAt(bx, cy, bz)) !== 'end_portal') continue;
            if (!isEndPortalCellInCompletedRing(bx, cy, bz)) {
                world.removeBlock(bx, cy, bz, true, true);
                changed = true;
            }
        }
    }
    if (changed) {
        world.updateMesh();
    }
}

function travelToDimension(targetDimension) {
    if (!targetDimension || targetDimension === currentDimension) return;
    saveAllState(true);

    game.mobs.forEach(mob => mob.cleanupMesh?.());
    game.mobs = [];
    game.tnts.forEach(tnt => tnt.cleanup?.());
    game.tnts = [];
    game.fallingBlocks.forEach(fb => fb.cleanup?.());
    game.fallingBlocks = [];
    game.arrows.forEach(arr => arr.destroy?.());
    game.arrows = [];
    player.ridingMinecart = null;

    if (currentDimension === 'overworld') {
        overworldReturnPos = { x: player.position.x, y: player.position.y, z: player.position.z };
    }
    currentDimension = targetDimension;

    const keys = getModeStorageKeys(gameMode, currentDimension);
    const loadedWorld = world.load(keys.world);
    if (loadedWorld) {
        try {
            const savedChests = localStorage.getItem(keys.chests);
            game.chests = savedChests ? JSON.parse(savedChests) : {};
        } catch {
            game.chests = {};
        }
    } else {
        game.chests = {};
        if (currentDimension === 'nether') {
            world.generateNetherTerrain();
        } else if (currentDimension === 'end') {
            world.generateEndTerrain();
        } else if (gameMode === GAME_MODES.SURVIVAL) {
            world.generateOneBlockTerrain('grass');
        } else if (gameMode === GAME_MODES.SKYBLOCK) {
            world.generateSkyblockTerrain();
        } else {
            world.generateOpenWorld();
        }
        world.save(keys.world);
    }

    gameRenderer.setDimensionTheme(currentDimension);
    updateDimensionBadgeUI();

    if (currentDimension === 'nether' || currentDimension === 'end') {
        const landX = 0;
        const landZ = currentDimension === 'end' ? 4.5 : 1.8;
        let landY = 7;
        for (let y = world.height - 4; y >= 1; y--) {
            if (isSolidBlock(world.getBlockAt(landX, y, Math.round(landZ)))) {
                landY = y + 0.6;
                break;
            }
        }
        player.position.set(landX, landY, landZ);
    } else if (overworldReturnPos) {
        player.position.set(overworldReturnPos.x, overworldReturnPos.y, overworldReturnPos.z + 1.8);
    } else {
        player.respawn();
    }
    if (world.isInfinite) {
        world.updateChunksAround(player.position.x, player.position.z, true);
    }
    player.velocity.set(0, 0, 0);
    player.camera.position.set(player.position.x, player.position.y + player.eyeHeight, player.position.z);

    portalChargeTimer = 0;
    portalCooldown = 3.2;
    syncLaserBeams();
    if (hasGameStarted) {
        spawnInitialMobs();
        if (currentDimension === 'nether' && !game.mobs.some(m => m.type === 'blaze')) {
            if (!isCharacterEnabled('blaze')) {
                characterSettings.blaze = true;
                saveCharacterSettings();
                renderCharacterToggleUI();
            }
            game.mobs.push(new Blaze(14.0, 9.5, -2.0, scene, world, game));
            game.mobs.push(new Blaze(16.0, 9.5, 3.0, scene, world, game));
        } else if (currentDimension === 'end' && !game.mobs.some(m => m.type === 'enderdragon')) {
            if (!isCharacterEnabled('enderdragon')) {
                characterSettings.enderdragon = true;
                saveCharacterSettings();
                renderCharacterToggleUI();
            }
            game.mobs.push(new EnderDragon(0, 15.0, -6.0, scene, world, game));
        }
    }
    sounds.playEnchantSound();
    const flashColor = currentDimension === 'nether'
        ? 'rgba(168, 85, 247, 0.45)'
        : (currentDimension === 'end' ? 'rgba(45, 212, 191, 0.45)' : 'rgba(56, 189, 248, 0.35)');
    flashScreen(flashColor, 120, 350);
    const arrivalMsg = currentDimension === 'nether'
        ? 'Selamat datang di Dunia Nether! Waspadai Blaze di benteng dan gunakan portal untuk kembali.'
        : (currentDimension === 'end'
            ? 'Selamat datang di Dunia The End! Kalahkan Ender Dragon dan kembali lewat Portal.'
            : 'Kembali ke Dunia Overworld!');
    game.showNotification(arrivalMsg);
}

function findPortalTypeAtPlayer() {
    const px = player.position.x;
    const pz = player.position.z;
    const checkHeights = [
        Math.round(player.position.y - 0.35),
        Math.round(player.position.y + 0.25),
        Math.round(player.position.y + 1.2)
    ];
    for (const dx of [-0.28, 0, 0.28]) {
        for (const dz of [-0.28, 0, 0.28]) {
            const gx = Math.round(px + dx);
            const gz = Math.round(pz + dz);
            for (const gy of checkHeights) {
                const base = normalizeBlockType(world.getBlockAt(gx, gy, gz));
                if (base === 'end_portal' || base === 'nether_portal') {
                    return base;
                }
            }
        }
    }
    return null;
}

function checkNetherPortalTeleport(dt) {
    if (currentDimension === 'end' && player.position.y < -6) {
        player.position.set(0, 8.0, 4.5);
        player.velocity.set(0, 0, 0);
        game.showNotification('Terjatuh di The End — kembali ke pulau utama!');
        return;
    }

    if (portalCooldown > 0) {
        portalCooldown = Math.max(0, portalCooldown - dt);
        portalChargeTimer = 0;
        return;
    }

    const portalType = findPortalTypeAtPlayer();
    if (portalType) {
        portalChargeTimer += dt;
        if (portalChargeTimer >= 0.28) {
            if (portalType === 'end_portal') {
                travelToDimension(currentDimension === 'end' ? 'overworld' : 'end');
            } else {
                travelToDimension(currentDimension === 'nether' ? 'overworld' : 'nether');
            }
        }
    } else {
        portalChargeTimer = Math.max(0, portalChargeTimer - dt * 2.0);
    }
}

function syncContextualHUD(target) {
    // 1. Primary Mobile Arc Button: Swords on attackable Mob, Pickaxe otherwise
    const targetMobType = target?.type === 'mob' ? target.mob.type : null;
    const isFriend = Boolean(target?.type === 'mob' && target.mob.isFriendly);
    const isMob = target?.type === 'mob' && targetMobType !== 'minecart' && !isFriend;
    const nextPrimaryIcon = isMob ? 'swords' : 'pickaxe';
    if (nextPrimaryIcon !== lastPrimaryIconName && mobilePrimaryIcon) {
        mobilePrimaryIcon.innerHTML = svgIcon(nextPrimaryIcon, 22);
        lastPrimaryIconName = nextPrimaryIcon;
    }
    mobilePrimaryBtn?.classList.toggle('target-mob', isMob);

    // 2. Secondary Mobile Arc Button & Crosshair Prompt
    let promptText = '';
    let isInteractive = false;
    let isCartPrompt = false;

    if (player.ridingMinecart) {
        const rideBase = target?.type === 'block' ? normalizeBlockType(target.blockType) : null;
        if (rideBase && RIDEABLE_INTERACT_BLOCKS.has(rideBase) && INTERACTIVE_PROMPT_LABELS[rideBase]) {
            promptText = INTERACTIVE_PROMPT_LABELS[rideBase];
            isInteractive = true;
            isCartPrompt = false;
        } else {
            promptText = '[Spasi / Enter] Turun Minecart';
            isInteractive = true;
            isCartPrompt = true;
        }
    } else if (isFriend) {
        const meta = CHARACTER_BY_TYPE.get(targetMobType);
        promptText = meta ? `${meta.name} (${meta.role})` : 'Teman';
    } else if (target?.type === 'mob' && targetMobType === 'minecart') {
        promptText = '[Klik Kanan / Enter] Naiki Minecart';
        isInteractive = true;
        isCartPrompt = true;
    } else if (target?.type === 'block') {
        const base = normalizeBlockType(target.blockType);
        if (base === 'end_portal_frame') {
            const activeItem = getActiveHeldItem()?.type || selectedBlockType;
            if (parseBlockState(target.blockType).active) {
                promptText = 'End Portal Frame (Mata Ender Aktif)';
            } else if (activeItem === 'eye_of_ender') {
                promptText = '[Klik Kanan / .] Pasang Mata Ender';
                isInteractive = true;
            } else {
                promptText = 'Pegang Mata Ender untuk mengaktifkan';
            }
        } else if (INTERACTIVE_PROMPT_LABELS[base]) {
            promptText = INTERACTIVE_PROMPT_LABELS[base];
            isInteractive = true;
        } else if (activePlantTarget) {
            promptText = '[P] Tanam Benih Gandum';
        }
    }

    if (!promptText && findNearestBoardableMinecart(3.2)) {
        promptText = '[Klik Kanan / Enter] Naiki Minecart';
        isInteractive = true;
        isCartPrompt = true;
    }

    if (!promptText) {
        const activeItem = getActiveHeldItem()?.type || selectedBlockType;
        if (activeItem?.startsWith('spawn_')) {
            promptText = `[Klik Kiri/Kanan] Lempar ${getItemName(activeItem)}`;
        }
    }

    const nextSecondaryIcon = isCartPrompt ? 'cart' : (isInteractive ? 'hand' : 'box');
    if (nextSecondaryIcon !== lastSecondaryIconName && mobileSecondaryIcon) {
        mobileSecondaryIcon.innerHTML = svgIcon(nextSecondaryIcon, 20);
        lastSecondaryIconName = nextSecondaryIcon;
    }
    mobileSecondaryBtn?.classList.toggle('target-interact', isInteractive);

    // 3. Aux Mobile Arc Button: Sprout on empty Farmland, Radiation (Senapan Nuklir) otherwise
    const canPlant = activePlantTarget !== null;
    const nextAuxIcon = canPlant ? 'sprout' : 'radiation';
    if (nextAuxIcon !== lastAuxIconName && mobileAuxIcon) {
        mobileAuxIcon.innerHTML = svgIcon(nextAuxIcon, 19);
        lastAuxIconName = nextAuxIcon;
    }
    mobileAuxBtn?.classList.toggle('target-plant', canPlant);

    // 4. Mobile One-Tap Minecart Boarding Pill
    if (mobileMinecartBtn && mobileMinecartLabel) {
        const showMobile = (player.isTouch || window.innerWidth <= 950) && document.body.classList.contains('in-game');
        if (showMobile && player.ridingMinecart) {
            mobileMinecartBtn.style.display = 'inline-flex';
            mobileMinecartBtn.classList.add('is-riding');
            mobileMinecartLabel.textContent = 'Turun Minecart';
        } else if (showMobile && findNearestBoardableMinecart(4.8)) {
            mobileMinecartBtn.style.display = 'inline-flex';
            mobileMinecartBtn.classList.remove('is-riding');
            mobileMinecartLabel.textContent = 'Naik Minecart';
        } else {
            mobileMinecartBtn.style.display = 'none';
        }
    }

    // 5. Desktop/Center Crosshair Context Label
    if (contextPromptEl && promptText !== lastPromptText) {
        contextPromptEl.textContent = promptText;
        contextPromptEl.classList.toggle('visible', promptText.length > 0);
        lastPromptText = promptText;
    }
}

function plantSeed() {
    if (!activePlantTarget) return false;
    const { x, y, z } = activePlantTarget;
    world.addBlock(x, y + 1, z, 'crop');
    game.showNotification('Benih gandum ditanam.');
    return true;
}

const eyeOriginVec = new THREE.Vector3();

function updateTargeting() {
    if ((!player.controls.isLocked && !player.isTouch) || isAnyOverlayOpen()) {
        world.setHighlightPosition(null);
        activePlantTarget = null;
        syncContextualHUD(null);
        return null;
    }

    player.getEyePosition(eyeOriginVec);
    camera.getWorldDirection(lookDirVec);
    raycaster.set(eyeOriginVec, lookDirVec);

    const mobMeshes = game.mobs
        .filter(mob => mob !== player.ridingMinecart)
        .map(mob => mob.mesh);
    const mobIntersects = mobMeshes.length > 0 ? raycaster.intersectObjects(mobMeshes, true) : [];
    const closestMob = mobIntersects.length > 0 ? mobIntersects[0] : null;

    const blockHit = world.raycastBlock(eyeOriginVec, lookDirVec, 6.0);

    if (closestMob && closestMob.distance < 6.0) {
        let targetedMob = null;
        for (const mob of game.mobs) {
            let obj = closestMob.object;
            while (obj) {
                if (obj === mob.mesh) {
                    targetedMob = mob;
                    break;
                }
                obj = obj.parent;
            }
            if (targetedMob) break;
        }
        const maxMobRange = targetedMob?.type === 'minecart' ? 6.0 : 5.0;
        if (targetedMob && closestMob.distance < maxMobRange && (!blockHit || closestMob.distance <= blockHit.distance + (targetedMob.type === 'minecart' ? 0.65 : 0))) {
            world.setHighlightPosition(null);
            activePlantTarget = null;
            const res = { type: 'mob', mob: targetedMob };
            syncContextualHUD(res);
            return res;
        }
    }

    if (blockHit) {
        const targetPos = blockHit.position;
        for (const mob of game.mobs) {
            if (!mob || mob.type !== 'minecart' || mob.rider) continue;
            const horiz = Math.hypot(mob.position.x - targetPos.x, mob.position.z - targetPos.z);
            const vert = Math.abs(mob.position.y - targetPos.y);
            if (horiz <= 1.25 && vert <= 1.35) {
                world.setHighlightPosition(null);
                activePlantTarget = null;
                const res = { type: 'mob', mob };
                syncContextualHUD(res);
                return res;
            }
        }
        world.setHighlightPosition(targetPos);

        if (blockHit.blockType === 'farmland' && !world.getBlockAt(targetPos.x, targetPos.y + 1, targetPos.z)) {
            activePlantTarget = targetPos;
        } else {
            activePlantTarget = null;
        }

        const res = { type: 'block', targetPos, normal: blockHit.normal, blockType: blockHit.blockType };
        syncContextualHUD(res);
        return res;
    }

    world.setHighlightPosition(null);
    activePlantTarget = null;
    syncContextualHUD(null);
    return null;
}

// ==========================================
// COMBAT, MINING & BUILDING ACTIONS
// ==========================================

function grantPlayerXp(amount) {
    if (!player || amount <= 0) return;
    const res = grantXpToState(player, amount);
    updateXpUI();
    if (res.leveledUp) {
        sounds.playEnchantSound();
        game.showNotification(`Level XP naik ke Lv. ${player.xpLevel}.`);
    }
}

function addItemToInventory(type, count = 1, extra = {}) {
    if (!player || !player.inventory) return false;
    const leftover = insertItemIntoSlots(player.inventory, { type, count, ...extra });
    updateInventoryUI();
    if (leftover > 0) {
        game.showNotification('Tas penuh.');
        return false;
    }
    return true;
}

function performAttack(mob) {
    if (!mob) return;

    if (mob.isFriendly) {
        sounds.playClickSound();
        const meta = CHARACTER_BY_TYPE.get(mob.type);
        const displayName = meta ? meta.name : mob.type;
        game.showNotification(mob.type === 'penduduk' ? `${displayName} adalah warga ramah!` : `${displayName} adalah temanmu!`);
        return;
    }

    if (mob.type === 'minecart') {
        sounds.playDigSound();
        addItemToInventory('minecart', 1);
        if (player.ridingMinecart === mob) {
            player.ridingMinecart = null;
        }
        mob.cleanupMesh();
        const idx = game.mobs.indexOf(mob);
        if (idx !== -1) game.mobs.splice(idx, 1);
        game.showNotification('Minecart diambil kembali ke Tas.');
        return;
    }

    const held = getActiveHeldItem();
    const stats = getMeleeStats(held);
    mob.takeDamage(stats.damage);

    if (stats.lifeSteal > 0) {
        player.heal(stats.lifeSteal);
    }
    if (hasAnyEnchant(held)) {
        world.spawnBlockBreakParticles(
            mob.position.x,
            mob.position.y + 0.9,
            mob.position.z,
            'ender',
            stats.isFire ? 0xf97316 : 0xc084fc
        );
    }

    const pushDir = mob.position.clone().sub(player.position).setY(0.25).normalize();
    mob.velocity.addScaledVector(pushDir, stats.knockback);
}

function shootPlayerArrow() {
    const bowItem = findPlayerBowItem();
    if (isSurvivalRulesMode() && !bowItem) {
        sounds.playClickSound();
        game.showNotification('Rakit Senapan Nuklir di Meja Crafting terlebih dahulu.');
        return;
    }
    const startPos = player.getEyePosition(new THREE.Vector3());
    const targetDir = new THREE.Vector3();
    camera.getWorldDirection(targetDir);
    startPos.addScaledVector(targetDir, 0.5);
    const targetPos = startPos.clone().addScaledVector(targetDir, 10.0);

    const bowStats = getBowStats(bowItem);
    const arrow = new Arrow(startPos, targetPos, scene, world, game, 'player', bowStats);
    game.arrows.push(arrow);
    sounds.playNuclearShotSound();
    flashScreen('rgba(132, 204, 22, 0.14)', 45, 110);
}

function triggerLuckyEvent(x, y, z) {
    const events = ['wealth', 'heal', 'tnt', 'enchant'];
    if (isCharacterEnabled('irongolem')) events.push('golem');
    if (isCharacterEnabled('zombie') || isCharacterEnabled('skeleton')) events.push('mobs');
    const choice = events[Math.floor(Math.random() * events.length)];
    sounds.playClickSound();

    if (choice === 'wealth') {
        game.showNotification('Lucky Block: Hujan blok mulia.');
        const bTypes = ['diamond', 'emerald', 'quartz'];
        for (let i = 0; i < 4; i++) {
            const dx = Math.floor((Math.random() - 0.5) * 4);
            const dz = Math.floor((Math.random() - 0.5) * 4);
            const dy = 2 + Math.floor(Math.random() * 3);
            const rx = x + dx;
            const ry = y + dy;
            const rz = z + dz;
            world.addBlock(rx, ry, rz, bTypes[Math.floor(Math.random() * bTypes.length)]);
            onWorldTopologyChanged(rx, ry, rz);
        }
    } else if (choice === 'heal') {
        player.health = player.maxHealth;
        updateHealthUI();
        game.showNotification('Lucky Block: HP pulih penuh.');
    } else if (choice === 'golem') {
        game.mobs.push(new IronGolem(x, y + 1.5, z, scene, world, game));
        game.showNotification('Lucky Block: Iron Golem pelindung muncul.');
    } else if (choice === 'tnt') {
        const primedTnt = new PrimedTNT(x, y + 0.5, z, scene, world, game);
        primedTnt.fuse = 1.2;
        game.tnts.push(primedTnt);
        game.showNotification('Lucky Block: Jebakan TNT menyala.');
    } else if (choice === 'enchant') {
        const ids = Object.keys(ENCHANTMENTS);
        const pick = ids[Math.floor(Math.random() * ids.length)];
        const lvl = Math.min(ENCHANTMENTS[pick].maxLevel, 1 + Math.floor(Math.random() * 2));
        addItemToInventory('enchanted_book', 1, {
            enchants: { [pick]: lvl },
            enchant: { id: pick, level: lvl }
        });
        addItemToInventory('lapis', 6);
        grantPlayerXp(15);
        sounds.playEnchantSound();
        game.showNotification(`Lucky Block: Buku Enchant ${ENCHANTMENTS[pick].name} ${ROMAN_NUMERALS[lvl]} dan 6 Lapis Lazuli.`);
    } else {
        const ambush = [];
        if (isCharacterEnabled('zombie')) ambush.push(new Zombie(x - 1, y + 1.2, z, scene, world, game));
        if (isCharacterEnabled('skeleton')) ambush.push(new Skeleton(x + 1, y + 1.2, z, scene, world, game));
        if (ambush.length > 0) {
            game.mobs.push(...ambush);
            game.showNotification('Lucky Block: Penyergapan monster.');
        }
    }
}

function breakSingleBlockAt(tx, ty, tz, mining, isSplash = false, suppressMeshUpdate = false) {
    const blockType = world.getBlockAt(tx, ty, tz);
    if (!blockType) return false;

    const baseType = normalizeBlockType(blockType);
    if (!isBreakableBlock(baseType)) {
        if (!isSplash) {
            sounds.playClickSound();
            game.showNotification('Bedrock tidak bisa digali! Gunakan ledakan TNT untuk menghancurkannya.');
        }
        return false;
    }
    if (isSplash) {
        if (ty <= 0 || baseType === 'bedrock' || baseType === 'water' || baseType === 'lava' || baseType === 'piston_head' || baseType === 'nether_portal' || baseType === 'end_portal') {
            return false;
        }
    }

    if (baseType === 'tnt') {
        world.removeBlock(tx, ty, tz, true, suppressMeshUpdate);
        game.tnts.push(new PrimedTNT(tx, ty, tz, scene, world, game));
        onWorldTopologyChanged(tx, ty, tz);
        return true;
    }

    if (baseType === 'piston_head') {
        const parsedHead = parseBlockState(blockType);
        const dir = DIRECTION_VECTORS[parsedHead.facing] || DIRECTION_VECTORS.up;
        world.removeBlock(tx, ty, tz, false, suppressMeshUpdate);
        const px = tx - dir.x;
        const py = ty - dir.y;
        const pz = tz - dir.z;
        const parentBlock = world.getBlockAt(px, py, pz);
        if (parentBlock && normalizeBlockType(parentBlock) === 'piston') {
            world.removeBlock(px, py, pz, true, suppressMeshUpdate);
            addItemToInventory('piston', 1);
            onWorldTopologyChanged(px, py, pz);
        }
        onWorldTopologyChanged(tx, ty, tz);
        return true;
    }

    let blockDestroyed = false;

    if (baseType === 'obsidian') {
        const coordKey = `${tx},${ty},${tz}`;
        game.blockHits[coordKey] = (game.blockHits[coordKey] || 0) + mining.hitPower;
        world.spawnBlockBreakParticles(tx, ty, tz, 'obsidian');
        if (!isSplash) sounds.playDigSound();

        const progress = Math.min(8, game.blockHits[coordKey]);
        if (progress >= 8) {
            world.removeBlock(tx, ty, tz, isSplash, suppressMeshUpdate);
            delete game.blockHits[coordKey];
            blockDestroyed = true;
        } else if (!isSplash) {
            game.showNotification(`Menambang Obsidian (${progress}/8)`);
        }
    } else if (baseType === 'lucky') {
        world.removeBlock(tx, ty, tz, isSplash, suppressMeshUpdate);
        triggerLuckyEvent(tx, ty, tz);
        blockDestroyed = true;
    } else {
        world.removeBlock(tx, ty, tz, isSplash, suppressMeshUpdate);
        blockDestroyed = true;
    }

    if (!blockDestroyed) return false;
    if (isRailBlock(baseType)) {
        manualRailLocks.delete(`${tx},${ty},${tz}`);
    }

    if (baseType === 'piston') {
        const parsedPiston = parseBlockState(blockType);
        if (parsedPiston.extended) {
            const dir = DIRECTION_VECTORS[parsedPiston.facing] || DIRECTION_VECTORS.up;
            const hx = tx + dir.x;
            const hy = ty + dir.y;
            const hz = tz + dir.z;
            if (normalizeBlockType(world.getBlockAt(hx, hy, hz)) === 'piston_head') {
                world.removeBlock(hx, hy, hz, true, suppressMeshUpdate);
                onWorldTopologyChanged(hx, hy, hz);
            }
        }
    }

    if (baseType === 'chest') {
        const key = `${tx},${ty},${tz}`;
        const chestInv = game.chests[key];
        if (chestInv) {
            let transferredAny = false;
            chestInv.forEach(item => {
                if (item) {
                    insertItemIntoSlots(player.inventory, item);
                    transferredAny = true;
                }
            });
            delete game.chests[key];
            updateInventoryUI();
            if (transferredAny) {
                game.showNotification('Peti dihancurkan, seluruh isinya masuk ke Tas.');
            }
        }
    }

    const xpRewards = {
        coal_ore: 2,
        iron_ore: 3,
        gold_ore: 4,
        lapis_ore: 5,
        diamond: 7,
        emerald: 7,
        obsidian: 6,
        crop: 1
    };
    if (xpRewards[baseType]) {
        grantPlayerXp(xpRewards[baseType]);
    }

    let itemToGive = baseType;
    let dropCount = 1;

    if (mining.silkTouch) {
        itemToGive = baseType;
        dropCount = 1;
    } else {
        if (baseType === 'grass') itemToGive = 'dirt';
        else if (baseType === 'coal_ore') itemToGive = 'coal';
        else if (baseType === 'iron_ore') itemToGive = 'iron_ingot';
        else if (baseType === 'gold_ore') itemToGive = 'gold_ingot';
        else if (baseType === 'lapis_ore') {
            itemToGive = 'lapis';
            dropCount = 2 + Math.floor(Math.random() * 3);
        } else if (baseType === 'bookshelf') {
            itemToGive = 'book';
            dropCount = 3;
        } else if (baseType === 'leaf') {
            const r = Math.random();
            if (r < 0.15) {
                itemToGive = 'golden_apple';
                game.showNotification('Apel Emas jatuh dari dedaunan.');
            } else if (r < 0.35) {
                itemToGive = 'crop';
            } else if (r < 0.55) {
                itemToGive = 'stick';
                dropCount = 1 + Math.floor(Math.random() * 2);
            }
        }

        if (
            mining.fortuneLevel > 0 &&
            (baseType === 'coal_ore' ||
                baseType === 'iron_ore' ||
                baseType === 'gold_ore' ||
                baseType === 'lapis_ore' ||
                baseType === 'diamond' ||
                baseType === 'emerald')
        ) {
            dropCount += Math.floor(Math.random() * (mining.fortuneLevel + 1));
        }
    }

    if (itemToGive !== 'lucky' && itemToGive !== 'end_portal' && itemToGive !== 'nether_portal') {
        addItemToInventory(itemToGive, dropCount);
    }
    if (blockType === 'end_portal_frame_on') {
        addItemToInventory('eye_of_ender', 1);
    }

    if (baseType === 'obsidian' || baseType === 'nether_portal') {
        cleanupBrokenNetherPortalsAround(tx, ty, tz);
    }
    if (baseType === 'end_portal_frame' || baseType === 'end_portal') {
        cleanupBrokenEndPortalsAround(tx, ty, tz);
    }

    if (!suppressMeshUpdate) {
        onWorldTopologyChanged(tx, ty, tz);
    }

    if (
        isOneBlockMode() &&
        tx === ONE_BLOCK_POS.x &&
        ty === ONE_BLOCK_POS.y &&
        tz === ONE_BLOCK_POS.z
    ) {
        const prevPhase = getOneBlockPhase(oneBlockMined);
        oneBlockMined++;
        const nextPhase = getOneBlockPhase(oneBlockMined);
        const nextBlock = rollOneBlockType(oneBlockMined);
        world.addBlock(ONE_BLOCK_POS.x, ONE_BLOCK_POS.y, ONE_BLOCK_POS.z, nextBlock, true);
        world.spawnCropParticles(ONE_BLOCK_POS.x, ONE_BLOCK_POS.y + 0.5, ONE_BLOCK_POS.z, 0x34d399);
        updateOneBlockBadgeUI();

        if (nextPhase.index !== prevPhase.index) {
            sounds.playEnchantSound();
            game.showNotification(`Fase 1 Blok Naik ke Fase ${nextPhase.index}: ${nextPhase.name}!`);
        }

        const bonus = rollOneBlockBonusItem(oneBlockMined);
        if (bonus) {
            addItemToInventory(bonus.type, bonus.count);
            game.showNotification(`Hadiah 1 Blok (${oneBlockMined}): +${bonus.count} ${getItemName(bonus.type)}!`);
        }
    }

    return true;
}

function handleBlockDig(targetPos, normal = null) {
    const mining = getMiningStats(getActiveHeldItem());
    if (mining.drillArea > 0) {
        const targets = getDrillTargetPositions(targetPos, normal);
        const brokenCoords = [];
        for (let i = 0; i < targets.length; i++) {
            const pt = targets[i];
            if (breakSingleBlockAt(pt.x, pt.y, pt.z, mining, i > 0, true)) {
                brokenCoords.push(pt);
            }
        }
        if (brokenCoords.length > 0) {
            world.updateMesh();
            sounds.playDigSound();
            for (const pt of brokenCoords) {
                world.spawnBlockBreakParticles(pt.x, pt.y, pt.z, 'stone');
                onWorldTopologyChanged(pt.x, pt.y, pt.z);
            }
        }
        return;
    }

    breakSingleBlockAt(targetPos.x, targetPos.y, targetPos.z, mining, false, false);
}

const SPAWN_EGG_DEFS = {
    spawn_irongolem: { mobType: 'irongolem', cls: IronGolem, yOffset: 0.5, roar: null, color: 0xcccccc, message: 'Iron Golem dipanggil.' },
    spawn_snowgolem: { mobType: 'snowgolem', cls: SnowGolem, yOffset: 0.5, roar: null, color: 0xffffff, message: 'Snow Golem dipanggil.' },
    spawn_traineater: { mobType: 'traineater', cls: TrainEater, yOffset: 0.5, roar: 'train', color: 0xdc2626, message: 'Train Eater dipanggil!' },
    spawn_seaeater: { mobType: 'seaeater', cls: SeaEater, yOffset: 0.5, roar: 'sea', color: 0x22d3ee, message: 'Sea Eater dipanggil!' },
    spawn_charles: { mobType: 'charles', cls: Charles, yOffset: 0.5, roar: 'train', color: 0xb91c1c, message: 'Charles dipanggil!' },
    spawn_infectedocean: { mobType: 'infectedocean', cls: InfectedOcean, yOffset: 0.5, roar: 'sea', color: 0x991b1b, message: 'Infected Ocean dipanggil!' },
    spawn_infectedsky: { mobType: 'infectedsky', cls: InfectedSky, skyMinY: 12.0, roar: 'sky', color: 0xe11d48, message: 'Infected Sky dipanggil di langit!' },
    spawn_jj: { mobType: 'jj', cls: JJ, yOffset: 0.5, roar: null, color: 0xef4444, message: 'JJ (Teman) dipanggil!' },
    spawn_mikey: { mobType: 'mikey', cls: Mikey, yOffset: 0.5, roar: null, color: 0x22c55e, message: 'Mikey (Teman) dipanggil!' },
    spawn_bananakid: { mobType: 'bananakid', cls: BananaKid, yOffset: 0.5, roar: null, color: 0xfacc15, message: 'BananaKid (Teman) dipanggil!' },
    spawn_carrie: { mobType: 'carrie', cls: Carrie, yOffset: 0.5, roar: null, color: 0xf8fafc, message: 'Carrie (Teman) dipanggil!' },
    spawn_buu: { mobType: 'buu', cls: Buu, yOffset: 0.5, roar: null, color: 0x14b8a6, message: 'Buu (Teman) dipanggil!' },
    spawn_cookie: { mobType: 'cookie', cls: Cookie, yOffset: 0.5, roar: null, color: 0x8b5cf6, message: 'Cookie (Teman) dipanggil!' },
    spawn_penduduk: { mobType: 'penduduk', cls: Penduduk, yOffset: 0.5, roar: null, color: 0xa67758, message: 'Penduduk (Warga) dipanggil!' },
    spawn_steve: { mobType: 'steve', cls: Steve, yOffset: 0.5, roar: null, color: 0x14b8b8, message: 'Steve (Teman) dipanggil!' },
    spawn_alex: { mobType: 'alex', cls: Alex, yOffset: 0.5, roar: null, color: 0xf97316, message: 'Alex (Teman) dipanggil!' },
    spawn_sandworm: { mobType: 'sandworm', cls: Sandworm, yOffset: 0.5, roar: 'sea', color: 0xa16207, message: 'Sandworm raksasa muncul!' },
    spawn_optimus: { mobType: 'optimus', cls: Optimus, yOffset: 0.5, roar: null, color: 0xdc2626, message: 'Optimus (Penjaga) dipanggil!' },
    spawn_bloop: { mobType: 'bloop', cls: Bloop, yOffset: 0.5, roar: 'sea', color: 0x47687c, message: 'Bloop raksasa muncul di lautan!' },
    spawn_whaleeater: { mobType: 'whaleeater', cls: WhaleEater, yOffset: 0.5, roar: 'sea', color: 0xdc2626, message: 'Whale Eater raksasa muncul!' },
    spawn_enderman: { mobType: 'enderman', cls: Enderman, yOffset: 0.5, roar: null, color: 0xa855f7, message: 'Enderman muncul!' },
    spawn_blaze: { mobType: 'blaze', cls: Blaze, yOffset: 1.5, roar: 'sky', color: 0xf59e0b, message: 'Blaze menyala muncul!' },
    spawn_enderdragon: { mobType: 'enderdragon', cls: EnderDragon, skyMinY: 13.0, roar: 'sky', color: 0xc026d3, message: 'Ender Dragon muncul di langit!' },
    spawn_sirenhead: { mobType: 'sirenhead', cls: SirenHead, yOffset: 0.5, roar: 'sky', color: 0x5c2a24, message: 'Siren Head muncul!' },
    spawn_househead: { mobType: 'househead', cls: HouseHead, yOffset: 0.5, roar: 'train', color: 0x78350f, message: 'House Head merayap muncul!' },
    spawn_pikachu: { mobType: 'pikachu', cls: Pikachu, yOffset: 0.5, roar: null, color: 0xfacc15, message: 'Pikachu (Teman) dipanggil!' },
    spawn_megatron: { mobType: 'megatron', cls: Megatron, yOffset: 0.5, roar: 'train', color: 0x9333ea, message: 'Megatron (Decepticon Boss) muncul!' },
    spawn_chicken: { mobType: 'chicken', cls: Chicken, yOffset: 0.5, roar: null, color: 0xfef08a, message: 'Ayam dipanggil.' },
    spawn_pig: { mobType: 'pig', cls: Pig, yOffset: 0.5, roar: null, color: 0xf472b6, message: 'Babi dipanggil.' },
    spawn_cow: { mobType: 'cow', cls: Cow, yOffset: 0.5, roar: null, color: 0xa8a29e, message: 'Sapi dipanggil.' },
    spawn_redsun: { mobType: 'redsun', cls: RedSun, skyMinY: 12.0, roar: 'celestial', color: 0xff2a6d, message: 'Red Sun muncul di langit!' },
    spawn_lunarmoon: { mobType: 'lunarmoon', cls: LunarMoon, skyMinY: 12.0, roar: 'celestial', color: 0xef4444, message: 'Lunar Moon muncul di langit!' },
    spawn_cursedthomas: { mobType: 'cursedthomas', cls: CursedThomas, yOffset: 0.5, roar: 'train', color: 0x0ea5e9, message: 'Cursed Thomas dipanggil!' }
};

function handleGolemSpawn(type, x, y, z) {
    const def = SPAWN_EGG_DEFS[type];
    if (!def) return false;
    if (def.mobType && !isCharacterEnabled(def.mobType)) {
        characterSettings[def.mobType] = true;
        saveCharacterSettings();
        renderCharacterToggleUI();
    }
    const spawnY = def.skyMinY ? Math.max(y + 5.0, def.skyMinY) : y + def.yOffset;
    game.mobs.push(new def.cls(x, spawnY, z, scene, world, game));
    if (def.roar) {
        sounds.playMonsterRoarSound(def.roar);
    } else {
        sounds.playPlaceSound();
    }
    world.spawnCropParticles(x, y + 0.5, z, def.color);
    game.showNotification(def.message);
    return true;
}

function throwSpawnEgg(eggType, target) {
    if (!eggType || !eggType.startsWith('spawn_')) return false;
    if (isSurvivalRulesMode()) {
        sounds.playClickSound();
        return true;
    }
    let blockHit = null;
    if (target?.type === 'block') {
        blockHit = { position: target.targetPos, normal: target.normal };
    } else {
        player.getEyePosition(eyeOriginVec);
        camera.getWorldDirection(lookDirVec);
        blockHit = world.raycastBlock(eyeOriginVec, lookDirVec, 14.0);
    }
    const spawnPos = resolveSpawnEggTarget(world.boundGetBlockAt, eyeOriginVec, lookDirVec, blockHit, {
        throwDistance: 3.5,
        worldHeight: world.height
    });
    heldMouseButton = null;
    return handleGolemSpawn(eggType, spawnPos.x, spawnPos.y, spawnPos.z);
}

function handlePrimaryAction() {
    player.swing();
    const target = updateTargeting();
    const activeItemType = getActiveHeldItem()?.type || selectedBlockType;
    if (activeItemType?.startsWith('spawn_') && target?.type !== 'mob') {
        throwSpawnEgg(activeItemType, target);
        return;
    }
    if (!target) {
        sounds.playClickSound();
        return;
    }
    if (target.type === 'mob') {
        performAttack(target.mob);
    } else if (target.type === 'block') {
        handleBlockDig(target.targetPos, target.normal);
    }
}

function tryInteractWithMechanismBlock(targetedBase, targetPos) {
    if (targetedBase === 'lever') {
        toggleLever(targetPos.x, targetPos.y, targetPos.z);
        return true;
    }
    if (targetedBase === 'button') {
        pressButton(targetPos.x, targetPos.y, targetPos.z);
        return true;
    }
    if (targetedBase === 'dispenser') {
        activateDispenser(targetPos.x, targetPos.y, targetPos.z);
        return true;
    }
    if (targetedBase === 'tnt') {
        world.removeBlock(targetPos.x, targetPos.y, targetPos.z, true);
        game.tnts.push(new PrimedTNT(targetPos.x, targetPos.y, targetPos.z, scene, world, game));
        onWorldTopologyChanged(targetPos.x, targetPos.y, targetPos.z);
        return true;
    }
    if (targetedBase === 'nether_portal') {
        travelToDimension(currentDimension === 'nether' ? 'overworld' : 'nether');
        return true;
    }
    if (targetedBase === 'end_portal') {
        travelToDimension(currentDimension === 'end' ? 'overworld' : 'end');
        return true;
    }
    if (targetedBase === 'bedrock_generator') {
        if (world.triggerBedrockGeneratorAt(targetPos.x, targetPos.y, targetPos.z)) {
            sounds.playPlaceSound();
            game.showNotification('Bedrock Generator menghasilkan Bedrock!');
        } else {
            sounds.playClickSound();
            game.showNotification('Kosongkan ruang di atas Bedrock Generator.');
        }
        return true;
    }
    return false;
}

function handleSecondaryAction() {
    player.swing();
    const target = updateTargeting();
    if (player.ridingMinecart) {
        if (target && target.type === 'block') {
            const rideBase = normalizeBlockType(world.getBlockAt(target.targetPos.x, target.targetPos.y, target.targetPos.z));
            if (tryInteractWithMechanismBlock(rideBase, target.targetPos)) {
                return;
            }
        }
        player.ridingMinecart.dismountRider();
        return;
    }

    const held = getActiveHeldItem();
    const heldSlotIdx = equippedBagSlot !== null
        ? equippedBagSlot
        : (isSurvivalRulesMode() ? activeHotbarIndex : null);

    if (target && target.type === 'mob' && target.mob.type === 'minecart') {
        mountMinecart(target.mob);
        return;
    }

    if (held && held.type === 'golden_apple' && heldSlotIdx !== null) {
        eatGoldenApple(heldSlotIdx);
        return;
    }
    if (held && held.type === 'crop' && heldSlotIdx !== null && isSurvivalRulesMode() && player.hunger < player.maxHunger) {
        const item = player.inventory[heldSlotIdx];
        if (item && item.count > 0) {
            item.count--;
            if (item.count <= 0) {
                player.inventory[heldSlotIdx] = null;
                if (equippedBagSlot === heldSlotIdx) equippedBagSlot = null;
            }
            player.hunger = Math.min(player.maxHunger, player.hunger + 4);
            player.health = Math.min(player.maxHealth, player.health + 10);
            updateHungerUI();
            updateHealthUI();
            updateInventoryUI();
            syncHeldVisual();
            sounds.playClickSound();
            game.showNotification('Gandum dimakan (+4 Lapar, +10 HP).');
            return;
        }
    }
    if (held && held.type === 'bow') {
        shootPlayerArrow();
        return;
    }

    if (!target || target.type !== 'block') {
        const nearbyCart = findNearestBoardableMinecart(2.8);
        if (nearbyCart && mountMinecart(nearbyCart)) {
            return;
        }
        if (held && held.type === 'enchanted_book' && heldSlotIdx !== null) {
            anvilSacrificeRef = { source: 'bag', key: heldSlotIdx };
            openEnchantMenu();
            return;
        }
        const activePlaceType = held ? held.type : selectedBlockType;
        if (activePlaceType?.startsWith('spawn_')) {
            throwSpawnEgg(activePlaceType, null);
            return;
        }
        if (activePlaceType === 'eye_of_ender') {
            sounds.playClickSound();
            game.showNotification('Arahkan Mata Ender ke End Portal Frame untuk mengaktifkan portal!');
            return;
        }
        sounds.playClickSound();
        return;
    }

    const { targetPos, normal } = target;
    const targetedBlockType = world.getBlockAt(targetPos.x, targetPos.y, targetPos.z);
    const targetedBase = normalizeBlockType(targetedBlockType);

    if (targetedBase === 'chest') {
        openChestStorage(targetPos.x, targetPos.y, targetPos.z);
        return;
    }
    if (targetedBase === 'crafting') {
        openCraftingMenu(true);
        return;
    }
    if (targetedBase === 'enchanting_table') {
        openEnchantMenu({ x: targetPos.x, y: targetPos.y, z: targetPos.z });
        return;
    }
    if (tryInteractWithMechanismBlock(targetedBase, targetPos)) {
        return;
    }
    if (targetedBase === 'obsidian' && tryActivateNetherPortalAround(targetPos.x, targetPos.y, targetPos.z)) {
        return;
    }

    if (held && held.type === 'enchanted_book' && heldSlotIdx !== null) {
        anvilSacrificeRef = { source: 'bag', key: heldSlotIdx };
        openEnchantMenu();
        return;
    }

    const blockToPlace = held ? held.type : selectedBlockType;

    if (targetedBase === 'end_portal_frame') {
        if (blockToPlace === 'eye_of_ender') {
            const parsedFrame = parseBlockState(targetedBlockType);
            const wasActive = parsedFrame.active;
            if (!wasActive) {
                world.addBlock(targetPos.x, targetPos.y, targetPos.z, 'end_portal_frame_on', true);
                sounds.playEnchantSound();
                world.spawnCropParticles(targetPos.x, targetPos.y + 0.65, targetPos.z, 0x10b981);
                if (isSurvivalRulesMode() && heldSlotIdx !== null) {
                    const slotItem = player.inventory[heldSlotIdx];
                    if (slotItem && slotItem.type === 'eye_of_ender') {
                        slotItem.count--;
                        if (slotItem.count <= 0) {
                            player.inventory[heldSlotIdx] = null;
                            if (equippedBagSlot === heldSlotIdx) equippedBagSlot = null;
                        }
                        updateInventoryUI();
                    }
                }
            }
            const ring = findEndPortalRingNear(targetPos.x, targetPos.y, targetPos.z);
            if (ring) {
                let filledAny = false;
                for (const cell of ring.interior) {
                    if (normalizeBlockType(world.getBlockAt(cell.x, cell.y, cell.z)) !== 'end_portal') {
                        world.addBlock(cell.x, cell.y, cell.z, 'end_portal', true, true);
                        filledAny = true;
                    }
                    world.spawnCropParticles(cell.x, cell.y + 0.6, cell.z, 0xc084fc);
                }
                if (filledAny) world.updateMesh();
                const hasDragon = game.mobs.some(m => m.type === 'enderdragon');
                if (!hasDragon) {
                    if (!isCharacterEnabled('enderdragon')) {
                        characterSettings.enderdragon = true;
                        saveCharacterSettings();
                        renderCharacterToggleUI();
                    }
                    game.mobs.push(new EnderDragon(ring.centerX, Math.max(14.0, ring.centerY + 8.0), ring.centerZ, scene, world, game));
                    sounds.playMonsterRoarSound('sky');
                }
                game.showNotification('End Portal aktif! Masuki atau klik kanan portal untuk ke Dunia The End!');
                return;
            }
            if (wasActive) {
                sounds.playClickSound();
                game.showNotification('End Portal Frame ini sudah memiliki Mata Ender.');
            } else {
                game.showNotification('Mata Ender dipasang pada End Portal Frame.');
            }
            return;
        }
        if (
            !blockToPlace ||
            getEquipmentCategory(blockToPlace) !== null ||
            ['book', 'stick', 'lapis', 'coal', 'iron_ingot', 'gold_ingot'].includes(blockToPlace)
        ) {
            sounds.playClickSound();
            game.showNotification('Pegang Mata Ender untuk mengaktifkan End Portal Frame!');
            return;
        }
    }

    if (blockToPlace === 'eye_of_ender') {
        sounds.playClickSound();
        game.showNotification('Arahkan Mata Ender ke End Portal Frame untuk mengaktifkan portal!');
        return;
    }

    if (blockToPlace !== 'minecart') {
        const nearbyCart = findNearestBoardableMinecart(3.2);
        if (nearbyCart && mountMinecart(nearbyCart)) {
            return;
        }
    }

    if (
        isRailBlock(targetedBlockType) &&
        (!blockToPlace || isRailBlock(blockToPlace) || blockToPlace === 'stick' || getEquipmentCategory(blockToPlace) !== null)
    ) {
        const parsedRail = parseBlockState(targetedBlockType);
        const nextShape = cycleRailShape(
            world.boundGetBlockAt,
            targetPos.x,
            targetPos.y,
            targetPos.z,
            parsedRail.shape,
            true
        );
        const nextState = `${parsedRail.base}_${nextShape}${parsedRail.base === 'powered_rail' && parsedRail.active ? '_on' : ''}`;
        if (nextState !== targetedBlockType) {
            manualRailLocks.add(`${targetPos.x},${targetPos.y},${targetPos.z}`);
            world.addBlock(targetPos.x, targetPos.y, targetPos.z, nextState, true);
            refreshRedstoneAround(targetPos.x, targetPos.y, targetPos.z);
            sounds.playClickSound();
            game.showNotification(`Arah rel dikunci: ${RAIL_SHAPE_LABELS[nextShape] || nextShape.toUpperCase()}`);
        }
        return;
    }

    if (!blockToPlace) {
        sounds.playClickSound();
        return;
    }

    if (
        targetedBase === 'laser' &&
        blockToPlace !== 'lever' &&
        blockToPlace !== 'button' &&
        blockToPlace !== 'redstone'
    ) {
        const parsedLaser = parseBlockState(targetedBlockType);
        const curIdx = LASER_FACING_ORDER.indexOf(parsedLaser.facing || 'e');
        const nextFacing = LASER_FACING_ORDER[(curIdx + 1) % LASER_FACING_ORDER.length];
        const nextState = `laser_${nextFacing}${parsedLaser.active ? '_on' : ''}`;
        world.addBlock(targetPos.x, targetPos.y, targetPos.z, nextState, true);
        refreshRedstoneAround(targetPos.x, targetPos.y, targetPos.z);
        syncLaserBeams();
        sounds.playClickSound();
        game.showNotification(`Arah Laser diubah (${nextFacing.toUpperCase()})`);
        return;
    }

    if (
        getEquipmentCategory(blockToPlace) !== null ||
        blockToPlace === 'book' ||
        blockToPlace === 'stick' ||
        blockToPlace === 'lapis' ||
        blockToPlace === 'coal' ||
        blockToPlace === 'iron_ingot' ||
        blockToPlace === 'gold_ingot'
    ) {
        sounds.playClickSound();
        return;
    }

    if (blockToPlace === 'minecart') {
        const aboveBlock = world.getBlockAt(targetPos.x, targetPos.y + 1, targetPos.z);
        const railPos = isRailBlock(targetedBlockType)
            ? targetPos
            : (isRailBlock(aboveBlock)
                ? new THREE.Vector3(targetPos.x, targetPos.y + 1, targetPos.z)
                : null);

        if (railPos) {
            const cart = new Minecart(railPos.x, railPos.y - 0.44, railPos.z, scene, world, game);
            game.mobs.push(cart);
            sounds.playPlaceSound();
            if (heldSlotIdx !== null && player.inventory[heldSlotIdx]?.type === 'minecart') {
                player.inventory[heldSlotIdx].count--;
                if (player.inventory[heldSlotIdx].count <= 0) {
                    player.inventory[heldSlotIdx] = null;
                    if (equippedBagSlot === heldSlotIdx) equippedBagSlot = null;
                    selectHotbarSlot(activeHotbarIndex);
                }
                updateInventoryUI();
            }
            game.showNotification('Minecart diletakkan di atas rel. Klik kanan atau tekan [.] untuk naik.');
        } else {
            game.showNotification('Arahkan ke blok Rel untuk meletakkan Minecart.');
        }
        return;
    }

    if (blockToPlace.startsWith('spawn_')) {
        throwSpawnEgg(blockToPlace, target);
        return;
    }

    const buildX = Math.round(targetPos.x + normal.x);
    const buildY = Math.round(targetPos.y + normal.y);
    const buildZ = Math.round(targetPos.z + normal.z);

    if (
        isSolidBlock(blockToPlace) &&
        entityOverlapsBlock(
            player.position.x,
            player.position.y,
            player.position.z,
            player.width / 2,
            player.height,
            buildX,
            buildY,
            buildZ
        )
    ) {
        return;
    }

    if (isSurvivalRulesMode()) {
        if (!held || !held.type || (held.count || 0) <= 0) {
            sounds.playClickSound();
            return;
        }
    }

    let finalBlockState = blockToPlace;

    if (
        blockToPlace === 'rail' ||
        blockToPlace === 'powered_rail' ||
        blockToPlace === 'pressure_plate' ||
        blockToPlace === 'redstone'
    ) {
        const below = world.getBlockAt(buildX, buildY - 1, buildZ);
        if (!isSolidBlock(below) || normalizeBlockType(below) === 'piston_head') {
            game.showNotification(
                blockToPlace === 'pressure_plate'
                    ? 'Pasang Pelat Tekanan di atas blok padat.'
                    : blockToPlace === 'redstone'
                        ? 'Pasang Kabel Redstone di atas blok padat.'
                        : 'Pasang Rel di atas permukaan blok padat.'
            );
            return;
        }
        if (blockToPlace === 'rail' || blockToPlace === 'powered_rail') {
            player.camera.getWorldDirection(lookDirVec);
            finalBlockState = `${blockToPlace}_${computeInitialRailShape(lookDirVec)}`;
        }
    } else if (blockToPlace === 'lever' || blockToPlace === 'button') {
        if (!isSolidBlock(targetedBlockType) || targetedBase === 'piston_head') {
            game.showNotification('Pasang saklar menempel pada blok padat.');
            return;
        }
        const attachFace = facingFromNormal(normal);
        finalBlockState = `${blockToPlace}_${attachFace}`;
    } else if (blockToPlace === 'piston') {
        player.camera.getWorldDirection(lookDirVec);
        const facing = computePistonFacing(lookDirVec);
        finalBlockState = `piston_${facing}`;
    } else if (blockToPlace === 'laser') {
        player.camera.getWorldDirection(lookDirVec);
        const facing = computeLaserFacing(lookDirVec);
        finalBlockState = `laser_${facing}`;
    }

    world.addBlock(buildX, buildY, buildZ, finalBlockState);
    if (normalizeBlockType(finalBlockState) === 'obsidian') {
        tryActivateNetherPortalAround(buildX, buildY, buildZ);
    }
    if (isSurvivalRulesMode() && heldSlotIdx !== null) {
        const slotItem = player.inventory[heldSlotIdx];
        if (slotItem && slotItem.type === blockToPlace) {
            slotItem.count--;
            if (slotItem.count <= 0) {
                player.inventory[heldSlotIdx] = null;
                if (equippedBagSlot === heldSlotIdx) equippedBagSlot = null;
            }
            updateInventoryUI();
        }
    }
    onWorldTopologyChanged(buildX, buildY, buildZ);
}

// ==========================================
// DESKTOP MOUSE, KEYBOARD & MOBILE INPUTS
// ==========================================

let heldMouseButton = null;
let heldMouseTimer = 0;

window.addEventListener('mousedown', (e) => {
    if (isAnyOverlayOpen()) return;
    if (e.target === renderer.domElement && document.body.classList.contains('in-game') && !player.controls.isLocked && !player.isTouch) {
        player.controls.lock?.();
        return;
    }
    if (!player.controls.isLocked) return;
    const isRightClick = e.button === 2 || (e.button === 0 && (e.ctrlKey || e.metaKey));
    const isLeftClick = e.button === 0 && !e.ctrlKey && !e.metaKey;

    if (isLeftClick) {
        heldMouseButton = 'left';
        heldMouseTimer = 0.26;
        handlePrimaryAction();
    } else if (isRightClick) {
        heldMouseButton = 'right';
        heldMouseTimer = 0.26;
        handleSecondaryAction();
    }
});

window.addEventListener('mouseup', () => {
    heldMouseButton = null;
});
window.addEventListener('blur', () => {
    heldMouseButton = null;
});

// Direct block shortcuts outside digits 1-9 load the block into the active slot
const DIRECT_BLOCK_KEY_MAP = {};
HOTBAR_ITEMS.forEach(entry => {
    if (!/^[1-9]$/.test(entry.key)) {
        DIRECT_BLOCK_KEY_MAP[entry.key.toLowerCase()] = entry.type;
        DIRECT_BLOCK_KEY_MAP[entry.key.toUpperCase()] = entry.type;
    }
});

function toggleDesktopHelp() {
    const guide = document.getElementById('guide-panel');
    if (!guide) return;
    guide.style.display = guide.style.display === 'none' ? 'block' : 'none';
}

function toggleWorkbenchModal() {
    const craftEl = document.getElementById('crafting-modal');
    const enchEl = document.getElementById('enchant-modal');
    if ((craftEl && craftEl.style.display !== 'none') || (enchEl && enchEl.style.display !== 'none')) {
        closeAllGameplayModals(true);
        return;
    }
    if (lastWorkbenchTab === 'enchant') {
        openEnchantMenu();
    } else {
        openCraftingMenu();
    }
}

window.addEventListener('keydown', (e) => {
    const charsModal = document.getElementById('characters-modal');
    if (e.key === 'Escape' && charsModal && charsModal.style.display !== 'none') {
        e.preventDefault();
        closeCharactersModal();
        return;
    }

    if (!document.body.classList.contains('in-game')) return;

    if (e.key === 'Escape' && isGameplayModalOpen()) {
        e.preventDefault();
        closeAllGameplayModals(true);
        return;
    }

    if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        toggleInventory();
        return;
    }

    if (e.key === 'Tab') {
        e.preventDefault();
        toggleBlockPicker();
        return;
    }

    const typingInField = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
    if (!typingInField && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        const charsEl = document.getElementById('characters-modal');
        if (charsEl && charsEl.style.display !== 'none' && activeCharactersTab === 'player') {
            closeCharactersModal();
        } else {
            openCharactersModal('player');
        }
        return;
    }

    if (e.code === 'Slash') {
        e.preventDefault();
        toggleWorkbenchModal();
        return;
    }

    if (isGameplayModalOpen()) return;

    if (e.key === 'F5' || e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        player.toggleCameraMode();
        return;
    }

    if (!player.controls.isLocked && !player.isTouch) return;

    if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        toggleDesktopHelp();
        return;
    }

    // Keyboard Dig/Attack (`,` or `[`) and Place/Interact (`.` or `]`)
    if (e.code === 'Comma' || e.code === 'BracketLeft') {
        e.preventDefault();
        handlePrimaryAction();
        return;
    }
    if (e.code === 'Period' || e.code === 'BracketRight') {
        e.preventDefault();
        handleSecondaryAction();
        return;
    }
    if (e.key === 'Enter') {
        e.preventDefault();
        if (player.ridingMinecart) {
            player.ridingMinecart.dismountRider();
        } else {
            const nearCart = findNearestBoardableMinecart(4.0);
            if (nearCart) {
                mountMinecart(nearCart);
            } else {
                game.showNotification('Tidak ada Minecart di dekatmu.');
            }
        }
        return;
    }

    if ((e.key === 'p' || e.key === 'P') && activePlantTarget) {
        e.preventDefault();
        player.swing();
        plantSeed();
        return;
    }

    if (/^[1-9]$/.test(e.key)) {
        selectHotbarSlot(parseInt(e.key, 10) - 1);
        return;
    }

    if (DIRECT_BLOCK_KEY_MAP[e.key]) {
        if (!isSurvivalRulesMode()) {
            pickBlockIntoLoadout(DIRECT_BLOCK_KEY_MAP[e.key]);
        }
        return;
    }

    if (e.key === 'f' || e.key === 'F') {
        player.swing();
        shootPlayerArrow();
    } else if (e.key === 'Backspace') {
        handleReset();
    }
});

window.addEventListener('wheel', (e) => {
    if (player.controls.isLocked && !isGameplayModalOpen()) {
        if (player.isOrbitActive()) {
            player.adjustOrbitZoom(e.deltaY > 0 ? 0.45 : -0.45);
            return;
        }
        const visibleCount = getVisibleHotbarCount();
        const delta = e.deltaY > 0 ? 1 : -1;
        const nextIndex = (activeHotbarIndex + delta + visibleCount) % visibleCount;
        selectHotbarSlot(nextIndex);
    }
}, { passive: true });

// Mobile Top Bar & Contextual 4-Button Arc Listeners
const flightBadgeEl = document.getElementById('flight-badge');
const mobilePovBtn = document.getElementById('mobile-pov-btn');
const mobileFlyBtn = document.getElementById('mobile-fly-btn');
const mobileDescendBtn = document.getElementById('mobile-btn-descend');

player.onFlightChange = (flying) => {
    if (flightBadgeEl) flightBadgeEl.style.display = flying ? 'inline-flex' : 'none';
    if (mobileFlyBtn) mobileFlyBtn.classList.toggle('is-active', flying);
    if (mobileDescendBtn) mobileDescendBtn.style.display = flying ? 'flex' : 'none';
};

const povOrbitBar = document.getElementById('pov-orbit-bar');
const orbitLeftBtn = document.getElementById('orbit-left-btn');
const orbitFlipBtn = document.getElementById('orbit-flip-btn');
const orbitRightBtn = document.getElementById('orbit-right-btn');

player.onCameraModeChange = (mode) => {
    const inThird = isThirdPersonCamera(mode);
    if (mobilePovBtn) {
        mobilePovBtn.classList.toggle('is-active', inThird);
        const labelSpan = mobilePovBtn.querySelector('span:last-child');
        if (labelSpan) {
            labelSpan.textContent = mode === 'third_front' ? 'POV 3D' : (mode === 'third_back' ? 'POV 3B' : 'POV');
        }
    }
    if (povOrbitBar) povOrbitBar.style.display = inThird ? 'inline-flex' : 'none';
    if (orbitFlipBtn) {
        orbitFlipBtn.textContent = mode === 'third_front' ? 'Belakang' : 'Depan';
    }
};

const orbitDesktopHint = povOrbitBar?.querySelector('.orbit-desktop-hint');
player.onOrbitModeChange = (freeOrbit) => {
    if (povOrbitBar) povOrbitBar.classList.toggle('is-free-orbit', freeOrbit);
    if (orbitDesktopHint) {
        orbitDesktopHint.textContent = freeOrbit
            ? 'PUTAR BEBAS AKTIF (Gerak Mouse / Scroll Zoom · Tekan C untuk keluar)'
            : '◄►▲▼ Putar · Tekan C Putar Bebas · Scroll Zoom · V/F5 POV';
    }
};

function bindOrbitHold(btn, dir) {
    if (!btn) return;
    const start = (e) => {
        e.preventDefault();
        player.setOrbitHold(dir);
    };
    const stop = () => player.setOrbitHold(0);
    btn.addEventListener('mousedown', start);
    btn.addEventListener('touchstart', start, { passive: false });
    btn.addEventListener('mouseup', stop);
    btn.addEventListener('mouseleave', stop);
    btn.addEventListener('touchend', stop);
    btn.addEventListener('touchcancel', stop);
}
bindOrbitHold(orbitLeftBtn, -1);
bindOrbitHold(orbitRightBtn, 1);
orbitFlipBtn?.addEventListener('click', () => {
    sounds.playClickSound();
    player.flipOrbitFrontBack();
});

gameRenderer.onBeforeRender = () => player.applyRenderCamera();
gameRenderer.onAfterRender = () => player.restoreAimCamera();

player.onSkinChange = (skinType) => {
    try {
        localStorage.setItem(PLAYER_SKIN_KEY, skinType);
    } catch {}
    syncPlayerSkinLabels();
};

mobilePovBtn?.addEventListener('click', () => player.toggleCameraMode());
mobileFlyBtn?.addEventListener('click', () => player.toggleFlying());
document.getElementById('mobile-bag-btn')?.addEventListener('click', toggleInventory);
document.getElementById('mobile-workbench-btn')?.addEventListener('click', toggleWorkbenchModal);
document.getElementById('mobile-pause-btn')?.addEventListener('click', exitGame);

function bindMobileTap(el, handler) {
    if (!el) return;
    let lastTouchMs = 0;
    el.addEventListener('touchstart', (e) => {
        e.preventDefault();
        lastTouchMs = performance.now();
        handler();
    });
    el.addEventListener('click', (e) => {
        if (performance.now() - lastTouchMs < 450) return;
        e.preventDefault();
        handler();
    });
}

bindMobileTap(mobilePrimaryBtn, handlePrimaryAction);
bindMobileTap(mobileSecondaryBtn, handleSecondaryAction);
bindMobileTap(mobileAuxBtn, () => {
    player.swing();
    if (activePlantTarget) {
        plantSeed();
    } else {
        shootPlayerArrow();
    }
});
bindMobileTap(mobileMinecartBtn, () => {
    if (player.ridingMinecart) {
        player.ridingMinecart.dismountRider();
        return;
    }
    const cart = findNearestBoardableMinecart(4.8);
    if (cart) {
        mountMinecart(cart);
    } else {
        game.showNotification('Tidak ada Minecart di dekatmu.');
    }
});

// ==========================================
// MOB SPAWNING (DEFERRED UNTIL START)
// ==========================================

const LAND_MOB_CLASSES = {
    zombie: Zombie,
    creeper: Creeper,
    skeleton: Skeleton,
    irongolem: IronGolem,
    snowgolem: SnowGolem,
    chicken: Chicken,
    pig: Pig,
    cow: Cow,
    bloodgolem: BloodGolem,
    giantirongolem: GiantIronGolem,
    witherskeleton: WitherSkeleton,
    enderman: Enderman,
    blaze: Blaze,
    traineater: TrainEater,
    charles: Charles,
    cursedthomas: CursedThomas,
    sandworm: Sandworm,
    whaleeater: WhaleEater,
    sirenhead: SirenHead,
    househead: HouseHead,
    jj: JJ,
    mikey: Mikey,
    bananakid: BananaKid,
    carrie: Carrie,
    buu: Buu,
    cookie: Cookie,
    penduduk: Penduduk,
    steve: Steve,
    alex: Alex,
    optimus: Optimus,
    pikachu: Pikachu,
    megatron: Megatron
};

const ALL_CHARACTER_CLASSES = {
    ...LAND_MOB_CLASSES,
    seaeater: SeaEater,
    infectedocean: InfectedOcean,
    bloop: Bloop,
    infectedsky: InfectedSky,
    redsun: RedSun,
    lunarmoon: LunarMoon,
    enderdragon: EnderDragon
};

{
    let savedSkin = 'steve';
    try {
        savedSkin = normalizePlayerSkin(localStorage.getItem(PLAYER_SKIN_KEY));
    } catch {}
    player.setCharacterSkin(savedSkin, ALL_CHARACTER_CLASSES[savedSkin], true);
    syncPlayerSkinLabels();
}

const NEAR_SPAWN_FRIENDLIES = new Set([
    'jj', 'mikey', 'bananakid', 'carrie', 'buu', 'cookie', 'penduduk', 'steve', 'alex', 'optimus', 'pikachu'
]);

function findSurvivalIslandSpawnSpot() {
    const spots = [];
    const halfW = Math.floor(world.width / 2);
    const halfD = Math.floor(world.depth / 2);
    for (let x = -halfW + 1; x < halfW - 1; x++) {
        for (let z = -halfD + 1; z < halfD - 1; z++) {
            for (let y = world.height - 4; y >= 1; y--) {
                const b = world.getBlockAt(x, y, z);
                if (isSolidBlock(b)) {
                    if (!isSolidBlock(world.getBlockAt(x, y + 1, z)) && !isSolidBlock(world.getBlockAt(x, y + 2, z))) {
                        spots.push({ x, y: y + 0.5, z });
                    }
                    break;
                }
            }
        }
    }
    if (spots.length === 0) {
        return { x: ONE_BLOCK_POS.x, y: ONE_BLOCK_POS.y + 1.5, z: ONE_BLOCK_POS.z };
    }
    const farSpots = spots.filter(s => Math.hypot(s.x - player.position.x, s.z - player.position.z) >= 3);
    const pool = farSpots.length > 0 ? farSpots : spots;
    return pool[Math.floor(Math.random() * pool.length)];
}

function spawnMob(type) {
    if (world.isInfinite) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 14 + Math.random() * 18;
        const ox = Math.round(player.position.x + Math.cos(angle) * dist);
        const oz = Math.round(player.position.z + Math.sin(angle) * dist);
        if (type === 'infectedsky' || type === 'redsun' || type === 'lunarmoon' || type === 'enderdragon') {
            const SkyCls = type === 'infectedsky' ? InfectedSky : (type === 'redsun' ? RedSun : (type === 'enderdragon' ? EnderDragon : LunarMoon));
            game.mobs.push(new SkyCls(ox, type === 'infectedsky' ? 14.0 : 15.0, oz, scene, world, game));
            return;
        }
        let oy = world.height - 1;
        while (oy > 0) {
            const b = world.getBlockAt(ox, oy, oz);
            if (b && !b.startsWith('water') && !b.startsWith('lava')) break;
            oy--;
        }
        const MobCls = LAND_MOB_CLASSES[type];
        if (oy > 0 && oy < world.height - 3 && MobCls) {
            game.mobs.push(new MobCls(ox, oy + 0.5, oz, scene, world, game));
        }
        return;
    }

    if (type === 'seaeater' || type === 'infectedocean' || type === 'bloop') {
        const SeaCls = type === 'bloop' ? Bloop : (type === 'infectedocean' ? InfectedOcean : SeaEater);
        if (isSurvivalRulesMode()) {
            const spot = findSurvivalIslandSpawnSpot();
            game.mobs.push(new SeaCls(spot.x, spot.y, spot.z, scene, world, game));
            return;
        }
        const x = Math.floor((Math.random() - 0.5) * (world.width - 16));
        const minSeaZ = SEA_START_Z + 8;
        const maxSeaZ = Math.floor(world.depth / 2) - 8;
        const z = minSeaZ + Math.floor(Math.random() * Math.max(1, maxSeaZ - minSeaZ + 1));
        const seaY = type === 'bloop' ? 3.2 : 2.6;
        game.mobs.push(new SeaCls(x, seaY, z, scene, world, game));
        return;
    }

    if (type === 'infectedsky' || type === 'redsun' || type === 'lunarmoon' || type === 'enderdragon') {
        let x = Math.floor((Math.random() - 0.5) * (world.width - 16));
        let z = Math.floor((Math.random() - 0.5) * (world.depth - 16));
        for (let attempt = 0; attempt < 12 && Math.hypot(x, z) < 24; attempt++) {
            x = Math.floor((Math.random() - 0.5) * (world.width - 16));
            z = Math.floor((Math.random() - 0.5) * (world.depth - 16));
        }
        const skyY = type === 'infectedsky' ? 14.0 : 15.0;
        const SkyCls = type === 'infectedsky'
            ? InfectedSky
            : (type === 'redsun' ? RedSun : (type === 'enderdragon' ? EnderDragon : LunarMoon));
        game.mobs.push(new SkyCls(x, skyY, z, scene, world, game));
        return;
    }

    if (isSurvivalRulesMode() || currentDimension === 'nether' || currentDimension === 'end') {
        const spot = findSurvivalIslandSpawnSpot();
        const MobCls = LAND_MOB_CLASSES[type];
        if (MobCls) {
            game.mobs.push(new MobCls(spot.x, spot.y, spot.z, scene, world, game));
        }
        return;
    }

    const minLandZ = Math.ceil(-world.depth / 2) + 4;
    const maxLandZ = SEA_BEACH_START_Z - 2;
    let x = Math.floor((Math.random() - 0.5) * (world.width - 10));
    let z = minLandZ + Math.floor(Math.random() * Math.max(1, maxLandZ - minLandZ + 1));

    if (NEAR_SPAWN_FRIENDLIES.has(type)) {
        for (let attempt = 0; attempt < 10; attempt++) {
            x = Math.floor((Math.random() - 0.5) * 20);
            z = Math.floor((Math.random() - 0.5) * 20);
            if (Math.hypot(x, z) >= 4 && z <= maxLandZ) break;
        }
        z = Math.min(z, maxLandZ);
    } else if (type === 'whaleeater') {
        const minBeachZ = SEA_BEACH_START_Z - 3;
        const maxBeachZ = SEA_BEACH_START_Z + 2;
        for (let attempt = 0; attempt < 12; attempt++) {
            x = Math.floor((Math.random() - 0.5) * (world.width - 14));
            z = minBeachZ + Math.floor(Math.random() * Math.max(1, maxBeachZ - minBeachZ + 1));
            if (Math.hypot(x, z) >= 16) break;
        }
    } else if (type === 'traineater' || type === 'charles' || type === 'cursedthomas' || type === 'sandworm' || type === 'sirenhead' || type === 'househead' || type === 'megatron') {
        const minClear = type === 'traineater' ? 16 : 20;
        for (let attempt = 0; attempt < 12 && Math.hypot(x, z) < minClear; attempt++) {
            x = Math.floor((Math.random() - 0.5) * (world.width - 12));
            z = minLandZ + Math.floor(Math.random() * Math.max(1, maxLandZ - minLandZ + 1));
        }
    }

    let y = world.height - 1;
    while (y > 0) {
        const b = world.getBlockAt(x, y, z);
        if (b && !b.startsWith('water') && !b.startsWith('lava')) break;
        y--;
    }

    if (y > 0 && y < world.height - 3) {
        const sy = y + 0.5;
        const MobCls = LAND_MOB_CLASSES[type];
        if (MobCls) {
            game.mobs.push(new MobCls(x, sy, z, scene, world, game));
        }
    }
}

function spawnInitialMobs() {
    const initialCounts = new Map([
        ['chicken', 2],
        ['pig', 2],
        ['cow', 2],
        ['penduduk', 2]
    ]);
    const activeTypes = new Set(game.mobs.map(m => m.type));

    for (const entry of CHARACTER_ROSTER) {
        if (!isCharacterEnabled(entry.type)) continue;
        if (entry.isUnique && activeTypes.has(entry.type)) continue;
        const targetCount = entry.isUnique ? 1 : (initialCounts.get(entry.type) || 1);
        const existingCount = game.mobs.filter(m => m.type === entry.type).length;
        const needed = Math.max(0, targetCount - existingCount);
        for (let i = 0; i < needed; i++) {
            spawnMob(entry.type);
        }
        activeTypes.add(entry.type);
    }
}

function startMobSpawner() {
    if (mobSpawnIntervalId !== null) return;
    mobSpawnIntervalId = setInterval(() => {
        if (world.isInfinite && hasGameStarted && document.body.classList.contains('in-game')) {
            for (let i = game.mobs.length - 1; i >= 0; i--) {
                const mob = game.mobs[i];
                if (!mob || mob.type === 'minecart' || mob === player.ridingMinecart) continue;
                if (Math.hypot(mob.position.x - player.position.x, mob.position.z - player.position.z) > 75) {
                    mob.cleanupMesh?.();
                    game.mobs.splice(i, 1);
                }
            }
        }
        if (hasGameStarted && document.body.classList.contains('in-game') && !isGameplayModalOpen() && game.mobs.length < 30) {
            const eligible = getEligibleSpawnTypes(characterSettings, game.mobs.map(m => m.type));
            if (eligible.length === 0) return;
            const chosen = eligible[Math.floor(Math.random() * eligible.length)];
            spawnMob(chosen);
        }
    }, 8000);
}

// ==========================================
// INVENTORY, ARMOR & CHEST UI
// ==========================================

function formatSlotTooltip(item) {
    if (!item) return '';
    const baseName = getItemName(item.type);
    const enchants = formatEnchantList(item);
    const countLabel = item.count > 1 ? ` (${item.count})` : '';
    return enchants.length > 0
        ? `${baseName}${countLabel} — ${enchants.join(', ')}`
        : `${baseName}${countLabel}`;
}

function createSlotElement(item, index, isSelected, onClick) {
    const slotEl = document.createElement('button');
    slotEl.type = 'button';
    slotEl.className = 'inv-slot';
    slotEl.dataset.index = String(index);

    if (isSelected) slotEl.classList.add('selected');
    if (item) {
        slotEl.title = formatSlotTooltip(item);
        if (item.type === 'golden_apple' || item.type.includes('diamond')) {
            slotEl.classList.add('rare-item');
        }
        if (hasAnyEnchant(item)) {
            slotEl.classList.add('enchanted-item');
        }
        slotEl.innerHTML = `
            ${hasAnyEnchant(item) ? '<span class="enchant-glint-dot"></span>' : ''}
            <div class="item-visual">${getItemVisualHTML(item.type, 24)}</div>
            ${item.count > 1 ? `<div class="item-count">${item.count}</div>` : ''}
        `;
        slotEl.addEventListener('click', onClick);
    }
    return slotEl;
}

function updateInventoryUI() {
    const bagGrid = document.getElementById('bag-grid');
    const chestGrid = document.getElementById('chest-grid');
    if (!bagGrid) return;

    bagGrid.innerHTML = '';
    for (let i = 0; i < player.inventory.length; i++) {
        const item = player.inventory[i];
        const slotEl = createSlotElement(item, i, selectedInventorySlot === i, () => handleSlotClick('bag', i));
        bagGrid.appendChild(slotEl);
    }

    if (currentChestPos && chestGrid) {
        chestGrid.innerHTML = '';
        const key = `${currentChestPos.x},${currentChestPos.y},${currentChestPos.z}`;
        if (!game.chests[key]) game.chests[key] = Array(18).fill(null);
        const chestInv = game.chests[key];

        for (let i = 0; i < chestInv.length; i++) {
            const item = chestInv[i];
            const slotEl = createSlotElement(item, i, false, () => handleSlotClick('chest', i));
            chestGrid.appendChild(slotEl);
        }
    }

    ['helmet', 'chestplate', 'leggings', 'boots'].forEach(slotName => {
        const slotEl = document.querySelector(`.armor-slot[data-slot="${slotName}"]`);
        if (!slotEl) return;
        const slotItemContainer = slotEl.querySelector('.slot-item');
        const placeholderEl = slotEl.querySelector('.slot-placeholder');
        const item = player.armor[slotName];

        slotEl.classList.toggle('enchanted-item', hasAnyEnchant(item));

        if (item) {
            slotEl.title = `${formatSlotTooltip(item)} — Klik untuk melepas`;
            placeholderEl.style.display = 'none';
            slotItemContainer.innerHTML = `<div class="item-visual">${getItemVisualHTML(item.type, 24)}</div>`;
            slotItemContainer.style.display = 'flex';
            slotEl.onclick = () => unequipArmor(slotName);
        } else {
            slotEl.title = `Slot ${slotName}`;
            placeholderEl.style.display = 'flex';
            slotItemContainer.innerHTML = '';
            slotItemContainer.style.display = 'none';
            slotEl.onclick = null;
        }
    });

    const statsHp = document.getElementById('stats-hp');
    const statsDef = document.getElementById('stats-def');
    const statsXp = document.getElementById('stats-xp');
    if (statsHp) statsHp.textContent = `HP: ${Math.round(player.health)} / ${player.maxHealth}`;
    if (statsDef) statsDef.textContent = `DEF: ${Math.round(player.getArmorReduction() * 100)}%`;
    if (statsXp) statsXp.textContent = `Level XP: ${player.xpLevel} (${player.xp}/${getXpForNextLevel(player.xpLevel)})`;

    const detailEl = document.getElementById('selected-item-detail');
    const eatBtn = document.getElementById('eat-apple-btn');
    const handBtn = document.getElementById('equip-hand-btn');
    const useBookBtn = document.getElementById('use-enchant-book-btn');

    const selectedItem = selectedInventorySlot !== null ? player.inventory[selectedInventorySlot] : null;

    if (eatBtn) eatBtn.style.display = selectedItem?.type === 'golden_apple' ? 'inline-flex' : 'none';
    if (useBookBtn) useBookBtn.style.display = selectedItem?.type === 'enchanted_book' ? 'inline-flex' : 'none';
    if (handBtn) {
        const canHold = selectedItem && !getArmorSlotName(selectedItem.type);
        handBtn.style.display = canHold ? 'inline-flex' : 'none';
    }
    if (detailEl) {
        if (selectedItem) {
            detailEl.textContent = formatSlotTooltip(selectedItem);
        } else if (currentChestPos) {
            detailEl.textContent = 'Klik item untuk memindahkan antara Tas dan Peti.';
        } else {
            detailEl.textContent = 'Pilih item di Tas untuk memegang, memakai zirah, atau menempa buku enchant.';
        }
    }

    updateArmorUI();
    if (isSurvivalRulesMode()) {
        buildHotbarDOM();
    }
    syncHeldVisual();
}

function handleSlotClick(source, index) {
    if (source === 'bag') {
        const item = player.inventory[index];
        if (!item) return;

        if (currentChestPos) {
            const key = `${currentChestPos.x},${currentChestPos.y},${currentChestPos.z}`;
            const chestInv = game.chests[key];
            if (moveSlotBetweenContainers(player.inventory, index, chestInv)) {
                if (equippedBagSlot === index && !player.inventory[index]) equippedBagSlot = null;
                sounds.playClickSound();
                syncHeldVisual();
            } else {
                game.showNotification('Peti penuh.');
            }
            selectedInventorySlot = null;
        } else if (getArmorSlotName(item.type)) {
            equipArmor(index);
        } else {
            selectedInventorySlot = selectedInventorySlot === index ? null : index;
        }
    } else if (source === 'chest' && currentChestPos) {
        const key = `${currentChestPos.x},${currentChestPos.y},${currentChestPos.z}`;
        const chestInv = game.chests[key];
        if (moveSlotBetweenContainers(chestInv, index, player.inventory)) {
            sounds.playClickSound();
        } else {
            game.showNotification('Tas penuh.');
        }
    }
    updateInventoryUI();
}

function equipArmor(slotIndex) {
    const item = player.inventory[slotIndex];
    const slotName = item ? getArmorSlotName(item.type) : null;
    if (!slotName) return;

    const prevArmor = player.armor[slotName];
    const ench = getItemEnchants(item);
    player.armor[slotName] = {
        type: item.type,
        count: 1,
        ...(Object.keys(ench).length > 0 ? { enchants: ench } : {}),
        ...(item.anvilUses ? { anvilUses: item.anvilUses } : {})
    };
    player.inventory[slotIndex] = prevArmor;
    selectedInventorySlot = null;

    sounds.playClickSound();
    game.showNotification(`${getItemName(item.type)} terpasang.`);
}

function unequipArmor(slotName) {
    const item = player.armor[slotName];
    if (!item) return;

    const leftover = insertItemIntoSlots(player.inventory, item);
    if (leftover === 0) {
        player.armor[slotName] = null;
        sounds.playClickSound();
        game.showNotification(`${getItemName(item.type)} dilepas ke Tas.`);
    } else {
        game.showNotification('Kosongkan satu slot Tas untuk melepas zirah.');
    }
    updateInventoryUI();
}

function eatGoldenApple(slotIndex) {
    const item = player.inventory[slotIndex];
    if (!item || item.type !== 'golden_apple') return;

    item.count--;
    if (item.count <= 0) {
        player.inventory[slotIndex] = null;
        if (equippedBagSlot === slotIndex) equippedBagSlot = null;
    }

    player.health = Math.min(player.maxHealth, player.health + 50);
    player.hunger = player.maxHunger;
    updateHealthUI();
    updateHungerUI();
    sounds.playEnchantSound();
    flashScreen('rgba(251, 191, 36, 0.3)', 120, 260);
    game.showNotification('Apel Emas dikonsumsi (+50 HP).');
    selectedInventorySlot = null;
    syncHeldVisual();
    updateInventoryUI();
}

function toggleInventory() {
    const modal = document.getElementById('inventory-modal');
    if (!modal) return;
    if (modal.style.display !== 'none') {
        closeAllGameplayModals(true);
    } else {
        openGameplayModal('inventory-modal');
        const chestSec = document.getElementById('chest-storage-section');
        if (chestSec) chestSec.style.display = 'none';
        const title = document.getElementById('inventory-title');
        if (title) title.textContent = 'Tas & Perlengkapan';
        selectedInventorySlot = null;
        updateInventoryUI();
    }
}

function openChestStorage(x, y, z) {
    currentChestPos = { x, y, z };
    openGameplayModal('inventory-modal');
    const chestSec = document.getElementById('chest-storage-section');
    if (chestSec) chestSec.style.display = 'block';
    const title = document.getElementById('inventory-title');
    if (title) title.textContent = 'Peti Penyimpanan';
    selectedInventorySlot = null;
    updateInventoryUI();
}

document.getElementById('close-inventory-btn')?.addEventListener('click', () => closeAllGameplayModals(true));
document.getElementById('eat-apple-btn')?.addEventListener('click', () => {
    if (selectedInventorySlot !== null) eatGoldenApple(selectedInventorySlot);
});
document.getElementById('equip-hand-btn')?.addEventListener('click', () => {
    if (selectedInventorySlot !== null) equipBagItemToHand(selectedInventorySlot);
});
document.getElementById('use-enchant-book-btn')?.addEventListener('click', () => {
    if (selectedInventorySlot !== null) {
        anvilSacrificeRef = { source: 'bag', key: selectedInventorySlot };
        openEnchantMenu();
    }
});

// ==========================================
// MINECRAFT CRAFTING (2x2 & 3x3) & ENCHANTING + ANVIL
// ==========================================

function findNearbyStationBlock(targetBaseType, radius = 5) {
    const px = Math.round(player.position.x);
    const py = Math.round(player.position.y);
    const pz = Math.round(player.position.z);

    let best = null;
    let bestScore = -Infinity;

    for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -3; dy <= 3; dy++) {
            for (let dz = -radius; dz <= radius; dz++) {
                const bx = px + dx;
                const by = py + dy;
                const bz = pz + dz;
                const block = world.getBlockAt(bx, by, bz);
                if (!block || normalizeBlockType(block) !== targetBaseType) continue;

                const distSq = dx * dx + dy * dy + dz * dz;
                const shelfBonus = targetBaseType === 'enchanting_table'
                    ? countEnchantingBookshelves(world.boundGetBlockAt, bx, by, bz) * 100
                    : 0;
                const score = shelfBonus - distSq;
                if (score > bestScore) {
                    bestScore = score;
                    best = { x: bx, y: by, z: bz };
                }
            }
        }
    }
    return best;
}

function getCombinedCraftingCounts() {
    const counts = countInventoryMaterials(player.inventory);
    craftGrid.forEach(cell => {
        if (cell && cell.type && cell.count > 0 && !hasAnyEnchant(cell)) {
            counts[cell.type] = (counts[cell.type] || 0) + cell.count;
        }
    });
    return counts;
}

function deductSingleMaterialFromBag(type) {
    for (let i = 0; i < player.inventory.length; i++) {
        const slot = player.inventory[i];
        if (!slot || slot.type !== type || hasAnyEnchant(slot)) continue;
        slot.count -= 1;
        if (slot.count <= 0) {
            player.inventory[i] = null;
            if (equippedBagSlot === i) equippedBagSlot = null;
        }
        return true;
    }
    return false;
}

function handleCraftCellClick(cellIdx, addStack = false) {
    const current = craftGrid[cellIdx];

    if (!current) {
        if (!selectedCraftMaterial) {
            game.showNotification('Pilih bahan di bawah Grid terlebih dahulu.');
            return;
        }
        if (deductSingleMaterialFromBag(selectedCraftMaterial)) {
            craftGrid[cellIdx] = { type: selectedCraftMaterial, count: 1 };
            sounds.playClickSound();
            syncHeldVisual();
            updateInventoryUI();
            renderCraftingMenu();
        }
        return;
    }

    if (addStack && selectedCraftMaterial === current.type) {
        if (deductSingleMaterialFromBag(selectedCraftMaterial)) {
            current.count += 1;
            sounds.playClickSound();
            syncHeldVisual();
            updateInventoryUI();
            renderCraftingMenu();
        }
        return;
    }

    const leftover = insertItemIntoSlots(player.inventory, { type: current.type, count: current.count });
    if (leftover > 0) {
        current.count = leftover;
        game.showNotification('Tas penuh.');
    } else {
        craftGrid[cellIdx] = null;
    }
    sounds.playClickSound();
    updateInventoryUI();
    renderCraftingMenu();
}

function executeGridCraft(craftMax = false) {
    const match = matchCraftingGrid(craftGrid, craftGridSize);
    if (!match) return;

    const { recipe } = match;
    let totalCrafted = 0;

    while (true) {
        const currentMatch = matchCraftingGrid(craftGrid, craftGridSize);
        if (!currentMatch || currentMatch.recipe.id !== recipe.id) break;

        const probeBag = player.inventory.map(s => (s ? { ...s } : null));
        if (insertItemIntoSlots(probeBag, { type: recipe.result, count: recipe.resultCount }) > 0) {
            if (totalCrafted === 0) {
                game.showNotification('Tas penuh. Kosongkan slot terlebih dahulu.');
            }
            break;
        }

        consumeCraftingGrid(craftGrid, 1);
        insertItemIntoSlots(player.inventory, { type: recipe.result, count: recipe.resultCount });
        totalCrafted += recipe.resultCount;

        if (!craftMax) break;

        const gridEmpty = craftGrid.every(c => !c);
        if (gridEmpty && canCraftRecipeFromSlots(player.inventory, recipe)) {
            populateGridForRecipe(player.inventory, craftGrid, craftGridSize, recipe);
        }
    }

    if (totalCrafted > 0) {
        sounds.playPlaceSound();
        game.showNotification(`${recipe.resultName} x${totalCrafted} dirakit ke Tas.`);
        syncHeldVisual();
        updateInventoryUI();
        renderCraftingMenu();
    }
}

function renderCraftingMenu() {
    const modeBadge = document.getElementById('craft-mode-badge');
    const footerTip = document.getElementById('crafting-footer-tip');
    if (modeBadge) {
        modeBadge.textContent = craftGridSize === 3 ? '3x3 Meja Crafting' : '2x2 Rakit Tangan';
        modeBadge.classList.toggle('emerald', craftGridSize === 3);
    }
    if (footerTip) {
        footerTip.textContent = craftGridSize === 3
            ? 'Meja Crafting aktif (3x3). Susun bahan manual di Grid atau klik resep untuk mengisi pola otomatis.'
            : 'Mode Rakit Tangan (2x2). Rakit Meja Crafting lalu pasang di dunia untuk membuka seluruh resep 3x3.';
    }

    const bagCounts = countInventoryMaterials(player.inventory);
    const availableTypes = Object.keys(bagCounts).filter(
        t => bagCounts[t] > 0 && getEquipmentCategory(t) === null && t !== 'enchanted_book'
    );
    if (!selectedCraftMaterial || !bagCounts[selectedCraftMaterial]) {
        selectedCraftMaterial = availableTypes[0] || null;
    }

    // 1. Render Interactive 2x2 / 3x3 Grid
    const boardEl = document.getElementById('crafting-grid-board');
    if (boardEl) {
        boardEl.className = `craft-matrix grid-${craftGridSize}x${craftGridSize}`;
        boardEl.innerHTML = '';
        for (let idx = 0; idx < craftGridSize * craftGridSize; idx++) {
            const cell = craftGrid[idx];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'craft-cell' + (cell ? ' filled' : '');
            if (cell) {
                btn.title = `${getItemName(cell.type)} (${cell.count}) - Klik untuk melepas ke Tas`;
                btn.innerHTML = `
                    <div class="item-visual">${getItemVisualHTML(cell.type, 24)}</div>
                    ${cell.count > 1 ? `<span class="item-count">${cell.count}</span>` : ''}
                `;
            } else {
                btn.title = selectedCraftMaterial
                    ? `Taruh 1 ${getItemName(selectedCraftMaterial)}`
                    : 'Kotak kosong';
            }
            btn.addEventListener('click', (e) => handleCraftCellClick(idx, e.shiftKey || craftStackMode));
            btn.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                handleCraftCellClick(idx, true);
            });
            boardEl.appendChild(btn);
        }
    }

    // 2. Render Output Slot & Craft Buttons
    const match = matchCraftingGrid(craftGrid, craftGridSize);
    const outSlot = document.getElementById('craft-output-slot');
    const onceBtn = document.getElementById('craft-once-btn');
    const onceLabel = document.getElementById('craft-once-label');
    const maxBtn = document.getElementById('craft-max-btn');

    if (outSlot) {
        if (match) {
            outSlot.disabled = false;
            outSlot.classList.add('ready');
            outSlot.title = `Klik untuk merakit ${match.recipe.resultName} x${match.recipe.resultCount}`;
            outSlot.innerHTML = `
                <div class="item-visual">${getItemVisualHTML(match.recipe.result, 30)}</div>
                ${match.recipe.resultCount > 1 ? `<span class="item-count">x${match.recipe.resultCount}</span>` : ''}
            `;
        } else {
            outSlot.disabled = true;
            outSlot.classList.remove('ready');
            outSlot.title = 'Susun bahan sesuai resep Minecraft';
            outSlot.innerHTML = '';
        }
    }
    if (onceBtn && onceLabel) {
        onceBtn.disabled = !match;
        onceLabel.textContent = match
            ? `Rakit ${match.recipe.resultName}${match.recipe.resultCount > 1 ? ` x${match.recipe.resultCount}` : ''}`
            : 'Susun Pola';
    }
    if (maxBtn) {
        maxBtn.disabled = !match;
    }

    // 3. Render Clickable Bag Palette
    const paletteEl = document.getElementById('crafting-bag-palette');
    if (paletteEl) {
        paletteEl.innerHTML = '';
        if (availableTypes.length === 0) {
            paletteEl.innerHTML = `<span class="info-tip">Tidak ada bahan mentah tersisa di Tas.</span>`;
        } else {
            availableTypes.forEach(matType => {
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'palette-chip mc-slot-chip' + (selectedCraftMaterial === matType ? ' selected' : '');
                chip.title = `${getItemName(matType)} (${bagCounts[matType]})`;
                chip.innerHTML = `
                    <div class="item-visual">${getItemVisualHTML(matType, 24)}</div>
                    <span class="item-count">${bagCounts[matType]}</span>
                `;
                chip.addEventListener('click', () => {
                    selectedCraftMaterial = matType;
                    renderCraftingMenu();
                });
                paletteEl.appendChild(chip);
            });
        }
    }

    // 4. Render Minecraft Recipe Book
    const listEl = document.getElementById('recipes-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const combinedCounts = getCombinedCraftingCounts();
    const filtered = CRAFTING_RECIPES.filter(recipe => {
        if (activeCraftCategory !== 'all' && recipe.category !== activeCraftCategory) return false;
        const hasMats = Object.entries(recipe.ingredients).every(
            ([ing, req]) => (combinedCounts[ing] || 0) >= req
        );
        if (craftReadyOnly && (!hasMats || recipe.gridSize > craftGridSize)) return false;
        return true;
    });

    if (filtered.length === 0) {
        listEl.innerHTML = `<div class="empty-state-box">Belum ada resep pada kategori ini yang siap dirakit pada mode ${craftGridSize}x${craftGridSize}.</div>`;
        return;
    }

    filtered.forEach(recipe => {
        const needsTable = recipe.gridSize > craftGridSize;
        const hasMats = Object.entries(recipe.ingredients).every(
            ([ing, req]) => (combinedCounts[ing] || 0) >= req
        );
        const canAutoFill = !needsTable && hasMats;

        const card = document.createElement('div');
        card.className = 'recipe-card' + (canAutoFill ? ' craftable' : '');

        const ingPills = Object.entries(recipe.ingredients).map(([ing, req]) => {
            const have = combinedCounts[ing] || 0;
            const ok = have >= req;
            return `
                <span class="ing-pill ${ok ? 'ok' : 'missing'}">
                    ${getItemVisualHTML(ing, 14)}
                    <span>${getItemName(ing)} ${have}/${req}</span>
                </span>
            `;
        }).join('');

        const btnLabel = needsTable
            ? 'Butuh Meja Crafting 3x3'
            : hasMats
                ? 'Susun ke Grid'
                : 'Bahan Belum Cukup';

        card.innerHTML = `
            <div class="recipe-top">
                <div class="recipe-icon-box">
                    ${getItemVisualHTML(recipe.result, 26)}
                    ${recipe.resultCount > 1 ? `<span class="recipe-qty">x${recipe.resultCount}</span>` : ''}
                </div>
                <div style="flex: 1; min-width: 0;">
                    <div class="recipe-title-row">
                        <h3 class="recipe-title">${recipe.resultName}</h3>
                        <span class="recipe-grid-tag ${needsTable ? 'locked' : ''}">${recipe.gridSize}x${recipe.gridSize}</span>
                    </div>
                    <p class="recipe-desc">${recipe.description}</p>
                </div>
            </div>
            <div class="recipe-ingredients">${ingPills}</div>
            <button type="button" class="primary-btn" ${canAutoFill ? '' : 'disabled'}>
                ${svgIcon('hammer', 15)}
                <span>${btnLabel}</span>
            </button>
        `;

        if (canAutoFill) {
            card.querySelector('button')?.addEventListener('click', () => {
                const res = populateGridForRecipe(player.inventory, craftGrid, craftGridSize, recipe);
                if (!res.ok) {
                    game.showNotification(res.reason);
                    return;
                }
                sounds.playClickSound();
                setCraftMobilePane('grid');
                syncHeldVisual();
                updateInventoryUI();
                renderCraftingMenu();
            });
        }

        listEl.appendChild(card);
    });
}

function setCraftMobilePane(pane = 'grid') {
    const cols = document.querySelector('#crafting-modal .crafting-columns');
    if (cols) cols.setAttribute('data-active-pane', pane);
    document.querySelectorAll('#craft-mobile-tabs .mobile-wb-tab').forEach(btn => {
        const isActive = btn.getAttribute('data-craft-pane') === pane;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
}

function setEnchantMobilePane(pane = 'table') {
    const cols = document.querySelector('#enchant-modal .enchant-columns');
    if (cols) cols.setAttribute('data-active-pane', pane);
    document.querySelectorAll('#enchant-mobile-tabs .mobile-wb-tab').forEach(btn => {
        const isActive = btn.getAttribute('data-enchant-pane') === pane;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
}

function openCraftingMenu(forceTable = false) {
    lastWorkbenchTab = 'crafting';
    flushCraftingGridToInventory();
    const hasNearbyTable = forceTable || findNearbyStationBlock('crafting', 5) !== null;
    craftGridSize = hasNearbyTable ? 3 : 2;
    craftGrid = Array(craftGridSize * craftGridSize).fill(null);
    setCraftMobilePane('grid');
    openGameplayModal('crafting-modal');
    renderCraftingMenu();
}

function getSlotRefItem(ref) {
    if (!ref) return null;
    return ref.source === 'armor' ? player.armor[ref.key] : player.inventory[ref.key];
}

function setSlotRefItem(ref, nextItem) {
    if (!ref) return;
    if (ref.source === 'armor') {
        player.armor[ref.key] = nextItem;
    } else {
        player.inventory[ref.key] = nextItem;
    }
}

function sameSlotRef(a, b) {
    return !!(a && b && a.source === b.source && a.key === b.key);
}

function resolveEnchantTableStation() {
    if (activeEnchantTablePos) {
        const block = world.getBlockAt(
            activeEnchantTablePos.x,
            activeEnchantTablePos.y,
            activeEnchantTablePos.z
        );
        if (block && normalizeBlockType(block) === 'enchanting_table') {
            return activeEnchantTablePos;
        }
    }
    activeEnchantTablePos = findNearbyStationBlock('enchanting_table', 5);
    return activeEnchantTablePos;
}

function collectTableCandidates() {
    const list = [];
    ['helmet', 'chestplate', 'leggings', 'boots'].forEach(slotName => {
        const item = player.armor[slotName];
        if (item && !hasAnyEnchant(item)) {
            list.push({ source: 'armor', key: slotName, item, whereLabel: 'Terpasang' });
        }
    });
    player.inventory.forEach((item, idx) => {
        if (!item) return;
        const isGear = getEquipmentCategory(item.type) !== null && !hasAnyEnchant(item);
        const isBlankBook = item.type === 'book';
        if (isGear || isBlankBook) {
            list.push({ source: 'bag', key: idx, item, whereLabel: `Slot Tas #${idx + 1}` });
        }
    });
    return list;
}

function collectAnvilTargets() {
    const list = [];
    ['helmet', 'chestplate', 'leggings', 'boots'].forEach(slotName => {
        const item = player.armor[slotName];
        if (item) {
            list.push({ source: 'armor', key: slotName, item, whereLabel: 'Terpasang' });
        }
    });
    player.inventory.forEach((item, idx) => {
        if (!item) return;
        if (getEquipmentCategory(item.type) !== null || item.type === 'enchanted_book') {
            list.push({ source: 'bag', key: idx, item, whereLabel: `Slot Tas #${idx + 1}` });
        }
    });
    return list;
}

function collectAnvilSacrifices(targetRef) {
    const targetItem = getSlotRefItem(targetRef);
    if (!targetItem) return [];
    const list = [];

    player.inventory.forEach((item, idx) => {
        if (!item) return;
        const ref = { source: 'bag', key: idx };
        if (sameSlotRef(ref, targetRef)) return;
        if (!hasAnyEnchant(item)) return;

        const compatible =
            item.type === 'enchanted_book' ||
            (getEquipmentCategory(targetItem.type) !== null && item.type === targetItem.type);
        if (compatible) {
            list.push({ ...ref, item, whereLabel: `Slot Tas #${idx + 1}` });
        }
    });
    return list;
}

function handleApplyTableOffer(offer) {
    const targetItem = getSlotRefItem(selectedTableCandidateRef);
    if (!targetItem || !offer) return;

    const counts = countInventoryMaterials(player.inventory);
    if (player.xpLevel < offer.reqLevel) {
        game.showNotification(`Butuh minimal Level XP ${offer.reqLevel}.`);
        return;
    }
    if ((counts.lapis || 0) < offer.lapisCost) {
        game.showNotification(`Butuh ${offer.lapisCost} Lapis Lazuli.`);
        return;
    }

    const enchantedResult = applyEnchantTableOffer(targetItem, offer);

    // Ensure bag space if splitting 1 Blank Book from a stack > 1
    if (targetItem.type === 'book' && targetItem.count > 1) {
        const probe = player.inventory.map(s => (s ? { ...s } : null));
        probe[selectedTableCandidateRef.key] = { ...targetItem, count: targetItem.count - 1 };
        deductRecipeFromSlots(probe, { ingredients: { lapis: offer.lapisCost } });
        if (insertItemIntoSlots(probe, enchantedResult) > 0) {
            game.showNotification('Tas penuh. Kosongkan 1 slot untuk Buku Enchant.');
            return;
        }
        deductRecipeFromSlots(player.inventory, { ingredients: { lapis: offer.lapisCost } });
        targetItem.count -= 1;
        insertItemIntoSlots(player.inventory, enchantedResult);
    } else {
        deductRecipeFromSlots(player.inventory, { ingredients: { lapis: offer.lapisCost } });
        setSlotRefItem(selectedTableCandidateRef, enchantedResult);
    }

    player.xpLevel = Math.max(0, player.xpLevel - offer.levelCost);
    player.enchantSeed = ((player.enchantSeed * 1664525 + 1013904223) >>> 1) || 1;

    const gainedLabels = formatEnchantList(enchantedResult).join(', ');
    sounds.playEnchantSound();
    flashScreen('rgba(147, 51, 234, 0.28)', 110, 240);
    game.showNotification(`${getItemName(enchantedResult.type)} mendapat mantra: ${gainedLabels}.`);

    syncHeldVisual();
    updateXpUI();
    updateArmorUI();
    updateInventoryUI();
    renderEnchantMenu();
}

function renderEnchantMenu() {
    const stationPos = resolveEnchantTableStation();
    const shelfCount = stationPos
        ? countEnchantingBookshelves(world.boundGetBlockAt, stationPos.x, stationPos.y, stationPos.z)
        : 0;
    const maxTableLevel = stationPos ? (5 + Math.round((Math.min(15, shelfCount) / 15) * 25)) : 0;

    const shelfBadge = document.getElementById('enchant-shelf-badge');
    if (shelfBadge) {
        shelfBadge.textContent = stationPos
            ? `${shelfCount} / 15 Rak Buku (Maks Lv. ${maxTableLevel})`
            : 'Meja Belum Dipasang';
    }

    const counts = countInventoryMaterials(player.inventory);
    const resBar = document.getElementById('enchant-resources-bar');
    if (resBar) {
        resBar.innerHTML = `
            <span class="mat-chip">
                ${svgIcon('zap', 15)}
                <span>Level XP:</span>
                <strong>Lv. ${player.xpLevel} (${player.xp}/${getXpForNextLevel(player.xpLevel)})</strong>
            </span>
            <span class="mat-chip">
                ${svgIcon('library', 15)}
                <span>Rak Buku Aktif:</span>
                <strong>${stationPos ? `${shelfCount}/15` : 'Belum ada Meja'}</strong>
            </span>
            <span class="mat-chip">
                ${getItemVisualHTML('lapis', 15)}
                <span>Lapis Lazuli:</span>
                <strong>${counts.lapis || 0}</strong>
            </span>
            <span class="mat-chip">
                ${getItemVisualHTML('book', 15)}
                <span>Buku Kosong:</span>
                <strong>${counts.book || 0}</strong>
            </span>
        `;
    }

    // 1. Left Column: Minecraft Enchanting Table (3-Slot Altar)
    const tableCandidates = collectTableCandidates();
    if (
        selectedTableCandidateRef &&
        !tableCandidates.some(c => sameSlotRef(c, selectedTableCandidateRef))
    ) {
        selectedTableCandidateRef = null;
    }
    if (!selectedTableCandidateRef && tableCandidates.length > 0) {
        selectedTableCandidateRef = { source: tableCandidates[0].source, key: tableCandidates[0].key };
    }

    const tableCandEl = document.getElementById('enchant-table-candidates');
    if (tableCandEl) {
        tableCandEl.innerHTML = '';
        if (tableCandidates.length === 0) {
            tableCandEl.innerHTML = `<div class="empty-state-box">Tidak ada perlengkapan polos atau Buku Kosong. Item yang sudah bermantra digabungkan di Paron kanan.</div>`;
        } else {
            tableCandidates.forEach(entry => {
                const isSel = sameSlotRef(selectedTableCandidateRef, entry);
                const row = document.createElement('button');
                row.type = 'button';
                row.className = 'select-item-row' + (isSel ? ' selected' : '');
                const qtyText = entry.item.count > 1 ? ` x${entry.item.count}` : '';
                row.innerHTML = `
                    <span class="select-item-left">
                        ${getItemVisualHTML(entry.item.type, 20)}
                        <span><strong>${getItemName(entry.item.type)}${qtyText}</strong></span>
                    </span>
                    <span class="select-item-sub">${entry.whereLabel}</span>
                `;
                row.addEventListener('click', () => {
                    selectedTableCandidateRef = { source: entry.source, key: entry.key };
                    renderEnchantMenu();
                });
                tableCandEl.appendChild(row);
            });
        }
    }

    const altarStageEl = document.getElementById('enchant-altar-stage');
    if (altarStageEl) {
        const chosenForStage = getSlotRefItem(selectedTableCandidateRef);
        const lapisCount = counts.lapis || 0;
        altarStageEl.innerHTML = `
            <div class="mc-altar-book" title="Altar Enchant">${svgIcon('bookOpen', 26, '#f5d0fe')}</div>
            <div class="mc-stage-slot ${chosenForStage ? 'has-item' : ''}" title="${chosenForStage ? getItemName(chosenForStage.type) : 'Item Polos / Buku'}">
                ${chosenForStage ? `<div class="item-visual">${getItemVisualHTML(chosenForStage.type, 26)}</div>` : svgIcon('sword', 18, '#555555')}
            </div>
            <span class="mc-stage-op">+</span>
            <div class="mc-stage-slot ${lapisCount > 0 ? 'has-item' : ''}" title="Lapis Lazuli (${lapisCount})">
                <div class="item-visual">${getItemVisualHTML('lapis', 24)}</div>
                <span class="item-count">${lapisCount}</span>
            </div>
        `;
    }

    const offersEl = document.getElementById('enchant-table-offers');
    if (offersEl) {
        offersEl.innerHTML = '';
        const chosenItem = getSlotRefItem(selectedTableCandidateRef);
        if (!stationPos) {
            offersEl.innerHTML = `<div class="empty-state-box">Pasang Meja Enchant di dunia (jarak maks 5 blok) atau klik kanan Meja Enchant untuk membuka 3 tawaran mantra.</div>`;
        } else if (!chosenItem) {
            offersEl.innerHTML = `<div class="empty-state-box">Pilih perlengkapan polos atau Buku Kosong di atas.</div>`;
        } else {
            const tableRes = getEnchantTableOffers(chosenItem, shelfCount, player.enchantSeed);
            if (!tableRes.eligible) {
                offersEl.innerHTML = `<div class="empty-state-box">${tableRes.reason}</div>`;
            } else {
                const RUNE_STRINGS = ['ᔑ ʖ ᓵ ↸ ᒷ ⎓', '⊣ ⍑ ╎ ⋮ ꖌ ꖎ', 'ᒲ リ 𝙹 !¡ ᑑ ∷'];
                tableRes.offers.forEach((offer, idx) => {
                    const hasXp = player.xpLevel >= offer.reqLevel;
                    const hasLapis = (counts.lapis || 0) >= offer.lapisCost;
                    const canBuy = hasXp && hasLapis;
                    const clueText = `${offer.clue.label}${offer.hasBonusHint ? ' ... ?' : ''}`;

                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'enchant-offer-btn';
                    btn.disabled = !canBuy;
                    btn.innerHTML = `
                        <div class="offer-left">
                            <span class="offer-tier-badge">${ROMAN_NUMERALS[offer.tier]}</span>
                            <div>
                                <div class="offer-runes">${RUNE_STRINGS[idx % RUNE_STRINGS.length]}</div>
                                <div class="offer-clue-text">${clueText}</div>
                                <div class="offer-sub-text">Biaya: ${offer.lapisCost} Lapis dan ${offer.levelCost} Level XP</div>
                            </div>
                        </div>
                        <div class="offer-cost-meta">
                            <span class="${hasXp ? 'offer-req-ok' : 'offer-req-low'}">Min. Lv. ${offer.reqLevel}</span>
                            <span>-${offer.lapisCost} Lapis</span>
                        </div>
                    `;
                    if (canBuy) {
                        btn.addEventListener('click', () => handleApplyTableOffer(offer));
                    }
                    offersEl.appendChild(btn);
                });
            }
        }
    }

    // 2. Right Column: Minecraft Anvil Combining
    const anvilTargets = collectAnvilTargets();
    if (anvilTargetRef && !anvilTargets.some(t => sameSlotRef(t, anvilTargetRef))) {
        anvilTargetRef = null;
    }
    if (!anvilTargetRef && anvilTargets.length > 0) {
        const preferred = anvilTargets.find(t => !sameSlotRef(t, anvilSacrificeRef)) || anvilTargets[0];
        anvilTargetRef = { source: preferred.source, key: preferred.key };
    }

    const anvilTargetEl = document.getElementById('anvil-target-list');
    if (anvilTargetEl) {
        anvilTargetEl.innerHTML = '';
        if (anvilTargets.length === 0) {
            anvilTargetEl.innerHTML = `<div class="empty-state-box">Belum ada perlengkapan atau Buku Enchant di Tas.</div>`;
        } else {
            anvilTargets.forEach(entry => {
                const isSel = sameSlotRef(anvilTargetRef, entry);
                const enchStr = formatEnchantList(entry.item).join(', ');
                const row = document.createElement('button');
                row.type = 'button';
                row.className = 'select-item-row' + (isSel ? ' selected' : '');
                row.innerHTML = `
                    <span class="select-item-left">
                        ${getItemVisualHTML(entry.item.type, 20)}
                        <span>
                            <strong>${getItemName(entry.item.type)}</strong>
                            ${enchStr ? `<span class="select-item-sub"> (${enchStr})</span>` : ''}
                        </span>
                    </span>
                    <span class="select-item-sub">${entry.whereLabel}</span>
                `;
                row.addEventListener('click', () => {
                    anvilTargetRef = { source: entry.source, key: entry.key };
                    if (sameSlotRef(anvilTargetRef, anvilSacrificeRef)) {
                        anvilSacrificeRef = null;
                    }
                    renderEnchantMenu();
                });
                anvilTargetEl.appendChild(row);
            });
        }
    }

    const sacrifices = collectAnvilSacrifices(anvilTargetRef);
    if (anvilSacrificeRef && !sacrifices.some(s => sameSlotRef(s, anvilSacrificeRef))) {
        anvilSacrificeRef = null;
    }
    if (!anvilSacrificeRef && sacrifices.length > 0) {
        anvilSacrificeRef = { source: sacrifices[0].source, key: sacrifices[0].key };
    }

    const anvilSacEl = document.getElementById('anvil-sacrifice-list');
    if (anvilSacEl) {
        anvilSacEl.innerHTML = '';
        if (!anvilTargetRef) {
            anvilSacEl.innerHTML = `<div class="empty-state-box">Pilih Item Utama terlebih dahulu.</div>`;
        } else if (sacrifices.length === 0) {
            anvilSacEl.innerHTML = `<div class="empty-state-box">Belum ada Buku Enchant atau perlengkapan sejenis bermantra di Tas.</div>`;
        } else {
            sacrifices.forEach(entry => {
                const isSel = sameSlotRef(anvilSacrificeRef, entry);
                const enchStr = formatEnchantList(entry.item).join(', ');
                const row = document.createElement('button');
                row.type = 'button';
                row.className = 'select-item-row' + (isSel ? ' selected' : '');
                row.innerHTML = `
                    <span class="select-item-left">
                        ${getItemVisualHTML(entry.item.type, 20)}
                        <span>
                            <strong>${getItemName(entry.item.type)}</strong>
                            ${enchStr ? `<span class="select-item-sub"> (${enchStr})</span>` : ''}
                        </span>
                    </span>
                    <span class="select-item-sub">${entry.whereLabel}</span>
                `;
                row.addEventListener('click', () => {
                    anvilSacrificeRef = { source: entry.source, key: entry.key };
                    renderEnchantMenu();
                });
                anvilSacEl.appendChild(row);
            });
        }
    }

    const previewBox = document.getElementById('anvil-preview-box');
    const applyBtn = document.getElementById('apply-anvil-btn');
    const applyText = document.getElementById('apply-anvil-btn-text');
    const anvilStageEl = document.getElementById('anvil-forge-stage');

    const tItem = getSlotRefItem(anvilTargetRef);
    const sItem = getSlotRefItem(anvilSacrificeRef);
    const forgeRes = (tItem && sItem) ? combineAnvilItems(tItem, sItem) : null;

    if (anvilStageEl) {
        anvilStageEl.innerHTML = `
            <div class="mc-stage-slot ${tItem ? 'has-item' : ''}" title="${tItem ? getItemName(tItem.type) : 'Item Utama'}">
                ${tItem ? `<div class="item-visual">${getItemVisualHTML(tItem.type, 26)}</div>` : svgIcon('sword', 18, '#555555')}
            </div>
            <span class="mc-stage-op">+</span>
            <div class="mc-stage-slot ${sItem ? 'has-item' : ''}" title="${sItem ? getItemName(sItem.type) : 'Item Penggabung'}">
                ${sItem ? `<div class="item-visual">${getItemVisualHTML(sItem.type, 26)}</div>` : svgIcon('bookMarked', 18, '#555555')}
            </div>
            <span class="mc-stage-op">${svgIcon('arrowRight', 18, '#2b2b2b')}</span>
            <div class="mc-stage-slot result ${forgeRes?.ok ? 'ready' : ''}" title="${forgeRes?.ok ? getItemName(forgeRes.resultItem.type) : 'Hasil Tempaan'}">
                ${forgeRes?.ok ? `<div class="item-visual">${getItemVisualHTML(forgeRes.resultItem.type, 26)}</div>` : ''}
            </div>
        `;
    }

    if (previewBox && applyBtn && applyText) {
        if (!tItem || !sItem) {
            previewBox.className = 'anvil-preview-box';
            previewBox.textContent = 'Pilih item utama dan item penggabung untuk melihat hasil tempaan serta biaya Level XP.';
            applyBtn.disabled = true;
            applyText.textContent = 'Pilih Dua Item di Paron';
        } else {
            const res = forgeRes;
            if (!res.ok) {
                previewBox.className = 'anvil-preview-box error';
                previewBox.textContent = res.reason;
                applyBtn.disabled = true;
                applyText.textContent = 'Tidak Dapat Digabung';
            } else {
                const resultEnch = formatEnchantList(res.resultItem).join(', ');
                const enoughXp = player.xpLevel >= res.xpCost;
                previewBox.className = enoughXp ? 'anvil-preview-box ready' : 'anvil-preview-box error';
                previewBox.textContent = `Hasil: ${getItemName(res.resultItem.type)} (${resultEnch}) · Biaya Paron: ${res.xpCost} Level XP${res.conflictWarning ? ` · Catatan: ${res.conflictWarning}` : ''}`;
                applyBtn.disabled = !enoughXp;
                applyText.textContent = enoughXp
                    ? `Tempa di Paron (-${res.xpCost} Level XP)`
                    : `Butuh Level XP ${res.xpCost} (Saat ini Lv. ${player.xpLevel})`;
            }
        }
    }
}

function openEnchantMenu(tablePos = null) {
    lastWorkbenchTab = 'enchant';
    if (tablePos && typeof tablePos.x === 'number') {
        activeEnchantTablePos = tablePos;
    }
    setEnchantMobilePane(anvilSacrificeRef && !tablePos ? 'anvil' : 'table');
    openGameplayModal('enchant-modal');
    renderEnchantMenu();
}

document.getElementById('switch-to-enchant-btn')?.addEventListener('click', () => openEnchantMenu());
document.getElementById('switch-to-craft-btn')?.addEventListener('click', () => openCraftingMenu(false));
document.getElementById('close-crafting-btn')?.addEventListener('click', () => closeAllGameplayModals(true));
document.getElementById('close-enchant-btn')?.addEventListener('click', () => closeAllGameplayModals(true));

document.querySelectorAll('#craft-mobile-tabs .mobile-wb-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        setCraftMobilePane(tab.getAttribute('data-craft-pane') || 'grid');
    });
});
document.querySelectorAll('#enchant-mobile-tabs .mobile-wb-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        setEnchantMobilePane(tab.getAttribute('data-enchant-pane') || 'table');
    });
});

document.getElementById('craft-stack-mode-btn')?.addEventListener('click', (e) => {
    craftStackMode = !craftStackMode;
    const btn = e.currentTarget;
    btn.textContent = craftStackMode ? 'Mode: +1 Tumpuk' : 'Mode: Lepas';
    btn.setAttribute('aria-pressed', craftStackMode ? 'true' : 'false');
    btn.classList.toggle('active-toggle', craftStackMode);
});

document.getElementById('clear-craft-grid-btn')?.addEventListener('click', () => {
    flushCraftingGridToInventory();
    sounds.playClickSound();
    renderCraftingMenu();
});
document.getElementById('craft-output-slot')?.addEventListener('click', () => executeGridCraft(false));
document.getElementById('craft-once-btn')?.addEventListener('click', () => executeGridCraft(false));
document.getElementById('craft-max-btn')?.addEventListener('click', () => executeGridCraft(true));

document.querySelectorAll('#crafting-category-tabs .filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('#crafting-category-tabs .filter-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeCraftCategory = tab.getAttribute('data-craft-cat') || 'all';
        renderCraftingMenu();
    });
});
document.getElementById('craft-ready-only')?.addEventListener('change', (e) => {
    craftReadyOnly = !!e.target.checked;
    renderCraftingMenu();
});

document.getElementById('apply-anvil-btn')?.addEventListener('click', () => {
    const tItem = getSlotRefItem(anvilTargetRef);
    const sItem = getSlotRefItem(anvilSacrificeRef);
    if (!tItem || !sItem) return;

    const res = combineAnvilItems(tItem, sItem);
    if (!res.ok) {
        game.showNotification(res.reason);
        return;
    }
    if (player.xpLevel < res.xpCost) {
        game.showNotification(`Butuh ${res.xpCost} Level XP.`);
        return;
    }

    player.xpLevel = Math.max(0, player.xpLevel - res.xpCost);
    setSlotRefItem(anvilTargetRef, res.resultItem);

    if (sItem.count > 1) {
        sItem.count -= 1;
    } else {
        setSlotRefItem(anvilSacrificeRef, null);
        if (anvilSacrificeRef.source === 'bag' && equippedBagSlot === anvilSacrificeRef.key) {
            equippedBagSlot = anvilTargetRef.source === 'bag' ? anvilTargetRef.key : null;
        }
        anvilSacrificeRef = null;
    }

    sounds.playEnchantSound();
    flashScreen('rgba(168, 85, 247, 0.3)', 120, 260);
    game.showNotification(
        `${getItemName(res.resultItem.type)} ditempa: ${formatEnchantList(res.resultItem).join(', ')}.`
    );

    syncHeldVisual();
    updateXpUI();
    updateArmorUI();
    updateInventoryUI();
    renderEnchantMenu();
});

// ==========================================
// REDSTONE, RAILS, PISTONS & INTERACTIVE BLOCKS
// ==========================================

const poweredDispensers = new Set();
const activePlateTimers = new Map();
let isRefreshingRedstone = false;

function facingFromNormal(normal) {
    if (!normal) return 'up';
    if (normal.y > 0.5) return 'up';
    if (normal.y < -0.5) return 'down';
    if (normal.z < -0.5) return 'n';
    if (normal.z > 0.5) return 's';
    if (normal.x > 0.5) return 'e';
    if (normal.x < -0.5) return 'w';
    return 'up';
}

function getWorldPistonBounds() {
    return {
        minX: world.xOffset,
        maxX: world.xOffset + world.width - 1,
        minY: 1,
        maxY: world.height - 1,
        minZ: world.zOffset,
        maxZ: world.zOffset + world.depth - 1
    };
}

function cleanUnsupportedAttachmentsAround(cx, cy, cz, radius = 2) {
    let removedAny = false;
    for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dz = -radius; dz <= radius; dz++) {
                const x = cx + dx;
                const y = cy + dy;
                const z = cz + dz;
                const raw = world.getBlockAt(x, y, z);
                if (!raw) continue;
                const base = normalizeBlockType(raw);
                if (
                    base === 'rail' ||
                    base === 'powered_rail' ||
                    base === 'redstone' ||
                    base === 'pressure_plate' ||
                    base === 'lever' ||
                    base === 'button' ||
                    base === 'crop'
                ) {
                    const sup = getAttachedSupportPos(x, y, z, raw);
                    const supRaw = world.getBlockAt(sup.x, sup.y, sup.z);
                    if (!isSolidBlock(supRaw) || normalizeBlockType(supRaw) === 'piston_head') {
                        world.removeBlock(x, y, z, true, true);
                        world.spawnBlockBreakParticles(x, y, z, base);
                        addItemToInventory(base, 1);
                        activePlateTimers.delete(`${x},${y},${z}`);
                        removedAny = true;
                    }
                }
            }
        }
    }
    if (removedAny) {
        world.updateMesh();
    }
    return removedAny;
}

function updateRailNetworkAround(cx, cy, cz, radius = 1) {
    let changed = false;
    for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dz = -radius; dz <= radius; dz++) {
                const x = cx + dx;
                const y = cy + dy;
                const z = cz + dz;
                const raw = world.getBlockAt(x, y, z);
                if (!raw || !isRailBlock(raw)) continue;

                const parsed = parseBlockState(raw);
                const nextShape = computeRailShape(world.boundGetBlockAt, x, y, z, true, parsed.shape);
                // Preserve manually rotated rollercoaster curves unless an adjacent elevated rail requires a slope
                if (manualRailLocks.has(`${x},${y},${z}`) && !nextShape.startsWith('asc_')) {
                    continue;
                }
                let nextType = `${parsed.base}_${nextShape}`;
                if (parsed.base === 'powered_rail' && parsed.active) {
                    nextType += '_on';
                }
                if (raw !== nextType) {
                    world.addBlock(x, y, z, nextType, true, true);
                    changed = true;
                }
            }
        }
    }
    if (changed) {
        world.updateMesh();
    }
    return changed;
}

function pushEntitiesInBox(bx, by, bz, dir) {
    if (!player.ridingMinecart) {
        if (entityOverlapsBlock(player.position.x, player.position.y, player.position.z, player.width / 2, player.height, bx, by, bz)) {
            player.position.x += dir.x * 1.05;
            player.position.y += dir.y * 1.05;
            player.position.z += dir.z * 1.05;
            if (dir.y > 0) {
                player.velocity.y = Math.max(player.velocity.y, 6.0);
                player.isGrounded = false;
            }
            player.camera.position.set(player.position.x, player.position.y + player.eyeHeight, player.position.z);
        }
    }

    for (let i = 0; i < game.mobs.length; i++) {
        const mob = game.mobs[i];
        const rad = (mob.width || 0.6) / 2;
        const h = mob.height || 1.2;
        if (entityOverlapsBlock(mob.position.x, mob.position.y, mob.position.z, rad, h, bx, by, bz)) {
            mob.position.x += dir.x * 1.05;
            mob.position.y += dir.y * 1.05;
            mob.position.z += dir.z * 1.05;
            if (mob.type === 'minecart' && typeof mob.pushImpulse === 'function') {
                mob.pushImpulse(dir.x * 6, dir.z * 6);
                mob.syncRider?.();
            } else if (dir.y > 0) {
                mob.velocity.y = Math.max(mob.velocity.y, 6.0);
                mob.isGrounded = false;
            }
        }
    }
}

const laserBeamGroup = new THREE.Group();
scene.add(laserBeamGroup);
const laserCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95
});
const laserGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff1e38,
    transparent: true,
    opacity: 0.45,
    depthWrite: false
});
let activeLaserBeams = [];

const LASER_UP_AXIS = new THREE.Vector3(0, 1, 0);
const LASER_X_AXIS = new THREE.Vector3(1, 0, 0);
const laserDirVec = new THREE.Vector3();
const laserBeamQuat = new THREE.Quaternion();

function syncLaserBeams() {
    while (laserBeamGroup.children.length > 0) {
        const child = laserBeamGroup.children[0];
        laserBeamGroup.remove(child);
        child.geometry?.dispose();
    }
    activeLaserBeams = [];

    world.forEachLoadedBlock((worldX, y, worldZ, raw) => {
        if (!raw || !raw.startsWith('laser_')) return;
        const parsed = parseBlockState(raw);
        if (!parsed.active) return;
        const beam = computeLaserBeam(world.boundGetBlockAt, worldX, y, worldZ, parsed.facing || 'e', 20);
        activeLaserBeams.push(beam);

        if (beam.length > 0) {
            const len = beam.worldLength ?? beam.length;
            const uDir = beam.unitDir || beam.dir;
            const midOffset = 0.5 + len * 0.5;
            const mx = worldX + uDir.x * midOffset;
            const my = y + uDir.y * midOffset;
            const mz = worldZ + uDir.z * midOffset;

            if (uDir.y <= -0.999) {
                laserBeamQuat.setFromAxisAngle(LASER_X_AXIS, Math.PI);
            } else {
                laserDirVec.set(uDir.x, uDir.y, uDir.z).normalize();
                laserBeamQuat.setFromUnitVectors(LASER_UP_AXIS, laserDirVec);
            }

            const coreGeo = new THREE.BoxGeometry(0.1, len, 0.1);
            const glowGeo = new THREE.BoxGeometry(0.28, len, 0.28);
            const coreMesh = new THREE.Mesh(coreGeo, laserCoreMat);
            coreMesh.position.set(mx, my, mz);
            coreMesh.quaternion.copy(laserBeamQuat);
            const glowMesh = new THREE.Mesh(glowGeo, laserGlowMat);
            glowMesh.position.set(mx, my, mz);
            glowMesh.quaternion.copy(laserBeamQuat);
            laserBeamGroup.add(coreMesh, glowMesh);
        }
    });
}

function triggerGravityBlocksAround(cx, cy, cz, radius = 1) {
    let unsupported = collectUnsupportedGravityBlocks(world.boundGetBlockAt, cx, cy, cz, radius, world.height - 1);
    if (isOneBlockMode()) {
        unsupported = unsupported.filter(
            b => !(b.x === ONE_BLOCK_POS.x && b.y === ONE_BLOCK_POS.y && b.z === ONE_BLOCK_POS.z)
        );
    }
    if (unsupported.length === 0) return false;

    let detachedLaser = false;
    for (const b of unsupported) {
        const parsed = parseBlockState(b.type);
        const coordKey = `${b.x},${b.y},${b.z}`;
        delete game.blockHits[coordKey];

        let chestData = null;
        if (parsed.base === 'chest' && game.chests[coordKey]) {
            chestData = game.chests[coordKey];
            delete game.chests[coordKey];
        }

        let fallType = b.type;
        if (parsed.base === 'laser') {
            fallType = `laser_${parsed.facing || 'e'}`;
            if (parsed.active) detachedLaser = true;
        }

        world.removeBlock(b.x, b.y, b.z, true, true);
        game.fallingBlocks.push(new FallingBlock(b.x, b.y, b.z, fallType, scene, world, game, chestData));
    }
    world.updateMesh();
    for (const b of unsupported) {
        cleanUnsupportedAttachmentsAround(b.x, b.y, b.z, 1);
    }
    if (detachedLaser) {
        syncLaserBeams();
    }
    return true;
}

function refreshRedstoneAround(cx, cy, cz) {
    if (isRefreshingRedstone) return;
    isRefreshingRedstone = true;
    try {
        let dirty = false;
        const pushedCoords = [];
        const wireCoords = [];
        const bounds = getWorldPistonBounds();

        const collectConnectedCircuit = (targetBase, maxDist, extraSeeds = []) => {
            const found = [];
            const seen = new Set();
            const queue = [];
            const seedAt = (ox, oy, oz, rad) => {
                for (let dx = -rad; dx <= rad; dx++) {
                    for (let dy = -rad; dy <= rad; dy++) {
                        for (let dz = -rad; dz <= rad; dz++) {
                            const sx = ox + dx;
                            const sy = oy + dy;
                            const sz = oz + dz;
                            const raw = world.getBlockAt(sx, sy, sz);
                            if (!raw || normalizeBlockType(raw) !== targetBase) continue;
                            const k = `${sx},${sy},${sz}`;
                            if (seen.has(k)) continue;
                            seen.add(k);
                            queue.push({ x: sx, y: sy, z: sz, dist: 0 });
                        }
                    }
                }
            };
            seedAt(cx, cy, cz, 2);
            for (const s of extraSeeds) seedAt(s.x, s.y, s.z, 1);
            while (queue.length > 0) {
                const cur = queue.shift();
                found.push(cur);
                if (cur.dist >= maxDist) continue;
                for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                    for (let dy = -1; dy <= 1; dy++) {
                        const nx = cur.x + dx;
                        const ny = cur.y + dy;
                        const nz = cur.z + dz;
                        const k = `${nx},${ny},${nz}`;
                        if (seen.has(k)) continue;
                        const raw = world.getBlockAt(nx, ny, nz);
                        if (!raw || normalizeBlockType(raw) !== targetBase) continue;
                        seen.add(k);
                        queue.push({ x: nx, y: ny, z: nz, dist: cur.dist + 1 });
                    }
                }
            }
            return found;
        };

        // 0. Update Redstone circuit wires (up to REDSTONE_MAX_HOPS connected propagation)
        const wireList = collectConnectedCircuit('redstone', REDSTONE_MAX_HOPS + 2);
        for (const w of wireList) {
            const raw = world.getBlockAt(w.x, w.y, w.z);
            if (!raw) continue;
            wireCoords.push({ x: w.x, y: w.y, z: w.z });
            const nextActive = isRedstoneWireActive(world.boundGetBlockAt, w.x, w.y, w.z);
            const nextType = nextActive ? 'redstone_on' : 'redstone';
            if (raw !== nextType) {
                world.addBlock(w.x, w.y, w.z, nextType, true, true);
                dirty = true;
            }
        }

        // 1. Update Powered Rails (supports up to POWERED_RAIL_MAX_HOPS connected propagation)
        const railList = collectConnectedCircuit('powered_rail', POWERED_RAIL_MAX_HOPS + 2, wireCoords);
        for (const r of railList) {
            const raw = world.getBlockAt(r.x, r.y, r.z);
            if (!raw) continue;
            const parsed = parseBlockState(raw);
            const nextActive = isPoweredRailActive(world.boundGetBlockAt, r.x, r.y, r.z);
            const nextType = `powered_rail_${parsed.shape}${nextActive ? '_on' : ''}`;
            if (raw !== nextType) {
                world.addBlock(r.x, r.y, r.z, nextType, true, true);
                dirty = true;
            }
        }

        // 2. Evaluate Pistons, Dispensers, TNT, and Lasers near origin or connected wires
        const mechCoords = new Set();
        const addMechWindow = (ox, oy, oz, r) => {
            for (let dx = -r; dx <= r; dx++) {
                for (let dy = -r; dy <= r; dy++) {
                    for (let dz = -r; dz <= r; dz++) {
                        mechCoords.add(`${ox + dx},${oy + dy},${oz + dz}`);
                    }
                }
            }
        };
        addMechWindow(cx, cy, cz, 2);
        for (const w of wireCoords) {
            addMechWindow(w.x, w.y, w.z, 1);
        }

        for (const coordKey of mechCoords) {
            const [x, y, z] = coordKey.split(',').map(Number);
            const raw = world.getBlockAt(x, y, z);
            if (!raw) continue;
            const parsed = parseBlockState(raw);
            const base = parsed.base;
            if (base !== 'piston' && base !== 'dispenser' && base !== 'tnt' && base !== 'laser') continue;
            const powered = isMechanismPowered(world.boundGetBlockAt, x, y, z);

            if (base === 'piston') {
                const facing = parsed.facing || 'up';
                const dir = DIRECTION_VECTORS[facing] || DIRECTION_VECTORS.up;
                const headX = x + dir.x;
                const headY = y + dir.y;
                const headZ = z + dir.z;

                if (powered && !parsed.extended) {
                    const plan = planPistonPush(world.boundGetBlockAt, x, y, z, facing, 12, bounds);
                    if (plan.canPush) {
                        if (plan.crushPos) {
                            world.removeBlock(plan.crushPos.x, plan.crushPos.y, plan.crushPos.z, true, true);
                            world.spawnBlockBreakParticles(
                                plan.crushPos.x,
                                plan.crushPos.y,
                                plan.crushPos.z,
                                normalizeBlockType(plan.crushPos.type)
                            );
                        }
                        for (let i = plan.blocks.length - 1; i >= 0; i--) {
                            const b = plan.blocks[i];
                            const destX = b.x + dir.x;
                            const destY = b.y + dir.y;
                            const destZ = b.z + dir.z;
                            pushEntitiesInBox(b.x, b.y, b.z, dir);
                            world.removeBlock(b.x, b.y, b.z, true, true);
                            world.addBlock(destX, destY, destZ, b.type, true, true);
                            pushedCoords.push({ x: b.x, y: b.y, z: b.z }, { x: destX, y: destY, z: destZ });
                        }
                        pushEntitiesInBox(headX, headY, headZ, dir);
                        world.addBlock(headX, headY, headZ, `piston_head_${facing}`, true, true);
                        world.addBlock(x, y, z, `piston_${facing}_extended`, true, true);
                        pushedCoords.push({ x: headX, y: headY, z: headZ });
                        sounds.playPistonSound(true);
                        dirty = true;
                    }
                } else if (!powered && parsed.extended) {
                    const curHead = world.getBlockAt(headX, headY, headZ);
                    if (curHead && normalizeBlockType(curHead) === 'piston_head') {
                        world.removeBlock(headX, headY, headZ, true, true);
                    }
                    world.addBlock(x, y, z, `piston_${facing}`, true, true);
                    pushedCoords.push({ x, y, z }, { x: headX, y: headY, z: headZ });
                    sounds.playPistonSound(false);
                    dirty = true;
                }
            } else if (base === 'dispenser') {
                const dKey = `${x},${y},${z}`;
                if (powered && !poweredDispensers.has(dKey)) {
                    poweredDispensers.add(dKey);
                    activateDispenser(x, y, z);
                } else if (!powered) {
                    poweredDispensers.delete(dKey);
                }
            } else if (base === 'tnt' && powered) {
                world.removeBlock(x, y, z, true, true);
                game.tnts.push(new PrimedTNT(x, y, z, scene, world, game));
                pushedCoords.push({ x, y, z });
                dirty = true;
            } else if (base === 'laser') {
                const facing = parsed.facing || 'e';
                const nextType = `laser_${facing}${powered ? '_on' : ''}`;
                if (raw !== nextType) {
                    world.addBlock(x, y, z, nextType, true, true);
                    sounds.playLaserSound(powered);
                    dirty = true;
                }
            }
        }

        if (dirty) {
            world.updateMesh();
            for (const pt of pushedCoords) {
                cleanUnsupportedAttachmentsAround(pt.x, pt.y, pt.z, 1);
                updateRailNetworkAround(pt.x, pt.y, pt.z, 1);
                triggerGravityBlocksAround(pt.x, pt.y, pt.z, 1);
            }
        }
        syncLaserBeams();
    } finally {
        isRefreshingRedstone = false;
    }
}

function onWorldTopologyChanged(x, y, z, radius = 1) {
    if (isOneBlockMode()) {
        ensureOneBlockExists();
    }
    cleanUnsupportedAttachmentsAround(x, y, z, Math.max(2, radius));
    triggerGravityBlocksAround(x, y, z, radius);
    updateRailNetworkAround(x, y, z, Math.max(1, radius));
    refreshRedstoneAround(x, y, z);
}

function launchMinecartsNear(bx, by, bz) {
    const raw = world.getBlockAt(bx, by, bz);
    const sup = raw ? getAttachedSupportPos(bx, by, bz, raw) : { x: bx, y: by, z: bz };
    for (const mob of game.mobs) {
        if (mob.type !== 'minecart') continue;
        const nearTrigger =
            Math.abs(mob.position.x - bx) <= 2.6 &&
            Math.abs(mob.position.y - by) <= 2.2 &&
            Math.abs(mob.position.z - bz) <= 2.6;
        const nearSupport =
            Math.abs(mob.position.x - sup.x) <= 2.2 &&
            Math.abs(mob.position.y - sup.y) <= 2.2 &&
            Math.abs(mob.position.z - sup.z) <= 2.2;
        if (!nearTrigger && !nearSupport) continue;

        const rail = findRailAtCartPos(world.boundGetBlockAt, mob.position.x, mob.position.y, mob.position.z);
        if (!rail) continue;
        if (Math.hypot(mob.velocity.x, mob.velocity.z) >= 1.2) continue;

        const launch = computeRailLaunchVelocity(world.boundGetBlockAt, rail, bx, bz, 5.5);
        if (Math.hypot(launch.vx, launch.vz) > 0.1) {
            mob.velocity.set(launch.vx, 0, launch.vz);
            mob.cartYaw = Math.atan2(launch.vx, launch.vz);
        }
    }
}

function toggleLever(x, y, z) {
    const raw = world.getBlockAt(x, y, z);
    const parsed = parseBlockState(raw);
    if (parsed.base !== 'lever') return;
    const facing = parsed.facing || 'up';
    const nextOn = !parsed.active;
    world.addBlock(x, y, z, `lever_${facing}${nextOn ? '_on' : ''}`, true);
    sounds.playSwitchSound(nextOn);
    game.showNotification(`Tuas saklar: ${nextOn ? 'Aktif' : 'Mati'}`);
    refreshRedstoneAround(x, y, z);
    if (nextOn) launchMinecartsNear(x, y, z);
}

function pressButton(x, y, z) {
    const raw = world.getBlockAt(x, y, z);
    const parsed = parseBlockState(raw);
    if (parsed.base !== 'button' || parsed.pressed) return;
    const facing = parsed.facing || 'up';
    const pressedState = `button_${facing}_pressed`;
    world.addBlock(x, y, z, pressedState, true);
    sounds.playSwitchSound(true);
    game.showNotification('Tombol batu ditekan.');
    refreshRedstoneAround(x, y, z);
    launchMinecartsNear(x, y, z);

    setTimeout(() => {
        if (world.getBlockAt(x, y, z) === pressedState) {
            world.addBlock(x, y, z, `button_${facing}`, true);
            sounds.playSwitchSound(false);
            refreshRedstoneAround(x, y, z);
        }
    }, 1000);
}

function activateDispenser(x, y, z) {
    sounds.playClickSound();
    world.spawnBlockBreakParticles(x, y, z, 'dispenser');

    const dist = player.position.distanceTo(new THREE.Vector3(x, y, z));
    if (dist < 4.0) {
        let equippedAny = false;
        const armorPieces = {
            helmet: 'helmet_diamond',
            chestplate: 'chestplate_diamond',
            leggings: 'leggings_diamond',
            boots: 'boots_diamond'
        };
        for (const [slot, type] of Object.entries(armorPieces)) {
            if (!player.armor[slot]) {
                player.armor[slot] = { type, count: 1 };
                equippedAny = true;
            } else {
                addItemToInventory(type, 1);
            }
        }
        updateArmorUI();
        updateInventoryUI();
        game.showNotification(
            equippedAny
                ? 'Dispenser memasangkan Zirah Berlian ke tubuhmu.'
                : 'Dispenser meluncurkan Zirah Berlian ke dalam Tas.'
        );
    } else {
        game.showNotification('Dispenser berbunyi klik (mendekatlah dalam jarak 4 blok).');
    }
}

function checkPressurePlates(dt = 0.016) {
    const occupiedNow = new Set();

    const markPos = (px, py, pz) => {
        const bx = Math.round(px);
        const by = Math.floor(py + 0.6);
        const bz = Math.round(pz);
        const block = world.getBlockAt(bx, by, bz);
        if (normalizeBlockType(block) === 'pressure_plate') {
            occupiedNow.add(`${bx},${by},${bz}`);
        }
    };

    if (!player.ridingMinecart) {
        markPos(player.position.x, player.position.y, player.position.z);
    }
    for (let i = 0; i < game.mobs.length; i++) {
        const m = game.mobs[i];
        markPos(m.position.x, m.position.y, m.position.z);
    }

    const changed = [];
    for (const key of occupiedNow) {
        const wasActive = activePlateTimers.has(key);
        activePlateTimers.set(key, 0.45);
        if (!wasActive) {
            const [x, y, z] = key.split(',').map(Number);
            if (normalizeBlockType(world.getBlockAt(x, y, z)) === 'pressure_plate') {
                world.addBlock(x, y, z, 'pressure_plate_pressed', true, true);
                changed.push({ x, y, z, pressed: true });
            }
        }
    }

    for (const [key, remaining] of activePlateTimers.entries()) {
        if (occupiedNow.has(key)) continue;
        const nextRemaining = remaining - dt;
        if (nextRemaining > 0) {
            activePlateTimers.set(key, nextRemaining);
        } else {
            activePlateTimers.delete(key);
            const [x, y, z] = key.split(',').map(Number);
            if (normalizeBlockType(world.getBlockAt(x, y, z)) === 'pressure_plate') {
                world.addBlock(x, y, z, 'pressure_plate', true, true);
                changed.push({ x, y, z, pressed: false });
            }
        }
    }

    if (changed.length > 0) {
        world.updateMesh();
        sounds.playSwitchSound(changed.some(c => c.pressed));
        for (const c of changed) {
            refreshRedstoneAround(c.x, c.y, c.z);
        }
    }
}

// ==========================================
// HUD BARS & ANIMATION LOOP (MINECRAFT PIXEL SPRITES)
// ==========================================

function mcHeartSVG(state) {
    const fill = state === 'empty' ? '#3d3d3d' : '#ff1a1a';
    const shine = state === 'empty' ? '#525252' : '#ffb4b4';
    const body = state === 'half'
        ? `<path d="M2 2h3v1h1v1h1v7H6v-1H5v-1H4V8H3V7H2V2z" fill="${fill}"/><rect x="3" y="3" width="1" height="1" fill="${shine}"/>`
        : `<path d="M2 2h3v1h1v1h2V3h1V2h3v5h-1v1h-1v1H9v1H8v1H6v-1H5v-1H4V8H3V7H2V2z" fill="${fill}"/>${state === 'full' ? `<rect x="3" y="3" width="1" height="1" fill="${shine}"/>` : ''}`;
    return `<svg class="mc-stat-sprite" viewBox="0 0 14 13" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 1h3v1h1v1h2V2h1V1h3v1h1v5h-1v1h-1v1h-1v1H9v1H8v1H6v-1H5v-1H4V9H3V8H2V7H1V2h1V1z" fill="#000"/><path d="M2 2h3v1h1v1h2V3h1V2h3v5h-1v1h-1v1H9v1H8v1H6v-1H5v-1H4V8H3V7H2V2z" fill="#2b2b2b"/>${body}</svg>`;
}

function mcArmorSVG(state) {
    const fill = state === 'empty' ? '#3d3d3d' : '#d4d4d8';
    const shade = state === 'empty' ? '#2c2c2c' : '#9ca3af';
    const body = state === 'half'
        ? `<path d="M2 2h3v2h2v7H3V6H2V2z" fill="${fill}"/><rect x="3" y="3" width="1" height="1" fill="#fff"/>`
        : `<path d="M2 2h3v2h4V2h3v4h-1v5H3V6H2V2z" fill="${fill}"/><rect x="3" y="7" width="8" height="3" fill="${shade}"/>${state === 'full' ? '<rect x="3" y="3" width="1" height="1" fill="#fff"/>' : ''}`;
    return `<svg class="mc-stat-sprite" viewBox="0 0 14 13" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 1h5v2h2V1h5v6h-1v5H2V7H1V1z" fill="#000"/><path d="M2 2h3v2h4V2h3v4h-1v5H3V6H2V2z" fill="#2b2b2b"/>${body}</svg>`;
}

function mcHungerSVG(state) {
    const meat = state === 'empty' ? '#3b322c' : '#c06b2a';
    const meatLight = state === 'empty' ? '#4d4139' : '#e59a54';
    const bone = '#e5e5e5';
    const draw = state === 'half'
        ? `<path d="M5 3h4v2h1v3H7V6H5V3z" fill="${meat}"/><rect x="6" y="4" width="2" height="1" fill="${meatLight}"/>`
        : `<path d="M5 2h5v1h1v5h-1v1H6V8H5V2z" fill="${meat}"/>${state === 'full' ? `<rect x="6" y="3" width="3" height="2" fill="${meatLight}"/>` : ''}`;
    return `<svg class="mc-stat-sprite" viewBox="0 0 14 13" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 1h7v1h1v7h-1v1H7v1H5v1H2v-2h1V9h1V1z" fill="#000"/><path d="M5 2h5v1h1v5h-1v1H6V8H5V2z" fill="#2b231d"/>${draw}<path d="M3 9h2v1H4v1H2v-1h1V9z" fill="${bone}"/></svg>`;
}

const armorIconsRow = document.getElementById('armor-icons-row');
const healthHeartsEl = document.getElementById('health-hearts');
const hungerShanksEl = document.getElementById('hunger-shanks');
const xpLevelNumEl = document.getElementById('xp-level-num');
const xpFill = document.getElementById('xp-fill');

let _lastHpHalf = -1;
let _lastHungerHalf = -1;
let _lastArmorHalf = -1;

function updateArmorUI() {
    if (!armorIconsRow) return;
    const pct = Math.max(0, Math.min(1, player.getArmorReduction()));
    const half = Math.ceil(pct * 20);
    if (half === _lastArmorHalf) return;
    _lastArmorHalf = half;
    if (half <= 0) {
        armorIconsRow.style.display = 'none';
        armorIconsRow.innerHTML = '';
        return;
    }
    armorIconsRow.style.display = 'flex';
    armorIconsRow.innerHTML = getIconHalfStates(pct * 20, 20, 10).map(mcArmorSVG).join('');
}

function updateHealthUI() {
    if (!healthHeartsEl) return;
    const clamped = Math.max(0, Math.min(player.maxHealth, player.health));
    const half = Math.ceil((clamped / player.maxHealth) * 20);
    if (half === _lastHpHalf) return;
    _lastHpHalf = half;
    healthHeartsEl.classList.toggle('is-low', half > 0 && half <= 4);
    healthHeartsEl.innerHTML = getIconHalfStates(clamped, player.maxHealth, 10).map(mcHeartSVG).join('');
}

function updateHungerUI() {
    if (!hungerShanksEl) return;
    const clamped = Math.max(0, Math.min(player.maxHunger, player.hunger));
    const half = Math.ceil((clamped / player.maxHunger) * 20);
    if (half === _lastHungerHalf) return;
    _lastHungerHalf = half;
    hungerShanksEl.classList.toggle('is-low', half > 0 && half <= 6);
    hungerShanksEl.innerHTML = getIconHalfStates(clamped, player.maxHunger, 10).reverse().map(mcHungerSVG).join('');
}

function updateXpUI() {
    if (!xpFill || !xpLevelNumEl) return;
    const needed = getXpForNextLevel(player.xpLevel);
    const pct = Math.max(0, Math.min(100, Math.round((player.xp / needed) * 100)));
    xpFill.style.width = `${pct}%`;
    xpLevelNumEl.textContent = String(player.xpLevel);
}

loadModeState(gameMode);
syncModeUI();
updateArmorUI();
updateHealthUI();
updateHungerUI();
updateXpUI();
updateInventoryUI();
syncLaserBeams();

let playerHazardCooldown = 0;

function checkHazardDamage(dt) {
    playerHazardCooldown = Math.max(0, playerHazardCooldown - dt);

    const isPlayerInLaser = activeLaserBeams.some(beam =>
        isEntityInLaserBeam(player.position.x, player.position.y, player.position.z, player.width / 2, player.height, beam)
    );
    const isPlayerOnSaw = isEntityTouchingSaw(
        world.boundGetBlockAt,
        player.position.x,
        player.position.y,
        player.position.z,
        player.width / 2,
        player.height
    );
    const isPlayerOnWire = isEntityTouchingWire(
        world.boundGetBlockAt,
        player.position.x,
        player.position.y,
        player.position.z,
        player.width / 2,
        player.height
    );

    if (playerHazardCooldown <= 0 && (isPlayerInLaser || isPlayerOnSaw || isPlayerOnWire)) {
        playerHazardCooldown = (isPlayerInLaser || isPlayerOnSaw) ? 0.45 : 0.55;
        if (isPlayerInLaser) {
            player.takeDamage(12, 'fire');
            world.spawnBlockBreakParticles(
                Math.round(player.position.x),
                Math.round(player.position.y + 0.8),
                Math.round(player.position.z),
                null,
                0xef4444
            );
        }
        if (isPlayerOnSaw) {
            player.takeDamage(10);
            player.velocity.y = Math.max(player.velocity.y, 4.5);
            player.isGrounded = false;
            world.spawnBlockBreakParticles(
                Math.round(player.position.x),
                Math.round(player.position.y + 0.3),
                Math.round(player.position.z),
                null,
                0xe2e8f0
            );
            sounds.playSawHitSound();
        }
        if (isPlayerOnWire) {
            player.takeDamage(4);
            world.spawnBlockBreakParticles(
                Math.round(player.position.x),
                Math.round(player.position.y + 0.5),
                Math.round(player.position.z),
                null,
                0xcbd5e1
            );
        }
    }

    for (let i = game.mobs.length - 1; i >= 0; i--) {
        const mob = game.mobs[i];
        if (!mob || mob.type === 'minecart') continue;
        mob._hazardCooldown = Math.max(0, (mob._hazardCooldown || 0) - dt);
        if (mob._hazardCooldown > 0) continue;

        const rad = (mob.width || 0.6) / 2;
        const h = mob.height || 1.2;
        const inLaser = activeLaserBeams.some(beam =>
            isEntityInLaserBeam(mob.position.x, mob.position.y, mob.position.z, rad, h, beam)
        );
        const onSaw = isEntityTouchingSaw(world.boundGetBlockAt, mob.position.x, mob.position.y, mob.position.z, rad, h);
        const onWire = isEntityTouchingWire(world.boundGetBlockAt, mob.position.x, mob.position.y, mob.position.z, rad, h);

        if (inLaser) {
            mob._hazardCooldown = 0.45;
            world.spawnBlockBreakParticles(
                Math.round(mob.position.x),
                Math.round(mob.position.y + 0.6),
                Math.round(mob.position.z),
                null,
                0xef4444
            );
            mob.takeDamage(15);
            if (mob.hp <= 0) continue;
        }
        if (onSaw) {
            mob._hazardCooldown = 0.45;
            mob.velocity.y = Math.max(mob.velocity.y, 4.5);
            mob.isGrounded = false;
            world.spawnBlockBreakParticles(
                Math.round(mob.position.x),
                Math.round(mob.position.y + 0.3),
                Math.round(mob.position.z),
                null,
                0xe2e8f0
            );
            sounds.playSawHitSound();
            mob.takeDamage(14);
            if (mob.hp <= 0) continue;
        }
        if (onWire) {
            mob._hazardCooldown = 0.55;
            world.spawnBlockBreakParticles(
                Math.round(mob.position.x),
                Math.round(mob.position.y + 0.5),
                Math.round(mob.position.z),
                null,
                0xcbd5e1
            );
            mob.takeDamage(8);
        }
    }
}

const clock = new THREE.Clock(false);

function animate() {
    if (!hasGameStarted) return;
    requestAnimationFrame(animate);

    if (!document.body.classList.contains('in-game') || isGameplayModalOpen()) {
        clock.getDelta();
        gameRenderer.render();
        return;
    }

    const dt = Math.min(clock.getDelta(), 0.1);

    if (heldMouseButton && player.controls.isLocked && !isGameplayModalOpen()) {
        heldMouseTimer -= dt;
        if (heldMouseTimer <= 0) {
            heldMouseTimer = 0.26;
            if (heldMouseButton === 'left') handlePrimaryAction();
            else if (heldMouseButton === 'right') handleSecondaryAction();
        }
    }

    player.update(dt);
    if (world.isInfinite) {
        if (world.updateChunksAround(player.position.x, player.position.z)) {
            syncLaserBeams();
        }
        const hudKey = `${Math.round(player.position.x)},${Math.round(player.position.y)},${Math.round(player.position.z)}`;
        if (hudKey !== _lastOpenWorldHudKey) {
            _lastOpenWorldHudKey = hudKey;
            updateOneBlockBadgeUI();
        }
    }
    gameRenderer.updateEnvironment(dt, player.position);

    for (let i = game.mobs.length - 1; i >= 0; i--) {
        game.mobs[i].update(dt);
    }

    if (game.fallingBlocks.length > 1) {
        game.fallingBlocks.sort((a, b) => a.y - b.y);
    }
    const remainingFallingBlocks = [];
    for (const fb of game.fallingBlocks) {
        if (fb.update(dt)) {
            remainingFallingBlocks.push(fb);
        }
    }
    game.fallingBlocks = remainingFallingBlocks;

    for (let i = game.tnts.length - 1; i >= 0; i--) {
        if (!game.tnts[i].update(dt)) {
            game.tnts.splice(i, 1);
        }
    }

    for (let i = game.particles.length - 1; i >= 0; i--) {
        const p = game.particles[i];
        p.elapsed += dt;
        if (p.elapsed >= p.life) {
            scene.remove(p.mesh);
            if (!p.sharedGeo && p.mesh.geometry) {
                p.mesh.geometry.dispose();
            }
            p.material.dispose();
            game.particles.splice(i, 1);
        } else {
            p.velocity.y -= 9.8 * dt;
            p.mesh.position.addScaledVector(p.velocity, dt);
            p.material.opacity = 1.0 - (p.elapsed / p.life);
            p.material.transparent = true;
        }
    }

    for (let i = game.arrows.length - 1; i >= 0; i--) {
        if (!game.arrows[i].update(dt)) {
            game.arrows.splice(i, 1);
        }
    }

    world.updateAnimatedBlocks(dt);
    if (laserBeamGroup.children.length > 0) {
        laserGlowMat.opacity = 0.36 + 0.14 * Math.sin(performance.now() * 0.012);
    }

    checkHazardDamage(dt);
    checkNetherPortalTeleport(dt);
    updateHealthUI();
    updateHungerUI();
    updateTargeting();

    world.liquidTimer += dt;
    if (world.liquidTimer >= 0.2) {
        world.tickLiquids();
        world.liquidTimer = 0;
    }

    checkPressurePlates(dt);
    gameRenderer.render();
}

// Render one static backdrop frame while waiting for the Start button
gameRenderer.render();
