const home = "/";
export default function NotFound() {
  return <section className="prose wrap">
    <p className="eyebrow">Veymont</p>
    <h1>Page unavailable</h1>
    <p>Check the address or try searching the collections.</p>
    <a className="button" href={home}>Return to Veymont</a>
  </section>;
}
