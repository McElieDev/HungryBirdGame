// Game state and configuration
const GAME_CONFIG = {
    gravity: 0.8,
    slingshot: {
        x: 150,
        y: 400,
        maxPull: 150,
        power: 0.02
    },
    bird: {
        radius: 15,
        restitution: 0.6,
        friction: 0.1
    },
    blocks: {
        wood: { health: 1, color: '#8B4513', sound: 'wood' },
        stone: { health: 3, color: '#696969', sound: 'stone' },
        glass: { health: 1, color: '#87CEEB', sound: 'glass' }
    },
    enemies: {
        radius: 12,
        color: '#FF4444',
        points: 100
    }
};

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.setupCanvas();
        
        // Matter.js setup
        this.engine = Matter.Engine.create();
        this.world = this.engine.world;
        this.engine.world.gravity.y = GAME_CONFIG.gravity;
        
        // Game state
        this.score = 0;
        this.shots = 3;
        this.gameState = 'playing'; // playing, won, lost
        this.currentBird = null;
        this.slingshotActive = false;
        this.slingshotPull = { x: 0, y: 0 };
        this.trajectoryPoints = [];
        
        // Audio context for sound effects
        this.audioContext = null;
        this.sounds = {};
        
        // Particles
        this.particles = [];
        
        this.setupEventListeners();
        this.setupAudio();
        this.createLevel();
        this.gameLoop();
    }
    
    setupCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        
        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        });
    }
    
    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        
        // Touch events
        this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e));
        this.canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e));
        this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e));
        
        // Restart button
        document.getElementById('restartBtn').addEventListener('click', () => this.restart());
        document.getElementById('playAgainBtn').addEventListener('click', () => this.restart());
        
        // Collision detection
        Matter.Events.on(this.engine, 'collisionStart', (event) => this.handleCollision(event));
    }
    
    setupAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.createSounds();
        } catch (e) {
            console.log('Audio not supported');
        }
    }
    
    createSounds() {
        // Simple sound generation
        this.sounds = {
            launch: () => this.playTone(200, 0.1, 'sawtooth'),
            collision: () => this.playTone(150, 0.2, 'square'),
            destruction: () => this.playTone(100, 0.3, 'sawtooth'),
            victory: () => this.playMelody([523, 659, 784, 1047], 0.3),
            defeat: () => this.playMelody([392, 349, 311, 277], 0.4)
        };
    }
    
    playTone(frequency, duration, type = 'sine') {
        if (!this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }
    
    playMelody(frequencies, noteDuration) {
        frequencies.forEach((freq, index) => {
            setTimeout(() => this.playTone(freq, noteDuration), index * noteDuration * 1000);
        });
    }
    
    createLevel() {
        // Clear existing bodies
        Matter.World.clear(this.world, false);
        
        // Create ground
        const ground = Matter.Bodies.rectangle(
            this.canvas.width / 2, 
            this.canvas.height - 10, 
            this.canvas.width, 
            20, 
            { isStatic: true, render: { fillStyle: '#8B4513' } }
        );
        Matter.World.add(this.world, ground);
        
        // Create left wall
        const leftWall = Matter.Bodies.rectangle(
            10, 
            this.canvas.height / 2, 
            20, 
            this.canvas.height, 
            { isStatic: true, render: { fillStyle: '#8B4513' } }
        );
        Matter.World.add(this.world, leftWall);
        
        // Create right wall
        const rightWall = Matter.Bodies.rectangle(
            this.canvas.width - 10, 
            this.canvas.height / 2, 
            20, 
            this.canvas.height, 
            { isStatic: true, render: { fillStyle: '#8B4513' } }
        );
        Matter.World.add(this.world, rightWall);
        
        // Create level structures
        this.createBlockStructure(600, 300, 'wood', 3, 2);
        this.createBlockStructure(700, 300, 'stone', 2, 3);
        this.createBlockStructure(800, 300, 'glass', 4, 1);
        
        // Add enemies
        this.enemies = [];
        this.enemies.push(this.createEnemy(650, 250));
        this.enemies.push(this.createEnemy(750, 200));
        this.enemies.push(this.createEnemy(850, 250));
        
        // Create slingshot
        this.createSlingshot();
    }
    
    createBlockStructure(x, y, type, width, height) {
        const blockWidth = 40;
        const blockHeight = 40;
        const blocks = [];
        
        for (let i = 0; i < width; i++) {
            for (let j = 0; j < height; j++) {
                const blockX = x + i * blockWidth;
                const blockY = y - j * blockHeight;
                
                const block = Matter.Bodies.rectangle(
                    blockX, 
                    blockY, 
                    blockWidth - 2, 
                    blockHeight - 2,
                    {
                        restitution: 0.4,
                        friction: 0.3,
                        render: { fillStyle: GAME_CONFIG.blocks[type].color },
                        blockType: type,
                        health: GAME_CONFIG.blocks[type].health
                    }
                );
                
                blocks.push(block);
                Matter.World.add(this.world, block);
            }
        }
        
        return blocks;
    }
    
    createEnemy(x, y) {
        const enemy = Matter.Bodies.circle(x, y, GAME_CONFIG.enemies.radius, {
            restitution: 0.6,
            friction: 0.1,
            render: { fillStyle: GAME_CONFIG.enemies.color },
            isEnemy: true
        });
        
        Matter.World.add(this.world, enemy);
        return enemy;
    }
    
    createSlingshot() {
        // Slingshot posts
        this.slingshotLeft = Matter.Bodies.rectangle(
            GAME_CONFIG.slingshot.x - 20, 
            GAME_CONFIG.slingshot.y, 
            10, 
            60, 
            { isStatic: true, render: { fillStyle: '#8B4513' } }
        );
        
        this.slingshotRight = Matter.Bodies.rectangle(
            GAME_CONFIG.slingshot.x + 20, 
            GAME_CONFIG.slingshot.y, 
            10, 
            60, 
            { isStatic: true, render: { fillStyle: '#8B4513' } }
        );
        
        Matter.World.add(this.world, [this.slingshotLeft, this.slingshotRight]);
    }
    
    handleMouseDown(e) {
        if (this.gameState !== 'playing' || this.shots <= 0) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        this.startSlingshot(mouseX, mouseY);
    }
    
    handleMouseMove(e) {
        if (!this.slingshotActive) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        this.updateSlingshot(mouseX, mouseY);
    }
    
    handleMouseUp(e) {
        if (!this.slingshotActive) return;
        
        this.launchBird();
    }
    
    handleTouchStart(e) {
        e.preventDefault();
        if (this.gameState !== 'playing' || this.shots <= 0) return;
        
        const touch = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        const touchX = touch.clientX - rect.left;
        const touchY = touch.clientY - rect.top;
        
        this.startSlingshot(touchX, touchY);
    }
    
    handleTouchMove(e) {
        e.preventDefault();
        if (!this.slingshotActive) return;
        
        const touch = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        const touchX = touch.clientX - rect.left;
        const touchY = touch.clientY - rect.top;
        
        this.updateSlingshot(touchX, touchY);
    }
    
    handleTouchEnd(e) {
        e.preventDefault();
        if (!this.slingshotActive) return;
        
        this.launchBird();
    }
    
    startSlingshot(x, y) {
        const distance = Math.sqrt(
            Math.pow(x - GAME_CONFIG.slingshot.x, 2) + 
            Math.pow(y - GAME_CONFIG.slingshot.y, 2)
        );
        
        if (distance < 50) {
            this.slingshotActive = true;
            this.slingshotPull = { x: 0, y: 0 };
            this.createBird();
        }
    }
    
    updateSlingshot(x, y) {
        if (!this.slingshotActive) return;
        
        const pullX = GAME_CONFIG.slingshot.x - x;
        const pullY = GAME_CONFIG.slingshot.y - y;
        const distance = Math.sqrt(pullX * pullX + pullY * pullY);
        
        const maxPull = GAME_CONFIG.slingshot.maxPull;
        if (distance > maxPull) {
            this.slingshotPull.x = (pullX / distance) * maxPull;
            this.slingshotPull.y = (pullY / distance) * maxPull;
        } else {
            this.slingshotPull.x = pullX;
            this.slingshotPull.y = pullY;
        }
        
        // Update bird position
        if (this.currentBird) {
            Matter.Body.setPosition(this.currentBird, {
                x: GAME_CONFIG.slingshot.x + this.slingshotPull.x,
                y: GAME_CONFIG.slingshot.y + this.slingshotPull.y
            });
        }
        
        // Calculate trajectory
        this.calculateTrajectory();
    }
    
    createBird() {
        this.currentBird = Matter.Bodies.circle(
            GAME_CONFIG.slingshot.x, 
            GAME_CONFIG.slingshot.y, 
            GAME_CONFIG.bird.radius,
            {
                restitution: GAME_CONFIG.bird.restitution,
                friction: GAME_CONFIG.bird.friction,
                render: { fillStyle: '#FFD700' },
                isBird: true
            }
        );
        
        Matter.World.add(this.world, this.currentBird);
    }
    
    calculateTrajectory() {
        this.trajectoryPoints = [];
        const velocityX = this.slingshotPull.x * GAME_CONFIG.slingshot.power;
        const velocityY = this.slingshotPull.y * GAME_CONFIG.slingshot.power;
        
        let x = GAME_CONFIG.slingshot.x + this.slingshotPull.x;
        let y = GAME_CONFIG.slingshot.y + this.slingshotPull.y;
        let vx = velocityX;
        let vy = velocityY;
        
        for (let i = 0; i < 30; i++) {
            this.trajectoryPoints.push({ x, y });
            
            x += vx;
            y += vy;
            vy += GAME_CONFIG.gravity;
            
            if (y > this.canvas.height - 50) break;
        }
    }
    
    launchBird() {
        if (!this.currentBird || !this.slingshotActive) return;
        
        const velocityX = this.slingshotPull.x * GAME_CONFIG.slingshot.power;
        const velocityY = this.slingshotPull.y * GAME_CONFIG.slingshot.power;
        
        Matter.Body.setVelocity(this.currentBird, { x: velocityX, y: velocityY });
        
        this.slingshotActive = false;
        this.slingshotPull = { x: 0, y: 0 };
        this.trajectoryPoints = [];
        this.shots--;
        
        this.sounds.launch();
        
        // Check for game over after a delay
        setTimeout(() => this.checkGameState(), 3000);
    }
    
    handleCollision(event) {
        const pairs = event.pairs;
        
        for (let i = 0; i < pairs.length; i++) {
            const pair = pairs[i];
            const bodyA = pair.bodyA;
            const bodyB = pair.bodyB;
            
            // Check for block damage
            if (bodyA.blockType && bodyB.isBird) {
                this.damageBlock(bodyA);
            } else if (bodyB.blockType && bodyA.isBird) {
                this.damageBlock(bodyB);
            }
            
            // Check for enemy hit
            if (bodyA.isEnemy && bodyB.isBird) {
                this.hitEnemy(bodyA);
            } else if (bodyB.isEnemy && bodyA.isBird) {
                this.hitEnemy(bodyB);
            }
            
            // Play collision sound
            this.sounds.collision();
        }
    }
    
    damageBlock(block) {
        if (block.health) {
            block.health--;
            
            if (block.health <= 0) {
                this.createParticles(block.position.x, block.position.y, block.render.fillStyle);
                Matter.World.remove(this.world, block);
                this.sounds.destruction();
            }
        }
    }
    
    hitEnemy(enemy) {
        this.createParticles(enemy.position.x, enemy.position.y, GAME_CONFIG.enemies.color);
        Matter.World.remove(this.world, enemy);
        
        // Remove from enemies array
        const index = this.enemies.indexOf(enemy);
        if (index > -1) {
            this.enemies.splice(index, 1);
        }
        
        this.score += GAME_CONFIG.enemies.points;
        this.sounds.destruction();
    }
    
    createParticles(x, y, color) {
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                life: 30,
                maxLife: 30,
                color: color,
                size: Math.random() * 4 + 2
            });
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += 0.3;
            particle.life--;
            
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    checkGameState() {
        if (this.enemies.length === 0) {
            this.gameState = 'won';
            this.sounds.victory();
            this.showGameOver('Victory! All enemies defeated!');
        } else if (this.shots <= 0) {
            this.gameState = 'lost';
            this.sounds.defeat();
            this.showGameOver('Game Over! Try again!');
        }
    }
    
    showGameOver(message) {
        document.getElementById('gameOverText').textContent = message;
        document.getElementById('gameOver').style.display = 'block';
    }
    
    restart() {
        this.score = 0;
        this.shots = 3;
        this.gameState = 'playing';
        this.currentBird = null;
        this.slingshotActive = false;
        this.slingshotPull = { x: 0, y: 0 };
        this.trajectoryPoints = [];
        this.particles = [];
        
        document.getElementById('gameOver').style.display = 'none';
        this.updateUI();
        this.createLevel();
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('shots').textContent = this.shots;
    }
    
    render() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw background
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(1, '#98FB98');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw trajectory
        if (this.trajectoryPoints.length > 0) {
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([5, 5]);
            this.ctx.beginPath();
            
            for (let i = 0; i < this.trajectoryPoints.length; i++) {
                const point = this.trajectoryPoints[i];
                if (i === 0) {
                    this.ctx.moveTo(point.x, point.y);
                } else {
                    this.ctx.lineTo(point.x, point.y);
                }
            }
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }
        
        // Draw slingshot band
        if (this.slingshotActive && this.currentBird) {
            this.ctx.strokeStyle = '#8B4513';
            this.ctx.lineWidth = 4;
            this.ctx.beginPath();
            
            // Left band
            this.ctx.moveTo(GAME_CONFIG.slingshot.x - 20, GAME_CONFIG.slingshot.y - 30);
            this.ctx.lineTo(this.currentBird.position.x, this.currentBird.position.y);
            
            // Right band
            this.ctx.moveTo(GAME_CONFIG.slingshot.x + 20, GAME_CONFIG.slingshot.y - 30);
            this.ctx.lineTo(this.currentBird.position.x, this.currentBird.position.y);
            
            this.ctx.stroke();
        }
        
        // Draw Matter.js bodies
        const bodies = Matter.Composite.allBodies(this.world);
        for (let i = 0; i < bodies.length; i++) {
            const body = bodies[i];
            this.drawBody(body);
        }
        
        // Draw particles
        this.drawParticles();
        
        // Update UI
        this.updateUI();
    }
    
    drawBody(body) {
        this.ctx.save();
        this.ctx.translate(body.position.x, body.position.y);
        this.ctx.rotate(body.angle);
        
        if (body.circleRadius) {
            // Circle
            this.ctx.beginPath();
            this.ctx.arc(0, 0, body.circleRadius, 0, Math.PI * 2);
            this.ctx.fillStyle = body.render.fillStyle || '#FFD700';
            this.ctx.fill();
            this.ctx.strokeStyle = '#000';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            // Draw eyes for birds and enemies
            if (body.isBird || body.isEnemy) {
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(-5, -5, 2, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(5, -5, 2, 0, Math.PI * 2);
                this.ctx.fill();
            }
        } else {
            // Rectangle
            this.ctx.fillStyle = body.render.fillStyle || '#8B4513';
            this.ctx.fillRect(-body.bounds.max.x + body.position.x, -body.bounds.max.y + body.position.y, 
                            body.bounds.max.x - body.bounds.min.x, body.bounds.max.y - body.bounds.min.y);
            this.ctx.strokeStyle = '#000';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(-body.bounds.max.x + body.position.x, -body.bounds.max.y + body.position.y, 
                              body.bounds.max.x - body.bounds.min.x, body.bounds.max.y - body.bounds.min.y);
        }
        
        this.ctx.restore();
    }
    
    drawParticles() {
        for (const particle of this.particles) {
            const alpha = particle.life / particle.maxLife;
            this.ctx.save();
            this.ctx.globalAlpha = alpha;
            this.ctx.fillStyle = particle.color;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }
    }
    
    gameLoop() {
        Matter.Engine.update(this.engine);
        this.updateParticles();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Start the game when the page loads
window.addEventListener('load', () => {
    new Game();
});