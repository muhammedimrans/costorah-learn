import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NONCE_TTL_SECS,
  applyRiskCooldown,
  calculateCourseProgress,
  canApplyV2Change,
  computeV2RouteRisk,
  detectCanaryExfiltration,
  encodeCanaryPayload,
  escalateRiskMode,
  evaluateAinebGate,
  filterSearchItems,
  selectRecommendedBpfMapProfile,
} from './ainebMath.ts';
import { ALL_LESSONS, COURSE_MODULES } from '../data/courseData.ts';
import {
  EASY_LESSONS,
  EASY_MODULE_SUMMARIES,
  getEasyLabExplanation,
} from '../data/easyModeData.ts';
import type {
  CourseModule,
  GateSimulationInput,
  SearchItem,
  V2ProjectRoute,
} from '../types/aineb.ts';

function baseGateInput(overrides: Partial<GateSimulationInput> = {}): GateSimulationInput {
  return {
    tlsState: 'tls13_pq_hybrid',
    httpAttack: 'none',
    agentTier: 'native_pop',
    tokenValid: true,
    delegationTampered: false,
    gatewayMatchesPop: true,
    nonceStatus: 'fresh',
    adminBlocked: false,
    revocationAxis: 'none',
    connectionIdentitySwitched: false,
    raLogRollback: false,
    raHeartbeatAgeMs: 42,
    wafState: 'clean',
    mcpState: 'pinned_ok',
    watchOnlyRollout: false,
    routeKnown: true,
    untrustedSeen: false,
    sensitiveSeen: false,
    riskMode: 'Open',
    secondsSinceNarrowSignal: 0,
    effect: 'Read',
    approval: 'none',
    canaryEncoding: 'none',
    canarySecret: 'CANARY-9F2A-COST',
    actionTarget: '/files/invoices/export',
    ...overrides,
  };
}

test('monotonic risk escalation only raises mode and only Narrow decays after 300s', () => {
  assert.equal(escalateRiskMode('Open', 'Narrow'), 'Narrow');
  assert.equal(escalateRiskMode('Quarantine', 'Narrow'), 'Quarantine');
  assert.equal(escalateRiskMode('Closed', 'Open'), 'Closed');

  assert.deepEqual(applyRiskCooldown('Narrow', 299), { mode: 'Narrow', decayed: false });
  assert.deepEqual(applyRiskCooldown('Narrow', 300), { mode: 'Open', decayed: true });
  assert.deepEqual(applyRiskCooldown('Quarantine', 9999), { mode: 'Quarantine', decayed: false });
  assert.deepEqual(applyRiskCooldown('Closed', 9999), { mode: 'Closed', decayed: false });
  assert.equal(NONCE_TTL_SECS, 11);
});

test('Phase 7/7b token, delegation T14, PoP gateway binding T16, nonce outage, and stale fence all fail closed', () => {
  const t14 = evaluateAinebGate(baseGateInput({ delegationTampered: true }));
  assert.equal(t14.decision, 'Deny');
  assert.equal(t14.denyReason, 'DelegationSwapped');
  assert.equal(t14.upstreamCalled, false);

  const t16 = evaluateAinebGate(baseGateInput({ gatewayMatchesPop: false }));
  assert.equal(t16.decision, 'Deny');
  assert.equal(t16.denyReason, 'BadPopGatewayMismatch');

  const storeDown = evaluateAinebGate(baseGateInput({ nonceStatus: 'store_down' }));
  assert.equal(storeDown.decision, 'Deny');
  assert.equal(storeDown.denyReason, 'StoreUnavailable');

  const fenced = evaluateAinebGate(baseGateInput({ raHeartbeatAgeMs: 305 }));
  assert.equal(fenced.decision, 'Deny');
  assert.equal(fenced.denyReason, 'StaleFenceActive');
  assert.equal(fenced.staleFenceTriggered, true);
});

