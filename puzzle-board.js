// In-memory manipulatives. Only authored shapes, labels and bounded counters
// enter the drawing. No learner text, progress records or network requests.
const studioBoard = (() => {
  const el = key => document.getElementById('puzzle-' + key);
  const board = el('board');
  const ink = '#163e33', mint = '#8edabb', gold = '#ffcc68', paper = '#fffdf3';
  const repeat = (n, draw) => Array.from({length:n},(_,i) => draw(i)).join('');
  const line = (d, stroke = ink, width = 2) =>
    `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none" stroke-linecap="round"/>`;
  const box = (x,y,w,h,fill = paper,r = 2) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}" stroke="${ink}" stroke-width="1.6"/>`;
  const dot = (x,y,r,fill) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ink}" stroke-width="2"/>`;
  const label = (x,y,text) => `<text x="${x}" y="${y}" text-anchor="middle">${text}</text>`;
  // Each action returns a fresh pair of counters. A control at a boundary
  // remains focusable so keyboard users keep their place in the experiment.
  function rhythm(beats, countTaps) {
    const word = bit => bit === '1' ? 'tap' : 'rest';
    return {
      title: countTaps ? 'Mark each tap' : 'Trace the beat',
      guide: 'Play the rhythm from the start, or use Next beat and Previous beat to trace it. Tap on a dot and keep time silently on a dash.',
      beats,
      actions: ['Next beat','Previous beat'],
      ask: n => n===beats.length ? (countTaps ? 'Which marks belong in your total?' : 'Where did you keep time without tapping?') :
        beats[n-1]==='0' ? 'What did your hands do during that space?' : 'Will you tap or rest on the next beat?',
      update: (n,_,action) => [Math.max(0, Math.min(beats.length,n + (action ? -1 : 1))),0],
      draw(n) {
        const w = 276 / beats.length;
        const shapes = repeat(beats.length,i => {
          const x = 22 + (i+.5)*w;
          return box(x-w/2+2,34,w-4,56,i+1 === n ? gold : paper,7) +
            label(x,113,i+1) + (i >= n ? '' : beats[i] === '1' ?
              dot(x,62,10,ink) : line(`M${x-9} 62h18`,ink,4));
        });
        return [shapes, n ? 'Beat ' + n + ' of ' + beats.length + '. So far, ' +
          [...beats.slice(0,n)].map(word).join(', ') + '.' : beats.length + ' spaces. Start on the left.'];
      }
    };
  }
  function route(round,variation) {
    const stops = variation ? ['Shop','Pond','Bridge','Park'] :
      round ? ['Gate','Tree','Pond','Bench'] : ['Gate','Tree','Bench'];
    const last = stops.length - 1;
    return {
      title:'Walk the map', guide:'The outward walk goes left to right. Begin the return at the last stop.',
      actions:['Walk back','Walk out'],
      ask: n => n ? 'What will you reach if you take one more step back?' : 'Can you describe the whole return journey now?',
      update:(n,_,action) => [Math.max(0,Math.min(last,n + (action ? 1 : -1))),0],
      draw(n) {
        const path = line('M40 71H280',ink,6) + line('M40 71H280',mint,2);
        const shapes = repeat(stops.length,i => {
          const x = 40 + i*240/last;
          return dot(x,71,n===i ? 12 : 7,n===i ? gold : paper) + label(x,107,stops[i]) +
            (n===i ? line(`M${x} 18v30m-9 -9l9 9 9 -9`,ink,4) : '');
        });
        return [path + shapes, stops.join(', ') + '. You are at the ' + stops[n].toLowerCase() + '.'];
      },
      initial:[last,0]
    };
  }
  function strips(round,variation) {
    const top = variation ? 8 : 2, bottom = variation ? 12 : round ? 6 : 4;
    return {
      title:'Shade the strips',
      guide:'Add one shaded piece at a time. After the last piece, the next press clears that strip.',
      actions:['Shade top','Shade bottom'],
      ask: (a,b) => {
        if (!a || !b) return 'Try shading the other strip. Where should you stop?';
        if (a===top/2 && b===bottom/2) return 'Both strips are half shaded. Compare where the shading ends.';
        return 'Trace the pieces in each strip. Have you shaded the parts you meant to?';
      },
      update:(a,b,action) => action ? [a,(b+1)%(bottom+1)] : [(a+1)%(top+1),b],
      draw(a,b) {
        const row = (y,n,t,fill) => {
          const width = 264 / (variation ? 12 : n);
          return repeat(n, i => box(28 + i*width,y,width,32,i<t ? fill : paper,0) +
            (i<t ? line(`M${34+i*width} ${y+24}l${width-12} -16`) : ''));
        };
        return [row(24,top,a,mint) + row(83,bottom,b,gold),
          (variation ? 'Same size squares. ' : 'Equal length strips. ') +
          'Top, ' + a + ' of ' + top + ' shaded. Bottom, ' + b + ' of ' + bottom + ' shaded.'];
      }
    };
  }
  const toggle = (a,b,action) => action ? [a,1-b] : [1-a,b];
  function cups(round,variation) {
    return {
      title:'Compare the cups',
      guide:'Keep the sugar cubes and water amounts equal. Change cup B. Which differences would affect your test?',
      initial:variation ? [0,1] : [1,round],
      actions:['Change heat','Change stirring'], update:toggle,
      ask: (heat,speed) => heat && speed ? 'How could you tell which change mattered?' :
        !heat && !speed ? 'What could you learn if both cups were treated the same way?' :
        'What single difference could you investigate now?',
      draw(heat,speed) {
        const cup = (x,warm,fast) =>
          label(x,19,warm ? 'Warm' : 'Cold') + box(x-43,36,86,64,warm ? '#ffd6a0' : '#bce5ef',9) +
          line(`M${x-45} 29v64q0 9 9 9h72q9 0 9 -9v-64`,ink,3) +
          box(x-27,74,18,18) + line(`M${x+7} 74l21 -49`,ink,5) +
          repeat(fast ? 3 : 1,i => line(`M${x-24} ${48+i*7}q21 6 42 0`)) +
          label(x,126,(x===80 ? 'A' : 'B') + (fast ? ' · Fast' : ' · Slow'));
        return [cup(80,0,0)+cup(240,heat,speed),
          'A is cold, stirred slowly. B is ' + (heat ? 'warm' : 'cold') + ', stirred ' +
          (speed ? 'quickly.' : 'slowly.')];
      }
    };
  }
  function beams(round,variation) {
    return {
      title:'Trace the light',
      guide:variation ? 'Both torches point at the same spot. Try a card in each path.' :
        'The torch points at a wall. Move the coaster across the light path.',
      initial:[round && !variation ? 1 : 0,0],
      actions:variation ? ['Toggle upper card','Toggle lower card'] : ['Move into beam','Move aside'],
      ask: (a,b) => variation && a!==b ? 'Trace the path without a card. Where does it lead?' :
        'What do you predict will happen if you move the ' + (variation ? 'upper card?' : 'coaster?'),
      update:variation ? toggle : (_,__,action) => [action ? 0 : 1,0],
      draw(a,b) {
        const ray = (y,blocked) => {
          const mid = (y+70)/2;
          return box(12,y-10,40,20,mint,5) + box(49,y-15,10,30,ink) +
            line(`M60 ${y}L${blocked ? '170 '+mid : '280 70'}`,'#ad5400',7) +
            line(`M60 ${y}L${blocked ? '170 '+mid : '280 70'}`,gold,3) +
            box(166,blocked ? mid-18 : y<70 ? 1 : 105,8,32,ink,3);
        };
        const light = !a || (variation && !b);
        const paths = variation ? ray(22,a)+ray(118,b) : ray(70,a);
        return [box(279,6,15,128,'#ced3c2') + paths + dot(281,70,11,light ? gold : ink),
          (variation ? 'Upper path ' + (a ? 'blocked' : 'open') + ', lower path ' + (b ? 'blocked' : 'open') :
            a ? 'Coaster in the path' : 'Coaster aside') + '. Wall spot ' + (light ? 'lit.' : 'dark.')];
      }
    };
  }
  function leaf(variation) {
    return {
      title:'Inspect a leaf',
      guide:'This is one example leaf. Compare what you can actually see from different views.',
      actions:['Toggle magnifier','Turn leaf over'], update:toggle,
      ask: (zoom,back) => back ? 'What changed when you looked at the other side?' :
        zoom ? 'Which details can you describe now?' : 'What might you have missed at first?',
      draw(zoom,back) {
        const shape = '<path d="M43 101Q76 -15 279 32Q201 156 43 101Z" fill="#b5db91" stroke="#163e33" stroke-width="2"/>';
        const veins = line('M22 112Q127 65 262 37',ink,3) +
          line('M90 85L103 46M127 71L170 104M164 60L189 31M205 50L224 62') +
          line('M127 71Q132 51 141 43') +
          (zoom || back ? line('M141 43L159 33M150 38L149 29') : '');
        const lens = zoom ? dot(216,66,48,paper) + line('M248 102l29 26',ink,9) +
          (variation ? (back ? line('M185 82L244 45') : dot(216,66,13,'#643d25')) :
            line('M190 98Q209 55 249 44M218 60L215 28M232 51L251 62',ink,3)) : '';
        const detail = variation ? (back ? 'No dark spot on the back.' : 'A dark brown spot on the front.') :
          zoom ? 'The fine line divides into smaller lines.' : back ? 'Fine branches stand out on this side.' :
            'One fine line becomes hard to see.';
        return [shape + veins + (variation && !back ? dot(215,68,5,'#643d25') : '') + lens,
          (back ? 'Back' : 'Front') + (zoom ? ', magnified. ' : ', normal view. ') + detail];
      }
    };
  }
  function pocket(round,variation) {
    const items = ['Pea','Green bead','Football'];
    return {
      title:'Try a story clue',
      guide:variation ? 'Compare a pea and a bead. Imagine a thread passing through the object.' :
        round ? 'Which objects could be round and green?' : 'Compare each object with the tiny pocket opening.',
      actions:['Change object',variation ? 'Toggle thread' : 'Move object'],
      ask: (i,moved) => variation ? 'Which object already has a hole for thread?' :
        moved ? 'Could this object be hidden inside the pocket?' : 'What else would fit the same clue?',
      update:(i,moved,action) => action ? [i,1-moved] : [(i+1)%(variation ? 2 : 3),moved],
      draw(i,moved) {
        const large = i===2, r = large ? 47 : 12;
        const x = moved && !variation ? 226 : 80;
        const y = moved && !variation && !large ? 76 : 57;
        const shape = dot(x,y,r,large ? paper : '#8fce65') +
          (i===1 ? dot(x,y,4,ink) : large ? line(`M${x-43} 57h86M${x} 12v90`) : '');
        const pocket = '<path d="M206 52h40v36l-20 13-20-13z" fill="#ffd588" stroke="#163e33" stroke-width="2"/>' +
          line('M206 52h40',ink,5);
        const thread = line('M17 73Q58 51 80 57T143 46','#963647',3);
        return [pocket + shape + (variation && moved ? thread : '') + label(80,129,items[i]) + label(226,129,'Pocket'),
          items[i] + (large ? ', white, wider than the pocket opening.' : ', round and green, narrower than the opening.') +
          (variation && moved ? ' Imagine a thread through it. Would it need a new hole?' :
            moved ? large ? ' At the opening.' : ' Inside the pocket.' : ' Beside the pocket.')];
      }
    };
  }

  let tool, state, key, explored;
  function drawSketch(drawing) {
    el('sketch').innerHTML = '<svg viewBox="0 0 320 140" focusable="false">' + drawing + '</svg>';
  }
  function render(ask) {
    const [drawing,description] = tool.draw(...state);
    drawSketch(drawing);
    el('observation').textContent = description + (ask ? ' ' + tool.ask(...state) : '');
  }
  function previewBeat(beat) {
    if (tool?.beats) drawSketch(tool.draw(beat ?? state[0])[0]);
  }
  function change(action) {
    document.dispatchEvent(new Event('studio:drawing-change'));
    const previous = state[0];
    state = action === 'reset' ? tool.initial || [0,0] : tool.update(...state,action);
    explored = action !== 'reset';
    render(explored);
    if (explored && state[0] !== previous && tool.beats?.[state[0] - 1] === '1') {
      document.dispatchEvent(new Event('studio:drawing-tap'));
    }
  }
  function clear() {
    board.open = false;
    board.hidden = true;
    tool = state = key = explored = undefined;
    for (const part of ['sketch','observation','tool','guide','a','b']) el(part).replaceChildren();
  }
  function start(name, round, variation, beats, previous) {
    const tools = {
      Maya: () => rhythm(beats,true),
      Robin: () => rhythm(beats,false),
      Alex: () => strips(round,variation),
      Daniel: () => route(round,variation),
      Anika: () => cups(round,variation),
      Samira: () => beams(round,variation),
      Rafael: () => leaf(variation),
      Elena: () => pocket(round,variation)
    };
    tool = tools[name]();
    key = name + '/' + round + '/' + variation;
    const restore = previous?.key === key;
    state = restore ? previous.state : tool.initial || [0,0];
    el('tool').textContent = tool.title + ' with ' + name;
    el('guide').textContent = tool.guide;
    el('a').textContent = tool.actions[0];
    el('b').textContent = tool.actions[1];
    el('play-rhythm').hidden = !tool.beats;
    explored = restore && previous.explored;
    render(explored);
    board.hidden = false;
    board.open = restore && previous.open;
  }
  function back() {
    document.querySelector('#teacher-decisions button')?.focus();
  }
  function command(raw) {
    if (!tool) return false;
    const action = tool.actions.findIndex(text => text.toLowerCase() === raw);
    if (raw === 'back to choices') { back(); return true; }
    if (action < 0 && !['show me','show the drawing','reset drawing','hear the drawing'].includes(raw)) return false;
    board.open = true;
    if (action >= 0 || raw === 'reset drawing') change(action < 0 ? 'reset' : action);
    if (raw === 'hear the drawing') el('read').click();
    el('tool').focus();
    board.scrollIntoView({block:'nearest'});
    return true;
  }
  el('a').onclick = () => change(0);
  el('b').onclick = () => change(1);
  el('reset').onclick = () => change('reset');
  el('return').onclick = back;
  board.ontoggle = () => {
    if (!board.open) document.dispatchEvent(new Event('studio:drawing-change'));
    else if (!board.hidden) document.dispatchEvent(new Event('studio:drawing-open'));
  };
  return {start,clear,command,previewBeat,snapshot:() => tool && {key,state,explored,open:board.open}};
})();
