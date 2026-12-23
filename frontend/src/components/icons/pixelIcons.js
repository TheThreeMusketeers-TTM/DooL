// 도트 아이콘 데이터. rows의 글자 하나가 도트 하나이고, pal에 없는 글자('.')는 투명이다.

export const PIXEL_ICONS = {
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
