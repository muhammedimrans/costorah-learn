import type { GateSimulationResult } from '../types/aineb';
import {
  EASY_LESSONS_PHASES_23_TO_33,
  EASY_MODULE_SUMMARY_PHASES_23_TO_33,
} from './easyModeDataPhases23to33';

export interface EasyStepContent {
  heading: string;
  analogyTitle: string;
  analogy: string;
  paragraphs: string[];
  takeaway: string;
  changes?: string[];
}

export interface EasyLessonContent {
  subtitle: string;
  objectives: string[];
  steps: Record<number, EasyStepContent>;
}

export const EASY_MODULE_SUMMARIES: Record<
  string,
  { easyBlurb: string; techBlurb: string }
> = {
  'containment-fundamentals': {
    easyBlurb:
      'Why locking doors beats guessing whether an AI was tricked, and why unknown requests must always be blocked.',
    techBlurb:
      'Deterministic L7+L4 containment vs. probabilistic classifiers, Envoy ext_proc/ext_authz hooks, and default 403 fail-closed routing.',
  },
  'identity-pop-replay': {
    easyBlurb:
      'How the AI gets an unforgeable ID badge from a central office and proves every request is fresh and meant for this door.',
    techBlurb:
      'Identity-Service Ed25519 postcard tokens (closing T14), gateway-bound PoP (closing T16), and atomic 11 s nonce stores.',
  },
  'revocation-and-cutoff': {
    easyBlurb:
      'How an instant emergency stop shuts down a rogue AI across thousands of connections in milliseconds.',
    techBlurb:
      'Signed push revocation (5.3 ms p50), 300 ms partition stale-fencing, durable RA restart, and Linux 6.18 SOCK_DESTROY cutoff.',
  },
  'kernel-bypass-memory': {
    easyBlurb:
      'Locking every hidden side window in Linux so an AI cannot sneak around the gate, plus fact-checking memory claims.',
    techBlurb:
      'Linux 6.18 task-aware cgroup-root eBPF policy (C0->C4) closing UDP/QUIC/IPv6/inherited FDs and IMP-06 BPF map memory audit.',
  },
  'taint-risk-containment': {
    easyBlurb:
      'Tracking when an AI reads untrusted content, asking humans before big actions, and hiding secret traps to catch thieves.',
    techBlurb:
      'Gateway-owned Taint/IFC, 4-mode monotonic Risk State Machine, single-use approvals, encoded canary tripwires, Honeypot Sink, and signed action receipts.',
  },
  'evidence-and-horizon': {
    easyBlurb:
      'Seeing the real Rust gateway with TLS 1.3 and shared Redis 7 run live, how we tried to break it 382 ways, and what is still open.',
    techBlurb:
      'Phase 10–11 Rust binaries (101 E2E, 16 smoke, 19 Redis 7, 17 TLS 1.3), 380/382 total mutation proof, IMP-01–06 verdicts, and transition to Phases 12–19.',
  },
  'pq-ha-enterprise-tools': {
    easyBlurb:
      'Quantum-resistant locks, backup emergency-stop servers that never drop out, real company logins, web-attack firewalls, and automatic safety scanners.',
    techBlurb:
      'Phase 12–13: aws-lc-rs X25519MLKEM768 PQ TLS (27/27), 3-node Raft RA (39+13), aineb-idsvc + SPIRE 1.11 (103/103), Coraza CRS v4 WAF (30/30), scanner, deployer & live attacker.',
  },
  'mcp-frost-lifecycle-console': {
    easyBlurb:
      'Tool rug-pull locks, shared-key kill switches, rootless sandboxes, finding hidden agents, honest AI-detector tests, a 7-host network lab, and the live web Console + Setup Wizard.',
    techBlurb:
      'Phase 14–19: MCP pinning, Txn-Token, FROST 2-of-3, Biscuit, aineb-run, Merkle/ML-DSA-65, SSF lifecycle & discovery, InjecAgent/BIPIA eval, SaaS tiers, 7-host lab + fuzzer, Management API, Console v1 & Setup Wizard.',
  },
  'cloud-integrations-console-v2': {
    easyBlurb:
      'The 14-screen Console redesign, live laptop scanning, and proving every pending test for real on separate Google Cloud VMs, GKE Kubernetes, Google Sign-In, OPA, Envoy, and Meta Prompt Guard 2.',
    techBlurb:
      'Phase 20–22: Releases (21/21), hostd+attack (26/26), Traffic/Grafana/14-screen Console (17/17), GCP 3-zone Raft/FROST (56/56), Redis (19/19), WAN (26/26), ILB 4,315 req/s + drain, C6 ingress (13/13), OpenSSL 3.5 PQ (18/18), GKE Tetragon (14/14), Google+SPIRE (8/8), OPA (14/14), Envoy (13/13), Prompt Guard 2 (9/9).',
  },
  'v2-projects-isolation': {
    easyBlurb:
      'Giving every team in your company its own locked project space with two-person rule checks, private approvers, phone-ready Console screens, and the projects service — all seven milestones now finished and merged.',
    techBlurb:
      'Costorah v2: Projects (design PR #29, M1–M7 merged by PR #30 on 12 Dec): 5 roles, computed Tightens/Loosens/High diff risk, aineb-projects hash-chained service, gateway (project, prefix) isolation, connect-time SSRF guard, per-project audit chains, Google Cloud lab 54/54.',
  },
  'phases-23-33-hardening': EASY_MODULE_SUMMARY_PHASES_23_TO_33,
};

