import type { GateSimulationResult } from '../types/aineb';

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
      'Gateway-owned Taint/IFC, 4-mode monotonic Risk State Machine, single-use approvals, encoded canary tripwires, Honeypot Sink, and KMS receipts.',
  },
  'evidence-and-horizon': {
    easyBlurb:
      'Seeing the real Rust gateway with TLS 1.3 and shared Redis 7 run live, how we tried to break it 112 ways, and what is still open.',
    techBlurb:
      'Phase 10–11 Rust binaries (101 E2E, 16 smoke, 19 Redis 7, 17 TLS 1.3), 111/112 mutation kill proof, IMP-01–06 verdicts, open gaps, and P0–P2 roadmap.',
  },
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
        heading: 'Long-term horizon: hardware attestation, quantum-safe logs & benchmarks',
        analogyTitle: 'Future-proofing the vault and scoring it on an obstacle course',
        analogy:
          'Hardware chips (TEEs) will prove the AI workload hasn’t been tampered with, post-quantum signatures will keep audit logs safe for decades, and the AgentDojo benchmark will score how many attacks fail even with classifiers turned completely off.',
        paragraphs: [
          'Phase 2 frontier upgrades include TEE hardware attestation (defeating stolen software keys), post-quantum hybrid signatures for long-lived receipts, and privacy-preserving threat sharing without poisoning risks.',
          'Success will be measured publicly using Attack Success Rate (ASR), False-Positive Rate (FPR), and p99 latency on the AgentDojo indirect prompt-injection benchmark.',
        ],
        takeaway:
          'Built to stay verifiable, measurable, and future-proof as AI agents grow more capable.',
        changes: [
          'Quantum-safe receipt signatures protect long-lived audit trails',
        ],
      },
    },
  },
};

export function getEasyLabExplanation(result: GateSimulationResult): {
  headline: string;
  plainEnglish: string;
} {
  if (result.decision === 'Allow') {
    return {
      headline: 'Safe to proceed — the gate let this action through',
      plainEnglish:
        'The HTTP message was clean, the AI’s badge and fresh signature checked out, the destination is on the allowed list, no secret canary leaked, and this action is safe under the current risk level.',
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
    return {
      headline: 'Paused — a real human must sign off on this exact action',
      plainEnglish:
        'Because this action is high-impact (like sending money or writing irreversibly after reading untrusted data), the AI is not allowed to do it alone. A human must approve this exact action hash first.',
    };
  }

  switch (result.denyReason) {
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
    case 'RaRollbackDetected':
      return {
        headline: 'Emergency lock — revocation history moved backward',
        plainEnglish:
          'The gateway noticed the Revocation Authority’s version number rolled back (which could make a revoked AI active again). To stay safe, the gateway locked shut and refused traffic.',
      };
    case 'StaleFenceActive':
      return {
        headline: 'Emergency lock — lost contact with Revocation Authority',
        plainEnglish:
          'The gateway has not received a fresh signed heartbeat for 300 ms or more. Rather than risk letting a revoked AI keep acting, it automatically fenced itself closed.',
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
        headline: 'Blocked forged human identity (T14)',
        plainEnglish:
          'The agent tried to alter who authorized it. Because only the central Identity Service can sign human names and permissions, the forged badge failed immediately.',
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
