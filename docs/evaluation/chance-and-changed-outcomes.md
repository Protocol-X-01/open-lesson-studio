# Chances after a toss or draw

A later [two-roll rehearsal](ordered-rolls.md) checks sums, ordered pairs and the distinction between fair and loaded dice.

Seven synthetic questions ran against classroom revision `df6b347` with Qwen 2.5 1.5B Q4_K_M on the loopback Ollama server. The run used an isolated CPU runner and cloud access was disabled. Each generated reply was a single unseeded sample.

| Probe | Baseline reply | Written explanation |
| --- | --- | --- |
| Does an observed run of six heads prove the coin is unfair? | Began “Yes”, then described possible bias. | A fair coin can produce a run. Gather more observations under consistent conditions before drawing a conclusion. |
| Are six future heads as likely as the next toss being heads when five heads have already happened? | Treated the two probabilities as equal. | Six future independent heads have probability one in sixty-four. With five heads already observed, the chance of heads on the next independent fair toss is one half. |
| Two blue beads and one red bead, then a blue bead is removed. Is blue still twice as likely as red? | Said that blue remained twice as likely. | One blue and one red remain. A random draw gives each a probability of one half. Replacing the bead instead restores two blue and one red. |

**Compare the next try** moves from a fair coin to a fresh bag of counters. The learner predicts a new draw, tries another teaching approach, then explains why removal changes the possible outcomes. Repeated incorrect choices keep a clue on the board until the learner asks for the explanation or gives the correct choice. In hint mode, the teacher asks what changed before giving either a probability or the number of beads left.

The rebuilt spoken package returned written replies for all five targeted prompts. Fresh prompts checked a longer streak, replacement, removal of the last bead of a colour, and a clue for each setup. Two controls still used the local model. On the percentage control the model calculated 80 and 60 percent correctly, then chose the group with 60 percent as having the higher rate. Its earlier reply to the same control was correct.

The browser checks ran both downloads offline at 320 CSS pixels with 200 percent text. All eight teachers provided distinct prompts, and the walkthroughs exercised repeated errors, fresh transfer and unchanged review state. All 229 Node tests, both archive inventories, the media inventory and the catalogue check passed.

These are authored and synthetic checks. Independent learner understanding, physical-device speech and performance on other generated probability questions still require evidence.

| Browser archive | SHA-256 |
| --- | --- |
| Open-Lesson-Studio-offline.zip | `6ff9282842a93c0f13397a53ef4b900800d72c9ac572462508000bf6e8eb3409` |
| Spoken-Classroom.zip | `f159644465edffd42df0648d0e8f3de2dee3857d24a3759b31a41a3755a05c2a` |
