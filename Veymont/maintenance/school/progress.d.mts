// Type information for the shared browser-school milestone codec.
interface Milestones {
  readonly pass: string;
  readonly done: number;
  union(other: Milestones): Milestones;
}
export function unpack(pass: string, table: readonly string[]): Milestones | null;
