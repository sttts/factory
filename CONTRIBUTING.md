# Contributing to Factory Tycoon Deluxe

Pull requests are welcome. Read the [license](LICENSE) and the [contributor agreement](CLA.md) before you submit anything. **Stefan Schimanski receives exclusive rights of use in accepted original work**, including commercial use and relicensing. You keep authorship. If you cannot grant those rights, you can still report a bug or suggest an idea.

## Send a change

1. Fork [sttts/factory](https://github.com/sttts/factory), create a topic branch and [run the game locally](README.md#run-locally). Keep testing private. Do not deploy the fork or offer a public build.
2. Follow [AGENTS.md](AGENTS.md). Include a regression test where applicable. For UI changes run `node tools/pack.mjs`, then try the relevant path with mouse and touch. See [testing](README.md#testing).
3. Use a commit address associated with your GitHub account. Credit each co-author using GitHub's [co-author trailers](https://docs.github.com/en/pull-requests/committing-changes-to-your-project/creating-and-editing-commits/creating-a-commit-with-multiple-authors). Disclose outside material, sources and licenses in the PR. Obtain employer or client permission where necessary.
4. Open a pull request against `main`. Describe the change and how you tested it.

## Confirm the agreement

Open **Details** for **Factory CLA** on the PR. In the workflow summary, read the linked agreement, copy the complete sentence including the SHA-256 digest and submit it as a **new PR conversation comment** from your account. Do not quote it, edit an existing comment or post it on a line of code.

Each person listed in the summary must do this individually, once per agreement version. GitHub account IDs, comment and PR references, dates and the accepted text are public on the [receipt branch](https://github.com/sttts/factory/tree/cla-signatures) after the first confirmation. The check runs again after confirmation and when commits change. If a person already confirmed on another PR, a maintainer can rerun the check. The project owner's own account is exempt.

Unlinked accounts, bots and incomplete author lists require review. Correct the attribution, do not remove a contributor to pass the check. Contact the owner through the legal notice on [playftd.com](https://playftd.com/) about rights questions. Never post private paperwork in a public issue.

## Maintainer setup

- Review the agreement and the rights to existing material before publication. Review authorship and outside licenses on each PR. Git metadata alone cannot prove ownership.
- The [workflow](.github/workflows/cla.yml) runs in `sttts/factory` from trusted `main`. It uses the built-in GitHub token. The recorder needs permission to create and advance `cla-signatures`. Keep that branch separate from releases, restrict writes to the recorder and trusted maintainers, and prevent deletion and force pushes.
- After the first run on a PR, require the **Factory CLA** commit status from GitHub Actions on `main`. Require up-to-date branches. The status is on the PR head, not the workflow's default-branch commit. Check the rule with an unsigned test PR before accepting contributions. Without a required status GitHub can still allow a merge.
- Keep the agreement version in the heading current. Any byte change in `CLA.md` creates a new digest. Refresh open PRs against the changed base. Review changes to this workflow and the license files personally.
- Run `node --test tests/cla.test.cjs` to exercise the check and receipt handling against a simulated GitHub API.
