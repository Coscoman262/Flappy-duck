/**
 * FLAPPY DUCK DELUXE
 * A polished arcade game with progression, upgrades, and multiple game modes
 * Built with vanilla JavaScript, HTML5, and CSS3
 */

// ============================================================================
// CONFIGURATION CONSTANTS
// ============================================================================

const CONFIG = {
    // Canvas
    CANVAS_WIDTH: 800,
    CANVAS_HEIGHT: 600,

    // Physics
    GRAVITY: 0.4,
    FLAP_POWER: -10,
    MAX_VELOCITY: 15,
    TERMINAL_VELOCITY: 12,

    // Game
    PIPE_WIDTH: 60,
    PIPE_GAP: 120,
    PIPE_SPEED: 5,
    PIPE_SPAWN_DISTANCE: 200,
    INITIAL_PIPE_DISTANCE: 150,

    // Duck
    DUCK_WIDTH: 40,
    DUCK_HEIGHT: 40,
    DUCK_START_X: 100,
    DUCK_START_Y: 300,

    // Coins
    COIN_SIZE: 20,
    COIN_SPAWN_CHANCE: 0.005,

    // Powerups
    POWERUP_SIZE: 30,
    POWERUP_SPAWN_CHANCE: 0.002,

    // Game modes
    GAME_MODES: {
        classic: { speedMultiplier: 1, gapMultiplier: 1, coinMultiplier: 1, name: 'Classic' },
        hardcore: { speedMultiplier: 1.3, gapMultiplier: 0.8, coinMultiplier: 2, name: 'Hardcore' },
        zen: { speedMultiplier: 0.8, gapMultiplier: 1.2, coinMultiplier: 1, name: 'Zen', noDeath: true },
        speedrun: { speedMultiplier: 1.5, gapMultiplier: 0.9, coinMultiplier: 1.5, name: 'Speed Run' }
    },

    // Animation
    ANIMATION_SPEED: 10, // FPS for sprite animation
    DUCK_ROTATION_MAX: 25,
};

// ============================================================================
// AUDIO MANAGER
// ============================================================================

class AudioManager {
    constructor() {
        this.audioContext = null;
        this.soundEnabled = true;
        this.musicEnabled = true;
        this.loadSettings();
    }

    init() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    loadSettings() {
        this.soundEnabled = JSON.parse(localStorage.getItem('sound') ?? 'true');
        this.musicEnabled = JSON.parse(localStorage.getItem('music') ?? 'true');
    }

    playSound(type) {
        if (!this.soundEnabled) return;
        this.init();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        const sounds = {
            flap: () => this.playTone(400, 0.1, 0.05),
            coin: () => this.playTone(800, 0.1, 0.1),
            crash: () => this.playTone(200, 0.2, 0.1),
            powerup: () => this.playTone(600, 0.1, 0.15),
            achievement: () => this.playMelody([800, 900, 1000], 0.1),
        };

        if (sounds[type]) {
            sounds[type]();
        }
    }

    playTone(frequency, duration, volume = 0.1) {
        const ctx = this.audioContext;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + duration);
    }

    playMelody(frequencies, duration) {
        frequencies.forEach((freq, index) => {
            setTimeout(() => this.playTone(freq, duration, 0.1), index * duration * 500);
        });
    }
}

// ============================================================================
// SPRITE MANAGER
// ============================================================================

class SpriteManager {
    constructor() {
        this.sprites = {};
        this.loadingPromise = this.loadSprites();
    }

    async loadSprites() {
        // In a real project, these would be loaded from external files
        // For now, we'll draw them programmatically
        this.sprites = {
            duck1: null,
            duck2: null,
            duck3: null,
            coin: null,
            shield: null,
            magnet: null,
        };
    }

    drawDuck(ctx, frame, x, y, scale = 1, rotation = 0) {
        ctx.save();
        ctx.translate(x + CONFIG.DUCK_WIDTH / 2, y + CONFIG.DUCK_HEIGHT / 2);
        ctx.rotate(rotation);
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(-CONFIG.DUCK_WIDTH / 2, -CONFIG.DUCK_HEIGHT / 2, CONFIG.DUCK_WIDTH, CONFIG.DUCK_HEIGHT);
        ctx.strokeStyle = '#FF8C00';
        ctx.lineWidth = 2;
        ctx.strokeRect(-CONFIG.DUCK_WIDTH / 2, -CONFIG.DUCK_HEIGHT / 2, CONFIG.DUCK_WIDTH, CONFIG.DUCK_HEIGHT);
        ctx.restore();
    }

