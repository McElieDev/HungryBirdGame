'use strict';

(function(){
  const { Engine, World, Bodies, Body, Composite, Events, Vector } = Matter;

  // Canvas and rendering state
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let dpr = Math.max(1, window.devicePixelRatio || 1);
  let width = 0, height = 0;

  // UI
  const scoreEl = document.getElementById('score');
  const shotsEl = document.getElementById('shots');
  const restartBtn = document.getElementById('restart');
  const nextBtn = document.getElementById('next');
  const messageEl = document.getElementById('message');
  const messageTextEl = document.getElementById('message-text');
  const messageButton = document.getElementById('message-button');

  // Audio
  const audio = new window.AudioManager();

  // Physics state
  let engine = Engine.create({ enableSleeping: true });
  let world = engine.world;
  world.gravity.y = 1.0;
  world.gravity.x = 0.0;

  // Game state
  const BASE = window.LEVEL_BASE_SIZE || { width: 1280, height: 720 };
  let scaleX = 1, scaleY = 1;
  let currentLevelIndex = 0;
  let score = 0;
  let enemiesRemaining = 0;
  let totalShots = 3;
  let bird = null;
  let birdRestCounter = 0;
  let shotActive = false;
  let particles = [];
  let clouds = [];

  // Slingshot config and drag state
  const sling = {
    anchorBase: { x: 220, y: BASE.height - 200 },
    anchor: { x: 220, y: 520 },
    leftPostOffset: { x: -18, y: -10 },
    rightPostOffset: { x: 18, y: -10 },
    maxStretch: 120,
    strength: 0.20, // velocity scaling
  };
  let dragging = false;
  let dragPos = { x: 0, y: 0 };

  // Materials
  const MATERIALS = {
    wood:  { density: 0.0007, friction: 0.7, restitution: 0.12, durability: 55,  threshold: 3.2, color: '#c88b3a' },
    stone: { density: 0.0012, friction: 0.9, restitution: 0.05, durability: 95,  threshold: 4.2, color: '#9a9a9a' },
    glass: { density: 0.00035, friction: 0.4, restitution: 0.02, durability: 28, threshold: 2.4, color: '#9ad6ff' },
  };

  const COLORS = {
    ground: '#4aa354',
    dirt: '#8a6b3d',
    skyTop: '#9ad6ff',
    skyBottom: '#e6f7ff',
    band: '#633a1e',
  };

  // Utility
  function clamp(v, lo, hi){ return Math.max(lo, Math.min(hi, v)); }
  function lerp(a,b,t){ return a + (b-a)*t; }
  function rand(min, max){ return Math.random()*(max-min)+min; }
  function distance(a,b){ const dx=a.x-b.x, dy=a.y-b.y; return Math.hypot(dx,dy); }
  function toRad(deg){ return deg*Math.PI/180; }

  // Resize
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    width = w;
    height = h;
    scaleX = width / BASE.width;
    scaleY = height / BASE.height;
    sling.anchor.x = sling.anchorBase.x * scaleX;
    sling.anchor.y = sling.anchorBase.y * scaleY;
    setupClouds();
  }

  function setupClouds(){
    clouds = [];
    const num = 6;
    for (let i=0;i<num;i++){
      clouds.push({ x: rand(0, width), y: rand(40, height*0.35), s: rand(0.6, 1.2), spd: rand(0.15, 0.35) });
    }
  }

  // World helpers
  let groundBody, leftWall, rightWall;
  function createBounds(){
    if (groundBody) World.remove(world, [groundBody, leftWall, rightWall]);
    groundBody = Bodies.rectangle(width*0.5, height-30, width*1.2, 60, { isStatic: true, label: 'ground', friction: 0.9, restitution: 0.0 });
    leftWall = Bodies.rectangle(-80, height*0.5, 160, height*2, { isStatic: true, label: 'wall' });
    rightWall = Bodies.rectangle(width+80, height*0.5, 160, height*2, { isStatic: true, label: 'wall' });
    World.add(world, [groundBody, leftWall, rightWall]);
  }

  function makeBlock({ x, y, w, h, material='wood', angle=0 }){
    const m = MATERIALS[material] || MATERIALS.wood;
    const body = Bodies.rectangle(x, y, w, h, {
      density: m.density,
      friction: m.friction,
      restitution: m.restitution,
      angle: toRad(angle),
      label: 'block'
    });
    body.game = { type: 'block', material, hp: m.durability, maxHp: m.durability, threshold: m.threshold, squash: 0 };
    World.add(world, body);
    return body;
  }

  function makePlatform({ x, y, w, h }){
    const body = Bodies.rectangle(x, y, w, h, { isStatic: true, label: 'platform', friction: 0.9, restitution: 0.05 });
    World.add(world, body);
    return body;
  }

  function makeEnemy({ x, y }){
    const body = Bodies.circle(x, y, 22 * ((scaleX+scaleY)*0.5), {
      density: 0.0008,
      friction: 0.6,
      restitution: 0.2,
      label: 'enemy'
    });
    body.game = { type: 'enemy', hp: 35, maxHp: 35, threshold: 2.6, squash: 0, defeated: false };
    World.add(world, body);
    return body;
  }

  function makeBird(){
    if (bird) World.remove(world, bird);
    const r = 22 * ((scaleX+scaleY)*0.5);
    bird = Bodies.circle(sling.anchor.x, sling.anchor.y, r, {
      density: 0.0009,
      friction: 0.5,
      frictionAir: 0.01,
      restitution: 0.3,
      label: 'bird'
    });
    bird.game = { type: 'bird', launched: false, squash: 0 };
    Body.setStatic(bird, true);
    World.add(world, bird);
    dragging = false;
    dragPos.x = sling.anchor.x; dragPos.y = sling.anchor.y;
  }

  // Particles
  function spawnParticles(x, y, color, count){
    for (let i=0;i<count;i++){
      particles.push({
        x, y,
        vx: rand(-2.5, 2.5),
        vy: rand(-3.5, -0.5),
        life: rand(0.5, 1.0),
        r: rand(2, 4),
        color,
      });
    }
  }
  function updateParticles(dt){
    const g = 0.18;
    for (let i=particles.length-1;i>=0;i--){
      const p = particles[i];
      p.life -= dt;
      p.vy += g;
      p.x += p.vx;
      p.y += p.vy;
      if (p.life <= 0) particles.splice(i,1);
    }
  }
  function drawParticles(){
    for (const p of particles){
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Level management
  function clearDynamic(){
    const toRemove = [];
    Composite.allBodies(world).forEach(b => {
      if (!b.isStatic && b !== bird && b.label !== 'ground' && b.label !== 'wall') toRemove.push(b);
    });
    if (bird) toRemove.push(bird);
    World.remove(world, toRemove);
  }

  function loadLevel(index){
    currentLevelIndex = index % window.LEVELS.length;
    const level = window.LEVELS[currentLevelIndex];
    clearDynamic();
    createBounds();

    // Scale authored positions/sizes to current canvas
    const sx = scaleX; const sy = scaleY;

    // Platforms
    for (const p of level.platforms){
      makePlatform({ x: p.x*sx, y: p.y*sy, w: p.w*sx, h: p.h*sy });
    }

    // Blocks
    for (const b of level.blocks){
      makeBlock({ x: b.x*sx, y: b.y*sy, w: b.w*sx, h: b.h*sy, material: b.material, angle: b.angle || 0 });
    }

    // Enemies
    enemiesRemaining = 0;
    for (const e of level.enemies){
      makeEnemy({ x: e.x*sx, y: e.y*sy });
      enemiesRemaining++;
    }

    // Shots
    totalShots = level.shots || 3;
    updateShotsUI();

    // Bird
    makeBird();
    shotActive = false;
    birdRestCounter = 0;

    // Hide messages
    hideMessage();
    nextBtn.style.display = 'none';
  }

  function updateScoreUI(){ scoreEl.textContent = String(score); }
  function updateShotsUI(){ shotsEl.textContent = String(totalShots); }

  function showMessage(text, buttonText){
    messageTextEl.textContent = text;
    messageButton.textContent = buttonText || 'Play Again';
    messageEl.classList.remove('hidden');
  }
  function hideMessage(){ messageEl.classList.add('hidden'); }

  // Collision handling and damage
  function handleCollision(pair){
    const A = pair.bodyA, B = pair.bodyB;
    const relV = Vector.sub(A.velocity, B.velocity);
    const speed = Vector.magnitude(relV);
    const bodies = [A, B];
    for (const body of bodies){
      if (!body.game) continue;
      if (body.game.type === 'block'){
        const mat = MATERIALS[body.game.material] || MATERIALS.wood;
        const over = speed - mat.threshold;
        if (over > 0) {
          const damage = over * 12 * clamp((body.mass || 1)/4, 0.5, 3);
          body.game.hp -= damage;
          body.game.squash = Math.min(0.25, 0.05 + over*0.02);
          if (damage > 1.2) audio.play('hit');
          spawnParticles(body.position.x, body.position.y, mat.color, Math.min(4 + (damage|0), 10));
          if (body.game.hp <= 0) {
            World.remove(world, body);
            audio.play('break');
            spawnParticles(body.position.x, body.position.y, mat.color, 18);
          }
        }
      } else if (body.game.type === 'enemy' && !body.game.defeated){
        const over = speed - body.game.threshold;
        if (over > 0) {
          const damage = over * 15 * clamp((body.mass || 1)/3, 0.5, 3);
          body.game.hp -= damage;
          body.game.squash = Math.min(0.30, 0.06 + over*0.03);
          if (damage > 1.0) audio.play('hit');
          spawnParticles(body.position.x, body.position.y, '#7bd35c', Math.min(4 + (damage|0), 10));
          if (body.game.hp <= 0) {
            body.game.defeated = true;
            World.remove(world, body);
            score += 100;
            updateScoreUI();
            enemiesRemaining = Math.max(0, enemiesRemaining-1);
            audio.play('enemy');
            spawnParticles(body.position.x, body.position.y, '#7bd35c', 24);
          }
        }
      }
    }
  }

  Events.on(engine, 'collisionStart', function(ev){
    for (const pair of ev.pairs){ handleCollision(pair); }
  });

  // Input handling
  function getPointerPos(evt){
    const rect = canvas.getBoundingClientRect();
    return { x: (evt.clientX - rect.left), y: (evt.clientY - rect.top) };
  }

  function onPointerDown(evt){
    if (!bird || shotActive) return;
    const p = getPointerPos(evt);
    const dist = distance(p, sling.anchor);
    const withinBird = distance(p, bird.position) < 40 * ((scaleX+scaleY)*0.5) + 10;
    if (dist < sling.maxStretch*1.25 && withinBird){
      dragging = true;
      Body.setStatic(bird, true);
      Body.setPosition(bird, p);
      dragPos.x = p.x; dragPos.y = p.y;
    }
  }
  function onPointerMove(evt){
    if (!dragging || !bird) return;
    const p = getPointerPos(evt);
    const dir = { x: p.x - sling.anchor.x, y: p.y - sling.anchor.y };
    const len = Math.hypot(dir.x, dir.y) || 1;
    const m = Math.min(len, sling.maxStretch);
    dragPos.x = sling.anchor.x + dir.x/len * m;
    dragPos.y = sling.anchor.y + dir.y/len * m;
    Body.setPosition(bird, dragPos);
  }
  function onPointerUp(){
    if (!dragging || !bird) return;
    dragging = false;
    const dv = { x: sling.anchor.x - dragPos.x, y: sling.anchor.y - dragPos.y };
    const vel = { x: dv.x * sling.strength, y: dv.y * sling.strength };
    Body.setStatic(bird, false);
    Body.setVelocity(bird, vel);
    bird.game.launched = true;
    shotActive = true;
    totalShots = Math.max(0, totalShots-1);
    updateShotsUI();
    audio.play('launch');
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  // Trajectory preview
  function computeTrajectoryPoints(origin, velocity, steps){
    const pts = [];
    let pos = { x: origin.x, y: origin.y };
    let vel = { x: velocity.x, y: velocity.y };
    const g = world.gravity.y * 0.35; // tuned for preview
    for (let i=0;i<steps;i++){
      vel.y += g;
      pos.x += vel.x;
      pos.y += vel.y;
      pts.push({ x: pos.x, y: pos.y });
      if (pos.y > height - 40) break;
    }
    return pts;
  }

  // Game flow
  function maybePrepareNextShot(){
    if (!shotActive) return;
    // out of bounds
    const out = bird.position.x < -150 || bird.position.x > width+150 || bird.position.y > height + 150;
    const slow = (bird.speed || 0) < 0.25;
    if (out || slow){
      if (slow) birdRestCounter++; else birdRestCounter = 0;
      if (out || birdRestCounter > 90){
        World.remove(world, bird);
        bird = null;
        shotActive = false;
        if (enemiesRemaining <= 0){
          audio.play('win');
          showMessage('You win! All enemies cleared! 🎉', 'Next Level');
          nextBtn.style.display = 'inline-block';
        } else if (totalShots > 0){
          makeBird();
        } else {
          audio.play('lose');
          showMessage('Out of shots! Try again. 😵', 'Restart');
        }
      }
    }
  }

  // Drawing helpers
  function drawBackground(){
    // gradient sky is from CSS, but we draw distant hills and clouds
    // Hills
    ctx.fillStyle = '#d3f2ff';
    ctx.beginPath();
    ctx.ellipse(width*0.25, height*0.95, 380, 120, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(width*0.55, height*0.98, 420, 140, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(width*0.85, height*0.96, 380, 120, 0, 0, Math.PI*2);
    ctx.fill();

    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const c of clouds){
      c.x += c.spd; if (c.x - 80 > width) c.x = -80;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 44*c.s, 24*c.s, 0, 0, Math.PI*2);
      ctx.ellipse(c.x+24*c.s, c.y-6*c.s, 30*c.s, 18*c.s, 0, 0, Math.PI*2);
      ctx.ellipse(c.x-24*c.s, c.y-6*c.s, 30*c.s, 18*c.s, 0, 0, Math.PI*2);
      ctx.fill();
    }
  }

  function drawGround(){
    // Dirt layer
    ctx.fillStyle = COLORS.dirt;
    ctx.fillRect(0, height-40, width, 40);
    // Grass top
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, height-58, width, 20);
  }

  function drawSlingshot(){
    const base = sling.anchor;
    const left = { x: base.x + sling.leftPostOffset.x,  y: base.y + sling.leftPostOffset.y };
    const right = { x: base.x + sling.rightPostOffset.x, y: base.y + sling.rightPostOffset.y };

    // Back band (behind bird)
    ctx.strokeStyle = COLORS.band;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    if (dragging){
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(bird.position.x, bird.position.y);
      ctx.stroke();
    }

    // Posts
    ctx.fillStyle = '#9c6b3a';
    ctx.strokeStyle = '#6b421e';
    ctx.lineWidth = 3;
    for (const p of [left, right]){
      ctx.beginPath();
      ctx.roundRect(p.x-6, p.y-36, 12, 42, 4);
      ctx.fill();
      ctx.stroke();
    }

    // Front band (in front of bird)
    if (dragging){
      ctx.beginPath();
      ctx.moveTo(right.x, right.y);
      ctx.lineTo(bird.position.x+2, bird.position.y);
      ctx.stroke();
    }
  }

  function drawTrajectory(){
    if (!dragging || !bird) return;
    const dv = { x: sling.anchor.x - dragPos.x, y: sling.anchor.y - dragPos.y };
    const vel = { x: dv.x * sling.strength, y: dv.y * sling.strength };
    const pts = computeTrajectoryPoints({ x: bird.position.x, y: bird.position.y }, vel, 40);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (const p of pts){
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI*2);
      ctx.fill();
    }
  }

  function drawBodyAsRect(b, color){
    ctx.save();
    ctx.translate(b.position.x, b.position.y);
    ctx.rotate(b.angle);
    const w = b.bounds.max.x - b.bounds.min.x;
    const h = b.bounds.max.y - b.bounds.min.y;
    // Squash for feedback
    const squash = b.game ? b.game.squash || 0 : 0;
    const sx = 1 + squash*0.6;
    const sy = 1 - squash;
    ctx.scale(sx, sy);
    // Body
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-w*0.5, -h*0.5, w, h, 6);
    ctx.fill();
    ctx.stroke();

    // Simple texture lines for materials
    if (color === MATERIALS.wood.color){
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      for (let i=-w*0.5+8;i<w*0.5;i+=12){
        ctx.beginPath();
        ctx.moveTo(i, -h*0.5+6);
        ctx.lineTo(i+rand(-4,4), h*0.5-6);
        ctx.stroke();
      }
    } else if (color === MATERIALS.stone.color){
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let i=0;i<10;i++){
        ctx.beginPath();
        ctx.arc(rand(-w*0.4, w*0.4), rand(-h*0.4, h*0.4), rand(2,3), 0, Math.PI*2);
        ctx.fill();
      }
    } else if (color === MATERIALS.glass.color){
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.roundRect(-w*0.5+2, -h*0.5+2, w*0.4, h*0.3, 4);
      ctx.fill();
    }
    ctx.restore();
    if (b.game) b.game.squash = Math.max(0, b.game.squash - 0.03);
  }

  function drawEnemy(b){
    ctx.save();
    ctx.translate(b.position.x, b.position.y);
    const squash = b.game ? b.game.squash || 0 : 0;
    ctx.scale(1 + squash*0.6, 1 - squash);
    ctx.fillStyle = '#7bd35c';
    ctx.strokeStyle = '#3a7b2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22*((scaleX+scaleY)*0.5), 0, Math.PI*2);
    ctx.fill();
    ctx.stroke();
    // Eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-6, -4, 5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -4, 5, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(-6, -4, 2.5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -4, 2.5, 0, Math.PI*2); ctx.fill();
    ctx.restore();
    if (b.game) b.game.squash = Math.max(0, b.game.squash - 0.03);
  }

  function drawBird(){
    if (!bird) return;
    ctx.save();
    ctx.translate(bird.position.x, bird.position.y);
    const squash = bird.game ? bird.game.squash || 0 : 0;
    ctx.scale(1 + squash*0.6, 1 - squash);
    ctx.fillStyle = '#ff5d5d';
    ctx.strokeStyle = '#a43a3a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22*((scaleX+scaleY)*0.5), 0, Math.PI*2);
    ctx.fill();
    ctx.stroke();
    // Beak
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath();
    ctx.moveTo(10, 0); ctx.lineTo(22, 4); ctx.lineTo(10, 8); ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (bird.game) bird.game.squash = Math.max(0, bird.game.squash - 0.03);
  }

  function drawWorld(){
    const bodies = Composite.allBodies(world);
    for (const b of bodies){
      if (b.isStatic && (b.label === 'ground' || b.label === 'platform' || b.label === 'wall')){
        // Static rects
        if (b.label === 'platform'){
          ctx.save();
          ctx.translate(b.position.x, b.position.y);
          ctx.rotate(b.angle);
          const w = b.bounds.max.x - b.bounds.min.x;
          const h = b.bounds.max.y - b.bounds.min.y;
          ctx.fillStyle = '#8d6744';
          ctx.strokeStyle = '#6b421e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-w*0.5, -h*0.5, w, h, 6);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        continue;
      }
      if (b.label === 'block' && b.game){
        const mat = MATERIALS[b.game.material] || MATERIALS.wood;
        drawBodyAsRect(b, mat.color);
      } else if (b.label === 'enemy' && b.game){
        drawEnemy(b);
      }
    }
  }

  // Main loop
  let lastTime = performance.now();
  function frame(now){
    const dtMs = now - lastTime; lastTime = now;
    const dt = clamp(dtMs/1000, 0, 1/20);
    // Step physics
    Matter.Engine.update(engine, dtMs);

    // Clear
    ctx.clearRect(0,0,width,height);
    drawBackground();
    drawGround();
    drawSlingshot();
    drawTrajectory();
    drawWorld();
    drawBird();
    updateParticles(dt);
    drawParticles();

    // Check shot
    if (bird && bird.game && bird.game.launched){
      if (bird.speed > 6) bird.game.squash = 0.2;
    }
    maybePrepareNextShot();

    requestAnimationFrame(frame);
  }

  // UI handlers
  restartBtn.addEventListener('click', () => {
    score = 0; updateScoreUI();
    loadLevel(currentLevelIndex);
  });
  nextBtn.addEventListener('click', () => {
    score = 0; updateScoreUI();
    loadLevel((currentLevelIndex+1)%window.LEVELS.length);
  });
  messageButton.addEventListener('click', () => {
    if (enemiesRemaining <= 0){
      loadLevel((currentLevelIndex+1)%window.LEVELS.length);
    } else {
      loadLevel(currentLevelIndex);
    }
  });

  window.addEventListener('resize', () => {
    const prevIdx = currentLevelIndex;
    resize();
    loadLevel(prevIdx);
  });

  // Init
  function init(){
    resize();
    createBounds();
    updateScoreUI();
    loadLevel(0);
    requestAnimationFrame(frame);
  }

  init();
})();

