// ─────────────────────────────────────────────────────────────
// СТАТТІ ДЛЯ СТОРІНКИ LEARN. Пишіть сюди свої тексти.
//
// Щоб додати нову статтю, скопіюйте блок { ... } (разом з комою) і змініть:
//   slug      назва для адреси: латиниця, малими літерами, дефіси замість пробілів
//   title     заголовок
//   summary   короткий опис (1–2 речення) для картки
//   image     обкладинка: поклади файл у public/images/learn/ і вкажи шлях
//   sections  список розділів; в кожному:
//               heading     підзаголовок (необов'язково)
//               paragraphs  список абзаців, кожен у лапках через кому
//               image       картинка розділу (необов'язково)
//   link      кнопка в кінці статті (необов'язково), наприклад
//             { to: '/value-study', label: 'Try Value Study' }
// ─────────────────────────────────────────────────────────────

export const ARTICLES = [
  {
    slug: 'why-practice-simple-shapes',
    title: 'Why practise simple geometric shapes?',
    summary: 'Write a short teaser here.',
    image: '/images/learn/simple-shapes.jpg',
    sections: [
      {
        heading: 'Section heading',
        paragraphs: ['First paragraph goes here.', 'Second paragraph goes here.'],
      },
    ],
    link: { to: '/explore', label: 'Explore models' },
  },
  {
    slug: 'why-value-studies-matter',
    title: 'Why are value studies useful?',
    summary: 'Write a short teaser here.',
    image: '/images/learn/value-studies.jpg',
    sections: [
      {
        heading: 'Section heading',
        paragraphs: ['First paragraph goes here.'],
      },
    ],
    link: { to: '/value-study', label: 'Try Value Study' },
  },
]