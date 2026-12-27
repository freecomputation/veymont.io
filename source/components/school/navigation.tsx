import Image from "next/image";

const archive = "/study?archive=1";
const links = [
  ["/", "Home"],
  ["/courses", "Courses"],
  ["/bible", "Bible"],
  ["/library", "Library"],
  ["/watch", "Watch"],
  ["/desk-tools", "Study Desk"],
];

// These pages are served as plain documents outside of Next's client router.
export function SchoolNavigation({ path }: { path: string }) {
  const active = path.startsWith("/study") ? "/courses"
    : path.startsWith("/scripture") ? "/bible"
    : /^\/(library|collections|journal|lectures|museum)(\/|$)/.test(path) ? "/library"
    : /^\/(research|desk|search|dictionary|atlas|concordance|language|encyclopedia|cross-references|morphology)(\/|$)/.test(path) ? "/desk-tools"
    : path;
  return <header className="vm-head">
    <div className="vm-wrap">
      <a className="vm-brand" href={links[0][0]}>
        <Image src="/mark.svg" width={55} height={55} alt="" loading="eager" unoptimized />
        Veymont
      </a>
      <nav aria-label="School">
        {links.map(([href, title]) =>
          <a key={href} href={href} aria-current={active === href ? "page" : undefined}>{title}</a>
        )}
      </nav>
      <a className="vm-book" href="/notebook">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 3h14a1 1 0 0 1 1 1v17H6a2 2 0 0 1-2-2V5q0-2 1-2M5 18h15M8 3v15m8-15v9l-2-2-2 2V3" />
        </svg>
        My Notebook
      </a>
    </div>
  </header>;
}

export function SchoolFooter({ signedIn, canModerate }: { signedIn: boolean; canModerate: boolean }) {
  return <footer className="vm-foot">
    <div className="vm-wrap">
      <a href="/seminars">Seminars</a>
      <a href="/music">Study music</a>
      <a href="/questions">Questions of faith</a>
      <a href="/about">About the school</a>
      <a href="/help">Help</a>
      <a href="/standards">Sources</a>
      <a href="/privacy">Privacy</a>
      <a href={archive}>Course archive</a>
      {signedIn ? <a href="/my-account">My account</a> : <a href="/sign-in">Student sign in</a>}
      {canModerate && <a href="/administration">Administration</a>}
    </div>
  </footer>;
}
