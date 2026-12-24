// Browser contracts; classic scripts keep their existing loading order.
interface LumielConfig { supabaseUrl: string; supabaseAnonKey: string }
interface LumielRealtimeChannel {
  on(type: string, filter: {event: string; schema: string; table: string; filter: string}, callback: () => void): LumielRealtimeChannel;
  subscribe(callback: (status: string) => void): LumielRealtimeChannel;
}
interface LumielRealtimeConnection {
  channel(name: string): LumielRealtimeChannel;
  connect(): void;
  disconnect(): void;
  removeChannel(channel: LumielRealtimeChannel): Promise<unknown>;
}
interface Window {
  LUMIEL_CONFIG?: LumielConfig;
  LUMIEL_OFFICE_IMAGE: string;
  LumielRealtimeClient: new (url: string, options: {vsn: string; params: {apikey: string}; accessToken: () => Promise<string>}) => LumielRealtimeConnection;
  watchLumiel: (topic: string, token: string, refresh: () => void, report: (online: boolean) => void) => () => void;
}
declare const watchLumiel: Window["watchLumiel"];
