# Confirmed author and publisher - 14 December 2026

The owner selected **A J Charles** on both ZenPlay's listing and cover and **Independently published** as publisher. The earlier name-choice hold is closed.

## Completed

- KDP draft `RWW1EZV4J4J` saved the author as first **A**, middle **J**, last **Charles**. KDP displayed Save Successful and its Bookshelf displayed **by A J Charles**.
- The new full manuscript's title page and cover now show **A J Charles**. The title page also states **Independently published**. The new review files are in [book version 02](../../output/pdf/zenplay-sudoku-book-02/review.html); version 01 remains unchanged.
- All 100 printed puzzles and 100 printed solutions, all references and all 156 folios still match the validated source data. The updated cover's text remains inside the official KDP template's live areas, including the spine, and leaves its barcode area clear.

The page count remains **156**. Print settings, puzzle data and difficulty balance remain unchanged. No ISBN has been assigned; the free KDP ISBN route is selected to produce the requested provider imprint when content setup proceeds. Nothing has been uploaded or published.

## Get Optimized - blocked by KDP

The user also requested **A J Charles** for *Get Optimized: Visibility, Relevance, and Ranking in an AI World*.

The existing paperback author fields were inspected directly: Adam / Charles / Johnston are **disabled**, with the message: “Primary Author or Contributor can no longer be edited. To make changes, please publish a new edition of the book.” Its content page confirms ISBN **9798284375655**, assigned by KDP, and imprint **Independently published**. That publisher is already correct.

KDP's [published-details policy](https://kdp.amazon.com/en_US/help/topic/G200736410) locks the primary author after publication, with only an initial 72-hour print-book window. The book was published in May 2025. The ordinary edit workflow therefore cannot make the requested change. No disabled controls were bypassed, no extra co-author was added as a workaround, and no existing book was saved, unpublished or replaced.

An [exact support-request draft](GET-OPTIMIZED-AUTHOR-REQUEST.md) is prepared for owner review, covering the paperback, eBook and hardcover identifiers. It asks whether KDP can apply a pen-name correction to the existing editions or confirm that a new edition is required. **It has not been sent**, and no exception or preservation of reviews/ASINs is promised. Creating replacement editions and withdrawing the existing editions remain separate decisions.

## Rebuild the author version

Use the bundled Python runtime (the ordinary `python` command on this machine is not configured):

```powershell
$bookPython = 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1213-634-0_26.1213.634.0_x64__3k8sg7r9htsxt/dependencies/python/python.exe'
& $bookPython books/sudoku-pilot/build_kdp_sample.py --full-book --confirmed-author
& $bookPython books/sudoku-pilot/verify_printed_book.py --confirmed-author
& $bookPython books/sudoku-pilot/verify_kdp_template.py --confirmed-author
node books/sudoku-pilot/verify_book_review.mjs --confirmed-author
```

Fresh evidence is under `planning/zenplay-2/evidence/book-author-20261214/`. The browser review passed at desktop and mobile widths after one navigation-timeout retry; the permanent Solitaire design regression passed all 8 checks. The next ZenPlay step is ISBN/content setup and Amazon Print Previewer using version 02 after any remaining publication details are completed.
