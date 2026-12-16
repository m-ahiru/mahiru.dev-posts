import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Jede .md-Datei in src/content/posts/ = ein Post = eine eigene URL.
// Der Dateiname wird zum Slug: soares.md -> /posts/soares
const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
    work: z.string().optional(),
    author: z.string().optional(),
    cover: z.string().optional(),
    coverAlt: z.string().optional(),
    draft: z.boolean().default(false),
    // true -> "unfinished"-Tag in der Übersicht und im Post
    unfinished: z.boolean().default(false),
    // true -> nur der Anfang ist frei lesbar, der Rest braucht das Passwort (POSTS_PASSWORD).
    // Wo die Sperre beginnt: <!-- locked --> im Text, sonst ab der zweiten ##-Überschrift.
    locked: z.boolean().default(false),
    // Musik zum Post (Datei unter public/audio/), z.B. "/audio/lied.mp3"
    music: z.string().optional(),
    // ab wo die Schleife nach dem ersten Durchlauf wieder anfängt: "1:23", "1:23.5" oder Sekunden (83)
    musicLoopStart: z.union([z.number(), z.string()]).optional(),
  }),
});

export const collections = { posts };
