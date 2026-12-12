# ZenPlay phone checks before the free release

Test [playadfree.games](https://playadfree.games/) on your actual phone. Record the phone model, OS version, browser and whether you are using a normal browser tab or the home-screen app. Use Android Chrome and iPhone Safari if both are available. If you have only one, report that platform; do not mark the other passed.

No account or payment is needed. Keep existing saves: **do not clear site data or uninstall an app containing progress**. On iPhone, Safari and home-screen apps can have separate saves/settings/sign-ins; compare a saved game within the **same** browser/app, not between those containers. The quickest basic pass takes roughly 20–30 minutes; a longer Solitaire/Mahjong comfort session can take more time.

## 1. Get the current version and install

- [ ] Open Home online in the normal browser. The eight game cards, Profile, Settings and Privacy notice link are reachable.
- [ ] If an update is already offered, use the update check below before judging the new privacy/link screens.
- [ ] From Home, use **Install ZenPlay** / its installation guidance. Android: browser menu → Install app or Add to Home screen. iPhone Safari: Share → Add to Home Screen; keep Open as Web App enabled if offered. Install the main ZenPlay room for this check, rather than a separate individual-game icon.
- [ ] Open the new icon online. It opens ZenPlay normally. On first installation, wait for **“ZenPlay is ready to play offline.”** before testing flight mode. Initial caching can take time on mobile data.

**Pass:** no blank/loading loop; app icon launches correctly; navigation and the offline-ready state work. Keep using this same app for the following save/resume checks.

## 2. Touch and layout — all eight games

Open each game from Home, make the actions below, open/close Help and return to Games. Do the detailed Solitaire and Mahjong checks in both portrait and landscape. Show/hide the browser bars once in the normal browser too.

| Game | Actions to try | What must work |
| --- | --- | --- |
| Solitaire | Turn the stock; move a legal card/pile by tap, then by drag; use Undo and Hint. Open Appearance, try Classic/Heritage and Large Print independently, then restore your preference. | Ranks/suits readable; covered indices visible; the hand stays unchanged when appearance changes; no card/pile hidden behind phone bars or bottom controls; a drag does not strand a card or trigger accidental page navigation. |
| Mahjong | Select/remove a matching free pair; try Hint and Undo; try Fit overview and Large free tiles. | Selected/hinted/free tiles are identifiable and tappable. Board panning is allowed; you can reach the whole layout and the controls without losing your place. |
| Sudoku | Choose an editable cell, enter a number, try notes and erase. | The number pad stays reachable; your intended cell receives input; no keyboard or toolbar covers necessary controls. |
| Word Search | Find a word using a drag, then another using the two endpoints. | The trail follows the intended cells, releases cleanly, and found words are visibly recorded. |
| Pairs | Turn a wrong pair and a matching pair. Finish a small board if practical. | Cards respond once per intended tap, the mismatch returns normally and matched cards stay matched. |
| Fifteen Puzzle | Slide adjacent tiles and try tapping a non-adjacent tile. | Only legal adjacent moves occur; the board and controls fit the phone. |
| Noughts & Crosses | Play a full short round; start another round. | Squares select accurately; win/draw feedback and the next-round control work. Unfinished rounds are session-only. |
| Flags | Finish a ten-question Classic round; briefly try Practice and Reverse. | Flags/answer choices fit; one tap gives one answer; feedback and the next question/replay work. Unfinished quizzes are session-only. |

- [ ] Portrait and landscape: no clipped important controls, overlaps or unexpected horizontal **page** scrolling. Mahjong's intentional board panning is not a failure.
- [ ] Rotate mid-game, lock the phone for about 30 seconds, and return. The game remains usable and the intended move/selection has not changed unexpectedly.
- [ ] Complete at least one short game and check the completion/result screen, dismiss/replay and return to Home. Play a normal longer Solitaire/Mahjong session to judge readability and comfort; report any completion flow you did not reach as **not tested**.

## 3. Save, close and resume

- [ ] Make a few moves in Solitaire, wait two seconds, return to Games and choose **Continue Solitaire**. Check the same cards, moves and state.
- [ ] Close and reopen the **same** home-screen app, then Continue. The hand must still match.
- [ ] Repeat a smaller leave/reopen check for Sudoku and Mahjong. For Pairs, Word Search and Fifteen, confirm Continue returns to the unfinished board rather than silently replacing it.
- [ ] Begin a Daily Table challenge, leave and return through its dated table. It resumes its own attempt; your ordinary save for that game remains separate.

**Pass:** no lost/reset/duplicated progress or sudden replacement board. Flags and Noughts & Crosses do not promise unfinished-round resume.

## 4. Offline play

- [ ] After offline readiness, turn on flight mode **and ensure Wi-Fi is off**.
- [ ] Close/reopen the same ZenPlay app. Open Home and each of the eight games; each must load without an internet error or endless spinner.
- [ ] Make a Solitaire move offline, close/reopen and Continue. The move must remain.
- [ ] Open the Privacy notice offline. Its contents and `support@adamj.link` must remain readable. Sending email still needs a connection.
- [ ] Reconnect. The local hand remains intact; no sign-in or payment is demanded.

## 5. Readability and actual accessibility

- [ ] In Settings try larger text, high contrast and reduced motion. Home, Help, Settings, Profile and Privacy stay readable; game controls remain reachable. Restore your own preferred settings afterwards.
- [ ] Try the browser's enlarged page/text view (about 200%) on Home and Privacy. Important text/buttons remain reachable without clipping. This is separate from the in-app text-size setting.
- [ ] Turn on VoiceOver (iPhone) or TalkBack (Android) in the phone's accessibility settings. Swipe through Home and a game's controls, and activate Help/Back. Controls must have useful spoken names and focus must not become trapped. With a screen reader, activation is usually a double tap rather than a normal single tap.
- [ ] Check a few Solitaire cards, Sudoku cells and Mahjong tiles. Useful values/positions/states should be spoken; a face-down Solitaire card must not reveal its hidden value. Open/close a dialog and confirm focus returns somewhere useful. Report any interaction you cannot complete.

This is a real-device usability check, not a claim of a complete accessibility audit. Mark the screen-reader portion **not tested** if you cannot perform it.

## 6. Profile, collections, sound and privacy

- [ ] In Profile, keep your existing local name or add a test nickname if there is none. Star a game, close/reopen and check those local choices remain. No online account is required.
- [ ] Choose **Export progress**. Confirm a JSON file can be saved and found on the phone (including Save to Files if offered). Export is a copy, not an automatic import/restore feature.
- [ ] Check Profile clearly says progress is on this device and cloud saves are unavailable. There should be no Connect progress/Sync now invitation.
- [ ] If you already have an earned accessory, equip/unequip it and check the selected appearance survives reopening without changing your hand. No grinding or purchase is needed for this check.
- [ ] If you use audio, try an effect and one ambient scene online, adjust their separate volume/mute controls, background/return, then turn them off. They should sound comfortable, and silence should remain a complete experience.
- [ ] Open Privacy from Home and Profile; check it is readable and its email link addresses `support@adamj.link`.
- [ ] In Profile's optional support area, confirm the public payment page says **“Preview · payments are not available”** and the **Continue with £…** button is disabled. No real checkout should open.

## 7. Update behaviour, if an update is available

- [ ] Keep an existing game/hand open. A new version must not force a reload or replace the hand during play.
- [ ] Return to Games when an update prompt appears. Choose **Later**, resume the game and check the same hand.
- [ ] Reopen/reload Home to bring the waiting update prompt back, then choose **Update now**. Continue the game again: the exact hand, records and preferences must remain.
- [ ] Reopen offline once more after the update.

If no update is offered because you already have the latest version, mark this step **not tested**. The desktop hosted two-release check passed; it does not silently count as phone acceptance.

## Send back this result

```text
Phone / OS:
Browser + version:
Normal browser / home-screen app / both:
Install and update: PASS / FAIL / NOT TESTED
Eight-game touch and layout: PASS / FAIL (which game/action?)
Save/reopen and Daily separation: PASS / FAIL
Flight-mode play/resume/privacy: PASS / FAIL
Large text / contrast / zoom: PASS / FAIL
VoiceOver or TalkBack: PASS / FAIL / NOT TESTED
Profile/export/appearance/audio: PASS / FAIL / NOT TESTED (which part?)
Privacy links + checkout disabled: PASS / FAIL
Any discomfort, clipped control, wrong tap, lost progress or other issue:
```

A lost save, blocked core control, broken offline load, forced update during play or enabled public checkout is a release failure to investigate. Do not mark physical/assistive-technology checks passed based only on the existing automated browser evidence.
