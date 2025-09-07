(function(){
  // Base design resolution used for authored level coordinates.
  const BASE_WIDTH = 1280;
  const BASE_HEIGHT = 720;

  window.LEVEL_BASE_SIZE = { width: BASE_WIDTH, height: BASE_HEIGHT };

  window.LEVELS = [
    {
      id: 1,
      name: 'Warm-up',
      shots: 3,
      platforms: [
        { x: 900, y: 600, w: 300, h: 20 }
      ],
      blocks: [
        { x: 850, y: 560, w: 50, h: 80, material: 'wood' },
        { x: 900, y: 560, w: 50, h: 80, material: 'wood' },
        { x: 950, y: 560, w: 50, h: 80, material: 'wood' },
        { x: 900, y: 500, w: 140, h: 30, material: 'glass' }
      ],
      enemies: [
        { x: 900, y: 470 }
      ]
    },
    {
      id: 2,
      name: 'Glass House',
      shots: 3,
      platforms: [
        { x: 900, y: 600, w: 320, h: 20 }
      ],
      blocks: [
        { x: 830, y: 560, w: 60, h: 120, material: 'wood' },
        { x: 970, y: 560, w: 60, h: 120, material: 'wood' },
        { x: 900, y: 500, w: 260, h: 30, material: 'glass' },
        { x: 900, y: 450, w: 260, h: 30, material: 'glass' },
        { x: 900, y: 400, w: 260, h: 30, material: 'glass' }
      ],
      enemies: [
        { x: 900, y: 355 },
        { x: 900, y: 525 }
      ]
    },
    {
      id: 3,
      name: 'Stone Fort',
      shots: 4,
      platforms: [
        { x: 980, y: 620, w: 360, h: 20 },
        { x: 1150, y: 520, w: 240, h: 20 }
      ],
      blocks: [
        { x: 900, y: 580, w: 60, h: 100, material: 'stone' },
        { x: 960, y: 580, w: 60, h: 100, material: 'stone' },
        { x: 1020, y: 580, w: 60, h: 100, material: 'stone' },
        { x: 930, y: 520, w: 180, h: 30, material: 'wood' },
        { x: 1150, y: 480, w: 220, h: 30, material: 'glass' },
        { x: 1150, y: 440, w: 60, h: 100, material: 'stone' }
      ],
      enemies: [
        { x: 930, y: 485 },
        { x: 1150, y: 400 },
        { x: 1020, y: 545 }
      ]
    }
  ];
})();

