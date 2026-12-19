// Original classroom illustrations, in the same order as the portrait chooser.
// Each head uses the same 100 × 112 drawing space so the stage can animate the figure.
const studioTeacherArt = (() => {
  function path(shape, fill, extra = '') {
    return '<path d="' + shape + '" fill="' + fill + '" ' + extra + '/>';
  }
  function line(shape, colour, width, opacity = 1) {
    return path(shape, 'none', 'stroke="' + colour + '" stroke-width="' + width + '" stroke-opacity="' + opacity + '" stroke-linecap="round" stroke-linejoin="round"');
  }
  function oval(x, y, rx, ry, colour) {
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + colour + '"/>';
  }
  function curls(points, shadow, light) {
    return points.map(([x,y,r]) => oval(x,y,r,r*.91,shadow) +
      line('M'+(x-r*.6)+' '+y+'q0 -'+(r*.9)+' '+(r*.8)+' -'+(r*.65),light,1,.7)).join('');
  }
  function glasses(round, frame) {
    const lenses = round
      ? 'M24 51C26 44 42 43 45 49C48 58 39 62 32 60C26 59 23 55 24 51ZM54 49C59 44 73 44 76 50C78 57 69 62 61 60C55 59 53 54 54 49Z'
      : 'M24 48Q33 44 45 47L45 54Q43 61 32 59Q26 58 25 54ZM54 47Q64 44 76 47L74 55Q71 61 61 59Q55 59 54 54Z';
    return path(lenses, 'none', 'stroke="'+frame+'" stroke-width="1.45"') +
      line('M45 50Q50 47 54 50M23 50L19 47M76 49L80 46',frame,1.35);
  }
  const longWaves = path('M20 72C7 72 9 61 13 54C7 45 17 38 16 30C14 16 30 6 45 7C63 2 84 13 83 29C92 37 86 45 91 53C97 65 87 70 90 78C92 88 80 93 72 89L24 91C14 96 7 87 11 79Z','#302725') +
    line('M17 44Q22 39 21 31Q18 23 27 17M13 78Q22 72 17 64M83 46Q79 54 85 61Q89 68 83 76','#796152',1.6,.65);
  const curlsTop = path('M18 41C12 23 23 12 35 11C44 3 73 7 80 20L81 40L74 42L72 29Q58 30 45 26Q31 31 24 38Z','#302a28');
  const faces = [
    {
      name:'Maya',shirt:'#c68a36',shirtDark:'#97652e',trim:'#efd48d',skin:'#a67150',skinShade:'#77513f',lip:'#75453d',hair:'#302b29',earrings:true,
      face:'M21 39Q20 17 49 16Q76 15 79 39L77 62Q73 83 52 87Q32 85 24 70Z',
      back:path('M15 54Q5 47 13 39Q7 28 19 22Q17 13 31 12Q38 2 52 9Q63 4 72 11Q86 10 85 24Q94 31 84 40L81 55Z','#292625'),
      front:path('M17 47Q13 22 26 16Q49 3 72 13Q85 17 80 37L76 45L72 29Q65 27 61 21Q52 29 40 26Q32 34 25 35L23 49Z','#302b29') +
        curls([[17,32,6],[19,24,7],[26,18,8],[33,13,7],[41,10,7],[49,14,7],[57,12,6],[65,15,7],[74,19,6],[80,25,6],[19,39,5],[25,29,6],[31,24,5],[39,21,6],[49,20,5],[59,20,5]],'#302b29','#615044'),
    },
    {
      name:'Daniel',shirt:'#477291',shirtDark:'#314f6a',trim:'#c1ced2',skin:'#deb28c',skinShade:'#b1856b',lip:'#a46b60',hair:'#47413c',glasses:glasses(true,'#5a574e'),mature:true,
      face:'M21 40Q20 16 49 15Q78 17 79 40L76 65Q70 84 53 87Q30 87 24 67Z',
      front:path('M18 51L16 36Q13 21 27 16Q35 5 51 8Q69 5 77 16Q86 23 81 42L77 51L74 32Q66 25 61 19Q46 29 32 31Q25 35 23 48L22 55Z','#423e39')+
        line('M18 35Q21 26 33 23Q49 20 58 13M22 32Q31 25 42 24M62 15Q71 16 77 26M76 32L79 40','#9a9386',2,.8),
    },
    {
      name:'Anika',shirt:'#39435a',shirtDark:'#293145',trim:'#a9b8ca',skin:'#c48a61',skinShade:'#986746',lip:'#a15649',hair:'#332824',earrings:true,teeth:true,
      face:'M22 41Q21 18 49 16Q75 16 78 37L76 62Q72 80 52 88Q31 84 24 65Z',back:longWaves,
      front:path('M17 52Q18 37 16 33Q14 18 29 10Q45 1 56 10Q69 4 82 21Q85 30 82 43L78 48Q79 28 59 21L54 16Q48 26 33 33Q23 38 19 55Z','#302624')+
        line('M22 33Q25 23 34 20Q46 16 50 11M56 13Q68 13 76 26','#6d5447',1.8),
    },
    {
      name:'Robin',shirt:'#475a6b',shirtDark:'#303f4c',trim:'#c1d2db',skin:'#e4b59e',skinShade:'#c28f79',lip:'#a66d62',hair:'#827e72',mature:true,
      face:'M21 41Q19 14 49 13Q77 12 79 39L75 67Q70 85 51 88Q30 86 24 68Z',
      front:path('M19 53Q13 37 20 26Q21 15 33 12Q48 4 62 10Q77 11 82 28L80 49L76 49L74 30Q71 19 63 20Q61 15 55 17Q44 14 38 20Q28 20 25 36L23 53Z','#99988b')+
        line('M23 28Q27 17 37 16M35 14Q49 9 58 13M65 14Q76 16 78 25','#d6d0bf',2.1),
      beard:path('M25 59Q26 68 33 71Q37 66 46 68Q50 70 53 68Q60 66 67 70Q72 66 76 58L74 71Q67 85 52 88Q36 87 28 75ZM35 74Q51 83 66 73Q60 67 53 72Q48 70 44 71Z','#a39d8d','fill-rule="evenodd"')+
        line('M31 75L35 80M65 80L69 76M42 84Q49 87 58 84','#dfd6c0',1.45,.8),
    },
    {
      name:'Samira',shirt:'#d7c8ac',shirtDark:'#ac9b82',trim:'#2b6068',skin:'#dba980',skinShade:'#af8064',lip:'#aa6d5f',hair:'#4b362d',
      face:'M23 40Q24 17 50 17Q76 18 77 40L75 63Q70 79 51 86Q31 81 25 65Z',
      back:path('M8 100Q14 89 13 72L14 43Q12 20 29 12Q40 2 54 6Q80 6 85 32Q90 48 85 65Q83 81 93 97Q82 104 61 109L28 110Z','#24565d'),
      front:path('M12 87Q21 75 18 55Q16 30 28 18Q37 7 51 9Q74 8 81 29L86 53Q78 68 78 74Q75 88 63 95Q43 103 28 93Q18 99 12 98ZM23 45Q24 29 34 25Q48 17 58 22Q73 27 75 44L74 62Q71 78 52 85Q37 83 28 69Z','#275b61','fill-rule="evenodd"')+
        line('M18 76Q24 70 22 54M24 32Q34 15 53 16M77 75Q73 90 58 96Q45 101 33 98M29 91Q41 99 50 99','#4c8080',2.2),
    },
    {
      name:'Rafael',shirt:'#b2694d',shirtDark:'#8f503d',trim:'#f1d4b2',skin:'#b87c56',skinShade:'#925f44',lip:'#95594f',hair:'#382c27',teeth:true,
      face:'M21 39Q22 16 50 16Q76 16 79 40L77 65Q72 83 54 88Q32 86 24 68Z',
      front:curlsTop+curls([[21,29,5],[24,23,6],[30,19,6],[36,16,6],[44,15,6],[50,13,6],[57,14,7],[65,15,6],[72,19,6],[77,24,5],[80,29,4]],'#302923','#554337'),
      beard:path('M23 55L27 65Q30 71 34 71Q37 65 47 66L51 68Q60 64 67 69Q73 67 77 54L76 67Q71 87 54 89Q35 87 27 74ZM35 73Q48 83 65 73Q60 69 54 71L49 73Q42 70 35 73Z','#49362e','fill-rule="evenodd"'),
    },
    {
      name:'Alex',shirt:'#527264',shirtDark:'#384e42',trim:'#bac8a3',skin:'#cb9872',skinShade:'#a5775e',lip:'#986356',hair:'#3a302b',glasses:glasses(false,'#726650'),earrings:true,
      face:'M22 42Q21 16 51 15Q76 16 78 40L75 67Q69 80 52 88Q34 84 25 68Z',
      front:path('M18 50Q12 34 20 23Q22 10 36 10Q52 3 67 11Q78 10 83 22Q84 35 78 45L76 52L73 38L72 30Q64 24 65 20Q54 28 38 29Q27 36 24 48Z','#443a32')+
        curls([[19,27,5],[22,19,7],[29,16,7],[36,14,8],[44,10,7],[51,12,7],[57,9,6],[63,12,6],[69,16,6],[74,20,5],[29,25,6],[39,21,7],[48,20,5]],'#342d28','#645347')+
        line('M77 31L76 42M80 32L78 39','#897969',1.4,.8),
    },
    {
      name:'Elena',shirt:'#79768d',shirtDark:'#585a72',trim:'#e7c598',skin:'#c99378',skinShade:'#9f715b',lip:'#a2615b',hair:'#554c45',earrings:true,mature:true,
      face:'M21 40Q21 17 49 16Q76 17 79 39L76 65Q69 82 52 86Q31 84 24 68Z',
      back:path('M13 87Q5 80 12 71Q6 66 13 58Q8 50 15 41Q15 20 28 13Q43 4 58 10Q79 8 84 29Q82 41 89 51Q95 59 88 66Q98 79 88 86Q81 94 67 88L29 90Q20 97 13 87Z','#57534f')+
        line('M14 69Q22 63 18 56M14 84Q25 81 22 72M86 79Q91 74 84 67M83 45Q80 54 85 61','#9d9a90',2.1),
      front:path('M16 54Q10 27 23 17Q37 5 50 9Q70 3 81 21Q88 35 81 50L77 51Q80 33 66 26Q60 24 57 17Q49 29 33 32Q21 40 19 55Z','#57524d')+
        line('M20 35Q26 25 39 23Q49 19 54 13M24 26Q36 12 49 13M58 13Q68 14 73 20M64 20Q79 25 80 38','#b1aba0',2.2),
    },
  ];

  function head(person) {
    const {skin,skinShade,hair,lip} = person;
    const art = [
      person.back || '',
      path('M36 73Q42 90 33 101L23 106Q43 116 58 110L78 104L65 98Q59 88 65 74Z',skin),
      path('M37 79Q49 92 62 80L61 89Q55 98 39 98Z',skinShade),
      oval(22,56,5.6,9.2,skin),oval(77,55,5.4,9,skin),
      line('M20 54Q24 51 24 59M76 58Q76 51 80 53',skinShade,1.4),
      path(person.face,skin,'stroke="'+skinShade+'" stroke-width=".9"'),
      path('M22 43Q24 59 30 68Q37 80 49 84Q64 84 73 73Q66 84 53 87Q34 84 26 72Q23 66 22 59Z',skinShade,'opacity=".55"'),
      person.beard || '',
      line('M30 44Q36 40 43 43M56 42Q63 38 70 42',hair,2.6),
      '<g class="stage-eyes">',
      path('M29 51Q36 46 43 50Q38 56 31 53Z','#fff5e4'),
      path('M55 50Q62 45 70 49Q65 55 58 53Z','#fff5e4'),
      oval(36.7,50.9,2.55,2.9,'#3c302a'),oval(62.9,50.2,2.55,2.9,'#3c302a'),
      oval(37.3,50.0,.74,.74,'#fff2d7'),oval(63.6,49.4,.74,.74,'#fff2d7'),
      line('M29 51Q36 46 43 50M55 50Q62 45 70 49',hair,1.45),
      '</g>',
      line('M49 51Q49 56 46 61Q48 64 52 63',skinShade,1.6),
      person.teeth
        ? path('M36 70Q44 73 51 72Q59 72 66 67Q61 79 52 80Q42 80 36 70Z',lip)+path('M39 71Q53 76 64 69Q59 75 52 76Q44 76 39 71Z','#fff3df')
        : line('M37 71Q50 79 64 69',lip,2.3)+line('M45 77Q51 79 57 76',lip,1.1,.7),
      '<ellipse class="stage-mouth" cx="50" cy="73.5" rx="8" ry="4" fill="#502a2a"/>',
      person.mature ? line('M28 56L32 58M66 55L70 53M32 66Q30 68 31 71M68 62Q70 65 69 68',skinShade,.85,.85) : '',
      person.earrings ? line('M20 62Q16 64 20 68Q23 69 24 65M77 62Q81 63 78 67Q75 68 74 65','#c5a165',1.6) : '',
      person.front,
      person.glasses || '',
    ];
    return art.join('');
  }
  return faces.map(person => ({
    name:person.name, shirt:person.shirt, shirtDark:person.shirtDark, trim:person.trim,
    skin:person.skin, skinShade:person.skinShade, head:head(person),
  }));
})();
