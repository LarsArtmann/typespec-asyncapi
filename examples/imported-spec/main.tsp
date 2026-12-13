import "@lars-artmann/typespec-asyncapi";
using TypeSpec.AsyncAPI;

@service(#{ title: "Order Events" })
@apiVersion("1.0.0")
@defaultContentType("application/json")
@server(
  "broker",
  #{
    url: "{tenant}.broker.example.com:{port}",
    protocol: "mqtt",
    protocolVersion: "5.0",
    description: "The MQTT broker that hosts all order topics.",
    variables: #{
      tenant: #{
        default: "acme",
        description: "Tenant namespace of the broker account.",
      },
      port: #{
        values: #["1883", "8883"],
        default: "1883",
        description: "Secure connection (TLS) is available on port 8883.",
      },
    },
  }
)
namespace Order_Events;

@message(#{
  title: "OrderCreated",
  description: "A customer placed an order.",
  contentType: "application/json",
})
model OrderCreated {
  orderId: string;
  lines: OrderLine[];

  @jsonSchemaExtension("format", "date-time")
  placedAt: string;

  note?: string;
}

@doc("One article of an order.")
model OrderLine {
  sku: string;

  @jsonSchemaExtension("minimum", 1)
  quantity: integer;
}

@message(#{
  title: "OrderStatusChanged",
  description: "The status of an order changed.",
  contentType: "application/json",
})
model OrderStatusChanged {
  @jsonSchemaExtension("enum", #["pending", "shipped", "delivered"])
  status: string;

  @jsonSchemaExtension("format", "date-time")
  changedAt: string;
}

@publish
@channel("orders.created")
@useChannelServer("broker")
op publishOrderCreated(): OrderCreated;

@subscribe
@channel("orders/{orderId}/status")
@useChannelServer("broker")
op subscribeOrderStatus(): OrderStatusChanged;