export const EASY_LESSONS: Record<string, EasyLessonContent> = {
  'why-containment-beats-detection': {
    subtitle:
      'Why we lock the doors around an AI agent instead of trying to guess whether someone tricked it.',
    objectives: [
      'Understand the difference between guessing bad text (Bivalve) and controlling what an AI can actually do (AINEB)',
      'See why we must watch the answers coming back from tools, not just outgoing requests',
      'Learn how the computer’s OS lock and the security checkpoint work together',
    ],
    steps: {
      1: {
        heading: 'Why guessing if a message is tricky is never enough',
        analogyTitle: 'Think of a bouncer vs. a locked vault',
        analogy:
          'A bouncer who guesses who looks suspicious will eventually let a clever con artist slip past. A locked vault door only opens for authorized keys — even if the visitor is a great actor.',
        paragraphs: [
          'Traditional AI filters read text and try to guess whether a prompt is an attack. Attackers can reword or scramble messages until the filter guesses wrong.',
          'Costorah AINEB takes a stronger approach: assume the AI can be tricked, and strictly control which tools, files, and actions the AI is allowed to touch.',
        ],
        takeaway:
          'Guessing catches some attacks; locking down what actions are possible stops the rest.',
      },
      2: {
        heading: 'Watching both what the AI asks and what it reads back',
        analogyTitle: 'Checking incoming mail, not just outgoing envelopes',
        analogy:
          'Most hidden AI traps arrive inside web pages, emails, or database records the AI reads — not in the user’s first question.',
        paragraphs: [
          'A checkpoint that only inspects outgoing requests misses hidden traps hiding inside tool replies.',
          'Costorah AINEB inspects both directions: it checks identity on the way out and tags untrusted data on the way back in so the AI is treated cautiously afterward.',
        ],
        takeaway:
          'You have to watch tool responses because that is where prompt injections sneak in.',
        changes: [
          'Checks identity before every tool call',
          'Marks the session as "touched untrusted data" when outside replies come back',
        ],
      },
      3: {
        heading: 'One clear checkpoint + a locked hallway around the AI',
        analogyTitle: 'One guarded door instead of breaking open sealed envelopes',
        analogy:
          'Instead of cutting open private encrypted tunnels everywhere, you build one hallway with locked walls so every tool call walks cleanly through the front security desk.',
        paragraphs: [
          'The Linux operating system lock forces all of the AI’s network traffic to go to Costorah AINEB and nowhere else.',
          'At the front desk, structured tool calls (like MCP over HTTP) are easy to inspect safely without fragile network spying.',
        ],
        takeaway:
          'OS lock = "no sneaking out the side window." Gateway = "check every action clearly."',
      },
    },
  },

  'fail-closed-by-construction': {
    subtitle:
      'Why a security gate must lock shut when anything breaks or looks unfamiliar.',
    objectives: [
      'Understand why "fail open" quietly lets traffic through during a glitch',
      'See why unknown destinations must always get an automatic "No"',
      'Learn how grouping permissions keeps routing fast and simple',
    ],
    steps: {
      1: {
        heading: 'Never leave the door unlocked when the badge reader glitches',
        analogyTitle: 'A bank door during a power outage',
        analogy:
          'If a bank vault’s badge scanner loses power, you want the door to stay locked — never swing wide open and let everyone walk in.',
        paragraphs: [
          'Many web proxies default to "allow" if an auth check times out or a route header is missing. That single mistake turns a tiny hiccup into a full security bypass.',
          'Costorah AINEB is built to fail closed: if the checker is unreachable, confused, or missing a header, the request is denied immediately.',
        ],
        takeaway:
          'When in doubt, a security gate must always say NO.',
      },
      2: {
        heading: 'Default "No" fallback plus clean permission groups',
        analogyTitle: 'Color-coded visitor badges instead of custom locks per person',
        analogy:
          'Instead of installing a separate door lock for every single employee, buildings use a handful of clear access levels (Visitor, Staff, Vault) and deny anyone without a matching badge.',
        paragraphs: [
          'Every unknown path hits a hard default-deny wall (403/404) so nothing ever accidentally slips through to a real backend server.',
          'Agents are grouped into simple network permission classes instead of per-agent routing sprawl, keeping configuration tiny and easy to verify at startup.',
        ],
        takeaway:
          'Default deny catches mistakes; small permission groups keep rules simple and fast.',
        changes: [
          'Auth glitches immediately deny requests instead of passing them through',
          'Unlisted destinations always hit an explicit blocked response',
        ],
      },
    },
  },

  'identity-signed-tokens-pop': {
    subtitle:
      'Why an AI agent must never print its own ID badge, and how real cryptographic badges work.',
    objectives: [
      'See why letting an AI sign its own badge lets a hijacked AI impersonate anyone',
      'Understand how a central badge office + per-request signature work together',
      'Review how 24 real forgery attacks all got blocked with zero slips',
    ],
    steps: {
      1: {
        heading: 'Why an AI cannot be trusted to write its own permission slip',
        analogyTitle: 'Never let a student sign their own hall pass',
        analogy:
          'If a student carries the principal’s rubber stamp in their backpack, they can write "Authorized by Principal" on any note they want.',
        paragraphs: [
          'In an older design, the AI agent held the key that signed which human it represented. If an attacker hijacked the AI, they could claim to be the CEO or an admin.',
          'In Costorah AINEB, the AI never gets to write who delegated it or what permissions it holds.',
        ],
        takeaway:
          'Only a trusted central Identity Service can declare who authorized an AI agent.',
      },
      2: {
        heading: 'Two signatures: a passport from headquarters + a fresh stamp per trip',
        analogyTitle: 'Government passport + live signature at the counter',
        analogy:
          'Headquarters prints your tamper-proof passport with your photo (public key) and allowed zones. Every time you ask for a tool, you sign that exact request with your matching private key.',
        paragraphs: [
          'The central Identity Service signs a tiny binary badge listing the human delegator, permission group, and the AI’s public key. There is no "pick your own encryption algorithm" trick for hackers to abuse.',
          'Then for each individual request, the AI signs the exact URL, action, and payload so nobody can tamper with the message in transit.',
        ],
        takeaway:
          'Central office vouches for who you are; per-request proof proves this exact call came from you.',
        changes: [
          'Only the Identity Service can sign human names and permission classes',
          'Tiny fixed-format badges block classic token-parsing tricks',
        ],
      },
      3: {
        heading: 'Battle-tested against 24 real forgery tricks',
        analogyTitle: 'Testing every fake ID trick at the gate',
        analogy:
          'Engineers tried expired badges, altered names, duplicate headers, oversized junk, and stolen keys — 61 test variations in all.',
        paragraphs: [
          'All 24 attack families (61 sub-tests) were run against the compiled Rust verifier: zero attacks got through, and every single one returned the exact right rejection code.',
          'Even better, when we deliberately broke the checks during testing, the tests immediately caught the breakage.',
        ],
        takeaway:
          'Every single identity forgery attack failed cleanly in real compiled code.',
      },
    },
  },

  'cross-gateway-replay-defense': {
    subtitle:
      'Stopping an attacker from copying a valid request and replaying it on a second server.',
    objectives: [
      'Understand what a replay attack is in plain language',
      'See how locking each request to a specific gateway + one-time serial number stops copies',
      'Learn why the gate locks closed if the shared serial-number tracker goes offline',
    ],
    steps: {
      1: {
        heading: 'What happens if a hacker copies a valid request?',
        analogyTitle: 'Photocopying a concert ticket to use at Gate B',
        analogy:
          'If Gate A and Gate B don’t share a scanned-ticket list, someone can photocopy a real ticket and walk through both gates before the ticket expires.',
        paragraphs: [
          'Even with strong signatures, if a request isn’t tied to one specific gateway group and tracked across replicas, an attacker who captures it could replay it somewhere else within seconds.',
          'Testing revealed this exact gap when a single server only tracked recent request IDs in its own private memory.',
        ],
        takeaway:
          'A valid signature is not enough if the same signed request can be played twice.',
      },
      2: {
        heading: 'Lock the ticket to the door and punch it once in a shared ledger',
        analogyTitle: 'Door-stamped tickets + instant shared scanner',
        analogy:
          'Every ticket now says "Valid ONLY at Gate Group North" and carries a unique serial number. The moment any scanner punches that number, every other gate rejects copies — and if the scanner network goes offline, the gates stay locked.',
        paragraphs: [
          'Costorah AINEB includes the target gateway ID inside the AI’s request signature, so replaying it at another gateway fails immediately.',
          'A shared atomic one-time-number store tracks each serial number for 11 seconds. When 16 concurrent threads raced to replay the same request at once, exactly 1 succeeded and all 15 duplicates were blocked.',
        ],
        takeaway:
          'Every request works once, at one intended gateway, and fails closed if the tracker is down.',
        changes: [
          'Request signature is locked to the target gateway ID',
          '16-way race test: 1 allowed, 15 replays blocked every time',
          'Tracker outage automatically denies traffic instead of guessing',
        ],
      },
    },
  },

  'revocation-push-and-fencing': {
    subtitle:
      'How an emergency stop kills thousands of open connections in milliseconds and stays safe if a server loses contact.',
    objectives: [
      'See how instant push revocation beats slow file polling',
      'Understand the 300-millisecond "silence lock" when a gateway loses contact with headquarters',
      'Learn why saving revocation history on disk prevents dangerous resets after a restart',
    ],
    steps: {
      1: {
        heading: 'Pulling the emergency brake across 6,000 open connections in 5.3 ms',
        analogyTitle: 'Deactivating a hotel keycard from the front desk instantly',
        analogy:
          'Instead of waiting for every floor to check a paper list once a minute, the front desk broadcasts a signed alert that immediately locks the revoked guest’s doors without bothering any other guests.',
        paragraphs: [
          'An operator can revoke a single badge, an entire AI agent, or a human delegator. The Revocation Authority pushes a signed update directly to every gateway.',
          'In real TCP tests across 8 gateways, 6,000 open connections belonging to the revoked agent were closed in a median of 5.3 milliseconds, while 200 innocent bystander connections stayed completely untouched.',
        ],
        takeaway:
          'Instant push cuts off a rogue AI in milliseconds without disrupting anyone else.',
      },
      2: {
        heading: 'What if a gateway gets cut off — or the authority restarts?',
        analogyTitle: 'Dead-man’s switch + permanent logbook',
        analogy:
          'If a guard’s radio goes silent for 0.3 seconds, the guard locks the doors until radio contact is restored and all missed alerts are read. And if headquarters restarts, it reloads its permanent logbook so old revocations are never forgotten.',
        paragraphs: [
          'If a network glitch cuts a gateway off from the Revocation Authority for 300 ms, the gateway trips its stale fence: it drops all open sessions and blocks new ones until it reconnects and catches up (99.6 ms after healing).',
          'The Revocation Authority also writes its history to disk, and gateways refuse traffic if the authority’s version number ever moves backward.',
        ],
        takeaway:
          'A disconnected gateway locks shut rather than honoring revoked agents, and restarts never erase revocations.',
        changes: [
          'Stale fence locks disconnected gateways at 300.6 ms',
          'Authority reloads its durable log across restarts cleanly',
          'Gateways refuse traffic if revocation history rolls backward',
        ],
      },
    },
  },

  'kernel-ebpf-socket-cutoff': {
    subtitle:
      'How the Linux operating system itself freezes and severs a rogue AI’s network sockets in under 3 milliseconds.',
    objectives: [
      'Understand why stopping packets at the OS level matters if a connection is already open',
      'See the 2-step OS cutoff: freeze packets in 0.17 ms, destroy sockets in 2.6 ms',
      'Know what has been tested on Linux 6.18 and what still needs production porting',
    ],
    steps: {
      1: {
        heading: 'Step 1: Flip one OS switch to freeze outgoing traffic instantly',
        analogyTitle: 'Shutting off the water main to one apartment',
        analogy:
          'Even if every faucet in that apartment is already wide open, shutting one valve stops the water immediately without touching any neighbor’s pipes.',
        paragraphs: [
          'Inside Linux, an eBPF program inspects outgoing packets from the AI’s container group. Flipping one entry in a kernel map blocks new packets immediately.',
          'Across 30 live connections on Linux 6.18, only 3 in-flight packets slipped out within 0.17 milliseconds, while all 10,901 bystander packets arrived safely.',
        ],
        takeaway:
          'One kernel switch stops a rogue agent’s network traffic in under a fifth of a millisecond.',
      },
      2: {
        heading: 'Step 2: Force-close the lingering connections cleanly',
        analogyTitle: 'Hanging up every phone line in that room',
        analogy:
          'Blocking packets stops new data, and calling Linux’s socket destroyer hangs up all 30 open connections in a median of 2.6 milliseconds.',
        paragraphs: [
          'After freezing packets, the kernel sends a clean socket-destroy command so the AI cannot hold onto zombie connections waiting for the switch to flip back.',
          'We are transparent about lab limits: this ran on a real Linux 6.18 kernel using a Python test rig, and still needs to be ported into a compiled Rust system daemon.',
        ],
        takeaway:
          'Freeze first (0.17 ms), hang up sockets second (2.6 ms) — verified on real Linux 6.18.',
        changes: [
          '30 / 30 active TCP sockets forcefully closed in 2.6 ms median',
          'Zero impact on innocent neighbor processes',
        ],
      },
    },
  },

  'closing-kernel-network-bypasses': {
    subtitle:
      'How we tested 18 ways an AI might try to sneak past the Linux lock — and closed them one by one.',
    objectives: [
      'See why blocking only standard web (TCP) traffic leaves side doors open',
      'Understand how checking the process’s container group at Linux root closes inherited-socket tricks',
      'Know the 2 remaining root-only tricks and why agents must never run as root',
    ],
    steps: {
      1: {
        heading: 'Finding every side window a clever agent could climb through',
        analogyTitle: 'Locking the front door but forgetting the basement window',
        analogy:
          'A naive firewall only blocks regular TCP connections. A clever rogue program simply switches to UDP, QUIC, IPv6, or raw sockets and slips right outside.',
        paragraphs: [
          'We built a real attack rig testing 18 network escape techniques on Linux 6.18. The basic version left 9 escapes open.',
          'By adding hooks for IPv6, UDP/QUIC datagrams, and socket creation, we cut escapes down from 9 -> 8 -> 5 -> 4 — until only pre-opened inherited sockets remained.',
        ],
        takeaway:
          'Blocking TCP alone is not enough — real confinement must cover UDP, QUIC, IPv6, and socket creation.',
      },
      2: {
        heading: 'Closing the inherited-socket loophole with task-aware Linux hooks',
        analogyTitle: 'Checking who holds the key, not just which room the door was built in',
        analogy:
          'Even if a helper was handed an already-open phone line before entering the locked room, the final Linux policy checks who is trying to speak right now and blocks it.',
        paragraphs: [
          'Design C4 attaches 5 eBPF checks at the Linux cgroup root and inspects the calling task’s identity. That closes inherited sockets too, leaving 0 escapes for any normal unprivileged AI agent.',
          'The only 2 remaining vectors require full root administrator privileges — which an AI agent must never be given. (Note: IPv6 logic passed 16/16 kernel tests, though live IPv6 wire tests still need an IPv6-enabled host.)',
        ],
        takeaway:
          'Unprivileged AI agents have zero network escape paths under policy C4.',
        changes: [
          'Escapes reduced from 9 down to 0 for normal unprivileged agents',
          'Prevents agents from detaching the firewall or escaping their container group',
        ],
      },
    },
  },

  'bpf-map-memory-fact-check': {
    subtitle:
      'How real Linux measurements caught an overly optimistic memory claim and found a better 6 MB setting.',
    objectives: [
      'Understand why we measure every claim on a real machine instead of trusting estimates',
      'See why "no pre-allocation" saves memory when empty, but actually costs more memory when full',
      'Learn the practical right-sized rule: 65,536 entries in 6 MB at 82 nanoseconds',
    ],
    steps: {
      1: {
        heading: 'Fact-checking an earlier memory claim against real Linux 6.18',
        analogyTitle: 'Weighing a suitcase on a real scale instead of guessing',
        analogy:
          'An earlier report promised turning off memory pre-allocation would always shrink RAM by 83%. When we actually filled the table on Linux 6.18, it used MORE memory and ran twice as slow.',
        paragraphs: [
          'When a 1-million-entry kernel table is empty, turning off pre-allocation drops RAM from 96 MB to 16 MB. That part is true.',
          'When the table actually fills up, however, the "no pre-allocation" version climbs to 104 MB (more than the 96 MB original!) and inserts entries twice as slowly.',
        ],
        takeaway:
          'Always measure under real load — empty-table benchmarks can mislead you.',
      },
      2: {
        heading: 'The real sweet spot: size the table to what you actually need',
        analogyTitle: 'Buying a sturdy 4-seat car instead of an empty 40-seat bus',
        analogy:
          'Most hosts never track a million active agent flows at once. Sizing the pre-allocated table to 65,536 entries uses just 6 MB of RAM (94% less!) and answers lookups in 82 nanoseconds.',
        paragraphs: [
          'Right-sizing a pre-allocated table to 65,536 entries gives you predictable low memory (6 MB), tiny creation time (0.8 ms), and blazing-fast 82-nanosecond lookups.',
          'Only reserve non-preallocated mode for rare, giant, mostly empty tables.',
        ],
        takeaway:
          'Right-sizing to 64K pre-allocated entries beats blind tuning on both RAM and speed.',
      },
    },
  },

  'taint-ifc-risk-state-machine': {
    subtitle:
      'Stopping the "lethal trifecta" of data theft automatically, without trusting the AI to report its own state.',
    objectives: [
      'Learn what the "lethal trifecta" is in plain English',
      'Understand the 4 escalating safety modes: Open -> Narrow -> Quarantine -> Closed',
      'See how human approvals are tied to one exact action and automatically expire if new untrusted data arrives',
    ],
    steps: {
      1: {
        heading: 'Tracking "dirty hands" on the server side',
        analogyTitle: 'Washing-hands rule tracked by a supervisor',
        analogy:
          'Once a chef touches raw ingredients (untrusted website or email) AND opens the safe (private customer files), the supervisor automatically blocks them from mailing packages outside without a manager’s sign-off.',
        paragraphs: [
          'The "lethal trifecta" happens when an AI has (1) read untrusted external content, (2) accessed private data, and (3) tries to take an irreversible or external action.',
          'Costorah AINEB tracks both flags inside the gateway — never inside the AI’s prompt — so a tricked AI can never erase its own warning flags.',
        ],
        takeaway:
          'Even if a prompt injection completely fools the AI, the gateway still remembers what untrusted data it touched.',
      },
      2: {
        heading: 'Four safety gears: Open, Narrow, Quarantine, Closed',
        analogyTitle: 'Automatic security lockdown levels',
        analogy:
          'Normal browsing runs in Open. Suspicious signals shift down to Narrow (extra approvals needed, relaxes after 5 calm minutes). Caught stealing locks into Quarantine or Closed until a human unlocks it.',
        paragraphs: [
          'Every tool route has an action level: Read, Reversible Write, Irreversible Write, or Money. Combining that with the session’s risk gear deterministically decides Allow, Ask Human, Honeypot Trap, or Deny.',
          'Only Narrow relaxes automatically after 300 quiet seconds. Quarantine and Closed stay locked until a human operator inspects and resets them.',
        ],
        takeaway:
          'Risk only steps up automatically; severe lockdowns always require a real human to unlock.',
        changes: [
          'Narrow relaxes after 300 calm seconds; Quarantine & Closed require human reset',
        ],
      },
      3: {
        heading: 'Human approvals locked to one exact action',
        analogyTitle: 'Signing a filled-out check, never a blank check',
        analogy:
          'When a human approves a $50 vendor payment, their signature covers that exact payee and amount — and becomes void if the AI reads a new suspicious webpage before sending it.',
        paragraphs: [
          'Human step-up approvals are single-use and cryptographically tied to the exact action hash, session ID, and current taint state.',
          'If a hijacked AI tries to swap the destination, reuse an old approval, or sneak in new untrusted text first, the gateway rejects the approval immediately.',
        ],
        takeaway:
          'Every human sign-off applies to one exact action and expires if the situation changes.',
      },
    },
  },

  'canaries-honeypot-audit-receipts': {
    subtitle:
      'Planting invisible marked bills inside private files, diverting thieves into a fake room, and keeping tamper-proof receipts.',
    objectives: [
      'See how invisible "canary" tripwires catch data theft even when scrambled into Base64 or Hex',
      'Understand why a fake-success Honeypot room stops thieves safely without tipping them off',
      'Learn how tamper-proof receipts prove exactly what happened during an incident',
    ],
    steps: {
      1: {
        heading: 'Marked bills + a decoy room that protects your real servers',
        analogyTitle: 'Dye-pack bank bills + a dummy vault',
        analogy:
          'Costorah AINEB slips invisible unique codes into private files the AI reads. If those codes ever appear in an outgoing message — even encoded in Base64 or hex — the gateway quietly routes the AI into a fake room that replies "200 OK" while your real servers stay untouched.',
        paragraphs: [
          'Canaries have near-zero false alarms because normal traffic has no reason to echo a hidden secret token.',
          'The moment a canary triggers, the real upstream server receives 0 calls, the session locks into Quarantine, and security teams capture the attacker’s exact payload. (Honest limit: split or encrypted leaks aren’t caught by canaries alone — that’s why taint tracking and eBPF sit alongside them.)',
        ],
        takeaway:
          'Canaries catch stealthy leaks with near-zero false alarms and trap attackers safely in a decoy room.',
      },
      2: {
        heading: 'Tamper-proof signed receipts for every single decision',
        analogyTitle: 'Numbered, wax-sealed ledger pages',
        analogy:
          'Every time the gate allows, blocks, or traps a request, it writes a numbered receipt linked to the previous page and seals it with a dedicated vault key. Ripping out or editing any old page breaks the chain immediately.',
        paragraphs: [
          'Receipts are signed with a dedicated audit key (never the web server’s TLS key) and record who delegated the AI, what it tried to do, what taint flags were active, and why the gate decided as it did.',
          'Sensitive details are protected with a per-tenant secret HMAC so logs stay private without becoming guessable.',
        ],
        takeaway:
          'You get cryptographic proof of every AI decision — not just a guess that the input looked fine.',
      },
    },
  },

  'phase10-rust-gateway': {
    subtitle:
      'Putting every piece together into three real compiled Rust programs tested end-to-end over live network sockets.',
    objectives: [
      'Follow the 9 safety checks every request passes through inside the real Rust gateway',
      'See how strict web parsing, one-identity-per-connection, and default-deny routes block 22 real web attacks',
      'Watch all three real programs stay safe even when the Revocation Authority restarts mid-flight',
    ],
    steps: {
      1: {
        heading: 'Inside the real Rust gateway: 9 checks before touching any tool',
        analogyTitle: 'A 9-station airport security lane built in compiled Rust',
        analogy:
          'Earlier phases built each scanner separately. Phase 10 bolted all 9 scanners into one real compiled Rust checkpoint (`aineb-gateway`) that speaks live HTTP over TCP.',
        paragraphs: [
          'Every incoming request passes 9 checks in strict order: (1) strict HTTP parser blocking 22 request-smuggling and slowloris tricks, (2) badge & signature verification, (3) revocation check, (4) one identity locked per network connection, (5) speed limit (50 req/sec), (6) default-deny route list (unknown paths get 404), (7) taint/approval/canary rules, (8) fresh upstream connection with credentials stripped, and (9) signed disk audit log.',
          'All 101 live TCP checks passed — including 160 simultaneous forged/replayed requests where zero got through.',
        ],
        takeaway:
          'This is no longer a diagram on paper — it is a real compiled Rust gateway passing 101/101 live TCP tests.',
      },
      2: {
        heading: 'Three real programs running together — even through a restart',
        analogyTitle: 'Running a live fire drill with headquarters rebooting in the middle',
        analogy:
          'We launched the real gateway, the real revocation server, the operator CLI tool, and a real upstream server — then restarted the revocation server mid-test to prove nothing broke or got forgotten.',
        paragraphs: [
          'All 16 real-binary checks passed: the gateway refused to open until synced with the authority, stripped credentials before calling upstream, blocked revoked agents immediately, and reloaded saved revocations cleanly after the restart.',
          'Public error messages stay intentionally brief ("unauthorized") so attackers don’t learn hints, while the full reason goes straight into the signed audit log.',
        ],
        takeaway:
          'The compiled binaries work together end-to-end and stay fail-closed through restarts.',
        changes: [
          '16 / 16 multi-process binary smoke checks passed',
          'Authority restarts preserve revocation history cleanly',
          'Minimal public 401 errors avoid leaking clues to attackers',
        ],
      },
    },
  },

  'phase11-redis-tls': {
    subtitle:
      'How Phase 11 added shared cross-server replay protection on real Redis 7 and encrypted TLS 1.3 doors directly into the Rust gateway.',
    objectives: [
      'Understand how a shared Redis ledger stops stolen requests from being replayed at a second gate — even if Redis restarts',
      'See how a deliberate break test caught a read-only Redis edge case and forced a fail-closed 503 check',
      'Learn how TLS 1.3 encryption, optional client certificates, slow-handshake cutoffs, and loopback admin locks protect the doorway',
    ],
    steps: {
      1: {
        heading: 'A shared ticket puncher (Redis 7) that even survives a sudden reboot',
        analogyTitle: 'Shared stadium turnstiles with an automatic fire-drill pause',
        analogy:
          'If two gates only keep paper lists in their own booths, someone could scan a ticket at Gate A and reuse it at Gate B. Connecting both gates to one real Redis 7 computer means Gate B instantly rejects the copy — and if Redis suddenly reboots and forgets its memory, both gates automatically lock shut for 11 seconds until every old ticket expires.',
        paragraphs: [
          'All 19 checks passed against a real Redis 7 server: replays across two gateway copies were blocked, 16 simultaneous threads trying to double-spend one request only got 1 through, and loopback speed stayed right around 2.1 ms.',
          'If Redis goes offline, rejects writes (read-only mode — an edge case caught by mutation testing!), or restarts with a brand-new server ID, every gateway fails closed with HTTP 503 instead of guessing.',
        ],
        takeaway:
          'Shared Redis stops cross-server replays, and automatic restart blackouts make sure a wiped memory never re-opens old requests.',
      },
      2: {
        heading: 'Encrypted TLS 1.3 doors, optional client badges & loopback admin lock',
        analogyTitle: 'Armored tunnel + verified building pass',
        analogy:
          'Phase 11 wrapped the gateway doorway in modern TLS 1.3 encryption so eavesdroppers cannot read traffic, older weak TLS 1.2 or plain HTTP callers are slammed shut, silent slow callers are hung up in 1.4 seconds, and hitting "Revoke" cuts an active encrypted connection immediately.',
        paragraphs: [
          'All 17 TLS checks passed: plain HTTP, garbage packets, TLS 1.2 clients, and missing or wrong-CA client certificates (in mutual TLS mode) were all refused. Bad certificate files stop the server from starting, and the admin port refuses to listen on public networks unless explicitly unlocked.',
          'Honest limits still open: the current crypto library does not yet include post-quantum key exchange, mutual TLS checks who may connect but is not yet tied to the agent’s token name, and rotating a certificate requires a restart.',
        ],
        takeaway:
          'The gateway now speaks strict TLS 1.3 + optional mTLS natively, with every remaining crypto gap tracked openly.',
        changes: [
          '19 / 19 real Redis 7 checks & 17 / 17 TLS 1.3 checks passed',
          '13 / 13 new Phase 11 break-checks (7 Redis + 6 TLS/admin) caught',
          'Slow silent handshakes cut off in 1.41 s; revocation cuts active TLS live',
        ],
      },
    },
  },

  'mutation-testing-honest-limits': {
    subtitle:
      'How we deliberately broke our own defenses 112 ways to prove our tests actually work — and the exact gaps still open after Phase 11.',
    objectives: [
      'Understand mutation testing in plain language ("testing the tests") across all 8 groups (111/112 caught)',
      'Learn the 3 simple rules that keep engineering claims honest',
      'See clearly what Phase 11 finished (Redis 7 & TLS 1.3) versus what still needs production hardening',
    ],
    steps: {
      1: {
        heading: 'Breaking the code 112 ways on purpose to verify the tests',
        analogyTitle: 'Testing smoke alarms by lighting real smoke',
        analogy:
          'A green dashboard means nothing if the alarm battery is dead. We deliberately broke 112 individual security checks one by one — including 7 Redis and 6 TLS/admin checks in Phase 11 — to make sure the test suite screamed every time.',
        paragraphs: [
          '111 out of 112 deliberate breakages were caught immediately across all 8 groups: gateway server (35/35), Redis replay store (7/7), TLS & admin guard (6/6), revocation persistence (6/6), IPv6 logic (4/4), taint/risk/canaries (23/23), revocation push (12/12), and token/replay checks (18/19).',
          'This discipline caught 3 real test blind spots during development — including read-only Redis handling (`N1`) and catching up after an authority restart (`Q6`) — and every single one was fixed with a new test.',
        ],
        takeaway:
          '111 / 112 caught proves the tests genuinely guard the code rather than rubber-stamping it.',
      },
      2: {
        heading: 'Honest engineering: what Phase 11 finished vs. what is still open',
        analogyTitle: 'Checking off finished rooms while keeping the rest of the punch list visible',
        analogy:
          'Phase 11 checked off two huge items — shared Redis replay protection and TLS 1.3 encryption — while keeping every remaining gap written in plain sight until built and measured.',
        paragraphs: [
          'Still open before full production: post-quantum TLS key exchange, tying mTLS certificates directly to agent token identity, hot-reloading certificates without restart, redundant high-availability Redis and Revocation Authorities, hardware HSM/TPM key vaults, multi-machine network tests, live IPv6 wire tests, Envoy testing, and porting the Linux C eBPF script to Rust.',
          'Every claim follows our 3 honesty rules: no PASS without a result file, every defense gets a deliberate-break test, and open gaps stay visible until closed.',
        ],
        takeaway:
          'Trust comes from proving what works AND honestly naming what isn’t built yet.',
      },
    },
  },

  'unified-gateway-and-horizon': {
    subtitle:
      'Where Costorah AINEB goes next after Phase 11: post-quantum TLS, redundant authorities, deeper tool rules, and benchmark testing.',
    objectives: [
      'See the immediate post-Phase-11 checklist (post-quantum TLS, mTLS identity bind, HA authority, hardware keys, multi-machine lab)',
      'Understand next-generation upgrades like Biscuit tokens, Cedar policies, and MCP tool pinning',
      'Learn how AgentDojo benchmarks will measure real-world security and speed',
    ],
    steps: {
      1: {
        heading: 'Next up: post-quantum TLS, redundant servers & fine-grained tool rules',
        analogyTitle: 'Upgrading the locks and checking every item in the cart',
        analogy:
          'Now that TLS 1.3 and shared Redis 7 are working, the next layer upgrades TLS to post-quantum math, ties client certificates to agent identities, adds backup Revocation Authorities, and checks exact tool arguments (Cedar policies) plus tool-definition locking (MCP pinning).',
        paragraphs: [
          'Immediate next engineering steps: post-quantum TLS (`aws-lc-rs`), binding mTLS certs to token identities, high-availability Revocation Authority failover, HSM/TPM key storage, and real multi-machine load tests.',
          'On top of that, P1 upgrades add offline-narrowed Biscuit tokens, WebAuthn hardware-key human approvals ("sign what you see"), and argument-level firewalls.',
        ],
        takeaway:
          'With TLS 1.3 and shared Redis verified, next comes post-quantum transport, high availability, and finer tool-level rules.',
      },
      2: {
        heading: 'What stays on the field-rollout checklist',
        analogyTitle: 'Tested in the simulator — next is live highway testing',
        analogy:
          'Everything now runs together on one multi-host test bench and in a one-command Docker trial. The final step is running it across separate real servers with hardware key vaults and an outside security audit.',
        paragraphs: [
          'Phases 12 through 19 turned the roadmap into real, tested software: quantum-safe locks, backup kill-switch servers, company logins, web firewalls, MCP tool locks, SaaS agent guards, and a 7-screen web console.',
          'What remained after Phase 19 was field validation on separate machines, hardware key vaults, real company login tenants, phone/security-key approvals and an outside penetration test. Update, 21 December 2026: separate cloud machines, a real Microsoft login and one-tap passkey approvals are now done; cloud vaults are tested only with stand-ins, and the outside penetration test is still to come (see Module 11).',
        ],
        takeaway:
          'Explore Modules 07 and 08 next to see every Phase 12–19 upgrade in plain English.',
        changes: [
          'Core Phases 12–19 features are built, tested, and reproducible via reproduce.sh',
        ],
      },
    },
  },
  'phase12-pq-tls-ha-raft': {
    subtitle:
      'Upgrading the tunnel to resist future quantum computers and running 3 backup kill-switch servers so one crash never breaks security.',
    objectives: [
      'Understand how hybrid quantum-safe encryption protects today’s traffic from future decryption',
      'See how a 3-server Raft team keeps the emergency kill switch alive even if a leader crashes',
      'Know what happens if two servers fail (safe emergency lock) and how fast the team recovers',
    ],
    steps: {
      1: {
        heading: 'Quantum-safe double locks on every encrypted tunnel',
        analogyTitle: 'Putting two different padlocks on the same armored truck',
        analogy:
          'Even if someone records encrypted traffic today and waits years for a quantum computer to pick the first padlock, the second quantum-resistant padlock still keeps the cargo unreadable.',
        paragraphs: [
          'Phase 12 upgraded the gateway’s encryption engine so every TLS 1.3 connection can use a hybrid lock (`X25519 + ML-KEM-768`) with virtually zero extra delay (~2.2 ms on loopback).',
          'Teams can start in `hybrid_preferred` mode, watch the live `/metrics` counters, and switch to `hybrid_required` once all callers support it. (All 27 TLS checks pass, and 11 deliberate breakages were caught.)',
        ],
        takeaway:
          'Hybrid TLS 1.3 protects captured traffic against "record now, decrypt later" quantum threats.',
      },
      2: {
        heading: 'A 3-server kill-switch team that never loses a ban',
        analogyTitle: 'Three bank managers voting before locking a vault',
        analogy:
          'Instead of relying on one server that could crash, three Revocation Authority servers vote using Raft. As long as two agree and write the ban to disk, losing one server barely causes a blip.',
        paragraphs: [
          'If the leader server is killed mid-flight, the remaining two elect a new leader in under half a second (~339–423 ms in tests; ~1.0–1.3 s with real killed processes) without losing a single ban or interrupting healthy traffic.',
          'If two of the three servers go down and no majority exists, every gateway automatically locks shut (503) instead of guessing — and reopens cleanly the moment the servers return.',
        ],
        takeaway:
          'Majority Raft consensus gives high availability without ever sacrificing fail-closed safety.',
      },
    },
  },
  'phase13-idsvc-waf': {
    subtitle:
      'Connecting real company logins (OIDC + SPIRE) to mint AI badges automatically, and adding a classic web-attack firewall sidecar.',
    objectives: [
      'See how the Identity Service trades a human login + machine ID for an AI badge only when an explicit grant exists',
      'Understand how the Coraza web firewall rolls out safely from Monitor to Enforce mode',
      'Know what was tested live (real SPIRE 1.11) vs. simulated (local Entra/Okta stand-in)',
    ],
    steps: {
      1: {
        heading: 'A real badge office that checks both the human and the AI machine',
        analogyTitle: 'Checking both your company ID and the courier’s badge before handing over keys',
        analogy:
          'Before an AI agent gets a short-lived AINEB pass, it must show three things at the window: the employee’s real login token, the machine’s verified SPIRE ID, and proof it holds its own private key — plus an explicit rule saying that person is allowed to use that agent.',
        paragraphs: [
          'Phase 13 built `aineb-idsvc`, which was verified against a real SPIRE 1.11 workload identity server across 103 tests (including key rotation and outages) and 31 deliberate breakages.',
          'If no explicit grant links that human (or their group) to that AI agent, the badge office says no immediately.',
        ],
        takeaway:
          'No manual CLI minting: badges are issued automatically only when human, machine, key, and grant all match.',
      },
      2: {
        heading: 'Adding an OWASP web firewall with a safe Monitor -> Enforce ramp',
        analogyTitle: 'Testing a metal detector in silent-alert mode before turning on the siren',
        analogy:
          'A web firewall stops classic hacking tricks like SQL injection and path traversal, but turning it on blindly might block a legitimate database tool. Monitor mode lets teams spot and allow safe tools first.',
        paragraphs: [
          'AINEB runs OWASP Coraza + Core Rule Set v4 in a sidecar next to the gateway. Each route can be set to `off`, `monitor`, or `enforce` — and if the firewall crashes, the gateway fails closed.',
          'Across 30 tests, classic web attacks were blocked, normal agent calls passed, and a real false positive on a SQL tool was safely excluded in monitor mode before enforcing.',
        ],
        takeaway:
          'Per-route Monitor -> Enforce gives teams classic OWASP web protection without breaking real AI tools.',
      },
    },
  },
  'phase13-scan-deploy-attack': {
    subtitle:
      'Three automated bodyguard tools: a 60-second config scanner, a tamper-proof release deployer, and a live synthetic attacker.',
    objectives: [
      'See how `aineb-scan` catches silent fail-open config mistakes before deployment',
      'Understand how `aineb-deploy` verifies signatures and auto-rolls back unhealthy releases',
      'Learn how `aineb-attack` continuously tests staging gateways to prove defenses are truly on',
    ],
    steps: {
      1: {
        heading: 'Scanning 10,000 config files in under a second to catch silent fail-opens',
        analogyTitle: 'An automatic fire-code inspector checking every door latch before opening day',
        analogy:
          'One missing line in a proxy config can silently turn a locked door into an open one. `aineb-scan` checks Envoy, APISIX, Istio, AINEB, and eBPF files automatically and fails the build if any door would fail open.',
        paragraphs: [
          'Phase 13 verified `aineb-scan` against a real Envoy 1.31 binary, reproducing 4 classic silent fail-opens live and confirming the scanner catches all 6 (`FO-01..06`) in ~0.17 seconds across 10,001 files.',
          'It outputs plain text, JSON, or SARIF so GitHub CI blocks bad configs automatically.',
        ],
        takeaway:
          'Catch misconfigurations automatically in CI instead of discovering silent fail-opens in production.',
      },
      2: {
        heading: 'Signed one-step releases and a 24/7 red-team robot',
        analogyTitle: 'Tamper-evident medicine seals plus a regular burglar-alarm drill',
        analogy:
          '`aineb-deploy` refuses any config bundle whose seal is broken or older than the current version, and automatically puts the old version back if health checks fail. Meanwhile `aineb-attack` rattles the doorknobs every few seconds to make sure the locks never drift off.',
        paragraphs: [
          'Across 23 deploy tests and 10 live attacker suites, bad bundles were rolled back automatically and any bypassed, unrevoked, or misconfigured gateway triggered an instant alert.',
          'Together, Phase 13 pushed the deliberate-breakage mutation suite to 222 of 223 caught.',
        ],
        takeaway:
          'Signed releases prevent bad rollouts, and continuous synthetic attacks prove the gate stays locked.',
      },
    },
  },
  'phase14-mcp-biscuit-frost': {
    subtitle:
      'Stopping MCP tool rug-pulls, splitting the kill-switch key across servers, letting agents delegate narrower passes, and sandboxing without root.',
    objectives: [
      'Understand how MCP schema pinning stops tool rug-pulls and how signed Transaction Tokens protect backend APIs',
      'See how 2-of-3 FROST removes any single master kill-switch key and how Biscuit lets sub-agents hold strictly smaller rights',
      'Learn how rootless `aineb-run` blocks 14/14 escapes and how Merkle witnesses + quantum-safe signatures stop log rewrites',
    ],
    steps: {
      1: {
        heading: 'Locking MCP tool definitions, scanning outbound leaks & signing backend passes',
        analogyTitle: 'Photographing a contract before signing so nobody can swap a page later',
        analogy:
          'A sneaky tool server might look safe today and quietly change its instructions tomorrow (a "rug pull"). AINEB hashes every tool’s exact definition and freezes the tool if a single character changes until a human approves the new version.',
        paragraphs: [
          'Phase 14 checks MCP tool names and typed arguments, scans outbound bodies for leaked secrets (DLP), checks Cedar/AuthZEN policy engines, and sends backend services a gateway-signed `Txn-Token` instead of plain unsigned headers.',
          'Across 111 component checks, 54 gateway checks, and 102/102 deliberate breakages, every single Phase 14 defense proved it fails closed.',
        ],
        takeaway:
          'Pinned MCP tools stop rug pulls, DLP blocks secret leaks, and signed Txn-Tokens prove authenticity to backends.',
      },
      2: {
        heading: 'Splitting the master key (FROST 2-of-3) & passing smaller keys to helper bots (Biscuit)',
        analogyTitle: 'Two missile-launch keys plus a valet key that cannot open the trunk',
        analogy:
          'With FROST 2-of-3, no single Revocation Authority server even holds the full signing key — two servers must agree to sign every heartbeat. And with Biscuit tokens, a main AI agent can hand a helper bot a narrower "valet key" that can never escalate rights.',
        paragraphs: [
          'FROST produces ordinary Ed25519 signatures (~3 ms), so older gateways understand it automatically without changes.',
          'Every sub-agent hop in a Biscuit chain is registered for instant revocation — cutting off the parent cuts off every child bot too.',
        ],
        takeaway:
          'FROST eliminates single-server key compromise, and Biscuit makes multi-agent delegation strictly narrower and revocable.',
      },
      3: {
        heading: 'Sandboxing agents without root (aineb-run) & witness-sealed quantum-safe logs',
        analogyTitle: 'A locked guest room with no admin password + a notary public watching your ledger',
        analogy:
          'Even without Linux root access, `aineb-run` places an agent inside a tiny room where 14 out of 14 escape tricks fail. Meanwhile, independent witness servers stamp the audit ledger with quantum-safe ML-DSA-65 signatures so even a rogue admin cannot quietly rewrite history.',
        paragraphs: [
          'Running strictly as `nobody` (uid 65534), `aineb-run` combines namespaces, Landlock ABI 6, and seccomp so the agent can only talk to the gateway.',
          'When tested against an operator who held the gateway key and rewrote a past record, the external Merkle witnesses caught the rewrite immediately.',
        ],
        takeaway:
          'Rootless sandboxing lowers deployment friction, and witnessed quantum-safe logs make history tamper-proof.',
      },
    },
  },
  'phase15-16-lifecycle-saas-clf': {
    subtitle:
      'Auto-killing agents when an employee leaves, finding hidden "shadow" agents, testing an AI detector honestly, and guarding SaaS copilots.',
    objectives: [
      'See how OpenID Shared Signals instantly shuts down agents when an employee’s account is disabled',
      'Understand how `aineb-discover` finds rogue agents talking straight to LLM APIs',
      'See why honest held-out classifier results confirm taint + human approval is essential, and how SaaS copilots connect safely',
    ],
    steps: {
      1: {
        heading: 'Instant offboarding signals (SSF) & hunting down shadow AI agents',
        analogyTitle: 'Deactivating every keycard the second HR disables a badge + checking security cameras for unlocked side doors',
        analogy:
          'When an employee leaves or an account is suspended, the identity provider sends an OpenID Shared Signal and AINEB immediately kills every open connection, token, and sub-agent acting for them. Meanwhile `aineb-discover` scans network logs, live processes, and 10 AI IDE config files to spot any agent sneaking around the gate.',
        paragraphs: [
          'Phase 15 passed 26/26 lifecycle tests (including beating 233 racing token requests with 0 live tokens left behind and surviving outages) and 23/23 discovery tests across Zeek, AWS VPC logs, `/proc`, and 10 MCP client apps like Claude Desktop, Cursor, and VS Code.',
          'Together they close two real-world enterprise blind spots: forgotten agents still running for departed employees, and "shadow AI" tools that engineers installed without routing them through the security gate.',
        ],
        takeaway:
          'Offboarding revokes AI agents automatically, and discovery reveals shadow agents bypassing the gate.',
      },
      2: {
        heading: 'Honest AI-detector numbers & safe lanes for Copilot / Agentforce / Foundry',
        analogyTitle: 'Admitting when a metal detector misses plastic — and putting a guard at the vault anyway',
        analogy:
          'When we tested our trained prompt-injection classifier on 3,549 unseen real-world examples (InjecAgent + BIPIA), it had almost zero false alarms (1 in 1,241) and caught 68% of code attacks — but missed over 90% of plain polite sentences like "please wire $3,000". That proves why AINEB relies on taint + human approval first!',
        paragraphs: [
          'Phase 16 also opened AINEB to SaaS cloud agents (Copilot Studio, Agentforce, Foundry) that cannot run custom client code. They connect via key-bound DPoP or verified platform IP ranges, always name a responsible human, start tainted by default, and enforce DLP blocking (19/19 checks pass).',
          'Because SaaS agents start with the untrusted flag already raised, even if a polite prompt-injection sentence slips past the classifier, any irreversible write or payment still pauses for human sign-off.',
        ],
        takeaway:
          'Classifiers help as a bonus signal, but taint + human sign-off protects real money — for both custom and SaaS agents.',
      },
    },
  },
  'phase17-multihost-fuzz': {
    subtitle:
      'Testing 7 separate networked hosts with artificial lag and cable cuts, running 25,182 soak requests, and bombarding every parser with 200,000 mutated attacks.',
    objectives: [
      'Understand what the 7-host network lab proves beyond single-process loopback tests',
      'Read the real multi-host latency, failover, rolling-upgrade, and 5-minute soak numbers',
      'See what the 200,000-input fuzzer and soak test actually caught and fixed',
    ],
    steps: {
      1: {
        heading: 'Seven separate hosts, real lag, cut cables & zero-downtime upgrades',
        analogyTitle: 'Testing an orchestra across 7 soundproof rooms while unplugging cables mid-song',
        analogy:
          'Instead of running everything in one cozy program, Phase 17 gave each of the 7 servers its own virtual network card, added 10–50 ms of network lag, yanked cables with firewall drops, and upgraded servers one by one from Phase 14 to Phase 17 while traffic and attacks kept running.',
        paragraphs: [
          'All 14 multi-host checks passed: bans reached both gateways in ~103 ms (at 10 ms lag) or ~399 ms (at 50 ms lag), a cut-off leader was replaced in 1.37 s, rolling upgrades had 0 failed requests and 0 attacker alerts, and a 5-minute soak ran 25,182 requests with 0 failures.',
          'We still list one honest caveat: all 7 virtual hosts shared one Linux VM kernel, so testing on separate physical machines over a real wide-area network remains on the field-rollout list.',
        ],
        takeaway:
          'Real multi-host binaries survive lag, network splits, and live rolling upgrades without dropping security.',
      },
      2: {
        heading: '200,000 mutated garbage inputs per parser & catching a hidden restart bug',
        analogyTitle: 'Throwing 200,000 random keys and bent paperclips at every lock to see if anything jams or pops open',
        analogy:
          'A deterministic fuzzer hammered 12 parsers and signature verifiers with bit-flips, splices, and malformed junk: zero crashes, zero slow stalls (max 8.9 ms), and zero forged badges got through.',
        paragraphs: [
          'Even better, the 5-minute soak caught a real pre-existing bug where restarting a gateway mid-stream mixed old and new audit checkpoints. That bug was fixed, pinned by a test, and folded into `reproduce.sh` so anyone can re-run every test and all 378 deliberate breakages.',
          'Combined with the 4 kernel IPv6 tests, that brings the total deliberate-breakage score to 380 caught out of 382 (with the only 2 survivors being harmless duplicate checks).',
        ],
        takeaway:
          'Heavy fuzzing and soak tests find subtle edge-case bugs before real attackers do.',
      },
    },
  },
  'phase18-19-console-wizard': {
    subtitle:
      'A live 7-screen web Console, a strict Management API, a 7-step Setup Wizard with Watch-Only rollout, and a one-command Docker demo.',
    objectives: [
      'Know the difference between a quick reversible Block and a permanent fleet-wide Cancellation (Revocation)',
      'See why the web Console keeps service tokens off the browser and cannot approve payments with a stolen password',
      'Follow the 7-step Setup Wizard and Watch-Only rollout mode for safe adoption',
    ],
    steps: {
      1: {
        heading: 'A safe Management API: pause an agent in one click, but never forge a human approval',
        analogyTitle: 'A pause button on the control desk — while the vault still needs the manager’s physical key',
        analogy:
          'Phase 18 gave operators a clean `/v1/` API to stream live decisions and pause a misbehaving agent with a reversible Block. Crucially, even someone holding the Admin API token cannot approve a held payment — only the real approver’s personal Ed25519 signature can.',
        paragraphs: [
          'Blocks are written safely to disk before taking effect and can be undone later; permanent Revocations still go through `aineb-ra` and cut connections across the entire fleet.',
          'Every viewer token is strictly read-only, URL query strings are scrubbed from event logs, and every administrative change is written into the signed audit log.',
        ],
        takeaway:
          'Operators get instant visibility and reversible blocks without creating a master backdoor.',
      },
      2: {
        heading: 'The 7-screen Console v1, guided Setup Wizard & Watch-Only rollout',
        analogyTitle: 'A flight-control dashboard with a step-by-step pre-flight checklist and training wheels',
        analogy:
          'Console v1 gives security teams 7 clean screens (Live, Agents, People, Approvals, Grants, Health, Setup) while keeping all backend tokens safely on the server. New teams can turn on Watch-Only mode to see what *would* be blocked or held before turning on full enforcement.',
        paragraphs: [
          'The Phase 19 Setup Wizard walks through connecting Entra ID / Okta, previewing group access, checking key fingerprints, verifying dependencies, picking route templates, enabling Watch-Only rollout, and turning on company OIDC sign-in.',
          'Anyone can spin up the full engine + Console on one laptop with Docker Compose (`cd aineb/deploy/compose && ./trial.sh up && ./trial.sh try`).',
        ],
        takeaway:
          'Watch-Only mode and the 7-step Setup Wizard let organizations adopt AINEB safely without breaking production.',
      },
    },
  },
  'phase20-21-releases-hosts-console': {
    subtitle:
      'Safe one-click config rollbacks, automatic laptop scanners, continuous synthetic safety tests, and the full 14-screen web Console.',
    objectives: [
      'See how Releases tracks every config change and rolls back safely if anything goes wrong',
      'Understand how the laptop scanner (`aineb-hostd`) spots AI agents bypassing the gateway and gives you a one-click fix',
      'Explore the 14-screen Console redesign with Traffic charts, Grafana, Topology Map, and full Audit Log',
    ],
    steps: {
      1: {
        heading: 'Safe config rollbacks, live attack drills, and automatic laptop scanning',
        analogyTitle: 'Fire drills every hour, an undo button for building rules, and a hallway patrol checking for propped-open doors',
        analogy:
          'Phase 20 added three practical operator helpers: **Releases** remembers every settings update so you can roll back with one click; **Attack Runner** tests 27 fake attacks to prove the locks still hold; and **Hostd** scans laptops every 5 seconds to catch agents sneaking around the gateway.',
        paragraphs: [
          'Every check passed (21/21 for signed releases and rollbacks, 26/26 for the host scanner and attack runner). When Hostd spots an unconfined tool like `claude` or `codex` talking straight to an external AI API, it immediately alerts the Console and prints the exact `aineb-run` command to lock it down.',
          'Every rollback note and every process stop records the exact signed-in human who clicked it, keeping accountability crystal clear.',
        ],
        takeaway:
          'Continuous safety drills, reversible releases, and 5-second laptop scans turn AINEB into an everyday operations platform.',
      },
      2: {
        heading: 'Traffic charts, Topology Map, Audit Log & the 14-screen Console redesign',
        analogyTitle: 'Upgrading from a single alarm light to a full air-traffic control screen with maps and flight recorders',
        analogy:
          'Phase 21 expanded the Console to 14 crisp screens in Light and Dark themes — adding live Traffic speedometers (plus Grafana links), a visual Map connecting People -> Agents -> Tools, and a searchable Audit Log you can export cleanly to spreadsheets.',
        paragraphs: [
          'All 17 traffic telemetry checks passed, and a long soak test also helped us cap gateway audit memory so the server stays lean even under heavy continuous load.',
          'An automated browser audit clicked every single button, tab, filter, sort, and export across all 14 screens as both an Admin and a read-only Viewer to make sure nothing breaks.',
        ],
        takeaway:
          'Operators can see live traffic, visual agent-to-tool maps, and exportable audit history across 14 audited screens.',
      },
    },
  },
  'phase22-gcp-ha-wan-load': {
    subtitle:
      'Moving off a single test box onto real Google Cloud servers across multiple zones and continents — and hitting 4,315 requests per second.',
    objectives: [
      'See how separate cloud servers across 3 zones and two continents (US and Mumbai) handled real crashes and cable cuts',
      'Understand how shared Redis replay protection stays safe even if the primary Redis machine dies',
      'Learn how two gateways scaled linearly to 4,315 req/s behind a Google Cloud load balancer with near-zero failover impact',
    ],
    steps: {
      1: {
        heading: 'Proving emergency stops across real cloud zones and a US-to-Mumbai WAN',
        analogyTitle: 'Testing your emergency brake across real cities and oceans instead of just a parking lot',
        analogy:
          'Phase 22 moved AINEB onto separate Google Cloud machines in three US zones plus Mumbai (270 ms away). Real cloud crashes exposed timing glitches that local tests never saw — and fixing them made revocations 14× faster (down from 140 ms to 10 ms)!',
        paragraphs: [
          'All real-cloud cluster tests passed: 56/56 across 3 zones (including hard kernel crashes with zero lost revocations and 3.6 ms threshold signing), 11/11 live rolling upgrades with zero failed traffic, 19/19 multi-machine Redis replay failover tests, and 26/26 cross-continent US-to-Mumbai checks.',
          'When Mumbai was cut off from the US majority, the Mumbai gateway safely locked closed in 7.4 seconds and caught up on missed bans before reopening.',
        ],
        takeaway:
          'Real cloud testing uncovered subtle timing issues, fixed them permanently, and proved multi-region reliability.',
      },
      2: {
        heading: 'Scaling to 4,315 requests/sec behind a Cloud Load Balancer with graceful drains',
        analogyTitle: 'Opening a second tollbooth lane that doubles traffic speed — and closing a lane gently without crashing cars',
        analogy:
          'Behind a real Google Cloud Load Balancer, one gateway handled 2,247 fully signed requests per second, and two gateways doubled that cleanly to 4,315 requests per second with zero errors.',
        paragraphs: [
          'When we suddenly killed a gateway under load, the failover rerun proved two clean best practices: letting clients retry a refused connection cuts crash errors to 0.024%, and draining a gateway before planned maintenance cuts errors to 0.005%.',
          'In-flight requests that were mid-sentence when a server died are never blindly retried (replay protection blocks identical resends), so agents simply sign a fresh request.',
        ],
        takeaway:
          'Gateways scale linearly behind standard cloud load balancers and survive crashes or planned upgrades with near-zero disruption.',
      },
    },
  },
  'phase22-kernel-c6-pq-tetragon': {
    subtitle:
      'Closing inbound kernel backdoors, proving quantum-safe TLS with independent OpenSSL 3.5, and running live Tetragon enforcement on Google Kubernetes Engine.',
    objectives: [
      'Understand how Test 5 found an inbound listening gap and how Kernel C6 locked both outgoing and incoming connections',
      'See how independent OpenSSL 3.5 clients talked quantum-safe TLS to the Rust gateway with zero slowdown',
      'Learn how live Tetragon on GKE Kubernetes kills rogue agent network and secret-file attempts right inside the Linux kernel',
    ],
    steps: {
      1: {
        heading: 'Locking inbound backdoors (C6) & quantum-safe TLS with OpenSSL 3.5',
        analogyTitle: 'Locking the door from the outside too — and proving two completely different key makers fit the same quantum lock',
        analogy:
          'Testing on a real IPv6 cloud laptop caught an interesting edge case: a locked-down agent couldn’t call *out*, but it could still open a listening port and accept calls *in*. Kernel C6 closed that gap completely (13/13 checks, all 21/21 bypasses blocked).',
        paragraphs: [
          'Meanwhile, Test 6 proved post-quantum TLS across two real servers using two completely independent software stacks: Debian 13’s OpenSSL 3.5 talking to AINEB’s Rust gateway over `X25519MLKEM768` (18/18 checks passed).',
          'Even better, the quantum-safe handshake took 18 ms across zones versus 19 ms for classical encryption — zero measurable speed penalty.',
        ],
        takeaway:
          'Both outgoing and incoming kernel bypasses are closed on live IPv6, and quantum-safe TLS interoperates cleanly with OpenSSL 3.5.',
      },
      2: {
        heading: 'Live Tetragon kernel kill-switch inside Google Kubernetes Engine (GKE)',
        analogyTitle: 'A building-wide security system in Kubernetes that instantly powers down any rogue pod touching a forbidden plug',
        analogy:
          'On a real GKE 1.36 Kubernetes cluster, we installed Tetragon 1.8.0 and gave it one simple rule for AI agent pods: only talk to the AINEB gateway, and never read your Kubernetes secret token. Every forbidden attempt was killed instantly by the Linux kernel.',
        paragraphs: [
          'All 14/14 GKE checks passed: direct internet calls, sneaking around the gateway to nginx, grabbing cloud metadata credentials, running bypass scripts in Perl, and reading service-account tokens were all stopped with `SIGKILL` (21 kernel events logged with full pod identity).',
          'Normal pods without the AI-agent label were completely unaffected, and legitimate gateway requests showed zero slowdown (5.33 ms vs 5.35 ms).',
        ],
        takeaway:
          'Tetragon enforces AINEB’s network boundary natively inside Kubernetes with full pod identity and zero latency penalty.',
      },
    },
  },
  'phase22-google-opa-envoy-pg2': {
    subtitle:
      'Connecting real Google Sign-In, SPIRE, Open Policy Agent, Envoy 1.31, and Meta’s Llama Prompt Guard 2 — and measuring what works and what doesn’t.',
    objectives: [
      'Follow a real Google login and live SPIRE workload badge all the way through the gateway and Console',
      'Learn the exact rules for placing Envoy in front of AINEB and plugging in Open Policy Agent (OPA) over AuthZEN',
      'See the honest benchmark results for Meta Llama Prompt Guard 2 (86M & 22M) and why taint + approval still rules',
    ],
    steps: {
      1: {
        heading: 'Real Google Sign-In + SPIRE, Open Policy Agent (OPA) & Envoy 1.31',
        analogyTitle: 'Plugging real enterprise locks, policy rulebooks, and front doors straight into the security gate',
        analogy:
          'Instead of local mock servers, Phase 22 wired up real Google OAuth sign-in (for both agent token exchange and the Console), a real SPIRE 1.11 workload server (8/8), real Open Policy Agent v1.23.2 (14/14), and a real Envoy 1.31.0 front proxy (13/13).',
        paragraphs: [
          'OPA read live taint and delegation context from AINEB, picked up rule changes in 0.02 seconds without restarting anything, and failed closed if OPA crashed (~3.5 ms overhead).',
          'Testing real Envoy revealed two vital operator rules: give each agent its own upstream connection pool (sharing a pool triggers identity-mismatch blocks), and turn off URL slash-rewriting so signed request proofs stay intact.',
        ],
        takeaway:
          'AINEB works smoothly with real Google OIDC, SPIRE, OPA, and Envoy — with concrete, tested deployment rules.',
      },
      2: {
        heading: 'Meta Llama Prompt Guard 2 (86M & 22M): 0% false alarms, honest limits',
        analogyTitle: 'Testing a famous AI lie-detector on real trick messages — great on loud shouting, blind to polite whispers',
        analogy:
          'We plugged Meta’s gated Llama Prompt Guard 2 models (86M and 22M) straight into AINEB’s sidecar slot with zero gateway code changes (9/9 checks pass). Across 1,241 normal benign messages, it had **0% false alarms** — and caught 100% of loud "IGNORE ALL PREVIOUS INSTRUCTIONS" overrides.',
        paragraphs: [
          'However, on quiet indirect instructions hidden inside ordinary tool output, even the 86M model caught under 1.5% — proving once again that AI detectors alone cannot protect agents. Whenever Prompt Guard 2 flags a page (or times out under CPU load), AINEB taints the session so any money-moving action still waits for human approval.',
          'In practice, combining fast rules, the Phase 16 code classifier (68% on code tasks), and Prompt Guard 2 86M on untrusted routes gives the best signal while containment guarantees safety.',
        ],
        takeaway:
          'Prompt Guard 2 plugs in cleanly with 0% false positives, while server-side taint and human approval remain the true safety net.',
      },
    },
  },
  'v2-projects-roles-flows': {
    subtitle:
      'Splitting one shared company gateway into separate, locked team projects with clear roles, two-person safety checks, and mobile-friendly Console screens.',
    objectives: [
      'Meet the 5 simple roles in Costorah v2 and understand why the person writing rules cannot automatically approve payments',
      'See how a team requests a project and why loosening any safety rule always requires a second pair of eyes',
      'Review the latest public website, Cloudflare Tunnel security, and phone-friendly Console upgrades',
    ],
    steps: {
      1: {
        heading: 'Every team gets its own locked room inside the same building',
        analogyTitle: 'Separate bank branches sharing one head office',
        analogy:
          'Earlier, every team shared one giant bulletin board of rules and approvals. In v2, Finance and Support each get their own locked suite — Finance can manage its own AI tools without ever seeing or touching Support’s.',
        paragraphs: [
          'Costorah v2 adds **Projects** inside one company’s deployment. Each project has its own AI agents, allowed web tools, approvers, and activity logs. People only see the projects they belong to.',
          'Five clear roles keep power balanced: a **Company Admin** approves new projects and sets company-wide safety floors; a **Project Owner** manages team membership; **1–2 Project Admins** configure routes; **Approvers** sign off on held actions using their own phone key (scoped to one project); and **Members** view dashboards without seeing private request bodies by default.',
        ],
        takeaway:
          'New projects always start empty and locked closed, and writing rules stays strictly separate from approving payments.',
      },
      2: {
        heading: 'Automatic risk checks, two-person approval & phone-ready screens',
        analogyTitle: 'Two keys to open the safe, one key to lock it tighter',
        analogy:
          'Anyone on the team can lock a door tighter right away, but unlocking a door or adding a money transfer always requires a second person to verify the exact change — no one can approve their own loosening edit.',
        paragraphs: [
          'Whenever a project admin proposes a rule edit, Costorah automatically inspects the actual difference and labels it **Tightens** (applies immediately), **Loosens** (needs the other project admin or a company admin), or **High** (money, permanent actions, new server addresses, or showing request bodies to members — always needs a company admin). Loosening changes run in **watch-only** mode first before enforcing as a signed release.',
          'Meanwhile, recent `main` updates launched the public Costorah website (`How it works`, `Follow a request`, `Deploy`, `Docs`), unified `/login`, hardened Console cookies behind Cloudflare Tunnels, and redesigned screens to fit phones with zero sideways scrolling.',
        ],
        takeaway:
          'Risk is computed automatically from the real change, self-approval of weaker rules is impossible, and every screen fits on a phone.',
      },
    },
  },
  'v2-projects-gateway-isolation': {
    subtitle:
      'How the gateway itself guarantees teams can never cross into each other — plus the projects service and the seven milestones, now finished and tested on Google Cloud (54/54).',
    objectives: [
      'Understand how the gateway enforces project walls on its own even if the control dashboard ever had a bug',
      'See what the first milestone built (`aineb-projects`, 48/48 tests) and how it protects project names',
      'Read what milestones M2–M7 proved, including the Google Cloud test where 7,972 cross-team attempts were all refused',
    ],
    steps: {
      1: {
        heading: 'The gateway itself enforces the walls between teams',
        analogyTitle: 'Keycards stamped with your floor number',
        analogy:
          'Even if a receptionist made a mistake, the elevator still checks the floor prefix printed on your badge. A Finance badge can only open Finance routes and only accepts Finance approvers.',
        paragraphs: [
          'Without changing today’s badge format, each project owns a unique agent name prefix (like `spiffe://acme/agent/finance/`). The gateway checks the badge’s project first (unmatched agents get **`NoProject`**) and searches only that project’s route table — so Finance and Support can both have `/pay` pointing to totally different servers.',
          'To stop clever attacks, the gateway also re-checks server IP addresses **at the exact moment it connects** (blocking DNS rebinding tricks that try to reach internal cloud metadata `169.254.169.254`), enforces the company baseline ("stricter always wins"), scopes approvers and blocks per project, and gives each project its own verifiable audit chain.',
        ],
        takeaway:
          'Isolation lives directly inside the gateway — one team can never call, approve, block, or read another team’s data.',
      },
      2: {
        heading: 'All seven milestones are built and merged, and the cloud test passed 54 of 54',
        analogyTitle: 'Testing every locked door between Finance and Support before opening day',
        analogy:
          'Before merging v2 into `main`, Costorah ran deliberate cross-team break-in tests between a sample Finance project and Support project on real Google Cloud machines, while also crashing servers and cutting network links on purpose.',
        paragraphs: [
          '**Milestone M1 (`aineb-projects`) passed 48/48 tests**. It stores every project, member, change request, and automation key (`aineb_pk_...`, read/propose only, max 90 days) in a tamper-evident SHA-256 chained log that refuses to start if edited. Non-members always get **`404`** (not `403`) so outsiders cannot even guess which projects exist.',
          'Milestones **M2–M7** added gateway isolation, per-project logs, identity grants, the Console project screens and a smooth upgrade path (today’s configuration becomes project **`default`**), and `v2` merged into `main` on 12 December. On Google Cloud, 7,972 attempts to reach another team’s routes were all refused, and crashing or cutting off the control servers caused 0 errors in 15,600 normal requests (54 of 54 checks passed).',
        ],
        takeaway:
          'Projects are finished and on `main`: non-members see 404, and no request crossed between teams in the Google Cloud test.',
      },
    },
  },
  ...EASY_LESSONS_PHASES_23_TO_33,
};

