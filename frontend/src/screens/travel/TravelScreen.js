import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { hasServer } from '../../api/client.js'
import {
  createTravelLog as createTravelLogApi,
  deleteTravelLog as deleteTravelLogApi,
  fetchTravelOverview,
  fetchTravelStamps,
  travelErrorMessage,
  updateRegionCoverPhoto as updateRegionCoverPhotoApi,
  updateTravelLog as updateTravelLogApi,
} from '../../api/travel.js'
import { Text } from '../../components/AppText.js'
import TabBar from '../../components/TabBar.js'
import { colors } from '../../theme/colors.js'
import {
  buildStampBookEntries,
  canEditTravelLog,
  collectRegionPhotos,
  getRegionByCode,
  pruneRegionCoverMap,
  summarizeTravelLogs,
} from '../../utils/koreaMap.js'
import TopBar from '../home/TopBar.js'
import CoverPhotoPickerModal from './CoverPhotoPickerModal.js'
import KoreaPuzzleMap from './KoreaPuzzleMap.js'
import RegionLogsModal from './RegionLogsModal.js'
import RegionPreviewCard from './RegionPreviewCard.js'
import StampBookModal from './StampBookModal.js'
import TravelLogFormModal from './TravelLogFormModal.js'
import TravelProgressCard from './TravelProgressCard.js'
import {
  createInitialTravelLogs,
  createTravelLog,
  deleteTravelLog,
  TRAVEL_COLORS,
  updateRegionCoverPhoto,
  updateTravelLog,
} from './travelMock.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

const DEFAULT_COINS = 1240

/**
 * 여행(데이트 지도) 메인 화면 (DL-61).
 * 상단 공통 바(TopBar) 아래에 대한민국 17개 시·도 도트 퍼즐 맵과 선택 지역 요약 카드를 보여준다.
 */
