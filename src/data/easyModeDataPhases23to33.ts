// Easy-mode text for module 11 (phases 23 to 33). Kept in its own file so the
// main easyModeData.ts stays readable; merged into EASY_LESSONS there.
// Structural type only (no import) to avoid a circular import with easyModeData.ts.

interface EasyStep {
  heading: string;
  analogyTitle: string;
  analogy: string;
  paragraphs: string[];
  takeaway: string;
  changes?: string[];
}

interface EasyLesson {
  subtitle: string;
  objectives: string[];
  steps: Record<number, EasyStep>;
}

export const EASY_MODULE_SUMMARY_PHASES_23_TO_33 = {
  easyBlurb:
    'What changed in the last week of building: a real company sign-in tested, two long runs that found and fixed a memory leak, one-tap phone approvals, alerts on your phone, and an honest security check.',
  techBlurb:
    'Live Entra ID (13/13), 24 h + 6 h soaks, aineb-agent, structured refusals, revocation on change, passkey approvals (44/44), Web Push alerts, SIEM/OCSF, graceful shutdown, Redis TLS, streaming, cloud KMS (stand-ins), Phase 33 audit (111/111).',
};

export const EASY_LESSONS_PHASES_23_TO_33: Record<string, EasyLesson> = {
  'phase23-azure-entra-soaks': {
    subtitle:
      'Testing with a real company sign-in system for the first time, and running the system for a whole day to see what slowly goes wrong.',
    objectives: [
      'Understand what it means that a real Microsoft company login was tested, and what was still not tested',
      'See what the long 24-hour and 6-hour runs found: a slow memory leak, then the fix',
      'Know which limits are still honest open points (no multi-day run yet, one check left failed)',
    ],
    steps: {
      1: {
        heading: 'A real company badge office, not a look-alike',
        analogyTitle: 'Testing with a real passport instead of a sample card',
        analogy:
          'Until now the security desk was trained with sample passports printed to look real. This time a real passport office (Microsoft Entra ID) issued a real one, and the desk had to accept it and reject every fake.',
        paragraphs: [
          'A person signed in to a real Microsoft Entra ID test company. AINEB’s identity service checked that login against Microsoft’s real public keys, accepted the genuine one and refused every forged version: all 13 checks passed.',
          'The same week the system ran on two real Azure machines in South India, and 40 of 41 test files passed completely. One old upgrade check could not run at all, because the old version it needs was never saved, so it is marked skipped, not passed.',
        ],
        takeaway:
          'Real Microsoft logins now work; Okta and some other cases are still only tested with look-alikes.',
      },
      2: {
        heading: 'Running all day to catch slow problems',
        analogyTitle: 'Leaving a tap running overnight to find a slow drip',
        analogy:
          'Some leaks only show up if you watch for hours. A 24-hour run showed the gateway slowly using more memory, like a drip filling a bucket. After the fix, a 6-hour run showed the drip had almost stopped.',
        paragraphs: [
          'The 24-hour run found each gateway growing about 21 MB of memory an hour, because an old version kept every log record in memory. That was fixed, and the 6-hour re-run showed only 0.5 to 0.7 MB an hour.',
          'In the 6-hour run, all 712 emergency stops reached both gateways within 2 seconds, and none of the 974,208 normal requests failed outside the planned faults. One check about open files failed by a small margin in both runs; the team believes the limit was set too low but left it marked failed rather than changing the rule after the fact.',
        ],
        takeaway:
          'Long runs found a real leak and proved the fix; runs longer than a day are still to come.',
        changes: [
          'Memory leak found in 24 hours and fixed',
          '712 of 712 emergency stops worked within 2 seconds',
        ],
      },
    },
  },

  'phase24-26-agent-refusals-revocation': {
    subtitle:
      'A small helper that lets any AI agent use AINEB without changing its code, clearer “no” answers, and instant removal when someone leaves a team.',
    objectives: [
      'Understand how a small helper on the same computer signs every request for an AI agent that knows nothing about AINEB',
      'See how a refusal now tells the agent what to do next, instead of just saying no',
      'Learn how removing a person from a team now stops their AI helpers right away',
    ],
    steps: {
      1: {
        heading: 'A helper that signs for the agent, and refusals that explain themselves',
        analogyTitle: 'A personal assistant who carries your ID and stamps every letter',
        analogy:
          'Instead of teaching every AI agent how to show its badge, a small assistant sits next to it, holds the badge, and stamps every letter the agent sends. When the gate says no, it now also says why and what to do next: wait, change plans, fix the request, try later, sign in again, or stop.',
        paragraphs: [
          'The helper, called aineb-agent, runs on the same computer as the AI agent. You sign in once in your browser; after that it keeps a short-lived pass ready and adds the right signatures to every request. All 38 checks passed.',
          'When the gateway refuses something, the answer now carries a stable reason code and one of six next actions the agent can follow. For security, every “who are you?” refusal looks exactly the same, so an attacker learns nothing. All 18 checks passed.',
        ],
        takeaway:
          'Agents need no code changes to use AINEB, and a refusal now tells them what to do next.',
      },
      2: {
        heading: 'Leaving a team now stops your AI helpers at once',
        analogyTitle: 'Cancelling a key card the moment someone leaves',
        analogy:
          'Before, when someone left a team, their key card stopped getting renewed but the current card still opened doors for up to 5 minutes. Now the card is cancelled on the spot, and anyone already inside a room is walked out.',
        paragraphs: [
          'When a person is removed from a project, a project is archived, or a permission is deleted, AINEB now cancels every pass that relied on it and closes the open connections. Before, an old pass kept working for up to 300 seconds.',
          'A manual block on a gateway now also closes connections that were already open, such as a long upload. All 20 checks passed on one machine. A change made inside Microsoft’s own system still reaches AINEB only through a sign-out signal or the person’s next login.',
        ],
        takeaway:
          'Removing access now takes effect immediately instead of after a 5-minute wait.',
        changes: [
          'Passes cancelled when a member, project or permission goes',
          'Blocks close connections that were already open',
        ],
      },
    },
  },

  'phase27-passkeys-alerts-sso': {
    subtitle:
      'Approving a risky action with one tap of your phone or security key, getting alerts wherever you are, and a new sign-in page that is still waiting for its back end.',
    objectives: [
      'Understand what you are actually approving when you tap your passkey, and what the device cannot show you',
      'See how the console tells approvers a request is waiting, without ever putting the request itself in the alert',
      'Know that the new single-sign-on-first page is built but not switched on yet',
    ],
    steps: {
      1: {
        heading: 'One tap approves exactly one action',
        analogyTitle: 'Signing one specific cheque, not a blank one',
        analogy:
          'A passkey approval is like signing one cheque with the amount and payee already written in. The signature fits only that cheque, only once, and only from you.',
        paragraphs: [
          'When an AI agent tries something risky, like a payment, the gateway holds it. An approver can now approve it in the console with a passkey, the same kind used to sign in to many websites. The passkey signs a fingerprint of that exact action, for that approver, and it can be used only once. All 44 checks passed.',
          'Honest limit: the passkey device itself cannot show you what it is signing, so you rely on the console screen being honest. It has not yet been tested with a real phone, Touch ID or a hardware key, and team-level (project) approvers still approve from the command line.',
        ],
        takeaway:
          'Approvals are now one tap, and the tap is tied to one exact action.',
      },
      2: {
        heading: 'Alerts reach you, but approving stays in the console',
        analogyTitle: 'A doorbell that rings your phone, but the door only opens with your key',
        analogy:
          'When something is waiting, your phone buzzes like a doorbell. The buzz says someone is at the door, not what they are carrying, and you still need your own key at the door to let them in.',
        paragraphs: [
          'The console can now send alerts to Slack, Microsoft Teams, ntfy, e-mail, a signed webhook, and straight to phones and computers with web push, with no app store. Messages to phones are encrypted so the push service cannot read them, and once the request is handled the alert changes to “Already handled”.',
          'A new sign-in page that puts company single sign-on first was also added. It is only the page so far: the server parts it needs are not built yet, so people still see the old sign-in page for now.',
        ],
        takeaway:
          'You hear about waiting requests anywhere; you still approve them in the console with your passkey.',
        changes: [
          'Alerts on Slack, Teams, ntfy, e-mail, webhook and phones',
          'New sign-in page added, not switched on yet',
        ],
      },
    },
  },

  'phase28-32-operations': {
    subtitle:
      'Five practical upgrades for running AINEB in a real company: sending logs to security tools, shutting down cleanly, locking the replay store, passing AI answers through live, and keeping key signing keys in a cloud vault.',
    objectives: [
      'Understand how every AINEB decision can now flow into a company’s security log tool, and how the gateway shuts down without losing work',
      'See how the replay-protection store is now reached over an encrypted, checked connection',
      'Know what live streaming and cloud key vaults protect, and where they were only tested with stand-ins',
    ],
    steps: {
      1: {
        heading: 'Logs to the security team, clean shutdowns, and an encrypted replay store',
        analogyTitle: 'Copying the visitor book to head office, and closing the shop properly',
        analogy:
          'Every visitor entry is now also sent to head office’s security system, each with a stamp showing which sealed page of the book it belongs to. At closing time, the gate stops letting new people in, finishes serving those inside, then seals the book.',
        paragraphs: [
          'AINEB can now send its decisions to a company’s security log system (in the common OCSF format, or to Splunk), and each record points to the signed log page that covers it: 33 of 33 checks. When told to stop, it now finishes the requests in progress before exiting: 40 of 40 checks.',
          'The store that remembers which requests were already used (so they cannot be replayed) can now be reached over encrypted TLS with a checked certificate and its own user account, and its password can live in a separate file: 40 of 40 checks. These were tested with stand-in or local services, not a real Splunk or a managed cloud Redis.',
        ],
        takeaway:
          'AINEB now fits into a company’s security tools and shuts down without losing work.',
      },
      2: {
        heading: 'Live AI answers, and keys that stay in a vault',
        analogyTitle: 'Reading a letter as it is being written, and a stamp that never leaves the bank',
        analogy:
          'Streaming is like reading a long letter as it is being typed: the checker reads it in chunks and can stop the rest once it spots a problem, but it cannot un-send what you already read. The cloud vault is like a bank that stamps documents for you without ever handing over the stamp.',
        paragraphs: [
          'AI answers can now pass through as they are produced instead of all at once. The gateway checks the text in chunks; if it finds an attack phrase, it flags the session before the answer ends and can cut off the rest. 56 of 56 checks passed against a scripted stand-in.',
          'The two most important signing keys can now be kept in Google Cloud KMS or Azure Key Vault. This was tested only against stand-in servers, never a real cloud vault, and other keys are still kept in files.',
        ],
        takeaway:
          'Live answers are checked as they flow, and key signing keys can live in a cloud vault, with honest limits.',
        changes: [
          'AI answers stream through and are checked in chunks',
          'Main signing keys can live in a cloud vault (tested with stand-ins only)',
        ],
      },
    },
  },

  'phase33-security-audit': {
    subtitle:
      'A careful security check of the whole system by the team itself, what it found and fixed, and the honest list of what is still open.',
    objectives: [
      'Understand what the security check tested and how many attacks were stopped',
      'Know why an internal check is not the same as an outside expert test',
      'Remember the list of things still open before real company use',
    ],
    steps: {
      1: {
        heading: '72 attacks against the real programs',
        analogyTitle: 'A fire drill run by the building’s own staff',
        analogy:
          'The staff set small controlled fires all over the building to see which alarms and doors worked. Most worked, a few did not, and every one that did not was written down. It is still not the same as an outside fire inspector.',
        paragraphs: [
          'The team ran 72 attacks against the real AINEB programs: 67 were stopped and 5 were recorded as known gaps, such as one sender being able to take up every connection slot, and the leak scanner missing a key written in certain disguised ways. All 111 engine checks and 155 console checks pass.',
          'It also fixed real problems it found, such as sneaky web addresses that could slip past, files that other users on the machine could read, and a weakness in how the console sends e-mail. Everything ran in a safe test area; nothing was attacked on the live machines.',
        ],
        takeaway:
          'An honest self-check found and fixed real problems, and wrote down the 5 it could not fix yet.',
      },
      2: {
        heading: 'What is still open',
        analogyTitle: 'A to-do list pinned next to the trophy shelf',
        analogy:
          'Next to all the passing results, the team keeps a visible to-do list. Showing both is what makes the trophies believable.',
        paragraphs: [
          'Done since the big cloud tests: real Microsoft logins, one-tap approvals, instant removal when someone leaves, an encrypted replay store, live streaming, cloud vault support, and a full-day run.',
          'Still open: an outside expert security test, a test with a real cloud key vault, real Okta and SaaS-agent companies, an outside public log, encrypted links between the emergency-stop servers, runs longer than a day, a per-sender connection limit, the server side of the new sign-in page, and changing an old lab password that is still in the project’s history.',
        ],
        takeaway:
          'The list of open items stays public until each one is tested for real.',
        changes: [
          'Closed: Microsoft login, passkeys, instant removal, encrypted store, streaming, vault support',
          'Open: outside pen test, real vault, Okta, longer runs, connection limit, sign-in server, old password',
        ],
      },
    },
  },
};
