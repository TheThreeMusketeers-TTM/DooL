import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '../../components/AppText.js'
import { PixelCharacter } from '../../components/pixel'
import { colors } from '../../theme/colors.js'
import { anniversaries, ddayCount } from '../../utils/dday.js'
import { formatStartDateDot, MYPAGE_COLORS } from './mypageMock.js'

const PASSPORT_COLORS = {
  bg: '#E8E3F6',
  bgBorder: '#CEC5EC',
  innerDashed: '#BDB2E4',
  photoBg: '#F4F1FC',
  photoBorder: '#D5CDF0',
  fieldBg: '#FBF9F0',
  fieldBorder: '#DFD9C5',
  label: '#5A4F84',
  watermark: 'rgba(123, 114, 196, 0.12)',
}

/**
 * 마이페이지 상단 여권 스타일 내 프로필 카드 (DL-77, 5-1-1).
 * - 왼쪽에 '내 도트 캐릭터' 단독 증명사진을 배치한다.
 * - 오른쪽에는 크림색 여권 입력칸 스타일로 내 애칭, 연인, 사귄 날(D-Day), 우리 이름을 표시한다.
 */
export default function ProfileCoupleCard({
  me,
  partner,
  startedOn,
  ddayTitle,
  email,
  subscription,
  onPressEditProfile,
  onPressDday,
  onPressDecor,
}) {
  const days = startedOn ? ddayCount(startedOn) : null
  const nextMilestone = startedOn
    ? (() => {
        const { list, nextIndex } = anniversaries(startedOn)
        return list[nextIndex] ?? null
      })()
    : null

  const myName = me?.name || '나'
  const partnerName = partner?.name || '연인'
  const coupleTitle = ddayTitle || `${myName} ♥ ${partnerName}`
  const isPro = Boolean(subscription?.isPro)

  return (
    <View style={styles.passport}>
      {/* 여권 배경 워터마크 */}
      <View pointerEvents="none" style={styles.watermarkWrap}>
        <Text style={styles.watermarkText}>DooL</Text>
      </View>

      {/* 여권 안쪽 점선 테두리 */}
      <View style={styles.innerFrame}>
        {/* 여권 상단 헤더 */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={[styles.planBadge, isPro ? styles.planBadgePro : styles.planBadgeFree]}>
              <Text style={[styles.planBadgeText, isPro ? styles.planBadgeTextPro : styles.planBadgeTextFree]}>
                {isPro ? 'DooL Pro' : (subscription?.label ?? '무료 플랜')}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={onPressEditProfile}
            hitSlop={8}
            style={({ pressed }) => [styles.editBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="프로필 수정"
          >
            <Text style={styles.editBtnText}>수정</Text>
          </Pressable>
        </View>

        {/* 여권 본문: 왼쪽 내 캐릭터 증명사진 / 오른쪽 크림색 정보 칸 */}
        <View style={styles.bodyRow}>
          {/* 왼쪽: 내 도트 캐릭터 단독 증명사진 */}
          <Pressable
            onPress={onPressDecor}
            style={({ pressed }) => [styles.photoWrap, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="내 캐릭터 꾸미기로 이동"
          >
            <View style={styles.photoBox}>
              {/* 은은한 배경 도트 장식 */}
              <View style={styles.photoDotTopLeft} />
              <View style={styles.photoDotTopRight} />
              <View style={styles.photoDotBottomRight} />

              <PixelCharacter
                parts={me?.character?.parts ?? {}}
                colors={me?.character?.colors}
                scale={4}
              />
            </View>
          </Pressable>

          {/* 오른쪽: 여권 스타일 크림색 정보 칸들 */}
          <View style={styles.fieldsCol}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>내 애칭</Text>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldValue} numberOfLines={1}>
                  {myName}
                </Text>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>연인</Text>
              <View style={styles.fieldBox}>
                <Text style={styles.fieldValue} numberOfLines={1}>
                  {partnerName}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onPressDday}
              style={({ pressed }) => [styles.fieldGroup, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="사귄 날짜 및 기념일 관리"
            >
              <Text style={styles.fieldLabel}>사귄 날</Text>
              <View style={[styles.fieldBox, styles.fieldBoxRow]}>
                <Text style={styles.fieldValueSmall} numberOfLines={1}>
                  {formatStartDateDot(startedOn)}
                </Text>
                {days != null ? (
                  <View style={styles.ddayPill}>
                    <Text style={styles.ddayPillText}>D+{days}</Text>
                  </View>
                ) : null}
              </View>
            </Pressable>

            <Pressable
              onPress={onPressDday}
              style={({ pressed }) => [styles.fieldGroup, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="커플 기념일 상세 보기"
            >
              <Text style={styles.fieldLabel}>우리 이름</Text>
              <View style={[styles.fieldBox, styles.fieldBoxRow]}>
                <Text style={styles.fieldValueSmall} numberOfLines={1}>
                  {coupleTitle}
                </Text>
                <Text style={styles.fieldChevron}>›</Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* 여권 하단 바: 다가오는 기념일 + 로그인 계정 */}
        <View style={styles.footerRow}>
          <Text style={styles.mrzText} numberOfLines={1}>
            {email ? `계정 · ${email}` : myName}
          </Text>
          {nextMilestone ? (
            <View style={styles.milestonePill}>
              <Text style={styles.milestoneText}>
                {nextMilestone.label}{' '}
                {nextMilestone.daysLeft === 0 ? 'D-DAY' : `D-${nextMilestone.daysLeft}`}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  passport: {
    backgroundColor: PASSPORT_COLORS.bg,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: PASSPORT_COLORS.bgBorder,
    padding: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  watermarkWrap: {
    position: 'absolute',
    right: -10,
    top: 34,
    transform: [{ rotate: '-12deg' }],
  },
  watermarkText: {
    fontSize: 56,
    color: PASSPORT_COLORS.watermark,
    letterSpacing: 3,
  },
  innerFrame: {
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: PASSPORT_COLORS.innerDashed,
    padding: 12,
    gap: 11,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  planBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  planBadgeFree: {
    backgroundColor: MYPAGE_COLORS.card,
    borderColor: PASSPORT_COLORS.photoBorder,
  },
  planBadgePro: {
    backgroundColor: MYPAGE_COLORS.proBadgeBg,
    borderColor: MYPAGE_COLORS.proBorder,
  },
  planBadgeText: {
    fontSize: 9.5,
  },
  planBadgeTextFree: {
    color: MYPAGE_COLORS.primaryDark,
  },
  planBadgeTextPro: {
    color: MYPAGE_COLORS.proAccent,
  },
  editBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: PASSPORT_COLORS.fieldBg,
    borderWidth: 1,
    borderColor: PASSPORT_COLORS.fieldBorder,
  },
  editBtnText: {
    fontSize: 10.5,
    color: PASSPORT_COLORS.label,
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  photoWrap: {
    width: 116,
    position: 'relative',
    justifyContent: 'center',
  },
  photoBox: {
    width: 116,
    height: 156,
    borderRadius: 12,
    backgroundColor: PASSPORT_COLORS.photoBg,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  photoDotTopLeft: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(123, 114, 196, 0.14)',
  },
  photoDotTopRight: {
    position: 'absolute',
    top: 18,
    right: 12,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(233, 138, 166, 0.16)',
  },
  photoDotBottomRight: {
    position: 'absolute',
    bottom: 14,
    right: 10,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(123, 114, 196, 0.12)',
  },
  fieldsCol: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 6,
  },
  fieldGroup: {
    gap: 2.5,
  },
  fieldLabel: {
    fontSize: 8.5,
    color: PASSPORT_COLORS.label,
    letterSpacing: 0.4,
    paddingLeft: 2,
  },
  fieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PASSPORT_COLORS.fieldBg,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: PASSPORT_COLORS.fieldBorder,
    paddingVertical: 5.5,
    paddingHorizontal: 9,
  },
  fieldBoxRow: {
    justifyContent: 'space-between',
  },
  fieldValue: {
    fontSize: 13,
    color: colors.text,
    flexShrink: 1,
  },
  fieldValueSmall: {
    fontSize: 11.5,
    color: colors.text,
    flexShrink: 1,
  },
  ddayPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
  },
  ddayPillText: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  fieldChevron: {
    fontSize: 14,
    color: PASSPORT_COLORS.label,
    lineHeight: 15,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(189, 178, 228, 0.6)',
  },
  mrzText: {
    fontSize: 9.5,
    color: PASSPORT_COLORS.label,
    flex: 1,
    letterSpacing: 0.3,
  },
  milestonePill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    backgroundColor: PASSPORT_COLORS.fieldBg,
    borderWidth: 1,
    borderColor: PASSPORT_COLORS.fieldBorder,
  },
  milestoneText: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.primaryDark,
  },
  pressed: {
    opacity: 0.78,
  },
})
