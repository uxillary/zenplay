// A compact, labelled indicator of actual requirement progress, never a score.
export const ProgressMarks = ({ value, target, label = 'Recorded progress' }: { value: number; target: number; label?: string }) => {
  const current = Math.max(0, Math.min(target, value))
  return <span className="zp-visual-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={target} aria-valuenow={current} aria-valuetext={`${current} of ${target} recorded`}>
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="12" className="zp-progress-track" /><circle cx="16" cy="16" r="12" pathLength="100" strokeDasharray={`${target ? current / target * 100 : 0} 100`} className="zp-progress-value" transform="rotate(-90 16 16)" /></svg><span aria-hidden="true">{current}<span className="zp-progress-divider"> / {target}</span></span>
  </span>
}
