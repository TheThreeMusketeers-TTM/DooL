// 도트 아이콘 데이터. rows의 글자 하나가 도트 하나이고, pal에 없는 글자('.')는 투명이다.

export const PIXEL_ICONS = {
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
}
