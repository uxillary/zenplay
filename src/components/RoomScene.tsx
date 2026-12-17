import { useLocale } from '../i18n/localeContext'
import { IllustratedCard } from './GameArtwork'

// Decorative still life, independent of the protected in-game card renderer.
export const RoomScene = () => { const { t } = useLocale(); return <div className="zp-room-scene" aria-hidden="true">
  <div className="zp-scene-orbit" />
  <div className="zp-scene-sudoku">{[5, '', 3, '', 7, '', 2, '', 9].map((value, index) => <span key={index}>{value}</span>)}</div>
  <IllustratedCard className="zp-scene-ace" />
  <IllustratedCard court="king" className="zp-scene-king" />
  <div className="zp-scene-tile">發</div>
  <span className="zp-scene-flower">✿</span>
  <span className="zp-scene-caption">{t('The everyday classics, beautifully simple.')}</span>
</div>
}
