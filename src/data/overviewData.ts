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
    kicker: 'Start Here · Plain-English Introduction to Costorah AINEB',
    headline: 'A security checkpoint that keeps AI agents safe — even if they get tricked',
    lead: 'Modern AI agents can read your emails, browse websites, and also send money or edit company files. If a hidden message tricks the AI, a normal filter might miss it. Costorah AINEB puts a locked hallway and a strict security guard in front of every real tool so a tricked AI simply cannot cause damage.',
    whatTitle: 'What we are building',
    whatBody:
      'Costorah AINEB is a protective security gate that sits between an AI agent and the outside world. Every time the AI tries to read a file, call a website, or trigger an action, it must pass through this gate — and a lock in the computer’s operating system makes sure the AI cannot sneak around the gate.',
    whyTitle: 'Why we are building it',
    whyBody:
      'Most AI safety tools try to guess whether a prompt looks suspicious. Attackers constantly find new ways to fool those guessers. Instead of hoping the AI never gets tricked, Costorah AINEB controls where the AI is allowed to go, checks who authorized it, tracks whether it touched untrusted content, and stops dangerous actions automatically.',
    analogyTitle: 'Think of it like airport security + a bank vault',
    analogyBody:
      'Even if a traveler gets talked into carrying something risky, airport security still checks their real passport (verified identity), scans bags for marked vault bills (canaries), requires a manager’s signature for wire transfers (human step-up approval), and can cancel a boarding pass in milliseconds (instant revocation).',
    ctaPrimary: 'Start 01. Containment Fundamentals',
    ctaSecondary: 'Try the Live Security Simulator',
  },
  technical: {
    kicker: 'Project Introduction · Costorah AINEB (Phases 1–11)',
    headline: 'Deterministic L7 + Linux eBPF containment for autonomous AI agents',
    lead: 'Probabilistic prompt classifiers ask "what is the agent reading?" and miss adaptive injections. Costorah AINEB enforces "where can the agent go and what effects can it trigger?" — combining a compiled Rust TLS 1.3 / HTTP / MCP gateway (aineb-gateway), shared Redis 7 replay protection, a durable revocation authority (aineb-ra), server-side Taint/IFC, and Linux 6.18 eBPF cgroup confinement.',
    whatTitle: 'What we are building',
    whatBody:
      'A fail-closed enforcement plane shipping as three compiled Rust binaries (aineb-gateway with TLS 1.3/mTLS + Redis 7 nonce store, aineb-ra, aineb-tool) paired with a task-aware Linux 6.18 eBPF cgroup-root policy (C4). It verifies Identity-Service Ed25519 tokens and gateway-bound PoP, tracks server-side taint and risk modes, plants canary tripwires, and signs hash-chained KMS audit receipts.',
    whyTitle: 'Why we are building it',
    whyBody:
      'Detection is probabilistic and adaptive attackers eventually bypass classifiers. Costorah AINEB makes deterministic containment the primary defense and uses detection only as a secondary signal — backed by 101/101 E2E TCP checks, 16/16 live multi-binary smoke checks, 19/19 real Redis 7 checks, 17/17 TLS 1.3 checks, 111/112 mutation testing, and an explicit list of what is still open.',
    analogyTitle: 'Architectural guarantee: defense in depth across L4 and L7',
    analogyBody:
      'Linux 6.18 eBPF cgroup hooks force every agent socket (TCP, UDP, QUIC, IPv6, inherited FDs) through the gateway; aineb-gateway terminates strict TLS 1.3 / optional mTLS, checks shared Redis 7 nonces with restart blackout fencing, runs ordered fail-closed stages before any upstream call, and signs hash-chained action receipts.',
    ctaPrimary: 'Start 01. Containment Fundamentals',
    ctaSecondary: 'Open AINEB Gate Simulator',
  },
};

