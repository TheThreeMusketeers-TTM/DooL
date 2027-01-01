import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { isPasswordFormat } from '../../api/auth.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthButton from './AuthButton.js'
import AuthField from './AuthField.js'
import PasswordChecklist from './PasswordChecklist.js'
import ResetLayout from './ResetLayout.js'
import { authErrorMessage } from './authMessages.js'
import useKeepButtonVisible from './useKeepButtonVisible.js'

/**
 * 비밀번호 찾기 3단계: 새 비밀번호.
 * @param {(password: string) => Promise<void>} props.onSave 새 비밀번호 저장. 실패하면 던진다
 */
export default function ResetPasswordScreen({ onBack, onSave }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const confirmRef = useRef(null)
  const { scrollRef, lastField } = useKeepButtonVisible()

  const ready = isPasswordFormat(password) && confirm === password

  const submit = async () => {
    if (!ready || loading) return
    setLoading(true)
    setError(null)
    try {
      await onSave(password)
    } catch (e) {
      // 화면에서는 길이와 영문·숫자만 본다. 나머지(64자, 공백, 한글)는 서버가 알려 준다
      setError(e.code === 'INVALID_PASSWORD_FORMAT' ? '영문과 숫자를 섞어 8~64자로, 공백과 한글 없이 써 주세요' : authErrorMessage(e))
      setLoading(false)
    }
  }

  const footer = (
    <View style={styles.footer}>
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <AuthButton label="비밀번호 바꾸기" onPress={submit} disabled={!ready} loading={loading} />
    </View>
  )

  return (
    <ResetLayout icon="shield" title="새 비밀번호" guide="앞으로 로그인할 때 쓸 비밀번호예요." onBack={onBack} footer={footer} scrollRef={scrollRef}>
      {/* 첫 칸에서도 아래 체크리스트가 키보드에 가리지 않게 같이 스크롤한다 */}
      <AuthField
        {...lastField}
        label="NEW PASSWORD"
        placeholder="8자 이상, 영문+숫자"
        value={password}
        onChangeText={(v) => {
          setPassword(v)
          setError(null)
        }}
        secureTextEntry
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        submitBehavior="submit"
      />
      <AuthField
        {...lastField}
        ref={confirmRef}
        style={styles.next}
        label="PASSWORD AGAIN"
        placeholder="한 번 더"
        value={confirm}
        onChangeText={(v) => {
          setConfirm(v)
          setError(null)
        }}
        secureTextEntry
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <PasswordChecklist style={styles.checks} password={password} confirm={confirm} />
    </ResetLayout>
  )
}

const styles = StyleSheet.create({
  next: { marginTop: 18 },
  checks: { marginTop: 14 },
  error: { marginBottom: 10, fontSize: 13, color: colors.danger, textAlign: 'center' },
  footer: { paddingBottom: 18 },
})