test('Phase 10 gateway defenses block HTTP smuggling, RA rollback, G9 identity switch, and unknown 404 routes', () => {
  const smuggle = evaluateAinebGate(baseGateInput({ httpAttack: 'cl_te_smuggle' }));
  assert.equal(smuggle.decision, 'Deny');
  assert.equal(smuggle.denyReason, 'HttpSmugglingBlocked');
  assert.equal(smuggle.httpStatus, 400);
  assert.equal(smuggle.upstreamCalled, false);

  const slowloris = evaluateAinebGate(baseGateInput({ httpAttack: 'slowloris' }));
  assert.equal(slowloris.httpStatus, 408);

  const rollback = evaluateAinebGate(baseGateInput({ raLogRollback: true }));
  assert.equal(rollback.decision, 'Deny');
  assert.equal(rollback.denyReason, 'RaRollbackDetected');
  assert.equal(rollback.httpStatus, 503);

  const g9 = evaluateAinebGate(baseGateInput({ connectionIdentitySwitched: true }));
  assert.equal(g9.decision, 'Deny');
  assert.equal(g9.denyReason, 'ConnectionIdentitySwitch');
  assert.equal(g9.httpStatus, 403);

  const unknownRoute = evaluateAinebGate(baseGateInput({ routeKnown: false }));
  assert.equal(unknownRoute.decision, 'Deny');
  assert.equal(unknownRoute.denyReason, 'UnknownRoute404');
  assert.equal(unknownRoute.httpStatus, 404);
});

test('Phase 11 TLS 1.3 / mTLS and shared Redis 7 restart blackout & read-only checks all fail closed', () => {
  const tls12 = evaluateAinebGate(baseGateInput({ tlsState: 'tls12_or_plain' }));
  assert.equal(tls12.decision, 'Deny');
  assert.equal(tls12.denyReason, 'TlsHandshakeRejected');
  assert.equal(tls12.upstreamCalled, false);

  const slowTls = evaluateAinebGate(baseGateInput({ tlsState: 'slow_handshake' }));
  assert.equal(slowTls.decision, 'Deny');
  assert.equal(slowTls.denyReason, 'TlsHandshakeRejected');
  assert.equal(slowTls.httpStatus, 408);

  const badCa = evaluateAinebGate(baseGateInput({ tlsState: 'mtls_bad_ca' }));
  assert.equal(badCa.decision, 'Deny');
  assert.equal(badCa.denyReason, 'MtlsCertRejected');
  assert.equal(badCa.upstreamCalled, false);

  const mtlsOk = evaluateAinebGate(baseGateInput({ tlsState: 'tls13_mtls_ok' }));
  assert.equal(mtlsOk.decision, 'Allow');
  assert.equal(mtlsOk.upstreamCalled, true);

  const restartBlackout = evaluateAinebGate(
    baseGateInput({ nonceStatus: 'redis_restart_blackout' })
  );
  assert.equal(restartBlackout.decision, 'Deny');
  assert.equal(restartBlackout.denyReason, 'RedisRestartBlackout');
  assert.equal(restartBlackout.httpStatus, 503);

  const readOnly = evaluateAinebGate(baseGateInput({ nonceStatus: 'redis_readonly' }));
  assert.equal(readOnly.decision, 'Deny');
  assert.equal(readOnly.denyReason, 'RedisReadOnly');
  assert.equal(readOnly.httpStatus, 503);

  assert.ok(getEasyLabExplanation(tls12).headline.includes('TLS 1.3'));
  assert.ok(getEasyLabExplanation(badCa).headline.includes('certificate'));
  assert.ok(getEasyLabExplanation(restartBlackout).headline.includes('11-second'));
  assert.ok(getEasyLabExplanation(readOnly).headline.includes('read-only'));
});

