# Veymont

This independent edition preserves Veymont’s school, curriculum and study tools. Anyone may reproduce it under the included [license](LICENSE). Keep the name Veymont, use the King James Version alone for Scripture and make the school and its editable materials freely available. No monetary profit, advertising, donations, fundraising, fees or compensation. Keep third-party credits with the materials.

## Read the Gospel

After setup, open /gospel to study the Philippian jailer’s question in Acts 16. Six readings take you from the need for a Saviour to assurance in Christ. Each passage uses the same local King James Bible as the chapter reader. Open /declaration to read the nine affirmations and their references. There is no form or public count in the independent edition.

## Find a verse note or a daily reading

Open /old-testament/exodus#first-readings for four readings that follow Joseph’s last request into Exodus. The 100 new notes on Exodus 1–4 bring the total to 1,633 Old Testament notes. In any chapter with individual notes, choose Find a verse note and select a heading. The first and last notes connect to the adjoining chapter when it has commentary.

Open /daily and choose Browse by theme to find any of the 84 readings. After setup, Context & reflection includes the paired KJV passage. Save text file keeps both passages together. The online Lecture Hall’s guest players and their manual time reminders stay on the hosted school.

## School features

- **Stage 25 — Genesis verse-by-verse continuation and NT sample review:** Genesis 26–50 completes all 50 chapters and **1,533 individual Genesis notes**, alongside the complete 7,957-entry NT series. An independent review sampled twelve consequential NT entries; it did not certify the whole commentary.
- **Stage 26 — Optional sustained review:** The Student portal adds opt-in practice with weak-subject priority and one-, seven- and thirty-day intervals. It introduces no diploma gate and cannot change examination marks or awards.
- **Stage 27 — School quality, presentation and preservation:** The edition includes presentation and KJV curation work, Lecture Hall, the music study room, **84 curated daily readings**, and their release and recovery requirements.

