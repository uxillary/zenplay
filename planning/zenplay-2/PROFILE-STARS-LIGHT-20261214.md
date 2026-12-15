# Subtle light for the collection

The owner suggested subtle animation and glow. This local follow-up adds quiet
light to the existing profile shelf and card close-up without new controls.

- Opening a card catches one faint diagonal sheen, lasting 1.4 seconds after a
  0.2-second delay. It ends transparent; nothing loops or flashes.
- A soft outer aura follows the existing profile accent, with a warm fallback.
- The worn favourite has a little more coloured light. Hover on a fine pointer,
  or keyboard focus, catches the same light and gently lifts its jewel by 2px.
  Touch devices do not receive a persistent hover animation.
- Reduced motion retains static light without the sheen, lift or transitions.
  High Contrast and forced colours omit the new decorative glow, sheen and lift.
- The PNG remains a still image. The on-site effect does not change the exported
  card, quantities, £2 pricing, original art, visibility, ownership or consent.

No remote operation, deployment or sale activation is included. Existing release
gates and real player/device review remain separate. Prior evidence is preserved;
new captures and verification belong in `evidence/profile-stars-light-20261214/`.

The existing profile browser suite checks that the sheen plays once, reaches zero
opacity, respects reduced motion and is omitted in contrast modes. The desktop
capture samples the actual browser animation at 700ms; the phone capture uses
reduced motion. The existing download hash, focus, reflow, purchase and refund
checks remain in that flow. Results are recorded in the evidence folder.

48 profile/star browser scenario groups, eight permanent Solitaire design checks,
TypeScript, scoped lint and the SSR/client/PWA build passed. Both PNG exports were
downloaded and the existing preview/download hash checks passed. Unit logic is
unchanged; the earlier unit suite was not repeated for these presentation changes.

[Desktop light](evidence/profile-stars-light-20261214/profile-card-desktop.png)
and [reduced-motion phone](evidence/profile-stars-light-20261214/profile-card-phone.png)
were reviewed. The first desktop frame caught the entrance fade; one focused
native-browser recapture displays the actual integrated PNG at 700ms after settling
the dialog entrance. The regression capture timing is now deterministic too.
Two final screenshots are retained, with no extra Solitaire captures.
The [verification record](evidence/profile-stars-light-20261214/verification.json)
and logs distinguish automated local evidence from real player/device acceptance.
