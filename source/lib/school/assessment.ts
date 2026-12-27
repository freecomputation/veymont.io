// Server assessment bank. Never import this module from a client component.
import {lessonChecks} from "./lesson-assessment";
export {assessmentVersion} from "./standards";
export type Question = { prompt: string; options: string[]; answer: number; reference: string };
const q = (prompt: string, options: string[], answer: number, reference: string): Question => ({prompt,options,answer,reference});
export const exams: Record<string, Question[]> = {
  "first-principles": [
    q("According to 2 Timothy 3:16, all scripture is given by what?", ["Inspiration of God","The consensus of teachers","Private experience"],0,"2 Timothy 3:16"),
    q("What makes Timothy wise unto salvation through faith in Christ?",["His ancestry","The holy scriptures","His office"],1,"2 Timothy 3:15"),
    q("Which term is NOT one of the four uses in 2 Timothy 3:16?",["Correction","Reproof","Speculation"],2,"2 Timothy 3:16"),
    q("Ephesians 2:8 describes salvation as by grace through what?",["Payment","Faith","An examination"],1,"Ephesians 2:8"),
    q("Why does Ephesians 2:9 exclude works as the basis of salvation?",["Lest any man should boast","Because conduct never matters","Because no one can work"],0,"Ephesians 2:9"),
    q("How frequently did the Bereans search the scriptures?",["Yearly","Only at Paul's request","Daily"],2,"Acts 17:11")
  ],
  genesis: [
    q("Who is the subject of the act of creation in Genesis 1:1?",["God","Adam","Abram"],0,"Genesis 1:1"),
    q("What description is given to everything God had made in Genesis 1:31?",["Incomplete","Very good","Without purpose"],1,"Genesis 1:31"),
    q("In whose image is man created?",["The serpent's","The beasts'","God's"],2,"Genesis 1:27"),
    q("Who denies the announced consequence of eating in Genesis 3:4?",["The serpent","The LORD","The narrator"],0,"Genesis 3:4"),
    q("What does the LORD God make for Adam and his wife in Genesis 3:21?",["Fig leaves","Coats of skins","A city"],1,"Genesis 3:21"),
    q("In Genesis 12:3, which families are included in the stated blessing in Abram?",["Only those already named","Only Abram's immediate family","All families of the earth"],2,"Genesis 12:3")
  ],
  john: [
    q("John 1:1 says the Word was with whom?",["Nicodemus","God","Pilate"],1,"John 1:1"),
    q("According to John 1:3, what was made by him?",["All things","Only the temple","Only the signs"],0,"John 1:3"),
    q("What is John's role in John 1:6–8?",["To be the Light","To replace the Word","To bear witness of the Light"],2,"John 1:6–8"),
    q("Who comes to Jesus by night in John 3?",["Nicodemus","Thomas","Lazarus"],0,"John 3:1–2"),
    q("John 3:16 connects belief in the Son with what?",["Political office","Everlasting life","Wealth"],1,"John 3:16"),
    q("What does John 20:30 say about other signs Jesus did?",["There were no others","Thomas recorded all of them","They are not written in this book"],2,"John 20:30")
  ],
  romans: [
    q("Romans 3:9 places which groups under sin?",["Jews and Gentiles","Gentiles only","Jews only"],0,"Romans 3:9"),
    q("Romans 3:24 describes justification as freely by God's what?",["Debt","Grace","Payment"],1,"Romans 3:24"),
    q("In Romans 3:24, redemption is in whom?",["Abraham","David","Christ Jesus"],2,"Romans 3:24"),
    q("What was counted unto Abraham for righteousness?",["His belief in God","His boasting","His wages"],0,"Romans 4:3"),
    q("Romans 12:1 asks believers to present their bodies as what?",["A public achievement","A living sacrifice","A ground for boasting"],1,"Romans 12:1"),
    q("What does Romans 12:3 warn against?",["All service","Every use of a gift","Thinking of oneself more highly than one ought"],2,"Romans 12:3")
  ],
  "rightly-dividing": [
    q("In 2 Timothy 2:15, the workman is to be approved unto whom?",["The largest audience","God","Himself"],1,"2 Timothy 2:15"),
    q("What warning surrounds the command to study?",["Avoid profane and vain babblings","Never compare passages","Never receive correction"],0,"2 Timothy 2:16"),
    q("Which group is explicitly named in 1 Corinthians 10:32?",["The Roman senate","The scribal council","The church of God"],2,"1 Corinthians 10:32"),
    q("In 1 Corinthians 10:31, all is to be done to whose glory?",["God's","Paul's","The student's"],0,"1 Corinthians 10:31"),
    q("What claim does Paul establish from Scripture in Acts 17:3?",["That suffering has no place","That Christ must suffer and rise again","That Scripture cannot be examined"],1,"Acts 17:3"),
    q("What should a careful argument do with its own inference?",["Print it as an exact biblical quote","Hide it from review","Distinguish it from the cited text"],2,"Comparing Scripture: Expose the inference")
  ],
  "authorized-version": [
    q("Psalm 119:105 describes God's word as a lamp unto what?",["My feet","The palace","The altar"],0,"Psalm 119:105"),
    q("Which pronouns ordinarily address a singular person in KJV usage?",["Ye and you","Thou and thee","They and them"],1,"Reading Precisely: Attend to older English"),
    q("Which label belongs on a restatement in your own words?",["Exact quotation","New Scripture","Paraphrase"],2,"Reading Precisely: Read the words that are there"),
    q("Which is the proper first context for a word study?",["Its sentence and passage","An unrelated occurrence","A modern guess"],0,"Words in Context: Read the sentence first"),
    q("What is the relationship of reference notes to the KJV text?",["They are additional verses","They are study helps to be examined","They replace the passage"],1,"Words in Context: Use helps as helps"),
    q("What accompanies giving an answer in 1 Peter 3:15?",["Self-praise","Contempt","Meekness and fear"],2,"1 Peter 3:15")
  ]
};
for (const [courseId, lessons] of Object.entries(lessonChecks)) exams[courseId].push(...Object.values(lessons).flatMap(bank=>bank.slice(0,2)));

export function grade(questions: Question[], answers: unknown) {
  if (!Array.isArray(answers) || answers.length !== questions.length || answers.some((a,i)=>!Number.isInteger(a)||a<0||a>=questions[i].options.length)) throw new Error("Answer every question before submitting.");
  const feedback=questions.map((q,i)=>({correct:answers[i]===q.answer,answer:q.options[q.answer],reference:q.reference}));
  const correct=feedback.filter(f=>f.correct).length;
  return {correct,total:questions.length,score:Math.round(correct/questions.length*100),passed:correct/questions.length>=0.8,feedback};
}
