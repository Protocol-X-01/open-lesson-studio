# Primary science questions and follow-ups

The England sound and California energy courses now each offer two topics
per lesson that learners can ask about in their own words. Each topic has
a written explanation, a second example and a way back to the original
question. A question or a request for another example leaves the review
schedule unchanged. Returning to a method check restores its choices in
the same order.

The sound topics distinguish the travelling disturbance from the air
moving back and forth locally, pitch from loudness, and spreading from
room reflections. The energy topics cover mass and speed, changes in
motion during a collision, sound and warming as energy transfers, and how
a solar cell supplies a motor. [Sound waves](https://openstax.org/books/university-physics-volume-1/pages/17-1-sound-waves) ·
[Sound intensity and pitch](https://openstax.org/books/physics/pages/14-2-sound-intensity-and-sound-level) ·
[California energy standards](https://www2.cde.ca.gov/cacs/science?page=6) ·
[Solar cells](https://www.energy.gov/cmei/systems/solar-photovoltaic-cell-basics)

## Before and after

[The recorded exchanges](primary-science-inquiry-routes.jsonl) use six
opening questions, each followed by “Can you show me another way?”.
Before the change, local Qwen2.5 1.5B answered all twelve turns. It said
that air from the ruler travels to the ear, claimed a harder pluck raises
pitch by increasing vibration rate, and answered where the carts’ energy
goes after stopping by instead describing the earlier collision. One
pitch follow-up also stated the lesson's original answer.

All twelve requests now use the written lesson with Ollama configured,
and they also work with the model unavailable. An unrelated compass
question still reached the running model. That answer named Earth's
magnetic field and also made a vague comparison to vibration. The
routing check establishes that other questions can reach the model.
It gives no general accuracy estimate for generated replies.

Run `node tools/primary-science-inquiry-benchmark.mjs --verify`.
Use `--model-control` as well when a local Ollama model is ready.

## Browser checks

All eight teachers handled the six recognised phrasings per lesson at
320 CSS pixels. The main classroom and each extracted ZIP passed 288
opening requests and 288 follow-ups apiece. The test returned to the
same method choices by typing or pressing the return button, and
compared the review schedule before and after. The separate fractions
inquiry regression also passed, covering the existing review-preserving
question flow.

## Spoken questions

A [synthetic microphone loopback](primary-science-inquiry-speech.jsonl)
used the local Kokoro voices and faster-whisper recogniser. The two
opening questions needed edits in the visible draft. “Pluck” became
“plaque”, and “the carts stop” became “the cart stop”. Both follow-up
drafts matched without an edit. **Use my answer** placed the confirmed
words in the teacher field. The board changed only after **Ask**.
Anika and Samira each read the replies under their selected teacher name.
No turn called the model or changed the review schedule.

Run `python3 tools/check-primary-inquiry-mic.py --port PORT` with the
local classroom and speech models running. These tests used generated
speech and Chromium. Child voices, real microphones, human listening and
Android acceptance for this change remain open.
