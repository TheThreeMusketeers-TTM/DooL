import { SNACK_EXP, STROKE_EXP, addExp } from '../utils/petGrowth.js'

// 펫 돌보기. 펫 API(DL-19)가 생기기 전까지는 서버에 보내지 않고 앱 안에서 규칙대로 계산해 돌려준다.
// API가 생기면 이 함수들 안만 실제 요청으로 바꾼다 (DL-20).

export class PetCareError extends Error {
  /** @param {'STROKE_LIMIT'|'NO_SNACK'|'EGG'} code */
  constructor(code) {
    super(code)
    this.code = code
  }
}

/**
 * 쓰다듬기. 경험치 +5, 한 사람당 하루 정해진 횟수까지.
 * @param {{ level, exp, strokesLeft, snacks }} pet 지금 펫 상태
 * @returns {Promise<{ level, exp, leveledUp, strokesLeft, snacks }>}
 */
export async function strokePet(pet) {
  // TODO(DL-20): POST /api/pets/me/stroke
  if ((pet.strokesLeft ?? 0) <= 0) throw new PetCareError('STROKE_LIMIT')
  return { ...addExp(pet, STROKE_EXP), strokesLeft: pet.strokesLeft - 1, snacks: pet.snacks }
}

/**
 * 간식 주기. 간식 1개를 쓰고 경험치 +20. 알(Lv1)은 간식을 먹지 못한다.
 * @param {{ level, exp, strokesLeft, snacks }} pet 지금 펫 상태
 * @returns {Promise<{ level, exp, leveledUp, strokesLeft, snacks }>}
 */
export async function feedSnack(pet) {
  // TODO(DL-20): POST /api/pets/me/snack
  if (pet.level <= 1) throw new PetCareError('EGG')
  if ((pet.snacks ?? 0) <= 0) throw new PetCareError('NO_SNACK')
  return { ...addExp(pet, SNACK_EXP), strokesLeft: pet.strokesLeft, snacks: pet.snacks - 1 }
}