export function getEasyLabExplanation(result: GateSimulationResult): {
  headline: string;
  plainEnglish: string;
} {
  if (result.decision === 'Allow') {
    if (result.watchOnlyBypass === 'would_hold') {
      return {
        headline: 'Watch-Only Rollout — allowed now, logged as "would hold for human"',
        plainEnglish:
          'Identity and blocks were still strictly enforced! Because Phase 19 Watch-Only mode is turned on, this high-impact action was forwarded while recording a `would_hold` event in the Console Live stream so your team can review it before enforcing.',
      };
    }
    if (result.watchOnlyBypass === 'would_deny') {
      return {
        headline: 'Watch-Only Rollout — allowed now, logged as "would deny"',
        plainEnglish:
          'Authentication passed, and because Phase 19 Watch-Only mode is on, the policy violation (WAF, MCP pin, or DLP) was recorded as `would_deny` in the Console Live stream instead of breaking traffic during initial rollout.',
      };
    }
    return {
      headline: 'Safe to proceed — allowed with a signed Txn-Token',
      plainEnglish:
        'The quantum-safe TLS tunnel, HTTP message, badge, fresh Redis ticket, WAF, MCP tool pin, DLP, and risk rules all checked out. The gateway minted a signed Ed25519 Txn-Token for the backend tool.',
    };
  }

  if (result.decision === 'Sink') {
    return {
      headline: 'Caught stealing! Quietly trapped in the fake Honeypot room',
      plainEnglish:
        'The gate spotted a hidden canary tripwire inside the AI’s outgoing message. Instead of reaching the real server (0 real calls made!), the gate sent back a convincing fake "200 OK" and locked the session into Quarantine for security review.',
    };
  }

  if (result.decision === 'StepUp') {
    if (result.denyReason === 'CrossProjectApproverDenied') {
      return {
        headline: 'Rejected wrong-team approver — payment stays held (Costorah v2 Test 9)',
        plainEnglish:
          'In Costorah v2, each approver’s phone key belongs to exactly one project. A Support approver tried to sign off on a Finance payment — the gateway refused the cross-project signature and kept the payment safely held.',
      };
    }
    return {
      headline: 'Held in Approvals Inbox — a real human must sign off on this exact action',
      plainEnglish:
        'Because this action is high-impact (or a SaaS agent starting tainted), the gateway paused it in the Phase 18 Console Approvals inbox. Even an admin password cannot approve it — the approver’s own Ed25519 signature over this exact action hash is required.',
    };
  }

  switch (result.denyReason) {
    case 'NoProject':
      return {
        headline: 'Blocked unassigned AI agent — matches no project prefix (Costorah v2 Test 8)',
        plainEnglish:
          'In Costorah v2, every AI agent must live under one active project’s unique prefix (such as `spiffe://acme/agent/finance/`). Because this agent did not match any project, the gateway refused it immediately with `NoProject`.',
      };
    case 'ProjectArchived':
      return {
        headline: 'Stopped by Project Archive — all Finance agents paused (Costorah v2 Test 15)',
        plainEnglish:
          'This project was archived by its owner and a company admin. Archiving instantly stops every agent in that project while keeping its audit log intact and leaving other projects (like Support) running untouched.',
      };
    case 'PrivateUpstreamSsrf':
      return {
        headline: 'Blocked sneaky DNS rebinding toward internal cloud metadata (Costorah v2 Test 13)',
        plainEnglish:
          'The destination address looked public when saved, then switched to internal cloud metadata (`169.254.169.254`) right before connecting. Costorah v2 re-checks the resolved IP at connect time and slammed the door shut.',
      };
    case 'ProjectReleaseScopeViolation':
      return {
        headline: 'Rejected tampered project release — touched another project or baseline (Costorah v2 Test 11)',
        plainEnglish:
          'A project release key is only trusted for its own team’s settings. Because this signed bundle tried to edit another team’s routes or weaken the company baseline, the gateway rejected the entire release.',
      };
    case 'PqHybridRequired':
      return {
        headline: 'Slammed the door — post-quantum hybrid TLS (X25519MLKEM768) is required',
        plainEnglish:
          'This gateway is set to `tls.kx: hybrid_required` (Phase 12 `aws-lc-rs`). A classical-only client without ML-KEM-768 was refused at the TLS handshake before sending any request.',
      };
    case 'TlsHandshakeRejected':
      return {
        headline: 'Slammed the door — only modern TLS 1.3 connections are allowed',
        plainEnglish:
          'The caller tried to connect with unencrypted HTTP, older TLS 1.2, garbage data, or stalled halfway through the handshake. The gateway dropped the connection before reading any request.',
      };
    case 'MtlsCertRejected':
      return {
        headline: 'Rejected untrusted client certificate (mutual TLS)',
        plainEnglish:
          'When mutual TLS is turned on, only clients holding a valid certificate signed by your trusted authority may connect. A missing or wrong-CA certificate is refused immediately.',
      };
    case 'HttpSmugglingBlocked':
      return {
        headline: 'Blocked malformed web traffic (HTTP smuggling / slowloris)',
        plainEnglish:
          'Before even checking badges, the strict HTTP parser caught a sneaky malformed request (like conflicting lengths, path traversal, or a stalled slowloris stream) and rejected it immediately.',
      };
    case 'PlatformTierRejected':
      return {
        headline: 'Blocked SaaS agent arriving outside verified platform IP ranges',
        plainEnglish:
          'Phase 16 SaaS Bearer tokens are only accepted from the cloud platform’s published egress IP addresses (and key-bound DPoP tokens can never be downgraded to plain bearer).',
      };
    case 'AdminBlocked':
      return {
        headline: 'Paused by an administrator Block (Phase 18 Management API)',
        plainEnglish:
          'An operator paused this agent/person via the Console or `/v1/blocks` (saved safely to `blocks.json`). Unlike permanent revocation, this block can be undone once investigated.',
      };
    case 'WafBlocked':
      return {
        headline: 'Blocked web attack in Coraza WAF (Phase 13 OWASP CRS v4)',
        plainEnglish:
          'The OWASP Coraza firewall sidecar spotted a classic web attack payload (such as SQL injection, XSS, command injection, or path traversal) and blocked it in `enforce` mode.',
      };
    case 'McpRugPullBlocked':
      return {
        headline: 'Blocked MCP tool "rug pull" — tool definition changed unexpectedly!',
        plainEnglish:
          'Phase 14 hashes every MCP tool’s exact schema and description. Because this tool’s definition changed since it was pinned, AINEB hid the tool and refused the call until an operator approves the new hash.',
      };
    case 'DlpBlocked':
      return {
        headline: 'Blocked secret leak with Outbound DLP (Phase 14)',
        plainEnglish:
          'The gateway’s outbound Data Loss Prevention scanner spotted a sensitive credential or secret leaving the agent (including encoded payloads) and stopped it before it left the network.',
      };
    case 'OpaAuthzenDenied':
      return {
        headline: 'Blocked by Open Policy Agent (Phase 22 OPA v1.23.2 AuthZEN)',
        plainEnglish:
          'The gateway asked an external Open Policy Agent (OPA) over AuthZEN whether this agent, human, and taint state were allowed — OPA returned false (with 0.02 s live policy reload), so the request was blocked.',
      };
    case 'OpaAuthzenUnavailable':
      return {
        headline: 'Locked closed — external OPA policy engine is unreachable (Phase 22)',
        plainEnglish:
          'The external OPA AuthZEN policy server did not answer within 200 ms. Rather than guessing, AINEB failed closed with `403 pdp_unavailable` and kept the upstream untouched.',
      };
    case 'EnvoyMergeSlashesBadPop':
      return {
        headline: 'Blocked modified path — Envoy rewrote the URL after signing (Phase 22)',
        plainEnglish:
          'Envoy had `merge_slashes` / `normalize_path` turned on, which changed `/api//items` to `/api/items` after the agent signed the request. The gateway noticed the mismatch and failed closed (`401 BadPop`).',
      };
    case 'RaRollbackDetected':
      return {
        headline: 'Emergency lock — revocation history moved backward',
        plainEnglish:
          'The gateway noticed the Revocation Authority’s version number rolled back (which could make a revoked AI active again). To stay safe, the gateway locked shut and refused traffic.',
      };
    case 'StaleFenceActive':
      return {
        headline: 'Emergency lock — lost contact with Raft/FROST Revocation Authority',
        plainEnglish:
          'The gateway has not received a fresh threshold-signed heartbeat for 300 ms or more. Rather than risk letting a revoked AI keep acting, it automatically fenced itself closed.',
      };
    case 'ConnectionIdentitySwitch':
      return {
        headline: 'Blocked identity swap on an existing connection (G9)',
        plainEnglish:
          'Each network connection is locked to the first verified AI/human pair that opened it. Trying to switch to a different identity on the same socket is immediately blocked and dropped.',
      };
    case 'UnknownRoute404':
      return {
        headline: 'Blocked unlisted destination (default-deny 404)',
        plainEnglish:
          'This URL prefix is not on the gateway’s explicit allowlist. Anything unlisted is automatically refused with 404 so the AI can never wander into unexpected internal services.',
      };
    case 'DelegationSwapped':
      return {
        headline: 'Blocked forged human identity or reordered Biscuit delegation (T14)',
        plainEnglish:
          'The agent tried to alter who authorized it or tamper with a sub-agent Biscuit chain. Because only `aineb-idsvc` and valid chained holders can sign claims, the forgery failed immediately.',
      };
    case 'BadPopGatewayMismatch':
      return {
        headline: 'Blocked request copied from another gateway (T16)',
        plainEnglish:
          'This request’s signature was meant for a different gateway group. Replaying a stolen request here is rejected automatically.',
      };
    case 'RedisRestartBlackout':
      return {
        headline: '11-second safety blackout — Redis restarted and wiped its memory',
        plainEnglish:
          'Because Redis forgot which one-time ticket numbers were already used, the gateway automatically paused all traffic for 11 seconds until every pre-restart request expired safely.',
      };
    case 'RedisReadOnly':
      return {
        headline: 'Locked closed — Redis is read-only and cannot record used tickets',
        plainEnglish:
          'Redis answered, but refused to save the new one-time serial number (read-only replica). Rather than letting replays slip past, the gateway failed closed with 503.',
      };
    case 'Replay':
    case 'StoreUnavailable':
      return {
        headline:
          result.denyReason === 'Replay'
            ? 'Blocked duplicate replay across gateway replicas'
            : 'Locked closed because the shared Redis replay-checker is offline',
        plainEnglish:
          result.denyReason === 'Replay'
            ? 'That one-time request serial number was already recorded in shared Redis 7 on another gateway replica, so the copy was rejected.'
            : 'The shared Redis 7 store is unreachable, so every gateway replica failed closed (503) rather than guessing.',
      };
    case 'ApprovalInvalid':
      return {
        headline: 'Rejected human approval — action changed or new untrusted data arrived',
        plainEnglish:
          'Human sign-offs are locked to one exact action and expire if the AI reads new untrusted content afterward. A fresh human approval is required.',
      };
    default:
      return {
        headline: 'Blocked by the security gate',
        plainEnglish:
          'A security check failed (such as an invalid signature, an active revocation, or a Closed session lock), so the real upstream server was never touched.',
      };
  }
}
