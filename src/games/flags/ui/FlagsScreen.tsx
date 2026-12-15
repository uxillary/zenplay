import { audio } from '../../../audio/service'
import { useCompletionSound } from '../../../audio/useCompletionSound'
import { useEffect, useRef, useState } from 'react'
import { continueFlagsPractice, continueFlagsRound, createFlagsGameState, createFlagsPracticeState, getReverseFlagOptionStatus, ROUND_LENGTH, submitFlagsAnswer, submitFlagsPracticeAnswer, type FlagsGameState, type FlagsPracticeState } from '../model/engine'
import { COUNTRIES, FLAG_REGIONS, getCountriesForRegion, type FlagRegion } from '../model/countries'
import { getFlagMemoryHook } from '../model/memoryHooks'
import { FlagCard } from './FlagCard'
import { FlagLearningFeedback } from './FlagLearningFeedback'
import { CompletionMark } from '../../../components/CompletionMark'
import { createSessionId } from '../../../persistence/gameSave'
import { recordSessionStarted, recordSessionCompleted } from '../../../progression/service'
import './flags-polish.css'

type Props = { onBack: () => void }
type Mode = 'classic' | 'practice' | 'reverse'
type Region = FlagRegion | 'all'
type Session =
  | { sessionId: string; mode: 'classic' | 'reverse'; region: Region; game: FlagsGameState }
  | { sessionId: string; mode: 'practice'; region: Region; game: FlagsPracticeState }

const modeOptions: readonly { value: Mode; label: string; description: string }[] = [
  { value: 'classic', label: 'Classic', description: 'See a flag, choose the country.' },
  { value: 'practice', label: 'Practice', description: 'Learn flags and retry missed answers.' },
  { value: 'reverse', label: 'Reverse', description: 'See a country, choose the flag.' },
]
const regionOptions: readonly { value: Region; label: string }[] = [
  { value: 'all', label: 'All countries' },
  ...FLAG_REGIONS.map((region) => ({ value: region, label: region })),
]

const ModeIllustration = ({ mode }: { mode: Mode }) => (
  <svg className="flags-mode-art" viewBox="0 0 80 44" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {mode === 'practice' ? <>
      <path d="M19 12a19 19 0 0 1 36-1m0-7 1 8-8-1M59 32a19 19 0 0 1-36 1m0 7-1-8 8 1" />
      <path d="M35 32V14l13 3-13 5" /><path d="m45 29 3 3 6-7" />
    </> : <>
      <path d={mode === 'classic' ? 'M9 34V9l21 4-21 7' : 'M54 34V9l21 4-21 7'} />
      <path d="M34 22h12m-4-4 4 4-4 4" />
      <rect x={mode === 'classic' ? 53 : 5} y="12" width="23" height="20" rx="3" />
      <path d={mode === 'classic' ? 'M59 19h11m-11 6h7' : 'M11 19h11m-11 6h7'} />
    </>}
  </svg>
)

