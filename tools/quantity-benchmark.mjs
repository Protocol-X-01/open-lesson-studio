// Independent questions, no course solution or learner state sent.
const origin = 'http://127.0.0.1:' + (process.env.PORT || 4178);
for (const [question,mode = 'auto'] of [
  ['What is 0.7 minus 0.55?'],
  ['What is 5 + 3 × 4?'],
  ['How many square centimetres are in 0.25 square metres?'],
  ['Convert 3.5 feet to inches.'],
  ['How many minutes are in 1.75 hours?'],
  ['Is 2 cubic metres equal to 200 cubic centimetres?', 'check'],
  ['What is 12.5% of 96?', 'hint'],
  ['Convert 250 centimetres to square metres.']
]) {
  const context = {question,mode,teacher:'Maya',subject:'Mathematics',level:'Primary'};
  const response = await fetch(origin + '/api/tutor',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(context)});
  if (!response.ok) throw Error('Tutor returned ' + response.status);
  console.log(JSON.stringify({...context,...await response.json()}));
}
