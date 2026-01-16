import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { getDatabase, onValue, ref } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
    Alert,
    FlatList,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { app } from "../../firebaseConfig";
import { getUserSession } from "../userSession"; // ← ログイン中の住民IDを取得

// --- 通知データ型 ---
type Notification = {
  id: string;
  userId: string;
  title: string;
  message: string;
  timestamp: number;
  read?: boolean;
  type?: 'anomaly' | 'resolved' | 'normal';
  resolved?: boolean;
  eventId?: string;
};

// --- 通知アイテム ---
const NotificationItem: React.FC<{ item: Notification }> = ({ item }) => {
  // 異常検知通知の場合
  if (item.type === 'anomaly') {
    const isResolved = item.resolved === true;
    const iconName = isResolved ? "checkmark-circle" : "warning";
    const color = isResolved ? "#28A745" : "#EF4444";
    const backgroundColor = isResolved ? "#F0FFF4" : "#FEE2E2";
    
    const formattedTime = new Date(item.timestamp).toLocaleString("ja-JP");

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor }]}
        onPress={() => Alert.alert(item.title, item.message)}
      >
        <Ionicons name={iconName as any} size={24} color={color} style={styles.icon} />
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color }]}>
            {item.title}
            {isResolved && " (解決済み)"}
          </Text>
          <Text style={styles.message}>{item.message}</Text>
          <Text style={styles.detail}>{formattedTime}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  // 解決通知の場合
  if (item.type === 'resolved') {
    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: "#F0FFF4" }]}
        onPress={() => Alert.alert(item.title, item.message)}
      >
        <Ionicons name="checkmark-circle" size={24} color="#28A745" style={styles.icon} />
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: "#28A745" }]}>{item.title}</Text>
          <Text style={styles.message}>{item.message}</Text>
          <Text style={styles.detail}>{new Date(item.timestamp).toLocaleString("ja-JP")}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  // 通常の通知
  const iconName =
    item.title.includes("承認") || item.title.includes("案内")
      ? "checkmark-circle"
      : item.title.includes("拒否")
      ? "close-circle"
      : "information-circle";

  const color =
    item.title.includes("承認") || item.title.includes("案内")
      ? "#28A745"
      : item.title.includes("拒否")
      ? "#D32F2F"
      : "#0064B4";

  const formattedTime = new Date(item.timestamp).toLocaleString("ja-JP");

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => Alert.alert(item.title, item.message)}
    >
      <Ionicons name={iconName as any} size={24} color={color} style={styles.icon} />
      <View style={styles.textContainer}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.detail}>{formattedTime}</Text>
      </View>
    </TouchableOpacity>
  );
};

// --- メイン画面 ---
export default function NotificationsScreen() {
  const router = useRouter();
  const db = getDatabase(app);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ userId: string } | null>(null); // ユーザー情報をstateで管理

  useEffect(() => {
    const fetchUser = async () => {
      const session = await getUserSession();
      if (!session?.userId) {
        Alert.alert("エラー", "ユーザー情報が見つかりません。再ログインしてください。");
        router.replace("/");
        return;
      }
      setUser(session);
    };
    fetchUser();
  }, [router]);

  useEffect(() => {
    if (!user?.userId) return; // ユーザー情報が取得できるまで待機

    const notifRef = ref(db, "notifications");

    // --- Firebaseからリアルタイム購読 ---
    const unsubscribe = onValue(notifRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const list = Object.entries(data)
          .map(([id, val]: [string, any]) => ({
            id,
            ...val,
          }))
          .filter(
            (n) =>
              n.userId === user.userId || n.userId === "all" // 自分宛て or 全体通知
          )
          .sort((a, b) => b.timestamp - a.timestamp);
        setNotifications(list);
      } else {
        setNotifications([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [db, user]); // userを依存配列に追加

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen
        options={{
          title: "お知らせ",
          headerStyle: { backgroundColor: "#0064B4" },
          headerTintColor: "white",
        }}
      />

      <View style={styles.container}>
        {loading ? (
          <Text style={styles.emptyText}>読み込み中...</Text>
        ) : (
          <FlatList
            data={notifications}
            renderItem={({ item }) => <NotificationItem item={item} />}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={
              <Text style={styles.emptyText}>現在、新しい通知はありません。</Text>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

// --- スタイル ---
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "white" },
  container: { flex: 1, backgroundColor: "#F9F9F9" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    marginHorizontal: 10,
  },
  icon: { marginRight: 15 },
  textContainer: { flex: 1 },
  title: { fontSize: 16, fontWeight: "bold", color: "#333" },
  message: { fontSize: 14, color: "#555", marginTop: 4 },
  detail: { fontSize: 12, color: "#888", marginTop: 2 },
  emptyText: { textAlign: "center", marginTop: 50, fontSize: 16, color: "#888" },
});
