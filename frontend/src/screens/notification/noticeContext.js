import { createContext } from 'react'

// 종 팝업과 전체 보기는 화면마다 있는 상단바에서 뜨고, 눌렀을 때의 이동과 안 읽은 수는 홈이 맡는다
export const NoticeContext = createContext({ onOpen: () => {}, onUnread: () => {} })

// Modal이 닫히는 애니메이션이 끝나기를 기다리는 시간
export const MODAL_CLOSE_MS = 350
