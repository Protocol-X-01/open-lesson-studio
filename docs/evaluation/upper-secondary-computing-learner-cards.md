# Computing transfer cards

Work from the card you are given. You can speak, type, draw a table or use paper. Show how you checked your answer.

## England

### Rule · A

A greenhouse fan runs only when the room is hot, the mains power is on and the maintenance switch is off. Write a rule using AND and NOT. A programmer forgets the NOT and uses the maintenance switch directly. Give one set of switch readings that exposes the fault and show what each rule does.

### Rule · B

A planetarium projector lights only when a show is scheduled and the door is shut. A Stop switch must keep it dark. Write a rule using AND and NOT. A programmer forgets the NOT and uses Stop directly. Give one set of readings that exposes the fault and show what each rule does.

### Rule · C

An irrigation pump starts only when the soil is dry and the tank is ready. A frost warning must keep it off. Write a rule using AND and NOT. A programmer forgets the NOT and uses the frost warning directly. Give one set of readings that exposes the fault and show what each rule does.

### Fault · A

A help light should turn on if the desk button or the wall button is pressed. A faulty program turns it on only if both are pressed. Give one test that exposes the fault and one test that passes both versions. Show the two outputs for each test and explain what the passing test tells you.

### Fault · B

A lift model should move only when the request signal and the door-closed signal are both on. A faulty program moves if either is on. Give one test that exposes the fault and one test that passes both versions. Show the two outputs for each test and explain what the passing test tells you.

### Fault · C

A shop bell should ring when either entrance sensor is active. A faulty program reads only the front sensor. Give one test that exposes the fault and one test that passes both versions. Show the two outputs for each test and explain what the passing test tells you.

### Priority · A

A model workshop door shows exactly one status. If Locked is on, show LOCKED. Otherwise, show OPEN if Requested is on. Show WAIT if neither is on. The machine checks Requested first and stops at the first match. Show the current and corrected status with both flags on, then give the corrected status for each of the other three combinations. Explain how to repair the branch order.

### Priority · B

A scoreboard shows exactly one status. If Reset is on, show CLEAR. Otherwise, show POINT if Scored is on. Show HOLD if neither is on. The machine checks Scored first and stops at the first match. Show the current and corrected status with both flags on, then give the corrected status for each of the other three combinations. Explain how to repair the branch order.

### Priority · C

A model barrier shows exactly one status. If Stop is on, show STOP. Otherwise, show GO if Green is on. Show WAIT if neither is on. The machine checks Green first and stops at the first match. Show the current and corrected status with both flags on, then give the corrected status for each of the other three combinations. Explain how to repair the branch order.

## California

### Trace · A

A loop starts with a total of zero and adds the number of returned kits from each shelf. The counts in order are 5, 0, 3, and 2. Write the running total after every shelf. If no shelves are listed, what total is returned and how many iterations run? Explain how that differs from a list with one shelf that has zero kits.

### Trace · B

A loop starts with a total of zero and adds the number of seedlings in each tray. The counts in order are 0, 4, 3, and 5. Write the running total after every tray. If no trays are listed, what total is returned and how many iterations run? Explain how that differs from a list with one tray that has zero seedlings.

### Trace · C

A loop starts with a total of zero and adds the number of parcels in each bin. The counts in order are 2, 6, 4, and 0. Write the running total after every bin. If no bins are listed, what total is returned and how many iterations run? Explain how that differs from a list with one bin that has zero parcels.

### Capacity · A

A kit station has counts of 2, 0, and 4. **Sum kits** returns their total. **Check room** takes a total and a limit of 6. It returns **Fits** if the total is at most 6 and **Extra box** otherwise. Show the return value of **Sum kits** and the result of passing it to **Check room**. Then give one direct test of **Check room** that would catch a version that always returns **Fits**, and explain why testing it on its own helps.

### Capacity · B

A greenhouse has counts of 3, 5, and 0. **Sum pots** returns their total. **Check room** takes a total and a limit of 8. It returns **Fits** if the total is at most 8 and **Extra tray** otherwise. Show the return value of **Sum pots** and the result of passing it to **Check room**. Then give one direct test of **Check room** that would catch a version that always returns **Fits**, and explain why testing it on its own helps.

### Capacity · C

A parcel station has counts of 0, 4, and 3. **Sum parcels** returns their total. **Check room** takes a total and a limit of 7. It returns **Fits** if the total is at most 7 and **Extra cart** otherwise. Show the return value of **Sum parcels** and the result of passing it to **Check room**. Then give one direct test of **Check room** that would catch a version that always returns **Fits**, and explain why testing it on its own helps.

### Missing · A

A book cart holds at most 6 boxes. The 2 p.m. count is 4, the 3 p.m. count is blank and the 4 p.m. count is a confirmed 0. What message and capacity result should the planner show now? Later the 3 p.m. count is confirmed as 2. Give the final total and decision. Explain why a blank and a confirmed zero should be handled differently.

### Missing · B

A food trolley holds at most 8 crates. The 9 a.m. count is blank, the 10 a.m. count is a confirmed 0 and the 11 a.m. count is 5. What message and capacity result should the planner show now? Later the 9 a.m. count is confirmed as 4. Give the final total and decision. Explain why a blank and a confirmed zero should be handled differently.

### Missing · C

A supply cart holds at most 7 bags. The 1 p.m. count is a confirmed 0, the 2 p.m. count is 6 and the 3 p.m. count is blank. What message and capacity result should the planner show now? Later the 3 p.m. count is confirmed as 1. Give the final total and decision. Explain why a blank and a confirmed zero should be handled differently.
