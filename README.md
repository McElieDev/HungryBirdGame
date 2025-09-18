# BombQuest - Ultimate Bomberman Adventure

A modern, feature-rich Bomberman-style game built with HTML5 Canvas and JavaScript. Experience 30 unique levels across 10 worlds, each with 3 challenging stages.

## 🎮 Features

### Core Gameplay
- **30 Unique Levels**: 10 worlds × 3 stages each with progressive difficulty
- **Classic Bomberman Mechanics**: Place bombs, destroy walls, eliminate enemies
- **Smart Enemy AI**: Normal and fast enemies with different movement patterns
- **Power-up System**: Collect bombs, power, speed, and shield upgrades
- **Coin Management**: Earn coins by collecting gems and spend them in the shop

### Visual & Audio
- **Modern UI/UX**: Beautiful gradient backgrounds and smooth animations
- **Pixel-Perfect Graphics**: Crisp, retro-style sprites and effects
- **Sound Effects**: Dynamic audio using Web Audio API
- **Particle Effects**: Coin collection animations and visual feedback
- **Responsive Design**: Works on desktop and mobile devices

### Game Systems
- **Progressive Unlocking**: Complete levels to unlock new challenges
- **Save System**: Automatic progress saving with localStorage
- **Shop System**: Purchase permanent upgrades with collected coins
- **Multiple Game States**: Main menu, level select, gameplay, pause, shop
- **Collision Detection**: Precise hit detection for all game objects

## 🎯 How to Play

### Controls
- **Movement**: WASD or Arrow Keys
- **Place Bomb**: Spacebar
- **Pause**: P key

### Objective
- Eliminate all enemies in each level
- Collect coins and power-ups
- Survive the time limit
- Progress through all 30 levels

### Power-ups
- **💣 Extra Bomb**: Increase maximum bomb count
- **🔥 Bomb Power**: Extend explosion range
- **👟 Speed Boost**: Move faster
- **🛡️ Shield**: Protection from one hit

## 🏗️ Technical Details

### Architecture
- **Game Engine**: Custom JavaScript game loop with delta time
- **Object-Oriented Design**: Separate classes for all game entities
- **State Management**: Clean separation of game states and UI screens
- **Event System**: Comprehensive keyboard and mouse event handling

### File Structure
```
/
├── index.html          # Main HTML structure
├── styles.css          # Complete styling and animations
├── game.js            # Core game engine and logic
├── objects.js         # Game object classes
├── sounds.js          # Audio management system
└── README.md          # This documentation
```

### Browser Compatibility
- Modern browsers with HTML5 Canvas support
- Web Audio API for sound effects
- localStorage for save data
- CSS3 animations and transforms

## 🎨 Design Philosophy

### Color Scheme
- **Primary**: Teal (#4ecdc4) for player and UI accents
- **Secondary**: Coral (#ff6b6b) for enemies and danger
- **Background**: Dark gradients (#1a1a2e, #16213e, #0f3460)
- **Accent**: Gold (#feca57) for coins and rewards

### UI/UX Principles
- **Intuitive Navigation**: Clear visual hierarchy and button states
- **Immediate Feedback**: Visual and audio responses to all actions
- **Progressive Disclosure**: Information revealed as needed
- **Accessibility**: High contrast and readable fonts

## 🚀 Getting Started

1. Open `index.html` in a modern web browser
2. Click "START GAME" to begin
3. Select a level from the level select screen
4. Use WASD or arrow keys to move
5. Press Spacebar to place bombs
6. Collect coins and power-ups
7. Eliminate all enemies to complete the level

## 🎵 Audio Features

The game includes a custom sound system using Web Audio API:
- **Bomb Placement**: Low-frequency sawtooth wave
- **Explosions**: Descending square wave
- **Coin Collection**: Rising sine wave
- **Power-up Collection**: Triangle wave melody
- **Victory**: Ascending major scale
- **Game Over**: Descending square wave

## 🔧 Customization

The game is designed to be easily extensible:
- Add new enemy types in `objects.js`
- Create new power-ups by extending the PowerUp class
- Modify level generation in the `createLevelLayout()` method
- Add new sound effects in `sounds.js`

## 📱 Mobile Support

The game is responsive and works on mobile devices:
- Touch-friendly button sizes
- Responsive grid layouts
- Optimized canvas sizing
- Mobile-appropriate font sizes

## 🏆 Achievements

Complete all 30 levels to become the ultimate BombQuest champion! Each level offers unique challenges and strategic opportunities.

---

**BombQuest** - Where strategy meets action in the ultimate Bomberman adventure!