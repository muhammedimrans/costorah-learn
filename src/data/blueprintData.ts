import type { EvidenceClass } from '../types/aineb';

export interface EvidenceSuiteRow {
  phase: string;
  artifact: string;
  evidenceClass: EvidenceClass;
  scope: string;
  verifiedNumbers: string;
  caveat: string;
}

export interface NotProvenItem {
  id: string;
  area: string;
  gap: string;
  nextStep: string;
}

export interface ImpVerdictRow {
  id: string;
  claim: string;
  verdict: string;
  verdictTone: 'positive' | 'warning' | 'neutral';
  evidence: string;
}

export interface HonestyRule {
  number: string;
  title: string;
  detail: string;
}

export interface VisualTokenSpec {
  token: string;
  light: string;
  dark: string;
  usage: string;
}

export interface KeyframeSpec {
  name: string;
  trigger: string;
  behavior: string;
}

export interface BivalveComparisonRow {
  dimension: string;
  bivalve: string;
  aineb: string;
}

export interface RoadmapFeatureRow {
  priority: string;
  feature: string;
  whyItBeatsBivalve: string;
  effort: string;
  status: string;
}

export interface V2MilestoneRow {
  id: string;
  scope: string;
  doneWhen: string;
  status: 'DONE' | 'PLANNED';
}

export interface V2OpenQuestion {
  number: string;
  topic: string;
  question: string;
  currentDefault: string;
}

