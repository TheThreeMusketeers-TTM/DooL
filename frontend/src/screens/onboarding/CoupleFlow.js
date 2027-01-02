import CoupleScreen from './CoupleScreen.js'
import WaitingScreen from './WaitingScreen.js'
import useCoupleLink from './useCoupleLink.js'

/**
 * 커플 연결과 연결 대기. 두 화면을 오가도 내 코드를 다시 받지 않게 여기서 들고 있는다.
 * @param {boolean} props.waiting 연결 대기 화면을 보여 줄지
 * @param {boolean} props.returning 짝꿍이 탈퇴해서 혼자 남은 사람인지
 * @param {boolean} props.hasCharacter 내 캐릭터가 이미 있는지. 연결 대기 화면의 내 자리에 쓴다
 * @param {() => void} props.onBack 뒤로. 두 화면 모두 사귄 날짜로 간다
 * @param {() => void} props.onWait 연결 대기 화면으로
 * @param {() => void} props.onCanceled 가입을 취소해서 계정을 지웠을 때
 * @param {() => void} props.onConnected 연결됐을 때. 내가 코드를 넣었거나 짝꿍이 내 코드를 넣었거나
 */
export default function CoupleFlow({ waiting, returning, hasCharacter, onBack, onWait, onCanceled, onConnected }) {
  const { invite, problem, connect } = useCoupleLink(waiting, onConnected)
  const common = { invite, problem, returning, onBack, onCanceled, onConnected }
  if (waiting) return <WaitingScreen {...common} hasCharacter={hasCharacter} />
  return <CoupleScreen {...common} connect={connect} onWait={onWait} />
}
