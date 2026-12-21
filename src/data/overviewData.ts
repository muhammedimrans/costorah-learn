import type { DiagramEdge, DiagramNode, HudMetric, PacketKind, ReadingMode } from '../types/aineb';

export interface OverviewThreatItem {
  id: string;
  title: string;
  easySummary: string;
  techSummary: string;
  defense: string;
}

export interface OverviewUseCase {
  id: string;
  sector: string;
  easyDescription: string;
  techDescription: string;
  exampleRule: string;
}

export interface OverviewHowStep {
  number: string;
  title: string;
  easyDetail: string;
  techDetail: string;
}

export interface OverviewCopy {
  kicker: string;
  headline: string;
  lead: string;
  whatTitle: string;
  whatBody: string;
  whyTitle: string;
  whyBody: string;
  analogyTitle: string;
  analogyBody: string;
  ctaPrimary: string;
  ctaSecondary: string;
}

export const OVERVIEW_COPY: Record<ReadingMode, OverviewCopy> = {
  easy: {
    kicker: 'Start Here · Plain-English Introduction to Costorah AINEB (Phases 1–33 + v2 Projects)',
    headline: 'A security checkpoint that keeps AI agents safe — even if they get tricked',
    lead: 'Modern AI agents can read your emails, browse websites, and also send money or edit company files. Costorah AINEB puts a locked hallway, a strict Rust security gate, and a phone-ready 14-screen Console in front of every tool — proven across Google Cloud VMs and GKE, and now expanding with **Costorah v2: Projects** (Milestone M1 built, 48/48 tests passing) so every team gets its own isolated slice.',
    whatTitle: 'What we are building',
    whatBody:
      'Costorah AINEB is a complete protective gate and control center between AI agents and the outside world. Every tool call passes through a compiled Rust security gateway (with web firewall, MCP tool pinning, OPA policies, secret scanning, and Prompt Guard 2), a Linux kernel lock and Kubernetes Tetragon guard stop bypasses, and **Costorah v2: Projects** splits one company deployment into isolated team projects (`finance`, `support`) with two-person rule checks, scoped approvers, and a phone-ready web Console behind Cloudflare Tunnels.',
    whyTitle: 'Why we are building it',
    whyBody:
      'Even Meta’s Llama Prompt Guard 2 (86M) — which we ran live on real gateways — catches 100% of obvious prompt overrides with 0% false alarms, yet misses 98.7% of subtle hidden instructions. Instead of hoping a detector catches every trick, Costorah AINEB controls where the AI can go, enforces kernel & Kubernetes blocks, separates teams into isolated v2 projects, and holds high-risk actions for human sign-off.',
    analogyTitle: 'Think of it like airport security + locked team vaults + a control tower',
    analogyBody:
      'Even if a traveler gets talked into carrying something risky, security checks their real passport (Google OIDC + SPIRE identity), keeps each team inside its own locked wing (v2 Projects & two-person rule changes), scans bags for marked vault bills (canaries & DLP), asks that team’s own manager to sign off in the Console, and freezes badges across cloud zones in milliseconds.',
    ctaPrimary: 'Start 01. Containment Fundamentals',
    ctaSecondary: 'Try the Live Security Simulator',
  },
  technical: {
    kicker: 'Project Introduction · Costorah AINEB (Phases 1–33 + v2 Projects M1–M7 on main)',
    headline: 'Deterministic L7 + Linux eBPF/Tetragon containment & v2 multi-team project isolation',
    lead: 'Probabilistic prompt classifiers miss subtle indirect injections (verified in Phase 22 with Meta Llama Prompt Guard 2 86M: `0%` benign FP, `100%` explicit overrides, `0.6–1.3%` subtle hidden text). Costorah AINEB enforces deterministic containment across real multi-zone GCP VMs (`4,315 req/s` ILB, `10 ms` 3-zone Raft ack, `26/26` US↔Mumbai WAN), Kernel `C6` + GKE Tetragon `1.8.0`, OpenSSL `3.5.10` PQ, Google OIDC + SPIRE, OPA `v1.23.2`, Envoy `1.31.0`, Cloudflare-Tunnel & phone-hardened Console (`PR #24–#28`), and **Costorah v2: Projects** (`aineb-projects` M1 built on branch `v2`, `48/48` tests).',
    whatTitle: 'What we are building',
    whatBody:
      'A fail-closed enforcement plane (`aineb/` Rust workspace + Go Coraza WAF + `aineb-hostd` + signed releases + 14-screen phone-ready Console + public site) paired with Linux eBPF `C5`/`C6` and GKE Tetragon `TracingPolicy`. **Costorah v2 (`PR #29` + M1 `9c2219f5`)** adds the new `aineb-projects` Rust service (`/v1/projects`, hash-chained `projects.log`, diff-computed `Tightens`/`Loosens`/`High` two-person review, `404` concealment) and gateway-enforced `(project, prefix)` isolation with connect-time DNS rebinding/SSRF defense and per-project audit chains.',
    whyTitle: 'Why we are building it',
    whyBody:
      'Detection is probabilistic and adaptive attackers bypass classifiers — and a single shared route/approver list doesn’t scale safely across multiple internal teams. Costorah AINEB makes deterministic containment primary across Phases 7–22 (`56/56` 3-zone HA, `19/19` Redis, `26/26` WAN, `13/13` C6, `18/18` OpenSSL PQ, `14/14` GKE Tetragon, `380/382` mutants, `2.4M` fuzz) and now enforces team isolation in v2 (`48/48` M1 tests + 22 `finance`-vs-`support` merge gates).',
    analogyTitle: 'Architectural guarantee: Kernel + GKE + L7 + Multi-Zone HA + v2 Team Isolation',
    analogyBody:
      'Linux eBPF `C5`/`C6` (`21/21` blocked), rootless `aineb-run` (`14/14`), and GKE Tetragon `1.8.0` (`SIGKILL` exit 137) force all calls through `aineb-gateway`; PQ TLS + 3-zone Raft/FROST + cross-zone Redis 7 + Coraza WAF + OPA AuthZEN + MCP pinning + Taint/IFC enforce containment; and **v2 Projects** isolate each team’s prefixes, upstreams, approvers, blocks, keys, and audit chain.',
    ctaPrimary: 'Start 01. Containment Fundamentals',
    ctaSecondary: 'Open AINEB Gate Simulator',
  },
};

