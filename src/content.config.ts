import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    lang: z.enum(['en', 'fr', 'pt-pt']),
    tags: z.array(z.string()).default([]),
    // Même clé pour les versions d'un même article dans chaque langue
    translationKey: z.string(),
  }),
});

export const collections = { posts };
