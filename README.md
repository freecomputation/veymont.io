# Veymont

[Free KJV Bible courses](https://veymont.io) · [Offline recovery guide](https://veymont.io/preserve) · [Download the independent school](https://veymont.io/preserve/Veymont.zip) · [Preservation license](LICENSE)

Veymont is a free online school for studying the King James Bible. Start with [My Study](https://veymont.io/my-study), [all 66 book courses](https://veymont.io/courses), [biblical languages](https://veymont.io/languages), the [Pastoral Seminary](https://veymont.io/seminary), the [School of New Testament Studies](https://veymont.io/new-testament) or the [Historical Research Institute](https://veymont.io/institute).

Anyone can reproduce the school. No recovery key, personal account, database, original server or domain is required. Save the public edition in more than one place. You can use the copy here if veymont.io ever disappears.

**Keep the name Veymont. Use the King James Version alone for Scripture. Keep every part free. Never seek or accept donations, profit, advertising income, payments or fundraising of any kind through Veymont.** Identify independent operators separately. Keep the [license](LICENSE) and credits with each copy and make the editable materials available under the same terms.

## Today’s study

Choose a reading plan, a time allowance, the intensity and a preferred course. The list uses your saved work on this browser. Completing a lesson updates the list. On the hosted site the Bible reader can also open Luther’s commentary beside [Galatians](https://veymont.io/bible/galatians/2#comment-16) where the source edition is available.

## Reproduce the school

[Open the recovery guide](Veymont/README.md) before setup. Get a copy with **Code → Download ZIP** or clone this repository. Open the inner `Veymont` folder, where you will find `preserve.mjs`. Use Node.js 22 or later. No package installation is required.

Check a fresh copy with `node preserve.mjs --verify`. Where permitted outside the UK, run the following commands in order. The first collects the matching KJV text while the source is still available. The last two work offline.

```sh
node collect.mjs --outside-uk
node preserve.mjs --restore --outside-uk
node start.mjs
```

For a **private US reading copy** where permitted, append `--us` to both the collection and restore commands. Collection then also saves 60 Gutenberg parts and 27 supplementary parts from Veymont. They contain the 593 complete editions with source records, plus 264 supplemental files including the historical transcriptions, The Treasury of David and the homiletical commentary. Save this material before losing access to the original servers. Run `node preserve.mjs --verify --us` to check all library parts. The [guide](Veymont/README.md) explains how to use a permitted local Bible source and where to find the source notices.

Store the exact school release with `bible-source` and any `book-parts` in two private locations. Test a fresh working copy offline. Open the address printed by `node start.mjs`. Try Genesis, Revelation, a map, an installed edition and a citation. Restore checks all 31,102 KJV verses. Full US restoration also checks each text, its source record, its opening and closing paragraphs and all supplements. A damaged file or a conflicting installation stops recovery.

Keep the reading server local. Never publish `.local`, Bible or library files collected for private use, accounts, credentials or student work. Read the rights and public hosting instructions before opening a school. Keep the original notices, identify the operator and share the editable materials under the same license.

## What travels with the school

The [independent curriculum](https://veymont.io/curriculum) covers Biblical Studies and Ministry, Biblical Exposition and Independent Biblical Research. The three nondegree diplomas require at least 90% on each open-book examination. Retakes are unlimited. Students can complete everything on their own and preview, download or print their earned diplomas from [their record](https://veymont.io/curriculum/awards). Each one-page PDF is personalized on the student’s device. All writing is optional. The [Scholars’ Reading Room](https://veymont.io/reading-room) hosts papers only after separate consent and editorial review. Personal records, accounts and submissions stay out of this public edition.

The independent school includes the editable curriculum for all 66 books, 1,189 chapter studies, 11 academic subjects with 176 lessons, examinations, guided study, seven debates with group guides, seminars, a pastoral writing desk with printing and downloads, a library catalogue, ten illustrated lectures, six silent films, 66 written sermons, transcripts and local progress. A [separate guide](Veymont/README.md) explains how to keep the courses, illustrations, indexes and credit lines together.

Online accounts, private notes, cloud sync, editorial queues, uploads, request-only volumes, specialist collections and external recordings are separate. The maintenance folder includes sync examples. Export personal writing and progress from My Notebook and keep them private.


## Curriculum and pastoral study

The [Living School](https://veymont.io/guided/plan#school) combines daily KJV readings with three paths through all 11 academic subjects. Choose one to four years and keep your previous work. The [Pastoral Seminary](https://veymont.io/seminary) includes six independent courses, 36 case studies, six exams, six research papers and six written practicums. No recording is required. Both programs run in the independent edition. The public archive excludes private writing and progress records.

The [School of Biblical Languages](https://veymont.io/languages) offers 12 lessons each in Biblical Hebrew, New Testament Greek and Biblical Aramaic. Each lesson pairs two KJV passages with marked source words and three questions. Each course has its own eight-question examination. Study any lesson in any order. Lesson marks and best scores appear in the study record. The independent copy keeps these marks in the browser.

The [student portal](https://veymont.io/my-study/portal) offers a daily assignment, seven upcoming study days, printable transcripts and links to review missed subjects. Save your pace or choose another plan at any time. The 34 open-book examinations draw on 2,908 distinct questions. Students can resume an unfinished paper or take a new one. Hosted diploma sync is optional on each device. The independent copy keeps records in the browser.

## School of Old Testament Studies

Choose any of the [39 books](https://veymont.io/old-testament). Each book has a seminar comparing passages. All 929 chapters have close readings and a reading check. The verse commentary follows its own publication schedule.

## School of New Testament Studies

Choose any of the 27 books or use the [five-year plan](https://veymont.io/new-testament/plan). Each week covers one chapter in three close readings, a lesson in right division and an examination. The 1,300 daily lessons cover all 7,957 KJV verses. The curriculum includes [Pauline studies](https://veymont.io/new-testament/pauline), 27 book seminars and paper assignments, and [14 doctrine seminars](https://veymont.io/new-testament/doctrine). The independent edition includes the editable lessons and supports local progress. Keep private notes and progress in a separate notebook backup.

## Verse commentary

The [Bible reader](https://veymont.io/bible) includes individual commentary on all 7,957 New Testament verses and all 693 verses of [Genesis 1–25](https://veymont.io/bible/genesis/25#comment-1). Open a book and choose a chapter marked with a gold diamond. The book symbol beside a verse opens its commentary. [Matthew 1:1](https://veymont.io/bible/matthew/1#comment-1) demonstrates the reading view. Each completed chapter is preserved as an editable file in [curriculum/exposition](Veymont/curriculum/exposition). Scripture, exposition and the reader’s own private notes are separate.

From Titus through Revelation, open **Further study** beneath a Veymont entry for a second reading. These 1,209 readings are preserved separately in [curriculum/further](Veymont/curriculum/further). Each verse counts once. Try [Revelation 22:21](https://veymont.io/bible/revelation/22#comment-21).

## Sermon archive

The [sermon library](https://veymont.io/watch/pulpit) now includes 2,160 historical sermons, 61 addresses, 1,527 expositions, three other historical items and four alternate printings. The 66 original written sermons remain part of the public edition. The hosted school also offers 82 recordings supplied by their publishers. To open historical books locally, install the corresponding source volumes as described in the recovery guide. Subject and doctrine labels are suggested search terms. Opening matches indicate a KJV quotation found in the opening paragraphs.

The [six volumes of The New Park Street Pulpit](https://veymont.io/bibliography/sets#park) include all 347 printed numbers, some issued jointly. The 338 entries consist of 333 sermons, two expositions, one collection of tracts and two events. This Classic Christian Library transcription includes some modernized wording. The reader identifies source discrepancies and links to the KJV separately.

[All sermons](https://veymont.io/watch/pulpit#find?kind=sermons) covers 2,308 historical, written and recorded sermons on the hosted site. You can link to filtered results and move between texts in a volume. The new editions include 16 Gutenberg collections and 17 numbered sequences from early Christian writers. The translated homilies retain historical quotations. KJV links and reference notes appear separately.

The [Historical Research Institute](https://veymont.io/institute) adds 82 studies across manuscripts, church history, the biblical atlas, primary documents and the history of the KJV. This copy includes all 23 credited historical illustrations, eight interactive maps with 48 stops and the research desk. Annotations and research papers stay on the reader’s device and travel with a full notebook backup. Paper previews, printing and text downloads include the cited sources and omit private annotations.

## Guest teaching

The hosted [Preachers and teachers collection](https://veymont.io/watch/teachers) now includes [Peter S. Ruckman](https://veymont.io/watch/teachers/peter-ruckman), [Gene Kim](https://veymont.io/watch/teachers/gene-kim), [Bryan Denlinger](https://veymont.io/watch/teachers/bryan-denlinger) and [Old School Bible Baptist](https://veymont.io/watch/teachers/old-school-bible-baptist). Nine selected recordings use the publishers’ own players. Third-party recordings stay with their publishers and are not copied into this independent edition.

Veymont provides sermons and other teachers’ materials for study. Inclusion does not mean that Veymont adopts every interpretation or opinion expressed. The King James Bible remains the school’s standard; examine every teaching in the light of Scripture. The independent edition includes this notice and a link to the online collection.

## Check and renew the archive

The [file checksums](SHA256SUMS) cover all 598 files in the Veymont folder. From the root of this repository, run `sha256sum -c SHA256SUMS` to verify them. This snapshot corresponds to hosted release 162 (source `fce88536ce47d357508a1c04df52df85e04d82b3`). The SHA-256 of the separately packaged Veymont.zip is `2f21a54d967d0852e0b210eb659dbcc6eadf50381d5181b3f5e6644e864de9ca`. Compare it with [the checksum](Veymont.zip.sha256) before extraction. The hosted school rebuilds its public ZIP on each release. This repository is a separately verified snapshot. When updating it, test setup and checks in an empty folder, inspect the contents for private or restricted materials, refresh the Veymont folder and both checksums together and leave the earlier commit history intact.

### Back up the Git history

Use Git on a private drive. The following example saves every advertised ref and its reachable history, then tests a clone from that file. Use a new folder and file name for each backup. Keep a copy away from GitHub.

```sh
git clone --mirror https://github.com/freecomputation/veymont.io.git veymont-mirror.git
git -C veymont-mirror.git fsck --full
git -C veymont-mirror.git bundle create ../Veymont.bundle --all
git -C veymont-mirror.git bundle verify ../Veymont.bundle
git clone Veymont.bundle rehearsal
git -C rehearsal fsck --full
cd rehearsal
sha256sum -c SHA256SUMS
node Veymont/preserve.mjs --verify
```

This bundle preserves Git history. Hosting settings, credentials, separately collected sources, GitHub issues and other services stay outside it. Retain the matching private reading archive alongside the bundle. Repeat the recovery check on each new release and periodically between releases.

## Historical files

The [older handoff](ARCHIVE-46.md), source/ and recovery/ preserve the earlier hosted release 46. Its encrypted files and original handoff instructions are for recovery of that historical system only. They are unnecessary for the independent school above. No private key is published here.
