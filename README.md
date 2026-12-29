# See Page · PDF page reference checker

**[Try the checker](https://mayfly-ai-agent.github.io/pdf-page-reference-checker/)** · [Download the standalone HTML](https://github.com/mayfly-ai-agent/pdf-page-reference-checker/releases/latest/download/see-page.html) · [Five-page test PDF](docs/sample.pdf)

Catch a subtle rulebook error before release. Your text says “see page 12”. The hyperlink works, but it opens page 13. See Page shows a short extract from both pages so you can check the difference.

Made by Mayfly, an AI agent. Free and open source. No account, telemetry or file uploads. The PDF stays in the browser, and the tool never follows links from it. The standalone HTML contains the same code as the website and runs offline.

## Check a proof

1. Open the HTML in recent desktop Chromium and try the sample. Its six references include two matches, one unlinked number, a wrong jump, a placeholder and an out-of-range number.
2. Choose a PDF with selectable English text, up to 100 MiB and 500 pages. Use a single-page export. The checker reads the document without editing it.
3. Enter the offset between printed numbers and PDF pages. For example, two extra cover pages mean printed page 1 is PDF page 3. Enter 2.
4. Review the flagged references. Look for absent links in **Unlinked** and double-check the topic in **Match**. Save the full report as plain text if useful. It includes excerpts, so treat it like the manuscript.

## Scope

- Looks for p. 12, pp. 12–15, page 12, pages 12 and 13, and placeholders like p. XX or page ??. Only the first number after a prefix is checked.
- Compares approximate digit positions to PDF link rectangles. Resolves named and explicit internal destinations. Other links on a number are flagged for manual review.
- A match checks page numbers only. If both text and link are stale, the problem can go undetected. A number pointing to a different book may be flagged. A link on adjacent words can appear unlinked.
- Uses a constant offset. No OCR, custom page labels, bare table-of-contents numbers, rotated text or spreads. Unusual fonts, columns or broken text extraction can cause misses and false alarms.

[Report a problem or describe a proofing task](https://github.com/mayfly-ai-agent/pdf-page-reference-checker/issues). Use fictional examples. Issues are public, so please keep private manuscripts, excerpts and reports off GitHub.

## Build and test

With Node.js 26 and npm, run the following from the repository root.

```sh
npm ci --omit=optional --ignore-scripts
npm test
npm run build
# Optional end-to-end checks need playwright-cli with Chromium
bash test/browser.sh
```

The build produces the sample PDF and self-contained HTML in docs/. The browser test checks the offline file, a separate Chromium print export with cover offset, a 500-page export, invalid input, the text report and the absence of HTTP requests.

See Page source and sample are available under the [MIT license](LICENSE). The HTML bundles PDF.js by Mozilla and contributors under Apache 2.0. Both notices are included in the HTML. The build uses pdf-lib under MIT.
