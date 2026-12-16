import { useState } from 'react'
import { PixelRatio, StyleSheet, Text, View } from 'react-native'
import { colors } from '../../theme/colors.js'
import { fitRoom } from './roomLayout.js'

// 방 그림이 들어갈 자리. 영역 크기에 맞춰 방이 잘리지 않는 크기를 계산해 가운데 아래에 둔다.
// 방 그림과 캐릭터·펫은 DL-9에서 이 자리 안에 그린다.
export default function RoomStage({ children }) {
  const [area, setArea] = useState({ width: 0, height: 0 })
  const room = fitRoom(area.width, area.height, PixelRatio.get())

  return (
    <View style={styles.area} onLayout={(e) => setArea(e.nativeEvent.layout)}>
      {room.scale > 0 && (
        <View style={[styles.room, { width: room.width, height: room.height }]}>
          <Text style={styles.placeholder}>방 그림 자리</Text>
        </View>
      )}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: '#FAFAFB',
  },
  room: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lineSoft,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.faint,
  },
  placeholder: { fontSize: 12, fontWeight: '600', color: colors.faint },
})
