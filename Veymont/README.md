# Veymont

This independent edition preserves Veymont’s school, curriculum and study tools. Anyone may reproduce it under the included [license](LICENSE). Keep the name Veymont, use the King James Version alone for Scripture and make the school and its editable materials freely available. No monetary profit, advertising, donations, fundraising, fees or compensation. Keep third-party credits with the materials.

## My Study

Open /my-study and select Choose my study plan. Pick a reading track, a time allowance, a level of study, and a subject. The daily list uses the marks already kept by readings and examinations. The plan refreshes on the next local day. The current list and its settings are specific to this browser. Export your notebook separately to preserve your work.

## Verse commentary

In the [Bible](https://veymont.io/bible), a gold diamond marks each chapter with individual commentary. Open the small book beside a verse or choose Verse commentary at the top of the chapter. On a wide page the entry sits beside the KJV. On a phone it opens below the verse. Select a reference to check its context. The matching daily reading also includes the same entry. Commentary and personal notes are separate. The New Testament school lists the chapters available in this edition and counts only complete chapters.

For Galatians, the optional Martin Luther commentary uses the installed Project Gutenberg edition 1549, translated by Theodore Graebner. This historical work has its own paragraph references. A private copy of that book must be installed to read it alongside the KJV.

The editable entries are in curriculum/exposition by book and chapter. The first element of each verse row is the heading, followed by its paragraphs. The numbered KJV text stays in the separate Bible source.

## School of New Testament Studies

Open /new-testament to choose a book or verse. The optional plan at /new-testament/plan covers one chapter a week for 260 weeks. Each week pairs three close readings with a study in right division and a five-question examination. Four correct answers pass. Students can revisit any passage, prepare a paper for each of the 27 books and compare related passages in 14 doctrine seminars. The Pauline sequence starts at /new-testament/pauline. Papers and seminars include guidance for self-review.

## Keep a copy that works offline

The [public download](https://veymont.io/preserve) and the [Veymont folder on GitHub](https://github.com/freecomputation/veymont.io/tree/main/Veymont) carry the same school files for each mirrored release. Keep one complete release together. On a computer with Node.js 22 or later, open a terminal in the folder containing this guide. Check the ZIP checksum against an independent copy before running its scripts. On the GitHub copy, check SHA256SUMS from the repository root. An internal checksum detects damage but cannot authenticate a replacement archive.

### 1. Check the files and collect the sources

Run `node preserve.mjs --verify`. It checks each file listed in preservation.json including the curriculum, static assets, tools and maintenance examples. Preserve the original ZIP as well as the working files. Use a fresh folder when updating to a different release.

Where permitted **outside the United Kingdom**, choose one of the following commands while online. The location flags confirm that the conditions in the rights notes and the private US library instructions below apply to you.

| What to save | Command |
| --- | --- |
| School with the KJV | `node collect.mjs --outside-uk` |
| School with the KJV, all books and supplements for authorized private US use | `node collect.mjs --outside-uk --us` |

These commands save the matching 66 books in `bible-source`, with attribution. To use authorized local Bible files, append `--source "/path/to/Bible-kjv"`. With `--us`, collection also downloads the 87 parts listed in book-manifest.json to `book-parts`. They cover 593 Gutenberg editions, 593 source records and 264 supplements. No requests for fresh titles are made. Repeat a stopped download to check existing parts and fill gaps. If bytes have changed, set the damaged copy aside and retrieve the matching release from a different backup. Never edit the checksums to suppress an error.

Keep this folder with the source notices and a compatible Node.js installer on two separate private drives, preferably in different places. Avoid mixing releases. Check the copies after each move. A clean school ZIP alone still needs a permitted KJV source for setup. Personal notebooks, passwords, sign-in, editorial activity and uploaded work are outside this archive. Export your private notebook separately from My Notebook.

### 2. Rehearse in a fresh folder with the network disconnected

Work on a copy of the saved folder. Allow at least 3 GB of spare space for the full library. Close the reading server first. Pick the same location and library options you used above.

| What to restore | Command |
| --- | --- |
| KJV school outside the UK | `node preserve.mjs --restore --outside-uk` |
| School and private US reading collection | `node preserve.mjs --restore --outside-uk --us` |

Both commands read `bible-source` by default. Append `--source "/path/to/Bible-kjv"` to read a different saved folder. They never fetch missing material. They check every KJV book, prepare the lessons in a temporary directory and run the school checks. The US command also verifies the texts and source records, restores the supplements and checks the first and last paragraphs of every installed edition. Existing files that match are kept. A conflict stops the restore. Work from a new copy and keep your original folder intact.

Run `node start.mjs`. Open the printed address and try Genesis 1, Revelation 22, an Institute map and an installed book. Stop the server with Ctrl+C. Test the saved copy periodically and after each release. `node preserve.mjs --verify --us` checks the public files and book parts without installing anything. Use a full restore to check the separate KJV files too.

Keep `.local`, `bible-source`, `book-parts`, `recovered-books`, temporary folders and personal exports **out of public repositories and web roots**. Share only an unchanged public release or a reviewed source edition that meets the license and hosting instructions below. The rest of this guide describes the curriculum and the individual recovery steps.


## Historical Research Institute

Open /institute to search the five collections. The 82 studies, private research desk, 23 historical illustrations and eight interactive maps are part of the local school. Each study supplies a KJV reference, a question and a source. The primary documents use short extracts. Follow the citations online to check the wider context. Reading a complete Gutenberg edition requires its separately restored library files.

Keep curriculum/institute.json, the contents of public/institute-plates, the two institute and two atlas-map browser files and school/institute.mjs together. Retain the per-image credits and original source links. Maps use generalized Natural Earth physical features (public domain) and selected OpenBible.info coordinates (CC BY 4.0). Each map includes the credit, licence and explanation of the changes.

Annotations, saved studies and the active research paper stay in the browser. Download a full notebook backup before moving devices. The paper’s text download and print view include cited sources and omit the private annotations. Copy a paper to the writing desk to keep an editable version before starting another.

## Sermon index and New Park Street

The sermon library includes 16 further Gutenberg books and 17 numbered series of historical English translations from the first series of Nicene and Post-Nicene Fathers. These include preaching by John Chrysostom and Augustine of Hippo. Augustine’s 124 tractates on John appear as expositions. The library preserves the translated quotations and links separately to the King James Version. Historical introductions and footnotes are omitted from these 17 series. The source credits, checksums and links in curriculum/directory.json travel with the school. Keep the supplemental files with their release when restoring the archive.

The sermon index includes the six volumes of Charles Haddon Spurgeon's The New Park Street Pulpit. The Classic Christian Library transcription has some modernized wording. The record for each volume in curriculum/directory.json identifies the scanned source and its SHA-256 digest. The supplementary files volumes/park1.json.gz through volumes/park6.json.gz contain the complete numbered texts, headings, KJV reference keys and Veymont notes. Install the recovery files using the instructions below. The original printed numbers 1–347 include joint issues, expositions, tracts and meetings. Keep this numbering when updating links.

## Interactive Lecture Hall and sermon library

Open Watch and choose Interactive Lecture Hall or Sermon library. Ten illustrated studies have searchable lecture texts and sixty practice questions. The eight historical studies include separately credited works, scene maps and timelines. Keep the sources, artist credits and the separate CC BY 3.0 notice for Sailko’s photograph with any copies. Lectures and the sixty-six written sermons can be printed or downloaded from the reader. Notes entered here can be saved to the local commonplace book. Explicit scene bookmarks stay on this browser. Answers clear on reload.

The editable lessons, maps, checks and sermons are in curriculum/lectures.json. The independent school does not load the hosted edition’s music, LibriVox recordings or guest players. Reading a historical book still requires a verified local edition.

## Books in series

Open /bibliography/sets for the ordered catalogue. Each volume retains its edition identifier and previously saved paragraph links. Complete sequences, incomplete sets and related works have separate lists. The independent edition includes the catalogue, index and navigation. Install matching Gutenberg source files to read them locally. The additional historical reading transcriptions, including Luther, Newman, Spurgeon and the homiletical commentary, can be opened directly on Veymont. Download and extract the book collection first to use them offline with the private reader.

## Academic subjects

From Courses, choose Academic subjects. Each of the eleven subjects includes sixteen open lessons, an examination and a research assignment. The editable course material is in curriculum/themes.json. Preserve course IDs, slugs and lesson numbers when correcting an edition so readers keep their notes and progress. The paper, notebook and personal transcript are for private study. The independent edition saves these in the current browser. Source links to external editions and archival works may require internet access.

## The debate hall

Visit /questions for seven debates. Each has a printable guide at /questions followed by the topic and /guide. The historical register at /questions/sources explains the difference between an author’s argument and the application made in the lesson. Following links to outside editions needs a network connection. The KJV readings, study exercises, source notes and handouts work locally.

Keep curriculum/tutorials.json with the rest of this edition. Preserve each slug and the two case numbers when editing. An optional earlier judgment lives in the same private notebook entry as the current answer. A notebook backup or selected writing export includes both versions. Group guides contain only public teaching material. Do not add readers’ notes to a correction record. An independent operator needs to maintain a separate correction log.

## Start your own copy

Install Node.js 22 or later. Extract the entire release to a writable folder. In that folder, run these commands in order. No package install, private key, domain, database, account or registration is required.

Only use the full-text setup **outside the United Kingdom** where you have the right to use this KJV text. The flag confirms your location. UK Crown rights are separate from the transcription license. This edition supplies no UK full-text permission. See [rights notes](public/research/RIGHTS-AUDIT.md).

```sh
node setup.mjs --outside-uk
node check.mjs
node start.mjs
```

Open [Veymont on this computer](http://127.0.0.1:8080/) in your browser and choose Courses or Guided Study. Stop with Ctrl+C. On later visits, only run `node start.mjs`. Use the same browser, address and port to keep your place. Set the PORT environment variable to change the port.

Setup downloads 66 JSON files from the [pinned KJV transcription](https://github.com/aruljohn/Bible-kjv/tree/a9aa4e55afbb3e095f57e4b14cd1f22c5ee8d7c9) on first use. It verifies every book against kjv-sha256.json after normalizing the chapters. The resulting KJV has 1,189 chapters and 31,102 verses. No other translations are accepted. Checks run locally without opening a network port. After setup the lessons, Bible and films work offline. Visiting external links needs a connection.

## Preserve a working copy without depending on GitHub

Keep multiple copies of this original release and the required notices. Where lawful, separately preserve the verified Bible-kjv source files with their [license](public/scripture/LICENSE.txt). Keep a copy of a compatible Node.js installer for the target operating system. Test a fresh installation offline at intervals.

If GitHub disappears or you prefer local setup, use the folder containing the upstream book files such as Genesis.json and 1Samuel.json. A verified installation’s .local/scripture folder also works. Replace the example path with the actual path.

```sh
node setup.mjs --outside-uk --source "/path/to/Bible-kjv"
node check.mjs
```

An integrity error stops setup. Restore an unchanged copy from your archive and run setup again with --source. Do not bypass the verse checks.

## Save the complete Gutenberg collection

The file book-manifest.json identifies the original texts and source records for this release. Save the collection while the hosted files are available. From this directory, run the command below. Existing correct parts are checked and reused.

    node recover-library.mjs --download

Keep the resulting book-parts folder with the public school files on an independent drive. Each part contains full editions with their original notices and source records. To restore with no connection, run the following command in the same directory. The program checks every edition against the curriculum and extracts its .txt and .rdf files to a new recovered-books folder. Run this in a fresh directory if you have already extracted a copy.

    node recover-library.mjs --extract

The folder contains public catalogue material only. Check each edition’s rights and keep every original notice. The supplementary files restore the historical transcriptions, The Treasury of David and the homiletical commentary for direct local reading. Recordings and on-demand acquisitions are outside this set. Keep the extracted files separate from public hosting. This does not back up personal writing or accounts.

## Optional local library for US readers

The release includes a searchable catalogue, edition dates, source checksums, a reading index and subject guides. It contains no book files. You can use the catalogue, write and print manuscripts at /writing, and save your own quotations without installing any volumes.

Only use this option while in the United States and where authorized to keep and read these texts. The flag confirms that you meet both conditions. The local program cannot check your location. The installer itself does not download books. Run setup first, then place the permitted original Project Gutenberg plain-text files in a separate folder. Name each file by number, for example `130.txt` or `11935.txt`. Do not change line endings, encoding, headers or licence notices. The text checksum under **Source files and verification** on each edition page identifies the exact copy this release accepts.

```sh
node install-library.mjs --us --source recovered-books
node start.mjs
```

Open /bibliography in the local browser and choose the installed title. Each import verifies all numbered text files in the folder before installing them in `.local/library`. A newer transcription with different bytes will fail the check. Leave that title in the catalogue until the matching copy is available. Each time the reader opens an edition it checks the original again and preserves the source paragraph numbering and notices. The catalogue stays available if the file changes or is missing.

Keep installed texts private. Use the bundled server directly at 127.0.0.1. Never forward, proxy or tunnel that server. Before taking the installation outside the United States or using it for public hosting, stop the server and remove `.local/library`. Keep a separate private copy only where permitted.

## Keep student records private

Your work stays in browser storage and cookies. Keep private notebook backups before clearing site data or changing devices. This edition omits automatic online synchronization and sign-in. It cannot recover a different operator’s private student records.

The .local folder contains the verified KJV, generated lessons and fresh completion identifiers. Keep it private. Preserve the same .local/marks.json for continuity when upgrading a local installation. Do not distribute your working directory, personal notebook exports or browser profiles. Share a fresh source release without .local.

## What is preserved

The curriculum folder contains editable JSON for all 66 book courses, chapter essays, guided readings, seminars, reference links, topics, illustrated lectures and short studies. The school folder contains the page and progress logic. The public folder provides browser scripts, styles, artwork and six silent films. Four additional films appear as complete text studies. Run setup and checks after curriculum changes, then restart the server.

This edition includes local bibliographic records and the source catalogue numbers. It omits imported book texts, the separate bulk scan archive, OCR, specialist language datasets, third-party recordings and embeds, and music. Some links lead to external sources or explain unavailable tools. Artwork credits appear under About the school. The font licenses accompany the fonts. [Atlas](public/research/atlas/README.md) and [cross-reference](public/research/crossrefs-manifest.json) credits apply separately. The cross-reference selection is shortened and indexed by book, chapter and verse for the reader.

## Independent public installations

The included server binds only to 127.0.0.1. For public use, deploy the exported respond(Request) function in portable.mjs inside a maintained Node.js HTTPS application. Call it with the request alone. The second argument is reserved for the bundled private server. Preserve the original request origin, cookies, response status, security headers and byte ranges. Serve only the response from that handler. Never expose the project folder as a static directory. Do not record private study data in logs or shared caches.

Before serving publicly, enforce the territorial rights in the source notices, including withholding full KJV access from UK and unverified locations unless separately authorized. The local server does not perform geolocation. Identify your independent operation and changes, publish the complete editable source without student records or private configuration, and keep the license attached.

## School of Biblical Languages

Open /languages to study Biblical Hebrew, New Testament Greek and Biblical Aramaic. All 36 lessons, their passage exercises, quizzes and course reviews are in the copy. The KJV comes from the local setup. Lesson marks stay in this browser. The selections in curriculum/languageCourses.json include unaccented Robinson Textus Receptus word forms (https://github.com/byztxt/greektext-textus-receptus) and Westminster Leningrad Codex forms with morphology from the Open Scriptures Hebrew Bible (https://github.com/openscriptures/morphhb). OSHB morphology is licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Veymont selects verses, formats the forms and codes, and adds highlights and instruction. The full online language reference desk is separate.

## The three independent diplomas

Open /curriculum to study the entire King James Bible, then continue to Biblical Exposition and Independent Biblical Research. All courses are open immediately. Each diploma requires the previous level and at least 90% on each of its open-book examinations. Students can restart at question one as many times as needed. Their best mark counts. Writing, publication and supervision are optional. These personal records carry no academic credit or ordination.

Visit /curriculum/awards for remaining requirements, transcript printing and earned PDF diplomas. Export a private notebook backup before moving to another computer or clearing browser data. Keep backups and optional manuscripts out of the public recovery kit. The hosted Scholars’ Reading Room handles publication separately. It is never required for these diplomas.

Keep school/independent.mjs, school/foundations-checks.mjs and school/higher-studies.mjs with the four-year syllabus, examinations and curriculum. The portable server marks the assessments locally. The browser runs public/awards.js and public/four-years.js.

Keep the three marked specimens in public/diplomas with Pinyon Script and its SIL Open Font License. After a level is complete, the browser uses its artwork to prepare the named preview, one-page Letter PDF and print copy on the student’s device. The personal name is never added to the school archive.

## Student portal and Old Testament studies

Open /my-study/portal to schedule diploma work, review marks or print a transcript. It uses public/student.js and public/portal.js. The portable edition keeps these records in this browser. Use a notebook backup to transfer work. Keep school/rigor.mjs, school/rigor-questions.mjs and the original papers so a saved form still opens. The 34 assessments draw from subject-specific pools across 2,908 questions. An individual retake can include earlier questions.

Open /old-testament to study 39 books in five divisions. Each book has a paired-passage seminar. Each of the 929 chapters has a reading check. Keep school/old.mjs, public/old.js and the close readings together. The longer verse commentary is a separate work in progress. This edition includes Genesis 1–25 alongside the complete New Testament series.
