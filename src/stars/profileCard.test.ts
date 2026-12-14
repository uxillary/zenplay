import test from 'node:test'
import assert from 'node:assert/strict'
import { profileCardDocument } from './profileCard.ts'
import { starStages } from './model.ts'
import { starSettings } from './presentation.ts'

test('a hidden or absent badge cannot be embedded in a profile-card export', () => {
  const free = profileCardDocument('Quiet corner', null, 'data:image/webp;base64,AQID')
  assert.match(free,/Private games room/)
  assert.doesNotMatch(free,/<image|Profile decoration|data:image/)
  const jewel = profileCardDocument('Adam', starStages[0], 'data:image/webp;base64,AQID', {setting:starSettings[2]})
  assert.match(jewel,/<image href="data:image\/webp;base64,AQID"/)
  assert.match(jewel,/Amber · Profile decoration/)
  assert.match(jewel,/#29243e/)
})
test('profile-card names and earned labels remain XML text, including long emoji names', () => {
  const text = profileCardDocument('<script>&"', null, null, {keepsake:'<earned> & yours'})
  assert.doesNotMatch(text,/<script>|<earned>/)
  assert.match(text,/&lt;script&gt;&amp;&quot;/)
  assert.match(text,/&lt;earned&gt; &amp; yours/)
  const unicode = profileCardDocument('🌟'.repeat(33), null, null)
  assert(unicode.includes('🌟'.repeat(32)))
  assert(!unicode.includes('🌟'.repeat(33)))
})
