<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep practice role selection separate from Cloud authentication; owner-only workspace RLS prevents demo roles from granting shared access.
- Persist signed-in workspaces in Cloud and keep per-owner browser recovery copies; unsigned practice data stays device-local.
- Use shared ERP rule functions for partial payments and farmer lifecycle changes so histories and balances remain consistent.
- Store the accepted price on new intakes so future price edits do not reprice those deliveries.
- Farmer-profile deliveries use the shared intake mutation and validation so intake history, accountant balances, and saved workspace data stay consistent; the accountant handoff is a downloadable CSV within the existing private-owner model.
- Daily report snapshots use Kigali calendar days and accepted delivery prices; snapshot construction never grants access or substitutes for verified staff membership and Cloud-enforced submission locks.
- Keep legacy deliveries distinguishable from dual-weight receipts; new receipts stay unpriced until the shared accountant mutation snapshots both rates, avoiding accidental repricing or invented floater quantities.
- Use immutable stock movements and half-open Kigali shift boundaries in shared operation rules so dispatch balances and overnight reports do not double-count records.
- Keep report photos inside private-owner workspace snapshots with size limits until verified shared staff storage is provisioned; practice roles are presentation restrictions, never security identities.
- New company workspaces use protected user_roles and server-only operation reducers with optimistic versions; this enforces real station assignments and prevents simultaneous updates from overwriting records while leaving legacy private workspaces untouched.
- Initial administrator enrollment requires a reserved, confirmed email; additional administrators and staff enroll only from protected invitations, preventing public signup from granting privileges.
- Supporting stock documents live in private Storage under company/station/uploader paths; server submission verifies ownership and existence so approving users review authentic attachments.
- New stock movements stay pending until a manager or administrator reviews them; only approved movements affect source-separated balances and supplier payment eligibility.
- Accepted cherry pricing recovers open advances through an immutable zero-cash payout; dry supplier payments snapshot the rate on first payment to prevent repricing history.
- Report previews and genuine Excel downloads share row builders and headings; identity, quantities, pricing visibility and Kigali times remain consistent.
- Super Admin creates staff accounts directly with a unique temporary password (confirmed, flagged must_change_password in user metadata); the first sign-in forces a password change. The flag is a usability nudge only; access still comes from protected company_staff/user_roles.
- Removing a team member deletes their company_staff and user_roles rows (enrollment re-grants access from any company_staff row), so access ends while past records keep their names.
- Use the shared PasswordInput for password fields and the public reset-password page for email recovery; visibility controls stay consistent and recovery never depends on staff roles.
