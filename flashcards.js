(() => {
  'use strict';

  // Mandarin card words (v1.1), keyed by the exact English word. Phonics cards keep zh empty:
  // English beginning sounds teach English decoding and Chinese has no alphabet. Native review pending.
  const zhWords = {
    'hello':'你好','stop':'停','more':'还要','up':'上','down':'下','open':'打开',
    'bell':'铃','drum':'鼓','rain':'雨','shaker':'沙锤','bird':'鸟','bee':'蜜蜂','clap':'拍手','clock':'时钟',
    'cat':'猫','dog':'狗','cow':'奶牛','sheep':'绵羊','duck':'鸭子','elephant':'大象','rabbit':'兔子','fish':'鱼','butterfly':'蝴蝶','turtle':'乌龟',
    'red':'红色','yellow':'黄色','blue':'蓝色','green':'绿色','orange':'橙色','purple':'紫色','black':'黑色','white':'白色',
    'circle':'圆形','square':'正方形','triangle':'三角形','rectangle':'长方形','star':'星形','heart':'心形',
    'zero':'零','one':'一','two':'二','three':'三','four':'四','five':'五','six':'六','seven':'七','eight':'八','nine':'九','ten':'十',
    'circle and triangle':'圆形和三角形','two stars and a circle':'两个星形和一个圆形','apple and banana':'苹果和香蕉','clap, clap, drum':'拍手，拍手，鼓',
    'hand':'手','nose':'鼻子','ear':'耳朵','foot':'脚','sock':'袜子','hat':'帽子',
    'apple':'苹果','banana':'香蕉','carrot':'胡萝卜','bread':'面包','bowl':'碗','spoon':'勺子',
    'help':'帮忙','wash':'洗','brush':'刷牙','read':'读书','tidy':'收拾','rest':'休息',
    'happy':'开心','sad':'难过','surprised':'惊讶','sleepy':'困','jump':'跳','wave':'挥手',
    'seedling':'幼苗','leaf':'叶子','sunlight':'阳光','water':'水','ice':'冰','cloud':'云','wood':'木头','rock':'石头','snail':'蜗牛','wind':'风'
  };
  const hiWords = {"hello":"नमस्ते","stop":"रुको","more":"और","up":"ऊपर","down":"नीचे","open":"खोलो","bell":"घंटी","drum":"ढोल","rain":"बारिश","shaker":"झुनझुना","bird":"चिड़िया","bee":"मधुमक्खी","clap":"ताली","clock":"घड़ी","cat":"बिल्ली","dog":"कुत्ता","cow":"गाय","sheep":"भेड़","duck":"बत्तख","elephant":"हाथी","rabbit":"खरगोश","fish":"मछली","butterfly":"तितली","turtle":"कछुआ","red":"लाल","yellow":"पीला","blue":"नीला","green":"हरा","orange":"नारंगी","purple":"बैंगनी","black":"काला","white":"सफ़ेद","circle":"गोला","square":"चौकोर","triangle":"तिकोना","rectangle":"आयत","star":"सितारा","heart":"दिल","zero":"शून्य","one":"एक","two":"दो","three":"तीन","four":"चार","five":"पाँच","six":"छह","seven":"सात","eight":"आठ","nine":"नौ","ten":"दस","circle and triangle":"गोला और तिकोना","two stars and a circle":"दो सितारे और एक गोला","apple and banana":"सेब और केला","clap, clap, drum":"ताली, ताली, ढोल","hand":"हाथ","nose":"नाक","ear":"कान","foot":"पैर","sock":"मोज़ा","hat":"टोपी","apple":"सेब","banana":"केला","carrot":"गाजर","bread":"ब्रेड","bowl":"कटोरी","spoon":"चम्मच","help":"मदद","wash":"धोना","brush":"ब्रश","read":"पढ़ना","tidy":"समेटना","rest":"आराम","happy":"खुश","sad":"उदास","surprised":"हैरान","sleepy":"नींद","jump":"कूद","wave":"हाथ हिलाना","seedling":"नन्हा पौधा","leaf":"पत्ता","sunlight":"धूप","water":"पानी","ice":"बर्फ़","cloud":"बादल","wood":"लकड़ी","rock":"पत्थर","snail":"घोंघा","wind":"हवा"};
  const ptBRWords = {"hello":"olá","stop":"pare","more":"mais","up":"cima","down":"baixo","open":"abrir","bell":"sino","drum":"tambor","rain":"chuva","shaker":"chocalho","bird":"pássaro","bee":"abelha","clap":"palma","clock":"relógio","cat":"gato","dog":"cachorro","cow":"vaca","sheep":"ovelha","duck":"pato","elephant":"elefante","rabbit":"coelho","fish":"peixe","butterfly":"borboleta","turtle":"tartaruga","red":"vermelho","yellow":"amarelo","blue":"azul","green":"verde","orange":"laranja","purple":"roxo","black":"preto","white":"branco","circle":"círculo","square":"quadrado","triangle":"triângulo","rectangle":"retângulo","star":"estrela","heart":"coração","zero":"zero","one":"um","two":"dois","three":"três","four":"quatro","five":"cinco","six":"seis","seven":"sete","eight":"oito","nine":"nove","ten":"dez","circle and triangle":"círculo e triângulo","two stars and a circle":"duas estrelas e um círculo","apple and banana":"maçã e banana","clap, clap, drum":"palma, palma, tambor","hand":"mão","nose":"nariz","ear":"orelha","foot":"pé","sock":"meia","hat":"chapéu","apple":"maçã","banana":"banana","carrot":"cenoura","bread":"pão","bowl":"tigela","spoon":"colher","help":"ajudar","wash":"lavar","brush":"escovar","read":"ler","tidy":"arrumar","rest":"descansar","happy":"feliz","sad":"triste","surprised":"surpreso","sleepy":"com sono","jump":"pular","wave":"acenar","seedling":"mudinha","leaf":"folha","sunlight":"luz do sol","water":"água","ice":"gelo","cloud":"nuvem","wood":"madeira","rock":"pedra","snail":"caracol","wind":"vento"};
  const itWords = {"hello":"ciao","stop":"ferma","more":"ancora","up":"su","down":"giù","open":"aprire","bell":"campana","drum":"tamburo","rain":"pioggia","shaker":"maracas","bird":"uccello","bee":"ape","clap":"battimani","clock":"orologio","cat":"gatto","dog":"cane","cow":"mucca","sheep":"pecora","duck":"anatra","elephant":"elefante","rabbit":"coniglio","fish":"pesce","butterfly":"farfalla","turtle":"tartaruga","red":"rosso","yellow":"giallo","blue":"blu","green":"verde","orange":"arancione","purple":"viola","black":"nero","white":"bianco","circle":"cerchio","square":"quadrato","triangle":"triangolo","rectangle":"rettangolo","star":"stella","heart":"cuore","zero":"zero","one":"uno","two":"due","three":"tre","four":"quattro","five":"cinque","six":"sei","seven":"sette","eight":"otto","nine":"nove","ten":"dieci","circle and triangle":"cerchio e triangolo","two stars and a circle":"due stelle e un cerchio","apple and banana":"mela e banana","clap, clap, drum":"battimani, battimani, tamburo","hand":"mano","nose":"naso","ear":"orecchio","foot":"piede","sock":"calzino","hat":"cappello","apple":"mela","banana":"banana","carrot":"carota","bread":"pane","bowl":"ciotola","spoon":"cucchiaio","help":"aiutare","wash":"lavare","brush":"spazzolare","read":"leggere","tidy":"riordinare","rest":"riposare","happy":"felice","sad":"triste","surprised":"sorpreso","sleepy":"assonnato","jump":"saltare","wave":"salutare","seedling":"piantina","leaf":"foglia","sunlight":"luce del sole","water":"acqua","ice":"ghiaccio","cloud":"nuvola","wood":"legno","rock":"sasso","snail":"chiocciola","wind":"vento"};
  const jaWords = {"hello":"こんにちは","stop":"とまれ","more":"もっと","up":"うえ","down":"した","open":"あける","bell":"すず","drum":"たいこ","rain":"あめ","shaker":"マラカス","bird":"とり","bee":"はち","clap":"はくしゅ","clock":"とけい","cat":"ねこ","dog":"いぬ","cow":"うし","sheep":"ひつじ","duck":"あひる","elephant":"ぞう","rabbit":"うさぎ","fish":"さかな","butterfly":"ちょう","turtle":"かめ","red":"あか","yellow":"きいろ","blue":"あお","green":"みどり","orange":"オレンジ","purple":"むらさき","black":"くろ","white":"しろ","circle":"まる","square":"しかく","triangle":"さんかく","rectangle":"ちょうほうけい","star":"ほし","heart":"ハート","zero":"ゼロ","one":"いち","two":"に","three":"さん","four":"し","five":"ご","six":"ろく","seven":"しち","eight":"はち","nine":"きゅう","ten":"じゅう","circle and triangle":"まると さんかく","two stars and a circle":"ほしふたつと まる","apple and banana":"リンゴと バナナ","clap, clap, drum":"はくしゅ、はくしゅ、たいこ","hand":"て","nose":"はな","ear":"みみ","foot":"あし","sock":"くつした","hat":"ぼうし","apple":"リンゴ","banana":"バナナ","carrot":"にんじん","bread":"パン","bowl":"おわん","spoon":"スプーン","help":"たすけ","wash":"あらう","brush":"はみがき","read":"よむ","tidy":"かたづけ","rest":"やすみ","happy":"うれしい","sad":"かなしい","surprised":"びっくり","sleepy":"ねむい","jump":"ジャンプ","wave":"てをふる","seedling":"なえ","leaf":"はっぱ","sunlight":"ひかり","water":"みず","ice":"こおり","cloud":"くも","wood":"き","rock":"いし","snail":"かたつむり","wind":"かぜ"};
  const extraWords = {zh: zhWords, hi: hiWords, 'pt-BR': ptBRWords, it: itWords, ja: jaWords};
  function picture(image, en, es, ar, prompt, extras = {}) {
    const words = {en, es, ar};
    for (const [lang, map] of Object.entries(extraWords)) words[lang] = extras.letters ? '' : (map[en] || '');
    return {image, words, prompt, ...extras};
  }
  const sounds = [
    picture('🔔','bell','campana','جرس','Ring out the pattern with your voice. Pause and give your child a turn.',{sound:'bell'}),
    picture('🥁','drum','tambor','طبل','Tap the two beats gently on your own knees. Invite another pair.',{sound:'drum'}),
    picture('🌧️','rain','lluvia','مطر','Wiggle your fingers like falling drops. Can you make a gentle rain sound?',{sound:'rain'}),
    picture('🪇','shaker','maraca','خشخيشة','Shake an imaginary shaker. Stop, listen, and shake again together.',{sound:'shaker'}),
    picture('🐦','bird','pájaro','طائر','Listen for the two chirps. Trace their rise with a finger.',{sound:'chirp'}),
    picture('🐝','bee','abeja','نحلة','Hum softly together if you like. Is the buzz smooth or made of separate beats?',{sound:'buzz'}),
    picture('👏','clap','palmada','تصفيق','Make two gentle claps, then wait. Your child can answer in any way.',{sound:'clap'}),
    picture('🕰️','clock','reloj','ساعة','Tap left, right, left as the clock ticks.',{sound:'tick'})
  ];
  const animals = [
    picture('🐈','cat','gato','قط','Stroke an imaginary cat. Where are its whiskers?'),
    picture('🐕','dog','perro','كلب','Point to the tail. Can you make a wagging motion?'),
    picture('🐄','cow','vaca','بقرة','Say the word and leave a pause for a sound or gesture.'),
    picture('🐑','sheep','oveja','خروف','Trace the curly coat in the air. What else feels soft?'),
    picture('🦆','duck','pato','بطة','Make a beak with your hand. What might a duck do on a pond?'),
    picture('🐘','elephant','elefante','فيل','Swing one arm like a long trunk.'),
    picture('🐇','rabbit','conejo','أرنب','Hold up two fingers for the ears. What does a rabbit do with its back legs?'),
    picture('🐟','fish','pez','سمكة','Move your hand as if a fish is swimming through water.'),
    picture('🦋','butterfly','mariposa','فراشة','Open and close your hands like wings.'),
    picture('🐢','turtle','tortuga','سلحفاة','Trace the curved shell. Describe one difference between the turtle and the fish.'),
    sounds[4],sounds[5]
  ];
  const colours = [
    ['red','rojo','أحمر','#c2373b'],['yellow','amarillo','أصفر','#f4c530'],
    ['blue','azul','أزرق','#386fbd'],['green','verde','أخضر','#41845a'],
    ['orange','naranja','برتقالي','#e97a2f'],['purple','morado','بنفسجي','#8460aa'],
    ['black','negro','أسود','#222b2b'],['white','blanco','أبيض','#fffef8']
  ].map(([en,es,ar,colour])=>picture('',en,es,ar,'Look around together. Can you find something else this colour?',{colour}));
  const shapes = [
    ['circle','círculo','دائرة','●','Trace the curved edge in the air. Can you find a round plate?'],
    ['square','cuadrado','مربع','■','Follow the four straight sides. Count four corners together.'],
    ['triangle','triángulo','مثلث','▲','Tap the three corners one at a time.'],
    ['rectangle','rectángulo','مستطيل','▬','Find the two long sides and two short sides in this picture.'],
    ['star','estrella','نجمة','★','Touch each outer point once. How many outer points has this star?'],
    ['heart','corazón','قلب','♥','Draw the two curves and the point with your finger.']
  ].map(([en,es,ar,shape,prompt])=>picture(shape,en,es,ar,prompt,{shape:true}));
  const numeralsEn=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
  const numeralsEs=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez'];
  const numeralsAr=['صفر','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة'];
  const numbers = numeralsEn.map((en,n) => picture('',en,numeralsEs[n],numeralsAr[n],
    n === 0 ? 'Look at the empty frame. There are no counters to touch. Zero tells us how many.'
      : 'Touch each filled circle once as you count. Say the last number again to tell how many there are.',{count:n}));
  const body = [
    picture('👋','hand','mano','يد','Wave your hand. Let your child choose whether to wave back.'),
    picture('👃','nose','nariz','أنف','Point to your own nose. What do we do with our noses?'),
    picture('👂','ear','oreja','أذن','Point to your ear and listen together for a sound nearby.'),
    picture('🦶','foot','pie','قدم','Wiggle the toes on one foot.'),
    picture('🧦','sock','calcetín','جورب','Find something that goes inside a sock.'),
    picture('👒','hat','sombrero','قبعة','Tap your head to show where a hat goes.')
  ];
  const food = [
    picture('🍎','apple','manzana','تفاحة','Describe the colour of this apple. Can apples be other colours?'),
    picture('🍌','banana','plátano','موزة','Trace the banana’s curved shape with a finger.'),
    picture('🥕','carrot','zanahoria','جزرة','Trace the pointed end and the leafy end.'),
    picture('🍞','bread','pan','خبز','Name a kind of bread someone in your family enjoys.'),
    picture('🥣','bowl','cuenco','وعاء','Make a bowl shape with your hands. What might go inside?'),
    picture('🥄','spoon','cuchara','ملعقة','Pretend to stir a bowl with a spoon.')
  ];
  const routines = [
    picture('🤲','help','ayudar','مساعدة','Take turns asking for help and offering it in words or gestures.'),
    picture('🧼','wash','lavar','غسل','Pretend to rub soapy hands together.'),
    picture('🪥','brush','cepillar','تنظيف بالفرشاة','Mime brushing teeth and give your child a turn.'),
    picture('📖','read','leer','قراءة','Pretend to turn a page. Tell one thing you can see in a book nearby.'),
    picture('🧺','tidy','ordenar','ترتيب','Choose a toy and show where it belongs.'),
    picture('🛏️','rest','descansar','راحة','Think of a calm part of your family’s day.')
  ];
  const feelings = [
    picture('🙂','happy','feliz','سعيد','This is one drawing of happiness. What makes you smile?'),
    picture('😢','sad','triste','حزين','Someone might feel sad. Think of a kind thing you could do for them.'),
    picture('😮','surprised','sorprendido','متفاجئ','Try saying “oh!” in a surprised voice.'),
    picture('😴','sleepy','con sueño','نعسان','Mime a yawn. We can ask someone how they feel.'),
    picture('🦘','jump','saltar','قفز','Make two fingers jump on the table.'),
    picture('👋','wave','saludar','تلويح','Say hello with a wave, a word or a smile.')
  ];
  const science = [
    picture('🌱','seedling','plántula','بادرة','A seedling is a young plant. Point to its first leaves. What changes could you look for tomorrow?'),
    picture('🍃','leaf','hoja','ورقة شجر','Compare two fallen leaves. Look for one difference in their edges or veins.'),
    picture('☀️','sunlight','luz solar','ضوء الشمس','Plants use light to make food. Compare a bright patch on the floor with a patch in shade.'),
    picture('💧','water','agua','ماء','Water can flow. Use your finger to trace the way a drop runs down a window.'),
    picture('🧊','ice','hielo','جليد','Ice is solid water. Where might a small ice cube turn back into liquid water?'),
    picture('☁️','cloud','nube','سحابة','Look out of a window with an adult. Describe one thing you notice about the sky today.'),
    picture('🪵','wood','madera','خشب','Wood is a material. Can you find something in the room made from wood?'),
    picture('🪨','rock','roca','صخرة','Look at a rock with a grown-up. Describe its surface without guessing where it came from.'),
    picture('🐌','snail','caracol','حلزون','Snails are animals. Point to the shell and describe its shape.'),
    picture('🌬️','wind','viento','رياح','Air in motion is wind. What could move outside that shows you it is windy?')
  ];
  const patterns = [
    picture('● ▲ ● ▲','circle and triangle','círculo y triángulo','دائرة ومثلث','Circle, triangle, circle, triangle. Which shape comes next? A circle starts the pair again.',{sequence:true}),
    picture('★ ★ ● ★ ★ ●','two stars and a circle','dos estrellas y un círculo','نجمتان ودائرة','Find the smallest repeated group. It has two stars and one circle.',{sequence:true}),
    picture('🍎 🍌 🍎 🍌','apple and banana','manzana y plátano','تفاحة وموزة','After the last banana, which fruit comes next? Repeat the pair aloud.',{sequence:true}),
    picture('👏 👏 🥁 👏 👏 🥁','clap, clap, drum','palmada, palmada, tambor','تصفيق، تصفيق، طبل','Copy the pattern with two claps and one knee tap, then give your partner a turn.',{sequence:true})
  ];
  const phonics = [
    ['☀️','s','sun','sun, sock, sit','a long hiss'],['🌙','m','moon','moon, map, milk','a closed-mouth hum'],
    ['🪺','n','nest','nest, net, nose','a humming sound with the tongue up'],['🐟','f','fish','fish, fan, foot','a soft breath through the teeth and lip'],
    ['🐕','d','dog','dog, dig, dish','a short sound at the start'],['🐈','c','cat','cat, cup, cot','a short sound like the start of kite'],
    ['🐇','r','rabbit','rabbit, red, run','the first sound in red'],['🍃','l','leaf','leaf, leg, log','the first sound in leg'],
    ['🐢','t','turtle','turtle, tap, tin','a short sound at the start'],['🐝','b','bee','bee, bed, bat','a short sound at the start'],
    ['🐑','sh','sheep','sheep, ship, shop','the quiet sound you might use when shushing'],
    ['🪑','ch','chair','chair, chin, chat','the first sound in chin']
  ].map(([image,letters,en,examples,clue])=>picture(image,en,'','','Say “'+examples.split(', ')[0]+'” naturally. Model its first sound ('+clue+'), then try “'+examples.split(', ').slice(1).join('” and “')+'”. Listen for what stays the same.',{letters}));
  const firstWords = [
    picture('👋','hello','hola','مرحبًا','Take turns greeting each other in a way that feels familiar.'),
    picture('🖐️','stop','para','توقّف','Hold up a palm as you say the word. Let your child tell you when to stop tapping.'),
    picture('➕','more','más','المزيد','Offer one more turn of a favourite game and pause for a response.'),
    picture('⬆️','up','arriba','فوق','Move your hand up, then give your partner a turn to direct it.'),
    picture('⬇️','down','abajo','تحت','Move a toy down. What is the opposite direction?'),
    picture('👐','open','abrir','فتح','Slowly open your hands like a book as you say the word.')
  ];
  const decks = {
    words:{title:'First words',cards:firstWords}, sounds:{title:'Listen to sounds',cards:sounds}, animals:{title:'Animals',cards:animals},
    colours:{title:'Colours',cards:colours}, shapes:{title:'Shapes',cards:shapes}, numbers:{title:'Numbers 0–10',cards:numbers},
    patterns:{title:'Repeating patterns',cards:patterns}, body:{title:'Body & clothing',cards:body},
    food:{title:'Food & kitchen',cards:food}, routines:{title:'Family routines',cards:routines},
    feelings:{title:'Feelings & actions',cards:feelings}, science:{title:'Look at the world',cards:science},
    phonics:{title:'English beginning sounds',cards:phonics}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = decks;
  if (typeof document === 'undefined') return;

  const panel = document.getElementById('first-cards');
  const area = document.createElement('div');
  area.className = 'first-cards-body';
  area.innerHTML = `
    <p class="cards-intro">Explore a picture together. Tap to hear it, then leave space for a sound, a word or a gesture.</p>
    <div class="cards-experiments" role="group" aria-label="Early science activities with a grown-up">
      <button type="button" data-early-subject="Science" aria-controls="school-courses">Science with water, leaves and clouds</button>
      <button type="button" data-early-subject="Physics" aria-controls="school-courses">Physics with light, rolling and sound</button>
    </div>
    <div class="cards-choices">
      <label>Explore together<select id="first-card-stage" autocomplete="off">
        <option value="baby">Baby with a grown-up</option><option value="toddler">Toddler</option><option value="reader">Early reader</option>
      </select></label>
      <label>Card set<select id="first-card-deck" autocomplete="off"></select></label>
      <label>Word language<select id="first-card-language" autocomplete="off"><option value="en">English</option><option value="es">Español</option><option value="ar">العربية</option><option value="zh">中文</option><option value="hi">हिन्दी</option><option value="pt-BR">Português (Brasil)</option><option value="it">Italiano</option><option value="ja">日本語</option></select></label>
    </div>
    <div class="cards-picture" id="first-card-face">
      <p id="first-card-count"></p>
      <div id="first-card-picture"></div>
      <div id="first-card-word"></div>
      <button type="button" id="first-card-reveal"></button>
    </div>
    <div class="cards-audio"><button type="button" id="first-card-sound">Play sound pattern</button><button type="button" id="first-card-speak">Hear the word</button><button type="button" id="first-card-stop" hidden>Stop sound</button></div>
    <p class="cards-status" id="first-card-audio-status" role="status"></p>
    <div class="cards-nav" role="group" aria-label="Choose a flashcard"><button type="button" id="first-card-prev">Previous card</button><button type="button" class="primary" id="first-card-next">Next card</button></div>
    <details class="cards-together"><summary>Learn together</summary><p id="first-card-prompt"></p></details>
    <p class="cards-sr" id="first-card-announcement" aria-live="polite"></p>`;
  panel.append(area);
  const get = suffix => document.getElementById('first-card-' + suffix);
  const stage = get('stage'), deckPicker = get('deck'), language = get('language');
  const word = get('word'), visual = get('picture'), reveal = get('reveal');
  const hear = get('speak'), patternButton = get('sound'), audioStatus = get('audio-status'), stopButton = get('stop');
  const langNames = {en:'English',es:'Spanish',ar:'Arabic',zh:'Chinese',hi:'Hindi','pt-BR':'Portuguese (Brazil)',it:'Italian',ja:'Japanese'};
  const localize = window.studioLocale.localize;
  // Each stage starts with a suitable set while leaving all decks available to the family.
  const stageFirst = {baby:'sounds', toddler:'animals', reader:'phonics'};
  let index = 0;
  let showWord = true;
  let preferredLanguage = 'en';
  let audioContext;
  let channels = [];
  let clip;
  let utterance;
  let generation = 0;

  function stopSound() {
    generation++;
    for (const source of channels) {
      source.onended = null;
      try { source.stop(); } catch { /* Source already stopped. */ }
      source.disconnect();
    }
    channels = [];
    if (clip) {
      clip.onended = clip.onerror = null;
      clip.pause();
      clip = undefined;
    }
    if (utterance) {
      utterance.onend = utterance.onerror = null;
      window.speechSynthesis?.cancel();
      utterance = undefined;
    }
    stopButton.hidden = true;
  }

  function getCard() { return decks[deckPicker.value].cards[index]; }

  function localVoice(lang) {
    const region = lang === 'en' && window.studioLocale.englishVoice();
    return window.speechSynthesis?.getVoices().find(v => {
      const locale = v.lang.toLowerCase().replaceAll('_','-');
      return v.localService === true && (region ? locale === region.toLowerCase() : locale.split('-')[0] === lang);
    });
  }

  function wordClip(card, lang) {
    const voice = lang === 'en' && window.studioLocale.englishVoice() === 'en-US' ? 'en-US' : lang;
    return typeof studioFirstCardAudio === 'undefined' ? '' : studioFirstCardAudio[voice]?.[card.words[lang]];
  }

  function syncVoice() {
    const card = getCard(), lang = language.value;
    const supported = Boolean(wordClip(card,lang) || localVoice(lang));
    hear.disabled = !supported;
    hear.textContent = card.letters ? 'Hear the example word' : 'Hear the word';
    if (!supported) audioStatus.textContent = langNames[lang] + ' is shown in writing. A grown-up can say the word aloud.';
    else if (card.letters) audioStatus.textContent = 'Audio says the whole example word. Open Learn together to practise its first sound.';
    else audioStatus.textContent = '';
  }

  function drawPicture(card) {
    visual.replaceChildren();
    visual.className = '';
    visual.removeAttribute('aria-label');
    visual.setAttribute('role','img');
    if (card.colour) {
      visual.className = 'cards-swatch';
      visual.style.setProperty('--swatch',card.colour);
    } else if (card.count !== undefined) {
      visual.className = 'cards-number-picture';
      const numeral = document.createElement('strong');
      numeral.textContent = String(card.count);
      const frame = document.createElement('span');
      frame.className = 'cards-ten-frame';
      for (let n=0; n<10; n++) {
        const cell = document.createElement('i');
        if (n < card.count) cell.className = 'filled';
        frame.append(cell);
      }
      visual.append(numeral,frame);
    } else {
      visual.className = card.sequence ? 'cards-sequence' : card.shape ? 'cards-shape' : 'cards-symbol';
      visual.textContent = card.image;
      if (card.letters) {
        const letters = document.createElement('span');
        letters.className = 'cards-letters';
        letters.textContent = card.letters;
        visual.append(letters);
      }
    }
    const alt = card.count !== undefined ? 'Numeral '+card.count+' and a ten frame with '+card.count+' filled circles'
      : card.sequence ? 'Repeating pattern: '+card.image : card.letters ? 'Picture of a '+card.words.en+', with the letters '+card.letters : card.words.en;
    visual.setAttribute('aria-label',alt);
  }

  function syncLabel() {
    const lang = language.value;
    word.lang = lang === 'en' ? window.studioLocale.englishVoice() || 'en-GB' : lang;
    word.dir = lang === 'ar' ? 'rtl' : 'ltr';
    word.textContent = showWord ? getCard().words[lang] : '';
    reveal.textContent = showWord ? 'Hide word' : 'Show word';
    reveal.setAttribute('aria-expanded',String(showWord));
    reveal.setAttribute('aria-controls','first-card-word');
  }

  function render() {
    stopSound();
    const deck = decks[deckPicker.value];
    const card = getCard();
    const original = Boolean(card.letters);
    language.disabled = original;
    language.value = original ? 'en' : preferredLanguage;
    showWord = stage.value !== 'reader';
    panel.dataset.cardStage = stage.value;
    drawPicture(card);
    syncLabel();
    syncVoice();
    get('prompt').textContent = localize(card.prompt);
    get('count').textContent = localize(deck.title) + ' · ' + (index+1) + ' of ' + deck.cards.length;
    get('announcement').textContent = localize(deck.title) + ', card ' + (index+1) + ' of ' + deck.cards.length;
    patternButton.hidden = !card.sound;
    get('prev').disabled = index === 0;
    get('next').disabled = index === deck.cards.length-1;
  }

  function setStage(age) {
    stage.value = age === 'baby' ? 'baby' : age === 'toddler' ? 'toddler' : ['early','ks1','reader'].includes(age) ? 'reader' : 'toddler';
    deckPicker.value = stageFirst[stage.value];
    index = 0;
    render();
  }

  for (const [key,deck] of Object.entries(decks)) deckPicker.add(new Option(localize(deck.title),key));
  document.addEventListener('studio:locale-change', () => {
    const titles = Object.values(decks).map(deck => localize(deck.title));
    Array.from(deckPicker.options).forEach((option, i) => { option.text = titles[i]; });
    render();
  });
  const link = document.querySelector('a[href="#first-cards"]');
  link?.addEventListener('click', () => { panel.open = true; });
  stage.addEventListener('change',() => setStage(stage.value));
  deckPicker.addEventListener('change',() => { index=0; render(); });
  language.addEventListener('change', () => {
    preferredLanguage = language.value;
    stopSound();
    syncLabel();
    syncVoice();
  });
  get('prev').addEventListener('click',() => { if(index>0) {index--;render();} });
  get('next').addEventListener('click',() => { if(index+1<decks[deckPicker.value].cards.length) {index++;render();} });
  reveal.addEventListener('click',() => { showWord=!showWord; syncLabel(); });
  stopButton.addEventListener('click', () => { stopSound(); syncVoice(); });

  async function speakWord() {
    document.dispatchEvent(new CustomEvent('studio:audio-start', {detail: 'flashcards'}));
    stopSound();
    const token = generation;
    const card = getCard(), lang = language.value;
    const recording = wordClip(card,lang);
    stopButton.hidden = false;
    function ended() {
      if (generation !== token) return;
      stopSound();
      syncVoice();
    }
    function failed() {
      if (generation !== token) return;
      stopSound();
      audioStatus.textContent = 'Sound could not play. Check the device’s sound settings or say the word together.';
    }
    if (recording) {
      clip = new Audio('data:audio/mpeg;base64,' + recording);
      clip.volume = .75;
      clip.onended = ended;
      clip.onerror = failed;
      try { await clip.play(); } catch { failed(); }
    } else {
      const voice = localVoice(lang);
      if (!voice) { ended(); return; }
      utterance = new SpeechSynthesisUtterance(card.words[lang]);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.onend = ended;
      utterance.onerror = failed;
      window.speechSynthesis.speak(utterance);
    }
  }
  hear.addEventListener('click',speakWord);
  window.speechSynthesis?.addEventListener('voiceschanged',syncVoice);
  document.addEventListener('studio:course-change', () => { stopSound(); syncLabel(); syncVoice(); });
  document.addEventListener('studio:course-accent-change', () => { stopSound(); syncLabel(); syncVoice(); });

  function makePattern(context, kind) {
    const rate = 22050;
    const events = {
      bell: [[0,.85,720,'bell'],[.45,.7,900,'bell']],
      drum: [[0,.26,115,'drum'],[.42,.34,92,'drum']],
      rain: Array.from({length:24},(_,i)=>[i*.052+(i%3)*.008,.11,700+(i*137)%800,'rain']),
      shaker: [[0,.14,0,'noise'],[.22,.13,0,'noise'],[.52,.16,0,'noise']],
      chirp: [[0,.22,1500,'chirp'],[.32,.22,1800,'chirp']],
      buzz: [[0,.9,145,'buzz']],
      clap: [[0,.12,0,'clap'],[.38,.13,0,'clap']],
      tick: [[0,.045,1280,'tick'],[.4,.045,950,'tick'],[.8,.045,1280,'tick']]
    }[kind];
    const duration = Math.max(...events.map(([start,length])=>start+length));
    const buffer = context.createBuffer(1,Math.ceil(rate*duration),rate);
    const samples = buffer.getChannelData(0);
    for (const [start,length,pitch,type] of events) {
      const offset = Math.floor(start*rate);
      let smooth = 0;
      for (let n=0;n<Math.floor(length*rate);n++) {
        const time=n/rate, fraction=time/length, phase=2*Math.PI*pitch*time;
        const noise = Math.random()*2-1;
        smooth = smooth*.63 + noise*.37;
        let wave;
        switch(type) {
          case 'bell': wave = (Math.sin(phase)+.38*Math.sin(phase*2.67)) * Math.exp(-4*fraction); break;
          case 'drum': wave = Math.sin(phase*(1.6-.55*fraction)) * Math.exp(-6*fraction); break;
          case 'rain': wave = (.4*Math.sin(phase)*Math.exp(-15*fraction)+smooth) * Math.exp(-5*fraction); break;
          case 'chirp': wave = Math.sin(phase*(1+.25*fraction)) * Math.sin(Math.PI*fraction)**2; break;
          case 'buzz': wave = (Math.sin(phase)+.35*Math.sin(2*phase)+.2*Math.sin(3*phase)) * (.65+.2*Math.sin(55*time)); break;
          case 'tick': wave = (Math.sin(phase)+.4*noise) * Math.exp(-8*fraction); break;
          case 'clap': wave = (noise-.55*smooth) * Math.exp(-7*fraction); break;
          default: wave = (noise-smooth) * Math.sin(Math.PI*fraction)**2;
        }
        const edge = Math.min(1,time/.007,(length-time)/.012);
        samples[offset+n] += wave*edge;
      }
    }
    let peak=0;
    for(const value of samples) peak=Math.max(peak,Math.abs(value));
    if(peak>0) for(let n=0;n<samples.length;n++) samples[n]*=.32/peak;
    return buffer;
  }
  patternButton.addEventListener('click', async () => {
    document.dispatchEvent(new CustomEvent('studio:audio-start', {detail: 'flashcards'}));
    stopSound();
    const token = generation, kind = getCard().sound;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass || !kind) throw new Error('Audio unavailable');
      audioContext ||= new AudioContextClass();
      if (audioContext.state !== 'running') await audioContext.resume();
      if (generation !== token) return;
      const source = audioContext.createBufferSource();
      source.buffer = makePattern(audioContext,kind);
      source.connect(audioContext.destination);
      channels.push(source);
      source.onended = () => { if (generation===token) { stopSound(); syncVoice(); } };
      stopButton.hidden = false;
      audioStatus.textContent = 'Playing a sound pattern.';
      source.start();
    } catch {
      if (generation!==token) return;
      stopSound();
      audioStatus.textContent = 'This device could not play the sound pattern. Try the movement in Learn together.';
    }
  });
  panel.addEventListener('toggle',() => { if(!panel.open) {stopSound();syncVoice();} });
  document.addEventListener('visibilitychange',() => { if(document.hidden) {stopSound();syncVoice();} });
  window.addEventListener('pagehide',stopSound);
  const familyMode = document.getElementById('family-mode');
  function reflectFamilyMode() {
    panel.querySelector('.cards-together').open = Boolean(familyMode?.checked);
  }
  familyMode?.addEventListener('change', reflectFamilyMode);
  function reset(age) {
    panel.open = false;
    reflectFamilyMode();
    preferredLanguage = 'en';
    setStage(age);
  }
  window.studioFirstCards = {setStage,reset};
  document.addEventListener('studio:audio-start', event => {
    if (event.detail !== 'flashcards') { stopSound(); syncVoice(); }
  });
  reset();
})();
