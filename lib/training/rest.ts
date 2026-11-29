/**
 * Rest between sets (docs/escopo.md 4.6): 2 min for compound lifts, 90 s for isolation.
 * The scope lists no rule for face pull, machine fly and hip abduction; they are treated as
 * isolation (90 s).
 */
export function restSeconds(isCompound: boolean): number {
  return isCompound ? 120 : 90;
}
