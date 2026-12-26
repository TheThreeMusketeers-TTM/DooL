import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import { DOOL_PRO_BENEFITS, MYPAGE_COLORS } from './mypageMock.js'

const PREVIEW_TAGS = ['희귀 펫·스킨', '계절 테마', '무제한 백업', '성장 리포트']

/**
 * DooL Pro (프리미엄 커플 패스) 안내 영역 공간 (DL-77).
 * - 추후 구독 기능이 붙을 수 있도록 전용 배너 영역과 혜택 미리보기 모달 공간을 확보한다.
 * - 실제 결제 기능은 포함하지 않으며 '오픈 준비 중' 안내를 제공한다.
 */
export default function DoolProBannerCard({ subscription }) {
  const insets = useSafeAreaInsets()
  const [modalOpen, setModalOpen] = useState(false)
  const isPro = Boolean(subscription?.isPro)

  return (
    <>
      <Pressable
        onPress={() => setModalOpen(true)}
        style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="DooL Pro 커플 패스 혜택 미리보기"
      >
        <View style={styles.topRow}>
          <View style={styles.titleRow}>
            <View style={styles.proPill}>
              <Text style={styles.proPillText}>★ DooL Pro</Text>
            </View>
            <View style={styles.statusPill}>
              <Text style={styles.statusPillText}>{isPro ? '이용 중' : '준비 중'}</Text>
            </View>
          </View>
          <Text style={styles.moreText}>혜택 보기 ›</Text>
        </View>

        <Text style={styles.headline}>
          한 명만 구독해도 두 명 모두 적용되는 커플 패스
        </Text>

        <View style={styles.tagWrap}>
          {PREVIEW_TAGS.map((tag) => (
            <View key={tag} style={styles.tagChip}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      </Pressable>

      {/* DooL Pro 혜택 미리보기 모달 (추후 결제·구독 관리 화면으로 확장) */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.overlay}>
          <Pressable
            style={styles.fullFill}
            onPress={() => setModalOpen(false)}
            accessibilityLabel="DooL Pro 안내 닫기"
          />

          <View
            style={[
              styles.sheet,
              { marginTop: insets.top + 32, marginBottom: Math.max(insets.bottom, 16) + 16 },
            ]}
          >
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleWrap}>
                <View style={styles.proPill}>
                  <Text style={styles.proPillText}>★ DooL Pro</Text>
                </View>
                <Text style={styles.sheetTitle}>커플 패스 혜택 미리보기</Text>
              </View>
              <Pressable
                onPress={() => setModalOpen(false)}
                hitSlop={8}
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="닫기"
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </Pressable>
            </View>

            <View style={styles.couplePassBox}>
              <Text style={styles.couplePassTitle}>1명 결제 → 2명 모두 적용!</Text>
              <Text style={styles.couplePassSub}>
                커플 중 한 사람만 DooL Pro를 구독하면 연결된 연인에게도 모든 혜택이 자동으로 함께 열려요.
              </Text>
            </View>

            <ScrollView
              style={styles.benefitList}
              contentContainerStyle={styles.benefitListContent}
              showsVerticalScrollIndicator={false}
            >
              {DOOL_PRO_BENEFITS.map((item) => (
                <View key={item.key} style={styles.benefitRow}>
                  <View style={styles.benefitTag}>
                    <Text style={styles.benefitTagText}>{item.tag}</Text>
                  </View>
                  <View style={styles.benefitTextWrap}>
                    <Text style={styles.benefitTitle}>{item.title}</Text>
                    <Text style={styles.benefitDesc}>{item.desc}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            <View style={styles.comingSoonBox}>
              <Text style={styles.comingSoonText}>
                구독 결제 기능은 추후 업데이트로 오픈될 예정이에요
              </Text>
            </View>

            <Pressable
              onPress={() => setModalOpen(false)}
              style={({ pressed }) => [styles.confirmBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="확인"
            >
              <Text style={styles.confirmBtnText}>확인</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: MYPAGE_COLORS.proBg,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: MYPAGE_COLORS.proBorder,
    padding: 14,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  proPill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.proBadgeBg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.proBorder,
  },
  proPillText: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.proAccent,
  },
  statusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.card,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.proBorder,
  },
  statusPillText: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.textMuted,
  },
  moreText: {
    fontSize: 11,
    color: MYPAGE_COLORS.proAccent,
  },
  headline: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 19,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  tagChip: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    backgroundColor: MYPAGE_COLORS.card,
    borderWidth: 1,
    borderColor: '#F3E5BE',
  },
  tagText: {
    fontSize: 10,
    color: colors.text2,
  },
  overlay: {
    flex: 1,
    position: 'relative',
    backgroundColor: 'rgba(20, 16, 32, 0.56)',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  fullFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    maxHeight: '82%',
    backgroundColor: MYPAGE_COLORS.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 16,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetTitle: {
    fontSize: 15,
    color: colors.text,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: MYPAGE_COLORS.card,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 13,
    color: MYPAGE_COLORS.textMuted,
  },
  couplePassBox: {
    backgroundColor: MYPAGE_COLORS.proBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.proBorder,
    padding: 12,
    gap: 4,
  },
  couplePassTitle: {
    fontSize: 13,
    color: MYPAGE_COLORS.proAccent,
  },
  couplePassSub: {
    fontSize: 11,
    color: colors.text2,
    lineHeight: 17,
  },
  benefitList: {
    maxHeight: 320,
  },
  benefitListContent: {
    gap: 8,
    paddingBottom: 4,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: MYPAGE_COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 10,
  },
  benefitTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
    marginTop: 1,
  },
  benefitTagText: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  benefitTextWrap: {
    flex: 1,
    gap: 3,
  },
  benefitTitle: {
    fontSize: 12,
    color: colors.text,
  },
  benefitDesc: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
    lineHeight: 16,
  },
  comingSoonBox: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#EFECE6',
    alignItems: 'center',
  },
  comingSoonText: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  confirmBtn: {
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: MYPAGE_COLORS.primary,
    alignItems: 'center',
  },
  confirmBtnText: {
    fontSize: 13,
    color: colors.white,
  },
  pressed: {
    opacity: 0.78,
  },
})
