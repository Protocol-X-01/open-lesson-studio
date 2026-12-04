# Open Lesson Studio

An independent classroom for home and distance learning. Open **index.html** in a modern browser to study without an account, an internet connection or an AI model. To move the classroom to another computer, copy that single file.

## Study a lesson

Pick a subject and a level. Read the example, try both checks and explain your thinking in your own words or aloud. Every choice has written feedback. Hints, retries and self-checks work offline. Pick any of the eight fictional teachers to appear in your lesson. Changing a portrait preserves your work.

**My lesson pace** can adapt as you go. Asking for a hint or trying two different incorrect answers brings the hint or worked example alongside the question. Two unaided correct checks in one subject can put practice first in the next fresh lesson you open there. You can also choose Step by step, Practice first or Full lesson. Reading time and pauses do not affect these choices.

Use **Meet** on the teacher card to open the illustrated learning companion. Each of the eight teachers can wave, point to a worked example or hint, nod at an answer and wait for you to continue. The controls let you turn movement off or replay a gesture. The classroom follows your system’s reduced-motion preference initially.

Open **My notebook & printing**, choose **New notebook** and enter a nickname. Each learner can save their own teacher, lesson, pace, checks, reflections and one question to revisit. Use **Save my place** after changes. On the next visit, choose the nickname again. The teacher uses it to greet you on this device. The shared notebook still opens existing saves from the original classroom. A notebook is local to the browser and device, and its contents are visible to anyone using that browser profile. You can clear the saved place or forget a named notebook.

**Ask a study question** looks for passages in the 72 written lessons, across subjects. Results identify the source lesson and level. Use **Keep this question**, then **Save my place**, to revisit it later. For an open-ended explanation, take the same question to the optional local AI teacher.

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

When you press Ask, the tutor receives your question, selected teacher, pace, level and the current written lesson as reference. For a follow-up, tick **Include my last question and its answer** to give the model the preceding exchange (up to 2,400 characters of the answer). The teacher uses the notebook nickname locally. Your saved answers and reflections stay in your notebook. Generated replies are labelled and can make mistakes. The classroom server binds to the loopback interface and does not save questions or answers. Any model installation and its hardware requirements are separate from the classroom.

## Build and verify

The repository includes the built classroom. To edit the source, change the teaching units under `curriculum/`, then run:

```sh
node build.mjs
node --test test.mjs server.test.mjs profiles.test.mjs
```

The build embeds the teacher portraits, authored lessons, styles and interactions in the single HTML file. Each lesson has a worked example, two multiple-choice checks with specific feedback, a teach-back prompt, two self-check criteria and a takeaway. The tests validate the lesson structure, offline packaging and local tutor request handling.

[See the virtual teacher move](examples/teacher-in-motion.gif) · [Teacher portraits](examples/teachers.png) · [Historical sources and further reading](SOURCES.md)
