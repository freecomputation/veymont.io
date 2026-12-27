import { InstitutionShell } from "@/components/institution/shell";

export const metadata = { title: "Privacy and account information" };

export default function Page() {
  return <InstitutionShell title="Privacy" intro="Where your study records are kept and who can see them.">
    <section>
      <h2>Studying without an account</h2>
      <p><a href="/notebook">My Notebook</a> keeps your notes and progress in this browser on this device. There is no automatic copy in a student account. Anyone using the same browser profile may be able to read your notes.</p>
      <p>Download a backup before you change devices or clear your browsing data. Keep the file somewhere private. Clearing site data or closing a private browsing session can erase the browser copy. Downloaded backups remain until you delete them.</p>
      <p>The chapter studies keep your writing in local browser storage. The school receives the lesson number and selected verse number when you record a study. When you check an answer in a seminar, the browser sends the lesson number and your selected option for marking. A first-party cookie remembers which lessons you have completed. Restoring a notebook sends the progress code so that the school can reopen those lessons. Your notebook text stays on your device.</p>
    </section>
    <section>
      <h2>Music and video</h2>
      <p>The study music and short reading films play from this site. Opening a guest sermon or a church webcast loads a player from SermonAudio. The provider receives connection details such as your internet address and may store player preferences. You can read lessons and browse the programme without loading a guest player.</p>
    </section>
    <section>
      <h2>Previous student accounts</h2>
      <p>Account records include a username, display name, password and recovery code hashes, and creation time. Session records include hashed session tokens, expiry times and, when available, a general browser label and sign-in time. Staff authenticator secrets are encrypted. Staff recovery codes are stored as hashes.</p>
      <p>Notes saved to the account desk, reading history, archived course progress, examinations and unreleased papers are tied to your account. Unsaved desk changes also have a recovery copy in this tab. Signing out clears that copy. Anyone with access to the unlocked browser may be able to read it.</p>
    </section>
    <section>
      <h2>Publication and review</h2>
      <p>Approved journal papers, their published revisions and author credits are public. Approved discussion posts are visible to the relevant signed-in readers. Published paper discussions may be public. Appointed reviewers can inspect submitted material after staff verification.</p>
      <p>Submission does not guarantee publication. The school retains review decisions, publication history and a public record of corrections.</p>
    </section>
    <section>
      <h2>Export and deletion</h2>
      <p><a href="/my-account/security">Account security</a> lets you export account data, change your password, sign out other devices and delete your account. Deletion removes account credentials, sessions, private desk entries, course progress, examinations, unreleased manuscripts and unapproved personal discussion contributions.</p>
      <p>Published papers, author credits and essential editorial history remain after deletion, without a link to an active account. Deletion cannot retract copies that others have downloaded or material retained by external providers. Infrastructure backups and operational logs may have separate retention periods.</p>
    </section>
    <section>
      <h2>Sources and service requests</h2>
      <p>The school uses country information from its hosting platform to apply territorial restrictions. Source providers such as Internet Archive and Project Gutenberg apply their own terms and privacy practices when you follow their links or play their media.</p>
      <p>The site and its hosting platform process requests to deliver pages, protect accounts and diagnose failures. Signing in requires session cookies.</p>
    </section>
    <p><a href="/help">Account and study help</a> · <a href="/standards">Sources and standards</a></p>
  </InstitutionShell>;
}
