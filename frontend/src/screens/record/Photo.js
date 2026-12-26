import { useState } from 'react'
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'

/**
 * 사진 한 장. 받는 동안과 못 받았을 때를 보여 주고, 못 받았으면 눌러서 다시 받는다. 크기는 style로 정한다.
 * @param {string} props.uri 바뀌면 key도 바꿔 넣는다
 * @param {string} props.label 읽어 줄 말
 * @param {() => void} [props.onPress] 없으면 누를 수 없다
 * @param {React.ReactNode} [props.children] 사진 위에 겹칠 것
 */
export default function Photo({ uri, label, onPress, style, children }) {
  const [state, setState] = useState('LOADING')
  const [turn, setTurn] = useState(0)
  const failed = state === 'FAILED'

  const retry = () => {
    setState('LOADING')
    setTurn(turn + 1)
  }

  return (
    <Pressable
      onPress={failed ? retry : onPress}
      disabled={!failed && !onPress}
      accessibilityRole={failed || onPress ? 'button' : 'image'}
      accessibilityLabel={failed ? `${label}, 불러오지 못했어요. 다시 시도` : label}
      style={({ pressed }) => [styles.box, style, pressed && styles.pressed]}
    >
      {failed ? (
        <Text style={styles.failed}>{'사진을 불러오지 못했어요\n눌러서 다시 시도'}</Text>
      ) : (
        <>
          <Image key={turn} source={{ uri }} style={styles.image} resizeMode="cover" resizeMethod="resize" onLoad={() => setState('READY')} onError={() => setState('FAILED')} />
          {state === 'LOADING' && (
            <View style={styles.cover}>
              <ActivityIndicator color={colors.primary} />
            </View>
          )}
        </>
      )}
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lineSoft },
  image: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  failed: { paddingHorizontal: 12, fontSize: 12, lineHeight: 20, color: colors.muted, textAlign: 'center' },
  pressed: { opacity: 0.8 },
})
