interface LumielRealtimeChannel {
  on(
    type: "postgres_changes",
    filter: {
      event: "INSERT";
      schema: "public";
      table: "lumiel_outbox";
      filter: string;
    },
    callback: () => void,
  ): LumielRealtimeChannel;
  subscribe(callback: (status: string) => void): LumielRealtimeChannel;
}
interface LumielRealtimeConnection {
  channel(name: string): LumielRealtimeChannel;
  connect(): void;
  disconnect(): void;
  removeChannel(channel: LumielRealtimeChannel): Promise<unknown>;
}
interface Window {
  LumielRealtimeClient: new (
    url: string,
    options: {
      vsn: "1.0.0";
      params: { apikey: string };
      accessToken: () => Promise<string>;
    },
  ) => LumielRealtimeConnection;
}
