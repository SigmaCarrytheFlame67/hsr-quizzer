# HSR Technical and Mechanical Aspects Quiz

[Play the quiz](https://sigmacarrytheflame67.github.io/hsr-quizzer/) · [Submit a question](https://docs.google.com/forms/d/e/1FAIpQLSd6A6YFeq43rBKw-RWEkn3Q8AeKNrOd18JmrL4-YnJtcgNaWQ/viewform)

Press **1** or **Enter** for **regular** (10 random questions) or **2** for **mr pokke attention span** (5 random questions). Both modes draw a fresh set without repeats on each play.

Choose A, B, C or D, then press Space to continue. Your first choice counts. After the last round you can review your answers or retry missed questions.

## Hourly visits

On the live quiz, the first visible page load each hour sends a fixed `visit` marker to Google Forms. The browser saves only the last counted hour for this feature. The counter omits cookies, referrers, visitor IDs, answers and scores. Google timestamps each submission. Results stay private.

Global Privacy Control and Do Not Track disable the counter. Local previews, storage restrictions and blocked requests can skip it too. The quiz works independently of the counter.

## Publishing

This repository contains the interface and the GitHub Pages workflow. The build copies a fixed list of interface files and inserts the public Worker origin from the `QUIZ_API` repository variable. It requires no access to the question bank or answer key.

The Cloudflare Worker draws a random set and returns the first question. Each choice goes to the Worker, which locks the first submission, then returns that round’s answer and explanation, the score and the next prompt. Anonymous attempts expire after two hours. Retrying a lost request with the same choice returns the same result. Players can still save feedback they have earned.

To preview the interface, set `QUIZ_API` to the origin of a local mock server on `http://127.0.0.1:PORT`, run `node tools/build.cjs` with an empty or absent `_site` directory and serve `_site` over HTTP. The production Worker accepts browser submissions from the live GitHub Pages origin. Keep question and answer data out of this repository.

The format takes inspiration from [Typecast](https://typecast.shira.zone/). [Inter](https://rsms.me/inter/) is bundled under the [SIL Open Font License](assets/inter-license.txt). This fan project is unaffiliated with HoYoverse.
