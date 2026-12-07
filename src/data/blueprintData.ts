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

export const VERIFIED_EVIDENCE_SUITES: EvidenceSuiteRow[] = [
  {
    phase: 'Phase 11',
    artifact: 'phase11_redis_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Cross-replica replay protection on real Redis 7 (`phase11/nonce_redis.rs`) with `run_id` restart blackout',
    verifiedNumbers: '19 / 19 checks pass (`R1`–`R10`): cross-replica replay blocked (`401`), 16-thr × 2-rep = 1 served, down/READONLY (`R10`/`N1`) -> `503`, restart `run_id` triggers `11 s` blackout, loopback `p50 2.12 ms` vs `2.15 ms` memory; 7/7 mutants killed',
    caveat: 'Single Redis 7 loopback instance (password only, no TLS to Redis, cluster failover untested); replicas ran in one process on 1-vCPU VM.',
  },
  {
    phase: 'Phase 11',
    artifact: 'phase11_tls_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Gateway TLS 1.3 termination (`rustls 0.23` / `ring`), optional mTLS CA admission, revocation over TLS & admin loopback guard',
    verifiedNumbers: '17 / 17 checks pass (`TL1`–`TL13`): plain HTTP / garbage / TLS 1.2 refused, slow handshake cut @ `1.41 s`, live revoke cuts open TLS (`172 µs`), mTLS CA enforced, non-loopback admin blocked, `p50 2.40 ms` vs `2.17 ms` plain; 6/6 mutants killed',
    caveat: '`ring` lacks post-quantum key exchange (needs `aws-lc-rs`); mTLS is admission control only (cert not bound to token agent ID); no cert hot-reload.',
  },
  {
    phase: 'Phase 10',
    artifact: 'phase10_gateway_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Compiled Rust HTTP gateway (`aineb-gateway` / `server.rs`) over real loopback TCP',
    verifiedNumbers: '101 / 101 checks pass (16 auth, 30 http incl. 22 smuggling/traversal/slowloris attacks, 17 revocation, 24 prompt-injection story, 14 limits incl. 160-req concurrent soak = 0 allowed)',
    caveat: 'Single 1-vCPU VM over loopback; HTTP/1.1 client-side & HTTP/1.0 upstream; TLS & Redis added in Phase 11.',
  },
  {
    phase: 'Phase 10',
    artifact: 'phase10_binaries_smoke.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Live multi-process smoke test (`aineb-ra` + `aineb-gateway` + `aineb-tool` + Python upstream)',
    verifiedNumbers: '16 / 16 checks pass including mid-flight `aineb-ra` restart (epoch 1 -> 2), revoked socket drop, and persisted disk audit log (8 hash-chained records + checkpoints)',
    caveat: 'File-based key custody (`secrets_dir`); `aineb-tool mint` stands in for a real Identity Service.',
  },
  {
    phase: 'Phase 7',
    artifact: 'phase7_security_matrix.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Identity-Service Ed25519 postcard tokens + agent PoP (Rust 1.75)',
    verifiedNumbers: '24 attacks (61 subcases) -> 0 unexpected ALLOW, 0 wrong Deny reasons; T14 legacy ALLOW closed',
    caveat: 'Keys read from local files; production HSM/TPM custody & real IdP still open.',
  },
  {
    phase: 'Phase 7b',
    artifact: 'phase7_replay_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Gateway-group PoP binding (`aineb-pop-v2\\0`) + atomic fail-closed nonce store',
    verifiedNumbers: '5 checks (22 subcases) -> 0 unexpected ALLOW; 16-thread x 2-replica x 20-round race = 1 ALLOW + 15 replays; 6/6 mutations killed',
    caveat: 'Shared atomic `SET NX EX` store is verified at library level, not yet wired into `server.rs`.',
  },
  {
    phase: 'Phase 8/10',
    artifact: 'phase7_revocation_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: '3-axis push revocation + durable `aineb-ra` log + 300 ms stale-fence over real loopback TCP',
    verifiedNumbers: '8 gateways, 6,000 victim sockets closed (5.3 ms p50, 10.1 ms p95, 11.8 ms p99, 12.9 ms max); 200 bystanders untouched; fence @ 300.6 ms; heal 99.6 ms; 18/18 revoke+RA mutants killed',
    caveat: 'Single-host loopback and single `aineb-ra` instance (no WAN jitter or HA RA failover yet).',
  },
  {
    phase: 'Phase 8',
    artifact: 'phase7_kernel_cutoff_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Linux 6.18.44 cgroup_skb/egress map flip + SOCK_DESTROY (`ss -K`)',
    verifiedNumbers: '30 open connections: 3 pkts leaked within 0.17 ms; 30/30 closed in 2.6 ms p50 (3.8 ms max); 10,901/10,901 bystander pkts clean',
    caveat: 'Python + hand-assembled BPF lab rig (1 vCPU); needs Rust `aya` daemon + direct netlink.',
  },
  {
    phase: 'Phase 8',
    artifact: 'phase8_extras_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Server-side Taint/IFC, 4-mode Risk State Machine, Approvals, Canaries/Honeypot, KMS Audit Log',
    verifiedNumbers: '69 / 69 checks pass (12 taint, 12 approval, 17 canary, 7 honeypot, 11 audit, 10 e2e); 23/23 mutations killed',
    caveat: 'Canaries miss split/reversed/spaced/encrypted exfil (CA11–CA13); post-checkpoint audit tail unprotected (AU9).',
  },
  {
    phase: 'Phase 9',
    artifact: 'phase9_bypass_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Linux 6.18.44 eBPF cgroup bypass closure across 5 policy designs (C0 -> C4)',
    verifiedNumbers: '13/13 BPF programs verified; bypasses cut 9 -> 8 -> 5 -> 4 -> 2 root-only (AF_PACKET, AF_NETLINK); 0 bypasses unprivileged; 16/16 IPv6 logic tests (4/4 mutants killed)',
    caveat: 'VM had `ipv6.disable=1` (IPv6 tested via `BPF_PROG_TEST_RUN`, not live wire sockets).',
  },
  {
    phase: 'Phase 9',
    artifact: 'phase9_map_memory_results.json',
    evidenceClass: 'DEMONSTRATED',
    scope: 'Linux 6.18.44 BPF hash map memlock & lookup latency audit (IMP-06 fact-check)',
    verifiedNumbers: '64K prealloc = 6 MB (-94% vs 1M), 72–117 ns (82 ns net); 1M empty 96 -> 16 MB; 1M full noprealloc = 104 MB & ~2x slower insert; 16.7M prealloc = 1,536 MB (no OOM)',
    caveat: 'Measured on 4 GB 1-vCPU VM with 16 B key / 16 B value; 1.73 us claim not reproduced.',
  },
  {
    phase: 'Cross-Phase',
    artifact: 'phase11/mutation_testing.json',
    evidenceClass: 'DEMONSTRATED',
    scope: '112 deliberate security breakages across 8 subsystems (gateway, Redis, TLS/admin, RA persistence, IPv6, Phase 8, revocation, token/replay)',
    verifiedNumbers: '111 / 112 KILLED (35/35 server, 7/7 Redis `N1`–`N7`, 6/6 TLS/admin `T1`–`T6`, 6/6 RA rollback `Q6`, 4/4 IPv6, 23/23 Phase 8, 12/12 revocation, 18/19 token+replay); sole survivor harmless duplicate',
    caveat: 'Mutation sweeps run on single-host lab binaries; PQ TLS (`aws-lc-rs`), HA RA, Redis HA/TLS, and multi-host lab remain open.',
  },
  {
    phase: 'Production',
    artifact: 'PQ TLS + mTLS Bind + HA RA + Multi-Host + AgentDojo',
    evidenceClass: 'UNTESTED',
    scope: 'Post-quantum `aws-lc-rs`, mTLS-to-identity binding, HA `aineb-ra`, Redis failover/TLS, live IPv6 wire test, multi-host WAN soak, and AgentDojo ASR/FPR/p99',
    verifiedNumbers: 'Not yet benchmarked in production topology',
    caveat: 'Explicitly tracked as UNTESTED until PQ TLS / HA / multi-host / live IPv6 / AgentDojo runs produce committed result files.',
  },
];

