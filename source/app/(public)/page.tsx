const library = "/library";
export const metadata = { title: { absolute: "Veymont | A free school of Scripture" } };

export default function Home() {
  return <article className="school-shell school-prose">
    <h1>Veymont</h1>
    <p>A free school for the study of Scripture.</p>
    <p>Start with the <a href="/courses">first course</a> or open the <a href="/bible">Bible</a>. Save your work in <a href="/notebook">My Notebook</a> without signing up.</p>
    <p><a href={library}>Browse the library</a> or <a href="/research">search the collections</a>.</p>
  </article>;
}
