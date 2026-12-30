import { SNACK_EXP, STROKE_EXP, addExp, isGrown } from '../utils/petGrowth.js'
import { ApiError, hasServer, request } from './client.js'

// 펫 돌보기. 서버 주소가 없으면 앱 안에서 규칙대로 계산해 돌려준다.

export const PET_NAME_MAX = 8
/** 돌보는 펫 말고 방에 함께 살 수 있는 수 */
export const MAX_COMPANIONS = 2

const PET_KINDS = ['PENG', 'HAM', 'OTTER', 'REDPANDA', 'HEDGEHOG', 'CAPY']
let mockCompanionId = 0

export class PetCareError extends Error {
  /** @param {'STROKE_LIMIT'|'SNACK_LIMIT'|'NO_SNACK'|'EGG'|'NOT_GROWN'|'ROOM_FULL'} code */
  constructor(code) {
    super(code)
    this.code = code
  }
}

const SERVER_CODES = { STROKE_LIMIT_EXCEEDED: 'STROKE_LIMIT', NO_SNACK: 'NO_SNACK', SNACK_LIMIT_EXCEEDED: 'SNACK_LIMIT', PET_IS_EGG: 'EGG', PET_NOT_GROWN: 'NOT_GROWN', PET_ROOM_FULL: 'ROOM_FULL' }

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

/**
 * 새 알 데려오기. 다 큰 펫은 방에 함께 살고, 방이 꽉 찼으면 독립시킬 펫을 골라 보낸다.
 * @param {{ releaseId?: number, releaseCurrent?: boolean }} [release]
 * @returns {Promise<object>} 새 알이 된 펫. companions는 방에 함께 사는 펫
 */
export async function adoptEgg(pet, release = {}) {
  if (hasServer) return send('POST', '/api/pets/me/adopt', release)
  if (!isGrown(pet.level)) throw new PetCareError('NOT_GROWN')
  const companions = pet.companions ?? []
  const full = companions.length >= MAX_COMPANIONS
  if (full && release.releaseId == null && !release.releaseCurrent) throw new PetCareError('ROOM_FULL')
  const stay = companions.filter((c) => c.id !== release.releaseId)
  if (!release.releaseCurrent) stay.push({ id: ++mockCompanionId, kind: pet.kind, name: pet.name, accessory: pet.accessory })
  const candidates = PET_KINDS.filter((k) => !stay.some((c) => c.kind === k))
  const kind = candidates[Math.floor(Math.random() * candidates.length)]
  return { ...pet, kind, name: null, level: 1, exp: 0, accessory: null, companions: stay }
}

/** 펫 이름 짓기·바꾸기. @returns {Promise<{ name: string }>} 저장된 값 */
export async function renamePet(name) {
  return hasServer ? send('PATCH', '/api/pets/me/name', { name }) : { name }
}