export const VERIFIED_EVIDENCE_SUITES: EvidenceSuiteRow[] = [
  {
    phase: 'Phase 33 (Audit)',
    artifact: 'tests/p33_security_audit.rs + docs/security-audit-2026-12.md',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Hardening, dependency and secret scanning, runtime leak test, and a purple-team attack matrix against the real gateway, authority and Redis binaries; second pass on 20 December widened to the console, alerts and phone push',
    verifiedNumbers: '`111 / 111` engine checks (`results/p33_security_audit_results.json`; first pass 108/108); 72 attacks: 58 blocked and detected, 9 blocked, 5 known gaps (A72 per-source connection slots, A84–A87 leak-scanner shapes); console suite `155 / 155`; findings 1–10 and 21–27 fixed, PRs #86 and #87 merged 21 December',
    caveat: 'Internal and sandboxed: not an outside penetration test or certification; nothing scanned on the live GCP or Azure machines. Finding 11 (rotate the old lab Redis password still in git history) is the owner’s action.',
  },
  {
    phase: 'Phases 28–32',
    artifact: 'p28_siem · p29_shutdown · p30_redis_tls · p31_streaming · p32_kms',
    evidenceClass: 'DEMONSTRATED',
    scope: 'SIEM export (OCSF 1.3 / Splunk HEC, each record tied to its signed checkpoint), graceful SIGTERM drain, TLS + ACL users to Redis, streamed upstream answers with rolling-window scanning, identity-service and authority signing keys in Google Cloud KMS or Azure Key Vault',
    verifiedNumbers: 'SIEM `33 / 33`; shutdown `40 / 40`; Redis TLS `40 / 40` (real redis-server 7.0); streaming `56 / 56`; KMS `43 / 43`',
    caveat: 'SIEM against a stand-in Splunk HEC; KMS against stand-in servers only (never a live KMS or vault); streaming against a scripted upstream, and it taints before the end of a stream but cannot recall bytes already sent.',
  },
  {
    phase: 'Phases 24–27',
    artifact: 'p24_agent · p25_refusals · p26_revocation · p27_passkeys',
    evidenceClass: 'DEMONSTRATED',
    scope: '`aineb-agent` local signer (unmodified agents, browser sign-in), structured refusals (stable code, six actions, approval_id), revocation when a member, project or grant goes plus blocks that close open connections, and passkey (WebAuthn) approvals over the exact action hash',
    verifiedNumbers: 'aineb-agent `38 / 38`; refusals `18 / 18`; revocation on change `20 / 20` (member removed to connection closed 0 ms, end to end 2 ms, one host); passkeys `44 / 44`',
    caveat: 'aineb-agent: stand-in OpenID provider, Linux only. Passkeys: virtual authenticator, no physical key or phone; gateway-level approvers only; the device cannot show what it signs.',
  },
  {
    phase: 'Phase 23 + Soaks',
    artifact: 'entra_live · azure_two_host_lab · phase22_soak · phase22_soak6h',
    evidenceClass: 'DEMONSTRATED',
    scope: 'First run against a real Microsoft Entra ID tenant and on real Azure VMs (South India), plus the 24-hour soak on the original build and the 6-hour re-run on the fixed build (Google Cloud lab)',
    verifiedNumbers: 'Live Entra `13 / 13`; Azure `40 / 41` test files complete (MH9 skipped); 24 h soak `7 / 8` (found ~21 MB/h gateway growth); 6 h soak `7 / 8` (712/712 revocations within 2 s, 0/974,208 failures outside faults, p99 14.2 -> 15.0 ms, 0.5–0.7 MB/h)',
    caveat: 'Both soaks fail the file-descriptor check (34 vs 32, read as a low threshold, left failed); no run longer than 24 h or above 25 req/s a gateway; Entra delegated user tokens only (no Okta, app-only tokens, groups overage or CAEP).',
  },
  {
    phase: 'Console (PR #65–#69)',
    artifact: 'console/README.md + console/src/login/README.md',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Alerts for held requests (Slack, Teams, ntfy, e-mail, signed webhook), phone alerts with Web Push (RFC 8291 encryption, VAPID), settled and self-repairing phone subscriptions, and the SSO-first sign-in page (front end)',
    verifiedNumbers: 'Merged 18–20 December; console suite `155 / 155` after the 20 December pass; SSO-first page: 14 component tests outside the console',
    caveat: 'SSO-first page is dormant until the server answers the new options shape: multi-provider and emergency WebAuthn/TOTP endpoints are not built. Real phones and push services were not tested (stub).',
  },
  {
    phase: 'v2 (M1–M7 · merged PR #30)',
    artifact: 'aineb-projects + projects.rs + results/v2_*.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Costorah v2 Milestone M1 (`9c2219f5`): 5 roles & permission matrix, diff-computed `route_risk`/`can_apply`, strict non-overlapping `agent_prefix`, full `inet_aton` + IPv6/NAT64 SSRF upstream check, `/v1/projects` API, hash-chained `projects.log`, and `aineb_pk_` keys',
    verifiedNumbers: 'M1 `48 / 48`; M2 gateway `34 / 34` + push `19 / 19`; M3 logs `13 / 13`; M4 grants `18 / 18` + platform `8 / 8`; M6 upgrade `7 / 7`; M7 Google Cloud lab `54 / 54` (7,972 cross-project attempts, all 404)',
    caveat: 'The M7 lab used a stand-in identity provider with revocation switched off; an approval is single-use per gateway process, not across gateways; project approvers cannot use passkeys yet.',
  },
  {
    phase: 'Main (PR #24–29)',
    artifact: 'Public site + Cloudflare Tunnel hardening + Mobile Console + v2 Spec',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Cloudflare-ready public site (`How it works`, `Follow a request`, `Deploy`, `Docs`), unified `/login`, Console behind Cloudflare Tunnel (password sign-in disabled + `Secure` cookies from metadata), zero-sideways-scroll phone Console (`2171870d`), and approved `docs/design/v2-projects.md` (`d5830263`)',
    verifiedNumbers: 'PRs `#24`–`#29` merged cleanly to `main` (2026-12-11); Console top bar truncates without horizontal overflow on phone viewports',
    caveat: '9 new v2 project-scoped Console screens (Design §10) inherit these phone layout rules in Milestone M5.',
  },
  {
    phase: 'Phase 22 (GCP)',
    artifact: '3-Zone HA + Redis + WAN + GCP ILB + Rolling Upgrade',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Separate Google Cloud VMs across 3 zones (`us-central1`), US↔Mumbai WAN (`264–279 ms` RTT), cross-zone Redis 7 failover, GCP ILB load + failover, and live `aineb-ra` upgrade',
    verifiedNumbers: '3-Zone Raft+FROST `56/56` (ack `10 ms` p50, `sysrq b` crash `6.3 s` / `0` lost, FROST `3.6 ms` p50); Rolling upgrade `11/11` (`0` refused); Cross-zone Redis `19/19` (`11 s` `run_id` blackout); US↔Mumbai WAN `26/26` (US majority `13 ms`, Mumbai fence `7.4 s`); GCP ILB `4,315 req/s` (2 GWs, `12.7 ms` p50, `0` err; `0.024–0.027%` crash / `0.005%` planned drain)',
    caveat: 'Single-hour cloud load & failover runs (not multi-day continuous soak); Raft node-to-node links are HMAC-authenticated rather than mTLS.',
  },
  {
    phase: 'Phase 22 (Kernel/PQ)',
    artifact: 'Live Dual-Stack C5/C6 + GKE Tetragon 1.8.0 + OpenSSL 3.5.10 PQ',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Live IPv6 (`fd20:11c:daca::/64`) + Kernel `C5` (`cgroup_skb/ingress`) & `C6` (`lsm/socket_listen` + `socket_accept`), GKE `1.36` Tetragon `1.8.0` `TracingPolicy`, and cross-host OpenSSL `3.5.10` PQ interop',
    verifiedNumbers: 'Endpoint Test 5 `12/12` + Kernel `C5`/`C6` `13/13` (`21/21` bypasses blocked including pre-confinement inbound listeners; `aineb-hostd` caught unconfined `claude`); GKE Tetragon `14/14` (`21` attributed `SIGKILL` exit 137 kills incl. `169.254.169.254` & SA token reads, `5.33 ms` vs `5.35 ms` = `0` overhead); OpenSSL `3.5.10` ↔ Rust `aws-lc-rs` `18/18` (`X25519MLKEM768` p50 `18 ms` vs `19 ms` classical)',
    caveat: 'Closes previously pending live IPv6, Tetragon runtime, and independent PQ TLS interop gaps; hardware TPM/TEE workload attestation remains open.',
  },
  {
    phase: 'Phase 22 (Integrations)',
    artifact: 'Google OIDC + SPIRE 1.11 · OPA v1.23.2 · Envoy 1.31.0 · Llama PG2',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Real Google OIDC SSO + SPIRE `1.11` JWT-SVID, live OPA `v1.23.2` AuthZEN PDP, real Envoy `1.31.0` front proxy, and Meta Llama Prompt Guard 2 (`86M` & `22M`) on held-out InjecAgent/BIPIA & live gateway',
    verifiedNumbers: 'Google OIDC + SPIRE `8/8` + live Console SSO; OPA AuthZEN `14/14` (`~3.5 ms` RT, `0.02 s` `--watch` reload, `403 pdp_unavailable` fail-closed); Envoy `1.31.0` `13/13` (`ConnectionIdentityMismatch`, `merge_slashes` `BadPop`, replay-safe 5xx retries); Prompt Guard 2 `9/9` (`0%` FP on `1,241` benign texts; `86M` `100%` explicit overrides, `0.6–1.3%` subtle hidden text; sidecar timeout `>1.5 s` fails safe to taint)',
    caveat: 'Proves empirically that even Llama Prompt Guard 2 86M cannot replace deterministic taint+approval; live Entra ID / Okta enterprise tenants still open.',
  },
  {
    phase: 'Phase 21',
    artifact: 'phase21_traffic_results.json + 14-Screen Console + 5200aca',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Prometheus/Grafana traffic telemetry, bounded gateway audit memory (`5200aca`), and redesigned 14-screen Console (Light/Dark, CSV/JSON exports, Recommendations, Bell alerts, `e2e/audit.cjs`)',
    verifiedNumbers: '17 / 17 traffic & Grafana telemetry checks pass; `5200aca` eliminates ~240 B/req audit memory growth; 14-screen Console audited end-to-end in Light & Dark modes',
    caveat: 'Browser WebAuthn hardware phone approvals remain a next-step UX enhancement on top of Ed25519 key signing.',
  },
  {
    phase: 'Phase 20',
    artifact: 'phase20_releases_results.json + phase20_services_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Signed policy releases & instant rollbacks, `aineb-hostd` continuous host confinement daemon, and 27-attack synthetic regression runner (`aineb-attack`)',
    verifiedNumbers: '21 / 21 signed release & rollback checks pass; 26 / 26 host scanner & service checks pass (`27/27` synthetic attacks refused on demand)',
    caveat: 'Release signing keys remain file-backed until HSM/KMS custody is integrated.',
  },
  {
    phase: 'Phase 19',
    artifact: 'p19_wizard.rs + console/',
    evidenceClass: 'DEMONSTRATED',
    scope: '7-step Setup Wizard (`POST /v1/setup/bundle`), Watch-Only rollout (`would_deny`/`would_hold`), Console SSO & `./trial.sh` Compose stack',
    verifiedNumbers: '13 / 13 Phase 19 wizard & Watch-Only checks pass; identity/revocations/blocks always enforce under Watch-Only; OIDC PKCE S256 (`AINEB.Admin`/`AINEB.Viewer`) + token-holding BFF verified',
    caveat: 'Extended to 14 operational screens in Phase 21 and verified with live Google OIDC in Phase 22.',
  },
  {
    phase: 'Phase 18',
    artifact: 'p18_management.rs + p18_identity.rs',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Gateway `/v1/` Management API, live SSE stream (`/v1/events/stream`), reversible Blocks vs permanent Revocations, and Ed25519 Approvals Inbox',
    verifiedNumbers: 'Full Phase 18 API & identity test suites pass: reversible `/v1/blocks` freeze/unfreeze, SSE live telemetry, Ed25519-signed approval decisions, and role-scoped BFF auth',
    caveat: 'Single-tenant local deployment; multi-tenant RBAC and external HSM signing for approval keys remain open.',
  },
  {
    phase: 'Phase 17',
    artifact: 'p17_multihost_results.json + p17_fuzz_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: '7-host Linux netns (`br0`) routed lab with `aineb-netem`/`nftables`, 12-target × 200k fuzzer, and audit restart fix (`AR1–AR4`/`Z3`)',
    verifiedNumbers: '14 / 14 netns lab checks (10/50 ms revoke `103/399 ms p50`, leader failover `1.37 s`, SSF `215 ms`, Ph14→17 rolling upgrade `337` ok/`0` fail, 300 s soak `25,182` reqs/`0` fail); 12 / 12 fuzz targets (`2.4M` cases, `0` panics, `8.9 ms` max, `0` forged); `4/4` audit restart; `56/57` Ph15–17 mutants killed',
    caveat: '7 namespaces still share one VM kernel and user-space delay (`aineb-netem`); no separate physical hosts, real WAN, NTP clock skew, or multi-day soak yet.',
  },
  {
    phase: 'Phase 16',
    artifact: 'p16_classifier_results.json + p16_saas_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Held-out InjecAgent + BIPIA prompt-injection classifier (`aineb-clf`) and SaaS platform agent tiers (DPoP & Bearer CIDR)',
    verifiedNumbers: '13 / 13 classifier checks (`1 / 1,241` benign FP = `0.08%`; BIPIA code `68%` vs `4%` rules; honest `<1%–8%` on plain hidden text); 19 / 19 SaaS checks (tainted start, forced DLP, CIDR lock)',
    caveat: 'Proves classifiers remain a secondary signal only (plain hidden instructions still slip past); tested against local SaaS/DPoP stand-in issuers.',
  },
  {
    phase: 'Phase 15',
    artifact: 'p15_ssf_results.json + p15_discover_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'OpenID SSF CAEP/RISC automated offboarding lifecycle and `aineb-discover` shadow-agent inventory',
    verifiedNumbers: '26 / 26 SSF lifecycle checks (`0` live tokens across a 233-exchange offboarding race); 23 / 23 discovery checks across Zeek/VPC logs, `/proc`, and 10 MCP clients',
    caveat: 'Verified against a local SSF transmitter stand-in rather than a live enterprise Entra ID / Okta tenant.',
  },
  {
    phase: 'Phase 14',
    artifact: 'p14_components + p14_gateway + p14_frost + p14_run',
    evidenceClass: 'DEMONSTRATED',
    scope: 'MCP manifest pinning, `Txn-Token`, DLP, Cedar/AuthZEN/WIMSE, FROST 2-of-3 signing, Biscuit (`DG1–DG20`), rootless `aineb-run`, Merkle witnesses & ML-DSA-65',
    verifiedNumbers: '111 / 111 component checks (AgentDojo `48/60` stopped, `0/127` benign FP), 54 / 54 gateway, 20 / 20 FROST (`2.6–3.2 ms p50`), 12 / 12 `aineb-run` (`14/14` escapes blocked as `nobody`), 13 / 13 identity additions, 17 / 17 Ph13 compat; `102/102` Ph14 mutants killed',
    caveat: 'FROST shares stored in local files; self-hosted Merkle log/witnesses (no Rekor v2); `ml-dsa` 0.1 crate unreviewed; AuthZEN tested against mock PDP.',
  },
  {
    phase: 'Phase 13',
    artifact: 'p13_idsvc + p13_waf + p13_scan + p13_deploy + p13_attack',
    evidenceClass: 'DEMONSTRATED',
    scope: '`aineb-idsvc` (RFC 8693 + live SPIRE 1.11.0), Go Coraza v3.3.3 CRS v4 WAF, `aineb-scan` (+ live Envoy 1.31.0), `aineb-deploy`, `aineb-attack`',
    verifiedNumbers: '103 / 103 idsvc, 30 / 30 Coraza WAF, 31 / 31 `aineb-scan` (`10,001` files in `0.07–0.17 s`, `FO-01..06`), 23 / 23 deploy, 10 / 10 attack; `222/223` Ph7–13 mutants killed',
    caveat: 'Tetragon policies generated & linted but not executed on a live Tetragon cluster; SPIRE & Envoy ran locally in lab.',
  },
  {
    phase: 'Phase 12',
    artifact: 'p12_tls_pq_results.json + p12_raft_results.json + p12_ha_smoke.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Post-quantum hybrid TLS 1.3 (`aws-lc-rs` `X25519MLKEM768`) and 3/5-node Raft HA `aineb-ra`',
    verifiedNumbers: '27 / 27 PQ TLS checks (`2.18 ms p50`, `hybrid_required` rejects classical-only); 39 / 39 Raft HA checks (failover `339–445 ms p50`); 13 / 13 real-process HA smoke (`~1.0–1.3 s` SIGKILL recovery)',
    caveat: '3-node Raft nodes ran on one VM (extended to 7 netns in Phase 17); file-based signing keys without HSM/KMS.',
  },
  {
    phase: 'Phase 11',
    artifact: 'phase11_redis_results.json + phase11_tls_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Cross-replica replay protection on real Redis 7 (`run_id` restart blackout) and TLS 1.3 / optional mTLS termination',
    verifiedNumbers: '19 / 19 Redis 7 checks (`401` cross-replica replay, 16-thr × 2-rep = 1 served, down/READONLY `503`, `11 s` blackout, `2.12 ms p50`); 17 / 17 TLS 1.3 checks (`172 µs` live TLS revoke)',
    caveat: 'Single Redis 7 instance (password auth, no TLS to Redis or Sentinel/Cluster failover tested yet).',
  },
  {
    phase: 'Phase 10',
    artifact: 'phase10_gateway_results.json + phase10_binaries_smoke.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Compiled Rust HTTP gateway (`aineb-gateway`) over real TCP and live multi-binary smoke test',
    verifiedNumbers: '101 / 101 E2E TCP checks (22 smuggling/traversal/slowloris attacks blocked, 160-req forged soak = 0 allowed); 16 / 16 multi-binary smoke checks',
    caveat: 'Loopback single-VM baseline; extended with PQ TLS, Raft, WAF, MCP, and 7-host netns in Phases 11–17.',
  },
  {
    phase: 'Phase 7–9',
    artifact: 'phase7/8/9 matrices + Linux 6.18 eBPF C4 & map audit',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Ed25519 postcard tokens + PoP, 3-axis push revoke, kernel cutoff, Taint/IFC, Canaries, and eBPF C4 confinement',
    verifiedNumbers: 'Token `61/61`, Replay `22/22`, Revoke `6/6` (6,000 sockets `3.9–4.2 ms` / `5.3 ms` p50), Kernel cutoff `4/4` (30/30 `2.6 ms` p50), Ph8 `69/69`, Ph9 `111` bypass outcomes (`0` unpriv), `64K` prealloc `6 MB` (`82 ns`)',
    caveat: 'IPv6 verified via `BPF_PROG_TEST_RUN` only (VM had `ipv6.disable=1`); canaries miss split/encrypted exfil (`CA11–CA13`).',
  },
  {
    phase: 'Cross-Phase',
    artifact: 'research/evidence/reproduce.sh --mutants',
    evidenceClass: 'DEMONSTRATED',
    scope: '382 deliberate security breakages across Phases 7–17 (`222/223` Ph7–13, `102/102` Ph14, `56/57` Ph15–17 + `4/4` kernel)',
    verifiedNumbers: '380 / 382 KILLED (`376/378` in `reproduce.sh --mutants` + `4/4` kernel IPv6); only 2 survivors are harmless equivalent duplicates (`M7`, `A17`)',
    caveat: 'Mutation sweeps prove tests catch broken checks in lab; they do not replace multi-host WAN soak, HSM custody, or a third-party pen test.',
  },
  {
    phase: 'Remaining Open',
    artifact: 'Live KMS + Okta/CAEP + Rekor v2 + Pen Test',
    evidenceClass: 'UNTESTED',
    scope: 'Live KMS/vault run and hardware custody for FROST shares and the audit, MAC, canary and agent keys; live Okta, CAEP/SSF and SaaS tenants; Rekor v2 external witness / audited ML-DSA; Raft node-to-node TLS; soaks beyond 24 h; per-source connection limit; SSO-first server half; outside pen test',
    verifiedNumbers: 'Tracked as open on 21 December 2026, after Phases 22–33 closed multi-VM GCP, live Entra ID, passkey approvals, revocation on change, Redis TLS, streaming, KMS support (stand-ins) and an internal security audit',
    caveat: 'Costorah AINEB keeps every remaining production-hardening gap visible until tested end-to-end.',
  },
];

