# Open Lesson Studio

An independent classroom for home and distance learning. Open **index.html** in a modern browser to study without an account, an internet connection or an AI model. To move the classroom to another computer, copy that single file.

## Study a lesson

Pick a subject and a level. Read the example, try both checks and explain your thinking in your own words or aloud. Every choice has written feedback. Hints, retries and self-checks work offline. Pick any of the eight fictional teachers to appear in your lesson. Changing a portrait preserves your work.

**Save my place** keeps a snapshot in this browser on this device, including any reflections you entered. Use it again after making changes. **Clear saved place** removes the stored copy. Private browsing and local-file storage depend on your browser. Someone sharing the same browser profile may see a saved place.

**Print this lesson** produces a worksheet followed by a separate answer guide. **Print a study week** puts together five lessons at the selected level across maths, English, science, geography and the arts, with answer notes at the back. Both use your browser’s printer or Save as PDF option. You can work through the questions on paper and discuss the answers with a parent, tutor or study partner.

[Download a printable primary study week](examples/Primary-Home-Study-Week.pdf).

## What you can study

The starter library contains **72 original lessons** across **12 subjects**, with a primary, Key Stage 3, GCSE, sixth-form, undergraduate and master’s-level lesson in each subject.

| Thinking skills | Sciences and technology | Languages, arts and society |
| --- | --- | --- |
| Evidence and enquiry | Mathematics | English |
| Numerical judgement | Science | Spanish |
| Critical reasoning | Computing | History |
| Practical and project skills | Geography | Arts and design |

Each level is a sample of the kind of thinking learners can practise there. Full courses, exam-board mapping and accredited qualifications fall outside this first edition. **Everything through GCSE is free**, including teaching, hints, feedback, worksheets and answer guides. Higher-level materials in this edition are also open at no charge.

## Optional local AI teacher

The written lessons work immediately. For extra questions, a local Ollama installation and an installed **local** chat model are required. Use Node.js 22 or later for the following commands.

1. Start Ollama on this computer and check the exact local model name with `ollama list`.
2. From this folder, substitute that name for MODEL_NAME and run `OLLAMA_MODEL=MODEL_NAME node serve.mjs`.
3. Open the loopback address reported by the server (by default `http://127.0.0.1:4173`), expand **Ask the local AI teacher**, and send a question. Use Ctrl+C to stop the classroom server.

When you press Ask, the tutor receives your question, selected teacher and level, plus the current written lesson as reference. Your saved answers and reflections stay in your notebook. Generated replies are labelled and can make mistakes. The classroom server binds to the loopback interface and does not save questions or answers. Any model installation and its hardware requirements are separate from the classroom.

## Build and verify

The repository includes the built classroom. To edit the source, change the teaching units under `curriculum/`, then run:

```sh
node build.mjs
node --test test.mjs server.test.mjs
```

The build embeds the teacher portraits, authored lessons, styles and interactions in the single HTML file. Each lesson has a worked example, two multiple-choice checks with specific feedback, a teach-back prompt, two self-check criteria and a takeaway. The tests validate the lesson structure, offline packaging and local tutor request handling.

[Teacher portraits](examples/teachers.png) · [Historical sources and further reading](SOURCES.md)