export const IMP_VERDICTS: ImpVerdictRow[] = [
  {
    id: 'IMP-01',
    claim: 'Envoy stale route cache; set clear_route_cache in HttpConnectionManager',
    verdict: 'Mitigated by design',
    verdictTone: 'positive',
    evidence: 'clear_route_cache belongs on ext_authz, not HCM. In Phase 10 aineb-gateway, routing runs after auth against a default-deny table (unknown prefix -> 404). Keep the Envoy rule only if Envoy stays in front (Envoy itself was not in the lab).',
  },
  {
    id: 'IMP-02',
    claim: 'File-based route discovery delays revocation; use atomic rename',
    verdict: 'Replaced (5.3 ms p50)',
    verdictTone: 'positive',
    evidence: 'Replaced with a signed push channel from durable aineb-ra. 6,000 open connections closed in 5.3 ms p50 (10.1 ms p95, 11.8 ms p99, 12.9 ms max), 300.6 ms fence, 99.6 ms heal catch-up, 18/18 revoke+RA mutants killed.',
  },
  {
    id: 'IMP-03',
    claim: 'envoy.string filter state not hashable; upstream pools shared across identities',
    verdict: 'Not applicable by design',
    verdictTone: 'positive',
    evidence: 'Phase 10 aineb-gateway binds exactly one authenticated identity per TCP connection (test G9 returns 403 and drops socket on switch) and opens a fresh upstream connection per request.',
  },
  {
    id: 'IMP-04',
    claim: 'Agent-held keys let an agent claim any human (T14)',
    verdict: 'Done & tested (custody open)',
    verdictTone: 'positive',
    evidence: 'Identity-Service Ed25519 tokens + gateway-bound PoP pass 24 attacks / 61 subcases with 0 unexpected allows. Real IdP service and HSM/TPM key custody remain open.',
  },
  {
    id: 'IMP-05',
    claim: 'Cannot attribute encrypted traffic at layer 4',
    verdict: 'Accepted, solved at L7',
    verdictTone: 'neutral',
    evidence: 'Accepted as a fundamental L4 reality. Solved at L7 via verified identity + signed hash-chained audit log, paired with Phase 9 C4 kernel confinement (2/17 root-only bypasses, 0 unprivileged).',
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
    title: 'No PASS without a result file',
    detail: 'Every claim must point to a committed JSON result file and a reproducible command that regenerates it.',
  },
  {
    number: '02',
    title: 'Every defense gets a deliberate-break test',
    detail: 'A security test that cannot fail when its check is deleted does not count — verified via 111/112 mutation testing across 8 groups.',
  },
  {
    number: '03',
    title: 'Known gaps stay visible until closed',
    detail: 'Phase 11 closed TLS 1.3 and shared Redis 7; remaining gaps (PQ TLS, mTLS identity bind, HA RA, Redis HA/TLS, multi-host, live IPv6) stay listed until proven.',
  },
];

