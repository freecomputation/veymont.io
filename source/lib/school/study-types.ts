export type DeepStudy = {
  introduction: string;
  objectives: string[];
  readings: { reference: string; purpose: string }[];
  sections: { title: string; paragraphs: string[]; question: string }[];
  comparisons: { title: string; references: string[]; task: string }[];
  assignment: { title: string; words: string; task: string; criteria: string[] };
  review: { question: string; guidance: string }[];
};
