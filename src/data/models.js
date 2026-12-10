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
  { id: 'primitives', name: 'Primitive Forms', description: '' },
  { id: 'compositions', name: 'Compositions', description: '' },
  { id: 'anatomy', name: 'Anatomy', description: '' },
  { id: 'heads', name: 'Heads', description: '' },
  { id: 'sculptures', name: 'Sculptures', description: '' },
  { id: 'naturmorts', name: 'Naturmorts', description: '' },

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

  // ---------------------------------------------------------------
  // ANATOMY <<<<<===========================
  {
    id: 'skull-stylised',
    name: 'Skull Stylised',
    category: 'anatomy',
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
    category: 'anatomy',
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
    category: 'anatomy',
    file: '/models/skeleton.glb',
    thumb: '/thumbs/human_skeleton.png',
    featured: 0,
    author: 'Ruslan Gadzhiev',
    authorUrl: 'https://sketchfab.com/ruslangadzhiev',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/LXLD',
  },
  {
    id: 'head-male',
    name: 'Male Head',
    category: 'anatomy',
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
    category: 'anatomy',
    file: '/models/stylized-anime-female-head.glb',
    thumb: '/thumbs/stylized-anime-female-head.png',
    featured: true,
    author: 'Rodesqa',
    authorUrl: 'https://sketchfab.com/rodesqa',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/oINoF',
  },
  {
    id: 'male-body',
    name: 'Male Body',
    category: 'anatomy',
    file: '/models/male_body.glb',
    thumb: '/thumbs/male_body.png',
    featured: false,
    author: 'Alexander Antipov',
    authorUrl: '',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/6zuQA',
  },
  {
    id: 'gaddi-torso',
    name: 'Gaddi Torso',
    category: 'anatomy',
    file: '/models/gaddi-torso.glb',
    thumb: '/thumbs/gaddi-torso.png',
    featured: false,
    author: 'RezaRokh',
    authorUrl: 'https://sketchfab.com/rezarokh',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/oqI8L',
  },
  {
    id: 'female-body-muscular-system',
    name: 'Female Muscular System',
    category: 'anatomy',
    file: '/models/female_body_muscular_system.glb',
    thumb: '/thumbs/female_body_muscular_system.png',
    featured: true,
    author: 'Ruslan Gadzhiev',
    authorUrl: '',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/MuQL',
  },


  // ---------------------------------------------------------------
  // HEADS <<<<<===========================
  // {
  //   id: 'head-male-2',
  //   name: 'Male Head',
  //   category: 'heads',
  //   file: '/models/male_head.glb',
  //   thumb: '/thumbs/male_head.png',
  //   featured: true,
  //   author: 'Alexander Antipov',
  //   authorUrl: '',
  //   license: 'CC BY 4.0',
  //   sourceUrl: 'https://skfb.ly/6uKGM',
  // },

  // ---------------------------------------------------------------
  // SCULPTURES <<<<<===========================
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
  {
    id: 'ceasar',
    name: 'Ceasar',
    category: 'sculptures',
    file: '/models/cesar_louvre.glb',
    thumb: '/thumbs/cesar_louvre.png',
    featured: false,
    author: 'Benjamin Bardou',
    authorUrl: '',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/ZZBB',
  },
  {
    id: 'bust-of-roza',
    name: 'Bust of Róża Loewenfeld',
    category: 'sculptures',
    file: '/models/bust_of_roza_loewenfeld.glb',
    thumb: '/thumbs/bust_of_roza_loewenfeld.png',
    featured: true,
    author: 'Małopolska’s Virtual Museums project',
    authorUrl: 'https://muzea.malopolska.pl/',
    license: 'CC0 Public Domain',
    sourceUrl: 'https://muzea.malopolska.pl/pl/lista-obiektow/192',
  },

  // ---------------------------------------------------------------
  // NATURMORTS <<<<<===========================
  {
    id: 'naturmort-basic-shapes',
    name: 'Simple Shapes Composition',
    category: 'naturmorts',
    file: '/models/naturmort-basic-shapes.glb',
    thumb: '/thumbs/naturmort-basic-shapes.png',
    featured: false,
    author: 'RitorDP',
    authorUrl: 'https://sketchfab.com/ritordp',
    license: 'CC BY 4.0',
    sourceUrl: 'https://skfb.ly/6Uo7t',
  },


]