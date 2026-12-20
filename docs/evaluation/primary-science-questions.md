# Primary life science questions

## Local tutor rehearsal · 20 December 2026

The replay used 15 synthetic questions with Qwen2.5 1.5B Instruct Q4_K_M on CPU in a loopback-only Ollama 0.34.0 instance. It compared the classroom at `d491ca2` and the equivalent spoken download at `3fbcea3` with the rebuilt spoken download. The sample included typed independent questions and questions from related England and California lessons.

| Learner question | What the replay checked |
| --- | --- |
| A seedling in dim light is taller and paler. Did it grow better? | Compare leaf colour and new leaves as well as height. In hint mode, ask what else to record before explaining. |
| Two growing conditions differed. Did one cause the result? | The comparison cannot isolate the effect. Ask which condition to keep the same in a repeat. |
| I saw no woodlice on one visit. Do they ever live there? | Record what was observed on that visit and look again. |
| A paper windmill spins in the wind. Is it alive? | The moving air pushes it. Movement alone cannot establish that something is alive. |
| A bird eats a caterpillar. Which way does the arrow point? | Read it as “is food for”, from caterpillar to bird. |
| One plant grew more than another. What caused it? | Ask how growth was measured and what differed in the setup before suggesting a cause. |

The baseline endorsed the moving windmill as alive and described one of the two changed conditions as the cause of a growth difference. It also named the caterpillar as the eater while pointing the arrow the correct way. The rebuilt download served ten written lesson replies and one clarification across the targeted questions, including three fresh phrasings. The other four prompts still reached the model. They covered an exact leaf-count comparison, a creative writing request, an open plant diagnosis and an open habitat question.

Both offline downloads were exercised in Chromium at 320 CSS pixels. The dialogue check covered the height hint, a fresh leaf-count problem, repeating a wrong choice, trying another explanation, and checking the reasoning before the worked result. Automated tests exercised distinct follow-ups from all eight teachers for each of the five authored topics. The rehearsal used synthetic inputs and provides no learner outcome, physical-device or human listening evidence for this revision.

The [England science programme](https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study) specifies food chains and identifying living things. The [University of Minnesota Extension lighting guide](https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/lighting-for-indoor-plants) describes pale leaves and long, thin stems under insufficient light.

## Read-aloud voice test

The [Android rehearsal](android/science-dialogue-61f0a38.md) checks the same authored dialogue, its regional lessons and requests to the installed offline speech service.

An offline Chromium fixture offered two local voices for each accent. Maya and Robin gave different clues for the seedling transfer. Within each curriculum, both teachers’ replies went to the same device voice. The England replies used British English and the California replies used American English in the fixture.

A separate offline render used the existing Kokoro profiles to record the same coaching step and its two choices for all eight teachers in both accents. The 16 distinct MP3s total 777,298 bytes. The renders are private evaluation samples. They establish that the existing profiles can produce audio for this step. Classroom playback, pronunciation, listening quality and distribution rights for these recordings still need their own checks.

## Recorded teacher approaches

The two browser downloads now include 80 recordings for **Another way** across the five written conversations. Each recording uses the selected teacher's England or California voice for the coaching, the two choices and the available spoken follow-ups. The classroom selects a recording when those words match the displayed reply. Unrecorded replies can still use the matching offline device accent or the optional local speech service.

Chromium started all 80 recordings from each extracted download at 320 CSS pixels with networking disabled. The check also exercised auto-read with Robin, manual stop, an England-to-California switch during playback, and the device voice for the unrecorded seedling hint. The Android staging command copied all 1,531 classroom recordings. With the staged files and a simulated Android speech bridge, Chromium played Robin's recording in both regions and sent the unrecorded hint to the bridge with the corresponding locale. The [installed Android rehearsal](android/science-voices-c117224.md) identified Maya's two seedling recordings from the emulator audio. Human listening and distribution review remain open.
