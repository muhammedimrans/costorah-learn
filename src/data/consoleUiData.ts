export interface ConsoleScreenItem {
  id: string;
  index: string;
  section: 'Monitor' | 'Control' | 'Access' | 'Theme';
  shortLabel: string;
  title: string;
  filename: string;
  alt: string;
  easySummary: string;
  technicalSummary: string;
  highlightsEasy: string[];
  highlightsTechnical: string[];
  relatedLessonSlug: string;
  relatedLessonLabel: string;
  themeVariant?: 'light' | 'dark';
}

const BASE = import.meta.env.BASE_URL;

export function getConsoleImageUrl(filename: string): string {
  return `${BASE}assets/aistudio/${filename}`;
}

export const CONSOLE_UI_SCREENS: ConsoleScreenItem[] = [
  {
    id: 'overview-light',
    index: '01',
    section: 'Monitor',
    shortLabel: 'Overview',
    title: 'Overview Command Center (Light)',
    filename: 'Console_overview_ebd18fdc.png',
    alt: 'AINEB Console Overview dashboard in light mode showing 92 decisions in the last hour, Enforcing gateway toggle, 145 signed audit records, 2 pending approvals, request load, active agents, attack runner, and host confinement percentage',
    easySummary:
      'The home screen operators see when they open the AINEB Console. At a glance, you can check how many agent requests were allowed or blocked, flip between Enforcing and Watch-Only mode, jump into held approvals, and run a built-in safety test.',
    technicalSummary:
      'Real-time operational summary powered by the Phase 18 /v1/ Management API: rolling decision volume (57 allowed, 33 refused, 2 held across 92 calls), live Enforcing/Watch-Only gateway toggle, 145 signed audit records, pending step-up queue, peak RPM telemetry, synthetic attack runner against 127.30.77.13:8443, and fleet confinement posture.',
    highlightsEasy: [
      'Shows live traffic breakdown (57 allowed, 33 refused, 2 held for a human) over the past hour.',
      'One switch flips the gateway between Enforcing and safe Watch-Only rollout.',
      'Built-in Attack Runner lets you verify all 27 synthetic attacks are still blocked on demand.',
    ],
    highlightsTechnical: [
      'Live decision histogram with 1h / 6h / 24h windows and exact refused/held interval callouts.',
      'Gateways card reports signed Merkle audit record count (145), live nodes (1 of 1), and active reversible blocks (0).',
      'Direct links to Approvals inbox, SSE Live feed, Fleet Agents, Attack runner, and Host Confinement details.',
    ],
    relatedLessonSlug: 'phase18-19-console-wizard',
    relatedLessonLabel: 'Module 08 · Management API & Console v1',
    themeVariant: 'light',
  },
  {
    id: 'overview-dark',
    index: '02',
    section: 'Theme',
    shortLabel: 'Overview (Dark)',
    title: 'Overview Command Center (Dark)',
    filename: 'Console_overview_dark_9793c87f.png',
    alt: 'AINEB Console Overview dashboard in dark mode with charcoal cards, lime active navigation highlight, warm amber Gateways enforcing card, and live decision histogram',
    easySummary:
      'The same live home dashboard in native dark mode, designed for security operations teams monitoring AI agents around the clock without glare.',
    technicalSummary:
      'Native dark theme of the Phase 19 Console v1 interface preserving contrast on dark surfaces, retaining the high-visibility amber Gateways enforcing card, lime active navigation indicators, and real-time decision histograms.',
    highlightsEasy: [
      'Instant light/dark toggle right in the top bar next to notifications and settings.',
      'High-contrast amber Gateway card keeps enforcement status unmistakable at a glance.',
      'Identical live counters, held-approval alerts, and attack-runner status in dark mode.',
    ],
    highlightsTechnical: [
      'Semantic surface tokens keep data density crisp without sacrificing WCAG contrast on status counters.',
      'Sidebar live gateway health card ("1 of 1 live · Last attack round: all 27 refused") stays anchored at the bottom.',
      'Zero layout shift when toggling between Light and Dark console themes.',
    ],
    relatedLessonSlug: 'phase18-19-console-wizard',
    relatedLessonLabel: 'Module 08 · Management API & Console v1',
    themeVariant: 'dark',
  },
  {
    id: 'live-feed',
    index: '03',
    section: 'Monitor',
    shortLabel: 'Live Feed',
    title: 'Real-Time Decision Stream',
    filename: 'Console_live_7a4136dd.png',
    alt: 'AINEB Console Live feed showing 57 allowed, 33 refused or blocked, and 2 held decisions with filter tabs and real-time rows for canary-attacker and malformed requests',
    easySummary:
      'A live ticker showing every single action an AI agent tries to take as the gateway decides it — with instant filters for blocked calls, held requests, and Watch-Only trials.',
    technicalSummary:
      'Bounded Server-Sent Events (/v1/events/stream) feed displaying timestamped gate verdicts with query strings stripped to prevent secret leakage. Filters slice Everything, Refused, Held, Watch-only, and Admin actions alongside a live Waiting-for-a-person drawer.',
    highlightsEasy: [
      'Pause the feed at any second to inspect suspicious traffic without losing your place.',
      'Clearly labels why each call was refused (for example: destination not on the list, no pass, or malformed request).',
      'Right-hand panel keeps pending human approvals one click away while watching live events.',
    ],
    highlightsTechnical: [
      'Distinguishes policy refusals (unknown route) from strict HTTP parser & auth rejections (no pass, DuplicateHeader, Malformed).',
      'Dedicated Watch-only filter isolates would_deny / would_hold tags during zero-breakage onboarding.',
      'Bounded event stream emits explicit gap notices rather than silently dropping audit visibility.',
    ],
    relatedLessonSlug: 'phase18-19-console-wizard',
    relatedLessonLabel: 'Module 08 · Management API & Console v1',
  },
  {
    id: 'agents-fleet',
    index: '04',
    section: 'Monitor',
    shortLabel: 'Agents',
    title: 'Agent Fleet, Taint & One-Click Block',
    filename: 'Console_agents_ab5f0425.png',
    alt: 'AINEB Console Agents page displaying 6 active agents including canary-attacker, docs-search, invoice-extractor, and ledger-agent with SPIFFE IDs, taint warnings, allow/refuse ratios, and Block buttons',
    easySummary:
      'A live roster of every AI agent running on your network — showing who owns it, whether it has read outside untrusted content, how often it was blocked, and a one-click Block button to pause it immediately.',
    technicalSummary:
      'Per-agent inventory showing SPIFFE workload identities (spiffe://trial/agent/...), active/idle/restricted session filters, server-side taint state ("Read outside content and sensitive data"), request allow/refuse ratios, human delegators, and reversible Phase 18 /v1/blocks triggers.',
    highlightsEasy: [
      'Shows which person each AI agent is working for (such as li.wei, sam, or canary).',
      'Flags restricted sessions when an agent has touched both outside content and sensitive data.',
      'One-click Block pauses a misbehaving agent right away — and can be undone cleanly later.',
    ],
    highlightsTechnical: [
      'Separates Fleet, Blocked, and Restricted sessions so tainted agents stand out immediately.',
      'Surfaces exact SPIFFE workload IDs and scoped route prefixes (/pay, /files) per agent card.',
      'Block writes to durable blocks.json before enforcing 401 BlockedAgent, distinct from permanent fleet-wide revocation.',
    ],
    relatedLessonSlug: 'taint-ifc-risk-state-machine',
    relatedLessonLabel: 'Module 05 · Server-Side Taint & Graduated Risk',
  },
  {
    id: 'hosts-confinement',
    index: '05',
    section: 'Monitor',
    shortLabel: 'Hosts',
    title: 'Host Confinement & Shadow Agent Discovery',
    filename: 'Console_hosts_073766ec.png',
    alt: 'AINEB Console Hosts page scanning dev-laptop-7 showing 3 unconfined agents, 1 talking straight to a model API around the gateway, 1 confined by aineb-run, with copyable aineb-run command and Stop this agent button',
    easySummary:
      'Scans developer laptops and servers every few seconds to spot AI agents trying to sneak around the gateway — and gives you the exact command to lock them inside the sandbox or stop them on the spot.',
    technicalSummary:
      'Live host posture view powered by aineb-discover and rootless aineb-run: audits running processes (4 agents among 99 processes on dev-laptop-7), flags direct egress bypassing the gateway (e.g. codex reaching api.openai.com directly), lists missing isolation primitives (network namespace, seccomp, no_new_privs), and generates copy-ready confinement commands.',
    highlightsEasy: [
      'Catches shadow AI tools talking straight to external model APIs outside the security gate.',
      'Lists exactly what safety locks are missing and provides a one-click Copy command to confine the agent.',
      'Includes an immediate Stop this agent button for unconfined processes that should not be running.',
    ],
    highlightsTechnical: [
      'Separates Not confined (3), Around the gateway (1), and Confined by aineb-run (1) on each scanned host.',
      'Inspects real kernel confinement properties: dedicated network namespace, seccomp-bpf filter, and PR_SET_NO_NEW_PRIVS.',
      'Emits exact aineb-run --gateway 127.30.77.13:8443 -- ... launch lines per discovered command.',
    ],
    relatedLessonSlug: 'phase15-16-lifecycle-saas-clf',
    relatedLessonLabel: 'Module 08 · Discovery, SSF & SaaS Agents',
  },
  {
    id: 'approvals-inbox',
    index: '06',
    section: 'Control',
    shortLabel: 'Approvals',
    title: 'Human-in-the-Loop Approvals Inbox',
    filename: 'Console_approvals_977eb765.png',
    alt: 'AINEB Console Approvals page showing 2 pending money-moving requests from ledger-agent and docs-search with exact JSON payloads, countdown timers, enrolled approver priya-phone, and Review buttons',
    easySummary:
      'Whenever an AI agent tries to move money or perform an action that cannot be undone, the gateway pauses it here so an authorized human can read the exact request and approve or deny it.',
    technicalSummary:
      'Cryptographically bound step-up approval inbox (/v1/approvals): displays exact method, route, JSON payload (POST /pay {"to":"acme-supplies","amount":1200}), delegating user, TTL countdown (12 min left), and enrolled hardware/key approvers (priya-phone). Admin bearer tokens cannot approve — only the approver’s own Ed25519 key can sign. Since Phase 27 (16 December) the same page also approves with a passkey (WebAuthn, one tap, single use) and has a Passkeys tab; since PR #66/#67 (20 December) held requests can also alert approvers on Slack, Teams, ntfy, e-mail, a signed webhook or a phone (Web Push). This screenshot predates both.',
    highlightsEasy: [
      'Shows the exact recipient and dollar amount before anyone approves a money-moving call.',
      'Clear safety rule at the top: only an enrolled approver’s own key can approve, while any operator can deny.',
      'Every request has a short countdown timer so stale requests automatically expire safely.',
    ],
    highlightsTechnical: [
      'Separates Waiting (2) and Decided (0) queues with explicit effect tagging ("moves money").',
      'Enforces cryptographic separation of duties: /v1/approvals/{id}/approve rejects admin bearer tokens without a valid Ed25519 signature over action hash, session, and taint epoch.',
      'Tracks enrolled approver keys directly in the summary bar (e.g., 1 enrolled: priya-phone).',
      'Phase 27 adds passkey approval: the device signs SHA-256 of the exact approval body (action hash, session, taint epoch, approver, expiry, nonce); tested with a virtual authenticator only, gateway-level approvers only.',
    ],
    relatedLessonSlug: 'taint-ifc-risk-state-machine',
    relatedLessonLabel: 'Module 05 · Step-Up Approvals & Taint',
  },
  {
    id: 'console-sign-in',
    index: '07',
    section: 'Access',
    shortLabel: 'Sign-In',
    title: 'Role-Bound Console Sign-In',
    filename: 'Console_sign-in_d5da642d.png',
    alt: 'AINEB Console Sign-In screen with Console password form on the left and a warm amber-to-lime visual panel on the right showing Allowed, Held for approval, and Refused agent examples',
    easySummary:
      'The clean entry screen for the AINEB Console. Your account role automatically controls whether you can only watch live traffic or actively block and manage agents.',
    technicalSummary:
      'Token-isolated Console v1 authentication entry supporting local console password for ./trial.sh and OIDC/Entra/Okta group-to-role mapping for Viewer (GET-only) vs. Admin tokens, keeping bearer credentials isolated server-side behind HttpOnly session cookies. With `CONSOLE_OIDC` set the password becomes emergency access (hidden behind a link, logged as `emergency_sign_in`). An SSO-first page with one button per provider was merged on 18 December (PR #65) but stays dormant until the server half is built, so this is still the page people see.',
    highlightsEasy: [
      'Clean sign-in experience explaining immediately that every agent action is tied to a real person.',
      'Read-only viewers and administrators get automatic permissions based on their company group.',
      'Highlights the three core outcomes right on the welcome card: Allowed, Held for approval, and Refused.',
    ],
    highlightsTechnical: [
      'Maps enterprise IdP app roles or groups cleanly into Viewer (read-only) vs. Admin privileges.',
      'Browser never stores raw gateway admin tokens in localStorage — BFF holds tokens server-side.',
      'Works out of the box with ./trial.sh local password or Entra ID / Okta OIDC via the 7-step Setup Wizard.',
    ],
    relatedLessonSlug: 'phase13-idsvc-waf',
    relatedLessonLabel: 'Module 07 · OIDC/SPIRE Identity Service',
  },
];