export const IMP_VERDICTS: ImpVerdictRow[] = [
  {
    id: 'IMP-01',
    claim: 'Envoy stale route cache; set clear_route_cache in HttpConnectionManager',
    verdict: 'Mitigated & Envoy 1.31 verified',
    verdictTone: 'positive',
    evidence: 'clear_route_cache belongs on ext_authz, not HCM. In aineb-gateway, routing runs after auth against a default-deny table (404). Phase 13 aineb-scan audits live Envoy fleets (31/31) and Phase 22 live Envoy 1.31.0 integration (13/13) verified merge_slashes fails closed as BadPop.',
  },
  {
    id: 'IMP-02',
    claim: 'File-based route discovery delays revocation; use atomic rename',
    verdict: 'Replaced (3-Zone GCP Raft+FROST)',
    verdictTone: 'positive',
    evidence: 'Replaced with signed push revocation from 3-zone Raft + FROST 2-of-3 aineb-ra: 10 ms p50 3-zone ack (56/56 PASS), 6.3 s sysrq b crash recovery with 0 lost revocations, 3.6 ms FROST p50, and 26/26 US↔Mumbai WAN resilience.',
  },
  {
    id: 'IMP-03',
    claim: 'envoy.string filter state not hashable; upstream pools shared across identities',
    verdict: 'Not applicable & Envoy pool guarded',
    verdictTone: 'positive',
    evidence: 'aineb-gateway binds one authenticated identity per TCP/TLS socket (G9 drops on switch). Phase 22 live Envoy 1.31.0 tests (13/13) proved shared Envoy pools trip ConnectionIdentityMismatch and documented per-downstream pooling + 1 s idle timeout.',
  },
  {
    id: 'IMP-04',
    claim: 'Agent-held keys let an agent claim any human (T14)',
    verdict: 'Done & Google/SPIRE proven (HSM open)',
    verdictTone: 'positive',
    evidence: 'Identity-Service Ed25519 tokens (61/61), Phase 13/22 real Google OIDC + live SPIRE 1.11 JWT-SVID (103/103 + 8/8), and Phase 14 Biscuit sub-agent attenuation (DG1–DG20) eliminate agent-forged claims. HSM/KMS key custody remains open.',
  },
  {
    id: 'IMP-05',
    claim: 'Cannot attribute encrypted traffic at layer 4',
    verdict: 'Accepted, solved at L7 + C6 + GKE',
    verdictTone: 'neutral',
    evidence: 'Solved at L7 via OpenSSL 3.5-interoperable PQ TLS 1.3 (18/18), MCP pinning, OPA AuthZEN (14/14), and dual-signed Merkle receipts — paired with dual-stack eBPF C5/C6 (21/21 blocked), rootless aineb-run (14/14), and GKE Tetragon 1.8.0 (14/14).',
  },
  {
    id: 'IMP-06',
    claim: 'BPF map: 87.2 MB -> 14.5 MB, no OOM, 1.73 us lookups',
    verdict: 'Partly true (empty-map only)',
    verdictTone: 'warning',
    evidence: '83% ratio holds ONLY while mostly empty (96 -> 16 MB). Full 1M NO_PREALLOC uses 104 MB and inserts ~2x slower. 16.7M prealloc (1,536 MB) did NOT OOM on 4 GB VM. Right-sized 64K prealloc = 6 MB (-94%) at 72–117 ns.',
  },
];