The [online Lecture Hall](https://veymont.io/watch) has 188 recordings from 37 teachers and ministries, 50 guest films and Gospel passages, and four live services. The [passage guide](https://veymont.io/watch/passages) lets readers find or compare recordings for a selected text. The guest publishers control those players. Each guest may choose a translation. Veymont uses the KJV exclusively in its own lessons, examinations and Bible tools. Open Explore or /site-map for the local directory. This edition includes the historical plates and their sources, original illustrated studies and written sermons. Guest recordings and live streams stay online. The **six complete Bach piano recordings by Kimiko Ishizaka, released under CC0 1.0, are included**, with their credits and the music room. The daily-reading catalogue is also included; its KJV passages are hydrated from verified canonical files during permitted **outside-UK setup**.

The edition's public library selection comprises **395 Project Gutenberg editions, 21 supplementary volumes and 1,084 indexed historical readings**. Indexed readings are not additional complete books. Holds cover **198 Gutenberg editions, 24 supplementary volumes, PHC, The Treasury of David, the Bible Wordbook and 45 Strong's entries**. Retained historical source archives are separate from the public kit and its admitted library recovery files.

The selection used full-text phrase screening and contextual inspection of matches. It is not a line-by-line doctrinal endorsement, and the twelve-entry independent NT sample is not a comprehensive review. Publisher metadata and available transcripts support the hosted media selection; they do not establish that every second of audio or future live programming was reviewed. This portable edition omits production accounts, private manuscripts, notebooks and other reader data. Preserve private work separately.

## My Study

Open /my-study and select Choose my study plan. Pick a reading track, a time allowance, a level of study, and a subject. The daily list uses the marks already kept by readings and examinations. The plan refreshes on the next local day. The current list and its settings are specific to this browser. Export your notebook separately to preserve your work.

## Verse commentary

In the [Bible](https://veymont.io/bible), a gold diamond marks each chapter with individual commentary. Open the small book beside a verse or choose Verse commentary at the top of the chapter. On a wide page the entry sits beside the KJV. On a phone it opens below the verse. Select a reference to check its context. The matching daily-study lesson also includes the same entry. Commentary and personal notes are separate. Complete coverage includes Genesis 1–50, Exodus 1–4 and all 260 NT chapters. The separate Verse of the Day supplies its own concise context and reflection.

For Galatians, the optional Martin Luther commentary uses the installed Project Gutenberg edition 1549, translated by Theodore Graebner. This historical work has its own paragraph references. A private copy of that book must be installed to read it alongside the KJV.

The editable entries are in curriculum/exposition by book and chapter. The first element of each verse row is the heading, followed by its paragraphs. The numbered KJV text stays in the separate Bible source.

## Verse of the Day and music

Open `/daily` for a carefully chosen complete KJV verse or short passage. The **84-reading cycle** follows America/Chicago dates, including daylight-saving time. Previous and next links, a date picker and permanent dated links make readings easy to revisit. Context and reflection open below the passage. Copy, share, text download and printing are optional; the feature creates no notebook record or grade.

Keep `curriculum/daily-readings.json`, `school/daily.mjs`, `public/daily.js` and `public/daily.css` together. The editable catalogue carries the references and original study material. Setup supplies its verse strings from the verified KJV files; do not insert another translation or treat the unhydrated public kit as a ready full-text Bible. The source order determines the dated cycle, so preserve entry identities and schedule continuity when correcting it.

Open `/music` or `/music/study` for the six credited CC0 Bach performances. The study room retains one audio element while supported school pages change. Choose playback explicitly. Speech priority, a sleep timer, media controls, optional settings and explicit offline saving support quiet study. Browser installation and background playback depend on the device; closing the app ends playback. The offline music action does not save framed account or notebook pages.

Keep the music catalogue, performance files, player, worker, manifest, styles and source credits together. Preserve each recording's performer, composition, licence and checksum metadata. These included CC0 performances are distinct from guest sermon recordings and LibriVox Bible streams, which the portable edition omits.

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
| School with the KJV and admitted books and supplements for authorized private US use | `node collect.mjs --outside-uk --us` |

These commands save the matching 66 books in `bible-source`, with attribution. To use authorized local Bible files, append `--source "/path/to/Bible-kjv"`. With `--us`, collection also downloads the exact parts listed in this release's `book-manifest.json` to `book-parts`. Use that manifest's part count and checksums; older full-source inventories do not describe the current curated release. Its admitted collection contains 395 Gutenberg editions and 21 supplementary volumes, with their matching source records and allowed supporting material. No requests for fresh titles are made. Repeat a stopped download to check existing parts and fill gaps. If bytes have changed, set the damaged copy aside and retrieve the matching release from a different backup. Never edit the checksums to suppress an error.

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

## Curated historical sermon index

The edition offers 21 supplementary volumes and 1,084 indexed historical readings alongside the admitted Gutenberg editions. It does not carry the former whole-source selection. The retained early-church transcriptions include selected series on Ephesians, Colossians, 1 and 2 Thessalonians, Philemon and John. Original attribution, paragraph references and source notices remain with each admitted volume. Historical quotations belong to their source author; Veymont's Scripture reader continues to use the KJV alone.

Within The New Park Street Pulpit, **volume six** is admitted and volumes one through five are held for further review. Keep the retained volume's original printed sermon numbers and stable paragraph links. Do not reconstruct missing volumes or present an incomplete set as complete. `curriculum/directory.json` identifies the source, checksums and current selection. Restore only the matching admitted supplemental files supplied for this release.

## Lecture Hall, illustrated studies and sermon library

Open Lecture Hall at `/watch`, then choose Illustrated studies or Sermon library. Ten illustrated studies have searchable lecture texts and sixty practice questions. The eight historical studies include separately credited works, scene maps and timelines. Keep the sources, artist credits and the separate CC BY 3.0 notice for Sailko’s photograph with any copies. The illustrated texts and sixty-six original written sermons can be printed or downloaded from the reader. Notes entered here can be saved to the local commonplace book. Explicit scene bookmarks stay on this browser. Answers clear on reload.

The editable lessons, maps, checks and sermons are in curriculum/lectures.json. The independent school includes the credited CC0 music collection and its study room, but does not load guest recordings, live-service players or LibriVox streams. Reading an admitted historical book still requires a verified local edition.

## Books in series

Open /bibliography/sets for the ordered catalogue. Each admitted volume retains its edition identifier and previously saved paragraph links. Complete sequences, incomplete sets and related works have separate lists; a review hold can leave a formerly complete set partial. The independent edition includes the current catalogue, index and navigation. Install matching admitted Gutenberg source files to read them locally. Retained historical readings include selected Luther, Newman and Spurgeon material. PHC and The Treasury of David remain held. Download and extract this release's curated book collection first to use its admitted files offline with the private reader.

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

## Save the admitted Gutenberg collection

The file book-manifest.json identifies the original texts and source records for this release. Save the collection while the hosted files are available. From this directory, run the command below. Existing correct parts are checked and reused.

    node recover-library.mjs --download

Keep the resulting book-parts folder with the public school files on an independent drive. Each part contains full editions with their original notices and source records. To restore with no connection, run the following command in the same directory. The program checks every edition against the curriculum and extracts its .txt and .rdf files to a new recovered-books folder. Run this in a fresh directory if you have already extracted a copy.

    node recover-library.mjs --extract

The folder contains public catalogue material only. Check each edition’s rights and keep every original notice. The supplementary files restore the admitted historical transcriptions for direct local reading. PHC, The Treasury of David and other held sources are not part of this edition's public recovery collection. Guest recordings and on-demand acquisitions are outside the book set; the six CC0 music performances travel with the school kit instead. Keep the extracted book files separate from public hosting. This does not back up personal writing or accounts.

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

The curriculum folder contains editable JSON for all 66 book courses, chapter essays, guided readings, seminars, reference links, topics, illustrated lectures, short studies and the curated daily readings. Genesis 1–50 and the complete NT verse exposition are included. The school folder contains the page, optional review and progress logic. The public folder provides browser scripts, styles, artwork, six silent films and six credited CC0 music recordings. Four additional films appear as complete text studies. Run setup and checks after curriculum changes, then restart the server.

This edition includes the admitted bibliographic records and source catalogue numbers. Imported book texts require the separate verified recovery files. The kit omits held source collections, the separate bulk scan archive, OCR, specialist language datasets, guest recordings, live-service players and LibriVox streams. It also omits accounts and private reader content. The included CC0 music is expressly part of the preservation edition; keep its recording credits and licence metadata. Some links lead to external sources or explain unavailable tools. Artwork credits appear under About the school. The font licenses accompany the fonts. [Atlas](public/research/atlas/README.md) and [cross-reference](public/research/crossrefs-manifest.json) credits apply separately. The cross-reference selection is shortened and indexed by book, chapter and verse for the reader.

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

Open /old-testament to study 39 books in five divisions. Each book has a paired-passage seminar. Each of the 929 chapters has a reading check. Keep school/old.mjs, public/old.js and the close readings together. The longer verse commentary is a separate editorial project: this edition covers **Genesis 1–50 and Exodus 1–4, with 1,633 individual notes**, alongside the complete New Testament series. Original verse exposition for the rest of the Old Testament remains future work.

The portal's optional **Review and remember** schedule uses the existing question bank and bounded local records. Keep its renderer and browser client with the portal and notebook-transfer code. Practice and explanations remain available when recording is paused. A restored schedule on a fresh browser requires the reader's explicit choice to use it. These review records do not enter diploma sync or change awards.
