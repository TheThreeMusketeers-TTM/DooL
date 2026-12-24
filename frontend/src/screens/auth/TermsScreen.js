import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { PROVIDER_LABELS, agreeTerms } from '../../api/auth.js'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import AuthButton from './AuthButton.js'
import AuthLayout from './AuthLayout.js'
import TermsChecklist, { NO_AGREEMENTS, requiredAgreed } from './TermsChecklist.js'
import { authErrorMessage } from './authMessages.js'

/**
 * 소셜로 처음 가입한 뒤 약관 동의. 필수 2개를 골라야 버튼이 켜진다.
 * @param {'kakao'|'naver'|'google'} props.provider 가입한 방법 (안내 문구에 쓴다)
 * @param {(step: string) => void} props.onDone 동의 저장 성공. step은 api/auth.js nextStep 값
 */
export default function TermsScreen({ provider, onBack, onDone }) {
  const [agreements, setAgreements] = useState(NO_AGREEMENTS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const ready = requiredAgreed(agreements)

  const submit = async () => {
    if (!ready || loading) return
    setLoading(true)
    setError(null)
    try {
      onDone(await agreeTerms(agreements))
    } catch (e) {
      setError(authErrorMessage(e))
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
      <AuthButton label="동의하고 시작하기" onPress={submit} disabled={!ready} loading={loading} />
    </View>
  )

  return (
    <AuthLayout label="TERMS" title={'시작하기 전에\n약관에 동의해 주세요'} onBack={onBack} footer={footer}>
      <Text style={styles.desc}>
        {PROVIDER_LABELS[provider] ?? '소셜'} 계정으로 가입했어요. 필수 약관에 동의하면 바로 캐릭터를 만들 수 있어요.
      </Text>
      <TermsChecklist style={styles.terms} value={agreements} onChange={setAgreements} />
    </AuthLayout>
  )
}

const styles = StyleSheet.create({
  desc: { marginTop: 10, fontSize: 14, lineHeight: 21, color: colors.muted },
  terms: { marginTop: 28 },
  footer: { paddingBottom: 18 },
  error: { marginBottom: 10, fontSize: 13, color: colors.danger, textAlign: 'center' },
})
