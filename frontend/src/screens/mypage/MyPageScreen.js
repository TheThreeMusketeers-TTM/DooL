import { useCallback, useEffect, useMemo, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { hasServer } from '../../api/client.js'
import {
  changePassword,
  fetchMypageSummary,
  fetchPetAlbum,
  fetchQnaBookDetail,
  fetchQnaBooks,
  mypageErrorMessage,
  saveQnaBookCover,
  updateMyProfile,
  verifyCurrentPassword,
  withdrawAccount,
} from '../../api/mypage.js'
import { Text } from '../../components/AppText.js'
import ConfirmDialogModal from '../../components/ConfirmDialogModal.js'
import { PixelPet } from '../../components/pixel'
import TabBar from '../../components/TabBar.js'
import { unregisterDevice } from '../../push/device.js'
import { colors } from '../../theme/colors.js'
import DdayScreen from '../dday/DdayScreen.js'
import DecorScreen from '../decor/DecorScreen.js'
import TopBar from '../home/TopBar.js'
import { HOME_MOCK } from '../home/homeMock.js'
import NotificationSettings from '../notification/NotificationSettings.js'
import AccountWithdrawModal from './AccountWithdrawModal.js'
import DoolProBannerCard from './DoolProBannerCard.js'
import PasswordChangeModal from './PasswordChangeModal.js'
import PetGrowthAlbumModal from './PetGrowthAlbumModal.js'
import ProfileCoupleCard from './ProfileCoupleCard.js'
import ProfileEditModal from './ProfileEditModal.js'
import QnaBookshelfModal from './QnaBookshelfModal.js'
import { MYPAGE_COLORS, MYPAGE_MOCK } from './mypageMock.js'
import { createInitialPetAlbum, summarizePetAlbum } from './petAlbumData.js'
import { createInitialQnaBooks, summarizeBookshelf } from './qnaBookshelfData.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

/**
 * 마이페이지 메인 화면 (DL-77, 하단 탭 5 '마이').
 * - 상단: 내 프로필 & 커플 정보 카드 (도트 캐릭터, 애칭, D-Day, 구독 상태)
 * - 중단: DooL Pro (커플 패스) 안내 영역 공간
 * - 1년 서재: 연간 1일 1문답 책장(DL-78) · 월별 펫 성장 앨범(DL-80) 진입 타일
 * - 계정 및 앱 설정: 프로필 수정(DL-81), 꾸미기, 기념일, 알림 설정(DL-82), 연결 해제·탈퇴(DL-83)
 */
export default function MyPageScreen({
  visible,
  onClose,
  me = HOME_MOCK.me,
  partner = HOME_MOCK.partner,
  pet = HOME_MOCK.pet,
  room = HOME_MOCK.room,
  startedOn = HOME_MOCK.startedOn,
  ddayTitle = HOME_MOCK.ddayTitle,
  email = MYPAGE_MOCK.email,
  subscription = MYPAGE_MOCK.subscription,
  librarySummary = MYPAGE_MOCK.librarySummary,
  coins = HOME_MOCK.coins,
  hasUnread = false,
  showTopBar = true,
  showTabBar = true,
  onPressCoin,
  onPressBuyCoin,
  onPressTab,
  onWalletChange,
  onSaveDecor,
  onChangeDday,
  onUpdateProfile,
  onPressDecor,
  onPressDday,
  onPressEditProfile,
  onPressQnaBookshelf,
  onPressPetAlbum,
  onPressNotificationSettings,
  onPressAccountDanger,
  onLogout,
  onWithdraw,
}) {
  const insets = useSafeAreaInsets()
  const [decorOpen, setDecorOpen] = useState(false)
  const [ddayOpen, setDdayOpen] = useState(false)
  const [profileEditOpen, setProfileEditOpen] = useState(false)
  const [bookshelfOpen, setBookshelfOpen] = useState(false)
  const [petAlbumOpen, setPetAlbumOpen] = useState(false)
  const [notificationSettingsOpen, setNotificationSettingsOpen] = useState(false)
  const [passwordChangeOpen, setPasswordChangeOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [qnaBooks, setQnaBooks] = useState(() => (hasServer ? [] : createInitialQnaBooks()))
  const [booksLoading, setBooksLoading] = useState(false)
  const [booksError, setBooksError] = useState(null)
  const [serverPetAlbum, setServerPetAlbum] = useState(null)
  const [petAlbumLoading, setPetAlbumLoading] = useState(false)
  const [petAlbumError, setPetAlbumError] = useState(null)
  const [nicknameOverride, setNicknameOverride] = useState(null)
  const [serverSummary, setServerSummary] = useState(null)
  const [toastMessage, setToastMessage] = useState(null)

  useEffect(() => {
    if (visible === false) return
    let active = true
    fetchMypageSummary()
      .then((summary) => {
        if (active && summary) setServerSummary(summary)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [visible])

  const loadQnaBooks = useCallback(async () => {
    if (!hasServer) return
    setBooksLoading(true)
    setBooksError(null)
    try {
      const list = await fetchQnaBooks()
      setQnaBooks(list)
    } catch (e) {
      setBooksError(mypageErrorMessage(e, '책장을 불러오지 못했어요.'))
    } finally {
      setBooksLoading(false)
    }
  }, [])

  useEffect(() => {
    if (bookshelfOpen && hasServer) {
      loadQnaBooks()
    }
  }, [bookshelfOpen, loadQnaBooks])

  const loadPetAlbum = useCallback(async () => {
    if (!hasServer) return
    setPetAlbumLoading(true)
    setPetAlbumError(null)
    try {
      const album = await fetchPetAlbum(pet)
      setServerPetAlbum(album)
    } catch (e) {
      setPetAlbumError(mypageErrorMessage(e, '펫 성장 앨범을 불러오지 못했어요.'))
    } finally {
      setPetAlbumLoading(false)
    }
  }, [pet])

  useEffect(() => {
    if (petAlbumOpen && hasServer) {
      loadPetAlbum()
    }
  }, [petAlbumOpen, loadPetAlbum])

  const resolvedMe = useMemo(() => {
    const baseName =
      !onUpdateProfile && nicknameOverride != null
        ? nicknameOverride
        : me?.name ?? serverSummary?.me?.nickname
    return {
      ...me,
      ...(baseName ? { name: baseName } : {}),
    }
  }, [me, nicknameOverride, onUpdateProfile, serverSummary?.me?.nickname])

  const resolvedPartner = useMemo(() => {
    const partnerName = partner?.name ?? serverSummary?.partner?.nickname
    return partnerName ? { ...partner, name: partnerName } : partner
  }, [partner, serverSummary?.partner?.nickname])

  const resolvedEmail = serverSummary?.me?.email ?? email
  const isEmailAccount = hasServer ? serverSummary?.me?.provider === 'EMAIL' : true
  const resolvedSubscription = serverSummary?.subscription ?? subscription
  const resolvedStartedOn = serverSummary?.couple?.startedOn ?? startedOn
  const resolvedDdayTitle = serverSummary?.couple?.ddayTitle ?? ddayTitle
  const resolvedCoins = serverSummary?.couple?.coins ?? coins

  const mockPetAlbum = useMemo(
    () => createInitialPetAlbum(pet),
    [pet?.kind, pet?.name, pet?.accessory, pet?.level],
  )
  const petAlbum = hasServer ? serverPetAlbum : mockPetAlbum
  const petAlbumSummary = useMemo(() => summarizePetAlbum(petAlbum ?? mockPetAlbum), [petAlbum, mockPetAlbum])
  const knownPetCount = serverPetAlbum
    ? petAlbumSummary.totalPetCount
    : hasServer
      ? 1 + (Array.isArray(pet?.companions) ? pet.companions.length : 0)
      : petAlbumSummary.totalPetCount

  const showToast = (message) => {
    setToastMessage(message)
    setTimeout(() => setToastMessage((cur) => (cur === message ? null : cur)), 2000)
  }

  const handleSaveProfile = async (updated) => {
    try {
      const saved = await updateMyProfile(updated)
      const nextNickname = saved?.nickname ?? updated.nickname
      setServerSummary((cur) =>
        cur ? { ...cur, me: { ...cur.me, nickname: nextNickname } } : cur,
      )
      if (onUpdateProfile) {
        onUpdateProfile({ nickname: nextNickname })
      } else {
        setNicknameOverride(nextNickname)
      }
      showToast('프로필을 저장했어요')
    } catch (e) {
      const err = new Error(e?.code || 'UNKNOWN')
      err.userMessage = mypageErrorMessage(e, '애칭을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
      throw err
    }
  }

  const handleOpenEditProfile = () => {
    if (onPressEditProfile) {
      onPressEditProfile()
      return
    }
    setProfileEditOpen(true)
  }

  const handleLoadBookDetail = async (year) => {
    if (!hasServer) return
    try {
      const detail = await fetchQnaBookDetail(year)
      if (!detail) return
      setQnaBooks((prev) =>
        prev.map((book) => (book.year === year ? { ...book, ...detail } : book)),
      )
    } catch (e) {
      const err = new Error(e?.code || 'UNKNOWN')
      err.userMessage = mypageErrorMessage(e, '문답 내용을 불러오지 못했어요.')
      throw err
    }
  }

  const handleUpdateQnaBook = async (updatedBook, draft, originalBook) => {
    try {
      const saved = await saveQnaBookCover(originalBook ?? updatedBook, draft ?? updatedBook)
      setQnaBooks((prev) =>
        prev.map((book) => (book.id === saved.id ? saved : book)),
      )
      showToast('책 표지를 저장했어요')
    } catch (e) {
      const err = new Error(e?.code || 'UNKNOWN')
      err.userMessage = mypageErrorMessage(e, '표지를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
      throw err
    }
  }

  const shelfSummary = useMemo(() => summarizeBookshelf(qnaBooks), [qnaBooks])
  const resolvedLibrarySummary = {
    ...librarySummary,
    qnaBookCount: serverSummary?.librarySummary?.qnaBookCount ?? shelfSummary.totalBooks,
    completedQnaCount: serverSummary?.librarySummary?.completedQnaCount ?? shelfSummary.totalAnswered,
    currentYear: serverSummary?.librarySummary?.currentYear ?? shelfSummary.latestYear,
    petReachedStages: serverSummary?.librarySummary?.petReachedStages ?? petAlbumSummary.reachedCount,
    petTotalStages: serverSummary?.librarySummary?.petTotalStages ?? petAlbumSummary.totalStages,
  }

  const defaultTitle = `${resolvedMe?.name || '나'} ♥ ${resolvedPartner?.name || '연인'}`

  const handleOpenBookshelf = () => {
    if (onPressQnaBookshelf) {
      onPressQnaBookshelf()
      return
    }
    setBookshelfOpen(true)
  }

  const handleOpenPetAlbum = () => {
    if (onPressPetAlbum) {
      onPressPetAlbum()
      return
    }
    setPetAlbumOpen(true)
  }

  const handleOpenDecor = () => {
    if (onPressDecor) {
      onPressDecor()
      return
    }
    setDecorOpen(true)
  }

  const handleOpenDday = () => {
    if (onPressDday) {
      onPressDday()
      return
    }
    setDdayOpen(true)
  }

  const handleOpenNotificationSettings = () => {
    if (onPressNotificationSettings) {
      onPressNotificationSettings()
      return
    }
    setNotificationSettingsOpen(true)
  }

  const handleVerifyCurrentPassword = async (currentPassword) => {
    try {
      await verifyCurrentPassword(currentPassword)
    } catch (e) {
      const err = new Error(e?.code || 'UNKNOWN')
      err.userMessage = mypageErrorMessage(e, '현재 비밀번호를 확인하지 못했어요.')
      throw err
    }
  }

  const handleChangePassword = async ({ currentPassword, newPassword }) => {
    try {
      await changePassword({ currentPassword, newPassword })
      setPasswordChangeOpen(false)
      showToast('비밀번호를 변경했어요')
    } catch (e) {
      const err = new Error(e?.code || 'UNKNOWN')
      err.userMessage = mypageErrorMessage(e, '비밀번호를 변경하지 못했어요. 잠시 후 다시 시도해 주세요.')
      throw err
    }
  }

  const handleCompleteWithdraw = async (confirmText) => {
    try {
      await withdrawAccount(confirmText)
    } catch (e) {
      const err = new Error(e?.code || 'UNKNOWN')
      err.userMessage = mypageErrorMessage(e, '탈퇴 처리를 완료하지 못했어요. 잠시 후 다시 시도해 주세요.')
      throw err
    }
  }

  const handleOpenAccountDanger = () => {
    if (onPressAccountDanger) {
      onPressAccountDanger()
      return
    }
    setWithdrawOpen(true)
  }

  const handleConfirmLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await unregisterDevice()
    } catch {
      // 푸시 토큰 해제 실패가 로그아웃 자체를 막지 않도록 넘어간다
    } finally {
      setLoggingOut(false)
      setLogoutConfirmOpen(false)
    }
    const finishLogout = onLogout ?? onWithdraw
    finishLogout?.()
  }

  const handleRequestClose = () => {
    if (logoutConfirmOpen) {
      if (!loggingOut) setLogoutConfirmOpen(false)
      return
    }
    if (withdrawOpen) {
      setWithdrawOpen(false)
      return
    }
    if (passwordChangeOpen) {
      setPasswordChangeOpen(false)
      return
    }
    if (notificationSettingsOpen) {
      setNotificationSettingsOpen(false)
      return
    }
    if (profileEditOpen) {
      setProfileEditOpen(false)
      return
    }
    if (petAlbumOpen) {
      setPetAlbumOpen(false)
      return
    }
    if (bookshelfOpen) {
      setBookshelfOpen(false)
      return
    }
    if (decorOpen) {
      setDecorOpen(false)
      return
    }
    if (ddayOpen) {
      setDdayOpen(false)
      return
    }
    onClose?.()
  }

  const fallbackAction = (title, message = '다음 단계에서 연결될 화면이에요') => () =>
    showDialog(title, message)

  const handleTab = (tab) => {
    if (onPressTab) {
      onPressTab(tab)
      return
    }
    if (tab.key === 'home') {
      onClose?.()
      return
    }
    if (tab.key !== 'my') {
      showDialog(tab.label, '준비 중인 화면이에요')
    }
  }

  const settingRows = [
    {
      key: 'profile',
      badge: '내 정보',
      title: '프로필 및 애칭 수정',
      sub: `현재 애칭 · ${resolvedMe?.name || '미설정'}`,
      onPress: handleOpenEditProfile,
    },
    {
      key: 'decor',
      badge: '꾸미기',
      title: '캐릭터 · 펫 · 방 꾸미기',
      sub: '옷장, 펫 소품, 방 인테리어 변경',
      onPress: handleOpenDecor,
    },
    {
      key: 'dday',
      badge: '기념일',
      title: '사귄 날짜 · D-Day 관리',
      sub: '기념일 제목 및 처음 만난 날 변경',
      onPress: handleOpenDday,
    },
    {
      key: 'notify',
      badge: '알림',
      title: '푸시 알림 상세 설정',
      sub: '전체 알림 · 종류별 ON/OFF · 방해 금지 시간',
      onPress: handleOpenNotificationSettings,
    },
    ...(isEmailAccount
      ? [
          {
            key: 'password',
            badge: '보안',
            title: '비밀번호 변경',
            sub: '현재 비밀번호 확인 후 새 비밀번호로 변경',
            onPress: () => setPasswordChangeOpen(true),
          },
        ]
      : []),
    {
      key: 'logout',
      badge: '계정',
      title: '로그아웃',
      sub: '계정과 기록은 유지하고 로그인 화면으로 이동',
      onPress: () => setLogoutConfirmOpen(true),
    },
  ]

  const body = (
    <View style={[styles.root, showTopBar && { paddingTop: insets.top }]}>
      {showTopBar && (
        <TopBar
          coins={resolvedCoins}
          hasUnread={hasUnread}
          onPressCoin={onPressCoin ?? fallbackAction('상점')}
          onPressBuyCoin={onPressBuyCoin ?? fallbackAction('코인 충전')}
        />
      )}

      <View style={styles.screen}>
        <View style={styles.subHeader}>
          <Text style={styles.title}>마이페이지</Text>
          <View style={styles.versionPill}>
            <Text style={styles.versionText}>DooL</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            !showTabBar && { paddingBottom: 24 + insets.bottom },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. 내 프로필 및 커플 정보 (5-1-1) */}
          <ProfileCoupleCard
            me={resolvedMe}
            partner={resolvedPartner}
            startedOn={resolvedStartedOn}
            ddayTitle={resolvedDdayTitle}
            email={resolvedEmail}
            subscription={resolvedSubscription}
            onPressEditProfile={handleOpenEditProfile}
            onPressDday={handleOpenDday}
            onPressDecor={handleOpenDecor}
          />

          {/* 2. DooL Pro (커플 패스) 안내 영역 공간 */}
          <DoolProBannerCard subscription={resolvedSubscription} />

          {/* 3. 1년 서재 섹션 (5-2) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>1년 서재</Text>
              <Text style={styles.sectionSub}>우리의 기록과 펫 추억을 모아봐요</Text>
            </View>

            <View style={styles.libraryGrid}>
              <Pressable
                onPress={handleOpenBookshelf}
                style={({ pressed }) => [styles.libraryCard, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="연간 1일 1문답 책장 열기"
              >
                <View style={styles.bookVisual}>
                  <View style={[styles.miniBook, styles.miniBookBack]} />
                  <View style={[styles.miniBook, styles.miniBookMid]} />
                  <View style={[styles.miniBook, styles.miniBookFront]}>
                    <Text style={styles.miniBookYear}>{resolvedLibrarySummary.currentYear}</Text>
                    <View style={styles.miniBookRibbon} />
                  </View>
                </View>
                <Text style={styles.libraryTitle}>1일 1문답 책장</Text>
                <Text style={styles.libraryMeta}>
                  책 {resolvedLibrarySummary.qnaBookCount}권 · {resolvedLibrarySummary.completedQnaCount}개 기록
                </Text>
              </Pressable>

              <Pressable
                onPress={handleOpenPetAlbum}
                style={({ pressed }) => [styles.libraryCard, styles.petCard, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="월별 펫 성장 앨범 열기"
              >
                <View style={styles.petVisual}>
                  <PixelPet
                    pet={pet?.kind ?? 'HAM'}
                    level={pet?.level ?? 2}
                    accessory={pet?.accessory ?? null}
                    scale={2}
                  />
                </View>
                <Text style={styles.libraryTitle}>펫 성장 앨범</Text>
                <Text style={styles.libraryMeta}>
                  {knownPetCount > 1
                    ? `총 ${knownPetCount}마리 · ${pet?.name || '우리 펫'}`
                    : `${pet?.name || '우리 펫'} · ${resolvedLibrarySummary.petReachedStages}/${resolvedLibrarySummary.petTotalStages}단계`}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* 4. 계정 및 앱 설정 섹션 (5-3) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>계정 및 앱 설정</Text>
            </View>

            <View style={styles.menuCard}>
              {settingRows.map((row, idx) => (
                <Pressable
                  key={row.key}
                  onPress={row.onPress}
                  style={({ pressed }) => [
                    styles.menuRow,
                    idx > 0 && styles.menuRowDivider,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={row.title}
                >
                  <View style={styles.menuBadge}>
                    <Text style={styles.menuBadgeText}>{row.badge}</Text>
                  </View>
                  <View style={styles.menuTextWrap}>
                    <Text style={styles.menuTitle}>{row.title}</Text>
                    <Text style={styles.menuSub} numberOfLines={1}>
                      {row.sub}
                    </Text>
                  </View>
                  <Text style={styles.menuChevron}>›</Text>
                </Pressable>
              ))}
            </View>

            {/* 위험 메뉴 분리 영역 (5-3-5 커플 연결 해제 · 회원 탈퇴) */}
            <Pressable
              onPress={handleOpenAccountDanger}
              style={({ pressed }) => [styles.dangerCard, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="커플 연결 해제 및 회원 탈퇴"
            >
              <View style={styles.menuTextWrap}>
                <Text style={styles.dangerTitle}>커플 연결 해제 · 회원 탈퇴</Text>
                <Text style={styles.menuSub}>연결을 해제하면 내 계정도 함께 탈퇴돼요</Text>
              </View>
              <Text style={styles.dangerChevron}>›</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>

      {showTabBar && <TabBar current="my" onPressTab={handleTab} />}

      {toastMessage ? (
        <View pointerEvents="none" style={[styles.toastWrap, { bottom: Math.max(insets.bottom, 12) + 74 }]}>
          <View style={styles.toastPill}>
            <Text style={styles.toastText}>{toastMessage}</Text>
          </View>
        </View>
      ) : null}

      {/* 마이페이지 위에서 바로 열리는 프로필 수정 · 1년 서재 · 꾸미기 · 기념일 화면 */}
      <ProfileEditModal
        visible={profileEditOpen}
        me={resolvedMe}
        email={resolvedEmail}
        onSave={handleSaveProfile}
        onPressOpenDecor={() => {
          setProfileEditOpen(false)
          handleOpenDecor()
        }}
        onPressOpenDday={() => {
          setProfileEditOpen(false)
          handleOpenDday()
        }}
        onClose={() => setProfileEditOpen(false)}
      />
      <QnaBookshelfModal
        visible={bookshelfOpen}
        books={qnaBooks}
        loading={booksLoading}
        error={booksError}
        onRetry={loadQnaBooks}
        onLoadBookDetail={hasServer ? handleLoadBookDetail : undefined}
        onUpdateBook={handleUpdateQnaBook}
        onClose={() => setBookshelfOpen(false)}
      />
      <PetGrowthAlbumModal
        visible={petAlbumOpen}
        album={petAlbum}
        loading={petAlbumLoading}
        error={petAlbumError}
        onRetry={loadPetAlbum}
        onClose={() => setPetAlbumOpen(false)}
      />
      <DecorScreen
        visible={decorOpen}
        initialTab="character"
        me={me}
        partner={partner}
        pet={pet}
        room={room}
        coins={coins}
        snacks={pet?.snacks ?? 0}
        onWalletChange={onWalletChange}
        onSave={onSaveDecor}
        onClose={() => setDecorOpen(false)}
      />
      <DdayScreen
        visible={ddayOpen}
        onClose={() => setDdayOpen(false)}
        startedOn={startedOn}
        title={ddayTitle}
        defaultTitle={defaultTitle}
        onChange={onChangeDday}
      />
      <NotificationSettings
        visible={notificationSettingsOpen}
        onClose={() => setNotificationSettingsOpen(false)}
      />
      <PasswordChangeModal
        visible={passwordChangeOpen}
        onVerifyCurrentPassword={handleVerifyCurrentPassword}
        onChangePassword={handleChangePassword}
        onClose={() => setPasswordChangeOpen(false)}
      />
      <AccountWithdrawModal
        visible={withdrawOpen}
        me={resolvedMe}
        partner={resolvedPartner}
        pet={pet}
        startedOn={resolvedStartedOn}
        completedQnaCount={resolvedLibrarySummary.completedQnaCount}
        coins={resolvedCoins}
        onCompleteWithdraw={handleCompleteWithdraw}
        onFinishWithdraw={() => {
          setWithdrawOpen(false)
          onWithdraw?.()
        }}
        onClose={() => setWithdrawOpen(false)}
      />
      <ConfirmDialogModal
        visible={logoutConfirmOpen}
        title="로그아웃할까요?"
        message="계정과 커플 기록은 안전하게 유지되며, 로그인 화면으로 이동해요."
        confirmLabel="로그아웃"
        cancelLabel="취소"
        loading={loggingOut}
        onCancel={() => !loggingOut && setLogoutConfirmOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </View>
  )

  if (visible === undefined) return body

  return (
    <Modal visible={visible} animationType="none" statusBarTranslucent onRequestClose={handleRequestClose}>
      {body}
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.white,
  },
  screen: {
    flex: 1,
    backgroundColor: MYPAGE_COLORS.bg,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  title: {
    fontSize: 18,
    color: colors.text,
  },
  versionPill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    backgroundColor: MYPAGE_COLORS.card,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
  },
  versionText: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 24,
    gap: 14,
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 14,
    color: colors.text,
  },
  sectionSub: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  libraryGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  libraryCard: {
    flex: 1,
    backgroundColor: MYPAGE_COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  petCard: {
    borderColor: MYPAGE_COLORS.heartBorder,
  },
  bookVisual: {
    width: 64,
    height: 54,
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  miniBook: {
    position: 'absolute',
    width: 34,
    height: 44,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  miniBookBack: {
    left: 6,
    bottom: 4,
    backgroundColor: '#E5DFF6',
    borderColor: '#C5B9EB',
    transform: [{ rotate: '-10deg' }],
  },
  miniBookMid: {
    right: 6,
    bottom: 4,
    backgroundColor: '#FDE8EF',
    borderColor: '#F2C0D2',
    transform: [{ rotate: '10deg' }],
  },
  miniBookFront: {
    bottom: 2,
    width: 38,
    height: 48,
    backgroundColor: MYPAGE_COLORS.primary,
    borderColor: MYPAGE_COLORS.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBookYear: {
    fontSize: 9,
    color: colors.white,
  },
  miniBookRibbon: {
    position: 'absolute',
    bottom: -4,
    right: 6,
    width: 6,
    height: 10,
    backgroundColor: '#FFD166',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  petVisual: {
    width: 64,
    height: 54,
    borderRadius: 12,
    backgroundColor: MYPAGE_COLORS.heartSoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.heartBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  libraryTitle: {
    fontSize: 12.5,
    color: colors.text,
    marginTop: 2,
  },
  libraryMeta: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
    textAlign: 'center',
  },
  menuCard: {
    backgroundColor: MYPAGE_COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 10,
  },
  menuRowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: MYPAGE_COLORS.border,
  },
  menuBadge: {
    width: 48,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    alignItems: 'center',
  },
  menuBadgeText: {
    fontSize: 10,
    color: MYPAGE_COLORS.primaryDark,
  },
  menuTextWrap: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    fontSize: 13,
    color: colors.text,
  },
  menuSub: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  menuChevron: {
    fontSize: 18,
    color: MYPAGE_COLORS.textMuted,
  },
  dangerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: MYPAGE_COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3D2D2',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 10,
  },
  dangerTitle: {
    fontSize: 12.5,
    color: MYPAGE_COLORS.danger,
  },
  dangerChevron: {
    fontSize: 18,
    color: MYPAGE_COLORS.danger,
  },
  toastWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  toastPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(34, 28, 52, 0.9)',
  },
  toastText: {
    fontSize: 12,
    color: colors.white,
  },
  pressed: {
    opacity: 0.78,
  },
})