test('Phases 12–19 PQ TLS, Coraza WAF, MCP pinning, DLP, SaaS tiers, Admin Block, and Watch-Only rollout behave accurately', () => {
  const pqReq = evaluateAinebGate(
    baseGateInput({ tlsState: 'tls13_classical_only_rejected' })
  );
  assert.equal(pqReq.decision, 'Deny');
  assert.equal(pqReq.denyReason, 'PqHybridRequired');
  assert.equal(pqReq.httpStatus, 426);

  const pqOk = evaluateAinebGate(baseGateInput({ tlsState: 'tls13_pq_hybrid' }));
  assert.equal(pqOk.decision, 'Allow');
  assert.equal(pqOk.receipt.txnTokenIssued, true);

  const wafBlock = evaluateAinebGate(baseGateInput({ wafState: 'enforce_block' }));
  assert.equal(wafBlock.decision, 'Deny');
  assert.equal(wafBlock.denyReason, 'WafBlocked');
  assert.equal(wafBlock.httpStatus, 403);

  const rugPull = evaluateAinebGate(baseGateInput({ mcpState: 'rug_pull_changed' }));
  assert.equal(rugPull.decision, 'Deny');
  assert.equal(rugPull.denyReason, 'McpRugPullBlocked');

  const dlpBlock = evaluateAinebGate(baseGateInput({ mcpState: 'dlp_secret_leak' }));
  assert.equal(dlpBlock.decision, 'Deny');
  assert.equal(dlpBlock.denyReason, 'DlpBlocked');

  // Phase 16 SaaS DPoP starts tainted so WriteIrreversible requires StepUp even when untrustedSeen=false
  const saasWrite = evaluateAinebGate(
    baseGateInput({ agentTier: 'saas_dpop', effect: 'WriteIrreversible' })
  );
  assert.equal(saasWrite.decision, 'StepUp');
  assert.equal(saasWrite.lethalTrifectaActive, true);
  assert.ok(saasWrite.receipt.taintFlags.includes('SAAS_TAINTED_START'));

  const saasBadIp = evaluateAinebGate(
    baseGateInput({ agentTier: 'saas_bearer_bad_ip' })
  );
  assert.equal(saasBadIp.decision, 'Deny');
  assert.equal(saasBadIp.denyReason, 'PlatformTierRejected');

  // Phase 18 reversible Admin Block
  const adminBlock = evaluateAinebGate(baseGateInput({ adminBlocked: true }));
  assert.equal(adminBlock.decision, 'Deny');
  assert.equal(adminBlock.denyReason, 'AdminBlocked');
  assert.equal(adminBlock.httpStatus, 401);

  // Phase 19 Watch-Only logs would_hold / would_deny on policy rules, but ALWAYS enforces AdminBlock & BadSig
  const watchHold = evaluateAinebGate(
    baseGateInput({
      watchOnlyRollout: true,
      untrustedSeen: true,
      sensitiveSeen: true,
      effect: 'Money',
    })
  );
  assert.equal(watchHold.decision, 'Allow');
  assert.equal(watchHold.watchOnlyBypass, 'would_hold');
  assert.equal(watchHold.receipt.watchOnlyTag, 'would_hold');

  const watchWaf = evaluateAinebGate(
    baseGateInput({ watchOnlyRollout: true, wafState: 'enforce_block' })
  );
  assert.equal(watchWaf.decision, 'Allow');
  assert.equal(watchWaf.watchOnlyBypass, 'would_deny');

  const watchStillBlocksAdmin = evaluateAinebGate(
    baseGateInput({ watchOnlyRollout: true, adminBlocked: true })
  );
  assert.equal(watchStillBlocksAdmin.decision, 'Deny');
  assert.equal(watchStillBlocksAdmin.denyReason, 'AdminBlocked');

  const watchStillBlocksBadSig = evaluateAinebGate(
    baseGateInput({ watchOnlyRollout: true, tokenValid: false })
  );
  assert.equal(watchStillBlocksBadSig.decision, 'Deny');
  assert.equal(watchStillBlocksBadSig.denyReason, 'BadSig');

  // Verify Easy Mode explanations exist for new Phase 12-19 verdicts
  assert.ok(getEasyLabExplanation(pqReq).headline.length > 5);
  assert.ok(getEasyLabExplanation(wafBlock).headline.length > 5);
  assert.ok(getEasyLabExplanation(rugPull).headline.length > 5);
  assert.ok(getEasyLabExplanation(dlpBlock).headline.length > 5);
  assert.ok(getEasyLabExplanation(adminBlock).headline.length > 5);
  assert.ok(getEasyLabExplanation(watchHold).headline.includes('Watch-Only'));
});

test('Phase 8 canary scanner catches raw, base64 blob, hex, and URL-encoded leaks and diverts to Honeypot Sink', () => {
  const secret = 'CANARY-9F2A-COST';
  for (const enc of ['raw', 'base64_blob', 'hex', 'url_encoded'] as const) {
    const payload = encodeCanaryPayload(secret, enc);
    const scan = detectCanaryExfiltration(payload, secret);
    assert.equal(scan.detected, true, `expected ${enc} to be caught`);
    assert.equal(scan.matchedEncoding, enc);

    const res = evaluateAinebGate(baseGateInput({ canaryEncoding: enc }));
    assert.equal(res.decision, 'Sink');
    assert.equal(res.effectiveModeAfter, 'Quarantine');
    assert.equal(res.upstreamCalled, false);
    assert.equal(res.httpStatus, 200);
  }
});

