// Chaînes d'interface : une entrée par langue, aucune logique de menu partagée
export const languages = {
  en: 'English',
  fr: 'Français',
  'pt-pt': 'Português (Portugal)',
} as const;

export type Lang = keyof typeof languages;

export const ui = {
  en: {
    siteTitle: 'iT-REXpert — the IT dino',
    tagline: 'SysAdmin / DevOps. Notes, automation and field experience.',
    nav: [
      { label: 'Blog', path: '/posts/' },
      { label: 'Tags', path: '/tags/' },
      { label: 'About', path: '/about/' },
    ],
    search: { label: 'Search articles', placeholder: 'Title, tag, keyword…', clear: 'Clear', none: 'No article matches.', tags: 'Filter by tag', count: 'article(s)' },
    related: 'Related articles',
    published: 'Published on',
    readMore: 'Read more',
    footer: 'iT-REXpert',
  },
  fr: {
    siteTitle: "iT-REXpert — le dino de l'IT",
    tagline: "SysAdmin / DevOps. Notes, automatisation et retours d'expérience.",
    nav: [
      { label: 'Blog', path: '/posts/' },
      { label: 'Tags', path: '/tags/' },
      { label: 'À propos', path: '/about/' },
    ],
    search: { label: 'Rechercher un article', placeholder: 'Titre, tag, mot-clé…', clear: 'Effacer', none: 'Aucun article ne correspond.', tags: 'Filtrer par tag', count: 'article(s)' },
    related: 'Articles liés',
    published: 'Publié le',
    readMore: 'Lire la suite',
    footer: 'iT-REXpert',
  },
  'pt-pt': {
    siteTitle: 'iT-REXpert — o dinossauro da IT',
    tagline: 'SysAdmin / DevOps. Notas, automatização e experiência prática.',
    nav: [
      { label: 'Blogue', path: '/posts/' },
      { label: 'Etiquetas', path: '/tags/' },
      { label: 'Sobre', path: '/about/' },
    ],
    search: { label: 'Pesquisar artigos', placeholder: 'Título, tag, palavra-chave…', clear: 'Limpar', none: 'Nenhum artigo corresponde.', tags: 'Filtrar por tag', count: 'artigo(s)' },
    related: 'Artigos relacionados',
    published: 'Publicado em',
    readMore: 'Ler mais',
    footer: 'iT-REXpert',
  },
} as const;

/** Construit une URL dans la langue donnée (l'anglais est à la racine). */
export function urlFor(lang: Lang, path: string): string {
  return lang === 'en' ? path : `/${lang}${path}`;
}
