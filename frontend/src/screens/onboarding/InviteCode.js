import { useEffect, useState } from 'react'
import { Share, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { CODE_LENGTH } from '../../utils/inviteCode.js'
import { clock } from '../../utils/studyTime.js'

/** 공유 창을 열어 내 코드를 보낸다. 받은 사람이 글을 통째로 붙여 넣어도 코드만 들어간다 */
export function shareCode(code) {
  return Share.share({ message: `DooL에서 나랑 연결해요!\n초대 코드: ${code}` }).catch(() => {})
}

function Remaining({ until }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const seconds = Math.ceil((until - now) / 1000)
  return <Text style={styles.remaining}>{seconds > 0 ? `${clock(seconds).padStart(8, '0')} 남음` : '새 코드를 받고 있어요'}</Text>
}

/**
 * 내 초대 코드: "내 코드"와 남은 시간, 6칸
 * @param {{ code: string, until: number }|null} props.invite 아직 못 받았으면 null (빈 칸)
 * @param {boolean} props.onCard 연보라 카드 위에 놓을 때. 흰 칸이 너비를 꽉 채운다
 */
export default function InviteCode({ invite, onCard = false, style }) {
  return (
    <View style={style}>
      <View style={styles.head}>
        <Text style={styles.label}>내 코드</Text>
        {invite && <Remaining until={invite.until} />}
      </View>
      <View
        style={[styles.cells, onCard && styles.cellsOnCard]}
        accessible
        accessibilityLabel={invite ? `내 코드 ${invite.code.split('').join(' ')}` : '내 코드를 받는 중'}
      >
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <View key={i} style={[styles.cell, onCard && styles.cellOnCard]}>
            <Text style={[styles.char, onCard && styles.charOnCard]} maxFontSizeMultiplier={1.3}>
              {invite?.code[i] ?? ''}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 11, letterSpacing: 0.6, color: colors.muted },
  remaining: { fontSize: 11, letterSpacing: 0.6, color: colors.primaryText },
  cells: { marginTop: 10, flexDirection: 'row', justifyContent: 'space-between' },
  cellsOnCard: { gap: 6 },
  cell: { width: 42, height: 54, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  cellOnCard: { width: undefined, flex: 1, height: 48, backgroundColor: colors.white },
  char: { fontSize: 24, color: colors.text },
  charOnCard: { fontSize: 19 },
})
