// Game Objects for BombQuest

class Player {
    constructor(x, y, stats) {
        this.x = x;
        this.y = y;
        this.bombs = stats.bombs;
        this.power = stats.power;
        this.speed = stats.speed;
        this.moveTimer = 0;
        this.moveDelay = 200 / this.speed;
    }
    
    update(keys, deltaTime, game) {
        this.moveTimer += deltaTime;
        
        if (this.moveTimer >= this.moveDelay) {
            let newX = this.x;
            let newY = this.y;
            
            if (keys['KeyW'] || keys['ArrowUp']) newY--;
            if (keys['KeyS'] || keys['ArrowDown']) newY++;
            if (keys['KeyA'] || keys['ArrowLeft']) newX--;
            if (keys['KeyD'] || keys['ArrowRight']) newX++;
            
            if (this.canMove(newX, newY, game)) {
                this.x = newX;
                this.y = newY;
            }
            
            this.moveTimer = 0;
        }
        
        if (keys['Space'] && this.canPlaceBomb(game)) {
            this.placeBomb(game);
        }
    }
    
    canMove(x, y, game) {
        if (x < 0 || x >= game.cols || y < 0 || y >= game.rows) return false;
        
        return !game.walls.some(wall => wall.x === x && wall.y === y) &&
               !game.breakableWalls.some(wall => wall.x === x && wall.y === y) &&
               !game.bombs.some(bomb => bomb.x === x && bomb.y === y);
    }
    
    canPlaceBomb(game) {
        return this.bombs > 0 && !game.bombs.some(bomb => bomb.x === this.x && bomb.y === this.y);
    }
    
    placeBomb(game) {
        game.bombs.push(new Bomb(this.x, this.y, this.power, game));
        this.bombs--;
        if (window.soundManager) {
            window.soundManager.playSound('bomb');
        }
    }
    
    render(ctx, tileSize) {
        ctx.fillStyle = '#4ecdc4';
        ctx.fillRect(this.x * tileSize + 4, this.y * tileSize + 4, tileSize - 8, tileSize - 8);
        
        // Draw player face
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(this.x * tileSize + 8, this.y * tileSize + 8, 4, 4);
        ctx.fillRect(this.x * tileSize + 20, this.y * tileSize + 8, 4, 4);
        ctx.fillRect(this.x * tileSize + 12, this.y * tileSize + 16, 8, 4);
    }
}

class Enemy {
    constructor(x, y, type = 'normal') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.direction = Math.floor(Math.random() * 4);
        this.moveTimer = 0;
        this.moveDelay = type === 'fast' ? 150 : 300;
        this.directions = [
            { x: 0, y: -1 }, // up
            { x: 1, y: 0 },  // right
            { x: 0, y: 1 },  // down
            { x: -1, y: 0 }  // left
        ];
    }
    
    update(deltaTime, game) {
        this.moveTimer += deltaTime;
        
        if (this.moveTimer >= this.moveDelay) {
            const dir = this.directions[this.direction];
            const newX = this.x + dir.x;
            const newY = this.y + dir.y;
            
            if (this.canMove(newX, newY, game)) {
                this.x = newX;
                this.y = newY;
            } else {
                // Change direction
                this.direction = Math.floor(Math.random() * 4);
            }
            
            this.moveTimer = 0;
        }
    }
    
    canMove(x, y, game) {
        if (x < 0 || x >= game.cols || y < 0 || y >= game.rows) return false;
        
        return !game.walls.some(wall => wall.x === x && wall.y === y) &&
               !game.breakableWalls.some(wall => wall.x === x && wall.y === y) &&
               !game.bombs.some(bomb => bomb.x === x && bomb.y === y) &&
               !game.explosions.some(explosion => explosion.x === x && explosion.y === y);
    }
    
    render(ctx, tileSize) {
        ctx.fillStyle = this.type === 'fast' ? '#ff6b6b' : '#feca57';
        ctx.fillRect(this.x * tileSize + 4, this.y * tileSize + 4, tileSize - 8, tileSize - 8);
        
        // Draw enemy eyes
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(this.x * tileSize + 8, this.y * tileSize + 8, 4, 4);
        ctx.fillRect(this.x * tileSize + 20, this.y * tileSize + 8, 4, 4);
    }
}