    drawPipe(ctx, x, y, height, top = true) {
        ctx.fillStyle = '#22AA22';
        ctx.fillRect(x, y, CONFIG.PIPE_WIDTH, height);
        ctx.strokeStyle = '#1a7a1a';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, CONFIG.PIPE_WIDTH, height);
    }

    drawCoin(ctx, x, y, rotation = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(0, 0, CONFIG.COIN_SIZE / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFA500';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }

    drawPowerup(ctx, x, y, type, rotation = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);

        switch (type) {
            case 'shield':
                ctx.strokeStyle = '#00FFFF';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, CONFIG.POWERUP_SIZE / 2, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case 'magnet':
                ctx.fillStyle = '#FF1493';
                ctx.fillRect(-CONFIG.POWERUP_SIZE / 3, -CONFIG.POWERUP_SIZE / 2, CONFIG.POWERUP_SIZE / 3, CONFIG.POWERUP_SIZE);
                ctx.fillStyle = '#00BFFF';
                ctx.fillRect(0, -CONFIG.POWERUP_SIZE / 2, CONFIG.POWERUP_SIZE / 3, CONFIG.POWERUP_SIZE);
                break;
            case 'slow':
                ctx.fillStyle = '#00FF00';
                ctx.fillRect(-CONFIG.POWERUP_SIZE / 2, -CONFIG.POWERUP_SIZE / 2, CONFIG.POWERUP_SIZE, CONFIG.POWERUP_SIZE);
                break;
            case 'double':
                ctx.fillStyle = '#FFD700';
                ctx.beginPath();
                ctx.arc(-CONFIG.POWERUP_SIZE / 4, 0, CONFIG.POWERUP_SIZE / 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(CONFIG.POWERUP_SIZE / 4, 0, CONFIG.POWERUP_SIZE / 3, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'tiny':
                ctx.fillStyle = '#FF69B4';
                ctx.fillRect(-CONFIG.POWERUP_SIZE / 4, -CONFIG.POWERUP_SIZE / 4, CONFIG.POWERUP_SIZE / 2, CONFIG.POWERUP_SIZE / 2);
                break;
            case 'golden':
                ctx.fillStyle = '#FFD700';
                ctx.beginPath();
                ctx.arc(0, 0, CONFIG.POWERUP_SIZE / 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FFA500';
                ctx.lineWidth = 3;
                ctx.stroke();
                break;
        }
        ctx.restore();
    }
}

// ============================================================================
// ANIMATION SYSTEM
// ============================================================================

class Animation {
    constructor(frames, duration) {
        this.frames = frames;
        this.duration = duration;
        this.currentTime = 0;
        this.isPlaying = true;
        this.loop = true;
    }

    update(deltaTime) {
        if (!this.isPlaying) return;
        this.currentTime += deltaTime;
        if (this.currentTime >= this.duration && this.loop) {
            this.currentTime = 0;
        }
    }

    getCurrentFrame() {
        const progress = (this.currentTime / this.duration) % 1;
        return Math.floor(progress * this.frames.length);
    }
}

// ============================================================================
// SAVE SYSTEM
// ============================================================================

class SaveSystem {
    constructor() {
        this.defaultSave = {
            coins: 0,
            totalCoins: 0,
            highScore: 0,
            bestScore: 0,
            gamesPlayed: 0,
            totalScore: 0,
            totalPipesPassed: 0,
            totalTimePlayed: 0,
            upgrades: {
                strongerFlap: 0,
                coinMagnet: 0,
                doubleCoins: 0,
                shieldChance: 0,
                extraLife: 0,
                smallerHitbox: 0,
                scoreMultiplier: 0,
                slowGravity: 0,
            },
            achievements: {
                firstFlight: false,
                score10: false,
                score50: false,
                score100: false,
                coins100: false,
                coins1000: false,
                firstUpgrade: false,
                maxUpgrade: false,
            },
            unlockedSkins: ['default'],
            currentSkin: 'default',
            sound: true,
            music: true,
            missions: [],
        };

        this.load();
    }

    load() {
        const saved = localStorage.getItem('flappyDuckSave');
        if (saved) {
            this.data = { ...this.defaultSave, ...JSON.parse(saved) };
        } else {
            this.data = { ...this.defaultSave };
        }
    }

    save() {
        localStorage.setItem('flappyDuckSave', JSON.stringify(this.data));
    }

    reset() {
        this.data = { ...this.defaultSave };
        this.save();
    }

    get(key) {
        return this.data[key];
    }

    set(key, value) {
        this.data[key] = value;
        this.save();
    }

    addCoins(amount) {
        this.data.coins += amount;
        this.data.totalCoins += amount;
        this.save();
    }

    spendCoins(amount) {
        if (this.data.coins >= amount) {
            this.data.coins -= amount;
            this.save();
            return true;
        }
        return false;
    }
}

// ============================================================================
// UPGRADE SYSTEM
// ============================================================================

class UpgradeSystem {
    constructor(saveSystem) {
        this.save = saveSystem;
        this.upgrades = {
            strongerFlap: {
                name: 'Stronger Flap',
                description: 'Increase flap power',
                baseCost: 50,
                maxLevel: 10,
                costMultiplier: 1.3,
                effect: (level) => 1 + level * 0.1,
            },
            coinMagnet: {
                name: 'Coin Magnet',
                description: 'Attract coins from further',
                baseCost: 75,
                maxLevel: 10,
                costMultiplier: 1.3,
                effect: (level) => 50 + level * 30,
            },
            doubleCoins: {
                name: 'Double Coins',
                description: 'Earn 2x coins',
                baseCost: 100,
                maxLevel: 10,
                costMultiplier: 1.3,
                effect: (level) => 1 + level * 0.2,
            },
            shieldChance: {
                name: 'Shield Chance',
                description: 'Chance to spawn shield',
                baseCost: 80,
                maxLevel: 10,
                costMultiplier: 1.3,
                effect: (level) => (level * 5) / 100,
            },
            extraLife: {
                name: 'Extra Life',
                description: 'Extra life per game',
                baseCost: 120,
                maxLevel: 10,
                costMultiplier: 1.3,
                effect: (level) => level,
            },
            smallerHitbox: {
                name: 'Smaller Hitbox',
                description: 'Reduce collision size',
                baseCost: 90,
                maxLevel: 10,
                costMultiplier: 1.3,
                effect: (level) => 1 - level * 0.05,
            },
            scoreMultiplier: {
                name: 'Score Multiplier',
                description: 'Earn more points',
                baseCost: 110,
                maxLevel: 10,
                costMultiplier: 1.3,
                effect: (level) => 1 + level * 0.15,
            },
            slowGravity: {
                name: 'Slow Gravity',
                description: 'Reduce gravity effect',
                baseCost: 70,
                maxLevel: 10,
                costMultiplier: 1.3,
                effect: (level) => 1 - level * 0.08,
            },
        };
    }

    getUpgradeCost(upgradeKey) {
        const upgrade = this.upgrades[upgradeKey];
        const level = this.save.get('upgrades')[upgradeKey];
        return Math.floor(upgrade.baseCost * Math.pow(upgrade.costMultiplier, level));
    }

    buyUpgrade(upgradeKey) {
        const upgrade = this.upgrades[upgradeKey];
        const level = this.save.get('upgrades')[upgradeKey];

        if (level >= upgrade.maxLevel) return false;

        const cost = this.getUpgradeCost(upgradeKey);
        if (this.save.spendCoins(cost)) {
            this.save.data.upgrades[upgradeKey]++;
            this.save.save();
            this.checkAchievements(upgradeKey);
            return true;
        }
        return false;
    }

    checkAchievements(upgradeKey) {
        const achievements = this.save.get('achievements');
        if (!achievements.firstUpgrade) {
            achievements.firstUpgrade = true;
            this.save.set('achievements', achievements);
        }

        const upgrades = this.save.get('upgrades');
        if (Object.values(upgrades).some(level => level === 10)) {
            achievements.maxUpgrade = true;
            this.save.set('achievements', achievements);
        }
    }

    getEffectValue(upgradeKey) {
        const upgrade = this.upgrades[upgradeKey];
        const level = this.save.get('upgrades')[upgradeKey];
        return upgrade.effect(level);
    }
}

// ============================================================================
// MISSION SYSTEM
// ============================================================================

class MissionSystem {
    constructor(saveSystem) {
        this.save = saveSystem;
        this.activeMissions = [];
        this.generateMissions();
    }

    generateMissions() {
        const missions = [
            { type: 'collect', target: 50, name: 'Collect 50 coins', reward: 100 },
            { type: 'score', target: 20, name: 'Reach score 20', reward: 150 },
            { type: 'games', target: 5, name: 'Play 5 games', reward: 75 },
            { type: 'pipes', target: 100, name: 'Pass 100 pipes', reward: 200 },
            { type: 'score', target: 50, name: 'Reach score 50', reward: 250 },
            { type: 'collect', target: 200, name: 'Collect 200 coins', reward: 300 },
        ];

        this.activeMissions = missions.slice(0, 3).map(m => ({ ...m, progress: 0, completed: false }));
    }

    updateProgress(type, amount) {
        this.activeMissions.forEach(mission => {
            if (mission.type === type && !mission.completed) {
                mission.progress += amount;
                if (mission.progress >= mission.target) {
                    mission.completed = true;
                    this.save.addCoins(mission.reward);
                }
            }
        });
    }

    getProgress(index) {
        if (index < this.activeMissions.length) {
            const mission = this.activeMissions[index];
            return Math.min(mission.progress / mission.target, 1);
        }
        return 0;
    }
}

// ============================================================================
// ACHIEVEMENT SYSTEM
// ============================================================================

class AchievementSystem {
    constructor(saveSystem) {
        this.save = saveSystem;
        this.achievements = {
            firstFlight: { name: '✈️ First Flight', description: 'Play your first game', icon: '🚀' },
            score10: { name: '🎯 Rookie', description: 'Reach score 10', icon: '⭐' },
            score50: { name: '🌟 Expert', description: 'Reach score 50', icon: '✨' },
            score100: { name: '👑 Master', description: 'Reach score 100', icon: '👑' },
            coins100: { name: '💰 Rich', description: 'Collect 100 coins', icon: '🪙' },
            coins1000: { name: '💎 Millionaire', description: 'Collect 1000 coins', icon: '💎' },
            firstUpgrade: { name: '⚙️ Collector', description: 'Buy first upgrade', icon: '⚙️' },
            maxUpgrade: { name: '🏆 Perfectionist', description: 'Max any upgrade', icon: '🏆' },
        };
    }

    checkAchievements(gameStats) {
        const achievements = this.save.get('achievements');
        let newAchievements = [];

        if (!achievements.firstFlight) {
            achievements.firstFlight = true;
            newAchievements.push('firstFlight');
        }

        if (gameStats.score >= 10 && !achievements.score10) {
            achievements.score10 = true;
            newAchievements.push('score10');
        }

        if (gameStats.score >= 50 && !achievements.score50) {
            achievements.score50 = true;
            newAchievements.push('score50');
        }

        if (gameStats.score >= 100 && !achievements.score100) {
            achievements.score100 = true;
            newAchievements.push('score100');
        }

        if (this.save.get('totalCoins') >= 100 && !achievements.coins100) {
            achievements.coins100 = true;
            newAchievements.push('coins100');
        }

        if (this.save.get('totalCoins') >= 1000 && !achievements.coins1000) {
            achievements.coins1000 = true;
            newAchievements.push('coins1000');
        }

        if (newAchievements.length > 0) {
            this.save.set('achievements', achievements);
        }

        return newAchievements;
    }
}

// ============================================================================
// DUCK ENTITY
// ============================================================================

class Duck {
    constructor() {
        this.reset();
        this.rotation = 0;
        this.flapPower = CONFIG.FLAP_POWER;
        this.duckScale = 1;
        this.shield = false;
        this.shieldTime = 0;
        this.animationFrame = 0;
    }

    reset() {
        this.x = CONFIG.DUCK_START_X;
        this.y = CONFIG.DUCK_START_Y;
        this.vx = 0;
        this.vy = 0;
    }

    update(gravity) {
        this.vy += gravity;
        this.vy = Math.min(this.vy, CONFIG.TERMINAL_VELOCITY);

        this.x += this.vx;
        this.y += this.vy;

        // Update rotation based on velocity
        const targetRotation = (this.vy / CONFIG.TERMINAL_VELOCITY) * (CONFIG.DUCK_ROTATION_MAX * Math.PI / 180);
        this.rotation += (targetRotation - this.rotation) * 0.1;

        // Update animation
        this.animationFrame = (this.animationFrame + 1) % 30;

        // Update shield
        if (this.shield) {
            this.shieldTime--;
            if (this.shieldTime <= 0) {
                this.shield = false;
            }
        }
    }

    flap(flapPower) {
        this.vy = flapPower;
    }

    applyUpgrades(upgradeSystem) {
        this.flapPower = CONFIG.FLAP_POWER * upgradeSystem.getEffectValue('strongerFlap');
        this.duckScale = upgradeSystem.getEffectValue('smallerHitbox');
    }

    addShield(duration = 300) {
        this.shield = true;
        this.shieldTime = duration;
    }

    getHitboxRadius() {
        return (CONFIG.DUCK_WIDTH / 2) * this.duckScale;
    }
}

// ============================================================================
// PIPE ENTITY
// ============================================================================

class Pipe {
    constructor(x, gapStart, gapSize) {
        this.x = x;
        this.gapStart = gapStart;
        this.gapSize = gapSize;
        this.passed = false;
        this.hasReward = false;
    }

    update(pipeSpeed) {
        this.x -= pipeSpeed;
    }

    isOffscreen() {
        return this.x + CONFIG.PIPE_WIDTH < 0;
    }

    checkCollision(duck) {
        const duckLeft = duck.x - duck.getHitboxRadius();
        const duckRight = duck.x + duck.getHitboxRadius();
        const duckTop = duck.y - duck.getHitboxRadius();
        const duckBottom = duck.y + duck.getHitboxRadius();

        if (duckRight < this.x || duckLeft > this.x + CONFIG.PIPE_WIDTH) {
            return false;
        }

        if (duckTop < this.gapStart || duckBottom > this.gapStart + this.gapSize) {
            return true;
        }

        return false;
    }
}

// ============================================================================
// COLLECTIBLE ENTITIES
// ============================================================================

class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = 0.05;
        this.collected = false;
    }

    update() {
        this.rotation += this.rotationSpeed;
    }

    checkCollision(duck, magnetRange) {
        const dx = this.x - duck.x;
        const dy = this.y - duck.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < magnetRange;
    }
}

class Powerup {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.floatSpeed = 0.5;
        this.floatAmount = 0;
        this.floatDirection = 1;
        this.collected = false;
        this.rotation = 0;
        this.rotationSpeed = 0.05;
    }

    update() {
        this.floatAmount += this.floatSpeed * this.floatDirection;
        if (this.floatAmount > 20 || this.floatAmount < -20) {
            this.floatDirection *= -1;
        }
        this.y += this.floatSpeed * this.floatDirection;
        this.rotation += this.rotationSpeed;
    }

    checkCollision(duck) {
        const dx = this.x - duck.x;
        const dy = this.y - duck.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < 50;
    }
}