export const OVERVIEW_THREATS: OverviewThreatItem[] = [
  {
    id: 'prompt-injection-exfil',
    title: 'Prompt Injection & Secret Theft',
    easySummary:
      'A hidden instruction inside a webpage or email tricks the AI into reading private files and emailing them out.',
    techSummary:
      'Breaks the CaMeL lethal trifecta (untrusted input + sensitive data + irreversible/external write) structurally via gateway-owned Taint/IFC.',
    defense: 'Server-side Taint + Human Step-Up + Canary Honeypot',
  },
  {
    id: 'identity-forgery',
    title: 'Fake User Identity & Privilege Escalation',
    easySummary:
      'A hijacked AI tries to pretend it is acting on behalf of the CEO or an admin to approve bigger actions.',
    techSummary:
      'Eliminates agent-held signing keys (T14); only the central Identity Service signs human/policy claims in canonical Ed25519 postcard tokens.',
    defense: 'Identity-Service Ed25519 Tokens (24 attacks / 0 allows)',
  },
  {
    id: 'replay-and-smuggling',
    title: 'Stolen Requests, Replays & Downgrades',
    easySummary:
      'An attacker copies a valid request to replay on another server, tries weaker encryption, or hides a sneaky request inside malformed web traffic.',
    techSummary:
      'Enforces TLS 1.3 only + optional mTLS (17/17 checks), blocks cross-replica replay on real Redis 7 with 11 s restart blackouts (19/19 checks), and stops 22 HTTP smuggling/slowloris attacks.',
    defense: 'TLS 1.3 + Shared Redis 7 + Strict HTTP Parser + G9 Bind',
  },
  {
    id: 'network-bypass',
    title: 'Sneaking Around the Security Gate',
    easySummary:
      'Instead of walking through the security checkpoint, a compromised agent tries to open a direct backdoor connection over the network.',
    techSummary:
      'Linux 6.18 task-aware cgroup-root eBPF policy (C4) closes UDP, QUIC, IPv6, raw socket, and pre-confinement inherited-FD bypasses (0 unprivileged bypasses).',
    defense: 'Linux 6.18 eBPF C4 Cgroup Confinement',
  },
  {
    id: 'slow-kill-switch',
    title: 'Slow Revocation & Zombie Sessions',
    easySummary:
      'When an engineer spots a rogue agent and hits "Stop", stale caches or already-open connections keep running for minutes.',
    techSummary:
      'Signed push revocation from durable aineb-ra closes 6,000 open sockets in 5.3 ms median (loopback), with 300 ms stale fencing and 2.6 ms kernel SOCK_DESTROY.',
    defense: '3-Axis Push Revocation + 300 ms Fail-Closed Fence',
  },
  {
    id: 'audit-tampering',
    title: 'Hidden Actions & Altered Audit Logs',
    easySummary:
      'After an incident, nobody can prove who asked the AI to act, what data it saw, or whether logs were edited afterward.',
    techSummary:
      'Dedicated KMS/HSM Ed25519 hash-chained action receipts with per-tenant keyed HMAC bind action, delegation, taint state, and decision.',
    defense: 'Tamper-Evident Signed Action Receipts',
  },
];