test('Phase 8 lethal trifecta requires valid single-use approval and voids stale taint approvals', () => {
  const trifectaNoApproval = evaluateAinebGate(
    baseGateInput({
      untrustedSeen: true,
      sensitiveSeen: true,
      effect: 'WriteIrreversible',
      approval: 'none',
    })
  );
  assert.equal(trifectaNoApproval.lethalTrifectaActive, true);
  assert.equal(trifectaNoApproval.decision, 'StepUp');
  assert.equal(trifectaNoApproval.upstreamCalled, false);

  const staleApproval = evaluateAinebGate(
    baseGateInput({
      untrustedSeen: true,
      sensitiveSeen: true,
      effect: 'WriteIrreversible',
      approval: 'stale_taint',
    })
  );
  assert.equal(staleApproval.decision, 'StepUp');
  assert.equal(staleApproval.denyReason, 'ApprovalInvalid');

  const validApproval = evaluateAinebGate(
    baseGateInput({
      untrustedSeen: true,
      sensitiveSeen: true,
      effect: 'WriteIrreversible',
      approval: 'valid',
    })
  );
  assert.equal(validApproval.decision, 'Allow');
  assert.equal(validApproval.upstreamCalled, true);
});

test('Phase 9 BPF map sizing helper recommends right-sized 64K map (6 MB) for typical deployments', () => {
  const rightSized = selectRecommendedBpfMapProfile(24_000);
  assert.equal(rightSized.recommendedEntries, 65_536);
  assert.equal(rightSized.mode, 'prealloc');
  assert.equal(rightSized.estimatedMemlockMb, 6);

  const hugeSparse = selectRecommendedBpfMapProfile(2_000_000);
  assert.equal(hugeSparse.mode, 'noprealloc');
  assert.equal(hugeSparse.estimatedMemlockMb, 256);
});

test('calculateCourseProgress and filterSearchItems stay deterministic', () => {
  const mockModules: CourseModule[] = [
    {
      id: 'm1',
      number: '01',
      title: 'Containment Fundamentals',
      accentColor: '#7fc278',
      lessons: [
        { slug: 'l1' } as CourseModule['lessons'][number],
        { slug: 'l2' } as CourseModule['lessons'][number],
      ],
    },
    {
      id: 'm2',
      number: '02',
      title: 'Kernel Confinement',
      accentColor: '#e8834d',
      lessons: [{ slug: 'l3' } as CourseModule['lessons'][number]],
    },
  ];
  const prog = calculateCourseProgress(mockModules, ['l1', 'l3']);
  assert.equal(prog.completedCount, 2);
  assert.equal(prog.totalCount, 3);
  assert.equal(prog.percent, 67);
  assert.equal(prog.perModule.length, 2);

  const items: SearchItem[] = [
    {
      id: '1',
      type: 'lesson',
      title: 'The Unified Rust Gateway (Phase 10)',
      subtitle: 'aineb-gateway, aineb-ra, aineb-tool — 101 E2E checks & 98/99 mutations',
      meta: '06. Phase 10 Gateway & Evidence',
      targetMode: 'learn',
      lessonSlug: 'phase10-rust-gateway',
    },
    {
      id: '2',
      type: 'cheatsheet',
      title: 'Ed25519 PoP Token Verifier',
      subtitle: 'Identity-service signed postcard claims',
      meta: 'Token & PoP',
      targetMode: 'cheatsheets',
    },
  ];
  assert.equal(filterSearchItems(items, 'aineb-gateway phase 10').length, 1);
  assert.equal(filterSearchItems(items, 'postcard ed25519').length, 1);
  assert.equal(filterSearchItems(items, 'nonexistent-xyz').length, 0);
});

