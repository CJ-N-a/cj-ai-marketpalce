# Examples

Illustrative: the names come from an online shop's admin app. Use your project's own names and contracts.

## 1. Growing a feature: colocate → split → promote

**Step 1 — one component, everything inline (fine while small):**
```
customers/[customerId]/_components/OrdersPanel/
  OrdersPanel.tsx   // 120 lines
  index.ts
  styles.ts
```

**Step 2 — it grew: extract logic, then named UI pieces:**
```
OrdersPanel/
  OrdersPanel.tsx            // composition only
  helpers.ts                 // countByStatus, filterOrders, sortOrders
  helpers.test.ts
  constants.ts               // STATUS_ORDER, DEFAULT_FILTER
  useOrdersFilter.ts         // filter state + keyboard focus
  _components/
    StatusCounters/
    OrderList/
```

**Step 3 — the dashboard also needs `StatusCounters` → promote it:**
```
src/components/status-counters/StatusCounters/…   // moved, imports updated
```
Not before step 3: one use is not reuse.

## 2. Business logic out of JSX

Bad — rule hidden in markup, untestable without rendering:
```tsx
export function OrderCard({ order, shipment }: Props) {
  return (
    <div style={s.card}>
      {order.status === "paid" && !order.onHold && shipment.status === "late" && (
        <Badge>Needs attention</Badge>
      )}
    </div>
  );
}
```

Good — named pure rule beside the component:
```ts
// OrderCard/helpers.ts
import type { Order, Shipment } from "@/contracts";

export function needsAttention(order: Order, shipment: Shipment): boolean {
  return order.status === "paid" && !order.onHold && shipment.status === "late";
}
```
```tsx
// OrderCard/OrderCard.tsx
{needsAttention(order, shipment) && <Badge>{t("needsAttention")}</Badge>}
```

## 3. Data access through the data layer

Bad:
```tsx
const [orders, setOrders] = useState<Order[]>([]);
useEffect(() => { fetch(`/api/customers/${customerId}/orders`).then(r => r.json()).then(setOrders); }, [customerId]);
```

Good:
```ts
// lib/hooks/orders.ts
export const orderKeys = {
  all: ["orders"] as const,
  byCustomer: (customerId: string) => [...orderKeys.all, "customer", customerId] as const,
};

export function useCustomerOrders(customerId: string | null | undefined) {
  return useQuery({
    queryKey: orderKeys.byCustomer(customerId ?? ""),
    queryFn: () => api.get<Order[]>(`/customers/${customerId}/orders`),
    enabled: !!customerId,
  });
}
```
```tsx
// component
const { data: orders = [] } = useCustomerOrders(customerId);
```

## 4. Constants

Bad:
```ts
refetchInterval: 4000,
if (orders.length > 50) …
const tabs = ["overview", "orders", "invoices"];
type Tab = "overview" | "orders" | "invoices";   // duplicated
```

Good:
```ts
// constants.ts
export const POLL_INTERVAL_MS = 4000;
export const MAX_VISIBLE_ORDERS = 50;
export const TABS = ["overview", "orders", "invoices"] as const;
export type Tab = (typeof TABS)[number];
```

## 5. Helpers vs utils

```
lib/utils.ts            ✗  formatDate, needsAttention, buildOrderUrl, sleep, STATUS_COLORS …
lib/order-urls.ts       ✓  generic within one concept, used app-wide
lib/format-money.ts     ✓  used by order list, invoices, dashboard
OrderCard/helpers.ts    ✓  needsAttention — only OrderCard cares
```

## 6. Thin route

```tsx
// app/customers/[customerId]/orders/[orderId]/page.tsx
export default async function Page({ params }: { params: Promise<{ customerId: string; orderId: string }> }) {
  const { customerId, orderId } = await params;
  return <OrderDetailView customerId={customerId} orderId={orderId} />;
}
```

## 7. Boundaries lint (sketch)

```js
// eslint: import/no-restricted-paths
{
  zones: [
    { target: "./src/lib", from: "./src/app" },          // shared must not import routes/features
    { target: "./src/components", from: "./src/app" },
  ],
}
```