export const OVERVIEW_THREATS: OverviewThreatItem[] = [
  {
    id: 'prompt-injection-exfil',
    title: 'Prompt Injection, MCP Rug Pulls & Secret Leaks',
    easySummary:
      'A hidden instruction inside a webpage, email, or silently altered tool tries to trick the AI into reading private files and leaking secrets out.',
    techSummary:
      'Breaks the lethal trifecta via gateway Taint/IFC, pins MCP tool manifests against rug-pulls, scans outbound bodies with DLP & canaries, and pairs with live Meta Llama Prompt Guard 2 86M (`0%` FP on 1,241 benign texts; fail-safe taint on sidecar outage).',
    defense: 'Taint/IFC + MCP Pinning + Prompt Guard 2 + Canary',
  },
  {
    id: 'identity-forgery',
    title: 'Fake Identity, Sub-Agent Drift & Envoy Pool Sharing',
    easySummary:
      'A hijacked AI tries to pretend it is an admin, give a helper bot extra powers, or hitchhike on another agent’s open connection behind a proxy.',
    techSummary:
      'Eliminates agent-held signing keys (T14), verifies real Google OIDC + SPIRE `1.11` JWT-SVID (`8/8`), Biscuit delegation (`DG1–DG20`), SaaS DPoP tiers, and rejects shared Envoy `1.31.0` connection pools (`ConnectionIdentityMismatch`, `13/13`).',
    defense: 'Google OIDC + SPIRE + Biscuit + G9 / Envoy Pool Isolation',
  },
  {
    id: 'replay-and-smuggling',
    title: 'Cross-Zone Replays, Downgrades, WAF & OPA Bypass',
    easySummary:
      'An attacker replays a captured request across cloud zones, downgrades encryption, alters URLs behind a proxy, or knocks a policy engine offline.',
    techSummary:
      'Enforces OpenSSL `3.5.10`-verified PQ TLS 1.3 (`X25519MLKEM768`, `18/18`), cross-zone Redis 7 nonces with `11 s` `run_id` failover blackout (`19/19`), Coraza CRS v4 WAF, Envoy `merge_slashes` `BadPop` guard, and fail-closed OPA `v1.23.2` AuthZEN (`14/14`).',
    defense: 'PQ TLS (OpenSSL 3.5) + Cross-Zone Redis + OPA AuthZEN',
  },
  {
    id: 'network-bypass',
    title: 'Sneaking Around the Gate (IPv6, Inbound & Kubernetes)',
    easySummary:
      'Instead of walking through the security checkpoint, a compromised agent opens a direct IPv6/metadata socket, listens for inbound traffic, or escapes its container.',
    techSummary:
      'Dual-stack Linux `6.12` eBPF `C5`/`C6` blocks egress, IPv6, and pre-confinement inbound listeners (`21/21` blocked), GKE `1.36` Tetragon `1.8.0` kills unauthorized egress & K8s SA token reads (`14/14`, `SIGKILL`), and `aineb-hostd` flags unconfined host agents.',
    defense: 'eBPF C5/C6 + GKE Tetragon 1.8 + aineb-hostd + aineb-run',
  },
  {
    id: 'slow-kill-switch',
    title: 'Zone Outages, Cross-Region WAN & Bad Releases',
    easySummary:
      'When a cloud machine crashes, a region loses contact, or a bad policy release rolls out, protection must stay closed and recover automatically.',
    techSummary:
      '3-zone GCP Raft + FROST 2-of-3 (`56/56`, `10 ms` ack, `6.3 s` `sysrq b` crash recovery), US↔Mumbai WAN (`26/26`, `7.4 s` fence), GCP ILB failover (`0.005%` drain / `0.024%` crash), rolling `aineb-ra` upgrade (`11/11`), and Phase 20 signed releases/rollbacks (`21/21`).',
    defense: '3-Zone Raft/FROST + WAN Fence + Signed Rollbacks',
  },
  {
    id: 'audit-tampering',
    title: 'Hidden Actions, Memory Exhaustion & Silent Rollout Risk',
    easySummary:
      'After an incident, teams need tamper-proof logs, live traffic graphs, synthetic attack verification, and safe Watch-Only rollout without breaking workflows.',
    techSummary:
      'Ed25519 + ML-DSA-65 Merkle receipts with bounded audit memory (`5200aca`), Prometheus + Grafana traffic telemetry (`17/17`), 27/27 `aineb-attack` regression runner (`26/26`), Watch-Only rollout, and the 14-screen Console.',
    defense: 'Merkle + ML-DSA-65 + Grafana + 14-Screen Console',
  },
];

