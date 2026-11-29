import Image from "next/image";
import { exerciseImage, IMAGE_HEIGHT, IMAGE_WIDTH } from "@/lib/training/images";
import { cn } from "@/lib/utils";

export function ExercisePhoto({
  slug,
  alt,
  index = 0,
  priority = false,
  className,
}: {
  slug: string;
  alt: string;
  index?: 0 | 1;
  priority?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={exerciseImage(slug, index)}
      alt={alt}
      width={IMAGE_WIDTH}
      height={IMAGE_HEIGHT}
      sizes="(max-width: 640px) 100vw, 480px"
      priority={priority}
      className={cn("h-auto w-full rounded-xl bg-muted", className)}
    />
  );
}
