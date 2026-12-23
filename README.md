# HSR Technical and Mechanical Aspects Quiz

[Play the quiz](https://sigmacarrytheflame67.github.io/hsr-quizzer/) · [Submit a question](https://docs.google.com/forms/d/e/1FAIpQLSd6A6YFeq43rBKw-RWEkn3Q8AeKNrOd18JmrL4-YnJtcgNaWQ/viewform)

Press **1** for **fu xuan height** (5 random questions), **2** for **mr pokke attention span** (10 random questions) or **3** for **true gamer** (the full quiz). Both random modes draw a fresh set without repeats on each play.

Choose A, B, C or D, then press Space to continue. Your first choice counts. After the last round you can review your answers or retry missed questions.

## Hourly visits

On the live quiz, the first visible page load each hour sends a fixed `visit` marker to Google Forms. The browser saves only the last counted hour for this feature. The counter omits cookies, referrers, visitor IDs, answers and scores. Google timestamps each submission. Results stay private.

Global Privacy Control and Do Not Track disable the counter. Local previews, storage restrictions and blocked requests can skip it too. The quiz works independently of the counter.

## Publishing

This repository contains the quiz interface and the GitHub Pages build. The owner maintains the question bank, answer key and printable PDF separately. The publishing workflow reads the bank with a read-only deploy key on the main branch. Only the generated site goes to Pages.

The quiz requests one round at a time and loads the explanation after a choice. As with any static site, players can inspect or save content that the browser can request.

For a local preview, use a trusted file defining a JavaScript array named `questions`. Run `node tools/build.cjs path/to/questions.js` with an empty or absent `_site` directory, then serve `_site` over HTTP. Keep real questions and generated data out of commits and pull requests.

The format takes inspiration from [Typecast](https://typecast.shira.zone/). [Inter](https://rsms.me/inter/) is bundled under the [SIL Open Font License](assets/inter-license.txt). This fan project is unaffiliated with HoYoverse.