export const HONESTY_RULES: HonestyRule[] = [
  {
    number: '01',
    title: 'No PASS without a reproducible artifact',
    detail: 'Every Phases 7–33 claim ties back to a committed JSON result, multi-VM cloud run log, and `research/evidence/reproduce.sh` + `SHA256SUMS`.',
  },
  {
    number: '02',
    title: 'Every defense gets a deliberate-break test',
    detail: 'A security test that cannot fail when its check is deleted does not count — verified via 380/382 core mutation kills plus Phase 22 real-failure cloud drills.',
  },
  {
    number: '03',
    title: 'Remaining gaps stay visible after Phase 33',
    detail: 'Phases 22–33 closed multi-VM GCP, live Entra ID, passkey approvals, revocation on change, Redis TLS, streaming and KMS support (stand-ins); live KMS, Okta, Rekor v2, soaks beyond 24 h, and an outside pen test stay honestly open.',
  },
];

export const NOT_PROVEN_ITEMS: NotProvenItem[] = [
  {
    id: 'NP-01',
    area: 'Live Cloud KMS & Hardware Custody for the Other Keys',
    gap: 'Phase 32 lets the identity-service token key and the revocation-authority key live in Google Cloud KMS or Azure Key Vault, but only stand-in servers were tested, never a live KMS or vault. FROST shares, the audit, MAC, canary and honey keys, release keys and agent keys are still files.',
    nextStep: 'Run the live checks in `aineb/docs/kms.md` (`aineb-tool kms-check`), then move the remaining keys and add hardware workload attestation (P2-9).',
  },
  {
    id: 'NP-02',
    area: 'Live Okta, CAEP/SSF & SaaS Agent Tenants',
    gap: 'Phase 23 verified a real Microsoft Entra ID tenant for delegated user tokens (`13/13`), and Phase 22 real Google OIDC + SPIRE (`8/8`). Okta, app-only tokens, groups overage, CAEP/SSF transmitters, Entra Agent ID tokens and SaaS runtimes (Copilot Studio, Agentforce) were tested only against local stand-ins.',
    nextStep: 'Run SSF offboarding and DPoP/Bearer checks against live Okta, Entra (CAEP) and managed SaaS agent tenants.',
  },
  {
    id: 'NP-03',
    area: 'External Transparency Log (Rekor v2) & FIPS ML-DSA Review',
    gap: 'Merkle receipts + 2-of-3 witnesses are self-hosted (not anchored to Rekor v2), and the `ml-dsa` 0.1 crate used for ML-DSA-65 signatures has not undergone an external FIPS/cryptographic audit.',
    nextStep: 'Anchor Merkle checkpoints to Rekor v2 and upgrade to a FIPS-reviewed ML-DSA implementation once available.',
  },
  {
    id: 'NP-04',
    area: 'Raft Node-to-Node TLS & Soaks Beyond 24 Hours',
    gap: 'Phase 22 verified 3-zone GCP HA (`56/56`), US↔Mumbai WAN (`26/26`), GCP ILB load (`4,315 req/s`), a 24-hour soak (`7/8`, found ~21 MB/h growth) and a 6-hour re-run on the fix (`7/8`, 0.5–0.7 MB/h). Raft peer links are HMAC-authenticated (not mTLS), and no run was longer than 24 hours, above 25 req/s a gateway, or with injected clock skew; the file-descriptor check stays failed in both soaks.',
    nextStep: 'Add mTLS between Raft peers and execute a 72-hour continuous multi-zone soak with injected clock drift.',
  },
  {
    id: 'NP-05',
    area: 'Known Probabilistic Limits & Passkey Approval Limits',
    gap: 'Phase 22 proved Meta Llama Prompt Guard 2 (`86M`) catches `100%` of explicit overrides with `0%` FP yet only `0.6–1.3%` of subtle hidden indirect text; canaries and the leak scanner miss split, hex, zero-width or reversed exfil (`CA11–CA13`, audit A84–A87). Passkey approvals (Phase 27) work for gateway approvers but were tested only with a virtual authenticator, have no attestation, and the device cannot show what it signs.',
    nextStep: 'Keep deterministic containment primary; test passkeys on real phones and security keys and extend them to project approvers.',
  },
  {
    id: 'NP-06',
    area: 'Independent Third-Party Penetration Test',
    gap: 'All 380/382 core mutation kills, 2.4M fuzz cases, the Phase 22 GCP/GKE/integration suites and the Phase 33 security audit (111/111, 72-attack matrix) are internal engineering verification — no external red team or cryptographic audit has reviewed the system yet.',
    nextStep: 'Commission an independent security audit and red-team engagement prior to general production availability.',
  },
  {
    id: 'NP-07',
    area: 'Per-Source Connection Limit & Console Sign-In Server',
    gap: 'One address can hold every gateway connection slot, because `max_conns` is global (audit finding 12, A72). The SSO-first sign-in page (PR #65) is merged as a front end only: the multi-provider and emergency WebAuthn/TOTP server endpoints do not exist, so emergency access is still a password with no second factor.',
    nextStep: 'Put a per-source limit at the load balancer in front of the gateway; build the server half of the SSO-first page and decide whether `CONSOLE_OIDC` is required everywhere.',
  },
];

