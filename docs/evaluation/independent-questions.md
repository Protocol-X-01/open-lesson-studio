# Fresh questions and one-turn follow-ups

Ten synthetic questions outside the previous physics sample covered shadows, boats, area, melting, poetry, figurative language, interpreting data and incomplete references. Qwen 2.5 1.5B ran locally in Ollama with cloud access disabled. The baseline at `099655a` shortened the shadow when the torch moved closer, repeated the premise that all metal sinks, and inferred a cause for an unspecified object stopping. One request for a tiny poem returned a long, repeating draft that ended mid-line. [Baseline](independent-questions-before.jsonl)

A trial changed the independent-question instructions to emphasise checking the premise, asking for missing information and answering the specific kind of request. The model still gave wrong shadow and area explanations, asserted that big ships sink, and substituted several guesses for a clarifying question about motion. The trial prompt was removed. Each phase is one unseeded pass through the sample, so the transcripts do not establish an overall accuracy rate or a reliable improvement from changes to wording. [Trial prompt replies](independent-questions-candidate.jsonl)

Two written discussions now cover changing shadow size and why a metal ship can float. In the shadow investigation, the learner keeps the toy and screen still while moving the light, then considers how a different screen distance changes the result. In the flotation investigation, the learner compares shapes made with equal pieces of foil and works out how a hollow hull can push aside enough water to support its weight. Both use the existing prediction, evidence and reasoning flow with a different coaching prompt from each of the eight teachers. [Questacon’s light demonstration](https://www.questacon.edu.au/whats-on/events/science-time-light-1) · [OpenStax on buoyancy](https://openstax.org/books/university-physics-volume-1/pages/14-4-archimedes-principle-and-buoyancy)

In the repeat, both new topics received written explanations and the other eight still reached the model. The area reply substituted width alone for length alone, the unexplained change in motion became a guess about a rubber band, and the mirror reply confused reflection of light with loudness. The graph reply correctly declined to infer causation from association. Independent generated answers that stop at the model’s output limit now show a study prompt offering a smaller question. A controlled server test verifies that the partial text stays off the board. [Repeat replies](independent-questions-after.jsonl) · [NIST on correlation](https://www.nist.gov/glossary-term/21291)

After a generated reply, **Reply with this exchange** selects the existing one-turn context checkbox and focuses the question field. It leaves any draft in place. Sending is separate, the next answer clears the checkbox, and closing the classroom clears the exchange. The feature leaves learner review unchanged.

With the real loopback model, Chromium passed both the keyboard and synthetic microphone follow-ups at 320 pixels. The speech service transcribed “My toy car stopped when it reached the rug.” The board stayed on the first reply through recording and confirmation. Explicit submission sent only that reply and its question along with the new question. A fresh classroom visit sent no context. Physical microphone and Android checks on this revision remain open.

All 198 Node tests passed. The five offline investigation paths passed at 320 pixels on the built page and both extracted archives. To repeat the model sample, select an installed Ollama model and run `node tools/check-teaching-modes.mjs --independent-questions`. With Chromium and Playwright, run `python3 tools/check-independent-dialogue.py --port 4173` against a running local classroom. Use `--spoken` to exercise the synthetic microphone input through the optional local speech service.

The [next clarification sample](clarifying-questions.md) followed up on references without context and on the rectangle comparison.

The [melting and echoes evaluation](ice-and-echoes.md) followed up on the reflection error and measured comparisons.

The [figurative reading evaluation](figurative-reading.md) followed up on the unsupported interpretation of the story line.

The [heat and averages follow-up](temperature-and-mean.md) replaced invented melting times, misleading explanations of temperature and a false mean check in a fresh local model sample.