export const OVERVIEW_USE_CASES: OverviewUseCase[] = [
  {
    id: 'finance-erp',
    sector: 'Finance, Billing & ERP Agents',
    easyDescription:
      'Let AI assistants read vendor invoices and prepare drafts, while making it impossible to wire money or alter payouts without a real human approving that exact transaction in the Console.',
    techDescription:
      'Classify `/web` & email reads as untrusted, `/erp/ledger` as sensitive + canary-seeded, `/pay` as Money requiring Ed25519 approval in the Approvals Inbox, evaluate external OPA `v1.23.2` AuthZEN rules, and attach signed `Txn-Token` proofs upstream.',
    exampleRule: 'Money effect -> OPA AuthZEN + Approvals Inbox + Txn-Token',
  },
  {
    id: 'support-crm',
    sector: 'Customer Support, CRM & SaaS Platform Agents',
    easyDescription:
      'Connect internal copilots and cloud-hosted SaaS agents with stricter guardrails, Prompt Guard 2 scanning, and canary traps so a hostile ticket can never export customer records.',
    techDescription:
      'Enforce Phase 16 SaaS DPoP/Bearer CIDR tiers (tainted start + forced DLP), run Meta Llama Prompt Guard 2 (`86M`) fail-safe sidecar, pin MCP schemas against rug pulls, and divert canary echoes silently to the Honeypot Sink.',
    exampleRule: 'SaaS + PG2 -> Tainted start + DLP + Canary Sink',
  },
  {
    id: 'devops-cloud',
    sector: 'Kubernetes (GKE), DevOps & Coding Agents',
    easyDescription:
      'Run autonomous coding agents on GKE pods or developer machines with Tetragon and Linux eBPF locks that instantly kill direct internet, cloud metadata, or secret-token grabs.',
    techDescription:
      'Deploy GKE Tetragon `1.8.0` `TracingPolicy` (`app=ai-agent` kills `169.254.169.254`, direct egress, and SA token reads with zero latency overhead), enforce host eBPF `C5`/`C6` + `aineb-run`, and monitor laptops continuously via `aineb-hostd`.',
    exampleRule: 'GKE Tetragon SIGKILL (137) + eBPF C6 + aineb-hostd',
  },
  {
    id: 'healthcare-legal',
    sector: 'Multi-Team & Regulated Enterprises (Costorah v2: Projects)',
    easyDescription:
      'Let Finance, Support, and Engineering each run their own isolated AI project inside one company deployment — with two-person rule reviews, scoped approvers, and a phone-ready Console behind Cloudflare Tunnels.',
    techDescription:
      'Run `aineb-projects` (`v2` M1–M7 on `main`, Google Cloud lab `54/54`) over 3-zone GCP Raft/FROST + ILB (`4,315 req/s`) so teams manage `(project, prefix)` routes with diff-computed `Tightens`/`Loosens`/`High` review, connect-time SSRF checks, per-project audit chains, and company baseline floors.',
    exampleRule: 'v2 Projects (M1–M7) + Two-Person Diffs + Stricter Baseline',
  },
];