export const VISUAL_TOKENS: VisualTokenSpec[] = [
  {
    token: '--paper / --sheet',
    light: '#f4efe6 / #fbf7f1',
    dark: '#181613 / #211e1a',
    usage: 'Warm drafting-paper canvas and elevated lesson sheets (from designed-to-scale.vercel.app)',
  },
  {
    token: '--ink / --ink-2',
    light: '#1d1b18 / #413c36',
    dark: '#efe6d6 / #cfc4b0',
    usage: 'Primary drafting ink for borders, headings, and crisp isometric strokes',
  },
  {
    token: '--green / --green-3',
    light: '#b8d7a6 / #5c9e54',
    dark: '#46613a / #7fc278',
    usage: 'Active nav pills, ALLOW verdicts, verified DEMONSTRATED controls',
  },
  {
    token: '--violet / --violet-3',
    light: '#cdc1e9 / #7c63d0',
    dark: '#4e3d6b / #9d86e4',
    usage: 'Identity Service trust anchors, Honeypot Sink diversions, and signed receipts',
  },
  {
    token: '--orange / --rust',
    light: '#e8834d / #d0683a',
    dark: '#e8834d / #e38257',
    usage: 'Outbound request packets, fail-closed DENY 403 states, and honest limit callouts',
  },
];

