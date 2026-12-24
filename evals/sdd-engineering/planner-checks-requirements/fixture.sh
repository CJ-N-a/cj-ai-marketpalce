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
git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm base
