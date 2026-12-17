import { useEffect, useReducer, useState } from "react";
import {
  AppState,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  Store,
  Wifi,
  WifiOff,
  CloudCheck,
  CloudOff,
  RefreshCw,
  Clock3,
  MapPinCheck,
  SlidersHorizontal,
} from "lucide-react-native";
import NetInfo from "@react-native-community/netinfo";
import storage from "@react-native-async-storage/async-storage";
import { randomUUID } from "expo-crypto";
import { VisitQueue, type Visit } from "./src/queue";
import { mockApi, store } from "./src/storage";
import Form from "./src/Form";
import Shop from "./src/Shop";
import { s, Action, green } from "./src/ui";

const badges = {
  pending: ["Pending", "#ffeec7", "#85510c", Clock3],
  syncing: ["Syncing", "#e1edff", "#2456a1", RefreshCw],
  synced: ["Synced", "#dff3e5", "#176346", CloudCheck],
  failed: ["Failed", "#ffe4dc", "#a43222", CloudOff],
} as const;
function Card({ v, q }: { v: Visit; q: VisitQueue }) {
  const [title, backgroundColor, color, Icon] = badges[v.status];
  return (
    <View style={s.panel}>
      <View style={s.between}>
        <View style={[s.row, { flex: 1 }]}>
          {v.photo ? (
            <Image
              accessibilityLabel="Shop photo"
              source={{ uri: v.photo }}
              style={s.thumb}
            />
          ) : (
            <View
              style={{
                backgroundColor: "#f4f3e9",
                padding: 11,
                borderRadius: 13,
              }}
            >
              <Store size={21} color={green} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 17, fontWeight: "700", color: "#192f28" }}>
              {v.shop}
            </Text>
            <Text style={s.small}>
              {new Date(v.created).toLocaleTimeString(undefined, {
                hour: "numeric",
                minute: "2-digit",
              })}
            </Text>
          </View>
        </View>
        <View style={[s.badge, { backgroundColor }]}>
          <Icon size={14} color={color} />
          <Text style={{ fontWeight: "600", color, fontSize: 12 }}>
            {title}
          </Text>
        </View>
      </View>
      <Text style={s.link}>{v.outcome}</Text>
      {!!v.notes && (
        <Text style={[s.small, { fontSize: 15, lineHeight: 21 }]}>
          {v.notes}
        </Text>
      )}
      {v.status === "failed" && (
        <View style={s.between}>
          <Text style={s.small}>
            {q.online
              ? "Sync failed. Saved locally."
              : "Will retry when online."}
          </Text>
          {q.online && (
            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => q.retry(v.id)}
            >
              <Text style={s.link}>Retry</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
function Tracker() {
  const [, refresh] = useReducer((n) => n + 1, 0);
  const [ready, setReady] = useState(false),
    [problem, report] = useState(false),
    [form, open] = useState(false),
    [controls, toggle] = useState(false),
    [armed, arm] = useState(false);
  const [{ q, api }] = useState(() => {
    const api = mockApi(
      storage,
      () => q.online,
      () => arm(false),
    );
    const q: VisitQueue = new VisitQueue(store, api.send, refresh, () =>
      report(true),
    );
    return { q, api };
  });
  function load() {
    report(false);
    setReady(false);
    q.start()
      .then(() => setReady(true))
      .catch(() => report(true));
  }
  useEffect(() => {
    report(false);
    q.start()
      .then(() => setReady(true))
      .catch(() => report(true));
    const unsubscribe =
      Platform.OS === "web"
        ? watchBrowser(q)
        : NetInfo.addEventListener((state) =>
            q.connect(
              state.isConnected === true && state.isInternetReachable !== false,
            ),
          );
    const timer = setInterval(refresh, 30000);
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refresh();
        if (Platform.OS !== "web")
          void NetInfo.refresh().catch(() => q.connect(false));
      }
    });
    return () => {
      unsubscribe();
      clearInterval(timer);
      listener.remove();
    };
  }, [q]);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (form) open(false);
      return form;
    });
    return () => sub.remove();
  }, [form]);
  const now = new Date(),
    today = (v: Visit) =>
      new Date(v.created).toDateString() === now.toDateString();
  const visits = q.rows.filter(today),
    previous = q.rows.filter((v) => !today(v) && v.status !== "synced");
  const synced = visits.filter((v) => v.status === "synced").length;
  const Network = q.online ? Wifi : WifiOff;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f6f7f1" }}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ width: "100%", maxWidth: 560, alignSelf: "center", flex: 1 }}
      >
        {problem && (
          <Pressable style={s.panel} accessibilityRole="button" onPress={load}>
            <Text style={s.error}>
              Storage unavailable. Check free space and tap to reload.
            </Text>
          </Pressable>
        )}
        <ScrollView
          key={String(form)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 20, paddingTop: 24 }}
        >
          {form ? (
            <Form
              back={() => open(false)}
              save={async (draft) => {
                await q.add({
                  ...draft,
                  id: randomUUID(),
                  created: Date.now(),
                  status: "pending",
                });
                open(false);
              }}
            />
          ) : (
            <>
              <View style={s.between}>
                <View style={s.row}>
                  <MapPinCheck size={27} color={green} />
                  <Text
                    style={{
                      fontSize: 20,
                      fontWeight: "800",
                      letterSpacing: -0.6,
                      color: green,
                    }}
                  >
                    Roundbook
                  </Text>
                </View>
                <View
                  style={[
                    s.badge,
                    { backgroundColor: q.online ? "#def0de" : "#ffeec7" },
                  ]}
                >
                  <Network size={15} color={green} />
                  <Text style={s.link}>{q.online ? "Online" : "Offline"}</Text>
                </View>
              </View>
              <Text style={s.title}>Today’s visits</Text>
              <Text style={[s.small, { fontSize: 15 }]}>
                {now.toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </Text>
              <View
                style={[
                  s.between,
                  {
                    backgroundColor: "#163f35",
                    borderRadius: 22,
                    padding: 18,
                    marginVertical: 22,
                  },
                ]}
              >
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={{ fontWeight: "600", color: "#d1e7d9" }}>
                    Visits logged
                  </Text>
                  <Text
                    style={{ fontSize: 40, fontWeight: "700", color: "white" }}
                  >
                    {visits.length}
                  </Text>
                  <Text style={{ color: "#d4eeac", fontSize: 14 }}>
                    {synced} synced · {visits.length - synced} left
                  </Text>
                </View>
                <Shop />
              </View>
              {!q.online && (
                <Text style={[s.small, { marginBottom: 16 }]}>
                  Visits stay on this device and sync when you reconnect.
                </Text>
              )}
              <View style={[s.between, { marginBottom: 14 }]}>
                <Text
                  style={{ fontSize: 18, fontWeight: "700", color: "#192f28" }}
                >
                  Visit log
                </Text>
                <Pressable
                  accessibilityRole="button"
                  hitSlop={10}
                  style={s.row}
                  onPress={() => toggle(!controls)}
                >
                  <SlidersHorizontal size={15} color={green} />
                  <Text style={s.link}>Sync demo</Text>
                </Pressable>
              </View>
              {controls && (
                <View style={s.panel}>
                  <Text style={s.small}>
                    Simulate one server error. Save a visit, then tap Retry on
                    its card.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    disabled={armed}
                    onPress={() => {
                      api.failNext();
                      arm(true);
                      toggle(false);
                    }}
                  >
                    <Text style={s.link}>
                      {armed ? "Failure scheduled" : "Fail next sync"}
                    </Text>
                  </Pressable>
                </View>
              )}
              {!ready ? (
                <Text style={s.small}>
                  {problem ? "Cannot read visits." : "Loading visits…"}
                </Text>
              ) : (
                !visits.length && (
                  <View
                    style={[
                      s.panel,
                      { alignItems: "center", paddingVertical: 32 },
                    ]}
                  >
                    <Store color={green} size={30} />
                    <Text style={s.link}>No visits yet today</Text>
                    <Text style={s.small}>
                      Log your first stop, even without signal.
                    </Text>
                  </View>
                )
              )}
              {visits.map((v) => (
                <Card key={v.id} v={v} q={q} />
              ))}
              {!!previous.length && (
                <Text style={s.label}>Earlier visits awaiting sync</Text>
              )}
              {previous.map((v) => (
                <Card key={v.id} v={v} q={q} />
              ))}
            </>
          )}
        </ScrollView>
        {!form && (
          <View style={{ paddingHorizontal: 20, paddingVertical: 14 }}>
            <Action
              text="Log new visit"
              disabled={!ready || problem}
              onPress={() => open(true)}
            />
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <Tracker />
    </SafeAreaProvider>
  );
}

function watchBrowser(queue: VisitQueue) {
  const check = () => queue.connect(navigator.onLine);
  check();
  window.addEventListener("online", check);
  window.addEventListener("offline", check);
  return () => {
    window.removeEventListener("online", check);
    window.removeEventListener("offline", check);
  };
}
