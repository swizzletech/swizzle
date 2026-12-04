# Changelog

Each release lists changes for people who run Swizzle and write automations.
Versions follow Semantic Versioning. Tags use `vX.Y.Z`; pre-releases use `X.Y.Z-rc.N`.

## 1.4.1

### Changed

- Dependencies are updated within their existing major versions, including Claude Code 2.1.336 and Codex 0.173.0 in the runner image.

### Security

- Upgraded `tar` to 8.1.0, resolving seven high-severity advisories against `tar` 7.5.x (`CVE-2026-140241`, `CVE-2026-140245`, and `CVE-2026-140248` through `CVE-2026-140252`), and updated archive packing, extraction, and inspection to `tar` 8.

## 1.4.0

### Added

- Run records now include the derived `state` alongside the stored `status`. Direct cancellations and cancellations caused by a parent run have state `cancelled` and stored status `dead-lettered`. Use `swizzle runs list --state` or the dashboard API's `GET /dashboard/runs?state=cancelled` to filter by outcome. Use `--status` or the API's `status` parameter to filter by stored status.
- Run details retain `cancelledWaitStepKey` when cancellation closes a wait. Play and the Runs track show the reached station and its incoming lane.

### Changed

- The CLI shows the run state in its default output and reports cancelled runs separately in its statistics. Cancellations count toward totals and are excluded from the success rate and top errors.
- The Overview and `GET /dashboard/overview` count runs over the timetable's 24 hourly buckets, including the current partial hour. `last24hFrom` equals `timetable.from`. The failure link lists the top-level failures in that same window. Each timetable row shows up to 24 recent deployment changes in the window.
- Workers report measured disk overages and unmeasured active images together in Settings, the Overview, and `swizzle worker list`. Upgrade the server before its remote workers. The new server accepts older disk reports. An older server rejects heartbeats that include the new report, so the worker can appear offline.
- Source builds and published images use the same build settings from Compose. Image preparation names any unsupported build field. A source build keeps its selected image IDs even if a later build moves the local tags.
- `just upgrade` checks the running API version once Compose reports the new stack healthy. It shows the received health response when it cannot confirm the version. Recovery instructions use the saved Compose configuration and image IDs.
- Dependencies are updated within their existing major versions, including the agent CLIs bundled in the runner image.
- The dashboard uses the current Swizzle logo and shows its head alone on narrow screens.

### Fixed

- Cancelling a child run resumes its waiting parent with the child's terminal result. Cancelling a parent closes its open descendants even after an API restart. A child created as its parent finishes is closed with the applicable cancellation reason. Cancelled runs skip chains and failure notifications.
- Run lists refresh the newest page and reuse older pages already loaded. After a burst leaves a gap, **Load older runs** restarts from the newest page.
- Replay gives overlapping steps their full recorded durations and keeps the elapsed clock moving forward across item passes. Failed incoming lanes use the failure colour, and vertical branch labels sit clear of curved lanes. API check handoffs describe a dead-lettered failure in plain language.
- A deployment with an invalid trigger, such as a chain whose source was deleted, is marked not ready in the dashboard and deployment API. Historical versions show their own readiness.
- `swizzle validate` and `swizzle apply` accept numeric version prefixes, comparisons, and `latest` in recovered `config.yaml` files. Replace other rules in recovered 1.0.4 source before deploying it.
- CLI commands detect the automation in recovered folders that still contain a saved legacy binary rule, so inspection, logs, deployment history, and the CLI home screen can use the current folder.
- The CLI validates successful API responses against the data each command needs, including during environment discovery. The request deadline covers the response body. A stalled body reports `API_TIMEOUT`, and a broken connection during the read reports `API_UNREACHABLE`.
- Project deletion retries if a concurrent deployment adds an automation. If the project's contents change during all three attempts, the API returns retryable HTTP 409 with `PROJECT_CONTENTS_CHANGED`.
- The scheduler stops admitting new passes when its last acknowledged lease expires or renewal is refused. Passes already admitted can finish.
- Workers preserve the lease loss reason when renewal is refused or the lease expires. After execution stops, the worker gives output delivery five seconds to make progress and renews that deadline on each acknowledgement. A stalled delivery stops without replacing the original cancellation or timeout reason.
- Local host runs stop collecting output when an output callback fails and force-stop a process that ignores termination. Container assembly distinguishes Docker command timeouts from the assembly deadline and reports an expired dependency install as `CONTAINER_BUILD_FAILED`.
- Run image pruning continues when a history read leaves an image unmeasured. It reserves disk for images Docker refuses to remove before keeping older cached images.
- When a configured log file stalls or fails, Swizzle reports the cause once and sends subsequent logs to stdout. Services can shut down even when a file write stalls.
- Packaged stacks and remote workers validate the CPU limits Docker will use before building images. Shell values take precedence over values saved in `.env` or the worker credential file.
- The local development stack keeps its advertised URLs bound through startup and service restarts. `just dev-down` checks process ownership before cleanup and preserves the persistent development database.

