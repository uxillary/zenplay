import { StarPortrait } from './StarPortrait'
import type { StarStage } from './model'
import { lightMarks, type StarSetting } from './presentation'

export const StarDisplay = ({ stage, count, setting, label }: { stage: StarStage; count: number; setting: StarSetting; label: string }) => {
  const marks = lightMarks(count)
  return <div className="zp-stars-jewel zp-stars-mounted" data-star-mount={setting.id}>
    <StarPortrait key={stage.id} stage={stage} />
    {marks.slots > 0 ? <div className="zp-stars-light-marks" role="img" aria-label={`${marks.filled} light ${marks.filled === 1 ? 'mark' : 'marks'} collected between forms; each extra star adds one`} data-light-marks={marks.filled}>
      {Array.from({ length: marks.slots }, (_, index) => <i aria-hidden="true" key={index} data-lit={index < marks.filled} />)}
    </div> : null}
    <span>{label}</span>
  </div>
}
