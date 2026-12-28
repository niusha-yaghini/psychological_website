# Local Git and review handoff

The downloaded source carried the backend-development ZIP comment for niusha-yaghini/psychological_website. A read-only public branch check confirmed f01c43b913d91aab36185e4a5d9b860c30d39fac. The project directory had no .git. The previous working files were inventoried before importing the original branch objects from a separate bare clone. The index was based on that commit without checking files out over the working tree. This preserves the 99 original commits and all subsequent local work. No synthetic root was created. No GitHub sign-in, push, deployment or remote configuration was needed.

| Ref | Meaning |
|---|---|
| offline-baseline-f01c43b | Original source SHA above |
| offline-v3 | acfb413, existing changes preserved before this implementation pass |
| offline-development | Local implementation, tests, reports and transfer inventory |

Use git status --short --branch and git log --reverse --oneline offline-baseline-f01c43b..offline-development for the final state and complete ordered history. The sibling transfer receipt contains the final IDs and SHA-256. No automatic push is configured. Existing ZIPs, databases, .env, generated clients, dependency folders, screenshots and test logs are excluded. A bundle includes committed history only. Transfer secrets separately through approved secure provisioning.

## Create and inspect from the local project

Use a fresh output name if the sibling file exists. This is a self-contained bundle with the two reference tags.

~~~powershell
git status --short --branch
git fsck --full
git bundle create ../ravankook-offline.bundle offline-development refs/tags/offline-baseline-f01c43b refs/tags/offline-v3
git bundle verify ../ravankook-offline.bundle
git bundle list-heads ../ravankook-offline.bundle
Get-FileHash ../ravankook-offline.bundle -Algorithm SHA256
~~~

## Import into a separate review branch in the original repository

Verify the receipt independently. Start in a clean clone. Stop on any failed check. Use an unused review ref and branch name. Never replace existing refs.

~~~powershell
$bundle = 'D:\Psych\ravankook-offline.bundle'
$base = 'f01c43b913d91aab36185e4a5d9b860c30d39fac'
git status --short --branch
git bundle verify $bundle
git fetch --no-tags $bundle refs/heads/offline-development:refs/remotes/offline/ravankook
git merge-base --is-ancestor $base offline/ravankook
git log --reverse --oneline "$base..offline/ravankook"
git diff --stat "$base..offline/ravankook"
git switch -c review/ravankook origin/backend-development
git cherry -v HEAD offline/ravankook
~~~

If the review branch starts exactly at the original SHA, use git merge --ff-only offline/ravankook there. If the original branch advanced, compare changes first. On the review branch cherry-pick only missing commits in dependency order. The initial acfb413 is needed if the original branch lacks the v3 implementation. If v3 changes already exist, compare the tree to acfb413 and use the range acfb413..offline/ravankook for review. List candidate IDs with git rev-list --reverse --no-merges acfb413..offline/ravankook. Apply each reviewed ID with git cherry-pick -x followed by that ID. Never replay the original baseline itself. If ancestry cannot be established, stop and compare trees. Do not merge unrelated histories.

Review likely conflicts in manifests, lockfiles, environment templates, migrations, auth, role projections, styles and historical documentation. Resolve on the dedicated branch, stage only reviewed paths, then git cherry-pick --continue or git cherry-pick --abort. Never edit an already applied migration to silence drift. Verify new migrations and restore on an isolated MySQL server, regenerate Prisma, run npm run verify from backend with TEST_DATABASE_URL set to a separate loopback *_test target, and inspect the diff again. The owner reviews integration and any later publication. No reset, force push or automatic production migration is part of this handoff.