export const NOT_PROVEN_ITEMS: NotProvenItem[] = [
  {
    id: 'NP-01',
    area: 'Post-Quantum TLS, mTLS Identity Binding & Cert Hot-Reload',
    gap: 'Phase 11 added TLS 1.3 + optional mTLS (17/17 pass), but `ring` has no post-quantum key exchange, mTLS only gates connection admission (not bound to the token agent identity), and cert rotation requires a restart.',
    nextStep: 'Switch rustls crypto backend to `aws-lc-rs` (`X25519MLKEM768`), bind client cert SAN/key to token agent ID, and add SIGHUP/hot cert reload.',
  },
  {
    id: 'NP-02',
    area: 'Redis HA Failover & TLS to Redis',
    gap: 'Phase 11 wired real Redis 7 shared replay protection (19/19 pass), but tested a single loopback instance with password-only auth (no TLS to Redis, no cluster/Sentinel failover).',
    nextStep: 'Add TLS transport to Redis and verify Sentinel/Cluster failover plus restart blackout behavior across separate hosts.',
  },
  {
    id: 'NP-03',
    area: 'High-Availability `aineb-ra`',
    gap: '`aineb-ra` persists its epoch log across restarts (16/16 smoke pass), but runs as a single instance with no HA failover.',
    nextStep: 'Add replicated consensus / active-standby RA failover with monotonic epoch fencing across nodes.',
  },
  {
    id: 'NP-04',
    area: 'HSM/TPM Key Custody & Real IdP',
    gap: 'Keys are currently read from local files (`secrets_dir`), and `aineb-tool mint` is a CLI stand-in rather than a production Identity Service.',
    nextStep: 'Back signing keys with HSM/KMS and hardware TPM/TEE workload attestation (P2-9).',
  },
  {
    id: 'NP-05',
    area: 'Multi-Host WAN Latency & Long Soak',
    gap: 'All Phase 10–11 gateway (101/101), Redis (19/19), TLS (17/17), and revocation (5.3 ms p50) benchmarks ran on one 1-vCPU Linux 6.18 VM over loopback (replicas were 2 instances in one process).',
    nextStep: 'Run multi-host replicas with real network delay, NTP clock-skew tests, and multi-hour soak benchmarks.',
  },
  {
    id: 'NP-06',
    area: 'Live IPv6 Wire Sockets',
    gap: 'The Linux 6.18 test VM had `ipv6.disable=1`, so IPv6 / IPv4-mapped / UDP6 logic was verified inside the kernel via `BPF_PROG_TEST_RUN` only (4/4 mutants killed).',
    nextStep: 'Re-run `bypass_rig.py` on an IPv6-enabled Linux 6.x host to confirm live wire blocking.',
  },
  {
    id: 'NP-07',
    area: 'Envoy Lab Verification',
    gap: 'Envoy was not available in the lab VM, so Envoy `ext_authz` (`clear_route_cache`, `failure_mode_allow: false`) and `ext_proc` configs remain untested live.',
    nextStep: 'Test Envoy integration directly if Envoy is kept in front of `aineb-gateway`.',
  },
  {
    id: 'NP-08',
    area: 'Kernel C -> Rust `aya` Port & Known Caveats',
    gap: 'Phase 9 kernel policy is still C + Python rig (not yet Rust `aya`); canaries miss split/encrypted exfil (CA11–CA13), and post-checkpoint audit tail remains open (AU9).',
    nextStep: 'Port C4 hooks + direct netlink `SOCK_DESTROY` to Rust `aya`, anchor Merkle checkpoints externally, and run AgentDojo.',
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
    usage: 'Identity Service trust anchors, Honeypot Sink diversions, and KMS receipts',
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
    aineb: '"Where can the agent go & what effects can it trigger?" (deterministic containment first, detection second)',
  },
  {
    dimension: 'Envoy Interception Hook',
    bivalve: 'Content inspection filter over prompts/inputs',
    aineb: '`ext_authz` (request-time Ed25519/PoP, `failure_mode_allow: false`) + `ext_proc` (MCP tool response tainting) + default `403` route',
  },
  {
    dimension: 'Network & Kernel Layer',
    bivalve: 'No Linux kernel socket enforcement; vulnerable to direct egress bypasses',
    aineb: 'Linux 6.18 eBPF task-aware cgroup-root policy (`C4`) blocking UDP/QUIC/IPv6/inherited FDs + 2.6 ms `SOCK_DESTROY` cutoff',
  },
  {
    dimension: 'Delegation & Identity',
    bivalve: 'Flat session context / bearer tokens',
    aineb: 'Identity-Service-signed Ed25519 `postcard` claims (`human`, classes, `cnf`) + gateway-bound per-request PoP + atomic 11 s nonce store',
  },
  {
    dimension: 'Lethal Trifecta & Risk',
    bivalve: '3 coarse verdicts reliant on catching the injection text',
    aineb: 'Server-side SPIFFE-keyed Taint/IFC + 4-mode monotonic risk machine (`Open -> Narrow -> Quarantine -> Closed`) x 4 effect classes',
  },
  {
    dimension: 'Audit & Evidence',
    bivalve: 'Claims input looked clean; no delegation-bound receipts',
    aineb: 'Compiled Phase 10–11 `aineb-gateway` (TLS 1.3 + Redis 7) + dedicated KMS/HSM Ed25519 hash-chained receipts + per-tenant HMAC + 111/112 mutation testing + explicit Not-Proven list',
  },
];

