import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'

const MAX_SIDE = 1600
const JPEG_QUALITY = 0.8

/**
 * 사진 한 장을 찍거나 앨범에서 골라, 긴 쪽 1600px의 JPEG로 줄인다.
 * 그림만 새로 저장하므로 원본에 들어 있던 위치 · 기기 정보는 빠진다 (올린 사진은 주소만 알면 열린다).
 * 앨범은 고른 사진만 받는 시스템 화면이라 권한을 묻지 않는다.
 * @param {'CAMERA'|'ALBUM'} source
 * @returns {Promise<string|null>} 줄인 사진의 폰 안 주소. 고르지 않고 닫았으면 null
 * @throws {{ code: 'CAMERA_DENIED' }} 카메라 권한이 없을 때. 그 밖의 오류는 사진을 열지 못한 것
 */
export async function pickPhoto(source) {
  if (source === 'CAMERA') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync()
    if (!granted) throw Object.assign(new Error('camera denied'), { code: 'CAMERA_DENIED' })
  }
  const launch = source === 'CAMERA' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync
  const { canceled, assets } = await launch({ mediaTypes: ['images'], quality: 1 })
  if (canceled || !assets?.length) return null

  const image = await ImageManipulator.manipulate(assets[0].uri, { maxWidth: MAX_SIDE, maxHeight: MAX_SIDE }).renderAsync()
  const { uri } = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY })
  return uri
}