### Removed

- PDF tools and fonts ship only in the runner image where deployed automations use them. Service build images omit those packages.

### Security

- Set `SWIZZLE_AUTH_STATUS_RATE_LIMIT` in `.env` to cap dashboard session checks per client address. It defaults to `120/min`. `SWIZZLE_DEPLOYMENT_UPLOAD_RATE_LIMIT` defaults to `30/min` and covers deploys and deployment checks across a person's or service account's tokens and sessions. Both return HTTP 429 with `Retry-After` when the budget runs out. The dashboard keeps its last session status while it waits, and the CLI reports when to retry.
- The CLI opens only HTTP and HTTPS authorization URLs and keeps the URL separate from the browser launch command on Windows.
- Authorization headers, artifact paths, worker queue names, and notice and wait links are processed in time proportional to their input length.

## 1.3.1

### Changed

- Dependencies are updated within their existing major versions, including Better Auth 1.7.26.

### Fixed

- Runs retry transient connection token refresh failures while attempts remain, instead of failing permanently on the first attempt.
- Source recovered from a deployment validates and deploys again. The artifact store keeps `config.yaml` as deployed, and validation accepts the `runtime.binary_version_matching: numeric-prefix` that earlier releases stored.
- Runs a person or a parent run cancelled no longer count toward the repeated-failures alert.
- CLI commands pointed at the dashboard instead of the API report `INVALID_API_RESPONSE` with the configured URL and its `/api` path instead of crashing. HTTP failures keep their status-based retry hints.

## 1.3.0

### Added

- The Overview shows each automation's last 24 hours as a timetable: one row per automation with its runs per hour, colored by result, and the deploys inside that window. A run another run invoked does not count. `GET /dashboard/overview` returns it as `timetable` and takes `utcOffset`, so the hours follow the viewer's clock.
- `GET /dashboard/runs` returns `nextCursor` and takes `cursor`, so a client reaches every run of a filter past the 200 runs of one page. **Load older runs** in the dashboard uses it.
- `GET /dashboard/overview` returns `lastFailureAt`, the end time of the failed run queued last, or its queue time when it has no end time. A run another run invoked does not count.

### Changed

- The dashboard is rebuilt on one design foundation. It bundles the Geist and Geist Mono fonts with their licence, every page has one shared head, and rows show one action with the others in a menu.
- Runs and an automation's Runs tab show the run list and the run side by side, each scrolling on its own, with day headers and arrow keys.
- The sidebar is 240 px wide, holds the five places together and shows the environment as a quiet row at its foot. Page content stops at 1600 px, and every page ends at the same right edge.
- A flow wider than its space opens on the current step and shows arrows where more follows.
- The Overview says Nothing needs you, or gives the failure count when runs failed in the last 24 hours.
- Dashboard titles, labels, empty states and captions end without a period.
- Dependencies are updated within their existing major versions, including Better Auth 1.7.18.

### Fixed

- A run a person cancelled no longer counts as failed. The Overview leaves it out of its failure count and dates the last failure from the last real one, the Failed run list leaves it out while All keeps it, and the dashboard draws it neutral instead of red.
- Version numbers read the same everywhere, and numbers in run lists line up.

## 1.2.0

### Added

- The Play tab follows automations that loop over items. A step named `<family>:<item>`, such as `upload:INV-7`, lights the flowchart node whose id is the family, here `upload`. The step scan reads the family of f-string and template literal step names, so the code view brackets steps inside loops and `swizzle validate` reports a family without a node. [Write an automation](docs/how-to/write-an-automation.md) describes the convention.
- Replaying a run that looped over items plays one pass per item, in the order the items started, with an item counter. While a looping run is open or after it failed, the flowchart and the counter show the item it is on or ended in.

### Changed

- Flow steps are drawn as cards with a state symbol. Triggers, decisions and ends are quiet markers, and a branch the run did not take fades.
- Dependencies are updated within their existing major versions.

### Fixed

- Later nodes of a looping run no longer look done because an earlier item passed them.
- A run that failed in its first step no longer says it did no step.

### Security

