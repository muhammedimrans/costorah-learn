import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PROVIDERS,
  calculateCourseProgress,
  filterSearchItems,
  formatCompactNumber,
  formatCurrency,
  simulateAinebEconomics,
} from './ainebMath';
import type { CourseModule, SearchItem } from '../types/aineb';

test('simulateAinebEconomics computes normalized spend, cache savings, and guardrail status', () => {
  const nominal = simulateAinebEconomics({
    providers: DEFAULT_PROVIDERS,
    requestsPerMinute: 40,
    avgInputTokens: 1200,
    avgOutputTokens: 350,
    cacheHitRate: 0.4,
    routingOptimization: true,
    monthlyBudgetUsd: 50000,
  });

  assert.equal(nominal.monthlyRequests, 40 * 43200);
  assert.ok(nominal.rawMonthlySpendUsd > nominal.normalizedMonthlySpendUsd);
  assert.ok(nominal.cacheSavingsUsd > 0);
  assert.ok(nominal.routingSavingsUsd > 0);
  assert.equal(nominal.guardrailStatus, 'nominal');
  assert.equal(nominal.breakdown.length, DEFAULT_PROVIDERS.length);

  const breached = simulateAinebEconomics({
    providers: DEFAULT_PROVIDERS,
    requestsPerMinute: 120,
    avgInputTokens: 2000,
    avgOutputTokens: 600,
    cacheHitRate: 0,
    routingOptimization: false,
    monthlyBudgetUsd: 5000,
  });

  assert.equal(breached.guardrailStatus, 'breached');
  assert.ok(breached.budgetUtilizationPct >= 100);
  assert.equal(breached.cacheSavingsUsd, 0);
  assert.equal(breached.routingSavingsUsd, 0);
});

test('simulateAinebEconomics handles zero active providers gracefully', () => {
  const empty = simulateAinebEconomics({
    providers: DEFAULT_PROVIDERS.map((p) => ({ ...p, enabled: false })),
    requestsPerMinute: 50,
    avgInputTokens: 1000,
    avgOutputTokens: 300,
    cacheHitRate: 0.3,
    routingOptimization: false,
    monthlyBudgetUsd: 10000,
  });

  assert.equal(empty.monthlyRequests, 0);
  assert.equal(empty.normalizedMonthlySpendUsd, 0);
  assert.equal(empty.guardrailStatus, 'nominal');
  assert.deepEqual(empty.breakdown, []);
});

test('calculateCourseProgress aggregates completed lessons per module', () => {
  const fakeModules = [
    {
      id: 'm1',
      number: '01',
      title: 'Foundations',
      accentColor: '#5fae57',
      lessons: [{ slug: 'a' }, { slug: 'b' }],
    },
    {
      id: 'm2',
      number: '02',
      title: 'Control',
      accentColor: '#7c63d0',
      lessons: [{ slug: 'c' }, { slug: 'd' }],
    },
  ] as unknown as CourseModule[];

  const progress = calculateCourseProgress(fakeModules, ['a', 'c']);
  assert.equal(progress.completedCount, 2);
  assert.equal(progress.totalCount, 4);
  assert.equal(progress.percent, 50);
  assert.equal(progress.perModule[0].completed, 1);
  assert.equal(progress.perModule[1].completed, 1);
});

test('filterSearchItems matches multi-token queries and ranks titles first', () => {
  const items: SearchItem[] = [
    {
      id: '1',
      type: 'lesson',
      title: 'Budget Guardrails & Anomaly Alerts',
      subtitle: 'Catch runaway token loops before month-end',
      meta: '03. Control Plane',
      targetMode: 'learn',
      lessonSlug: 'budget-guardrails',
    },
    {
      id: '2',
      type: 'cheatsheet',
      title: 'SDK Quickstart Wrapper',
      subtitle: 'Wrap OpenAI and Anthropic clients with budget tagging',
      meta: 'Cheatsheet',
      targetMode: 'cheatsheets',
    },
  ];

  const hits = filterSearchItems(items, 'budget');
  assert.equal(hits.length, 2);
  assert.equal(hits[0].id, '1');
  assert.equal(filterSearchItems(items, 'nonexistent-xyz').length, 0);
});

test('formatters output clean compact strings', () => {
  assert.equal(formatCurrency(48392.4), '$48,392');
  assert.equal(formatCurrency(12.5), '$12.50');
  assert.equal(formatCompactNumber(284_000_000), '284.0M');
  assert.equal(formatCompactNumber(1_250_000), '1.3M');
});
