import { useEffect, useRef } from 'react'
import { audio } from './service'

// Restoration, settings changes and reopening completion UI are silent.
export const useCompletionSound = (complete: boolean, ready = true) => {
  const previous = useRef({ complete, ready })
  useEffect(() => {
    if (ready && previous.current.ready && complete && !previous.current.complete) audio.play('complete')
    previous.current = { complete, ready }
  }, [complete, ready])
}
