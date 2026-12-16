import "@lars-artmann/typespec-asyncapi";

using TypeSpec.AsyncAPI;

@server("broker", #{
  url: "{env}.broker.example.com",
  protocol: "mqtt",
  variables: #{
    env: #{ default: "staging", description: "Deployment environment" },
  },
})
namespace DeviceTelemetry;

/// An envelope whose payload the producer does not announce.
model Envelope {
  deviceId: string;
  sentAt: utcDateTime;

  /// Any JSON value is valid here: the schema is `{}`.
  payload: unknown;
}

/// The device sends this without announcing a shape: every JSON value is valid.
@channel("device/heartbeat")
@subscribe
op receiveHeartbeat(): unknown;

@channel("device/envelope")
@subscribe
op receiveEnvelope(): Envelope;