- glob moves to 14.0.2, which fixes moderate advisories in glob (GHSA-3g3m-2fjr-6pw4) and minimatch (GHSA-g3hv-75wg-m249) reached through development and telemetry dependencies.

## 1.1.0

### Added

- `SWIZZLE_RUNNER_APT_PACKAGES` adds Debian packages to the runner through `.env`, without editing tracked Dockerfiles. `just stack` builds thin runner and worker layers with matching tool inventories, and `just upgrade` keeps the package list and rebuilds those layers on the new release images. An empty list uses the stock images. Invalid package names stop preparation before any image build.
- Each Settings section has its own page, grouped under **You** and, for owners and admins, **Instance**. **Agent access** explains agent tokens and project service accounts and links to the projects you administer. Project service account pages link back. Members see only their own settings, and the Swizzle version appears at the foot of the settings navigation.

### Changed

- Settings addresses use `/settings/<section>`. Old `/settings#<section>` links open Agent access; they do not select the former section.
- A person's credential is consistently called an agent token in CLI hints, API messages, documentation and workspace guides. Token formats, error codes, API routes and fields stay the same.
- Readiness checks a custom base image's own tool record when it has one. Without a record, the image keeps working and its declared language and binaries show as unverified in `swizzle inspect` and on the automation page. An invalid record or an unreadable image still reports an image issue.
- Dependencies are updated within their existing major versions, including Better Auth 1.7.14.

### Fixed

- Readiness checks use the execution image's binaries, language versions and dependency packaging capabilities instead of the worker host's. A missing-binary error points to `SWIZZLE_RUNNER_APT_PACKAGES` for the default runner or names the custom image whose tool record needs updating.
- Dashboard lists, automation details and deployment history check each deployment's selected runner image. An unresponsive historical image does not replace the active deployment's readiness result. Dashboard reads stop waiting for an image inspection after twenty seconds and report an image issue within the CLI's response deadline.
- The `swizzle validate` summary includes declared binaries and version rules alongside dependency manifests, and lists webhook signing secrets with the automation's other required secrets.
- Docker container creation uses the sixty-second storage deadline instead of the five-second control deadline, so storage load does not prematurely fail run image assembly.
- Concurrent runner package preparations keep their selected base images, matching worker inventories and prepared image IDs even when another preparation updates the local tags. Repeated `just stack` starts reuse local tags. Temporary tags work from long directory names, and cleanup failures warn without replacing a successful preparation or its original build error.
- The packaged Valkey health probe requires an authenticated `PONG`; a failed authentication no longer reports the service healthy.
- Telegram run failure messages fit the complete message within the delivery limit, keeping the automation name and run ID. Run and API alerts truncate without splitting emoji, so a long error cannot prevent delivery or storage of notification metadata.
- **Agent access** uses the CLI's default API address for a local packaged stack.
- The dashboard header and automation Play page fit a 320 px screen without horizontal scrolling. Decision nodes draw one outline, and steps shorter than 50 ms show their duration in milliseconds.
- Flow diagrams mark a decision lane only when recorded steps or a waiting station distinguish it from its sibling, including through narration nodes. When both lanes rejoin at the only reached step, both stay open. Unequal narration depth and node order no longer change the route shown.

## 1.0.5

### Added

