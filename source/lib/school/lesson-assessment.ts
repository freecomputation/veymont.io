// Answer keys stay on the server; the API returns prompts and choices only.
import type { Question } from './assessment';
const q=(prompt:string,options:string[],answer:number,reference:string):Question=>({prompt,options,answer,reference});
export const lessonChecks:Record<string,Record<string,Question[]>>={
'first-principles':{
 'the-word-of-god':[
 q('How does 2 Timothy 3:14–17 connect Timothy’s earlier learning with his present ministry?',['It replaces earlier Scripture with personal authority','It joins continuing in learned truth to Scripture’s saving and equipping purpose','It limits Scripture to childhood instruction'],1,'2 Timothy 3:14–17'),
 q('Which conclusion preserves both verses 15 and 16?',['The holy scriptures make wise unto salvation through faith in Christ, and all scripture is profitable','Correct information alone saves without faith in Christ','Only the passages about salvation are profitable'],0,'2 Timothy 3:15–16'),
 q('What does the purpose clause in verse 17 require us to include?',['A guarantee that every interpretation is correct','Freedom from the need for instruction','The furnishing of the man of God unto all good works'],2,'2 Timothy 3:17'),
 q('Which use of reproof respects the authority described here?',['Treating my criticism as inspired','Testing a claim against Scripture while distinguishing my explanation from its wording','Rejecting every correction from another reader'],1,'2 Timothy 3:16–17'),
 q('What must a claim about this passage establish first?',['That its conclusion follows from the passage in context','That its author is famous','That its vocabulary sounds theological'],0,'2 Timothy 3:14–17')],
 'salvation-by-grace':[
 q('What is the relationship of good works to salvation in Ephesians 2:8–10?',['They purchase the gift','They are excluded from Christian life','They follow as the purpose of being created in Christ Jesus'],2,'Ephesians 2:8–10'),
 q('Why should the reader include verses 1–7 in studying verses 8–10?',['They describe the former condition and God’s action in mercy and love','They cancel the distinction between grace and works','They identify academic ability as the cause of salvation'],0,'Ephesians 2:1–10'),
 q('Which comparison preserves what Romans 4:2–5 actually argues?',['Wages and grace mean the same thing','Believing on him that justifieth the ungodly is distinguished from working for a debt','Abraham earned a ground of boasting before God'],1,'Romans 4:2–5'),
 q('What must a comparison with James do?',['Remove James from the discussion','Assume identical questions merely because both use “works”','Examine James’s stated question about a claimed faith without works'],2,'James 2:14–18'),
 q('Which limit is appropriate when explaining the gift in Ephesians 2?',['The passage permits boasting if works are impressive','Do not make an English phrase settle a grammatical dispute beyond the evidence offered','Conduct is irrelevant because salvation is gracious'],1,'Ephesians 2:8–10')],
 'the-faithful-student':[
 q('Which two actions distinguish the Bereans in Acts 17:11?',['Receiving readily and searching the Scriptures daily','Refusing to listen and trusting reputation','Requiring a sign and refusing written evidence'],0,'Acts 17:10–12'),
 q('How does Acts 17:11 relate the message heard to the Scriptures searched?',['The message becomes its own proof','The search asks whether those things were so','The search is unnecessary once the speaker is respected'],1,'Acts 17:11'),
 q('What does 2 Timothy 2:15 connect with rightly dividing?',['Popularity and effortless agreement','Private certainty without examination','Diligent work approved unto God, without shame'],2,'2 Timothy 2:15'),
 q('Which method best follows the example without adding a claim to Acts?',['Identify the claim, examine relevant Scripture, and record what the evidence supports','Assume Acts lists every passage the Bereans consulted','Assume every hearer reached the same conclusion'],0,'Acts 17:10–12'),
 q('How should uncertainty be handled in a study record?',['Hidden so the conclusion sounds decisive','Named alongside the evidence still needed','Treated as proof that the Scripture is unclear in every respect'],1,'Acts 17:11')]
},
genesis:{
 'creation-and-order':[
 q('Which observation is directly supported by Genesis 1:1?',['It explains every mechanism of creation','God is the subject of the act of creation','It identifies a human observer of creation'],1,'Genesis 1:1'),
 q('Which statement correctly handles the repeated evaluations in Genesis 1?',['Every day has an identical evaluation formula','The second day contains the words “it was good”','The evaluations recur, but the second day lacks that formula'],2,'Genesis 1:6–13'),
 q('What does Genesis 1:26–28 explicitly connect with humanity?',['God’s image, male and female, blessing, and dominion','A named civil government','A command to build a temple'],0,'Genesis 1:26–28'),
 q('How should Genesis 2:1–3 affect the boundary of a study of the creation account?',['It has no bearing because the chapter number changes','It completes the sequence with God’s rest and the seventh day','It says God abandoned his creation'],1,'Genesis 2:1–3'),
 q('What distinguishes observation from inference in a creation paper?',['A traditional label is automatically a quotation','All inference is prohibited','The writer identifies what the text states and separately argues any proposed explanation'],2,'Genesis 1:1–5')],
 'the-fall':[
 q('What comparison should precede judging the woman’s statement in Genesis 3?',['Compare it with the command actually recorded in Genesis 2','Assume every difference proves her motive','Replace both speeches with a familiar summary'],0,'Genesis 2:16–17'),
 q('What does the serpent directly deny?',['That a garden exists','The stated consequence of death','That the woman can speak'],1,'Genesis 3:1–5'),
 q('How does the narrative distinguish the command from its violation?',['It never records the act of eating','It presents eating as commanded','It records taking and eating after the command had prohibited it'],2,'Genesis 3:6'),
 q('Which claim stays within Genesis 3:21?',['God made coats of skins and clothed them','The verse names the animal as a lamb','The verse explicitly describes a sacrificial altar'],0,'Genesis 3:21'),
 q('How should Genesis 3:15 be used in a larger doctrinal argument?',['Present every later theological term as wording in the verse','Quote its actual terms, then argue any connection to later passages separately','Ignore the speaker and addressee'],1,'Genesis 3:14–15')],
 'the-call-of-abram':[
 q('How does Genesis 12:1–4 relate command, promise, and response?',['Abram purchases the promise by payment','The passage records only a promise with no response','The LORD commands and promises; Abram departs as spoken'],2,'Genesis 12:1–4'),
 q('Which distinction helps a precise account of Genesis 12 and 15?',['The call and departure are not identical narrative events to the later covenant scene','Both chapters are one speech with no intervening events','Genesis 15 never mentions believing'],0,'Genesis 12:1–4'),
 q('What does Genesis 15:6 explicitly say was counted for righteousness?',['Abram’s military strength','His believing in the LORD','His possession of the whole land'],1,'Genesis 15:6'),
 q('What contextual care is required with Genesis 12:3?',['Turn every promise into an identical promise to every individual','Omit the final clause','Identify the promise to Abram and its stated reach to all families of the earth'],2,'Genesis 12:1–3'),
 q('Why compare Romans 4 with Genesis 15 rather than merely attach a reference?',['To examine how Paul uses the statement about believing and righteousness','To replace Genesis’s actual wording','To prove that narrative sequence is irrelevant'],0,'Romans 4:1–5')]
},
john:{
 'the-word-made-flesh':[
 q('Which reading preserves the distinction and affirmation in John 1:1?',['The Word was with God, and the Word was God','The Word first began to exist in verse 14','The Word was only an impersonal written sentence'],0,'John 1:1–3'),
 q('Why does John 1:3 matter for the identity of the Word?',['It places the Word among things made','It states the universal scope of creation through him','It identifies John the Baptist as creator'],1,'John 1:1–3'),
 q('What distinction does John make about the witness sent from God?',['John is the Light itself','John replaces the Light','John bears witness of the Light and is not that Light'],2,'John 1:6–8'),
 q('What must an account of receiving him retain from verses 12–13?',['Believing on his name and birth of God, not merely ancestry or human will','Natural descent as the sufficient cause','A promise that academic study causes the new birth'],0,'John 1:12–13'),
 q('Which claim is explicit in John 1:14?',['The Word ceased to have any relation to God','The Word was made flesh and dwelt among us','The narrator gives a full biological mechanism'],1,'John 1:14')],
 'the-new-birth':[
 q('What does John state about Nicodemus’s visit?',['He came by night; the text here does not explicitly state his motive','He came secretly because the narrator says he was ashamed','He was already one of the twelve'],0,'John 3:1–2'),
 q('How does Nicodemus’s question reveal the need to clarify Jesus’s statement?',['He immediately gives a complete explanation','He asks about returning to the womb, while Jesus distinguishes flesh and Spirit','He asks only about Roman law'],1,'John 3:3–6'),
 q('How should a paper treat the meaning of “water” in John 3:5?',['Treat a preferred interpretation as a direct quotation','Avoid reading the surrounding sentences','State the interpretation, its contextual evidence, alternatives, and limits'],2,'John 3:3–8'),
 q('What contrast is explicit in John 3:6?',['That which is born of flesh and that which is born of the Spirit','Educated and uneducated birth','Jewish and Roman citizenship'],0,'John 3:6'),
 q('Why include verses 14–18 when studying this conversation?',['They say belief is unnecessary','They connect the lifted-up Son, believing, eternal life, and condemnation','They make Nicodemus the giver of eternal life'],1,'John 3:14–18')],
 'the-written-witness':[
 q('What limit does John 20:30 place on this written selection?',['It records every sign without exception','The book’s omissions make its stated purpose impossible','Many other signs are not written in this book'],2,'John 20:30–31'),
 q('What purpose does John expressly give for the written signs?',['Believing Jesus is the Christ, the Son of God, and having life through his name','Obtaining a complete inventory of every event','Eliminating every need to consider evidence'],0,'John 20:31'),
 q('Which statement about Thomas stays within John 20:27–28?',['The narrator explicitly says Thomas touched the wounds','Jesus invites him to touch, and Thomas answers “My Lord and my God”','Thomas refuses to answer Jesus'],1,'John 20:27–28'),
 q('What distinction should a study of witness preserve?',['Every reported reaction has equal explanatory value','A purpose statement cancels the preceding narrative','The narrated events, witnesses’ responses, and author’s purpose are related but distinct evidence'],2,'John 20:24–31'),
 q('What should an argument from John’s selection avoid?',['Claiming that an unrecorded event never occurred merely because it is absent here','Connecting selected signs to the stated purpose','Reading the immediate narrative before the conclusion'],0,'John 20:30–31')]
},
romans:{
 'the-need-of-righteousness':[
 q('What progression must a reading of Romans 1–3 consider?',['Only the sins of the people the reader dislikes','The argument moves through human guilt to the conclusion that all are under sin','The law acquits everyone who possesses it'],1,'Romans 3:9–20'),
 q('How does Romans 2:1 turn the argument toward the judging reader?',['Judging automatically proves innocence','Judgment is described as impossible','The judge condemns himself when doing the same things'],2,'Romans 2:1'),
 q('What does Romans 3:19 say the law’s speech accomplishes?',['Every mouth stopped and all the world guilty before God','An exemption from accountability for its hearers','Righteousness by boasting'],0,'Romans 3:19'),
 q('What function of the law is named in Romans 3:20?',['The law gives permission to sin','By the law is the knowledge of sin','The law makes faith unnecessary'],1,'Romans 3:20'),
 q('Why should Romans 3:21–26 be read after the indictment?',['To replace the earlier argument with an unrelated topic','To show only a moral example without redemption','To trace the transition to God’s righteousness and justification in Christ'],2,'Romans 3:21–26')],
 'justified-by-faith':[
 q('Which contrast structures Romans 4:4–5?',['Reward reckoned as debt to the worker, and faith counted for righteousness to the believer','Two equally described forms of earned wages','Faith counted as a financial purchase'],0,'Romans 4:4–5'),
 q('Why does Paul discuss the timing of Abraham’s circumcision?',['To deny Abraham ever received it','To distinguish the prior reckoning of righteousness from the later sign','To make the sign the cause of his earlier belief'],1,'Romans 4:9–12'),
 q('What should a comparison with James 2 include?',['Only the word “justified” in isolation','A claim that James never mentions Abraham','The question of claimed faith, its works, and the cited episode in each argument'],2,'James 2:14–24'),
 q('How does Romans 5:1 connect justification and peace?',['Being justified by faith, we have peace with God through our Lord Jesus Christ','Peace is earned by passing an examination','Peace makes the identity of Christ irrelevant'],0,'Romans 5:1'),
 q('What is a responsible limit in a synthesis paper?',['Assume one shared word proves identical usage in every context','Explain the meaning argued in each passage before claiming agreement or difference','Hide the strongest apparently difficult passage'],1,'Romans 4:1–8')],
 'a-living-sacrifice':[
 q('What force does “therefore” have at the opening of Romans 12?',['It introduces an unrelated list','It makes earlier doctrine dispensable','It connects the appeal to the preceding argument and God’s mercies'],2,'Romans 12:1–2'),
 q('What contrast shapes the command in Romans 12:2?',['Conformity to this world and transformation by the renewing of the mind','Physical work and intellectual superiority','Public ritual and private indifference'],0,'Romans 12:2'),
 q('How does verse 3 qualify the exercise of gifts that follows?',['Gifts justify self-exaltation','The reader should think soberly rather than more highly than he ought','Humility means refusing every service'],1,'Romans 12:3–8'),
 q('Which movement occurs within Romans 12?',['The chapter stops at individual thought','It excludes treatment of enemies','The appeal includes bodily service, gifts, love, and conduct toward others and enemies'],2,'Romans 12:1–21'),
 q('Which application follows the command’s direction without claiming it is a quotation?',['Name a concrete act of service or peace, and explain its connection to the command','Call a preferred personal routine a universal verse-level rule','Use grace as a reason to disregard conduct'],0,'Romans 12:9–21')]
},
'rightly-dividing':{
 'context-and-audience':[
 q('What must be identified before directly assigning a command to a modern reader?',['Only whether the wording feels relevant','Speaker, addressee, setting, and scope within the passage','The most popular modern use of the verse'],1,'2 Timothy 2:14–18'),
 q('What does the immediate context of 2 Timothy 2:15 warn against?',['Every attempt to study words carefully','Every form of instruction','Striving about words to no profit and profane and vain babblings'],2,'2 Timothy 2:14–18'),
 q('Why is Matthew 10:5–6 compared with Matthew 28:19?',['To examine distinct stated directions and their settings before harmonizing them','To declare one passage false','To ignore the identity of the speakers and recipients'],0,'Matthew 10:5–6'),
 q('What distinction prevents a false dilemma about an earlier command?',['If it is not addressed identically to me, it has no value','Its original obligation and its profitable instruction need not be identical','Every profitable passage imposes an identical obligation on every reader'],1,'2 Timothy 3:16–17'),
 q('What evidence should support a claimed change of scope?',['A chapter heading alone','The interpreter’s confidence','Actual differences in the command, audience, or setting, supported by references'],2,'Matthew 28:18–20')],
 'distinctions-in-scripture':[
 q('How should a dispensational classification be presented?',['As an argued way of organizing textual distinctions, with its evidence and limits','As a list explicitly enumerated in every cited verse','As a substitute for reading each passage'],0,'Ephesians 3:1–6'),
 q('What distinction does Ephesians 2:11–13 explicitly develop?',['Two descriptions of an unchanged situation','The Gentiles’ former condition and their being made nigh in Christ Jesus','A guarantee of equal civil citizenship in every country'],1,'Ephesians 2:11–13'),
 q('What does 1 Corinthians 10:32 actually name?',['Every category in a complete timeline','Only Jews and Gentiles','Jews, Gentiles, and the church of God'],2,'1 Corinthians 10:32'),
 q('Why does Romans 11 require careful attention to its own terms?',['Paul discusses Israel, election, unbelief, Gentiles, and warnings within one developing argument','It makes every distinction meaningless','It authorizes Gentile boasting'],0,'Romans 11:17–25'),
 q('What should be rejected as an unsupported use of classification?',['A clearly argued distinction between two audiences','A numerical scheme claimed to be the exact wording of a verse that does not list it','Reading a diagram back against each source passage'],1,'Ephesians 3:1–6')],
 'compare-scripture':[
 q('What is required for a meaningful cross-reference?',['One shared English word is sufficient','Its popularity in a study Bible is conclusive','A reasoned connection involving subject, claim, or explicit quotation in context'],2,'Acts 17:11'),
 q('Why compare Romans 4 and James 2 with their questions and examples intact?',['To test whether the apparent tension involves different arguments or senses, without suppressing either text','To avoid reading difficult evidence','To guarantee the answer before investigation'],0,'Romans 4:1–5'),
 q('What is an appropriate response to an apparent contradiction?',['Delete the weaker-looking statement','State both claims fairly, examine context, then argue a reconciliation with its limits','Treat all differences as identical by definition'],1,'James 2:14–24'),
 q('What should a comparison ledger distinguish?',['Only agreeing verses from disagreeing people','A writer’s preferred conclusion from everything else','What each text states, the proposed relationship, and what remains inferred'],2,'2 Timothy 2:15'),
 q('When does a cross-reference fail to prove a claim?',['When the connection depends on an assumption the writer has not established','When two passages are read in full context','When the writer explains the scope of the comparison'],0,'Acts 17:11')]
},
'authorized-version':{
 'reading-precisely':[
 q('What does the shift from “you” to “thee” in Luke 22:31–32 help a reader notice?',['A change from plural to singular address','A change from past to future tense','A change in the identity of the speaker'],0,'Luke 22:31–32'),
 q('Which contrast in John 3:7 deserves attention?',['Both pronouns must refer only to Nicodemus individually','“Thee” addresses one; “ye” is plural in the statement about birth','The verse has no change of pronoun'],1,'John 3:7'),
 q('Why should connective words such as “therefore” be recorded?',['They always begin a new unrelated subject','They settle every doctrinal question alone','They show a relationship the writer is making between statements'],2,'Romans 12:1'),
 q('What is the safest way to present a quotation in a paper?',['Verify its wording and declared verse range, and keep explanation outside the quotation','Silently modernize words and label it exact KJV','Join nonadjacent phrases as if they are one complete verse'],0,'2 Timothy 2:15'),
 q('What does precise reading require beyond identifying an old pronoun?',['Assume grammar alone supplies every doctrine','Follow the sentence, speaker, audience, and surrounding argument','Treat every singular and plural as interchangeable'],1,'Luke 22:31–32')],
 'words-in-context':[
 q('How does 1 Thessalonians 4:15 constrain “prevent”?',['It says living believers stop the resurrection','It speaks about forbidding speech','The sequence concerns whether the living precede those asleep'],2,'1 Thessalonians 4:15–17'),
 q('What evidence bears on “perfect” in 2 Timothy 3:17?',['The accompanying phrase about being throughly furnished unto all good works','An unrelated modern slogan','A claim that the student can no longer make an interpretive error'],0,'2 Timothy 3:16–17'),
 q('How should “conversation” be studied in 1 Peter 1:15?',['Assume it refers only to spoken dialogue','Examine the call to holiness and the conduct in view in the paragraph','Replace the entire sentence with a dictionary entry'],1,'1 Peter 1:13–16'),
 q('What error occurs when every occurrence is forced into one English gloss?',['The reader has necessarily achieved precision','The author’s context becomes more important','Different uses may be flattened despite their sentence-level evidence'],2,'1 Thessalonians 4:15–17'),
 q('How should an unverified claim about Greek or Hebrew be handled in this KJV study?',['Do not assert it as a fact; work from verified evidence and clearly state limits','Use it if it makes the argument sound advanced','Treat an uncited etymology as direct KJV wording'],0,'2 Timothy 2:15')],
 'a-traceable-argument':[
 q('Which thesis is most open to meaningful examination?',['An unlimited claim about everything the Bible teaches','A bounded claim tied to specified passages and an identifiable question','A declaration that its author cannot be wrong'],1,'Acts 17:11'),
 q('What must a textual-evidence section do beyond list references?',['Use the maximum number of citations regardless of relevance','Repeat the thesis without explanation','Explain how each passage bears on the claim in its context'],2,'2 Timothy 2:15'),
 q('What makes a counterargument useful?',['It presents a serious alternative fairly and engages its strongest relevant evidence','It invents a foolish opponent','It attacks an opponent’s character'],0,'2 Timothy 2:24–25'),
 q('What belongs in the limits section?',['A claim that every remaining question is settled','The scope established, outstanding questions, and conclusions not justified by the evidence','A denial that any interpretation needs scrutiny'],1,'Acts 17:11'),
 q('What does an approved mechanical quotation check establish?',['That the entire doctrine is infallible','That no substantive review is necessary','That declared evidence quotations match the checked KJV text; the argument still needs review'],2,'2 Timothy 2:15')]
}
};