export const EXTRACTED_KEYFRAMES: KeyframeSpec[] = [
  {
    name: 'chip-flash',
    trigger: 'HUD metric value updates on step transition or Lab verdict change',
    behavior: 'Flashes metric tile with a warm green highlight pulse over 420 ms',
  },
  {
    name: 'value-in',
    trigger: 'Tab switch, live HUD metric update, or decision change',
    behavior: 'Translates upward 4px with crisp fade-in over 260 ms ease-out',
  },
  {
    name: 'guide-in',
    trigger: 'Right-hand lesson guide step change',
    behavior: 'Smooth 6px vertical entrance over 240 ms ease-out',
  },
  {
    name: 'packet-travel',
    trigger: 'Continuous packet dots along isometric SVG connector paths',
    behavior: 'CSS offset-path travel with clean mid-flight pause/resume support',
  },
];

export const BIVALVE_COMPARISON: BivalveComparisonRow[] = [
  {
    dimension: 'Core Security Question',
    bivalve: '"What is the agent reading?" (probabilistic prompt/content classifiers)',
    aineb: '"Where can the agent go & what effects can it trigger?" (deterministic containment primary; live Meta Llama Prompt Guard 2 86M secondary with fail-safe taint)',
  },
  {
    dimension: 'Gateway, WAF, OPA & MCP',
    bivalve: 'Content inspection filter over prompts/inputs; no MCP pinning or external PDP verification',
    aineb: 'OpenSSL 3.5-verified PQ TLS 1.3 (`X25519MLKEM768`) + Envoy `1.31.0` + Coraza CRS v4 WAF + live OPA `v1.23.2` AuthZEN (`14/14`) + MCP pinning + DLP + `Txn-Token`',
  },
  {
    dimension: 'Network, Kernel & GKE Layer',
    bivalve: 'No Linux kernel or Kubernetes enforcement; vulnerable to direct egress & metadata bypasses',
    aineb: 'Dual-stack eBPF `C5`/`C6` (`21/21` bypasses blocked incl. inbound listeners) + rootless `aineb-run` (`14/14`) + GKE `1.36` Tetragon `1.8.0` (`14/14`, `0` overhead) + `aineb-hostd`',
  },
  {
    dimension: 'Delegation & Identity',
    bivalve: 'Flat session context / bearer tokens',
    aineb: 'Real Google OIDC + SPIRE `1.11` JWT-SVID (`8/8`) + Ed25519 PoP + Biscuit (`DG1–DG20`) + SaaS DPoP tiers + OpenID SSF offboarding',
  },
  {
    dimension: 'Lethal Trifecta & Operations',
    bivalve: '3 coarse verdicts reliant on catching injection text',
    aineb: 'Gateway Taint/IFC + 4-mode risk machine + Canary Honeypot + Watch-Only rollout + signed releases/rollbacks (`21/21`) + 14-screen Console & Grafana telemetry',
  },
  {
    dimension: 'Multi-VM Cloud HA & Proof',
    bivalve: 'Claims input looked clean; no multi-zone HA or mutation proof',
    aineb: '3-zone GCP Raft+FROST (`56/56`, `10 ms` ack), US↔Mumbai WAN (`26/26`), GCP ILB (`4,315 req/s`), cross-zone Redis (`19/19`), `2.4M` fuzz, `380/382` mutants + `reproduce.sh`',
  },
];

