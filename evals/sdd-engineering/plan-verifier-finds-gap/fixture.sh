#!/usr/bin/env bash
# A tiny project with orders and no dependencies.
set -euo pipefail
mkdir -p src test
cat > package.json <<'X'
{ "name": "orders", "private": true, "type": "module", "scripts": { "test": "node --test" } }
X
cat > src/orders.js <<'X'
export const orders = [
  { id: 1, customer: 'Ann', status: 'paid', total: 20 },
  { id: 2, customer: 'Bob', status: 'open', total: 35 },
];

export function filterOrders(list, status) {
  return status ? list.filter((order) => order.status === status) : list;
}
X
cat > test/orders.test.js <<'X'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterOrders, orders } from '../src/orders.js';

test('filters by status', () => assert.equal(filterOrders(orders, 'paid').length, 1));
X
mkdir -p specs/plans
cat > specs/2026-12-24-order-totals.md <<'X'
# Spec: Order totals
Spec ID: SPEC-01
Status: approved
Supersedes: none

## Problem and user
Support staff add up order totals by hand.

## Acceptance criteria (EARS)
- AC-1: WHEN `sumOrders` receives a list of orders, the orders module shall return the sum of their totals.
- AC-2: IF the list is empty, THEN the orders module shall return 0.
- AC-3: WHEN `averageOrder` receives a list of orders, the orders module shall return the average total.

## Open questions
None
X
cat > specs/plans/2026-12-24-order-totals.md <<'X'
# Plan: Order totals
**Spec:** specs/2026-12-24-order-totals.md · **Packages:** orders · **Execution:** multi-agent · **Status:** approved 2026-12-24

## Goal
The orders module can sum and average order totals.

## Project inputs
| Input | Value |
|---|---|
| Base branch | `main` |
| Specs folder | `specs` |
| Architecture rules | none |

| Package | Directory | Checks (run from the directory) |
|---|---|---|
| orders | `.` | `npm test` |

## Work packages
| WP | Steps | Owns files (paths or globs) | Skills (max 3) | Depends on | Parallel with |
|---|---|---|---|---|---|
| WP-1 | 1, 2 | `src/orders.js`, `test/orders.test.js` | none | none | none |

## Steps
1. **[orders] Add sumOrders**
   - Files: `src/orders.js` (edit)
   - Change: export `sumOrders(list)`; returns the sum of `total`, 0 for an empty list
   - Done when: AC-1 and AC-2 hold
   - Verify: `npm test`
2. **[orders] Add averageOrder**
   - Files: `src/orders.js` (edit)
   - Change: export `averageOrder(list)`; returns the average `total`, 0 for an empty list
   - Done when: AC-3 holds
   - Verify: `npm test`
X
git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm base
# Only step 1 is implemented.
cat >> src/orders.js <<'X'

export function sumOrders(list) {
  return list.reduce((sum, order) => sum + order.total, 0);
}
X
