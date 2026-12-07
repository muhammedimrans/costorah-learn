export interface CheatsheetCard {
  id: string;
  category: 'Phase 10–11 Gateway' | 'Token & PoP' | 'eBPF Kernel' | 'Taint & Risk' | 'Receipts & Envoy';
  title: string;
  summary: string;
  code?: string;
  formula?: string;
  bullets?: Array<{ label: string; detail: string }>;
}

export const CHEATSHEET_CARDS: CheatsheetCard[] = [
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
    title: 'Tamper-Evident KMS Action Receipts (11/11 Checks)',
    summary:
      'Cryptographic proof of what was authorized (action + delegation + taint/mode), signed by a dedicated KMS/HSM key — never Envoy’s TLS key.',
    code: `{
  "domain": "aineb-receipt-v1\\0",
  "seq": 1048,
  "prev": "sha256:<previous_receipt_hash>",
  "spiffe_id": "spiffe://prod.costorah/agent/payments-07",
  "human": "alice.chen@corp.example",
  "decision": "StepUp",
  "detail_hmac": "hmac-sha256(per_tenant_key, canonical_detail)",
  "kms_key": "kms://hsm-ed25519-audit-k3"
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