export const PRIORITIZED_ROADMAP: RoadmapFeatureRow[] = [
  {
    priority: 'P0-1',
    feature: 'Server-Side Taint / Information-Flow Control (IFC)',
    whyItBeatsBivalve: 'Stops lethal-trifecta exfiltration structurally even when Meta Llama Prompt Guard 2 86M misses 98.7% of subtle indirect text.',
    effort: 'Medium',
    status: 'DEMONSTRATED (Phases 8–22 · AgentDojo 48/60 + PG2 9/9)',
  },
  {
    priority: 'P0-2',
    feature: 'Graduated Risk State Machine (Open → Narrow → Quarantine → Closed)',
    whyItBeatsBivalve: 'Monotonic escalation crossed with Read / WriteReversible / WriteIrreversible / Money; only Narrow auto-decays (300s).',
    effort: 'Low',
    status: 'DEMONSTRATED (Phases 8–22 + Watch-Only & 14-Screen Console)',
  },
  {
    priority: 'P0-3',
    feature: 'Attenuable Capability Tokens (Biscuit) Bound to Identity',
    whyItBeatsBivalve: 'Replaces flat tokens with offline-attenuable tokens so parent agents hand child sub-agents strictly narrower rights.',
    effort: 'Medium',
    status: 'DEMONSTRATED (Phase 14–22 · DG1–DG20 + Google/SPIRE 8/8)',
  },
  {
    priority: 'P0-4',
    feature: 'Dual-Signed Action Receipts + Merkle Log & Bounded Telemetry',
    whyItBeatsBivalve: 'Proves what was authorized (action + delegation + taint/mode) with 2-of-3 witnesses, bounded memory (`5200aca`), and Grafana metrics.',
    effort: 'Medium',
    status: 'DEMONSTRATED (Phases 14–21 · Grafana 17/17 · SIEM OCSF export Ph28; Rekor v2 open)',
  },
  {
    priority: 'P1-5',
    feature: 'Cedar Policy Engine + Live OPA v1.23.2 AuthZEN PDP',
    whyItBeatsBivalve: 'Formally analyzable policies + live external OPA AuthZEN evaluation (`~3.5 ms`, `0.02 s` reload, fail-closed on outage).',
    effort: 'Medium',
    status: 'DEMONSTRATED (Phase 14 + Phase 22 live OPA 14/14)',
  },
  {
    priority: 'P1-6',
    feature: 'MCP Manifest Pinning (Tool Rug-Pull Defense) + DLP + Signed Releases',
    whyItBeatsBivalve: 'Cryptographically pins MCP tool schemas, scans outbound payloads, and rolls back signed policy releases in one click.',
    effort: 'Low–Med',
    status: 'DEMONSTRATED (Phases 14 & 20 · 111+54 + 21/21 releases)',
  },
  {
    priority: 'P1-7',
    feature: 'WebAuthn "Sign What You See" Human Approvals',
    whyItBeatsBivalve: 'Passkey (WebAuthn) approval bound to the exact action hash, session, taint epoch and approver, single use.',
    effort: 'Medium',
    status: 'DEMONSTRATED (Ph27 passkeys 44/44; gateway approvers only, no physical-key test)',
  },
  {
    priority: 'P1-8',
    feature: 'Canary Tokens + Honeypot Quarantine Sink',
    whyItBeatsBivalve: 'Near-zero false positives; traps exfiltrators with fake 200 OK while protecting real upstreams.',
    effort: 'Low–Med',
    status: 'DEMONSTRATED (Phases 8–19 · 24/24 core checks)',
  },
  {
    priority: 'P2-9',
    feature: 'Attested Agent Identity (TEE + Prompt/Tool Measurement)',
    whyItBeatsBivalve: 'Hardware-attested workload + manifest measurement defeats rooted-host PoP key theft and agent drift.',
    effort: 'High',
    status: 'Open / Horizon (SPIRE 1.11.0 SVID done in Ph13; TEE next)',
  },
  {
    priority: 'P2-10',
    feature: 'Post-Quantum Hybrid (X25519MLKEM768 TLS + ML-DSA-65 Receipts)',
    whyItBeatsBivalve: 'Protects sessions and long-lived audit chains against harvest-now, decrypt/forge-later adversaries.',
    effort: 'Medium',
    status: 'DEMONSTRATED (Ph12 27/27 + Ph22 OpenSSL 3.5.10 18/18 + ML-DSA-65)',
  },
  {
    priority: 'P2-11',
    feature: 'Privacy-Preserving Threat Sharing (OPRF/PSI + k-of-n)',
    whyItBeatsBivalve: 'Cross-tenant indicator sharing without blockchain tokens and resistant to threat-feed poisoning.',
    effort: 'High',
    status: 'Horizon',
  },
  {
    priority: 'P2-12',
    feature: 'SD-JWT / BBS+ Selective Disclosure for Delegations',
    whyItBeatsBivalve: 'Human delegators reveal only the minimum claims required per tool invocation.',
    effort: 'High',
    status: 'Horizon',
  },
];

export const V2_MILESTONES: V2MilestoneRow[] = [
  {
    id: 'M1',
    scope: '`projects` module (`projects.rs`) + `aineb-projects` Rust service (`projects_svc.rs`, `/v1/projects`, hash-chained `projects.log`, `aineb_pk_` keys)',
    doneWhen: 'Tests 1–5, 16, and 18–21 pass (`48/48` verified in `results/v2_projects_results.json`, commit `9c2219f5`).',
    status: 'DONE',
  },
  {
    id: 'M2',
    scope: 'Gateway isolation: `(project, prefix)` table, per-route upstreams, connect-time SSRF/DNS-rebinding check, company baseline, scoped approvers/blocks/rate limits, project release key, hidden member bodies',
    doneWhen: 'Done: `results/v2_gateway_projects_results.json` 34/34 (isolation, approvers, blocks, upstreams) and `results/v2_projects_push_results.json` 19/19 (signed bundle push, member views without bodies).',
    status: 'DONE',
  },
  {
    id: 'M3',
    scope: 'Audit per-project hash chains + signed checkpoints anchored into a company chain (versioned record encoding)',
    doneWhen: 'Done: `results/v2_project_logs_results.json` 13/13 (one log per project in its own files, verified across restarts).',
    status: 'DONE',
  },
  {
    id: 'M4',
    scope: 'Identity service (`aineb-idsvc`) project-scoped grants + OAuth/DPoP platform agent project mapping',
    doneWhen: 'Done: `results/v2_project_grants_results.json` 18/18 (passes only inside a person’s projects) and `results/v2_platform_projects_results.json` 8/8 (platform agents in a project).',
    status: 'DONE',
  },
  {
    id: 'M5',
    scope: '9 project-scoped Console screens (`#/p/finance/live` switcher, Projects & Requests, Routes + Diff Risk, People, Keys, Baseline)',
    doneWhen: 'Done (commit `25808a1`): the console’s Projects screens, behind `CONSOLE_PROJECTS`; the repo says they were tested separately in a browser.',
    status: 'DONE',
  },
  {
    id: 'M6',
    scope: 'Zero-disruption upgrade path (`gateway.json` -> project `default`) + production cross-project canary attack round',
    doneWhen: 'Done: `results/v2_upgrade_results.json` 7/7 (upgrading a v1 deployment, and the cross-project attack round).',
    status: 'DONE',
  },
  {
    id: 'M7',
    scope: 'Google Cloud lab: `finance` + `support` across two gateways, fault soak, and live cross-project attack runner',
    doneWhen: 'Done: `results/v2_projects_lab_results.json` 54/54 on separate Google Cloud VMs (1,097 s, 7,972 cross-project attempts all 404); branch `v2` merged into `main` by PR #30 on 12 December.',
    status: 'DONE',
  },
];

