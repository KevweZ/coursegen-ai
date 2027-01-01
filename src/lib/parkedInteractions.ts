/** Parked like Game Modes were — hide author-facing picks. Scenario is selectable again. */
export const PARKED_INTERACTION_TYPES = [] as const;

export function stripParkedInteractionTypes(ids: string[] | undefined | null): string[] {
  const parked = new Set<string>(PARKED_INTERACTION_TYPES);
  return (ids || []).filter(t => !parked.has(t));
}
