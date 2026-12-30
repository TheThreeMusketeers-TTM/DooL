import { useEffect, useState } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text, TextInput } from '../../components/AppText.js'
import { colors } from '../../theme/colors.js'
import BookCoverPreview, { BookStickerIcon } from './BookCoverPreview.js'
import { MYPAGE_COLORS } from './mypageMock.js'
import {
  BOOK_COVER_PALETTES,
  BOOK_STICKER_LIST,
  BOOKSHELF_COLORS,
  MAX_BOOK_SUBTITLE_LENGTH,
  MAX_BOOK_TITLE_LENGTH,
  normalizeBookCoverUpdate,
} from './qnaBookshelfData.js'
import { DialogHost, showDialog } from '../../components/dialog.js'

/**
 * 연간 1일 1문답 책 표지 꾸미기 화면 (DL-79, 5-2-2).
 * - 표지 색상(8종), 도트 스티커(8종+없음), 대표 사진(expo-image-picker), 제목·부제를
 *   상단 대형 책 표지 미리보기와 함께 실시간으로 꾸미고 저장한다.
 */
export default function BookCoverEditorModal({ visible, book, onSave, onClose }) {
  const insets = useSafeAreaInsets()
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [coverColor, setCoverColor] = useState('lavender')
  const [sticker, setSticker] = useState('heart')
  const [coverPhotoUrl, setCoverPhotoUrl] = useState(null)
  const [pickingPhoto, setPickingPhoto] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!visible || !book) return
    setTitle(book.title ?? '')
    setSubtitle(book.subtitle ?? '')
    setCoverColor(book.coverColor ?? 'lavender')
    setSticker(book.sticker ?? null)
    setCoverPhotoUrl(book.coverPhotoUrl ?? null)
    setSaving(false)
  }, [visible, book])

  if (!book) return null

  const previewBook = {
    ...book,
    title: title.trim() || `${book.year} 우리의 문답`,
    subtitle: subtitle.trim(),
    coverColor,
    sticker,
    coverPhotoUrl,
  }

  const handlePickPhoto = async () => {
    if (pickingPhoto) return
    setPickingPhoto(true)
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) {
        showDialog('사진 접근 권한 필요', '표지에 넣을 사진을 고르려면 갤러리 권한을 허용해 주세요.')
        return
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.85,
      })
      if (!result.canceled && result.assets?.[0]?.uri) {
        setCoverPhotoUrl(result.assets[0].uri)
      }
    } catch {
      showDialog('사진을 불러오지 못했어요', '잠시 후 다시 시도해 주세요.')
    } finally {
      setPickingPhoto(false)
    }
  }

  const handleReset = () => {
    setTitle(`${book.year} 우리의 문답`)
    setSubtitle(book.subtitle ?? '')
    setCoverColor('lavender')
    setSticker('heart')
    setCoverPhotoUrl(null)
  }

  const handleSave = async () => {
    if (saving) return
    const draft = {
      title,
      subtitle,
      coverColor,
      sticker,
      coverPhotoUrl,
    }
    const updated = normalizeBookCoverUpdate(book, draft)
    setSaving(true)
    try {
      await onSave?.(updated, draft)
      onClose?.()
    } catch (e) {
      showDialog(
        '표지를 저장하지 못했어요',
        e?.userMessage || '잠시 후 다시 시도해 주세요.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[styles.root, { paddingTop: insets.top }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* 상단 헤더 */}
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="닫기"
          >
            <Text style={styles.iconBtnText}>✕</Text>
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>표지 꾸미기</Text>
            <Text style={styles.headerSub}>{book.year}년 문답 책</Text>
          </View>
          <Pressable
            onPress={handleSave}
            disabled={saving}
            hitSlop={8}
            style={({ pressed }) => [
              styles.saveHeaderBtn,
              saving && styles.saveHeaderBtnDisabled,
              pressed && !saving && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="표지 저장"
          >
            <Text style={styles.saveHeaderText}>{saving ? '저장 중...' : '저장'}</Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 24 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 실시간 대형 책 표지 미리보기 */}
          <View style={styles.previewStage}>
            <BookCoverPreview book={previewBook} size="large" />
            <Pressable
              onPress={handleReset}
              hitSlop={8}
              style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="기본 표지로 초기화"
            >
              <Text style={styles.resetBtnText}>기본값으로</Text>
            </Pressable>
          </View>

          {/* 1. 표지 색상 선택 */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>표지 색상</Text>
            <View style={styles.paletteGrid}>
              {BOOK_COVER_PALETTES.map((item) => {
                const selected = item.key === coverColor
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setCoverColor(item.key)}
                    style={({ pressed }) => [
                      styles.colorChip,
                      selected && styles.colorChipSelected,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.label} 표지 색`}
                    accessibilityState={{ selected }}
                  >
                    <View
                      style={[
                        styles.colorSwatch,
                        { backgroundColor: item.cover, borderColor: item.spine },
                      ]}
                    >
                      {selected ? <Text style={[styles.checkMark, { color: item.text }]}>✓</Text> : null}
                    </View>
                    <Text style={[styles.colorLabel, selected && styles.colorLabelSelected]}>
                      {item.label}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          {/* 2. 도트 스티커 선택 */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>도트 스티커</Text>
            <View style={styles.stickerGrid}>
              <Pressable
                onPress={() => setSticker(null)}
                style={({ pressed }) => [
                  styles.stickerTile,
                  sticker === null && styles.stickerTileSelected,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="스티커 없음"
                accessibilityState={{ selected: sticker === null }}
              >
                <Text style={styles.noneIcon}>∅</Text>
                <Text style={[styles.stickerLabel, sticker === null && styles.colorLabelSelected]}>
                  없음
                </Text>
              </Pressable>

              {BOOK_STICKER_LIST.map((item) => {
                const selected = item.key === sticker
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setSticker(item.key)}
                    style={({ pressed }) => [
                      styles.stickerTile,
                      selected && styles.stickerTileSelected,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.label} 스티커`}
                    accessibilityState={{ selected }}
                  >
                    <View style={styles.stickerIconBg}>
                      <BookStickerIcon name={item.key} color={item.color} size={20} />
                    </View>
                    <Text style={[styles.stickerLabel, selected && styles.colorLabelSelected]}>
                      {item.label}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          {/* 3. 대표 사진 삽입/제거 */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.sectionTitle}>표지 대표 사진</Text>
              <Text style={styles.sectionHint}>
                {coverPhotoUrl ? '사진 적용 중' : '사진 없음 (스티커 표시)'}
              </Text>
            </View>

            <View style={styles.photoBtnRow}>
              <Pressable
                onPress={handlePickPhoto}
                disabled={pickingPhoto}
                style={({ pressed }) => [styles.photoPrimaryBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="갤러리에서 대표 사진 고르기"
              >
                <Text style={styles.photoPrimaryText}>
                  {pickingPhoto ? '불러오는 중...' : coverPhotoUrl ? '다른 사진 고르기' : '사진 삽입하기'}
                </Text>
              </Pressable>

              {coverPhotoUrl ? (
                <Pressable
                  onPress={() => setCoverPhotoUrl(null)}
                  style={({ pressed }) => [styles.photoRemoveBtn, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="대표 사진 제거"
                >
                  <Text style={styles.photoRemoveText}>사진 빼기</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* 4. 책 제목 & 부제 편집 */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>책 제목 · 부제</Text>

            <View style={styles.inputGroup}>
              <View style={styles.inputLabelRow}>
                <Text style={styles.inputLabel}>책 제목</Text>
                <Text style={styles.charCount}>
                  {title.length}/{MAX_BOOK_TITLE_LENGTH}
                </Text>
              </View>
              <TextInput
                value={title}
                onChangeText={setTitle}
                maxLength={MAX_BOOK_TITLE_LENGTH}
                placeholder={`${book.year} 우리의 문답`}
                placeholderTextColor={colors.faint}
                style={styles.input}
                accessibilityLabel="책 제목"
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputLabelRow}>
                <Text style={styles.inputLabel}>한 줄 부제</Text>
                <Text style={styles.charCount}>
                  {subtitle.length}/{MAX_BOOK_SUBTITLE_LENGTH}
                </Text>
              </View>
              <TextInput
                value={subtitle}
                onChangeText={setSubtitle}
                maxLength={MAX_BOOK_SUBTITLE_LENGTH}
                placeholder="올해의 기억을 한 줄로 남겨보세요"
                placeholderTextColor={colors.faint}
                style={styles.input}
                accessibilityLabel="한 줄 부제"
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <DialogHost />
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: MYPAGE_COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: MYPAGE_COLORS.border,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: {
    fontSize: 13,
    color: MYPAGE_COLORS.textMuted,
  },
  headerCenter: {
    alignItems: 'center',
    gap: 2,
  },
  headerTitle: {
    fontSize: 15,
    color: colors.text,
  },
  headerSub: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  saveHeaderBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: MYPAGE_COLORS.primary,
  },
  saveHeaderBtnDisabled: {
    opacity: 0.6,
  },
  saveHeaderText: {
    fontSize: 12,
    color: colors.white,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 12,
  },
  previewStage: {
    backgroundColor: BOOKSHELF_COLORS.wallBg,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: BOOKSHELF_COLORS.wallBorder,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  resetBtn: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: BOOKSHELF_COLORS.wallBorder,
  },
  resetBtnText: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    padding: 14,
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 13,
    color: colors.text,
  },
  sectionHint: {
    fontSize: 10.5,
    color: MYPAGE_COLORS.textMuted,
  },
  paletteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorChip: {
    width: '23%',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    backgroundColor: MYPAGE_COLORS.bg,
    gap: 5,
  },
  colorChipSelected: {
    borderColor: MYPAGE_COLORS.primary,
    borderWidth: 1.8,
    backgroundColor: MYPAGE_COLORS.primarySoft,
  },
  colorSwatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    fontSize: 13,
  },
  colorLabel: {
    fontSize: 9.5,
    color: MYPAGE_COLORS.textMuted,
  },
  colorLabelSelected: {
    color: MYPAGE_COLORS.primaryDark,
  },
  stickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  stickerTile: {
    width: '18.2%',
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    backgroundColor: MYPAGE_COLORS.bg,
    gap: 4,
  },
  stickerTileSelected: {
    borderColor: MYPAGE_COLORS.primary,
    borderWidth: 1.8,
    backgroundColor: MYPAGE_COLORS.primarySoft,
  },
  stickerIconBg: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#3B3452',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noneIcon: {
    fontSize: 18,
    color: MYPAGE_COLORS.textMuted,
    lineHeight: 30,
  },
  stickerLabel: {
    fontSize: 9,
    color: MYPAGE_COLORS.textMuted,
  },
  photoBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  photoPrimaryBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: MYPAGE_COLORS.primarySoft,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.primaryBorder,
    alignItems: 'center',
  },
  photoPrimaryText: {
    fontSize: 12,
    color: MYPAGE_COLORS.primaryDark,
  },
  photoRemoveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: MYPAGE_COLORS.bg,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    alignItems: 'center',
  },
  photoRemoveText: {
    fontSize: 12,
    color: MYPAGE_COLORS.danger,
  },
  inputGroup: {
    gap: 5,
  },
  inputLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputLabel: {
    fontSize: 11,
    color: MYPAGE_COLORS.textMuted,
  },
  charCount: {
    fontSize: 10,
    color: MYPAGE_COLORS.textMuted,
  },
  input: {
    backgroundColor: MYPAGE_COLORS.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: MYPAGE_COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.text,
  },
  pressed: {
    opacity: 0.78,
  },
})
