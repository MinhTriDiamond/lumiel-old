// Browser contracts; classic scripts keep their existing loading order.
interface LumielConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}
interface Window {
  LUMIEL_CONFIG?: LumielConfig | null;
  lumielAPI: typeof import("./api").api;
  loadCouncil?: () => Promise<void>;
  clearCouncil?: () => void;
  watchLumiel: (
    topic: "admin" | "office",
    token: string,
    refresh: () => void,
    report: (online: boolean) => void,
  ) => () => void;
}
declare const watchLumiel: Window["watchLumiel"];