export const OVERVIEW_HOW_STEPS: OverviewHowStep[] = [
  {
    number: '01',
    title: 'Discover hosts, boot the stack & connect SSO',
    easyDetail:
      'Run `./trial.sh up` to launch the gateway and 14-screen Console locally, sign in with Google OIDC or company SSO, and run `aineb-hostd` to spot unconfined AI agents.',
    techDetail:
      'Boot the Compose/cloud stack (`aineb-gateway`, 3-node Raft/FROST `aineb-ra`, Redis 7, `aineb-idsvc`, Coraza WAF, Console BFF), bind Google OIDC + SPIRE `1.11`, and scan hosts via `aineb-hostd` + `aineb-discover`.',
  },
  {
    number: '02',
    title: 'Complete the Setup Wizard & wire OPA / Envoy / PG2',
    easyDetail:
      'Add your tools, attach optional OPA policy rules and Prompt Guard 2 scanning, pick who approves risky actions, and turn on Watch-Only mode so nothing breaks on day one.',
    techDetail:
      'Apply Console Setup bundle (`POST /v1/setup/bundle`), enforce PQ TLS 1.3 (`X25519MLKEM768`), configure Envoy `1.31.0` per-downstream pooling (`merge_slashes: false`), wire OPA `v1.23.2` AuthZEN + Prompt Guard 2, and set `watch_only: true`.',
  },
  {
    number: '03',
    title: 'Confine workloads (eBPF C6 / GKE Tetragon) & flip to Enforce',
    easyDetail:
      'Watch decisions on the Live, Traffic, and Map screens (`would_deny`/`would_hold`), lock down Linux hosts or GKE pods so agents cannot sneak around, and switch on Enforcement.',
    techDetail:
      'Inspect SSE Live, Traffic/Grafana, and Topology Map views; attach Linux eBPF `C5`/`C6` + `aineb-run` or GKE Tetragon `TracingPolicy`; verify `27/27` `aineb-attack` probes fail closed; then flip `watch_only` off.',
  },
  {
    number: '04',
    title: 'Approve, Block, Roll Out Signed Releases & Audit',
    easyDetail:
      'Approve risky actions in the Inbox, freeze suspicious agents with reversible Blocks, ship signed policy releases with one-click rollback, and export CSV/JSON audit trails.',
    techDetail:
      'Operate across 3-zone GCP HA Raft/FROST + ILB failover (`--retry-connect 10`), promote/roll back Phase 20 signed releases (`21/21`), and audit Merkle + ML-DSA-65 receipts via `research/evidence/reproduce.sh`.',
  },
];