export const FlagsScreen = ({ onBack }: Props) => {
  const [mode, setMode] = useState<Mode>('classic')
  const [region, setRegion] = useState<Region>('all')
  const [session, setSession] = useState<Session | null>(null)
  const setupHeading = useRef<HTMLHeadingElement>(null)
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const questionPrompt = useRef<HTMLHeadingElement>(null)
  const continueButton = useRef<HTMLButtonElement>(null)
  const previousView = useRef({ hasSession: false, token: '', complete: false })

  const game = session?.game
  const complete = session?.mode === 'practice'
    ? session.game.complete
    : session ? session.game.index >= ROUND_LENGTH : false
  useCompletionSound(Boolean(complete))
  const feedback = game?.feedback ?? null
  const learningHook = feedback ? getFlagMemoryHook(feedback.answer.id) : undefined
  const question = session?.mode === 'practice'
    ? session.game.question
    : session ? session.game.round[session.game.index] : undefined
  const questionToken = session?.mode === 'practice'
    ? `practice-${session.game.turn}`
    : session ? `${session.mode}-${session.game.index}` : ''

  useEffect(() => {
    if (!complete || !session) return
    const common = { gameId: 'flags' as const, outcome: 'completed' as const, region: session.region }
    void recordSessionCompleted(session.sessionId, session.mode === 'practice'
      ? { ...common, mode: 'practice', learned: session.game.learnedIds.length, additionalAttempts: session.game.additionalAttempts }
      : { ...common, mode: session.mode, correct: session.game.correctCount, questions: session.game.round.length })
  }, [complete, session])

  useEffect(() => {
    const previous = previousView.current
    if (!session) {
      if (previous.hasSession) setupHeading.current?.focus()
    } else if (feedback) continueButton.current?.focus()
    else if (complete) resultHeading.current?.focus()
    else if (!previous.hasSession || previous.token !== questionToken || previous.complete) questionPrompt.current?.focus()
    previousView.current = { hasSession: Boolean(session), token: questionToken, complete }
  }, [complete, feedback, questionToken, session])

  const makeSession = (selectedMode: Mode, selectedRegion: Region): Session => {
    const countries = getCountriesForRegion(selectedRegion)
    const sessionId = createSessionId()
    void recordSessionStarted('flags', sessionId, { mode: selectedMode, region: selectedRegion })
    if (selectedMode === 'practice') return { sessionId, mode: 'practice', region: selectedRegion, game: createFlagsPracticeState(Math.random, countries) }
    return { sessionId, mode: selectedMode, region: selectedRegion, game: createFlagsGameState(Math.random, countries) }
  }

  const startSession = () => setSession(makeSession(mode, region))
  const replay = () => {
    if (session) setSession(makeSession(session.mode, session.region))
  }
  const endSession = () => setSession(null)

  const answer = (id: string) => {
    if (!session || session.game.feedback) return
    if (session.mode === 'practice') {
      const game = submitFlagsPracticeAnswer(session.game, id)
      audio.play(game.feedback?.correct ? 'quiz-correct' : 'quiz-incorrect')
      setSession({ ...session, game })
    } else {
      const game = submitFlagsAnswer(session.game, id)
      audio.play(game.feedback?.correct ? 'quiz-correct' : 'quiz-incorrect')
      setSession({ ...session, game })
    }
  }
  const next = () => {
    setSession((current) => {
      if (!current) return current
      return current.mode === 'practice'
        ? { ...current, game: continueFlagsPractice(current.game) }
        : { ...current, game: continueFlagsRound(current.game) }
    })
  }

  if (!session) return (
    <section className="flags-screen flags-setup mx-auto w-full max-w-xl space-y-5" aria-labelledby="flags-setup-title">
      <div className="flags-setup-hero">
        <div className="flags-setup-fan" aria-hidden="true">
          {['jp', 'br', 'za'].map(id => <img key={id} src={COUNTRIES.find(country => country.id === id)!.flag} alt="" />)}
        </div>
        <div><p className="flags-edition">The world in colour</p>
          <h2 ref={setupHeading} id="flags-setup-title" tabIndex={-1} data-screen-heading className="text-2xl font-semibold">Choose how to play</h2>
          <p className="flags-setup-note">Ten flags. A little world to discover.</p>
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="font-semibold">Mode</legend>
        <div className="flags-setup__options flags-setup__options--mode" role="group" aria-label="Mode">
          {modeOptions.map((option) => (
            <button key={option.value} type="button" className={`zen-choice-button flags-setup__mode-option${mode === option.value ? ' is-selected' : ''}`} aria-pressed={mode === option.value} onClick={() => setMode(option.value)}>
              <ModeIllustration mode={option.value} />
              <span className="font-semibold">{option.label}</span><span className="flags-setup__mode-description">{option.description}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="font-semibold">Region</legend>
        <div className="flags-setup__options flags-setup__options--region" role="group" aria-label="Region">
          {regionOptions.map((option) => (
            <button key={option.value} type="button" className={`zen-choice-button${region === option.value ? ' is-selected' : ''}`} aria-pressed={region === option.value} onClick={() => setRegion(option.value)}>{option.label}</button>
          ))}
        </div>
      </fieldset>
      <button type="button" className="zen-game-button zen-game-button--primary" onClick={startSession}>Start game</button>
    </section>
  )

  if (complete) return (
    <section className="flags-screen flags-results mx-auto w-full max-w-2xl space-y-5" aria-labelledby="flags-results-title">
      <CompletionMark />
      <h2 ref={resultHeading} id="flags-results-title" data-screen-heading tabIndex={-1} className="text-2xl font-semibold">{session.mode === 'practice' ? 'Practice complete' : 'Round complete'}</h2>
      {session.mode !== 'practice' ? <>
        <p className="text-2xl font-semibold" role="status">{session.game.correctCount} of {ROUND_LENGTH} correct</p>
      </> : <>
        <p className="text-2xl font-semibold" role="status">{session.game.learnedIds.length} flags learned</p>
        {session.game.additionalAttempts > 0 ? <p className="text-lg">{session.game.additionalAttempts} extra {session.game.additionalAttempts === 1 ? 'attempt' : 'attempts'}</p> : null}
      </>}
      <section className="flags-recap" aria-labelledby="flags-recap-title">
        <h3 id="flags-recap-title">{session.mode === 'practice' ? 'Your learned flags' : 'Flags in this round'}</h3>
        <ul className="flags-recap-grid">
          {(session.mode === 'practice'
            ? session.game.learnedIds.map(id => COUNTRIES.find(country => country.id === id)!)
            : session.game.round.map(item => item.country)).map(country => (
              <li key={country.id}><img src={country.flag} alt="" /><span>{country.name}</span></li>
            ))}
        </ul>
      </section>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="zen-game-button zen-game-button--primary" onClick={replay}>{session.mode === 'practice' ? 'Practice again' : 'Play again'}</button>
        <button type="button" className="zen-game-button" onClick={endSession}>Back to setup</button>
        <button type="button" className="zen-game-button" onClick={onBack}>Back to Games</button>
      </div>
    </section>
  )

  const progressLabel = session.mode === 'practice'
    ? `${session.game.learnedIds.length} of ${ROUND_LENGTH} learned`
    : `Question ${session.game.index + 1} of ${ROUND_LENGTH}`
  const feedbackText = feedback
    ? feedback.correct
      ? `Correct! That's ${feedback.answer.name}.`
      : session.mode === 'reverse'
        ? `Not quite — that's ${feedback.answer.name}'s flag. You chose the flag of ${feedback.selected.name}.`
        : `Not quite — that's ${feedback.answer.name}.${session.mode === 'practice' ? ' You’ll see this flag again later.' : ` You chose ${feedback.selected.name}.`}`
    : session.mode === 'practice'
      ? 'Choose the country that matches the flag. Missed flags will return for another try.'
      : session.mode === 'reverse' ? 'Choose the flag that matches the country.' : 'Choose the country that matches the flag.'

  const progress = session.mode === 'practice' ? session.game.learnedIds.length : session.game.index

  return (
    <section className="flags-screen flags-question mx-auto w-full max-w-2xl space-y-4" aria-labelledby="flags-question-title">
      <div className="flags-screen__progress" role="group" aria-label={session.mode === 'practice' ? 'Practice progress' : progressLabel}>
        <span>{regionOptions.find(option => option.value === session.region)?.label} · {modeOptions.find(option => option.value === session.mode)?.label}</span>
        {session.mode === 'practice' ? <span aria-live="polite">{progressLabel}</span> : <span aria-hidden="true">{session.game.index + 1} of {ROUND_LENGTH}</span>}
      </div>
      <div className="flags-round-stops" aria-hidden="true">
        {Array.from({ length: ROUND_LENGTH }, (_, index) => <span key={index} className={index < progress ? 'is-complete' : index === progress ? 'is-current' : ''}>{index < progress ? '✓' : index + 1}</span>)}
      </div>
      <div className="flags-question-layout">
      <div className="flags-prompt-area">
      {question && session.mode !== 'reverse' ? <FlagCard src={question.country.flag} /> : null}
      <h2 ref={questionPrompt} id="flags-question-title" tabIndex={-1} className="text-xl font-semibold">
        {session.mode === 'reverse' && question ? `Which is the flag of ${question.country.name}?` : 'Which country is this?'}
      </h2>
      </div>
      {session.mode === 'reverse' ? <div className="flags-reverse-choices" role="group" aria-label="Flag choices">
        {question?.choices.map((choice, index) => {
          const optionStatus = getReverseFlagOptionStatus(index, choice.id, feedback)
          const chosen = feedback?.selected.id === choice.id
          const isAnswer = feedback?.answer.id === choice.id
          return (
            <button
              type="button"
              key={choice.id}
              className={`flags-reverse-choice${chosen ? ' is-selected' : ''}${isAnswer && feedback ? ' is-correct' : ''}`}
              onClick={() => answer(choice.id)}
              disabled={Boolean(feedback)}
              aria-pressed={chosen}
              aria-label={optionStatus.label}
            >
              <span className="flags-reverse-choice__card">
                <img src={choice.flag} alt="" aria-hidden="true" />
                <span className="flags-reverse-choice__status" aria-hidden="true">{optionStatus.visibleText}</span>
              </span>
            </button>
          )
        })}
      </div> : <div className="flags-country-choices" role="group" aria-label="Country choices">
        {question?.choices.map((choice, index) => {
          const chosen = feedback?.selected.id === choice.id
          const isAnswer = feedback?.answer.id === choice.id
          let stateText = ''
          if (feedback && chosen) stateText = feedback.correct ? ' — Correct answer' : ' — Your choice (incorrect)'
          else if (feedback && isAnswer) stateText = ' — Correct answer'
          return (
            <button
              type="button"
              key={choice.id}
              className={`zen-choice-button flags-screen__choice${chosen ? ' is-selected' : ''}${isAnswer && feedback ? ' is-correct' : ''}`}
              onClick={() => answer(choice.id)}
              disabled={Boolean(feedback)}
              aria-pressed={chosen}
            >
              <span className="flags-choice-number" aria-hidden="true">{feedback && isAnswer ? '✓' : feedback && chosen ? '↺' : index + 1}</span>
              <span className="flags-screen__choice-label">{choice.name}<span className="flags-screen__choice-state">{stateText}</span></span>
            </button>
          )
        })}
      </div>}
      </div>
      <div className="flags-answer-feedback">
      <p className={`flags-screen__feedback${feedback ? ` flags-screen__feedback--${feedback.correct ? 'correct' : 'incorrect'}` : ''}`} role="status" aria-live="polite" aria-atomic="true">
        {feedback ? <span className="flags-screen__feedback-icon" aria-hidden="true">{feedback.correct ? '✓' : '↺'}</span> : null}{feedbackText}
      </p>
      {feedback ? <button ref={continueButton} type="button" className="zen-game-button zen-game-button--primary" onClick={next}>
        {session.mode !== 'practice'
          ? session.game.index === ROUND_LENGTH - 1 ? 'See results' : 'Next flag'
          : session.game.learnedIds.length === ROUND_LENGTH ? 'Finish practice' : 'Next flag'}
      </button> : null}
      </div>
      {learningHook && feedback
        ? session.mode === 'practice' && !feedback.correct
          ? <FlagLearningFeedback hook={learningHook} prominent questionKey={questionToken} />
          : <FlagLearningFeedback hook={learningHook} questionKey={questionToken} />
        : null}
      <button type="button" className="zen-game-button zen-game-button--small flags-screen__secondary-action" onClick={endSession}>End session and change setup</button>
    </section>
  )
}
