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
git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm base