class Bomb {
    constructor(x, y, power, game) {
        this.x = x;
        this.y = y;
        this.power = power;
        this.timer = 3000; // 3 seconds
        this.game = game;
    }
    
    update(deltaTime, game) {
        this.timer -= deltaTime;
        
        if (this.timer <= 0) {
            this.explode(game);
            game.bombs.splice(game.bombs.indexOf(this), 1);
        }
    }
    
    explode(game) {
        // Create explosion at bomb location
        game.explosions.push(new Explosion(this.x, this.y, 1000));
        if (window.soundManager) {
            window.soundManager.playSound('explosion');
        }
        
        // Create explosions in all directions
        const directions = [
            { x: 0, y: -1 }, // up
            { x: 1, y: 0 },  // right
            { x: 0, y: 1 },  // down
            { x: -1, y: 0 }  // left
        ];
        
        directions.forEach(dir => {
            for (let i = 1; i <= this.power; i++) {
                const newX = this.x + dir.x * i;
                const newY = this.y + dir.y * i;
                
                if (newX < 0 || newX >= game.cols || newY < 0 || newY >= game.rows) break;
                
                // Stop at walls
                if (game.walls.some(wall => wall.x === newX && wall.y === newY)) break;
                
                game.explosions.push(new Explosion(newX, newY, 1000));
                
                // Stop at breakable walls
                if (game.breakableWalls.some(wall => wall.x === newX && wall.y === newY)) break;
            }
        });
        
        // Return bomb to player
        if (game.player) {
            game.player.bombs++;
        }
    }
    
    render(ctx, tileSize) {
        ctx.fillStyle = '#2c3e50';
        ctx.fillRect(this.x * tileSize + 6, this.y * tileSize + 6, tileSize - 12, tileSize - 12);
        
        // Draw fuse
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(this.x * tileSize + 14, this.y * tileSize + 2, 4, 8);
    }
}

class Explosion {
    constructor(x, y, duration) {
        this.x = x;
        this.y = y;
        this.duration = duration;
        this.timer = duration;
    }
    
    update(deltaTime, game) {
        this.timer -= deltaTime;
        
        if (this.timer <= 0) {
            game.explosions.splice(game.explosions.indexOf(this), 1);
        }
    }
    
    render(ctx, tileSize) {
        const alpha = this.timer / this.duration;
        ctx.fillStyle = `rgba(255, 107, 107, ${alpha})`;
        ctx.fillRect(this.x * tileSize + 2, this.y * tileSize + 2, tileSize - 4, tileSize - 4);
    }
}

class Wall {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
    
    render(ctx, tileSize) {
        ctx.fillStyle = '#34495e';
        ctx.fillRect(this.x * tileSize, this.y * tileSize, tileSize, tileSize);
        
        // Draw brick pattern
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x * tileSize, this.y * tileSize, tileSize, tileSize);
    }
}

class BreakableWall {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
    
    render(ctx, tileSize) {
        ctx.fillStyle = '#8b4513';
        ctx.fillRect(this.x * tileSize, this.y * tileSize, tileSize, tileSize);
        
        // Draw wood pattern
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x * tileSize, this.y * tileSize, tileSize, tileSize);
    }
}

class PowerUp {
    constructor(x, y, type = null) {
        this.x = x;
        this.y = y;
        this.type = type || ['bomb', 'power', 'speed', 'shield'][Math.floor(Math.random() * 4)];
        this.bobTimer = 0;
    }
    
    update(deltaTime, game) {
        this.bobTimer += deltaTime;
    }
    
    render(ctx, tileSize) {
        const bobOffset = Math.sin(this.bobTimer * 0.005) * 3;
        
        const icons = {
            bomb: '💣',
            power: '🔥',
            speed: '👟',
            shield: '🛡️'
        };
        
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(icons[this.type], 
            this.x * tileSize + tileSize / 2, 
            this.y * tileSize + tileSize / 2 + bobOffset);
    }
}

class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.value = 10;
        this.bobTimer = 0;
        this.collected = false;
    }
    
    update(deltaTime, game) {
        this.bobTimer += deltaTime;
    }
    
    render(ctx, tileSize) {
        if (this.collected) return;
        
        const bobOffset = Math.sin(this.bobTimer * 0.008) * 4;
        
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('💎', 
            this.x * tileSize + tileSize / 2, 
            this.y * tileSize + tileSize / 2 + bobOffset);
    }
}