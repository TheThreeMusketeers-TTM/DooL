import CoupleScreen from './CoupleScreen.js'
import WaitingScreen from './WaitingScreen.js'
import useCoupleLink from './useCoupleLink.js'

/**
 * 커플 연결과 연결 대기. 두 화면을 오가도 내 코드를 다시 받지 않게 여기서 들고 있는다.
 * @param {boolean} props.waiting 연결 대기 화면을 보여 줄지
 * @param {boolean} props.returning 짝꿍이 탈퇴해서 돌아온 사람인지 (캐릭터가 이미 있다)
 * @param {() => void} props.onBack 뒤로. 두 화면 모두 사귄 날짜로 간다
 * @param {() => void} props.onWait 연결 대기 화면으로
 * @param {() => void} props.onCanceled 가입을 취소해서 계정을 지웠을 때
 * @param {() => void} props.onConnected 연결됐을 때. 내가 코드를 넣었거나 짝꿍이 내 코드를 넣었거나
 */
export default function CoupleFlow({ waiting, returning, onBack, onWait, onCanceled, onConnected }) {
  const { invite, problem, connect } = useCoupleLink(waiting, onConnected)
  const common = { invite, problem, returning, onBack, onCanceled, onConnected }
  if (waiting) return <WaitingScreen {...common} />
  return <CoupleScreen {...common} connect={connect} onWait={onWait} />
}
