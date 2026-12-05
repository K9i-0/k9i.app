import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { toPublishTime } from './lib/schedule';

// Frontmatter follows Zenn's, plus `date` (Zenn keeps that outside the file).
const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    emoji: z.string().optional(),
    topics: z.array(z.string()).default([]),
    published: z.boolean().default(false),
    // When the post goes public. A date without a time means 00:00 in Japan.
    date: z.coerce.date().transform(toPublishTime),
    updated: z.coerce.date().optional(),
    description: z.string().optional(),
  }),
});

export const collections = { blog };