export default function TravelScreen({
  visible,
  onClose,
  initialLogs,
  coins = DEFAULT_COINS,
  hasUnread = false,
  showTopBar = true,
  showTabBar = true,
  onPressCoin,
  onPressBuyCoin,
 
  onPressTab,
  onPressViewRegionLogs,
  onPressAddRegionLog,
}) {
  const insets = useSafeAreaInsets()
  const [logs, setLogs] = useState(() =>
    initialLogs ?? (hasServer ? [] : createInitialTravelLogs()),
  )
  const [regionCoverMap, setRegionCoverMap] = useState({})
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [serverStampBook, setServerStampBook] = useState(null)
  const [stampsLoading, setStampsLoading] = useState(false)
  const [stampsError, setStampsError] = useState(null)
  const [viewMode, setViewMode] = useState('photo')
  const [selectedRegionCode, setSelectedRegionCode] = useState('SEOUL')
  const [stampBookOpen, setStampBookOpen] = useState(false)
  const [logsModalOpen, setLogsModalOpen] = useState(false)
  const [coverPickerOpen, setCoverPickerOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingLog, setEditingLog] = useState(null)
  const returnToLogsRef = useRef(false)
  const coverReturnToLogsRef = useRef(false)
  const latestReqRef = useRef(0)
  const stampReqRef = useRef(0)

  const loadStampBook = useCallback(async () => {
    if (!hasServer || initialLogs) return
    const reqId = ++stampReqRef.current
    setStampsLoading(true)
    setStampsError(null)
    try {
      const book = await fetchTravelStamps()
      if (reqId !== stampReqRef.current || !book) return
      setServerStampBook(book)
    } catch (e) {
      if (reqId !== stampReqRef.current) return
      setStampsError(travelErrorMessage(e, '스탬프 도감을 불러오지 못했어요.'))
    } finally {
      if (reqId === stampReqRef.current) setStampsLoading(false)
    }
  }, [initialLogs])

  useEffect(() => {
    if (!stampBookOpen) return
    loadStampBook()
  }, [stampBookOpen, loadStampBook])

  const loadTravelOverview = useCallback(async () => {
    if (!hasServer || initialLogs) return
    const reqId = ++latestReqRef.current
    setLoading(true)
    setLoadError(null)
    try {
      const overview = await fetchTravelOverview()
      if (reqId !== latestReqRef.current || !overview) return
      setLogs(overview.logs)
      setRegionCoverMap(overview.regionCoverMap)
    } catch (e) {
      if (reqId !== latestReqRef.current) return
      setLoadError(travelErrorMessage(e, '여행 지도를 불러오지 못했어요.'))
    } finally {
      if (reqId === latestReqRef.current) setLoading(false)
    }
  }, [initialLogs])

  useEffect(() => {
    if (visible === false) return
    loadTravelOverview()
  }, [visible, loadTravelOverview])

  const summary = useMemo(() => summarizeTravelLogs(logs, regionCoverMap), [logs, regionCoverMap])
  const stampEntries = useMemo(() => buildStampBookEntries(summary), [summary])
  const selectedRegion = useMemo(() => getRegionByCode(selectedRegionCode), [selectedRegionCode])
  const selectedSummary = summary.byRegion[selectedRegionCode]
  const selectedRegionPhotos = useMemo(
    () => collectRegionPhotos(logs, selectedRegionCode),
    [logs, selectedRegionCode],
  )

  const fallbackAction = (label) => () => showDialog(label, '준비 중인 화면이에요')

  const handleTab = (tab) => {
    if (onPressTab) {
      onPressTab(tab)
      return
    }
    if (tab.key === 'home') {
      onClose?.()
      return
    }
    if (tab.key !== 'travel') {
      showDialog(tab.label, '준비 중인 화면이에요')
    }
  }

  const handleSelectRegion = (regionCode) => {
    if (!regionCode) return
    if (regionCode === selectedRegionCode && summary.byRegion[regionCode]?.visited) {
      setLogsModalOpen(true)
      return
    }
    setSelectedRegionCode(regionCode)
  }

  const handleViewLogs = (region) => {
    if (onPressViewRegionLogs) {
      onPressViewRegionLogs(region)
      return
    }
    if (region?.code) setSelectedRegionCode(region.code)
    setLogsModalOpen(true)
  }

  const handleAddLog = (region, { returnToLogs = false } = {}) => {
    if (onPressAddRegionLog) {
      onPressAddRegionLog(region)
      return
    }
    if (region?.code) setSelectedRegionCode(region.code)
    returnToLogsRef.current = returnToLogs
    setEditingLog(null)
    setLogsModalOpen(false)
    setFormOpen(true)
  }

  const handleEditLog = (log) => {
    if (!canEditTravelLog(log)) return
    returnToLogsRef.current = true
    setEditingLog(log)
    setLogsModalOpen(false)
    setFormOpen(true)
  }

  const closeForm = () => {
    const shouldReopenLogs = returnToLogsRef.current
    returnToLogsRef.current = false
    setFormOpen(false)
    setEditingLog(null)
    if (shouldReopenLogs) {
      setLogsModalOpen(true)
    }
  }

  const handleOpenCoverPicker = (region, { returnToLogs = false } = {}) => {
    if (region?.code) setSelectedRegionCode(region.code)
    coverReturnToLogsRef.current = returnToLogs
    setLogsModalOpen(false)
    setCoverPickerOpen(true)
  }

  const closeCoverPicker = () => {
    const shouldReopenLogs = coverReturnToLogsRef.current
    coverReturnToLogsRef.current = false
    setCoverPickerOpen(false)
    if (shouldReopenLogs) {
      setLogsModalOpen(true)
    }
  }

  const handleSaveCoverPhoto = async (regionCode, photoId) => {
    let updated
    try {
      updated = hasServer && !initialLogs
        ? await updateRegionCoverPhotoApi(regionCode, photoId)
        : await updateRegionCoverPhoto(regionCode, photoId)
    } catch (e) {
      const err = new Error(travelErrorMessage(e, '대표 사진을 변경하지 못했어요.'))
      err.userMessage = err.message
      throw err
    }
    setRegionCoverMap((cur) => ({ ...cur, [updated.region]: updated.photoId }))
    setServerStampBook(null)
    closeCoverPicker()
  }

  const handleSubmitLog = async (draft) => {
    if (editingLog) {
      if (!canEditTravelLog(editingLog)) return
      let updated
      try {
        updated = hasServer && !initialLogs
          ? await updateTravelLogApi(editingLog.id, draft)
          : await updateTravelLog(editingLog, draft)
      } catch (e) {
        const err = new Error(travelErrorMessage(e, '여행 기록을 수정하지 못했어요.'))
        err.userMessage = err.message
        throw err
      }
      const nextLogs = logs.map((item) => (item.id === updated.id ? updated : item))
      setLogs(nextLogs)
      setRegionCoverMap((cur) => pruneRegionCoverMap(nextLogs, cur))
      setServerStampBook(null)
      setSelectedRegionCode(updated.region)
      closeForm()
      return
    }

    let created
    try {
      created = hasServer && !initialLogs
        ? await createTravelLogApi(draft)
        : await createTravelLog(draft)
    } catch (e) {
      const err = new Error(travelErrorMessage(e, '여행 기록을 등록하지 못했어요.'))
      err.userMessage = err.message
      throw err
    }
    const nextLogs = [created, ...logs]
    setLogs(nextLogs)
    setServerStampBook(null)
    setSelectedRegionCode(created.region)
    closeForm()
  }

  const handleDeleteLog = async (targetLog) => {
    if (!canEditTravelLog(targetLog)) return
    try {
      if (hasServer && !initialLogs) {
        await deleteTravelLogApi(targetLog.id)
      } else {
        await deleteTravelLog(targetLog.id)
      }
    } catch (e) {
      const err = new Error(travelErrorMessage(e, '여행 기록을 삭제하지 못했어요.'))
      err.userMessage = err.message
      throw err
    }
    const nextLogs = logs.filter((item) => item.id !== targetLog.id)
    setLogs(nextLogs)
    setRegionCoverMap((cur) => pruneRegionCoverMap(nextLogs, cur))
    setServerStampBook(null)
    if (editingLog?.id === targetLog.id) {
      closeForm()
    }
  }

  const handleRequestClose = () => {
    if (formOpen) {
      closeForm()
      return
    }
    if (coverPickerOpen) {
      closeCoverPicker()
      return
    }
    if (logsModalOpen) {
      setLogsModalOpen(false)
      return
    }
    if (stampBookOpen) {
      setStampBookOpen(false)
      return
    }
    onClose?.()
  }

  const body = (
    <View style={[styles.root, showTopBar && { paddingTop: insets.top }]}>
      {showTopBar && (
        <TopBar
          coins={coins}
          hasUnread={hasUnread}
          onPressCoin={onPressCoin ?? fallbackAction('상점')}
          onPressBuyCoin={onPressBuyCoin ?? fallbackAction('코인 충전')}
        />
      )}

      <View style={styles.screen}>
        <View style={styles.subHeader}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>데이트 지도</Text>
            {loading ? <ActivityIndicator size="small" color={TRAVEL_COLORS.primary} /> : null}
          </View>
          <Pressable
            onPress={() => setStampBookOpen(true)}
            hitSlop={6}
            style={({ pressed }) => [styles.countPill, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="지역 스탬프 도감 열기"
          >
            <Text style={styles.countText}>
              도감 {summary.visitedCount}/{summary.totalCount}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, !showTabBar && { paddingBottom: 24 + insets.bottom }]}
          showsVerticalScrollIndicator={false}
        >
          {loadError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{loadError}</Text>
              <Pressable
                onPress={loadTravelOverview}
                style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.retryBtnText}>다시 시도</Text>
              </Pressable>
            </View>
          ) : null}
          <TravelProgressCard
            visitedCount={summary.visitedCount}
            totalCount={summary.totalCount}
            progressPercent={summary.progressPercent}
            progressLabel={summary.progressLabel}
            onPressOpenStamps={() => setStampBookOpen(true)}
          />

          <KoreaPuzzleMap
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            selectedRegionCode={selectedRegionCode}
            regionSummaryMap={summary.byRegion}
            onSelectRegion={handleSelectRegion}
          />

          <RegionPreviewCard
            region={selectedRegion}
            summary={selectedSummary}
            onPressViewLogs={handleViewLogs}
            onPressChangeCover={(region) => handleOpenCoverPicker(region, { returnToLogs: false })}
            onPressAddLog={handleAddLog}
          />
        </ScrollView>
      </View>

      {showTabBar && <TabBar current="travel" onPressTab={handleTab} />}

      <StampBookModal
        visible={stampBookOpen}
        entries={serverStampBook?.entries ?? stampEntries}
        visitedCount={serverStampBook?.visitedCount ?? summary.visitedCount}
        totalCount={serverStampBook?.totalCount ?? summary.totalCount}
        progressPercent={serverStampBook?.progressPercent ?? summary.progressPercent}
        loading={stampsLoading}
        error={stampsError}
        onRetry={loadStampBook}
        selectedRegionCode={selectedRegionCode}
        onSelectRegion={setSelectedRegionCode}
        onClose={() => setStampBookOpen(false)}
      />

      <RegionLogsModal
        visible={logsModalOpen}
        region={selectedRegion}
        logs={selectedSummary?.logs ?? []}
        coverPhotoUrl={selectedSummary?.coverPhotoUrl ?? null}
        photoCount={selectedSummary?.photoCount ?? 0}
        onPressAdd={() => handleAddLog(selectedRegion, { returnToLogs: true })}
        onPressChangeCover={() => handleOpenCoverPicker(selectedRegion, { returnToLogs: true })}
        onPressEdit={handleEditLog}
        onPressDelete={handleDeleteLog}
        onClose={() => setLogsModalOpen(false)}
      />

      <CoverPhotoPickerModal
        visible={coverPickerOpen}
        region={selectedRegion}
        photos={selectedRegionPhotos}
        currentCoverPhotoId={selectedSummary?.coverPhotoId ?? null}
        onSelectSave={handleSaveCoverPhoto}
        onPressAddPhoto={(region) => {
          coverReturnToLogsRef.current = false
          setCoverPickerOpen(false)
          handleAddLog(region)
        }}
        onCancel={closeCoverPicker}
      />

      <TravelLogFormModal
        visible={formOpen}
        initialRegionCode={selectedRegionCode}
        initialLog={editingLog}
        onCancel={closeForm}
        onSubmit={handleSubmitLog}
        onDelete={handleDeleteLog}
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
    backgroundColor: TRAVEL_COLORS.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: TRAVEL_COLORS.border,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 16,
    backgroundColor: TRAVEL_COLORS.bg,
  },
  title: {
    fontSize: 16,
    color: colors.text,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#FFF5F5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F3C7C7',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 11.5,
    color: '#A62D2D',
  },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: TRAVEL_COLORS.primary,
  },
  retryBtnText: {
    fontSize: 11,
    color: colors.white,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: TRAVEL_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: TRAVEL_COLORS.primaryBorder,
  },
  countText: {
    fontSize: 11,
    color: TRAVEL_COLORS.primaryDark,
  },
  pressed: {
    opacity: 0.78,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
  },
})
