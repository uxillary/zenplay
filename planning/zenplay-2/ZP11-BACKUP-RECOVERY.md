# ZenPlay local encrypted backups and recovery

12 December 2026. **Installed at no subscription cost. Supabase remains on Free and live checkout remains disabled.** The owner authorised encrypted PC backups, a second copy on the external HDD at E:, and an isolated restore check. No production migration or frontend deployment accompanied this setup.

## Installed setup

| Item | Current setup |
| --- | --- |
| Primary copies | `%LOCALAPPDATA%\ZenPlayBackup\Backups` |
| Second copies | `E:\ZenPlayBackups`, confirmed as a different physical disk |
| Schedule | Native Windows task **ZenPlay encrypted local backup**, daily **03:45 UK local time**; catch up when the PC is available and the owner is signed in |
| Retention | Seven latest verified copies, maximum 30 days; expiry on an unplugged HDD is applied when it reconnects. Unrecognised/damaged folders require inspection and are not silently deleted |
| Protection | age encryption; authenticated manifests and ciphertext checksums; backup/key folders restricted to the owner and SYSTEM |
| Local key | Protected with Windows DPAPI for this account; no password is placed in a command line or stored in the Windows task |
| Portable recovery key | `%LOCALAPPDATA%\ZenPlayBackup\keys\KEEP-PRIVATE-recovery-key.agekey` — keep a separate safe copy |
| Cost | Existing PC/HDD and free portable PostgreSQL/age tools; no Pro, PITR, cloud bucket, AI automation or paid service |

The task requires an internet connection, the existing Supabase CLI sign-in and the repository/tools remaining available. It runs under the signed-in owner with limited privileges, not a new service account. If E: is unplugged or its volume identity changes, the PC copy can complete but the external copy is reported as pending, with a nonzero task result. It does not write to an arbitrary replacement drive.

## Contents and verified recovery

The export uses a consistent read-only PostgreSQL snapshot and includes **45 tables** across public, Auth, Storage metadata and migration history, with application functions, grants/RLS, password-free role definitions, recovery source/configuration and these runbooks. Auth data and payment records remain encrypted on disk. Managed service credentials, local CLI tokens and dotenv files are excluded; platform secrets must be reissued/reconfigured during a real disaster recovery.

The E: copy was decrypted and restored into a fresh PostgreSQL instance bound only to 127.0.0.1. **All table counts and content fingerprints matched**, including 4 Auth users, 1 private profile, 10 test payments and 18 events. Ledger RLS and denial of browser access to the ledger/retention routine passed. The temporary instance was stopped and decrypted test files removed.

The separate encryption checks proved that the portable recovery key works and that a wrong key, changed ciphertext, forged manifest, wrong external volume and cleanup outside its private directory are rejected. The actual Windows scheduled action was also run successfully, producing matching PC/HDD copies. See [backup setup evidence](evidence/zp11-backups/).

This is a **database restore check**. A production Supabase recovery also requires provider settings, Auth runtime configuration, managed extensions, Edge Functions, webhook subscriptions and server-only secrets to be reconfigured and tested. Nothing was restored over the existing hosted database. Source application data was read only. The current project has no hosted file objects or Vault records; the backup refuses to claim completeness if those appear until their recovery is added.

## Everyday use

- For an immediate backup, open `%LOCALAPPDATA%\ZenPlayBackup\Backup now.cmd`.
- For another isolated restore check, connect E: and open `Check restore.cmd` in the same folder. The check reports whether it used E: or the PC copy.
- Check `last-run.json` for the latest job status and `last-restore-check.json` for the restore result. A failure is not a successful backup. Re-run after reconnecting E: or renewing a failed CLI sign-in.
- Take a backup before database changes. Recheck recovery after material schema/configuration changes and periodically during real payment operation. A missed run increases the possible data-loss window; there is no advertised recovery-time guarantee.
- Keep the recovery key separately, for example in an existing password manager or separate offline safe place. **The encrypted HDD copy does not contain its private key.** Windows DPAPI alone cannot recover on another PC; do not paste the recovery key into chat.

Only ciphertext, public tool material and non-personal backup metadata belong in E:\ZenPlayBackups. No unrelated external-drive files are overwritten. Ciphertext should be checked with the trusted recovery helper/key before any restored SQL is executed.

## Actual disaster recovery

The free-release follow-up also captures the exact deployed frontend delta in `scripts/backup/recovery/deployed-free-release.json`. The generated file is ignored by Git but included inside the encrypted `configuration.json.age` source inventory. Restore its stated base Git commit from the existing repository, verify/overlay the embedded files and supply the existing or reissued public browser build configuration. It records deployed artifact hashes for comparison under the same configuration; it does not include server secrets or restore managed services. [Capture record and current deployment](FREE-RELEASE-FINAL-CHECKS-20261212.md#free-backup-and-source-recovery).

Keep checkout/capture, outgoing mail, ordinary users and scheduled jobs disabled while restoring. Verify backup authenticity/checksums, decrypt privately, restore into an isolated compatible environment and reapply later deletions/unlinks/holds before exposing data. Keep the restricted action record described in [retention operations](ZP11-RETENTION.md) while an older backup could resurrect those identities; the aggregate retention audit is not that record.

Reconcile Stripe payments, refunds and disputes against the provider before trusting an older paid state. Do not capture an old pending authorization during recovery or reconnect a deliberately unlinked account. Restore tests here did not start the hosted Auth service or connect the app to the temporary database.

Browser-only saves stay on the player's device and are not part of a server backup. Hosted Storage file contents would require a separate copy if introduced. Free-plan pausing and disconnected/offline equipment remain practical limits.

**No paid backup product is required for release.** This setup supplies the basic recovery copy/check; it does not enable live payments or close the separate commercial release gates.
