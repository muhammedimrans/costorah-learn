export interface CheatsheetCard {
  id: string;
  category:
    | 'v2 Projects (M1)'
    | 'Phase 20–22 Cloud & Integrations'
    | 'Phase 12–19 Platform'
    | 'Phase 10–11 Gateway'
    | 'Token & PoP'
    | 'eBPF Kernel'
    | 'Taint & Risk'
    | 'Receipts & Envoy';
  title: string;
  summary: string;
  code?: string;
  formula?: string;
  bullets?: Array<{ label: string; detail: string }>;
}

export const CHEATSHEET_CARDS: CheatsheetCard[] = [
  {
    id: 'v2-aineb-projects-m1-service',
    category: 'v2 Projects (M1)',
    title: 'Costorah v2 M1: `aineb-projects` Service Config & `/v1/projects` API (`48/48` Pass)',
    summary:
      'Built on branch `v2` (`9c2219f5`, `aineb/docs/projects-service.md`): serves `/v1/projects` over a SHA-256 hash-chained `projects.log` with `404` non-member concealment and project API keys.',
    code: `# Run M1 projects service (loopback/private network behind Console BFF):
cargo build --release --bin aineb-projects
aineb-projects /etc/aineb/projects.json

{
  "listen": "127.0.0.1:7300",
  "state_dir": "/var/lib/aineb-projects",
  "console_token_file": "/etc/aineb/secrets/projects_console_token.txt", // >= 32 chars
  "company_admins": ["security-lead@acme.com"],
  "max_admins": 2,                           // configurable 1..=5
  "agent_prefix_root": "spiffe://acme/agent/",
  "baseline": {
    "allow_private_upstreams": ["10.20.0.0/24"],
    "allow_internal_hosts": ["ledger.internal"]
  }
}`,
    bullets: [
      {
        label: 'Two Callers Only (`404` for Outsiders)',
        detail: 'People authenticate via Console BFF (`Authorization: Bearer <console_token>` + `x-aineb-actor` + `x-aineb-groups`; missing token → `401`). Automation uses `aineb_pk_<id>_<secret>` (SHA-256 stored, `read`/`propose` only, ≤90 days; approve/members/keys → `403`).',
      },
      {
        label: 'Tamper-Stop Event Log & `48/48` M1 Tests (`results/v2_projects_results.json`)',
        detail: 'Replays & verifies `<state_dir>/projects.log` on start (any edit/cut/reorder stops startup). Covers design tests 1–5, 16, 18–21, stale change detection, rollback, upstreams & keys.',
      },
    ],
  },
  {
    id: 'v2-roles-diff-risk-baseline',
    category: 'v2 Projects (M1)',
    title: 'Costorah v2: 5 Roles, Computed Diff Risk (`route_risk` / `can_apply`) & Baseline',
    summary:
      'Separates rule-writing from action-approving, computes risk strictly from the route diff (never author text), and enforces company baseline floors ("stricter wins").',
    code: `// Computed from diff (aineb/src/projects.rs):
// Tightens -> close route | Allow->NeedsApproval->Deny | WAF monitor->enforce | lower rate
//            (any ProjectAdmin applies immediately)
// Loosens  -> open route | weaken rule/WAF | raise rate | add method | untrusted off
//            (2nd ProjectAdmin or CompanyAdmin, NEVER author -> watch-only -> enforce)
// High     -> money | write_irreversible | new/changed/private upstream | member bodies ON
//            (CompanyAdmin ONLY, NEVER author -> watch-only -> signed project release)

// Company baseline floor (projects can tighten, never loosen):
// money/irreversible after outside content >= NeedsApproval | max TTL 300s | fail-closed`,
    bullets: [
      {
        label: '5 Roles & Strict Separation',
        detail: '`CompanyAdmin` (approves projects & High risk, sets baseline), `Owner` (manages people, ≤`max_admins`), `ProjectAdmin` (1–2, edits routes), `Approver` (own Ed25519 key scoped to 1 project), `Member` (read-only, bodies hidden by default).',
      },
      {
        label: 'Lifecycle & Archiving',
        detail: '`Requested -> Active (0 routes, closed) -> Archived` (stops all project agents at once, preserves audit chain, reserves name & prefix forever).',
      },
    ],
  },
  {
    id: 'v2-gateway-isolation-22-tests',
    category: 'v2 Projects (M1)',
    title: 'Costorah v2: Gateway Isolation, Connect-Time SSRF & 22 Merge Tests (`M1–M7`)',
    summary:
      'Gateways enforce isolation independently of control-plane bugs; branch `v2` merges to `main` only after all 22 `finance`-vs-`support` tests pass on the GCP lab.',
    formula: 'agent_prefix -> (project, prefix) table -> connect-time SSRF guard -> stricter baseline -> per-project audit chain',
    code: `# Gateway-enforced v2 invariants (zero token format change in Phase 1):
# 1. Unmatched agent SPIFFE ID -> 403 NoProject; non-overlapping prefixes (incl. /, case, %enc)
# 2. Dual /pay routes: finance -> finance upstream, support -> support upstream
# 3. Connect-time SSRF/DNS rebinding guard: blocks RFC 1918, 127/8, 169.254.169.254, ::1,
#    fc00::/7, fe80::/10, IPv4-mapped/compatible/NAT64 IPv6, decimal/octal inet_aton spellings
# 4. Project release key trusted ONLY for its own project section (touching baseline -> reject all)
# 5. Upgrade path: existing gateway.json becomes project "default" (zero downtime until 2nd project)`,
    bullets: [
      {
        label: '22 Isolation Proof Tests + Production Cross-Project Attack Runner',
        detail: 'Tests 1–5 Rust unit/property, 6–15 real gateway/Redis/RA integration, 16–22 API & Playwright E2E — plus canary agents continuously probing cross-project routes, approvals & blocks in prod.',
      },
      {
        label: 'Milestones `M1–M7` (all on `main`, PR #30)',
        detail: '`M1` `aineb-projects` `48/48`, `M2` gateway `34/34` + push `19/19`, `M3` per-project logs `13/13`, `M4` grants `18/18` + platform `8/8`, `M5` Console Projects screens, `M6` upgrade + attack round `7/7`, `M7` GCP lab `54/54` (7,972 cross-project attempts, all 404).',
      },
    ],
  },
  {
    id: 'phase22-gcp-ha-wan-ilb',
    category: 'Phase 20–22 Cloud & Integrations',
    title: 'Phase 22 Multi-Zone GCP HA, Cross-Region WAN & ILB Failover',
    summary:
      'Real multi-VM Google Cloud settings that deliver `10 ms` 3-zone Raft acks (`56/56`), `26/26` US↔Mumbai WAN resilience, and `4,315 req/s` behind GCP ILB with `0.005%` drain loss.',
    code: `# Cross-region WAN tuning (us-central1 <-> asia-south1, ~270 ms RTT):
aineb-ra --peer-rtt-ms 300 --node-id ra-3 --cluster-peers ...
# Gateway auto-scales stale fence to 6100 ms; US majority acks in 13 ms p50

# GCP ILB health check (1 s interval, 1-fail unhealthy threshold):
# Cuts LB failover window from ~18 s to 1.1–1.4 s.
# Agent client retry on connect/early-reset (safe with idempotent PoP):
aineb-tool load --target https://ilb.internal:8443 --retry-connect 10`,
    bullets: [
      {
        label: '3-Zone Raft/FROST + Rolling Upgrade (`56/56` + `11/11` PASS)',
        detail: 'Immediate replication on `propose` dropped 3-zone ack from `140 ms` → `10 ms`; `sysrq b` kernel crash recovered in `6.3 s` with `0` lost revocations; cross-zone FROST p50 `3.6 ms`.',
      },
      {
        label: 'Cross-Zone Redis 7 (`19/19`) & GCP ILB (`4,315 req/s`)',
        detail: 'Redis failover flips `run_id` and triggers an `11 s` blackout stopping pre-failover replays; 2 release `e2-standard-2` gateways serve `4,315 req/s` (`0.024–0.027%` crash loss, `0.005%` planned drain).',
      },
    ],
  },
  {
    id: 'phase22-kernel-c6-tetragon-pq',
    category: 'Phase 20–22 Cloud & Integrations',
    title: 'Phase 22 Kernel `C6`, GKE Tetragon `1.8.0` & OpenSSL `3.5.10` PQ',
    summary:
      'Dual-stack IPv6 + inbound listener confinement (`C5`/`C6`, `21/21` blocked), Kubernetes `SIGKILL` enforcement on GKE `1.36` (`14/14`), and cross-vendor PQ TLS interop (`18/18`).',
    code: `# Kernel C5 + C6 (dual-stack Linux 6.12, blocks pre-confinement listeners too):
SEC("cgroup_skb/ingress")  // C5: drops inbound packets to confined cgroup
SEC("lsm/socket_listen")   // C6: blocks listen() inside confined cgroup
SEC("lsm/socket_accept")   // C6: blocks accept() on pre-confinement sockets

# GKE 1.36 Tetragon 1.8.0 TracingPolicy (matches app=ai-agent pods):
# - Kills direct tcp_connect to 1.1.1.1:443, direct nginx, 169.254.169.254 (SIGKILL 137)
# - Kills reads of /var/run/secrets/kubernetes.io/serviceaccount/token (exit 137)

# Independent PQ TLS interop (Debian 13 OpenSSL 3.5.10 <-> Rust aws-lc-rs):
openssl s_client -connect gw:8443 -groups X25519MLKEM768 -tls1_3 -cert agent.crt -key agent.key`,
    bullets: [
      {
        label: 'Live IPv6 + C5/C6 (`12/12` + `13/13` PASS · `21/21` bypasses blocked)',
        detail: 'Closes the Test 5 inbound-listener gap on live dual-stack `fd20:11c:daca::/64`; `aineb-hostd` also catches unconfined `claude` bypassing to `api.anthropic.com`.',
      },
      {
        label: 'GKE Tetragon (`14/14`, `0` overhead) & OpenSSL `3.5.10` PQ (`18/18`)',
        detail: 'Tetragon logs 21 attributed kills (`5.33 ms` vs `5.35 ms` unlabelled pod); OpenSSL `3.5.10` hybrid `X25519MLKEM768` p50 `18 ms` vs `19 ms` classical.',
      },
    ],
  },
  {
    id: 'phase22-envoy-opa-google-pg2',
    category: 'Phase 20–22 Cloud & Integrations',
    title: 'Phase 22 Envoy `1.31.0`, OPA `v1.23.2` AuthZEN & Prompt Guard 2',
    summary:
      'Verified production wiring for Envoy front proxies (`13/13`), live OPA AuthZEN (`14/14`), Google OIDC + SPIRE `1.11` (`8/8`), and Meta Llama Prompt Guard 2 (`9/9`).',
    code: `# 1) Envoy 1.31.0 required rules (prevent G9 pool mismatch & BadPop):
typed_extension_protocol_options:
  envoy.extensions.upstreams.http.v3.HttpProtocolOptions:
    upstream_http_protocol_options: {}
    common_http_protocol_options:
      idle_timeout: 1s                      # or max_requests_per_connection: 1
# On HCM: merge_slashes: false, path_with_escaped_slashes_action: KEEP_UNCHANGED

# 2) OPA v1.23.2 AuthZEN live policy reload (~3.5 ms round trip, 0.02 s reload):
opa run --server --watch ./policy.rego      # must return strict boolean decision

# 3) Meta Llama Prompt Guard 2 (86M) sidecar (fail-safe taint on timeout > 1.5 s):
# Benign FP: 0 / 1,241 (0%). Explicit overrides: 100%. Subtle indirect: 0.6–1.3%.`,
    bullets: [
      {
        label: 'Envoy `1.31.0` (`13/13`) & OPA `v1.23.2` (`14/14`)',
        detail: 'Envoy shared pooling trips `ConnectionIdentityMismatch`; `merge_slashes` fails closed as `BadPop`; 5xx retries are blocked as replays. OPA evaluates taint/delegation context and fails closed (`403 pdp_unavailable`) when killed.',
      },
      {
        label: 'Google OIDC + SPIRE (`8/8`) & Prompt Guard 2 (`9/9`)',
        detail: 'Console SSO (`CONSOLE_OIDC`, `CONSOLE_TRUSTED_ORIGINS`) works live with Google + SPIRE `1.11` JWT-SVID; PG2 outage marks `unchecked` and fails safe to taint (`403 approval_required`).',
      },
    ],
  },
  {
    id: 'phase20-21-releases-hostd-console',
    category: 'Phase 20–22 Cloud & Integrations',
    title: 'Phase 20–21 Signed Releases, `aineb-hostd`, Grafana & 14-Screen Console',
    summary:
      'Signed policy releases with instant rollback (`21/21`), continuous host scanning & 27-attack verification (`26/26`), Prometheus/Grafana telemetry (`17/17`), and the 14-screen Console.',
    code: `# Phase 20 signed releases & host/attack verification:
GET  /v1/releases                  # list signed policy bundles + active version
POST /v1/releases/:id/rollback     # instant signed rollback to prior verified bundle
aineb-hostd --interval 5s          # flags unconfined agents & direct model API bypasses
aineb-attack --target https://gw:8443   # verifies all 27 synthetic attacks refused

# Phase 21 telemetry & bounded audit memory (commit 5200aca):
GET  /metrics                      # Prometheus scrape -> Grafana traffic & latency boards`,
    bullets: [
      {
        label: '14-Screen Redesigned Console (Light & Dark + CSV/JSON Exports)',
        detail: '`Overview`, `Traffic`, `Map`, `Audit log`, `Live`, `Agents`, `People`, `Approvals`, `Grants`, `Hosts`, `Attacks`, `Releases`, `Health`, `Setup` — plus Recommendations, Bell notifications, and `e2e/audit.cjs` browser checks.',
      },
      {
        label: 'Bounded Gateway Audit Retention (`5200aca`)',
        detail: 'Fixes ~240 B/req soak memory growth so long-running gateways stay flat while streaming telemetry to Prometheus/Grafana and the Console.',
      },
    ],
  },
  {
    id: 'phase12-13-pq-raft-waf-scan',
    category: 'Phase 12–19 Platform',
    title: 'Phase 12–13 PQ TLS (`X25519MLKEM768`), HA Raft, `aineb-idsvc` & Coraza WAF',
    summary:
      'Post-quantum hybrid TLS 1.3 via `aws-lc-rs`, 3/5-node Raft `aineb-ra`, RFC 8693 / SPIRE token exchange, Go Coraza CRS v4 WAF, and Envoy fleet auditing (`aineb-scan` / `deploy` / `attack`).',
    code: `{
  "tls": { "kx": "hybrid_required", "cert_file": "/etc/aineb/gw.crt", "key_file": "/etc/aineb/gw.key" },
  "ra_addrs": ["10.0.1.11:9090", "10.0.1.12:9090", "10.0.1.13:9090"],  // 3-node Raft HA
  "waf": { "url": "http://127.0.0.1:9085", "mode": "enforce", "timeout_ms": 500 },
  "idsvc": { "exchange": "rfc8693", "spire_socket": "/run/spire/sockets/agent.sock" }
}
# Envoy audit & attack probe:
aineb-scan --dir ./envoy-configs --live http://127.0.0.1:9901/config_dump
aineb-deploy --config gateway.json --out ./deploy-bundle
aineb-attack --target https://127.0.0.1:8443`,
    bullets: [
      {
        label: 'Phase 12 PQ TLS & Raft HA (`27/27` + `39/39` + `13/13` smoke)',
        detail: '`X25519MLKEM768` handshake `2.18 ms p50` (classical rejected under `hybrid_required`); 3-node Raft leader SIGKILL fails over in `~1.0–1.3 s` with monotonic term+index fencing.',
      },
      {
        label: 'Phase 13 Enterprise Tools (`103` idsvc · `30` WAF · `31` scan · `23` deploy · `10` attack)',
        detail: 'Live SPIRE 1.11.0 + Coraza v3.3.3 CRS v4 + Envoy 1.31.0 verified; `aineb-scan` checks `10,001` files in `0.07–0.17 s` for `FO-01..06`; `222/223` Ph7–13 mutants killed.',
      },
    ],
  },
  {
    id: 'phase14-mcp-frost-biscuit-run',
    category: 'Phase 12–19 Platform',
    title: 'Phase 14 MCP Pinning, `Txn-Token`, FROST 2-of-3, Biscuit & Rootless `aineb-run`',
    summary:
      'Turns the gateway into an MCP-aware policy & isolation plane (`111` component + `54` gateway + `20` FROST + `12` `aineb-run` + `102/102` mutants killed).',
    code: `# MCP pinning + DLP + Cedar/AuthZEN + Txn-Token + Dual-Signed Merkle Log:
{
  "mcp": { "pin_manifest": true, "rug_pull_action": "deny", "dlp_mode": "enforce" },
  "txn_token": { "header": "Txn-Token", "alg": "Ed25519", "ttl_secs": 30 },
  "ra_signing": { "mode": "frost", "threshold": 2, "signers": 3 },
  "audit": { "merkle_witnesses": "2-of-3", "pq_sig": "ML-DSA-65" }
}
# Rootless sandbox (user/net/pid/mnt/ipc/uts namespaces + seccomp):
aineb-run --gateway-uds /run/aineb/gw.sock -- ./agent-binary`,
    bullets: [
      {
        label: 'MCP Defense & AgentDojo (`48 / 60` stopped · `0 / 127` benign FP)',
        detail: 'Pins tool schemas/descriptions against rug pulls, scans outbound bodies with DLP, evaluates Cedar/AuthZEN rules, and mints Ed25519 `Txn-Token` upstream proofs.',
      },
      {
        label: 'FROST 2-of-3, Biscuit (`DG1–DG20`) & Rootless `aineb-run` (`14/14` blocked)',
        detail: 'Threshold revocation signs in `2.6–3.2 ms p50`; Biscuit offline attenuation constrains sub-agents; `aineb-run` blocks all 14 escape vectors as unprivileged `nobody`.',
      },
    ],
  },
  {
    id: 'phase15-17-ssf-saas-multihost-repro',
    category: 'Phase 12–19 Platform',
    title: 'Phase 15–17 SSF Lifecycle, SaaS Tiers, 7-Host Netns Lab & `reproduce.sh`',
    summary:
      'Automated HR/IdP offboarding (OpenID SSF), shadow-agent discovery, held-out classifier + SaaS DPoP/Bearer tiers, 7-host routed lab, and 12-target fuzzing.',
    code: `# Discover shadow MCP agents (10 clients + /proc + Zeek/VPC logs):
aineb-discover --mcp-clients --proc --vpc-log ./flows.json

# Reproduce every Phase 7–17 claim + 376/378 mutation suite:
bash research/evidence/reproduce.sh               # core suites + SHA256SUMS
bash research/evidence/reproduce.sh --multihost   # 7-host br0 netns lab (root)
bash research/evidence/reproduce.sh --mutants     # 376/378 mutants (~10 min)`,
    bullets: [
      {
        label: 'Phase 15–16 Lifecycle, Classifier & SaaS (`26` SSF · `23` discover · `13` clf · `19` SaaS)',
        detail: 'SSF offboarding leaves `0` live tokens across a 233-exchange race; held-out InjecAgent/BIPIA classifier holds `0.08%` benign FP (`1/1,241`); SaaS agents start tainted with forced DLP.',
      },
      {
        label: 'Phase 17 7-Host Lab & 2.4M Fuzz Run (`14/14` lab · `12/12` fuzz · `56/57` mutants)',
        detail: '10/50 ms revoke `103/399 ms p50`, Ph14→17 upgrade `337` ok/`0` fail, 300 s soak `25,182` ok/`0` fail, 12 × 200k fuzz `0` panics (`8.9 ms` max), audit restart `AR1–AR4` fixed.',
      },
    ],
  },
  {
    id: 'phase18-19-console-wizard-trial',
    category: 'Phase 12–19 Platform',
    title: 'Phase 18–19 `/v1/` Management API, Console v1, Setup Wizard & `./trial.sh`',
    summary:
      'Local Docker Compose trial stack + 7-screen React Console v1 (`Live`, `Agents`, `People`, `Approvals`, `Grants`, `Health`, `Setup`) with token-holding BFF and Watch-Only rollout.',
    code: `# Boot full trial stack (gateway + RA + idsvc + Coraza WAF + Console v1):
cd aineb/deploy/compose && ./trial.sh up

# Phase 18–19 Management API (called by Console BFF; browser never holds service tokens):
GET  /v1/events/stream         # Live SSE event stream
POST /v1/blocks                # Reversible agent/user freeze (separate from permanent Revoke)
POST /v1/approvals/:id/decide  # Ed25519-signed step-up decision
POST /v1/setup/bundle          # 7-step Wizard bundle + Watch-Only (would_deny / would_hold)`,
    bullets: [
      {
        label: 'Console v1 Auth & Token Hygiene (`console/README.md`)',
        detail: 'OIDC PKCE S256 (Entra ID / Okta) with `AINEB.Admin` & `AINEB.Viewer` app roles (plus emergency password mode); BFF holds service tokens in memory, browser gets `HttpOnly`/`SameSite=Strict` cookies.',
      },
      {
        label: 'Phase 19 Watch-Only Safety (`13/13` checks)',
        detail: 'Watch-Only logs `would_deny`/`would_hold` for taint, DLP, WAF, and step-up rules while ALWAYS enforcing invalid identity, permanent revocations, and reversible Blocks.',
      },
    ],
  },
  {
    id: 'phase11-redis-tls-config',
    category: 'Phase 10–11 Gateway',
    title: 'Phase 11 TLS 1.3, mTLS & Shared Redis 7 Nonce Config',
    summary:
      'Production-hardened `aineb-gateway` transport & cross-replica replay protection (`phase11/nonce_redis.rs`, 19/19 Redis checks + 17/17 TLS checks + 13/13 new mutants killed).',
    code: `{
  "tls": {
    "cert_file": "/etc/aineb/gw.crt",
    "key_file": "/etc/aineb/gw.key",
    "client_ca_file": "/etc/aineb/agents-ca.crt"  // optional mTLS admission
  },
  "nonce_store": {
    "kind": "redis",                 // required across replicas of one gw_id
    "addr": "127.0.0.1:6379",
    "replica_id": "gw-1a",
    "blackout_secs": 11              // >= 6 s fail-closed on Redis run_id change
  },
  "admin_listen": "127.0.0.1:9095",  // non-loopback refused unless allow_remote_admin=true
  "allow_remote_admin": false
}`,
    bullets: [
      {
        label: 'Shared Redis 7 Replay (19 / 19 Checks)',
        detail: 'Stops cross-replica replay (16 threads × 2 replicas = 1 served), returns 503 on outage or READONLY (`R10` / `N1`), and triggers an 11 s blackout if Redis restarts (`run_id` change). Loopback p50: `2.12 ms` vs `2.15 ms` memory.',
      },
      {
        label: 'TLS 1.3 & mTLS (17 / 17 Checks)',
        detail: 'Refuses plain HTTP, garbage, and TLS 1.2; cuts slow handshakes in `1.41 s` (`0.7 s` limit); revocation cuts open TLS sockets live (`172 µs`); bad cert/key mismatch aborts startup. Caveat: `ring` backend has no PQ key exchange yet.',
      },
    ],
  },
  {
    id: 'phase10-gateway-config',
    category: 'Phase 10–11 Gateway',
    title: 'Phase 10 Rust Binaries & Default-Deny Config (`gateway.example.json`)',
    summary:
      'Real compiled binaries (`aineb-gateway`, `aineb-ra`, `aineb-tool`) replacing the standalone lab pieces. Unknown prefixes return 404; upstream receives fresh TCP connections with stripped credentials.',
    code: `{
  "listen": "127.0.0.1:8080",
  "gateway_id": "gw-1",
  "ra_addr": "127.0.0.1:9090",
  "rate_limit_rps": 50,
  "max_body": 1048576,
  "max_conns": 512,
  "checkpoint_every": 50,
  "verbose_errors": false,
  "routes": [
    { "prefix": "/web",   "effect": "read",             "taint": "untrusted" },
    { "prefix": "/files", "effect": "read",             "taint": "sensitive", "plant_canary": true },
    { "prefix": "/ext",   "effect": "write_reversible", "taint": "none" },
    { "prefix": "/pay",   "effect": "money",            "taint": "none" }
  ]
}`,
    bullets: [
      {
        label: '101 / 101 Real TCP Checks',
        detail: '22 HTTP smuggling/traversal/slowloris attacks blocked; 160-request concurrent forged/replayed soak = 0 allowed (`phase10_gateway_results.json`).',
      },
      {
        label: '16 / 16 Real-Binary Smoke Checks',
        detail: 'Live `aineb-ra` + `aineb-gateway` + `aineb-tool` + Python upstream survive mid-flight `aineb-ra` restart and persist 8 hash-chained audit records (`phase10_binaries_smoke.json`).',
      },
    ],
  },
  {
    id: 'phase10-nine-stage-pipeline',
    category: 'Phase 10–11 Gateway',
    title: '10-Stage `aineb-gateway` Request Path & 111/112 Mutation Score',
    summary:
      'Every inbound request passes 10 ordered fail-closed checks (`TLS 1.3` -> `server.rs` -> `nonce_redis.rs`), proven by **111 / 112 mutations killed** across 8 groups.',
    formula: 'TLS 1.3 -> Strict HTTP -> Token+PoP -> Shared Redis Nonce -> Revoke -> G9 Conn Bind -> Rate Limit -> Route (404) -> Taint/Canary -> Upstream/Sink -> Signed Audit',
    bullets: [
      {
        label: 'G9 One-Identity-Per-Connection',
        detail: 'Binds the first authenticated agent/human pair to the TCP/TLS socket; switching identities on keep-alive returns 403 and drops the socket (closes IMP-03 by design).',
      },
      {
        label: 'Minimal Public Errors (`verbose_errors: false`)',
        detail: 'Returns generic `{"error":"unauthorized"}` on 401 while writing the exact deny code only to the signed audit log.',
      },
      {
        label: '111 / 112 Mutation Kill Proof (`phase11/mutation_testing.json`)',
        detail: '35/35 server, 7/7 Redis (`N1`–`N7`), 6/6 TLS/admin (`T1`–`T6`), 6/6 RA rollback (`Q6`), 4/4 IPv6, 23/23 Phase 8, 12/12 revocation, 18/19 token+replay.',
      },
    ],
  },
  {
    id: 'identity-token-pop',
    category: 'Token & PoP',
    title: 'Identity-Service Ed25519 Token & Agent PoP (Phase 7/7b)',
    summary:
      'Only the central Identity Service signs claims (human, classes, cnf) in canonical postcard with no `alg` field. The agent signs a gateway-bound PoP per request.',
    code: `pub const TOK: &[u8] = b"aineb-token-v1\\0";
pub const POP: &[u8] = b"aineb-pop-v2\\0"; // binds target gw_id
pub const MAX_TOKEN_LEN: usize = 1024;
pub const MAX_TTL_SECS: u64 = 300;
pub const POP_SKEW_SECS: u64 = 5;
pub const NONCE_TTL_SECS: u64 = 2 * POP_SKEW_SECS + 1; // 11s min

// Agent PoP input (never signs claims):
// POP || method || 0 || path || 0 || gw_id || 0 || SHA256(body) || nonce || ts_be`,
    bullets: [
      {
        label: '24 Attacks / 61 Subcases',
        detail: '0 unexpected ALLOW, 0 wrong Deny reasons (`phase7_security_matrix.json`).',
      },
      {
        label: 'T14 Delegation Swap Fixed',
        detail: 'Legacy agent-held key returned ALLOW; Identity-Service signing denies all 3 forgery routes.',
      },
    ],
  },
  {
    id: 'replay-revocation-fence',
    category: 'Token & PoP',
    title: 'Atomic Nonce Store & 300 ms Stale Fence',
    summary:
      'Closes T16 cross-gateway replay and guarantees partitioned gateways fail closed rather than honoring revoked agents.',
    formula: 'Nonce TTL = (2 × POP_SKEW_SECS) + 1 = 11 s · Stale Fence = 300 ms (6 × 50 ms RA beats)',
    bullets: [
      {
        label: 'Shared Atomic Nonce (`SET NX EX`)',
        detail: '16-thread × 2-replica × 20-round race yields 1 ALLOW + 15 DENY:Replay every round; store outage returns DENY:StoreUnavailable.',
      },
      {
        label: '3-Axis Push Revocation (Phase 10 IMP-02)',
        detail: 'Independent revocation by `credential (jti)`, `agent`, or `human`; 6,000 victim TCP sockets closed in 5.3 ms p50 (10.1 ms p95, 11.8 ms p99, 12.9 ms max) on loopback, 200 bystanders untouched.',
      },
      {
        label: 'Stale Fence & Durable RA Rollback Guard (Q6)',
        detail: 'Fences at 300.6 ms (300 ms limit) and catches up in 99.6 ms after heal. `aineb-ra` persists its epoch log on disk; gateways fail closed if epoch rolls back or while behind.',
      },
    ],
  },
  {
    id: 'ebpf-c4-task-aware',
    category: 'eBPF Kernel',
    title: 'Phase 9 Task-Aware Cgroup-Root Policy (C4)',
    summary:
      'Attaches all 5 socket hooks at cgroup root and checks the calling task’s level-1 ancestor cgroup — closing UDP, QUIC, IPv6, and pre-confinement inherited socket holes.',
    code: `// phase9/agent_policy.bpf.c (Linux 6.18.44, 13/13 verifier pass)
SEC("cgroup/connect4")    int c4t(struct bpf_sock_addr *ctx);
SEC("cgroup/connect6")    int c6t(struct bpf_sock_addr *ctx);
SEC("cgroup/sendmsg4")    int s4t(struct bpf_sock_addr *ctx) { return is_confined() ? 0 : 1; }
SEC("cgroup/sendmsg6")    int s6t(struct bpf_sock_addr *ctx) { return is_confined() ? 0 : 1; }
SEC("cgroup/sock_create") int sct(struct bpf_sock *sk)       { return is_confined() ? sc_logic(sk) : 1; }`,
    bullets: [
      {
        label: 'Bypass Reduction (C0 → C4)',
        detail: '9/18 bypasses (C0) → 8 (C1) → 5 (C2) → 4 (C3) → 2 root-only (C4: AF_PACKET & AF_NETLINK).',
      },
      {
        label: 'Unprivileged Agent Result',
        detail: '0 bypasses when run without `CAP_NET_RAW`/`CAP_NET_ADMIN`; `BPF_PROG_DETACH` and cgroup escape blocked (`EPERM`/`EACCES`).',
      },
    ],
  },
  {
    id: 'ebpf-map-memory-cutoff',
    category: 'eBPF Kernel',
    title: 'BPF Map Right-Sizing & Socket Cut-Off (Linux 6.18)',
    summary:
      'Measured memory and lookup facts debunking IMP-06 claims plus the two-step egress-drop + SOCK_DESTROY cutoff.',
    formula: 'Right-Sized 65,536 Prealloc = 6 MB memlock (-94% vs 1M) · 82 ns net lookup · 0.8 ms create',
    bullets: [
      {
        label: 'Why Blind NO_PREALLOC Backfires',
        detail: '1M empty drops 96 MB → 16 MB, but 1M full uses MORE RAM (104 MB vs 96 MB) and inserts ~2× slower (982 ms vs 511 ms).',
      },
      {
        label: 'Kernel Cut-Off (30 Open Conns)',
        detail: '1 eBPF map flip stops packets within 0.17 ms (3 leaks total); `SOCK_DESTROY` closes 30/30 sockets in 2.6 ms p50 (3.8 ms max); 10,901/10,901 bystander packets safe.',
      },
      {
        label: 'IPv6 Caveat',
        detail: '16/16 IPv6/v4-mapped tests passed via `BPF_PROG_TEST_RUN` (4/4 mutations killed); live wire test still needed on an IPv6-enabled host.',
      },
    ],
  },
  {
    id: 'taint-risk-state-machine',
    category: 'Taint & Risk',
    title: 'Server-Side Taint/IFC & Graduated Risk Machine',
    summary:
      'Breaks the CaMeL lethal trifecta structurally without trusting the agent, backed by 69/69 Phase 8 checks and 23/23 mutations killed.',
    code: `// Monotonic risk modes x 4 effect classes (phase8/src/engine.rs):
// Open       -> Read/WriteRev: Allow | WriteIrrev(tainted)/Money: StepUp
// Narrow     -> Read: Allow | Write*/Money: StepUp (auto-decays @ 300s)
// Quarantine -> Divert to Honeypot Sink (operator unlock only)
// Closed     -> Deny everything (operator unlock only)`,
    bullets: [
      {
        label: 'Gateway-Owned Taint',
        detail: 'Keyed by SPIFFE ID + session (`untrusted_seen`, `sensitive_seen`). Agent cannot read or clear its own taint.',
      },
      {
        label: 'Action-Bound Approvals',
        detail: 'Single-use human signatures bind exact action hash + session + taint epoch; any new untrusted tool response voids pending approvals.',
      },
    ],
  },
  {
    id: 'canary-honeypot-rules',
    category: 'Taint & Risk',
    title: 'Canary Tripwires & Honeypot Quarantine Sink',
    summary:
      'High-precision exfiltration tripwire with near-zero false positives and silent attacker diversion.',
    bullets: [
      {
        label: 'Caught Encodings (17/17 checks)',
        detail: 'Detects raw, base64 (including `blob=<base64>` regression), hex, and URL-encoded copies of seeded canaries.',
      },
      {
        label: 'Honeypot Sink Behavior (7/7 checks)',
        detail: 'Returns a realistic fake 200 OK, locks session into `Quarantine`, logs attacker intel, and makes 0 calls to the real upstream.',
      },
      {
        label: 'Documented Limits (CA11–CA13)',
        detail: 'Does NOT catch split, reversed, spaced, or encrypted exfiltration — pair with Taint/IFC and eBPF egress containment.',
      },
    ],
  },
  {
    id: 'envoy-fail-closed-extproc',
    category: 'Receipts & Envoy',
    title: 'Envoy Fail-Closed 403 & MCP ext_proc Hooks',
    summary:
      'Correct Envoy filter wiring that eliminates silent HTTP 200 fail-open and inspects MCP tool responses cleanly without blind TLS MITM.',
    code: `http_filters:
  - name: envoy.filters.http.ext_authz
    typed_config:
      failure_mode_allow: false          # Never fail open
      clear_route_cache: true            # Re-evaluate net_class route
  - name: envoy.filters.http.ext_proc    # Inspects MCP response bodies
    typed_config:
      processing_mode: { response_body_mode: BUFFERED }
# Default catch-all route MUST be direct_response: 403`,
    bullets: [
      {
        label: 'Why ext_proc?',
        detail: '`ext_authz` runs only at request time and never sees upstream tool responses where prompt injections arrive.',
      },
      {
        label: 'O(P_network) Routing',
        detail: 'Routes match `x-aineb-net-class` equivalence classes rather than per-agent IDs, verified at startup with per-class canary probes.',
      },
    ],
  },
  {
    id: 'kms-action-receipts',
    category: 'Receipts & Envoy',
    title: 'Tamper-Evident Signed Action Receipts (11/11 Checks)',
    summary:
      'Cryptographic proof of what was authorized (action + delegation + taint/mode), signed by a dedicated Ed25519 audit key — never Envoy’s TLS key. The audit key is a file today; Phase 32 KMS support covers only the identity-service and authority keys (stand-ins).',
    code: `{
  "domain": "aineb-receipt-v1\\0",
  "seq": 1048,
  "prev": "sha256:<previous_receipt_hash>",
  "spiffe_id": "spiffe://prod.costorah/agent/payments-07",
  "human": "alice.chen@corp.example",
  "decision": "StepUp",
  "detail_hmac": "hmac-sha256(per_tenant_key, canonical_detail)",
  "sig": "<Ed25519 signature by the gateway audit key (file)>"
}`,
    bullets: [
      {
        label: 'Per-Tenant Keyed HMAC',
        detail: 'Replaces unsalted hashes (which are vulnerable to dictionary guessing on low-entropy fields).',
      },
      {
        label: 'Tail Truncation Caveat (AU9)',
        detail: 'Hash chain + Merkle checkpoints catch edits, deletes, inserts, and reorders; records after the latest checkpoint remain exposed until the next external anchor.',
      },
    ],
  },
];
