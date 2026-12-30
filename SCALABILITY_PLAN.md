# Scaling and operating cost • 2026-12-28

Start with one supervised Node application, a protected MySQL primary and a local TLS proxy serving the static Vite build. The business may have fewer than 100 users in six months. That is a planning scenario, not a capacity guarantee. No additional infrastructure was introduced.

## Measured baseline

Run npm.cmd run test:rehearsal from backend after a clean build. Two new loopback Docker MySQL 8.4 instances on Windows, Node 26.15.1, npm 11.21.3, Prisma 7.10.1, five application connections. Rehearsal applied 11 migrations, verified the restored data and schema, exercised the compiled server lifecycle, then ran the compiled Express app through a local HTTPS harness. The client shares the Node process. Measurements include serialization, transport, access logging and client work. No live SMS, bank, proxy, remote database or public clients. No background traffic from the app's production workers during the measured phases.

Each phase below ran ten keep-alive clients performing twelve sequential GETs each. No think time. Milliseconds, nearest-rank percentiles, one measured final run. Public requests split equally between DB probe, landing and onboarding with sparse public data. Patient requests use a single synthetic authenticated patient and doctor. History adds 49 completed appointments and 100 short notifications to the first confirmed appointment. No realistic volumes of notes, medications or exercise groups.

| 120 requests per phase | Wall ms | Requests/s | Mean | p50 | p95 | p99 | Maximum | Errors | Mean body bytes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Public mix | 192.45 | 623.54 | 15.55 | 13.94 | 33.41 | 40.46 | 42.51 | 0 | 154 |
| Patient, one appointment | 989.69 | 121.25 | 81.65 | 79.92 | 100.48 | 105.14 | 105.57 | 0 | 1,781 |
| Patient, larger history | 1,333.86 | 89.96 | 109.86 | 108.79 | 138.28 | 145.53 | 146.86 | 0 | 45,294 |

| Phase | CPU ms, user + system | RSS MiB start / sampled high / end | Heap used MiB start / end | MySQL Questions Δ | Com_select Δ |
|---|---:|---|---|---:|---:|
| Public | 204 | 120.70 / 133.83 / 133.83 | 29.02 / 41.91 | 284 | 281 |
| Patient | 984 | 134.04 / 171.82 / 171.78 | 42.08 / 53.98 | 2,404 | 2,401 |
| Larger history | 1,516 | 174.77 / 219.98 / 219.98 | 66.46 / 99.71 | 2,404 | 2,401 |

Memory was sampled at response boundaries. This short run does not establish a leak or a safe heap limit. Process CPU includes client and server, excludes Docker. Global MySQL counters include measurement activity, with six connections at each end including the probe, zero new slow-query counter events and zero new InnoDB row lock waits during reads. No database CPU profiling or long-run saturation test. A preceding run on the same host saw patient p95 of 74.13 ms for one appointment. Retain that variation when interpreting timing.

Before reusing the already-loaded doctor calendars, one patient read phase with the same request count showed 2,521 SELECTs. The final result saves one read per request. Both patient fixture sizes show roughly 20 SELECTs per request with no observed per-appointment query growth here. Payload grew about 25-fold. Prisma relations and full-history projection still incur substantial work. The checkout index on (patientId, createdAt) follows the latest 50 orders query. Existing scheduling, owner, status, notice and due-time keys matter for overlap and maintenance. Check actual execution plans against representative volumes before adding further indexes.

**Writes were tested for correctness separately.** Concurrent same-order submission produced one appointment payment. Two competing bookings could not both win the same interval. Adjacent slots remained allowed. Two reconciliation workers, follow-up scans and clinician decisions exercised idempotence. The final workshop seat was awarded once. No measured payment TPS, bank SLA or maximum simultaneous booking capacity is claimed.

## Actions in order

1. Monitor HTTP route templates, status families, p95/p99, in-flight requests, RSS, CPU, event loop delay, pool wait, query counts, lock waits, queue age, oldest pending order, failed reminders and backup freshness. Restrict audit logs and route alerts to an accountable operator. Agree on acceptable service levels before staging.
2. First optimize payloads. Move older appointments, notes, exercises and notifications behind explicit cursor reads, with separate aggregates for progress and finance. Keep overlap checks transactional and always revalidate edits. Preserve sorting, badges, read-all and older-record access. Paginate public collections as they grow. Avoid truncating clinical history silently. Consider conditional dashboard refresh with an authorized revision check. The visible dashboard polls at 15 seconds and open booking at 7 seconds plus focus.
3. Frontend assets in the final build include a 237.46 kB entry (76.64 kB gzip), patient 91.93 (26.23), doctor 193.07 (57.51), lazy finance 440.78 (127.49). A login image is about 2.07 MB. Prioritize responsive compressed assets after visual sign-off, compression of static responses and long cache lifetime for fingerprinted assets. Keep HTML refreshable. No private workspace, OTP, authenticated API or booking availability cache. Consider short invalidated public content caching only after measuring repeat work.
4. Repeat sustained mixed reads, large histories, simultaneous doctor actions and booking contention on staging. Include slow providers, DB failure, backlog drain and a rolling restart. Compare matched workloads and actual host costs. Suggested investigation triggers, subject to owner review, include p95 above 500 ms for 15 minutes, more than 1% server errors over 5 minutes, sustained CPU above 70% or pool waits above 100 ms. They are diagnostics, not service guarantees or limits on clinician access.
5. Improve the query plan and size the host vertically first. If latency remains unacceptable after profiling, add a second stateless application behind a reviewed load balancer. Share the session store, OTP secret, request windows and primary DB. Coordinate clock, proxy addresses and credential rotation. Budget five connections per process plus migrations and monitoring. Verify two real instances under load. Current loopback binding assumes a local proxy per host.
6. The scheduler uses process timers plus indexed durable work. Multiple instances may scan the same candidates. Row locks and markers protect notices. Conditional order claims reduce duplicate work. Alert if a healthy batch repeatedly misses two polling intervals or the oldest unclaimed item keeps aging. Evaluate a single dedicated runner and explicit lease renewal before introducing a queue. Review poison-row starvation and shutdown during slow verification. Never retry a charge as a background job.
7. Only consider replicas for measured read pressure tolerant of lag. Keep identity, booking, payment and clinical decisions on the primary. Consider CDN only for approved public assets. Introduce cache or queue infrastructure only if measured cost, backlog or availability justifies operating it.
8. If notifications or public content develop independent load, ownership or release needs, extract them first with versioned minimal events, replay protection, an outbox and a rollback path. A payment connector may need independent isolation later. Keep authoritative settlement with booking until duplicate delivery, lost replies, tracing, privacy, atomicity and reconciliation risks have a tested design. No immediate service split.

## Product measurement and monetization

Use aggregate service health and, if approved, first-party counts of verified registrations, active clinicians by an agreed definition, completed workflows and adoption. Exclude tests and suppress small cohorts. Define retention, purpose and deletion before measuring user retention. Do not query answers, note contents, private messages or identifiable histories for analytics. Never forward operational request IDs or actor IDs into analytics. No new tracker, subscription table, trial logic, access quota or external service was installed. [Architecture](ARCHITECTURE.md) separates clinical permissions, runtime availability and possible future commercial entitlements.
