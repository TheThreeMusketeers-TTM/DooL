// 도트 아이콘 데이터. rows의 글자 하나가 도트 하나이고, pal에 없는 글자('.')는 투명이다.

// 열린 봉투. 안에서 나온 편지지의 무늬(가운데 네 줄)와 색이 편지지마다 다르다
const openMail = (motif, pal) => ({
  rows: ['......oo......', '....oowwoo....', '..oowwwwwwoo..', ...motif, 'owwFppppppFwwo', 'owwwFFFFFFwwwo', 'owFFwwwwwwFFwo', 'osssssssssssso', 'oooooooooooooo'],
  pal,
})

export const PIXEL_ICONS = {
  // 읽은 편지. 이름 뒤는 편지지 그림 키(sprites.js의 LETTER_SPRITES)
  mailOpen_BASIC: openMail(['oowppppppppwoo', 'owppaaaaaappwo', 'owpppppppppppo', 'owFpaaaaaapFwo'], { o: '#7B72C4', F: '#C9C3E0', w: '#FFFFFF', s: '#E4E0F5', p: '#FFFDF8', a: '#9D92DA' }),
  mailOpen_HEART: openMail(['oowpaappaapwoo', 'owppaaaaaappwo', 'owpppaaaapppwo', 'owFpppaapppFwo'], { o: '#C4617E', F: '#F3B6C6', w: '#FFE9EF', s: '#F9CFDA', p: '#FFFFFF', a: '#E8546F' }),
  mailOpen_SNOW: openMail(['oowpapaapapwoo', 'owpppaaaapppwo', 'owpppaaaapppwo', 'owFpapaapapFwo'], { o: '#4F79AE', F: '#A9C8E8', w: '#E6F2FF', s: '#C7DDF4', p: '#FFFFFF', a: '#4E8FD0' }),
  // 방으로 돌아가는 문
  door: {
    rows: [
      '.ooooooooo.',
      'owwwwwwwwwo',
      'owdddddddwo',
      'owdddddddwo',
      'owdddddddwo',
      'owdddddddwo',
      'owdddddydwo',
      'owdddddddwo',
      'owdddddddwo',
      'owdddddddwo',
      'owdddddddwo',
      'owdddddddwo',
      'ooooooooooo',
    ],
    pal: { o: '#5E559F', w: '#FFF6E6', d: '#9D92DA', y: '#FFD166' },
  },
  // 편지함
  mail: {
    rows: [
      'oooooooooooooo',
      'oFwwwwwwwwwwFo',
      'owFwwwwwwwwFwo',
      'owwFwwwwwwFwwo',
      'owwwFwrrwFwwwo',
      'owwwwFrrFwwwwo',
      'owwwwwFFwwwwwo',
      'owwwwwwwwwwwwo',
      'owwwwwwwwwwwwo',
      'osssssssssssso',
      'oooooooooooooo',
    ],
    pal: { o: '#5E559F', F: '#9488CC', w: '#FFFFFF', s: '#E4E0F5', r: '#E8789A' },
  },
  // 아직 도착하지 않은 편지 (자물쇠 봉투)
  mailLocked: {
    rows: [
      'oooooooooooooo',
      'oFwwwwwwwwwwFo',
      'owFwwwwwwwwFwo',
      'owwFwwkkwwFwwo',
      'owwwFkwwkFwwwo',
      'owwwwYYYYwwwwo',
      'owwwwYkkYwwwwo',
      'owwwwYYYYwwwwo',
      'owwwwwwwwwwwwo',
      'osssssssssssso',
      'oooooooooooooo',
    ],
    pal: { o: '#5E559F', F: '#9488CC', w: '#FFFFFF', s: '#E4E0F5', k: '#7A5A10', Y: '#FFD166' },
  },
  // 집 앞에서 방으로 들어가는 집
  house: {
    rows: [
      '.......o.......',
      '......oro......',
      '.....orrro.....',
      '....orrrrro....',
      '...orrrrrrro...',
      '..orrrrrrrrro..',
      '.orrrrrrrrrrro.',
      'ooowwwwwwwwwooo',
      '..owwwdddwwwo..',
      '..owwwdddwwwo..',
      '..owwwddywwwo..',
      '..owwwdddwwwo..',
      '..ooooooooooo..',
    ],
    pal: { o: '#5E559F', r: '#9D92DA', w: '#FFF6E6', d: '#B88A5A', y: '#FFD166' },
  },
  // 편지 쓰기 (연필)
  pencil: {
    rows: [
      '........oo..',
      '.......orro.',
      '......oyorro',
      '.....oyyyoro',
      '....oyyyyyo.',
      '...oyyyyyo..',
      '..oyyyyyo...',
      '.owyyyyo....',
      '.owwyyo.....',
      'owwwoo......',
      'oowo........',
      'ooo.........',
    ],
    pal: { o: '#4B438A', y: '#FFD166', r: '#FFB3C9', w: '#FFF6E6' },
  },
  // 여기를 눌러 보라는 아래 화살표
  tapArrow: {
    rows: [
      '...ooooo...',
      '...orrro...',
      '...orrro...',
      'oooorrroooo',
      'orrrrrrrrro',
      '.orrrrrrro.',
      '..orrrrro..',
      '...orrro...',
      '....oro....',
      '.....o.....',
    ],
    pal: { o: '#A61E1E', r: '#FA5252' },
  },
  // 꾸미기 (옷걸이)
  hanger: {
    rows: [
      '......oo......',
      '.....o..o.....',
      '........o.....',
      '.......o......',
      '......o.......',
      '....oo.oo.....',
      '..oo.....oo...',
      'oo.........oo.',
      'oooooooooooooo',
    ],
    pal: { o: '#7B72C4' },
  },
  // 오늘의 미션 (느낌표 말풍선)
  bang: {
    rows: [
      '.ooooooooo.',
      'owwwwwwwwwo',
      'owwwwrwwwwo',
      'owwwwrwwwwo',
      'owwwwrwwwwo',
      'owwwwrwwwwo',
      'owwwwwwwwwo',
      'owwwwrwwwwo',
      'owwwwwwwwwo',
      '.ooowwoooo.',
      '...owo.....',
      '...oo......',
    ],
    pal: { o: '#5E559F', w: '#FFFFFF', r: '#E8789A' },
  },
  // 펫 쓰다듬기 (하트)
  heart: {
    rows: [
      '..ooo...ooo..',
      '.owwho.ohhho.',
      'owwhhhohhhhho',
      'owhhhhhhhhhho',
      'ohhhhhhhhhhdo',
      'ohhhhhhhhhhdo',
      '.ohhhhhhhhdo.',
      '..ohhhhhhdo..',
      '...ohhhhdo...',
      '....ohhdo....',
      '.....odo.....',
      '......o......',
    ],
    pal: { o: '#4A4458', h: '#F28AA8', w: '#FFFFFF', d: '#D9668A' },
  },
  // 펫 간식 (쿠키)
  cookie: {
    rows: [
      '...ooooo...',
      '.oocccccoo.',
      '.ocdccccco.',
      'occcccdccco',
      'occcccccdco',
      'ocdccccccco',
      'occccdcccco',
      '.occcccdco.',
      '.oocccccoo.',
      '...ooooo...',
    ],
    pal: { o: '#4A4458', c: '#E8B36A', d: '#7A4A2A' },
  },
  // 장바구니
  cart: {
    rows: [
      'oo...........',
      '.oo..........',
      '..ooooooooooo',
      '..o.........o',
      '..o.........o',
      '...o.......o.',
      '...ooooooooo.',
      '...o.........',
      '...oooooooo..',
      '....oo...oo..',
      '....oo...oo..',
    ],
    pal: { o: '#4A4458' },
  },
  // 공부방 (펼친 책)
  study: {
    rows: [
      '.ooo.....ooo.',
      'owwwoo.oowwwo',
      'owllwwowwllwo',
      'owwwwwowwwwwo',
      'owllwwowwllwo',
      'owwwwwowwwwwo',
      'owllwwowwllwo',
      'owwwwwowwwwwo',
      'ooooooooooooo',
      '.....ooo.....',
    ],
    pal: { o: '#5E559F', w: '#FFFFFF', l: '#B3A8E6' },
  },
}