export function getOverviewStageData(readingMode: ReadingMode): {
  metrics: HudMetric[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  legend: Array<{ kind: PacketKind; label: string }>;
} {
  if (readingMode === 'easy') {
    return {
      metrics: [
        { id: 'goal', label: 'Phases + v2', value: '1–33 + v2', tone: 'positive' },
        { id: 'cloud', label: 'Cloud Proof', value: '4,315 req/s', tone: 'positive' },
        { id: 'v2m1', label: 'v2 GCP Lab', value: '54 / 54', tone: 'positive' },
        { id: 'console', label: 'Console UI', value: '14 + 9 v2', tone: 'positive' },
      ],
      nodes: [
        {
          id: 'agent',
          label: 'AI Agent',
          sublabel: 'eBPF C6 + GKE Tetragon',
          kind: 'agent',
          tone: 'sky',
          x: 118,
          y: 210,
          tag: 'Cannot bypass',
        },
        {
          id: 'gate',
          label: 'AINEB Gate',
          sublabel: 'PQ TLS · OPA · MCP · PG2',
          kind: 'gateway',
          tone: 'green',
          x: 375,
          y: 210,
          tag: 'GCP ILB HA',
          highlight: true,
        },
        {
          id: 'safe',
          label: 'Allowed Tools',
          sublabel: 'verified MCP + Txn-Token',
          kind: 'upstream',
          tone: 'violet',
          x: 635,
          y: 105,
        },
        {
          id: 'human',
          label: '14-Screen Console',
          sublabel: 'approvals · hosts · releases',
          kind: 'identity',
          tone: 'amber',
          x: 635,
          y: 215,
        },
        {
          id: 'trap',
          label: 'Trap + Audit',
          sublabel: 'canary sink + Grafana',
          kind: 'honeypot',
          tone: 'rose',
          x: 635,
          y: 330,
        },
      ],
      edges: [
        { id: 'ov-1', from: 'agent', to: 'gate', label: 'every action', packet: 'request' },
        { id: 'ov-2', from: 'gate', to: 'safe', label: 'safe -> allow', packet: 'control' },
        { id: 'ov-3', from: 'gate', to: 'human', label: 'risky -> Console', dashed: true, packet: 'control' },
        { id: 'ov-4', from: 'gate', to: 'trap', label: 'leak -> trap + log', dashed: true, packet: 'alert' },
      ],
      legend: [
        { kind: 'request', label: 'AI agent request (locked by eBPF C6 & GKE Tetragon)' },
        { kind: 'control', label: 'Verified allow or Console approval across 3 cloud zones' },
        { kind: 'alert', label: 'Blocked, trapped in honeypot, or logged & graphed' },
      ],
    };
  }

  return {
    metrics: [
      { id: 'ph', label: 'Phases + v2', value: '1–33 + v2', tone: 'positive' },
      { id: 'ilb', label: '2-GW GCP ILB', value: '4,315 req/s', tone: 'positive' },
      { id: 'v2m1', label: 'v2 GCP Lab', value: '54 / 54', tone: 'positive' },
      { id: 'int', label: 'GKE · PQ · OPA', value: '14 · 18 · 14', tone: 'positive' },
    ],
    nodes: [
      {
        id: 'agent',
        label: 'Confined Agent',
        sublabel: 'eBPF C6 · GKE Tetragon',
        kind: 'agent',
        tone: 'sky',
        x: 118,
        y: 210,
        tag: 'OpenSSL 3.5 PQ',
      },
      {
        id: 'gate',
        label: 'aineb-gateway',
        sublabel: 'Envoy · OPA · PG2 · Taint',
        kind: 'gateway',
        tone: 'green',
        x: 375,
        y: 210,
        tag: '4,315 req/s ILB',
        highlight: true,
      },
      {
        id: 'safe',
        label: 'Upstream / MCP',
        sublabel: 'Pinned · Txn-Token JWS',
        kind: 'upstream',
        tone: 'violet',
        x: 635,
        y: 105,
      },
      {
        id: 'human',
        label: '3-Zone Raft / Console',
        sublabel: '10 ms ack · 14 Screens',
        kind: 'identity',
        tone: 'amber',
        x: 635,
        y: 215,
      },
      {
        id: 'trap',
        label: 'Sink + Merkle + Metrics',
        sublabel: 'ML-DSA-65 · Grafana',
        kind: 'honeypot',
        tone: 'rose',
        x: 635,
        y: 330,
      },
    ],
    edges: [
      { id: 'ov-1', from: 'agent', to: 'gate', label: 'X25519MLKEM768 + SPIRE', packet: 'request' },
      { id: 'ov-2', from: 'gate', to: 'safe', label: 'ALLOW + Txn-Token', packet: 'control' },
      { id: 'ov-3', from: 'gate', to: 'human', label: 'step-up / 3-zone Raft / SSO', dashed: true, packet: 'control' },
      { id: 'ov-4', from: 'gate', to: 'trap', label: 'sink / Merkle / Prometheus', dashed: true, packet: 'alert' },
    ],
    legend: [
      { kind: 'request', label: 'Agent HTTP/MCP call confined by eBPF C5/C6, aineb-run & GKE Tetragon' },
      { kind: 'control', label: 'Verified allow + Txn-Token, OPA AuthZEN, 3-zone Raft & 14-screen Console' },
      { kind: 'alert', label: 'Canary honeypot sink, dual-signed Merkle receipt & Grafana telemetry' },
    ],
  };
}
