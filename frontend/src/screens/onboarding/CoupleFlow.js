import CoupleScreen from './CoupleScreen.js'
import WaitingScreen from './WaitingScreen.js'
import useCoupleLink from './useCoupleLink.js'

/**
 * 커플 연결과 연결 대기. 두 화면을 오가도 내 코드를 다시 받지 않게 여기서 들고 있는다.
 * @param {boolean} props.waiting 연결 대기 화면을 보여 줄지
 * @param {object} [props.look] 방금 만든 내 캐릭터 { parts, colors }. 없으면 서버에서 받는다
 * @param {() => void} props.onBack 커플 연결 화면에서 뒤로
 * @param {(waiting: boolean) => void} props.onWaiting 두 화면 사이를 오갈 때
 * @param {() => void} props.onConnected 연결됐을 때. 내가 코드를 넣었거나 짝꿍이 내 코드를 넣었거나
 */
export default function CoupleFlow({ waiting, look, onBack, onWaiting, onConnected }) {
  const { invite, problem, connect } = useCoupleLink(waiting, onConnected)
  if (waiting) return <WaitingScreen invite={invite} problem={problem} look={look} onBack={() => onWaiting(false)} />
  return <CoupleScreen invite={invite} problem={problem} connect={connect} onBack={onBack} onWait={() => onWaiting(true)} />
}
