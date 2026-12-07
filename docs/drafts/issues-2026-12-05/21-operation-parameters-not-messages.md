## Symptom

Operation parameters are never emitted as messages. The reply pattern of the README:

```typespec
@channel("orders")
@publish
@reply(OrderConfirmation, "orders/replies")
op placeOrder(order: Order): OrderConfirmation;
```

On master (`2019e51c`), `operations.placeOrder.messages` lists only `OrderConfirmation`, the return type, and `reply.messages` repeats it. The request payload `Order` is referenced nowhere although `components.schemas.Order` is emitted.

The same gap hits a send operation that takes its message as a parameter: `@publish op publish(data: Event): void` emits the message `publish` without a `payload` and with zero diagnostics. Before the inline payload change of #311 it emitted a `$ref` to the nonexistent schema `void`.

## Root cause (source)

- `src/builders/shared-utils.ts` `returnModels` reads only `type.returnType`; `operation.parameters` is never consulted.
- `src/builders/operation-discovery.ts` `resolveMessages` builds the message list from that return type alone.

## Fix

- [ ] Decide the rule: when an operation declares parameters whose types are models, those models are the messages the operation sends or expects, and the return type is the reply (at the `@reply` address when given). Operations without parameters keep today's behaviour.
- [ ] Until the rule lands, report a diagnostic when an operation returns `void` and has parameters.
- [ ] Tests for request/reply with and without `@reply`, for `@subscribe` with a parameter, and for a mixed parameter list.
- [ ] Update the quick start and the README reply pattern.

## To verify

`op placeOrder(order: Order): OrderConfirmation` lists `Order` in `operations.placeOrder.messages` and `OrderConfirmation` only in `reply.messages`.

---

💘 Generated with Crush
