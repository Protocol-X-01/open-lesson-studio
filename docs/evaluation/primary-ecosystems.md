# Upper-primary ecosystems rehearsal

**England Year 4** follows food from bramble to caterpillar to great tit and asks learners to compare sightings after a change to a hedge. The final activity uses short, repeatable observations without disturbing wildlife. [Course guide](../subjects/science.md#course-ks2-follow-feeding-links-in-a-woodland) · [England Year 4 science](https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study#year-4-programme-of-study)

**California Grade 5** distinguishes light energy from the materials a plant takes in, then follows matter through feeding, waste and decomposition. Learners draw a model with more than one route back to the surroundings. The lesson supplies invented observations and measurements. [Course guide](../subjects/science.md#course-ks2-follow-matter-through-a-garden) · [California 5-LS1-1](https://www2.cde.ca.gov/cacs/id/web/29040) · [California 5-LS2-1](https://www2.cde.ca.gov/cacs/id/web/29041)

## First rehearsal at `59a932d`

- Chromium used both extracted downloads offline at 320 CSS pixels. Keyboard tests covered all six lesson and workbook routes, tentative answer requests, reading the model, two misconception and rethink routes per transfer task, and opening worked explanations after an attempt. Workbook checks confirmed that questions and worked answers appear in separate sections.
- Each course has three recorded lessons and a choice of eight recorded teacher explanations for its opening lesson. The 22 new recordings decoded and played in both downloads. Both downloads retained the same 2,124 existing recordings and reproduced byte for byte across two builds.
- Both downloads served six distinct review questions on each of three simulated review days. A separate local speech test transcribed one synthetic England question and one synthetic California question, then routed each to the corresponding teacher after explicit confirmation. The questions were about which way the feeding arrow points and whether light becomes plant matter.
- Independent learner and educator observation, human listening and physical-device checks are pending for this revision.

## Fresh questions for an observer

For a structured before, immediate and delayed assessment of any one lesson, use the [independent ecosystems pilot](primary-ecosystems-pilot.md) and [learner cards](primary-ecosystems-learner-cards.md).

Give the learner one prompt at a time. Ask them to describe how they decided. Record any prompt they needed and ask for a fresh explanation on a later visit.

1. **England.** A blackbird eats a slug, and the slug eats a lettuce leaf. Draw the two feeding arrows and explain how the slug can appear on both sides of a link. You saw fewer slugs after some leaves fell, but the second visit was much drier. What could you change about your next observations?
2. **California.** A bean seedling grows in a pot. Your model already shows water entering through the roots. Add the material the leaves take from the air and show light separately. A snail eats a leaf and leaves droppings. Show two different routes matter can take back to the surroundings.

### What to listen for

- England. Arrows run from leaf to slug to blackbird. The slug receives food in one link and supplies it in another. The observation gives a difference in sightings. Repeated visits of similar length under comparable conditions would help distinguish effects of moisture from effects of the fallen leaves.
- California. Carbon dioxide and water supply material. Light supplies energy. A route through respiration to the air and a route through droppings and decomposition back to the surroundings are examples. Let the learner use everyday terms if they explain where the matter goes.

## What the teachers do with an unfamiliar question

The four later lessons now have written discussions, with a follow-up from each teacher. A learner can compare two teachers’ approaches, return to the same task, and choose when to check their answer.

| Learner question | What the written discussion asks the learner to do |
| --- | --- |
| Can the same animal act as predator and prey? | Describe the bird in each of two feeding links and check who takes the food in each link. |
| Does one lower count show that the habitat change caused a fall in animal numbers? | Separate the sightings from possible explanations, then plan two comparable watches. |
| How can matter leave an animal without something eating it? | Add outgoing arrows for matter the animal releases and compare the result with a feeding diagram. |
| Has leaf matter disappeared when the leaf breaks down? | Model more than one destination, including soil, air and decomposers. |

[England Year 4 science and working scientifically](https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study#year-4-programme-of-study) · [NGSS 5-LS2-1](https://www.nextgenscience.org/pe/5-ls2-1-ecosystems-interactions-energy-and-dynamics)

### Local model comparison

The `ef87809` Spoken Classroom download sent eight synthetic lesson questions and eight follow-ups to Qwen 2.5 1.5B Q4_K_M in local Ollama. One generated answer wrongly named the sparrowhawk as the animal eaten in the lesson’s chain. Another used a lower count after cutting as evidence for the cause without checking how the observations compared. A California answer invented an owl eating its own droppings. The two opening decomposition replies identified ways matter could return to the surroundings. This was one unseeded sample.

With the same local model available, the updated extracted Spoken Classroom returned 96 written replies across the four lessons. Each teacher answered an opening question, offered their own approach, and returned to the lesson’s shared explanation. A separate story-title request reached the model in both downloads. These results cover the sampled questions and follow-ups.

To reproduce the comparison, select a local chat model and run `node tools/check-ecosystem-dialogue.mjs http://127.0.0.1:PORT --baseline` against the earlier download. Run the command without the flag against the updated download.

Both extracted downloads passed the keyboard journey at 320 CSS pixels. The check tried tentative answers, two misconception retries per transfer task, all eight recorded approaches in every lesson, and the return to the original question. Written work stayed on the lesson and the review plan stayed unchanged during discussion. Eighteen delayed-review questions still passed on simulated days 1, 4 and 11. The 32 new recordings played in both editions and 2,146 earlier recordings matched byte for byte. Both archives reproduced byte for byte.

Six synthetic microphone questions, one per lesson, reached the intended written discussion only after transcript confirmation and a separate **Ask**. One transcript needed a manual edit. Another had a pluralisation error and still matched the intended question. The selected teacher read the response in each case. These checks used synthetic speech. Physical playback and independent evaluation remain open.
