// ─────────────────────────────────────────────────────────────
// КАТАЛОГ МОДЕЛЕЙ. Щоб додати модель, скопіюйте будь-який блок { ... }
// і змініть поля:
//   id         унікальна назва латиницею, без пробілів (потрапляє в адресу)
//   name       назва, яку бачить користувач
//   category   'primitives' або 'static' (або нова категорія з CATEGORIES)
//   primitive  'cube' | 'sphere' | 'cone' | 'cylinder' | 'torus'  (проста фігура)
//   file       шлях до .glb у public/models/  (модель з Blender; замість primitive)
//   thumb      картинка-прев'ю у public/thumbs/
//   featured   true = показувати на головній сторінці
//   author     ім'я автора (показується під моделлю)
//   authorUrl  посилання на автора (необов'язково)
//   license    ліцензія, наприклад 'CC BY 4.0' (необов'язково)
//   sourceUrl  посилання на оригінал моделі (необов'язково)
// ─────────────────────────────────────────────────────────────

export const CATEGORIES = [
  { id: 'primitives', name: 'Primitive Forms', description: 'The basic building blocks of every complex form' },
  { id: 'compositions', name: 'Compositions', description: 'Combinations of simple forms. Press Randomise for a new arrangement every time.' },
  { id: 'bones', name: 'Bones Anatomy', description: 'description' },
  { id: 'heads', name: 'Heads', description: 'Learn drawing any kind of face' },
  { id: 'bodies', name: 'Body Anatomy', description: 'description' },
  { id: 'sculptures', name: 'Sculptures', description: 'description' },
  { id: 'naturmorts', name: 'Naturmorts', description: 'description' },

]

export const MODELS = [
  { id: 'cube', name: 'Cube', category: 'primitives', primitive: 'cube', thumb: '/thumbs/cube.png', featured: true, author: 'ArtRef' },
  { id: 'sphere', name: 'Sphere', category: 'primitives', primitive: 'sphere', thumb: '/thumbs/sphere.png', featured: 0, author: 'ArtRef' },
  { id: 'cone', name: 'Cone', category: 'primitives', primitive: 'cone', thumb: '/thumbs/cone.png', author: 'ArtRef' },
  { id: 'cylinder', name: 'Cylinder', category: 'primitives', primitive: 'cylinder', thumb: '/thumbs/cylinder.png', author: 'ArtRef' },
  // { id: 'torus', name: 'Torus', category: 'primitives', primitive: 'torus', thumb: '/thumbs/torus.png', author: 'ArtRef' },

  { id: 'interlocking-boxes', name: 'Two Interlocking Boxes', category: 'compositions', composition: 'interlocking-boxes', thumb: '/thumbs/interlocking-boxes.png', author: 'ArtRef' },
  { id: 'box-and-cylinder', name: 'Interlocking Box and Cylinder', category: 'compositions', composition: 'box-and-cylinder', thumb: '/thumbs/box-and-cylinder-1.png', author: 'ArtRef' },
  { id: 'stacked-boxes', name: 'Stacked Boxes', category: 'compositions', composition: 'stacked-boxes', onFloor: true, thumb: '/thumbs/stacked-boxes.png', author: 'ArtRef' },
  // { id: 'irregular-stack', name: 'Irregularly Stacked Boxes', category: 'compositions', composition: 'irregular-stack', onFloor: true, thumb: '/thumbs/irregular-stack.png', author: 'ArtRef' },
  { id: 'boxes-on-floor', name: 'Boxes on the Floor', category: 'compositions', composition: 'boxes-on-floor', onFloor: true, thumb: '/thumbs/boxes-on-floor.png', author: 'ArtRef' },

  // BONES
  {
    id: 'skull-stylised',
    name: 'Skull Stylised',
    category: 'bones',
    file: '/models/skull-stylised.glb',
    thumb: '/thumbs/skull-stylised.png',
    featured: 0,
    author: 'Velicsek Artistic Anatomy',
    authorUrl: 'https://sketchfab.com/VAA',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/6ROZI',
  },
  {
    id: 'skull-realistic',
    name: 'Realistic Skull',
    category: 'bones',
    file: '/models/human_male_skull.glb',
    thumb: '/thumbs/human_male_skull.png',
    featured: true,
    author: 'Ruslan Gadzhiev',
    authorUrl: 'https://sketchfab.com/ruslangadzhiev',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/ZX97',
  },
  {
    id: 'skeleton-realistic',
    name: 'Human Skeleton',
    category: 'bones',
    file: '/models/skeleton.glb',
    thumb: '/thumbs/human_skeleton.png',
    featured: 0,
    author: 'Ruslan Gadzhiev',
    authorUrl: 'https://sketchfab.com/ruslangadzhiev',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/LXLD',
  },


  // HEADS
  {
    id: 'head-male',
    name: 'Male Head',
    category: 'heads',
    file: '/models/head-male.glb',
    thumb: '/thumbs/head-male.png',
    featured: true,
    author: 'hannibalhero8',
    authorUrl: 'https://sketchfab.com/hannibalhero8/models',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/oKyPu',
  },
  {
    id: 'stylized-anime-female-head',
    name: 'Stylized Female Head',
    category: 'heads',
    file: '/models/stylized-anime-female-head.glb',
    thumb: '/thumbs/stylized-anime-female-head.png',
    featured: true,
    author: 'Rodesqa',
    authorUrl: 'https://sketchfab.com/rodesqa',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/oINoF',
  },

  // BODIES

  // SCULPTURES
  {
    id: 'gaddi-torso',
    name: 'Gaddi Torso',
    category: 'sculptures',
    file: '/models/gaddi-torso.glb',
    thumb: '/thumbs/gaddi-torso.png',
    featured: true,
    author: 'RezaRokh',
    authorUrl: 'https://sketchfab.com/rezarokh',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/oqI8L',
  },
  {
    id: 'annibal-sculpt',
    name: 'Annibal',
    category: 'sculptures',
    file: '/models/annibal-louvre.glb',
    thumb: '/thumbs/annibal-sculpt.png',
    featured: 0,
    author: 'Benjamin Bardou',
    authorUrl: 'https://sketchfab.com/meryon',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/ZZvF',
  },

  // NATURMORTS
  {
    id: 'naturmort-basic-shapes',
    name: 'Simple Shapes Composition',
    category: 'naturmorts',
    file: '/models/naturmort-basic-shapes.glb',
    thumb: '/thumbs/naturmort-basic-shapes.png',
    featured: true,
    author: 'RitorDP',
    authorUrl: 'https://sketchfab.com/ritordp',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/6Uo7t',
  },

]