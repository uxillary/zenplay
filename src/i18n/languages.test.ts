import assert from 'node:assert/strict'
import test from 'node:test'
import { formatDate, languageAlternates, languagePath, publishedLanguages, resolveLanguage } from './languages.ts'
import { parseAppPath } from '../app/navigation.ts'

test('unreviewed languages cannot publish, redirect, or advertise alternates', () => {
  assert.deepEqual(publishedLanguages, ['en'])
  assert.equal(resolveLanguage('auto', ['de-DE', 'es-ES']), 'en')
  assert.equal(resolveLanguage('en', ['fr-FR']), 'en')
  assert.equal(resolveLanguage('corrupt', ['fr']), 'en')
  assert.equal(languagePath('/guides/sudoku/', 'de'), null)
  assert.equal(parseAppPath('/de/games/word-search/'), null)
  assert.deepEqual(languageAlternates('/guides/sudoku/'), [
    { language: 'en', path: '/guides/sudoku/' }, { language: 'x-default', path: '/guides/sudoku/' },
  ])
  assert.equal(formatDate(new Date('2026-12-11T23:30:00Z'), 'en'), 'Dec 11, 2026')
})