export const OVERVIEW_USE_CASES: OverviewUseCase[] = [
  {
    id: 'finance-erp',
    sector: 'Finance, Billing & ERP Agents',
    easyDescription:
      'Let AI assistants read vendor invoices and prepare drafts, while making it impossible to wire money or alter payouts without a real human signing that exact transaction.',
    techDescription:
      'Classify /web & email reads as untrusted, /erp/ledger as sensitive + canary-seeded, and /pay as Money requiring taint-fresh human approval.',
    exampleRule: 'Money effect -> Step-Up approval bound to exact action hash',
  },
  {
    id: 'support-crm',
    sector: 'Customer Support & CRM Copilots',
    easyDescription:
      'Allow AI helpers to read support tickets from strangers and look up customer records without ever letting a hostile ticket trick the AI into exporting the customer database.',
    techDescription:
      'Gateway marks ticket payloads untrusted_seen and CRM lookups sensitive_seen; any bulk export or canary echo diverts silently to Honeypot Sink.',
    exampleRule: 'Canary echo in outbound payload -> Fake 200 + Quarantine',
  },
  {
    id: 'devops-cloud',
    sector: 'DevOps, CI/CD & Coding Agents',
    easyDescription:
      'Give autonomous coding agents access to build tools and documentation while locking down their Linux container so they cannot reach metadata servers or exfiltrate API keys.',
    techDescription:
      'Confine agent processes under eBPF C4 cgroup policy, strip upstream credentials inside aineb-gateway, and enforce per-agent rate limits (50 rps) + default-deny routes.',
    exampleRule: 'Unknown route -> 404 · Direct egress -> eBPF EPERM',
  },
  {
    id: 'healthcare-legal',
    sector: 'Healthcare, Legal & Regulated Data',
    easyDescription:
      'Keep a court-ready, tamper-proof paper trail proving which employee delegated every AI action, and revoke an agent or user across every server in milliseconds.',
    techDescription:
      'Emit dedicated-KMS Ed25519 hash-chained receipts with per-tenant HMACs and instant 3-axis revocation (credential, agent SPIFFE ID, or human delegator).',
    exampleRule: '3-axis revoke -> 5.3 ms p50 socket drop + signed receipt',
  },
];

