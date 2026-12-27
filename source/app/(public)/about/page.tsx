import Link from "next/link";
export const metadata = { title: "About the school" };

export default function About() {
  return <article className="school-shell school-prose">
    <h1>About Veymont</h1>
    <p>Veymont is a free school for the study of Scripture. Begin with a passage, read it in context and keep a record of your questions.</p>
    <p>The school uses the King James Bible as a common text. Our courses consider how Christians from different traditions have read the same passages. Follow each argument back to its sources and weigh the evidence for yourself.</p>
    <h2>Where to begin</h2>
    <p><a href="/courses">Follow the courses</a> and save your work in <a href="/notebook">My Notebook</a>. No account is needed.</p>
    <h2 id="sources">Sources and study records</h2>
    <p>Read the <a href="/standards">source and review standards</a> or consult the <Link href="/library?catalogue=1">historical catalogue</Link>.</p>
    <p>Returning students can still open the <Link href="/study?archive=1">course archive</Link> and <a href="/sign-in">sign in</a> to review their previous work.</p>
  </article>;
}
