# Veymont

[Visit Veymont](https://veymont.io) · [Download the independent school](https://veymont.io/preserve/Veymont.zip) · [Preservation license](LICENSE)

Anyone can reproduce the school. No recovery key, personal account, database, original server or domain is required. Save the public edition in more than one place. You can use the copy here if veymont.io ever disappears.

**Keep the name Veymont. Use the King James Version alone for Scripture. Keep every part free. Never seek or accept donations, profit, advertising income, payments or fundraising of any kind through Veymont.** Identify independent operators separately. Keep the [license](LICENSE) and credits with each copy and make the editable materials available under the same terms.

## Restore from this repository

The [Veymont folder](Veymont/) contains the entire public edition, ready to copy. Read [the guide](Veymont/README.md) for public hosting and offline recovery. You can download this repository with **Code → Download ZIP** and open the inner Veymont folder. To retrieve just the independent school using Git, run the following commands.

```sh
git clone --depth=1 --filter=blob:none --sparse https://github.com/freecomputation/veymont.io.git
cd veymont.io
git sparse-checkout set Veymont
cd Veymont
```

Install Node.js 22 or later. Open the Veymont directory and read README.md. Where legally permitted outside the UK, run the following commands in that directory.

```sh
node setup.mjs --outside-uk
node check.mjs
node start.mjs
```

Open http://127.0.0.1:8080/ in your browser. Keep the server local until you have read the hosting and territorial requirements. First setup verifies a separately obtained KJV transcription against the included checksums. For recovery without a network, keep a permitted copy of [the exact Bible source](https://github.com/aruljohn/Bible-kjv/tree/a9aa4e55afbb3e095f57e4b14cd1f22c5ee8d7c9) and its license separately. Use `node setup.mjs --outside-uk --source "/path/to/Bible-kjv"` instead of the first command.

The edition contains the editable curriculum for all 66 books, 1,189 chapter studies, 11 academic subjects with 176 lessons, examinations and research papers, seven theological debates with printable group guides and a historical source register, guided reading, seminars, a pastoral writing desk with private drafts, printing and file downloads, a research catalogue of 593 editions with 3,981 indexed readings, ten illustrated lectures with 60 questions and explanations, 66 short written sermons, sermon tools, local progress, transcripts and six silent films. The [series catalogue](https://veymont.io/bibliography/sets) separates 73 complete sets from partial runs and related works. All 113 sermons from the ten volumes of The World’s Great Sermons have paragraph links. The hosted edition also serves 45 more historical transcriptions. Its sermon library indexes 3,755 historical readings, including the complete runs of Parochial and Plain Sermons, The Village Pulpit, Duché’s Discourses and all five series of Robertson’s Sermons Preached at Brighton. The hosted book reader and book requests work without location checks. For a private US reading copy, the [local library instructions](Veymont/README.md) explain how to install separately held, checksum-matched book files. The public kit excludes regional texts, the live book request service and all reader notes. The maintenance folder includes reference code and tests for optional account sync. This copy has no production secrets, sign-in service or student records. External media, specialist collections and the hosted account system require separate arrangements. Never share your .local folder, passwords, notebook exports or student information.

## Keep the library offline

The hosted school now serves all 593 Project Gutenberg editions from object storage. The collection has a 10,000-volume ceiling, including approved requests. Run `node recover-library.mjs --download` inside Veymont to save the 60 book files and 27 supplementary files, including the historical transcriptions and commentary. Save the book-parts folder with this exact release, outside public hosting. Run `node recover-library.mjs --verify` to check an offline copy and `node recover-library.mjs --extract` to restore it. Follow [the private reading instructions](Veymont/README.md) for the local installation. Never copy credentials or reader data.

## Curriculum and pastoral study

The [Living School](https://veymont.io/guided/plan#school) combines daily KJV readings with three paths through all 11 academic subjects. Choose one to four years and keep your previous work. The [Pastoral Seminary](https://veymont.io/seminary) includes six independent courses, 36 case studies, six exams, six research papers and six written practicums. No recording is required. Both programs run in the independent edition. The public archive excludes private writing and progress records.

The [School of Biblical Languages](https://veymont.io/languages) offers 12 lessons each in Biblical Hebrew, New Testament Greek and Biblical Aramaic. Each lesson pairs two KJV passages with marked source words and three questions. Each course has its own eight-question examination. Study any lesson in any order. Lesson marks and best scores appear in the study record. The independent copy keeps these marks in the browser.

## Sermon archive

The [sermon library](https://veymont.io/watch/pulpit) now includes 2,160 historical sermons, 61 addresses, 1,527 expositions, three other historical items and four alternate printings. The 66 original written sermons remain part of the public edition. The hosted school also offers 73 recordings supplied by their publisher. To open historical books locally, install the corresponding source volumes as described in the recovery guide. Subject and doctrine labels are suggested search terms. Opening matches indicate a KJV quotation found in the opening paragraphs.

The [six volumes of The New Park Street Pulpit](https://veymont.io/bibliography/sets#park) include all 347 printed numbers, some issued jointly. The 338 entries consist of 333 sermons, two expositions, one collection of tracts and two events. This Classic Christian Library transcription includes some modernized wording. The reader identifies source discrepancies and links to the KJV separately.

[All sermons](https://veymont.io/watch/pulpit#find?kind=sermons) covers 2,299 historical, written and recorded sermons on the hosted site. You can link to filtered results and move between texts in a volume. The new editions include 16 Gutenberg collections and 17 numbered sequences from early Christian writers. The translated homilies retain historical quotations. KJV links and reference notes appear separately.

The [Historical Research Institute](https://veymont.io/institute) adds 82 studies across manuscripts, church history, the biblical atlas, primary documents and the history of the KJV. This copy includes all 23 credited historical illustrations, eight interactive maps with 48 stops and the research desk. Annotations and research papers stay on the reader’s device and travel with a full notebook backup. Paper previews, printing and text downloads include the cited sources and omit private annotations.

## Check and renew the archive

The [file checksums](SHA256SUMS) cover all 217 editable source and asset files in the Veymont folder. From the root of this repository, run `sha256sum -c SHA256SUMS` to verify them. This snapshot corresponds to hosted release 133 (source `82c9df4c7b8b685baf5a5fcf84d0f7a4814e53fc`). The SHA-256 of the separately packaged Veymont.zip is `b1338b007a50d16bbd3676e09946b1ab44be104508f571ec344d706933cd0032`. Compare it with [the checksum](Veymont.zip.sha256) before extraction. The hosted school rebuilds its public ZIP on each release. This repository is a separately verified snapshot. When updating it, test setup and checks in an empty folder, inspect the contents for private or restricted materials, refresh the Veymont folder and both checksums together and leave the earlier commit history intact.

## Historical files

The [older handoff](ARCHIVE-46.md), source/ and recovery/ preserve the earlier hosted release 46. Its encrypted files and original handoff instructions are for recovery of that historical system only. They are unnecessary for the independent school above. No private key is published here.