export const OVERVIEW_HOW_STEPS: OverviewHowStep[] = [
  {
    number: '01',
    title: 'Confine the agent process',
    easyDetail:
      'Run the AI agent inside a locked Linux room (cgroup) where the only door out leads directly to Costorah AINEB.',
    techDetail:
      'Attach Phase 9 task-aware eBPF C4 hooks at cgroup root (connect4/6, sendmsg4/6, sock_create) with unprivileged capabilities.',
  },
  {
    number: '02',
    title: 'Issue verified short-lived badges',
    easyDetail:
      'Your identity server gives the agent a tamper-proof pass saying which human delegated it and what job it is allowed to do.',
    techDetail:
      'Mint short-lived (<=300 s) Ed25519 postcard tokens binding human, policy_class, net_class, and agent public key (cnf) for per-request PoP.',
  },
  {
    number: '03',
    title: 'Define default-deny tool routes',
    easyDetail:
      'List the exact tools the AI may touch, label which ones hold untrusted or private data, and hide invisible tripwire strings inside private files.',
    techDetail:
      'Configure gateway.example.json prefixes (/web untrusted, /files sensitive + plant_canary, /ext write_reversible, /pay money); unknown prefixes return 404.',
  },
  {
    number: '04',
    title: 'Monitor receipts & revoke instantly',
    easyDetail:
      'Every decision is saved in a tamper-proof log. If anything looks wrong, one command cuts the agent off everywhere in milliseconds.',
    techDetail:
      'Connect aineb-gateway to durable aineb-ra for millisecond push revocation + 300 ms stale fencing, and verify signed audit checkpoints via aineb-tool.',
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
        { id: 'goal', label: 'Strategy', value: 'Lock Doors', tone: 'positive' },
        { id: 'stop', label: 'Kill Switch', value: '5.3 ms p50', tone: 'positive' },
        { id: 'tests', label: 'Gate Checks', value: '153 / 153', tone: 'positive' },
        { id: 'proof', label: 'Mutations', value: '111 / 112', tone: 'positive' },
      ],
      nodes: [
        {
          id: 'agent',
          label: 'AI Agent',
          sublabel: 'locked in hallway',
          kind: 'agent',
          tone: 'sky',
          x: 118,
          y: 210,
          tag: 'Cannot bypass',
        },
        {
          id: 'gate',
          label: 'AINEB Gate',
          sublabel: 'badge + taint + trap',
          kind: 'gateway',
          tone: 'green',
          x: 375,
          y: 210,
          tag: 'Checks every call',
          highlight: true,
        },
        {
          id: 'safe',
          label: 'Allowed Tools',
          sublabel: 'safe reads & edits',
          kind: 'upstream',
          tone: 'violet',
          x: 635,
          y: 105,
        },
        {
          id: 'human',
          label: 'Human Sign-Off',
          sublabel: 'money / risky writes',
          kind: 'identity',
          tone: 'amber',
          x: 635,
          y: 215,
        },
        {
          id: 'trap',
          label: 'Fake Room + Log',
          sublabel: 'catches data theft',
          kind: 'honeypot',
          tone: 'rose',
          x: 635,
          y: 330,
        },
      ],
      edges: [
        { id: 'ov-1', from: 'agent', to: 'gate', label: 'every action', packet: 'request' },
        { id: 'ov-2', from: 'gate', to: 'safe', label: 'safe -> allow', packet: 'control' },
        { id: 'ov-3', from: 'gate', to: 'human', label: 'risky -> ask human', dashed: true, packet: 'control' },
        { id: 'ov-4', from: 'gate', to: 'trap', label: 'leak -> trap + log', dashed: true, packet: 'alert' },
      ],
      legend: [
        { kind: 'request', label: 'AI agent request (forced through gate)' },
        { kind: 'control', label: 'Safe execution or human approval' },
        { kind: 'alert', label: 'Blocked or trapped in honeypot' },
      ],
    };
  }

  return {
    metrics: [
      { id: 'gw', label: 'Ph10+11 Suite', value: '153 / 153', tone: 'positive' },
      { id: 'rev', label: 'Revoke p50', value: '5.3 ms', tone: 'positive' },
      { id: 'tls', label: 'TLS + Redis', value: '17 + 19 OK', tone: 'positive' },
      { id: 'mut', label: 'Mutations', value: '111 / 112', tone: 'positive' },
    ],
    nodes: [
      {
        id: 'agent',
        label: 'Confined Agent',
        sublabel: 'eBPF C4 cgroup',
        kind: 'agent',
        tone: 'sky',
        x: 118,
        y: 210,
        tag: 'TLS 1.3 + PoP',
      },
      {
        id: 'gate',
        label: 'aineb-gateway',
        sublabel: 'TLS 1.3 · Redis 7 · G9',
        kind: 'gateway',
        tone: 'green',
        x: 375,
        y: 210,
        tag: '10 Fail-Closed Stages',
        highlight: true,
      },
      {
        id: 'safe',
        label: 'Upstream / MCP',
        sublabel: 'X-Aineb-* · no creds',
        kind: 'upstream',
        tone: 'violet',
        x: 635,
        y: 105,
      },
      {
        id: 'human',
        label: 'Step-Up / RA',
        sublabel: 'durable epoch push',
        kind: 'identity',
        tone: 'amber',
        x: 635,
        y: 215,
      },
      {
        id: 'trap',
        label: 'Honeypot + KMS',
        sublabel: 'signed hash chain',
        kind: 'honeypot',
        tone: 'rose',
        x: 635,
        y: 330,
      },
    ],
    edges: [
      { id: 'ov-1', from: 'agent', to: 'gate', label: 'HTTP/MCP + PoP', packet: 'request' },
      { id: 'ov-2', from: 'gate', to: 'safe', label: 'fresh conn (200)', packet: 'control' },
      { id: 'ov-3', from: 'gate', to: 'human', label: 'step-up / revoke', dashed: true, packet: 'control' },
      { id: 'ov-4', from: 'gate', to: 'trap', label: 'sink / KMS receipt', dashed: true, packet: 'alert' },
    ],
    legend: [
      { kind: 'request', label: 'Agent HTTP/MCP call confined by eBPF C4' },
      { kind: 'control', label: 'Verified allow, step-up, or RA sync' },
      { kind: 'alert', label: 'Canary honeypot sink & KMS receipt' },
    ],
  };
}
