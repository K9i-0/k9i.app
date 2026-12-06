import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { toPublishTime } from './lib/schedule';

// Frontmatter follows Zenn's, plus `date` (Zenn keeps that outside the file).
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z
    .object({
      title: z.string(),
      emoji: z.string().optional(),
      topics: z.array(z.string()).default([]),
      published: z.boolean().default(false),
      // The day the post goes public, and optionally the time on that day
      // ("HH:MM", Japan time; 00:00 when omitted).
      date: z.date(),
      time: z.string().optional(),
      updated: z.coerce.date().optional(),
      description: z.string().optional(),
    })
    // From here on `date` is the exact moment the post goes public.
    .transform(({ time, ...data }) => ({ ...data, date: toPublishTime(data.date, time) })),
});

export const collections = { blog };