test('Phase 22 Envoy 1.31.0, OPA v1.23.2 AuthZEN, and Meta Llama Prompt Guard 2 rules behave accurately', () => {
  const envoyPool = evaluateAinebGate(
    baseGateInput({ frontProxy: 'envoy_shared_pool' })
  );
  assert.equal(envoyPool.decision, 'Deny');
  assert.equal(envoyPool.denyReason, 'ConnectionIdentitySwitch');
  assert.equal(envoyPool.httpStatus, 403);
  assert.equal(envoyPool.upstreamCalled, false);

  const envoySlashes = evaluateAinebGate(
    baseGateInput({ frontProxy: 'envoy_merge_slashes' })
  );
  assert.equal(envoySlashes.decision, 'Deny');
  assert.equal(envoySlashes.denyReason, 'EnvoyMergeSlashesBadPop');
  assert.equal(envoySlashes.httpStatus, 401);

  const opaDeny = evaluateAinebGate(
    baseGateInput({ policyEngine: 'opa_authzen_deny' })
  );
  assert.equal(opaDeny.decision, 'Deny');
  assert.equal(opaDeny.denyReason, 'OpaAuthzenDenied');
  assert.equal(opaDeny.httpStatus, 403);

  const opaDown = evaluateAinebGate(
    baseGateInput({ policyEngine: 'opa_authzen_down', watchOnlyRollout: true })
  );
  assert.equal(opaDown.decision, 'Deny');
  assert.equal(opaDown.denyReason, 'OpaAuthzenUnavailable');
  assert.equal(opaDown.httpStatus, 403);

  const pg2Flagged = evaluateAinebGate(
    baseGateInput({ promptGuard: 'pg2_86m_flagged', effect: 'Money' })
  );
  assert.equal(pg2Flagged.decision, 'StepUp');
  assert.ok(pg2Flagged.receipt.taintFlags.includes('CLASSIFIER:0.956'));
  assert.equal(pg2Flagged.upstreamCalled, false);

  const pg2Down = evaluateAinebGate(
    baseGateInput({ promptGuard: 'pg2_sidecar_down', effect: 'WriteIrreversible' })
  );
  assert.equal(pg2Down.decision, 'StepUp');
  assert.ok(pg2Down.receipt.taintFlags.includes('CLASSIFIER_UNAVAILABLE_UNCHECKED'));

  assert.ok(getEasyLabExplanation(envoySlashes).headline.includes('Envoy'));
  assert.ok(getEasyLabExplanation(opaDeny).headline.includes('OPA'));
  assert.ok(getEasyLabExplanation(opaDown).headline.includes('OPA'));
});

test('Costorah v2: Projects diff-risk, role approval rules, and 5 gateway isolation states behave accurately', () => {
  const baseRoute: V2ProjectRoute = {
    prefix: '/files',
    upstream: 'https://docs.acme.com',
    methods: ['GET'],
    effect: 'Read',
    rule: 'NeedsApproval',
    waf: 'Enforce',
    ratePerAgent: 60,
    responseUntrusted: true,
  };

  // Removing or tightening a route is Tightens
  assert.equal(computeV2RouteRisk(baseRoute, null, false), 'Tightens');
  assert.equal(
    computeV2RouteRisk(baseRoute, { ...baseRoute, rule: 'Deny', ratePerAgent: 30 }, false),
    'Tightens'
  );

  // Adding a safe read route, relaxing rule/WAF, raising rate, adding method, or clearing responseUntrusted is Loosens
  assert.equal(computeV2RouteRisk(null, baseRoute, false), 'Loosens');
  assert.equal(
    computeV2RouteRisk(baseRoute, { ...baseRoute, rule: 'Allow' }, false),
    'Loosens'
  );
  assert.equal(
    computeV2RouteRisk(baseRoute, { ...baseRoute, waf: 'Monitor' }, false),
    'Loosens'
  );
  assert.equal(
    computeV2RouteRisk(baseRoute, { ...baseRoute, ratePerAgent: 120 }, false),
    'Loosens'
  );
  assert.equal(
    computeV2RouteRisk(baseRoute, { ...baseRoute, methods: ['GET', 'POST'] }, false),
    'Loosens'
  );
  assert.equal(
    computeV2RouteRisk(baseRoute, { ...baseRoute, responseUntrusted: false }, false),
    'Loosens'
  );

  // Money, WriteIrreversible, changed upstream, or private upstream is always High
  assert.equal(
    computeV2RouteRisk(null, { ...baseRoute, effect: 'Money' }, false),
    'High'
  );
  assert.equal(
    computeV2RouteRisk(null, { ...baseRoute, effect: 'WriteIrreversible' }, false),
    'High'
  );
  assert.equal(
    computeV2RouteRisk(baseRoute, { ...baseRoute, upstream: 'https://other.acme.com' }, false),
    'High'
  );
  assert.equal(computeV2RouteRisk(null, baseRoute, true), 'High');

  // Role & separation-of-duties checks (mirrors aineb/src/projects.rs)
  assert.equal(canApplyV2Change('Tightens', 'alice', 'alice', ['ProjectAdmin']).ok, true);
  assert.equal(canApplyV2Change('Tightens', 'alice', 'alice', ['Approver']).ok, false);
  assert.equal(canApplyV2Change('Loosens', 'alice', 'alice', ['ProjectAdmin']).ok, false);
  assert.equal(canApplyV2Change('Loosens', 'alice', 'bob', ['ProjectAdmin']).ok, true);
  assert.equal(canApplyV2Change('High', 'alice', 'bob', ['ProjectAdmin']).ok, false);
  assert.equal(canApplyV2Change('High', 'alice', 'alice', ['CompanyAdmin']).ok, false);
  assert.equal(canApplyV2Change('High', 'alice', 'carol', ['CompanyAdmin']).ok, true);

  // Gateway v2 isolation states in evaluateAinebGate
  const activeFinance = evaluateAinebGate(baseGateInput({ projectIsolation: 'active_finance' }));
  assert.equal(activeFinance.decision, 'Allow');
  assert.equal(activeFinance.receipt.projectId, 'finance');

  const noProj = evaluateAinebGate(baseGateInput({ projectIsolation: 'no_project' }));
  assert.equal(noProj.decision, 'Deny');
  assert.equal(noProj.denyReason, 'NoProject');
  assert.equal(noProj.httpStatus, 403);
  assert.ok(getEasyLabExplanation(noProj).headline.toLowerCase().includes('project'));

  const archived = evaluateAinebGate(baseGateInput({ projectIsolation: 'project_archived' }));
  assert.equal(archived.decision, 'Deny');
  assert.equal(archived.denyReason, 'ProjectArchived');
  assert.equal(archived.httpStatus, 403);
  assert.ok(getEasyLabExplanation(archived).headline.toLowerCase().includes('archive'));

  const ssrf = evaluateAinebGate(
    baseGateInput({ projectIsolation: 'private_upstream_rebinding' })
  );
  assert.equal(ssrf.decision, 'Deny');
  assert.equal(ssrf.denyReason, 'PrivateUpstreamSsrf');
  assert.equal(ssrf.httpStatus, 403);
  assert.ok(getEasyLabExplanation(ssrf).headline.toLowerCase().includes('dns rebinding'));

  const crossApprover = evaluateAinebGate(
    baseGateInput({ projectIsolation: 'cross_project_approver', effect: 'Money' })
  );
  assert.equal(crossApprover.decision, 'StepUp');
  assert.equal(crossApprover.denyReason, 'CrossProjectApproverDenied');
  assert.equal(crossApprover.httpStatus, 403);
  assert.ok(getEasyLabExplanation(crossApprover).headline.toLowerCase().includes('approver'));

  const releaseScope = evaluateAinebGate(
    baseGateInput({ projectIsolation: 'project_release_scope_violation' })
  );
  assert.equal(releaseScope.decision, 'Deny');
  assert.equal(releaseScope.denyReason, 'ProjectReleaseScopeViolation');
  assert.equal(releaseScope.httpStatus, 403);
  assert.ok(getEasyLabExplanation(releaseScope).headline.toLowerCase().includes('release'));
});

