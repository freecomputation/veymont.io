export const assessmentVersion = "advanced-opening-studies-2";
export const lessonAssessmentVersion = "advanced-lesson-checks-2";
export const paperAuditVersion = "kjv-research-audit-1";
export const milestones = [
  { id: "foundations", title: "Foundations of Biblical Study", courseIds: ["first-principles", "rightly-dividing", "authorized-version"], minimumWords: 1800, suggestedWords: "1,800–3,000", question: "How can a specific disputed interpretation be evaluated from the KJV using context, audience, precise wording, and comparison?", description: "After the three foundations subjects, submit one sustained textual argument. Use your context records, word study, and evidence dossiers to defend a bounded thesis, examine a serious alternative, and state what the evidence does not establish." },
  { id: "synthesis", title: "Scripture and Doctrinal Synthesis", courseIds: ["genesis", "john", "romans"], minimumWords: 2500, suggestedWords: "2,500–4,000", question: "How do selected passages in Genesis, John, and Romans develop a defined claim about the human need and God's provision in Christ?", description: "After the three biblical studies, submit one synthesis paper. Preserve each passage's setting and argument, explain the canonical connections, address the strongest objection, and distinguish explicit statements from your inferences." },
] as const;
export function findMilestone(id: string) { return milestones.find(m => m.id === id); }
export const manuscriptHeadings = ["Thesis", "Method", "Textual evidence", "Counterargument", "Response", "Limits", "Conclusion"];
export const paperRubric = [
  { key: "text", title: "Text and context", maximum: 30, description: "The argument reads the KJV passages accurately, preserves their audiences and setting, and accounts for complicating evidence." },
  { key: "reasoning", title: "Reasoning", maximum: 25, description: "The thesis is bounded; each inferential step is stated and supported without circularity or unwarranted certainty." },
  { key: "objection", title: "Counterargument and response", maximum: 20, description: "A substantial alternative is represented fairly and answered from evidence, with unresolved limits acknowledged." },
  { key: "sources", title: "Source integrity", maximum: 15, description: "Quotations and references are traceable; commentary and the author's interpretation are clearly distinguished from Scripture." },
  { key: "conduct", title: "Scholarly conduct", maximum: 10, description: "The work contains no personal attacks, deceptive claims, malicious instructions, or inappropriate disclosure of personal information." },
] as const;
