# Optional local AI teacher

The written lessons work immediately. For extra questions, a local Ollama installation and an installed **local** chat model are required. Use Node.js 22 or later for the following commands.

1. Start Ollama on this computer and check the exact local model name with `ollama list`.
2. From this folder, substitute that name for MODEL_NAME and run `OLLAMA_MODEL=MODEL_NAME node serve.mjs`.
3. Open the loopback address reported by the server (by default `http://127.0.0.1:4173`), choose **Talk to Maya** or the name of your selected teacher, and send a question. Use Ctrl+C to stop the classroom server.

For a local-only Ollama installation, disable its cloud features and restart Ollama before using the classroom. The setting belongs to the Ollama server. [Ollama local-only configuration](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features)

Try **How does photosynthesis work?** in **Look in lessons**. Select **Ask my teacher** and check the lesson title. Choose a hint, a reasoning check (include your attempt), a new problem or your usual learning pace. These choices guide the model and cannot guarantee a correct answer. Compare its response with the written lesson. Changing the search text before transfer drops the old match.

For the England and California pathways, the classroom server first checks for a recognised task or answer choice. These replies are labelled **Written lesson**. Use **Give me a hint** directly in the lesson without a model. After answering correctly, try the new problem before opening its worked example. See the [teaching quality review](evaluation/README.md).

For generated responses, the tutor receives your question, selected teacher, pace, level and any selected or matched lesson as reference. An unmatched question opened through **Ask a study question** starts an independent conversation in the default teaching mode. For a follow-up, tick **Include my last question and its answer** to give the model the preceding exchange (up to 2,400 characters of the answer). The teacher uses the notebook nickname locally. Your saved answers and reflections stay in your notebook. The classroom server binds to the loopback interface and does not save questions or answers. Any model installation and its hardware requirements are separate from the classroom.

After a **Local AI reply**, choose **Check a claim in this reply**. Write
one claim or a few key words and look in the written lessons, or use a
source you already have. The search shows up to three authored lesson
explanations with their course and stage. Open any of them without
leaving the reply. Compare what each one says with the claim and decide
whether it supports the claim, disagrees or leaves you unsure. If a
search finds no close match, try different words or look elsewhere for
evidence. The check stays in this reply and clears when you move to a
new question.

The spoken classroom uses a separate English voice and listening pack. You can use it with the written lessons irrespective of whether you install Ollama. [Set up spoken lessons and microphone answers](spoken-lessons.md).

### Spoken questions

With the speech pack installed, choose **Talk to my teacher about this lesson**. Choose **Speak a question**, then start and finish recording. Review the transcript and choose **Add to question**. You can edit it before **Ask followed by the teacher’s name**. **Hear this reply** reads the result with the chosen teacher’s English voice. Only include a previous exchange when you want the model to refer to it. The selected teacher guides the teaching approach. A model may still reveal too much in a hint or give an incorrect explanation.

## Use the website offline on a phone or tablet

Open the HTTPS classroom and choose **Use this classroom offline** at the bottom of the page. Select **Save offline classroom** and leave the page open until it confirms the save. It downloads the written classroom, teacher recordings, stories and flashcard audio. Allow about 135 MB for this release. The classroom keeps a complete saved copy while preparing a refresh, so a refresh can temporarily need extra storage.

For an iPhone or iPad Home Screen app, open the website in Safari, choose **Add to Home Screen** and **Open as Web App**, then open the new icon before saving the classroom. [Apple’s iPhone guide](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios) · [Apple’s iPad guide](https://support.apple.com/en-gb/guide/ipad/ipad8f1f7a29/ipados)

Reopen the same site or Home Screen app while offline. **Refresh offline copy** checks for a new version when connected. If the browser has lost part of the offline copy, use **Repair offline copy** while connected to recover the missing files. Reopen the classroom after a refresh or repair. **Remove offline copy** releases the classroom files. Other open classroom tabs update their offline status when an action finishes. Manage personal notebooks and other learner information through the notebook controls. The offline copy uses browser storage, which the device can clear under storage pressure. [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)

## Build and verify

The repository includes the built classroom. To edit the source, change the teaching units under `curriculum/`, then run:

```sh
node build.mjs
node tools/build-catalog.mjs
python3 tools/spoken_package.py --both
node --test test.mjs server.test.mjs profiles.test.mjs
```

The build embeds the teacher portraits, authored lessons, styles and interactions in the single HTML file. Each lesson has a worked example, two multiple-choice checks with specific feedback, a teach-back prompt, two self-check criteria and a takeaway. The tests validate the lesson structure, offline packaging and local tutor request handling.

Both ZIPs are generated in `examples/` for local use. The Pages workflow builds the same two editions under `downloads/` with a `SHA256SUMS` file. To prepare the site locally, run `bash tools/stage-pages.sh` with a new output directory. The staged website includes the Home Screen manifest and an opt-in offline copy. Run `python3 tools/check-web-offline.py PATH_TO_STAGED_SITE` with Chromium and Playwright WebKit to check interrupted download, repair of a missing recording, failed refresh, offline playback, and removal. Android rehearsals build the browser downloads from the same pinned Git revision and keep the hashes of the frozen files. Rehearsals from older revisions still use their committed archives.


**Language choices.** The six books have complete offline editions in English, Spanish, French and Arabic. The course texts are written in English. You can name another written language for replies and translations with a compatible local chat model. A translation sends only the library selection and requested language to the local server. Your personal notes stay in your notebook. Output quality and language coverage depend on the installed model.

**Content.** The twelve guided strands live in `curriculum/`. The further three-part school and university courses live in `courses/`, and original reading editions live in `books.json`. The first-card audio is included in the built page. Recreating the audio assets is optional and uses local eSpeak and FFmpeg via `tools/generate-card-audio.py`.

[Return to the project](../README.md)
