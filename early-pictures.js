// Two quiet turns for a child and a grown-up. All the drawings use the same
// coordinates as their answer keys. A tap describes the picture alone.
(() => {
  'use strict';
  const id = name => document.getElementById(name);
  const panel = id('picture-play'), hear = id('picture-hear'), next = id('picture-next');
  const buttons = [...id('picture-options').children];
  const drawing = (body, view = '0 0 320 150') =>
    '<svg aria-hidden="true" viewBox="' + view + '" fill="none" stroke="#173650" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' + body + '</svg>';
  const arrow = right => '<path transform="translate(50 30) scale(' + (right ? 1 : -1) + ' 1)" fill="#ffc557" d="M-35 -9 H5 V-22 L36 0 5 22 V9 H-35Z"/>';
  const shapes = [
    '<circle cx="0" cy="0" r="22"/>',
    '<path d="M0 -24 L25 21 H-25Z"/>'
  ];
  const shape = (i,x,y,colour) => '<g transform="translate('+x+' '+y+')" fill="'+colour+'">'+shapes[i]+'</g>';
  const tree = '<path d="M80 128V87" stroke-width="10"/><path fill="#71c797" d="M80 59 Q95 59 107 98 Q107 111 80 111 Q53 111 53 98 Q65 59 80 59Z"/>';
  const house = '<path fill="#fff5c8" d="M215 87H265V128H215Z"/><path fill="#fa9267" d="M208 88L240 60 272 88Z"/><path fill="#629fd9" d="M232 128V105H248V128Z"/>';
  const landscape = '<rect width="320" height="150" fill="#d2f1ff" stroke="none"/><path fill="#9ad9a6" d="M-4 130Q160 114 324 130V155H-4Z"/>';
  function sky(right) {
    return landscape + tree + house + '<path transform="translate('+(right ? 240 : 80)+' 0)" fill="white" d="M-30 46C-58 46 -51 16 -30 22C-22 -1 10 -1 18 21C50 9 58 46 31 46Z"/>';
  }
  function wave(split) {
    const stroke = count => '<path stroke="#803979" stroke-width="7" d="M0 0' + ' q6 -32 12 0 t12 0'.repeat(count) + '"/>';
    return '<g transform="translate(16 75)">' + (split ? stroke(5) + '<g transform="translate(168 0)">'+stroke(5)+'</g>' : stroke(12)) + '</g>';
  }
  function scene(kind, second, solved) {
    const answer = Number(['stream','sky','buzz'].includes(kind) !== second);
    const side = answer ? 'right' : 'left', flip = '<g transform="translate(320 0) scale(-1 1)">';
    const names = ['Circle','Triangle'];
    switch (kind) {
      case 'stream':
      case 'roll': {
        const ball = kind === 'roll';
        const track = '<path fill="#ffc56b" d="M25 39L290 115V131L25 55Z"/>' +
          (ball ? '' : '<path d="M25 39V20M290 115V91" stroke-width="8"/>');
        const object = ball ? '<circle r="21" fill="#ff855e"/><path d="M-18 -10Q0 6 18 -10M0 -20V20"/>' :
          '<path fill="#398edb" d="M0 -29 Q-27 2 0 6 Q27 2 0 -29Z"/>';
        const spot = ball ? (solved ? '266 86' : '140 50') : (solved ? '269 102' : '140 48');
        return {answer, choices:['Left','Right'], icons:[arrow(false),arrow(true)],
          result:(ball?'The ball':'The water')+' has reached the lower end on the '+side+'.',
          art:drawing(landscape + (answer ? '<g>' : flip) + track + '<g transform="translate('+spot+')">'+object+'</g></g>')};
      }
      case 'leaf':
        return {answer, choices:names, icons:names.map((_,i)=>shape(i,50,30,'#ffda72')),
          art:drawing('<path fill="#8ad997" d="M14 74 Q145 -64 306 74 Q160 218 14 74Z"/>' +
            '<path stroke="#326b50" d="M160 148V12 M160 115L86 94 M160 115L234 94 M160 47L120 30 M160 47L200 30"/>' +
            (answer ? flip : '<g>')+'<path stroke-width="9" d="M160 83Q122 48 61 74"/><path d="M111 63L90 41 M130 68L103 82"/>' +
            '</g><circle cx="160" cy="83" r="10" fill="white"/>'+shape(0,56,74,'#ffda72')+shape(1,249,74,'#ffda72'))};
      case 'sky':
        return {answer, choices:['Tree','House'], icons:[tree,house].map((icon,i)=>'<g transform="translate(50 30) scale(.72) translate(-'+(i?240:80)+' -94)">'+icon+'</g>'),
          art:drawing(sky(!answer)+'<g transform="translate(0 159)">'+sky(answer)+'</g>','0 0 320 309')};
      case 'shade':
        return {answer, choices:names, icons:names.map((_,i)=>shape(i,50,30,'#173650')),
          art:drawing('<rect width="320" height="150" stroke="none" fill="#fff3c9"/><g transform="translate(160 75) scale(2.5)" stroke-width="2">'+shape(answer,0,0,'#ec815b')+'</g>')};
      case 'buzz':
        return {answer, choices:['One hum','Two hums'], icons:[false,true].map(split=>'<g transform="translate(0 6) scale(.31)">'+wave(split)+'</g>'),
          art:drawing(wave(!!answer))};
      default: throw Error('Unknown picture activity');
    }
  }

  window.studioPictures = (picture,subject) => {
    window.studioPictures.current = undefined;
    panel.hidden = !picture;
    if (!picture) return;
    let second = false, mistakes, turn, supported;
    id('picture-quiet').hidden = true;
    const reply = id('picture-reply'), board = id('picture-scene');
    function say(part, quiet) {
      document.dispatchEvent(new Event('studio:coach-change'));
      hear.dataset.part = part;
      reply.textContent = part === 'ask' ? '' : picture[part];
      if (!quiet && !id('picture-quiet').hidden) hear.click();
    }
    function show(solved) {
      const turn = scene(picture.scene,second,solved);
      board.innerHTML = turn.art;
      const part = second ? 'second' : 'first';
      id('picture-describe').dataset.part = part;
      id('picture-start').textContent = picture[part];
      board.setAttribute('aria-label',solved && turn.result ? turn.result : picture[part]);
      return turn;
    }
    function choose(i, quiet) {
      if (hear.dataset.part === 'explain') return;
      const correct = turn.answer === i;
      if (!correct) mistakes++;
      window.studioReview.teacherPractice(subject,supported || !correct || mistakes > 0);
      for (const b of buttons) b.removeAttribute('data-result');
      buttons[i].dataset.result = correct ? 'yes' : 'retry';
      if (correct) {
        show(true);
        for (const b of buttons) b.setAttribute('aria-disabled','true');
      }
      say(correct ? 'explain' : 'hint',quiet);
    }
    function start(quiet = false) {
      mistakes = 0;
      supported = false;
      turn = show(false);
      id('picture-question').textContent = picture.ask;
      next.firstElementChild.textContent = second ? 'Play again' : 'Next picture';
      buttons.forEach((button,i) => {
        button.removeAttribute('data-result');
        button.removeAttribute('aria-disabled');
        button.innerHTML = drawing(turn.icons[i],'0 0 100 60') + '<span>'+turn.choices[i]+'</span>';
        button.onclick = () => choose(i,false);
      });
      say('ask',quiet);
    }
    next.onclick = () => {
      second = !second;
      start();
      id('picture-describe').focus();
    };
    start();
    // The teacher and the activity share a single live picture. Never replay a
    // second audio track or move focus behind the teacher during a discussion.
    window.studioPictures.current = {
      picture,
      get solved() { return hear.dataset.part === 'explain'; },
      receivedHelp() { supported = true; },
      get mistakes() { return mistakes; },
      get choices() { return turn.choices; },
      get answer() { return turn.answer; },
      get description() { return board.getAttribute('aria-label'); },
      get nextLabel() { return next.firstElementChild.textContent; },
      choose(i) { choose(i,true); },
      advance() { second = !second; start(true); },
      draw(panel,options) {
        const image = board.firstElementChild.cloneNode(true);
        image.classList.add('picture-drawing');
        panel.replaceChildren(image);
        options.forEach((button,i) => button.prepend(buttons[i].firstElementChild.cloneNode(true)));
      }
    };
  };
  // Render review independently. Reviewing a due picture must not advance
  // the picture in the library or reveal its solution.
  window.studioPictures.review = (picture,variant) => {
    const second = variant === 1 || (variant === 2 && Math.random() < .5);
    const turn = scene(picture.scene,second,false);
    const contrast = variant === 2;
    const question = {
      prompt:contrast ? picture.review.contrast : picture.ask,
      labels:turn.choices, icons:turn.icons, index:contrast ? 1-turn.answer : turn.answer
    };
    const evidence = {prompt:picture.review.evidence,index:turn.answer};
    switch (picture.scene) {
      case 'roll':
      case 'stream':
        evidence.labels = ['Down','Up'];
        evidence.index = 0;
        evidence.icons = [90,-90].map(angle=>'<g transform="translate(50 30) scale(.7) rotate('+angle+') translate(-50 -30)">'+arrow(true)+'</g>');
        break;
      case 'leaf':
      case 'sky':
        evidence.labels = ['Left','Right'];
        evidence.icons = [arrow(false),arrow(true)];
        break;
      case 'shade':
        evidence.labels = ['No corners','Three corners'];
        evidence.icons = [shape(0,50,30,'#ffda72'),shape(1,50,30,'#ffda72')+
          '<g fill="#fa9267"><circle cx="50" cy="6" r="5"/><circle cx="25" cy="51" r="5"/><circle cx="75" cy="51" r="5"/></g>'];
        break;
      case 'buzz':
        evidence.labels = ['No gap','A gap'];
        evidence.icons = turn.icons;
        break;
    }
    const steps = variant === 1 ? [evidence,question] : [question,evidence];
    for (const item of steps) item.icons = item.icons.map(body=>drawing(body,'0 0 100 60'));
    return {steps,art:turn.art,description:second ? picture.second : picture.first};
  };
})();