// ============================================================================
// GAME STATE
// ============================================================================

class GameState {
    constructor(mode = 'classic') {
        this.mode = mode;
        this.score = 0;
        this.coinsCollected = 0;
        this.pipesPassed = 0;
        this.isRunning = false;
        this.isPaused = false;
        this.gameTime = 0;
        this.lives = 1;
    }
}

// ============================================================================
// MAIN GAME ENGINE
// ============================================================================

class FlappyDuckGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = CONFIG.CANVAS_WIDTH;
        this.canvas.height = CONFIG.CANVAS_HEIGHT;

        // Initialize systems
        this.saveSystem = new SaveSystem();
        this.audioManager = new AudioManager();
        this.spriteManager = new SpriteManager();
        this.upgradeSystem = new UpgradeSystem(this.saveSystem);
        this.achievementSystem = new AchievementSystem(this.saveSystem);
        this.missionSystem = new MissionSystem(this.saveSystem);

        // Game entities
        this.duck = new Duck();
        this.pipes = [];
        this.coins = [];
        this.powerups = [];

        // Game state
        this.gameState = new GameState();
        this.currentGameMode = 'classic';
        this.nextPipeDistance = CONFIG.INITIAL_PIPE_DISTANCE;
        this.lastPipeX = CONFIG.CANVAS_WIDTH;

        // Frame counter
        this.frameCount = 0;
        this.deltaTime = 1000 / 60; // 60 FPS

        // Input
        this.setupInput();
        this.setupUI();
    }

    setupInput() {
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this.handleFlap();
            }
        });

        document.addEventListener('click', () => this.handleFlap());
        this.canvas.addEventListener('touchstart', () => this.handleFlap());
    }

    setupUI() {
        // Main menu
        document.getElementById('playBtn').addEventListener('click', () => this.startGame());
        document.getElementById('shopBtn').addEventListener('click', () => this.showShop());
        document.getElementById('achievementsBtn').addEventListener('click', () => this.showAchievements());
        document.getElementById('statsBtn').addEventListener('click', () => this.showStatistics());
        document.getElementById('settingsBtn').addEventListener('click', () => this.showSettings());
        document.getElementById('creditsBtn').addEventListener('click', () => this.showCredits());

        // Game mode selector
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentGameMode = e.target.dataset.mode;
            });
        });

        // Pause menu
        document.getElementById('pauseBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('resumeBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('mainMenuBtn').addEventListener('click', () => this.returnToMenu());
        document.getElementById('playAgainBtn').addEventListener('click', () => this.startGame());
        document.getElementById('mainMenuBtn2').addEventListener('click', () => this.returnToMenu());

        // Shop
        document.getElementById('backFromShopBtn').addEventListener('click', () => this.showMainMenu());

        // Achievements
        document.getElementById('backFromAchievementsBtn').addEventListener('click', () => this.showMainMenu());

        // Statistics
        document.getElementById('backFromStatsBtn').addEventListener('click', () => this.showMainMenu());

        // Settings
        document.getElementById('soundToggle').addEventListener('change', (e) => {
            this.audioManager.soundEnabled = e.target.checked;
            localStorage.setItem('sound', e.target.checked);
        });
        document.getElementById('musicToggle').addEventListener('change', (e) => {
            this.audioManager.musicEnabled = e.target.checked;
            localStorage.setItem('music', e.target.checked);
        });
        document.getElementById('fullscreenToggle').addEventListener('change', (e) => {
            if (e.target.checked) {
                document.getElementById('game-container').requestFullscreen();
            } else if (document.fullscreenElement) {
                document.exitFullscreen();
            }
        });
        document.getElementById('resetDataBtn').addEventListener('click', () => {
            if (confirm('Are you sure? This will delete all progress!')) {
                this.saveSystem.reset();
                this.showMainMenu();
                alert('Save data has been reset!');
            }
        });
        document.getElementById('backFromSettingsBtn').addEventListener('click', () => this.showMainMenu());

        // Credits
        document.getElementById('backFromCreditsBtn').addEventListener('click', () => this.showMainMenu());
    }

    handleFlap() {
        if (!this.gameState.isRunning || this.gameState.isPaused) return;
        this.duck.flap(this.duck.flapPower);
        this.audioManager.playSound('flap');
    }

    startGame() {
        this.hideAllMenus();
        this.gameState = new GameState(this.currentGameMode);
        this.gameState.isRunning = true;
        this.duck.reset();
        this.duck.applyUpgrades(this.upgradeSystem);
        this.pipes = [];
        this.coins = [];
        this.powerups = [];
        this.nextPipeDistance = CONFIG.INITIAL_PIPE_DISTANCE;
        this.lastPipeX = CONFIG.CANVAS_WIDTH;

        document.getElementById('gameUI').classList.add('active');
        document.getElementById('gameMode').textContent = CONFIG.GAME_MODES[this.currentGameMode].name;

        // Add initial lives from upgrades
        const upgradeSystem = this.upgradeSystem;
        this.gameState.lives = 1 + Math.floor(upgradeSystem.getEffectValue('extraLife'));

        this.missionSystem.updateProgress('games', 1);

        this.gameLoop();
    }

    togglePause() {
        if (!this.gameState.isRunning) return;
        this.gameState.isPaused = !this.gameState.isPaused;
        const pauseMenu = document.getElementById('pauseMenu');
        const gameUI = document.getElementById('gameUI');

        if (this.gameState.isPaused) {
            pauseMenu.classList.add('active');
            document.getElementById('pauseScore').textContent = this.gameState.score;
            document.getElementById('pauseCoins').textContent = this.gameState.coinsCollected;
        } else {
            pauseMenu.classList.remove('active');
            this.gameLoop();
        }
    }

    gameOver(reason = 'collision') {
        this.gameState.isRunning = false;
        document.getElementById('gameUI').classList.remove('active');

        // Update statistics
        const stats = this.saveSystem.get('statistics') || {};
        stats.gamesPlayed = (stats.gamesPlayed || 0) + 1;
        stats.totalScore = (stats.totalScore || 0) + this.gameState.score;
        stats.totalPipesPassed = (stats.totalPipesPassed || 0) + this.gameState.pipesPassed;
        this.saveSystem.set('statistics', stats);

        // Update high score
        if (this.gameState.score > this.saveSystem.get('highScore')) {
            this.saveSystem.set('highScore', this.gameState.score);
        }
        if (this.gameState.score > this.saveSystem.get('bestScore')) {
            this.saveSystem.set('bestScore', this.gameState.score);
        }

        // Add collected coins
        this.saveSystem.addCoins(this.gameState.coinsCollected);

        // Check achievements
        const newAchievements = this.achievementSystem.checkAchievements(this.gameState);
        newAchievements.forEach(ach => {
            this.audioManager.playSound('achievement');
        });

        // Update missions
        this.missionSystem.updateProgress('score', this.gameState.score);
        this.missionSystem.updateProgress('collect', this.gameState.coinsCollected);
        this.missionSystem.updateProgress('pipes', this.gameState.pipesPassed);

        // Show game over menu
        const gameOverMenu = document.getElementById('gameOverMenu');
        document.getElementById('finalScore').textContent = this.gameState.score;
        document.getElementById('finalCoins').textContent = this.gameState.coinsCollected;
        document.getElementById('finalPipes').textContent = this.gameState.pipesPassed;

        const newHighScore = document.getElementById('newHighScore');
        if (this.gameState.score === this.saveSystem.get('highScore')) {
            newHighScore.style.display = 'block';
            this.audioManager.playSound('achievement');
        } else {
            newHighScore.style.display = 'none';
        }

        gameOverMenu.classList.add('active');
    }

    returnToMenu() {
        this.gameState.isRunning = false;
        this.hideAllMenus();
        this.showMainMenu();
    }

    showMainMenu() {
        this.hideAllMenus();
        const mainMenu = document.getElementById('mainMenu');
        mainMenu.classList.add('active');
        document.getElementById('menuBestScore').textContent = this.saveSystem.get('bestScore');
        document.getElementById('menuTotalCoins').textContent = this.saveSystem.get('coins');
    }

    showShop() {
        this.hideAllMenus();
        const shopMenu = document.getElementById('shopMenu');
        shopMenu.classList.add('active');
        document.getElementById('shopCoins').textContent = this.saveSystem.get('coins');

        const container = document.getElementById('upgrades-container');
        container.innerHTML = '';

        Object.entries(this.upgradeSystem.upgrades).forEach(([key, upgrade]) => {
            const level = this.saveSystem.get('upgrades')[key];
            const cost = this.upgradeSystem.getUpgradeCost(key);
            const canAfford = this.saveSystem.get('coins') >= cost && level < upgrade.maxLevel;

            const element = document.createElement('div');
            element.className = 'upgrade-item';
            element.innerHTML = `
                <div class="upgrade-name">${upgrade.name}</div>
                <div class="upgrade-level">Level ${level}/${upgrade.maxLevel}</div>
                <div class="upgrade-cost">Cost: <span class="upgrade-cost-value">${cost}</span></div>
                <button class="upgrade-btn" ${!canAfford ? 'disabled' : ''}>
                    ${level >= upgrade.maxLevel ? 'MAXED' : 'BUY'}
                </button>
            `;

            if (canAfford) {
                element.querySelector('.upgrade-btn').addEventListener('click', () => {
                    if (this.upgradeSystem.buyUpgrade(key)) {
                        this.audioManager.playSound('upgrade');
                        this.showShop(); // Refresh
                    }
                });
            }

            container.appendChild(element);
        });
    }

    showAchievements() {
        this.hideAllMenus();
        const achievementsMenu = document.getElementById('achievementsMenu');
        achievementsMenu.classList.add('active');

        const container = document.getElementById('achievements-container');
        container.innerHTML = '';

        const achievements = this.saveSystem.get('achievements');

        Object.entries(this.achievementSystem.achievements).forEach(([key, achievement]) => {
            const unlocked = achievements[key];
            const element = document.createElement('div');
            element.className = `achievement-item ${unlocked ? 'unlocked' : 'achievement-locked'}`;
            element.innerHTML = `
                <div class="achievement-icon">${achievement.icon}</div>
                <div class="achievement-name">${achievement.name}</div>
                <div class="achievement-desc">${achievement.description}</div>
            `;
            container.appendChild(element);
        });
    }

    showStatistics() {
        this.hideAllMenus();
        const statsMenu = document.getElementById('statsMenu');
        statsMenu.classList.add('active');

        const container = document.getElementById('stats-container');
        container.innerHTML = '';

        const stats = [
            { label: 'Games Played', value: this.saveSystem.get('statistics')?.gamesPlayed || 0 },
            { label: 'Best Score', value: this.saveSystem.get('bestScore') },
            { label: 'Total Score', value: this.saveSystem.get('statistics')?.totalScore || 0 },
            { label: 'Total Coins', value: this.saveSystem.get('totalCoins') },
            { label: 'Pipes Passed', value: this.saveSystem.get('statistics')?.totalPipesPassed || 0 },
        ];

        stats.forEach(stat => {
            const row = document.createElement('div');
            row.className = 'stat-row';
            row.innerHTML = `
                <span class="stat-label">${stat.label}:</span>
                <span class="stat-value">${stat.value}</span>
            `;
            container.appendChild(row);
        });
    }

    showSettings() {
        this.hideAllMenus();
        const settingsMenu = document.getElementById('settingsMenu');
        settingsMenu.classList.add('active');
        document.getElementById('soundToggle').checked = this.audioManager.soundEnabled;
        document.getElementById('musicToggle').checked = this.audioManager.musicEnabled;
    }

    showCredits() {
        this.hideAllMenus();
        const creditsMenu = document.getElementById('creditsMenu');
        creditsMenu.classList.add('active');
    }

    hideAllMenus() {
        document.querySelectorAll('.menu').forEach(menu => menu.classList.remove('active'));
        document.getElementById('pauseMenu').classList.remove('active');
        document.getElementById('gameOverMenu').classList.remove('active');
    }

    // Game Loop
    gameLoop() {
        if (!this.gameState.isRunning || this.gameState.isPaused) return;

        this.update();
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }

    update() {
        const modeConfig = CONFIG.GAME_MODES[this.gameState.mode];
        const gravity = CONFIG.GRAVITY * (this.upgradeSystem.getEffectValue('slowGravity'));

        // Update duck
        this.duck.update(gravity);

        // Generate pipes
        if (CONFIG.CANVAS_WIDTH - this.lastPipeX > this.nextPipeDistance) {
            this.generatePipe();
            this.nextPipeDistance = CONFIG.PIPE_SPAWN_DISTANCE;
        }

        // Update pipes
        const pipeSpeed = CONFIG.PIPE_SPEED * modeConfig.speedMultiplier;
        this.pipes.forEach(pipe => {
            pipe.update(pipeSpeed);

            // Check collision
            if (pipe.checkCollision(this.duck)) {
                if (!this.duck.shield) {
                    this.gameState.lives--;
                    if (this.gameState.lives <= 0) {
                        this.gameOver('collision');
                        return;
                    }
                    this.duck.addShield(100);
                } else {
                    this.duck.shield = false;
                }
                this.audioManager.playSound('crash');
            }

            // Award points for passing pipe
            if (!pipe.passed && pipe.x + CONFIG.PIPE_WIDTH < this.duck.x) {
                pipe.passed = true;
                const scoreMultiplier = this.upgradeSystem.getEffectValue('scoreMultiplier');
                this.gameState.score += Math.floor(1 * scoreMultiplier);
                this.gameState.pipesPassed++;
                this.audioManager.playSound('coin');
            }
        });

        // Remove offscreen pipes
        this.pipes = this.pipes.filter(pipe => !pipe.isOffscreen());

        // Generate coins
        if (Math.random() < CONFIG.COIN_SPAWN_CHANCE) {
            const x = CONFIG.CANVAS_WIDTH + 50;
            const y = Math.random() * (CONFIG.CANVAS_HEIGHT - 100) + 50;
            this.coins.push(new Coin(x, y));
        }

        // Update coins
        const magnetRange = this.upgradeSystem.getEffectValue('coinMagnet');
        this.coins.forEach(coin => {
            coin.update();

            if (!coin.collected && coin.checkCollision(this.duck, magnetRange)) {
                coin.collected = true;
                const coinMultiplier = modeConfig.coinMultiplier * this.upgradeSystem.getEffectValue('doubleCoins');
                this.gameState.coinsCollected += Math.floor(coinMultiplier);
                this.audioManager.playSound('coin');
            }
        });

        this.coins = this.coins.filter(coin => coin.x > -50 && !coin.collected);

        // Generate powerups
        if (Math.random() < CONFIG.POWERUP_SPAWN_CHANCE) {
            const powerupTypes = ['shield', 'magnet', 'slow', 'double', 'tiny', 'golden'];
            const type = powerupTypes[Math.floor(Math.random() * powerupTypes.length)];
            const x = CONFIG.CANVAS_WIDTH + 50;
            const y = Math.random() * (CONFIG.CANVAS_HEIGHT - 100) + 50;
            this.powerups.push(new Powerup(x, y, type));
        }

        // Update powerups
        this.powerups.forEach(powerup => {
            powerup.update();

            if (!powerup.collected && powerup.checkCollision(this.duck)) {
                powerup.collected = true;
                this.activatePowerup(powerup.type);
            }
        });

        this.powerups = this.powerups.filter(p => p.x > -50 && !p.collected);

        // Check ground collision
        if (this.duck.y + this.duck.getHitboxRadius() > CONFIG.CANVAS_HEIGHT) {
            this.gameOver('ground');
        }

        // Update UI
        document.getElementById('scoreDisplay').textContent = this.gameState.score;
        document.getElementById('coinsDisplay').textContent = this.gameState.coinsCollected;

        this.gameState.gameTime++;
    }

    generatePipe() {
        const gapSize = CONFIG.PIPE_GAP * CONFIG.GAME_MODES[this.gameState.mode].gapMultiplier;
        const minGapStart = 50;
        const maxGapStart = CONFIG.CANVAS_HEIGHT - gapSize - 50;
        const gapStart = Math.random() * (maxGapStart - minGapStart) + minGapStart;

        this.pipes.push(new Pipe(CONFIG.CANVAS_WIDTH, gapStart, gapSize));
        this.lastPipeX = CONFIG.CANVAS_WIDTH;
    }

    activatePowerup(type) {
        this.audioManager.playSound('powerup');

        switch (type) {
            case 'shield':
                this.duck.addShield(300);
                this.showGameMessage('🛡️ Shield!');
                break;
            case 'magnet':
                // Increase coin collection temporarily
                this.showGameMessage('🧲 Magnet!');
                break;
            case 'slow':
                this.showGameMessage('⏱️ Slow Motion!');
                break;
            case 'double':
                this.gameState.score *= 2;
                this.showGameMessage('2x Score!');
                break;
            case 'tiny':
                this.duck.duckScale *= 0.7;
                this.showGameMessage('🤏 Tiny!');
                break;
            case 'golden':
                this.gameState.score *= 3;
                this.duck.shield = true;
                this.duck.shieldTime = 150;
                this.showGameMessage('✨ Golden!');
                break;
        }
    }

    showGameMessage(message) {
        const messageEl = document.getElementById('gameMessage');
        messageEl.textContent = message;
        messageEl.style.opacity = 1;
        setTimeout(() => {
            messageEl.style.opacity = 0;
        }, 500);
    }

    draw() {
        // Clear canvas with gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, CONFIG.CANVAS_HEIGHT);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(1, '#E0F6FF');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

        // Draw pipes
        this.pipes.forEach(pipe => {
            // Top pipe
            this.spriteManager.drawPipe(this.ctx, pipe.x, 0, pipe.gapStart, true);
            // Bottom pipe
            this.spriteManager.drawPipe(this.ctx, pipe.x, pipe.gapStart + pipe.gapSize, CONFIG.CANVAS_HEIGHT - (pipe.gapStart + pipe.gapSize), false);
        });

        // Draw coins
        this.coins.forEach(coin => {
            this.spriteManager.drawCoin(this.ctx, coin.x, coin.y, coin.rotation);
        });

        // Draw powerups
        this.powerups.forEach(powerup => {
            this.spriteManager.drawPowerup(this.ctx, powerup.x, powerup.y, powerup.type, powerup.rotation);
        });

        // Draw duck
        this.spriteManager.drawDuck(this.ctx, this.duck.animationFrame % 3, this.duck.x, this.duck.y, this.duck.duckScale, this.duck.rotation);

        // Draw shield
        if (this.duck.shield) {
            this.ctx.strokeStyle = `rgba(0, 255, 255, ${0.5 + Math.sin(this.frameCount * 0.1) * 0.3})`;
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.arc(this.duck.x, this.duck.y, this.duck.getHitboxRadius() + 15, 0, Math.PI * 2);
            this.ctx.stroke();
        }

        this.frameCount++;
    }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

let game;

window.addEventListener('load', () => {
    game = new FlappyDuckGame();
    game.showMainMenu();
});
