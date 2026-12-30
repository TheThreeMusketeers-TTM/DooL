import { SNACK_EXP, STROKE_EXP, addExp } from '../utils/petGrowth.js'
import { ApiError, hasServer, request } from './client.js'

// 펫 돌보기. 서버 주소가 없으면 앱 안에서 규칙대로 계산해 돌려준다.

export const PET_NAME_MAX = 8

export class PetCareError extends Error {
  /** @param {'STROKE_LIMIT'|'SNACK_LIMIT'|'NO_SNACK'|'EGG'} code */
  constructor(code) {
    super(code)
    this.code = code
  }
}

const SERVER_CODES = { STROKE_LIMIT_EXCEEDED: 'STROKE_LIMIT', NO_SNACK: 'NO_SNACK', SNACK_LIMIT_EXCEEDED: 'SNACK_LIMIT', PET_IS_EGG: 'EGG' }

async function send(method, path, body) {
  try {
    return await request(method, path, body)
  } catch (e) {
    if (e instanceof ApiError && SERVER_CODES[e.code]) throw new PetCareError(SERVER_CODES[e.code])
    throw e
  }
}

/** 서버의 펫 상태. 서버 주소가 없으면 null (지금 값을 그대로 쓴다) */
export async function fetchPet() {
  return hasServer ? send('GET', '/api/pets/me') : null
}

/** 보내기 전에 알 수 있는 거절 이유. 없으면 null */
export function careBlocker(kind, pet) {
  if (kind === 'pat') return (pet.strokesLeft ?? 0) <= 0 ? 'STROKE_LIMIT' : null
  if (pet.level <= 1) return 'EGG'
  if (pet.snackFeedsLeft <= 0) return 'SNACK_LIMIT'
  return (pet.snacks ?? 0) <= 0 ? 'NO_SNACK' : null
}

/** 돌본 뒤의 예상 상태. 응답을 기다리지 않고 먼저 보여줄 때도 쓴다 */
export function predictCare(kind, pet) {
  if (kind === 'pat') return { ...addExp(pet, STROKE_EXP), strokesLeft: pet.strokesLeft - 1, snacks: pet.snacks, snackFeedsLeft: pet.snackFeedsLeft }
  return { ...addExp(pet, SNACK_EXP), strokesLeft: pet.strokesLeft, snacks: pet.snacks - 1, snackFeedsLeft: pet.snackFeedsLeft - 1 }
}

async function care(kind, path, pet) {
  if (hasServer) return send('POST', path)
  const blocker = careBlocker(kind, pet)
  if (blocker) throw new PetCareError(blocker)
  return predictCare(kind, pet)
}

/**
 * 쓰다듬기. 경험치 +5, 한 사람당 하루 정해진 횟수까지.
 * @returns {Promise<{ level, exp, leveledUp, strokesLeft, snacks, snackFeedsLeft }>}
 */
export const strokePet = (pet) => care('pat', '/api/pets/me/stroke', pet)

/**
 * 간식 주기. 간식 1개를 쓰고 경험치 +20, 커플당 하루 정해진 횟수까지. 알(Lv1)은 간식을 먹지 못한다.
 * @returns {Promise<{ level, exp, leveledUp, strokesLeft, snacks, snackFeedsLeft }>}
 */
export const feedSnack = (pet) => care('snack', '/api/pets/me/snack', pet)

/** 펫 이름 짓기·바꾸기. @returns {Promise<{ name: string }>} 저장된 값 */
export async function renamePet(name) {
  return hasServer ? send('PATCH', '/api/pets/me/name', { name }) : { name }
}
