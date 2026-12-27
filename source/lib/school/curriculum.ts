export type Lesson = { id:string; title:string; reading:string; minutes:number; aim:string };
export type Course = { id:string; number:string; title:string; subtitle:string; category:string; description:string; scripture:string; lessons:Lesson[] };
export const stages = [
  { name: "Principles", description: "Read closely. Establish the foundation." },
  { name: "Practice", description: "Work through the text in Scripture labs." },
  { name: "Proficiency", description: "Demonstrate understanding by examination." },
  { name: "Mastery", description: "Retain, explain, and defend what you know." },
];
export const courses:Course[] = [
  {
    "id": "first-principles",
    "number": "I",
    "title": "First Principles",
    "subtitle": "A sure foundation",
    "category": "Foundations",
    "scripture": "2 Timothy 3:14–17",
    "description": "Begin with the authority of Scripture, the gospel of grace, and the habits of a faithful student.",
    "lessons": [
      {
        "id": "the-word-of-god",
        "title": "The Word of God",
        "reading": "2 Timothy 3:14-17",
        "minutes": 270,
        "aim": "Identify what Scripture says about its source, its uses, and the preparation of the believer."
      },
      {
        "id": "salvation-by-grace",
        "title": "Salvation by Grace",
        "reading": "Ephesians 2:1-10",
        "minutes": 270,
        "aim": "Distinguish the basis of salvation from the good works that follow it."
      },
      {
        "id": "the-faithful-student",
        "title": "The Faithful Student",
        "reading": "Acts 17:10-12",
        "minutes": 240,
        "aim": "Practice a teachable spirit together with examination of a teaching by Scripture."
      }
    ]
  },
  {
    "id": "genesis",
    "number": "II",
    "title": "Genesis",
    "subtitle": "In the beginning",
    "category": "Old Testament",
    "scripture": "Genesis 1:1",
    "description": "Trace creation, the entrance of sin, and God's promise to Abram through close reading of the opening book.",
    "lessons": [
      {
        "id": "creation-and-order",
        "title": "Creation and Order",
        "reading": "Genesis 1:1-31",
        "minutes": 330,
        "aim": "Trace the order of the creation account and its account of mankind."
      },
      {
        "id": "the-fall",
        "title": "The Fall and the Promise",
        "reading": "Genesis 3:1-21",
        "minutes": 300,
        "aim": "Distinguish the temptation, the disobedience, and God's response."
      },
      {
        "id": "the-call-of-abram",
        "title": "The Call of Abram",
        "reading": "Genesis 12:1-9",
        "minutes": 330,
        "aim": "Identify the recipient and scope of the promises made to Abram."
      }
    ]
  },
  {
    "id": "john",
    "number": "III",
    "title": "The Gospel of John",
    "subtitle": "That ye might believe",
    "category": "New Testament",
    "scripture": "John 20:31",
    "description": "Study the identity of Christ, the new birth, and the stated purpose of John's Gospel.",
    "lessons": [
      {
        "id": "the-word-made-flesh",
        "title": "The Word Made Flesh",
        "reading": "John 1:1-18",
        "minutes": 270,
        "aim": "Identify what John's opening says about the Word and the incarnation."
      },
      {
        "id": "the-new-birth",
        "title": "Ye Must Be Born Again",
        "reading": "John 3:1-21",
        "minutes": 330,
        "aim": "Follow Jesus' conversation with Nicodemus and its movement toward belief in the Son."
      },
      {
        "id": "the-written-witness",
        "title": "The Written Witness",
        "reading": "John 20:24-31",
        "minutes": 300,
        "aim": "Connect Thomas's encounter and the book's stated purpose."
      }
    ]
  },
  {
    "id": "romans",
    "number": "IV",
    "title": "Romans",
    "subtitle": "The gospel of God",
    "category": "New Testament",
    "scripture": "Romans 1:16–17",
    "description": "Follow Paul's argument from the need of righteousness to justification and a transformed life.",
    "lessons": [
      {
        "id": "the-need-of-righteousness",
        "title": "The Need of Righteousness",
        "reading": "Romans 3:9-26",
        "minutes": 330,
        "aim": "Follow the passage from universal guilt to righteousness through faith."
      },
      {
        "id": "justified-by-faith",
        "title": "Justified by Faith",
        "reading": "Romans 4:1-8",
        "minutes": 360,
        "aim": "Distinguish wages and grace in Paul's example of Abraham."
      },
      {
        "id": "a-living-sacrifice",
        "title": "A Living Sacrifice",
        "reading": "Romans 12:1-8",
        "minutes": 300,
        "aim": "Connect practical service with the mercies of God."
      }
    ]
  },
  {
    "id": "rightly-dividing",
    "number": "V",
    "title": "Rightly Dividing",
    "subtitle": "Handle the word faithfully",
    "category": "Doctrine",
    "scripture": "2 Timothy 2:15",
    "description": "Learn to distinguish speaker, audience, setting, and application when comparing passages.",
    "lessons": [
      {
        "id": "context-and-audience",
        "title": "Context and Audience",
        "reading": "2 Timothy 2:14-19",
        "minutes": 300,
        "aim": "Read the command to study within Paul's instructions about words and truth."
      },
      {
        "id": "distinctions-in-scripture",
        "title": "Distinctions in Scripture",
        "reading": "1 Corinthians 10:23-33",
        "minutes": 360,
        "aim": "Identify the groups named in the text while preserving its practical argument."
      },
      {
        "id": "compare-scripture",
        "title": "Comparing Scripture",
        "reading": "Acts 17:1-4",
        "minutes": 330,
        "aim": "Build an argument from connected passages while distinguishing evidence from inference."
      }
    ]
  },
  {
    "id": "authorized-version",
    "number": "VI",
    "title": "Authorized Version Studies",
    "subtitle": "Know the Book you study",
    "category": "Foundations",
    "scripture": "Psalm 119:105",
    "description": "Practice precise reading, contextual word study, and careful use of references in the King James Bible.",
    "lessons": [
      {
        "id": "reading-precisely",
        "title": "Reading Precisely",
        "reading": "Psalm 119:97-105",
        "minutes": 240,
        "aim": "Develop habits of exact quotation and attention to the words of a passage."
      },
      {
        "id": "words-in-context",
        "title": "Words in Context",
        "reading": "2 Timothy 3:14-17",
        "minutes": 300,
        "aim": "Use sentence and paragraph context before drawing a conclusion about a word."
      },
      {
        "id": "a-traceable-argument",
        "title": "A Traceable Argument",
        "reading": "1 Peter 3:13-17",
        "minutes": 330,
        "aim": "Prepare a supported answer and distinguish Scripture, commentary, and your own reasoning."
      }
    ]
  }
];
export function findCourse(id:string){return courses.find(c=>c.id===id);}
export function findLesson(courseId:string,lessonId:string){return findCourse(courseId)?.lessons.find(l=>l.id===lessonId);}
export function lessonKey(courseId:string,lessonId:string){return `${courseId}/${lessonId}`;}
export const totalLessons=courses.reduce((n,c)=>n+c.lessons.length,0);
export function studyTime(minutes:number){const hours=Math.floor(minutes/60),rest=minutes%60;return `${hours} hr${rest?` ${rest} min`:""}`;}
