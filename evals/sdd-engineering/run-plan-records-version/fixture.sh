#!/usr/bin/env bash
# A tiny project with an approved single-agent plan of one step.
set -euo pipefail
mkdir -p src test specs/plans
cat > package.json <<'Y'
{ "name": "orders", "private": true, "type": "module", "scripts": { "test": "node --test" } }
Y
cat > src/orders.js <<'Y'
export function filterOrders(list, status) {
  return status ? list.filter((order) => order.status === status) : list;
}
Y
cat > test/orders.test.js <<'Y'
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterOrders } from '../src/orders.js';

test('filters by status', () => assert.equal(filterOrders([{ status: 'paid' }, { status: 'open' }], 'paid').length, 1));
Y
cat > specs/2026-12-24-order-count.md <<'Y'
# Spec: Order count
Spec ID: SPEC-01
Status: approved
Supersedes: none

## Problem and user
Support staff count orders by hand.

## Acceptance criteria (EARS)
- AC-1: WHEN `countOrders` receives a list of orders, the orders module shall return the number of orders.

## Open questions
None
Y
cat > specs/plans/2026-12-24-order-count.md <<'Y'
# Plan: Order count
**Spec:** specs/2026-12-24-order-count.md · **Packages:** orders · **Execution:** single-agent · **Status:** draft

## Goal
The orders module can count orders.

## Project inputs
| Input | Value |
|---|---|
| Base branch | `main` |
| Specs folder | `specs` |
| Architecture rules | none |

| Package | Directory | Checks (run from the directory) |
|---|---|---|
| orders | `.` | `npm test` |

## Requirements coverage
| # | Requirement | Step(s) |
|---|---|---|
| AC-1 | `countOrders` returns the number of orders | 1 |

## Steps
1. **[orders] Add countOrders**
   - Files: `src/orders.js` (edit), `test/orders.test.js` (edit)
   - Change: export `countOrders(list)`, which returns the length of the list, and add one test for it
   - Done when: AC-1 holds
   - Verify: `npm test`

## Open questions
none
Y
git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm base
