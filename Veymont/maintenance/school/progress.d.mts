// Type information for the shared browser-school milestone codec.
interface Milestones {
  readonly pass: string;
  readonly done: number;
  union(other: Milestones): Milestones;
}
export function unpack(pass: string, table: readonly string[]): Milestones | null;

export type ResumePositions = {
  items: Record<string, { time:number; duration:number; updated:number; href:string }>;
  removed: Record<string, number>;
  clear: Partial<Record<'audio'|'film'|'all', number>>;
};
export function publicPosition(key: string, row: unknown): ResumePositions['items'][string] | true | null;
export function mergePositions(left?: ResumePositions, right?: ResumePositions): ResumePositions;
export function studentRecords(): { allowed(o:unknown):boolean; merge(a:unknown,b:unknown):Record<string,unknown> };