export const PRIORITIZED_ROADMAP: RoadmapFeatureRow[] = [
  {
    priority: 'P0-1',
    feature: 'Server-Side Taint / Information-Flow Control (IFC)',
    whyItBeatsBivalve: 'Stops lethal-trifecta exfiltration structurally without needing to detect the prompt injection text at all (CaMeL model).',
    effort: 'Medium',
    status: 'DEMONSTRATED (Phase 8 crate · 12/12 checks)',
  },
  {
    priority: 'P0-2',
    feature: 'Graduated Risk State Machine (Open → Narrow → Quarantine → Closed)',
    whyItBeatsBivalve: 'Monotonic escalation crossed with Read / WriteReversible / WriteIrreversible / Money; only Narrow auto-decays (300s).',
    effort: 'Low',
    status: 'DEMONSTRATED (Phase 8 crate)',
  },
  {
    priority: 'P0-3',
    feature: 'Attenuable Capability Tokens (Biscuit) Bound to Identity',
    whyItBeatsBivalve: 'Replaces flat tokens with Datalog-checked offline-attenuable tokens so parent agents hand child agents strictly narrower rights.',
    effort: 'Medium',
    status: 'Planned (builds on Phase 7 Ed25519 PoP)',
  },
  {
    priority: 'P0-4',
    feature: 'KMS Action Receipts + Transparency Log (Rekor Model)',
    whyItBeatsBivalve: 'Proves what was authorized (action + delegation + taint/mode) using a dedicated KMS key and per-tenant keyed HMAC.',
    effort: 'Medium',
    status: 'DEMONSTRATED (11/11 checks; external Rekor anchor next)',
  },
  {
    priority: 'P1-5',
    feature: 'Cedar Policy Engine + Argument-Level Firewall',
    whyItBeatsBivalve: 'Formally analyzable authorization policies validating structured MCP tool arguments before execution.',
    effort: 'Medium',
    status: 'Next (Unified Gateway)',
  },
  {
    priority: 'P1-6',
    feature: 'MCP Manifest Pinning (Tool Rug-Pull Defense)',
    whyItBeatsBivalve: 'Cryptographically pins MCP tool schemas & descriptions; Bivalve has no tool-definition integrity defense.',
    effort: 'Low–Med',
    status: 'Next (Unified Gateway)',
  },
  {
    priority: 'P1-7',
    feature: 'WebAuthn "Sign What You See" Human Approvals',
    whyItBeatsBivalve: 'Hardware-backed human approval bound to the exact action hash, session, and taint epoch.',
    effort: 'Medium',
    status: 'Core approval engine DEMONSTRATED (12/12); WebAuthn UI next',
  },
  {
    priority: 'P1-8',
    feature: 'Canary Tokens + Honeypot Quarantine Sink',
    whyItBeatsBivalve: 'Near-zero false positives; traps exfiltrators with fake 200 OK while protecting real upstreams.',
    effort: 'Low–Med',
    status: 'DEMONSTRATED (24/24 Phase 8 checks)',
  },
  {
    priority: 'P2-9',
    feature: 'Attested Agent Identity (TEE + Prompt/Tool Measurement)',
    whyItBeatsBivalve: 'Hardware-attested workload + manifest measurement defeats rooted-host PoP key theft and agent drift.',
    effort: 'High',
    status: 'Horizon',
  },
  {
    priority: 'P2-10',
    feature: 'Post-Quantum Hybrid (ML-KEM TLS + ML-DSA Receipts)',
    whyItBeatsBivalve: 'Keeps long-lived audit receipt chains unforgeable against harvest-now, forge-later adversaries.',
    effort: 'Medium',
    status: 'Horizon',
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

  return `# Costorah AINEB — Engineering Evidence & Architecture Spec (Phases 7–11)

> **Core Thesis**: Bivalve asks *"what is the agent reading?"* (probabilistic detection). Costorah AINEB enforces *"where can the agent go and what effects can it trigger?"* (deterministic L7 + L4 containment first, detection second).

## 1. Evidence-Based Improvement Plan (IMP-01 to IMP-06)

| ID | Original Plan Claim | Verdict | Measured Lab Evidence |
|---|---|---|---|
${impLines}

### Three Rules to Keep It Honest
${rulesLines}

## 2. Verified Evidence Matrix (Phases 7, 7b, 8, 9, 10 & 11)

| Phase | Artifact | Evidence Class | Verified Measurements | Caveat |
|---|---|---|---|---|
${evidenceLines}

## 3. What Is Still Open / NOT Proven (Read Before Trusting Any Number)

${notProvenLines}

## 4. Prioritized Roadmap Beyond Bivalve (P0 / P1 / P2)

| Priority | Feature | Why It Beats Bivalve | Effort | Status |
|---|---|---|---|---|
${roadmapLines}

## 5. Threat Model & Evaluation Plan
- **Threats Covered**: TLS 1.2 / plain HTTP downgrade & slow handshakes (17/17 checks), cross-replica replay & Redis restart/read-only failure (19/19 checks), HTTP smuggling/traversal/slowloris (22 attacks), G9 connection identity swap, durable RA epoch rollback (Q6), delegation swap (T14), cross-gateway PoP replay (T16), UDP/QUIC/IPv6/inherited-FD kernel bypass (C4), confused deputy / lethal trifecta, encoded canary exfiltration, threat-feed poisoning (P2-11), tool rug-pulls (P1-6).
- **Target Metrics**: Attack Success Rate (ASR), False-Positive Rate (FPR), and p99 gateway latency evaluated on **AgentDojo**.
`;
}
