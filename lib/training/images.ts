/** Photos live in public/exercises: <slug>-0.webp (start) and <slug>-1.webp (end position). */
export function exerciseImage(slug: string, index: 0 | 1 = 0): string {
  return `/exercises/${slug}-${index}.webp`;
}

export const IMAGE_WIDTH = 480;
export const IMAGE_HEIGHT = 320;