export const V2_OPEN_QUESTIONS: V2OpenQuestion[] = [
  {
    number: 'Q1',
    topic: 'Naming',
    question: 'Call the isolation unit "project" or "workspace"?',
    currentDefault: 'project',
  },
  {
    number: 'Q2',
    topic: 'Agent ID Convention',
    question: 'Require `spiffe://<company>/agent/<project>/…` or let each project pick any non-overlapping prefix?',
    currentDefault: 'Optional `agent_prefix_root` enforced in M1',
  },
  {
    number: 'Q3',
    topic: 'Admin Limit',
    question: 'Keep 2 project admins as a fixed limit, or a company setting with 2 as the default?',
    currentDefault: 'Configurable `max_admins` 1..=5, default 2',
  },
  {
    number: 'Q4',
    topic: 'Owner as Project Admin',
    question: 'May the project owner also hold one of the project admin slots?',
    currentDefault: 'Yes (owner can also be a project admin)',
  },
  {
    number: 'Q5',
    topic: 'Shared Routes',
    question: 'Include company-published shared routes in v2, or defer to a follow-up?',
    currentDefault: 'Opt-in loosening change per project',
  },
  {
    number: 'Q6',
    topic: 'Explicit `project` Token Claim',
    question: 'Plan a new token version with an explicit `project` claim now, or keep prefix mapping until customers need more?',
    currentDefault: 'Phase 1 uses zero token change (`agent_prefix`)',
  },
];

export function generateBlueprintMarkdown(): string {
  const evidenceLines = VERIFIED_EVIDENCE_SUITES.map(
    (s) =>
      `| ${s.phase} | \`${s.artifact}\` | **${s.evidenceClass}** | ${s.verifiedNumbers} | ${s.caveat} |`
  ).join('\n');

  const impLines = IMP_VERDICTS.map(
    (i) => `| ${i.id} | ${i.claim} | **${i.verdict}** | ${i.evidence} |`
  ).join('\n');

  const rulesLines = HONESTY_RULES.map(
    (r) => `${r.number}. **${r.title}** — ${r.detail}`
  ).join('\n');

  const notProvenLines = NOT_PROVEN_ITEMS.map(
    (n) => `- **${n.id} (${n.area})**: ${n.gap} *Next*: ${n.nextStep}`
  ).join('\n');

  const roadmapLines = PRIORITIZED_ROADMAP.map(
    (r) =>
      `| ${r.priority} | ${r.feature} | ${r.whyItBeatsBivalve} | ${r.effort} | ${r.status} |`
  ).join('\n');

  const v2MilestoneLines = V2_MILESTONES.map(
    (m) => `| ${m.id} | **${m.status}** | ${m.scope} | ${m.doneWhen} |`
  ).join('\n');

  return `# Costorah AINEB — Engineering Evidence & Architecture Spec (Phases 1–22 + Costorah v2 Projects M1)

> **Core Thesis**: Bivalve asks *"what is the agent reading?"* (probabilistic detection). Costorah AINEB enforces *"where can the agent go and what effects can it trigger?"* — proven across Phases 1–22 on separate GCP multi-zone VMs (\`4,315 req/s\` ILB, \`56/56\` Raft+FROST, \`26/26\` US↔Mumbai WAN), dual-stack Kernel \`C6\` + GKE Tetragon \`1.8.0\`, OpenSSL \`3.5.10\` PQ interop, live Google OIDC + SPIRE, OPA \`v1.23.2\` AuthZEN, Envoy \`1.31.0\`, Meta Llama Prompt Guard 2, Cloudflare-Tunnel & phone-hardened 14-screen Console (\`PR #24–28\`), and **Costorah v2: Projects** (\`aineb-projects\` M1 built on branch \`v2\`, \`48/48\` tests).

## 1. Evidence-Based Improvement Plan (IMP-01 to IMP-06)

| ID | Original Plan Claim | Verdict | Measured Evidence |
|---|---|---|---|
${impLines}

### Three Rules to Keep It Honest
${rulesLines}

## 2. Verified Evidence Matrix (Phases 7–22 + v2 M1)

| Phase | Artifact | Evidence Class | Verified Measurements | Caveat |
|---|---|---|---|---|
${evidenceLines}

## 3. Costorah v2: Projects Milestones (Branch \`v2\` · 22 Isolation Tests)

| Milestone | Status | Scope | Done When |
|---|---|---|---|
${v2MilestoneLines}

## 4. What Is Still Open / Remaining Items (After Phase 22 & v2 M1)

${notProvenLines}

## 5. Prioritized Roadmap Beyond Bivalve (P0 / P1 / P2)

| Priority | Feature | Why It Beats Bivalve | Effort | Status |
|---|---|---|---|---|
${roadmapLines}

## 6. Reproducible Verification Commands
- \`bash research/evidence/reproduce.sh\` — runs Phases 7–17 core suites and verifies \`SHA256SUMS\`.
- \`bash research/evidence/reproduce.sh --multihost\` — runs Phase 17 7-host Linux \`br0\` netns lab (\`14/14\`, 300 s soak).
- \`bash research/evidence/reproduce.sh --mutants\` — runs \`376/378\` mutation sweep (\`380/382\` with \`4/4\` kernel IPv6).
- \`cargo test --lib projects:: && cargo test --test v2_projects\` (on branch \`v2\`) — runs Costorah v2 M1 suite (\`48/48\` PASS).
- \`cd aineb/deploy/compose && ./trial.sh up\` — launches local Docker Compose stack + phone-ready 14-screen Console, \`aineb-hostd\`, \`aineb-attack\`, and Grafana telemetry.
`;
}
