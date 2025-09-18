// BombQuest - Ultimate Bomberman Adventure
// Main Game Engine

class GameEngine {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.tileSize = 32;
        this.cols = Math.floor(this.canvas.width / this.tileSize);
        this.rows = Math.floor(this.canvas.height / this.tileSize);
        
        this.gameState = 'menu';
        this.currentLevel = 1;
        this.currentStage = 1;
        this.coins = 0;
        this.timeLeft = 120;
        this.gameTimer = null;
        
        this.player = null;
        this.enemies = [];
        this.bombs = [];
        this.explosions = [];
        this.powerUps = [];
        this.coins = [];
        this.walls = [];
        this.breakableWalls = [];
        
        this.keys = {};
        this.lastTime = 0;
        this.animationId = null;
        
        this.soundEnabled = true;
        this.musicEnabled = true;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.loadGameData();
        this.createLevelSelect();
        this.gameLoop();
    }
    
    setupEventListeners() {
        // Keyboard events
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            if (e.code === 'KeyP' && this.gameState === 'playing') {
                this.pauseGame();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        // Menu button events
        document.getElementById('startGame').addEventListener('click', () => {
            this.showLevelSelect();
        });
        
        document.getElementById('shopButton').addEventListener('click', () => {
            this.showShop();
        });
        
        document.getElementById('backToMenu').addEventListener('click', () => {
            this.showMainMenu();
        });
        
        document.getElementById('resumeGame').addEventListener('click', () => {
            this.resumeGame();
        });
        
        document.getElementById('restartLevel').addEventListener('click', () => {
            this.restartLevel();
        });
        
        document.getElementById('backToLevelSelect').addEventListener('click', () => {
            this.showLevelSelect();
        });
        
        document.getElementById('backToMainMenu').addEventListener('click', () => {
            this.showMainMenu();
        });
        
        document.getElementById('retryLevel').addEventListener('click', () => {
            this.restartLevel();
        });
        
        document.getElementById('nextLevel').addEventListener('click', () => {
            this.nextLevel();
        });
        
        document.getElementById('backToLevelSelectFromGameOver').addEventListener('click', () => {
            this.showLevelSelect();
        });
        
        document.getElementById('backFromShop').addEventListener('click', () => {
            this.showLevelSelect();
        });
        
        // Shop events
        document.querySelectorAll('.buy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const item = e.target.dataset.item;
                this.buyPowerUp(item);
            });
        });
    }
    
    loadGameData() {
        const saved = localStorage.getItem('bombquest_save');
        if (saved) {
            const data = JSON.parse(saved);
            this.coins = data.coins || 0;
            this.unlockedLevels = data.unlockedLevels || 1;
            this.playerStats = data.playerStats || {
                bombs: 1,
                power: 1,
                speed: 1,
                shield: 0
            };
        } else {
            this.coins = 0;
            this.unlockedLevels = 1;
            this.playerStats = {
                bombs: 1,
                power: 1,
                speed: 1,
                shield: 0
            };
        }
    }
    
    saveGameData() {
        const data = {
            coins: this.coins,
            unlockedLevels: this.unlockedLevels,
            playerStats: this.playerStats
        };
        localStorage.setItem('bombquest_save', JSON.stringify(data));
    }
    
    createLevelSelect() {
        const grid = document.getElementById('levelGrid');
        grid.innerHTML = '';
        
        for (let level = 1; level <= 10; level++) {
            for (let stage = 1; stage <= 3; stage++) {
                const levelNum = (level - 1) * 3 + stage;
                const isUnlocked = levelNum <= this.unlockedLevels;
                const isCompleted = this.isLevelCompleted(level, stage);
                
                const btn = document.createElement('button');
                btn.className = `level-btn ${isUnlocked ? 'unlocked' : 'locked'} ${isCompleted ? 'completed' : ''}`;
                btn.textContent = `${level}-${stage}`;
                btn.disabled = !isUnlocked;
                
                if (isUnlocked) {
                    btn.addEventListener('click', () => {
                        this.startLevel(level, stage);
                    });
                }
                
                grid.appendChild(btn);
            }
        }
    }
    
    isLevelCompleted(level, stage) {
        const completed = JSON.parse(localStorage.getItem('bombquest_completed') || '[]');
        return completed.includes(`${level}-${stage}`);
    }
    
    markLevelCompleted(level, stage) {
        const completed = JSON.parse(localStorage.getItem('bombquest_completed') || '[]');
        const levelKey = `${level}-${stage}`;
        if (!completed.includes(levelKey)) {
            completed.push(levelKey);
            localStorage.setItem('bombquest_completed', JSON.stringify(completed));
            
            // Unlock next level
            const nextLevel = (level - 1) * 3 + stage + 1;
            if (nextLevel > this.unlockedLevels) {
                this.unlockedLevels = nextLevel;
                this.saveGameData();
            }
        }
    }
    
    showMainMenu() {
        this.gameState = 'menu';
        this.hideAllScreens();
        document.getElementById('mainMenu').classList.add('active');
    }
    
    showLevelSelect() {
        this.gameState = 'levelSelect';
        this.hideAllScreens();
        document.getElementById('levelSelect').classList.add('active');
        this.createLevelSelect();
    }
    
    showGameScreen() {
        this.gameState = 'playing';
        this.hideAllScreens();
        document.getElementById('gameScreen').classList.add('active');
    }
    
    showPauseMenu() {
        this.gameState = 'paused';
        document.getElementById('pauseMenu').classList.add('active');
    }
    
    showGameOverScreen(won = false) {
        this.gameState = 'gameOver';
        this.hideAllScreens();
        document.getElementById('gameOverScreen').classList.add('active');
        
        const title = document.getElementById('gameOverTitle');
        const stats = document.getElementById('gameOverStats');
        
        if (won) {
            title.textContent = 'LEVEL COMPLETED!';
            title.style.color = '#4ecdc4';
            this.markLevelCompleted(this.currentLevel, this.currentStage);
        } else {
            title.textContent = 'GAME OVER';
            title.style.color = '#ff6b6b';
        }
        
        stats.innerHTML = `
            <div>Coins Collected: ${this.coins}</div>
            <div>Time Remaining: ${this.timeLeft}s</div>
            <div>Level: ${this.currentLevel}-${this.currentStage}</div>
        `;
        
        // Show/hide next level button
        const nextBtn = document.getElementById('nextLevel');
        nextBtn.style.display = won ? 'block' : 'none';
    }
    
    showShop() {
        this.gameState = 'shop';
        this.hideAllScreens();
        document.getElementById('shopScreen').classList.add('active');
        document.getElementById('shopCoins').textContent = this.coins;
        this.updateShopButtons();
    }
    
    hideAllScreens() {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
    }
    
    startLevel(level, stage) {
        this.currentLevel = level;
        this.currentStage = stage;
        this.timeLeft = 120;
        this.showGameScreen();
        this.generateLevel();
        this.startGameTimer();
        this.updateUI();
    }
    
    generateLevel() {
        // Clear previous level data
        this.enemies = [];
        this.bombs = [];
        this.explosions = [];
        this.powerUps = [];
        this.coins = [];
        this.walls = [];
        this.breakableWalls = [];
        
        // Create level layout
        this.createLevelLayout();
        
        // Create player
        this.player = new Player(1, 1, this.playerStats);
        
        // Create enemies based on level difficulty
        this.createEnemies();
        
        // Create coins
        this.createCoins();
    }
    
    createLevelLayout() {
        // Create border walls
        for (let x = 0; x < this.cols; x++) {
            for (let y = 0; y < this.rows; y++) {
                if (x === 0 || x === this.cols - 1 || y === 0 || y === this.rows - 1) {
                    this.walls.push(new Wall(x, y));
                } else if ((x % 2 === 0 && y % 2 === 0)) {
                    this.walls.push(new Wall(x, y));
                } else if (Math.random() < 0.3) {
                    this.breakableWalls.push(new BreakableWall(x, y));
                }
            }
        }
        
        // Ensure player starting area is clear
        this.clearArea(1, 1, 3, 3);
    }
    
    clearArea(x, y, width, height) {
        this.breakableWalls = this.breakableWalls.filter(wall => 
            !(wall.x >= x && wall.x < x + width && wall.y >= y && wall.y < y + height)
        );
    }
    
    createEnemies() {
        const enemyCount = Math.min(3 + this.currentLevel, 8);
        for (let i = 0; i < enemyCount; i++) {
            let x, y;
            do {
                x = Math.floor(Math.random() * (this.cols - 2)) + 1;
                y = Math.floor(Math.random() * (this.rows - 2)) + 1;
            } while (this.isOccupied(x, y) || (x <= 3 && y <= 3));
            
            const enemyType = Math.random() < 0.3 ? 'fast' : 'normal';
            this.enemies.push(new Enemy(x, y, enemyType));
        }
    }
    
    createCoins() {
        const coinCount = 5 + this.currentLevel * 2;
        for (let i = 0; i < coinCount; i++) {
            let x, y;
            do {
                x = Math.floor(Math.random() * (this.cols - 2)) + 1;
                y = Math.floor(Math.random() * (this.rows - 2)) + 1;
            } while (this.isOccupied(x, y));
            
            this.coins.push(new Coin(x, y));
        }
    }
    
    isOccupied(x, y) {
        return this.walls.some(wall => wall.x === x && wall.y === y) ||
               this.breakableWalls.some(wall => wall.x === x && wall.y === y) ||
               this.enemies.some(enemy => enemy.x === x && enemy.y === y) ||
               this.bombs.some(bomb => bomb.x === x && bomb.y === y) ||
               (this.player && this.player.x === x && this.player.y === y);
    }
    
    startGameTimer() {
        if (this.gameTimer) clearInterval(this.gameTimer);
        this.gameTimer = setInterval(() => {
            this.timeLeft--;
            this.updateUI();
            if (this.timeLeft <= 0) {
                this.gameOver();
            }
        }, 1000);
    }
    
    pauseGame() {
        if (this.gameState === 'playing') {
            this.showPauseMenu();
            if (this.gameTimer) clearInterval(this.gameTimer);
        }
    }
    
    resumeGame() {
        if (this.gameState === 'paused') {
            this.showGameScreen();
            this.startGameTimer();
        }
    }
    
    restartLevel() {
        this.startLevel(this.currentLevel, this.currentStage);
    }
    
    nextLevel() {
        if (this.currentStage < 3) {
            this.startLevel(this.currentLevel, this.currentStage + 1);
        } else if (this.currentLevel < 10) {
            this.startLevel(this.currentLevel + 1, 1);
        } else {
            this.showLevelSelect();
        }
    }
    
    gameOver() {
        if (this.gameTimer) clearInterval(this.gameTimer);
        if (window.soundManager) {
            window.soundManager.playSound('gameover');
        }
        this.showGameOverScreen(false);
    }
    
    levelComplete() {
        if (this.gameTimer) clearInterval(this.gameTimer);
        if (window.soundManager) {
            window.soundManager.playSound('victory');
        }
        this.showGameOverScreen(true);
    }
    
    updateUI() {
        document.getElementById('coinCount').textContent = this.coins;
        document.getElementById('bombCount').textContent = this.player ? this.player.bombs : 1;
        document.getElementById('powerCount').textContent = this.player ? this.player.power : 1;
        document.getElementById('speedCount').textContent = this.player ? this.player.speed : 1;
        document.getElementById('currentLevel').textContent = `Level ${this.currentLevel}-${this.currentStage}`;
        document.getElementById('timeLeft').textContent = this.timeLeft;
    }
    
    buyPowerUp(item) {
        const prices = {
            bomb: 50,
            power: 75,
            speed: 100,
            shield: 200
        };
        
        const price = prices[item];
        if (this.coins >= price) {
            this.coins -= price;
            this.playerStats[item]++;
            this.saveGameData();
            this.updateShopButtons();
            document.getElementById('shopCoins').textContent = this.coins;
        }
    }
    
    updateShopButtons() {
        const prices = { bomb: 50, power: 75, speed: 100, shield: 200 };
        document.querySelectorAll('.buy-btn').forEach(btn => {
            const item = btn.dataset.item;
            const price = prices[item];
            btn.disabled = this.coins < price;
        });
    }
    
    gameLoop(currentTime = 0) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        if (this.gameState === 'playing') {
            this.update(deltaTime);
            this.render();
        }
        
        this.animationId = requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    update(deltaTime) {
        // Update player
        if (this.player) {
            this.player.update(this.keys, deltaTime, this);
        }
        
        // Update enemies
        this.enemies.forEach(enemy => enemy.update(deltaTime, this));
        
        // Update bombs
        this.bombs.forEach(bomb => bomb.update(deltaTime, this));
        
        // Update explosions
        this.explosions.forEach(explosion => explosion.update(deltaTime, this));
        
        // Update power-ups
        this.powerUps.forEach(powerUp => powerUp.update(deltaTime, this));
        
        // Update coins
        this.coins.forEach(coin => coin.update(deltaTime, this));
        
        // Check collisions
        this.checkCollisions();
        
        // Check win condition
        if (this.enemies.length === 0) {
            this.levelComplete();
        }
    }
    
    checkCollisions() {
        // Player vs enemies
        if (this.player) {
            this.enemies.forEach(enemy => {
                if (this.player.x === enemy.x && this.player.y === enemy.y) {
                    if (this.playerStats.shield > 0) {
                        this.playerStats.shield--;
                        this.enemies.splice(this.enemies.indexOf(enemy), 1);
                    } else {
                        this.gameOver();
                    }
                }
            });
            
            // Player vs explosions
            this.explosions.forEach(explosion => {
                if (this.player.x === explosion.x && this.player.y === explosion.y) {
                    if (this.playerStats.shield > 0) {
                        this.playerStats.shield--;
                    } else {
                        this.gameOver();
                    }
                }
            });
            
            // Player vs power-ups
            this.powerUps.forEach((powerUp, index) => {
                if (this.player.x === powerUp.x && this.player.y === powerUp.y) {
                    this.collectPowerUp(powerUp);
                    this.powerUps.splice(index, 1);
                }
            });
            
            // Player vs coins
            this.coins.forEach((coin, index) => {
                if (this.player.x === coin.x && this.player.y === coin.y) {
                    this.coins += coin.value;
                    this.coins.splice(index, 1);
                    this.createCoinParticle(coin.x, coin.y);
                    if (window.soundManager) {
                        window.soundManager.playSound('coin');
                    }
                }
            });
        }
        
        // Enemies vs explosions
        this.enemies.forEach((enemy, enemyIndex) => {
            this.explosions.forEach(explosion => {
                if (enemy.x === explosion.x && enemy.y === explosion.y) {
                    this.enemies.splice(enemyIndex, 1);
                }
            });
        });
        
        // Explosions vs breakable walls
        this.explosions.forEach(explosion => {
            this.breakableWalls.forEach((wall, wallIndex) => {
                if (wall.x === explosion.x && wall.y === explosion.y) {
                    this.breakableWalls.splice(wallIndex, 1);
                    // Chance to drop power-up
                    if (Math.random() < 0.3) {
                        this.powerUps.push(new PowerUp(wall.x, wall.y));
                    }
                }
            });
        });
    }
    
    collectPowerUp(powerUp) {
        switch (powerUp.type) {
            case 'bomb':
                this.player.bombs++;
                break;
            case 'power':
                this.player.power++;
                break;
            case 'speed':
                this.player.speed++;
                break;
            case 'shield':
                this.playerStats.shield++;
                break;
        }
        if (window.soundManager) {
            window.soundManager.playSound('powerup');
        }
    }
    
    createCoinParticle(x, y) {
        const particle = document.createElement('div');
        particle.className = 'particle coin-particle';
        particle.textContent = '💎';
        particle.style.left = (x * this.tileSize + 16) + 'px';
        particle.style.top = (y * this.tileSize + 16) + 'px';
        particle.style.position = 'absolute';
        particle.style.fontSize = '20px';
        particle.style.pointerEvents = 'none';
        particle.style.zIndex = '1000';
        
        document.body.appendChild(particle);
        
        setTimeout(() => {
            document.body.removeChild(particle);
        }, 600);
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#0f1419';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Render walls
        this.walls.forEach(wall => wall.render(this.ctx, this.tileSize));
        
        // Render breakable walls
        this.breakableWalls.forEach(wall => wall.render(this.ctx, this.tileSize));
        
        // Render coins
        this.coins.forEach(coin => coin.render(this.ctx, this.tileSize));
        
        // Render power-ups
        this.powerUps.forEach(powerUp => powerUp.render(this.ctx, this.tileSize));
        
        // Render bombs
        this.bombs.forEach(bomb => bomb.render(this.ctx, this.tileSize));
        
        // Render explosions
        this.explosions.forEach(explosion => explosion.render(this.ctx, this.tileSize));
        
        // Render enemies
        this.enemies.forEach(enemy => enemy.render(this.ctx, this.tileSize));
        
        // Render player
        if (this.player) {
            this.player.render(this.ctx, this.tileSize);
        }
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.game = new GameEngine();
});