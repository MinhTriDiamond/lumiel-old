// One subscription per page. Reconcile snapshots on join, reconnect and return.
window.watchLumiel = function (topic, token, refresh, report) {
  const config = window.LUMIEL_CONFIG;
  let client: LumielRealtimeConnection | undefined;
  let channel: LumielRealtimeChannel | undefined;
  let timer: number | null = null;
  let closed = false,
    online = false;
  const schedule = () => {
    if (closed || timer) return;
    timer = setTimeout(() => {
      timer = null;
      if (!closed && !document.hidden) refresh();
    }, 250);
  };
  function status(value: string) {
    if (closed) return;
    online = value === "SUBSCRIBED";
    report(online);
    if (online) schedule();
  }
  function connect() {
    if (closed || channel) return;
    if (!config) {
      status("ERROR");
      return;
    }
    try {
      client = new window.LumielRealtimeClient(
        config.supabaseUrl.replace(/^https:/, "wss:") + "/realtime/v1",
        {
          vsn: "1.0.0",
          params: { apikey: config.supabaseAnonKey },
          accessToken: async () => token,
        },
      );
      channel = client.channel("lumiel-" + topic);
      channel
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "lumiel_outbox",
            filter: "topic=eq." + topic,
          },
          schedule,
        )
        .subscribe(status);
    } catch {
      status("ERROR");
    }
  }
  const resume = () => {
    if (document.hidden) return;
    schedule();
    if (!online) client?.connect();
  };
  report(false);
  connect();
  const fallback = setInterval(() => {
    if (topic === "admin") schedule();
  }, 30000);
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("online", resume);
  return () => {
    closed = true;
    if (timer !== null) clearTimeout(timer);
    clearInterval(fallback);
    document.removeEventListener("visibilitychange", resume);
    window.removeEventListener("online", resume);
    if (channel && client) client.removeChannel(channel).catch(() => {});
    client?.disconnect();
  };
};