test('Easy Mode provides 100% coverage for all 10 modules, 27 lessons, steps, and Lab verdicts', () => {
  assert.equal(COURSE_MODULES.length, 10);
  assert.equal(ALL_LESSONS.length, 27);

  for (const mod of COURSE_MODULES) {
    const summary = EASY_MODULE_SUMMARIES[mod.id];
    assert.ok(summary, `missing easy module summary for ${mod.id}`);
    assert.ok(summary.easyBlurb.length > 20);
    assert.ok(summary.techBlurb.length > 20);
  }

  for (const lesson of ALL_LESSONS) {
    const easy = EASY_LESSONS[lesson.slug];
    assert.ok(easy, `missing easy lesson for ${lesson.slug}`);
    assert.equal(
      easy.objectives.length,
      lesson.objectives.length,
      `objective count mismatch for ${lesson.slug}`
    );
    for (const step of lesson.steps) {
      const easyStep = easy.steps[step.number];
      assert.ok(easyStep, `missing easy step ${step.number} for ${lesson.slug}`);
      assert.ok(easyStep.analogy.length > 15);
      assert.ok(easyStep.paragraphs.length >= 2);
      assert.ok(easyStep.takeaway.length > 10);
    }
  }

  const allowRes = evaluateAinebGate(baseGateInput());
  const sinkRes = evaluateAinebGate(baseGateInput({ canaryEncoding: 'raw' }));
  const smuggleRes = evaluateAinebGate(baseGateInput({ httpAttack: 'cl_te_smuggle' }));
  assert.ok(getEasyLabExplanation(allowRes).headline.includes('Safe'));
  assert.ok(getEasyLabExplanation(sinkRes).headline.includes('Honeypot'));
  assert.ok(getEasyLabExplanation(smuggleRes).headline.includes('HTTP'));
});