- Releases publish signed images for `linux/amd64` and `linux/arm64` to `ghcr.io/swizzletech`. On a release checkout, `just stack`, `just backup`, `just restore` and `just upgrade` pull these images instead of compiling the stack on the server. Releases 1.0.4 and earlier have no images and still build from source, one service at a time. [Verify release images](docs/how-to/upgrade.md#verify-release-images) shows how to check a signature.

### Changed

- `just upgrade` prepares the target release's images while the installed services keep running. Before it stops anything, it checks `just`, `mise`, the pinned Node toolchain, Docker Compose and free space in Docker's data directory. A missing tool, too little space, a failed pull or an incomplete image publication leaves the installed services running. The first upgrade from 1.0.4 or earlier runs the target release's upgrade script, as [Upgrade a server](docs/how-to/upgrade.md#if-your-installed-release-predates-image-preparation) describes.
- Cron no longer catches up occurrences missed while the scheduler was stopped. The latest due occurrence still runs if it is at most 30 seconds late. A `cron_missed` audit event records how many occurrences were skipped, and the automation's Change history shows it.
- Deleting an automation that other automations chain from names the dependent chains in every environment before asking for `--yes`. The dependents keep an invalid trigger, and `swizzle inspect` and the dashboard mark them not ready and name the deleted source. If the API cannot preview the deletion, the CLI refuses to delete.
- A version rule in `requirements.binaries` accepts a bare numeric version, which matches a dotted prefix, or a comparison with `>=`, `<=`, `>`, `<` or `=`. `swizzle validate` refuses other forms, such as `^25`. Deployments saved by an earlier 1.x release keep their rules, such as `v25.03.0` or `latest`, and match workers as they did before.
- `swizzle inspect` shows the active deployment's execution mode, `host` or `sandbox (container)`.

### Fixed

- `swizzle logs --run <id> --full` prints stderr with real line breaks when stdout is piped, as it already did in a terminal.
- An API check whose last API call returned 401 or 403 reports `credentials`, even if the check exits with a bare `1`. A check that cannot start locally keeps its own error code and recovery hint, such as exporting a missing secret.
- In the run panel, **Run again** no longer appears where **Open automation** or **Cancel run** was a moment earlier, so a click aimed at one cannot start a second run. Approval buttons wrap together under the comment field on a narrow screen, and stay inside the run panel when even one row is too wide.
- Dashboard readiness labels name the broken trigger.
- Resuming a paused chain cannot reactivate it while its source is being deleted.
- The install and upgrade guides show how to run recipes in a plain SSH shell with mise in `~/.local/bin`, and require the Docker Buildx plugin.

## 1.0.4

### Changed

- The README leads with how Swizzle is meant to be used: a coding agent writes an automation once as ordinary code, and Swizzle runs it the same way every time. It also says why Swizzle exists.

## 1.0.3

### Added

- `just upgrade [release tag]` moves an installed server to a newer release. It refuses a checkout with uncommitted changes, takes a backup, keeps `.env`, checks out the release, restarts the stack, waits for `/health` to report the new version, and prints the command that restores the previous release. [Upgrade a server](docs/how-to/upgrade.md) covers the first upgrade from a release without the recipe, recovery, and CLI updates.
- A private instance can receive webhooks from the internet without exposing its dashboard or API. The public listener that a tunnel forwards to serves `/hooks/*` alongside approval links, event links and OAuth callbacks, and answers nothing else. The install guide has steps for Tailscale Funnel and for a public links hostname.
- `swizzle runs replay <runId>` and **Run again** in the dashboard start a new manual run with an earlier run's original payload on the active deployment, including a dead-lettered run. `swizzle runs inspect <runId>` shows the payload.
- `swizzle diagnose`, the dashboard's failing-run card and **Hand to agent** name the exception and the file and line it was raised at, for Python and Node runs.
- `swizzle inspect` shows the last API check outcome and its time.

### Changed

- One scheduler serves every environment of an instance. A cron deployed to production and one deployed to staging both run on schedule, and a cron deployed to both runs in both. Fresh installs default to production. A server upgraded from 1.0.x keeps the environment its `.env` names.
- `swizzle init` writes webhook trigger paths under `/hooks/`. Webhooks deployed with other paths keep answering at the URL they had before, on the API's origin.
- `requirements.binaries` is checked against the runner image that deployed runs use. A binary the runner image lacks fails `swizzle validate` with a message that the instance operator adds it to the runner image, and a version rule refuses a binary whose version is unknown.
- The stack sizes its CPU limits to the Docker host, so a fresh stack starts on a 1-vCPU host. An explicit `SWIZZLE_WORKER_CPUS` larger than the host stops `just stack` before any image build and names the key and the host's CPU count.
- An API check that fails with an authentication error reports an error or credentials outcome instead of drift.
- `swizzle validate` and `swizzle inspect` describe a deployed runtime as the sandbox container.

### Fixed

- Webhooks deployed on 1.0.x keep starting runs at their original URLs after an upgrade and after redeploying unchanged source. `/health` and `/ready` report the version of the code that runs, not a version left in `.env`.
- Revoking an agent token and other dashboard confirmations work in browsers that suppress `window.confirm`. The Agent access copy button selects the command for manual copy when the clipboard is unavailable.
- The setup form says at the password field that 15 characters are needed. An invalid field is marked in the fail colour.
- Approval details show as labelled fields in Overview > Needs you, the run panel and the approval page, instead of raw JSON.
- `swizzle logs --run <id> --full` prints stderr with real line breaks.
- The `document-scanner` example's email search no longer retries at every character of a long word, and documents over 65,536 characters fail with a clear error.
- The README, the tutorial and the guides that `swizzle workspace init` writes store a webhook's signing secret before `swizzle validate`, and connect the CLI with one `swizzle profile add`.
- The builder skill links public documentation instead of paths in a source checkout, names `just init-env` for credentials and `SWIZZLE_LINK_URL` for approval links, and lists the tools the runner image installs.
- The install guide names `libatomic1` for Debian and Ubuntu, links Docker's install guide with the Compose version check, shows `mise x -- just` for a shell without mise activated, and says the first build takes minutes on a small host.
- `just init-env` prints failures without a stack trace. It refuses a `SWIZZLE_LOCAL_WORKER_TOKEN` in the format of checkouts older than 1.0.0, which the API refuses, before any image build, and says how to replace it.

## 1.0.2

### Changed

- The dashboard, its sign-in pages and the README show the Swizzle logo from the project website.
- The `document-scanner` example runs as durable steps, so its page shows each step on the flowchart and in the code while a run moves through it.

### Fixed

- A run image whose size cannot be measured appears as unmeasured in the worker disk warning, instead of as an invented byte count. A failed or timed-out image history export no longer stops the worker from pruning other images.
- A link to a section of Settings scrolls there once that section's data has loaded, instead of waiting until every request in the dashboard has finished.

## 1.0.1

### Fixed

- The runner image disk budget counts each unpacked image layer once, on Docker's containerd image store and on the classic overlay2 storage driver. Before, a worker on the containerd store could report its active images at more than twice their size and remove retained images sooner than `SWIZZLE_RUNNER_IMAGE_DISK_MB` required. On the classic driver, it could undercount images that share layers and keep more than the budget. The budget covers unpacked layers only, so reserve extra host disk for packed image blobs and metadata.
- One runner image whose layers cannot be mapped no longer stops the worker from pruning the others. The worker logs that image and counts it as larger than `SWIZZLE_RUNNER_IMAGE_DISK_MB`, so an inactive one is removed after the ten-minute grace period.
- Two deployments that claim the same webhook path at the same moment: the one that loses now gets `TRIGGER_WEBHOOK_PATH_CONFLICT` instead of a raw database error.
- The health strip on the Overview reads "Last run did not fail" or "Last run failed" for an automation with one run, instead of "Last 1 runs".
- The README's first deployment stores the webhook signing secret before `swizzle apply hello`, which otherwise stops with `PLATFORM_REQUIRED_SECRETS_MISSING`.

## 1.0.0

The first public release of Swizzle, a self-hosted runtime for automations written as ordinary code.

### Added

- A Docker Compose stack with a dashboard, HTTP API, and CLI. The server builds from a checkout and needs no Node.js packages of its own.
- The `swizzle` CLI as the npm package `@swizzletech/cli`. `swizzle workspace init` sets up a folder for automations with the builder skill for coding agents.
- Python, JavaScript, and TypeScript automations with scaffolding, local runs, and validation.
- Manual, webhook, cron, and chain triggers, with queued execution, retries, dead letters, and run logs. `SWIZZLE_TRIGGER_TYPE` tells a manual run apart from a webhook delivery.
- The Overview, the automation page, and `swizzle inspect` say when no scheduler serves a cron trigger's environment, instead of showing a next run that never comes. The Overview names the environments a running scheduler serves.
- Versioned deployments, rollback, environment-specific configuration, and protected production access. `swizzle apply --dry-run` and `swizzle validate` run every deploy check without registering a deployment.
- Durable state, steps, child runs, approval links, and external event waits through the Python and TypeScript SDKs.
- `claim(key)` in both SDKs, so exactly one run acts on a webhook that a sender delivers twice, even when both deliveries run at once.
- API checks: a script beside an automation that tests the external API it uses on a schedule and after each deploy, with failures and drift under Overview > Needs you.
- A dashboard that shows each person the actions their role allows. **Hand to agent** turns a failed run into instructions for a coding agent.
- Projects, teams, service accounts, scoped API tokens, and remote workers with explicit project and environment grants.
- Encrypted secrets, OAuth connections, failure notifications, backups, and restore commands.
- Per-automation run timeout grants, S3-compatible artifact storage, and OpenTelemetry tracing.

### Changed

- No changes from an earlier public release. This is the initial release.

### Fixed

- No fixes relative to an earlier public release.

### Removed

- No removals from an earlier public release.

### Security

- Deployed automations run as unprivileged processes in restricted Docker containers with resource limits and explicit permissions.
- Secrets are encrypted at rest and write-only through the API. Logs and run results redact injected secret values and link capabilities.
- The dashboard requires authenticated sessions. The API accepts authenticated sessions or scoped, expiring tokens.
- Two-factor sign-in, persistent sign-in budgets, and audit records protect instance and project administration.
- The CLI refuses a malformed token with `PROFILE_TOKEN_MALFORMED` before it sends a request, and never prints the token's value.
