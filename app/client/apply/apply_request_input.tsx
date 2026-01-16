// app/client/apply/apply_request_input.tsx
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { getDatabase, onValue, push, ref, set } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Animated,
  FlatList,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { app } from "../../../firebaseConfig";
import { getUserSession } from "../../userSession";
// 共通ヘッダー
import Header from "../resident_item/header";

interface LostItem {
  id: string;
  name: string;
  color: string;
  genre: string;
  managementLocation: string;
  date?: string;
  details?: string;
  month?: string;
  day?: string;
  hour?: string;
  minute?: string;
}

interface ApplyRequest {
  id: string;
  itemId: string;
  userId: string;
  adminId: string;
  details: string;
  status: "pending" | "approved" | "rejected";
  timestamp: number;
}

export default function ApplyRequestScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const db = getDatabase(app);
  const item: LostItem = params.item
    ? JSON.parse(params.item as string)
    : ({} as LostItem);
  const adminId = (params.adminId as string) || "default_admin";
  const [details, setDetails] = useState("");
  const [requests, setRequests] = useState<ApplyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.8));

  // ログイン済みユーザー情報を取得
  useEffect(() => {
    const fetchUser = async () => {
      const user = await getUserSession();
      if (user && user.userId) {
        setUserId(user.userId);
      } else {
        Alert.alert("エラー", "ユーザー情報が見つかりません。再ログインしてください。");
        router.replace("/");
      }
    };
    fetchUser();
  }, []);

  // Firebaseから申請履歴を取得
  useEffect(() => {
    if (!userId) return;
    const reqRef = ref(db, "apply_requests");
    onValue(reqRef, (snap) => {
      const data = snap.val();
      if (data) {
        const arr = Object.entries(data)
          .map(([id, val]: [string, any]) => ({ id, ...val }))
          .filter((r) => r.userId === userId)
          .sort((a, b) => b.timestamp - a.timestamp);
        setRequests(arr);
      } else {
        setRequests([]);
      }
      setLoading(false);
    });
  }, [db, userId]);

  // 送信完了アニメーション
  useEffect(() => {
    if (submitted) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [submitted]);

  // 申請送信処理
  const handleSubmit = async () => {
    if (!details.trim()) {
      Alert.alert("入力エラー", "特徴を記入してください。");
      return;
    }
    if (!item.id) {
      Alert.alert("エラー", "落とし物情報が取得できません。");
      return;
    }
    if (!userId) {
      Alert.alert("エラー", "ログイン情報が確認できません。");
      return;
    }
    try {
      // ① 申請登録
      const applyRef = push(ref(db, "apply_requests"));
      const applyData = {
        id: applyRef.key,
        itemId: item.id,
        userId,
        adminId,
        details,
        status: "pending",
        timestamp: Date.now(),
      };
      await set(applyRef, applyData);
      // ② お知らせ登録(ログイン中ユーザー宛)
      const notifRef = push(ref(db, "notifications"));
      await set(notifRef, {
        userId,
        title: "申請を送りました",
        message: `「${item.name}」の受け取り申請を送りました。確認し次第返信いたします。`,
        timestamp: Date.now(),
        read: false,
      });
      // ③ 完了UI
      setSubmitted(true);
      setDetails("");
    } catch (error) {
      console.error("Firebase 書き込みエラー:", error);
      Alert.alert("送信失敗", "申請の送信中にエラーが発生しました。");
    }
  };

  // 申請カード表示
  const renderItem = ({ item }: { item: ApplyRequest }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push({ pathname: '/client/apply/apply_request_input', params: { item: JSON.stringify(item) } })}
    >
      <View style={styles.info}>
        <View style={styles.cardHeader}>
          <Ionicons
            name={
              item.status === "approved"
                ? "checkmark-circle"
                : item.status === "rejected"
                ? "close-circle"
                : "time-outline"
            }
            size={22}
            color={
              item.status === "approved"
                ? "#3fa728ff"
                : item.status === "rejected"
                ? "#dc3545"
                : "#ff9800"
            }
            style={{ marginRight: 6 }}
          />
          <Text style={styles.cardTitle} numberOfLines={1}>{item.details}</Text>
        </View>
        <Text style={styles.detailsText}>
          ステータス:{" "}
          <Text
            style={[
              item.status === "approved"
                ? styles.statusApproved
                : item.status === "rejected"
                ? styles.statusRejected
                : styles.statusPending,
            ]}
          >
            {item.status === "approved"
              ? "承認済み"
              : item.status === "rejected"
              ? "拒否"
              : "確認中"}
          </Text>
        </Text>
        <Text style={styles.detailsText}>
          申請日: {new Date(item.timestamp).toLocaleString("ja-JP")}
        </Text>
      </View>
    </TouchableOpacity>
  );

  // UI全体
  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <Header />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          style={styles.content}
        >
          {/* マーブルグラデーション背景 */}
          <View style={styles.gradientBackground}>
            <View style={styles.gradientBlue1} />
            <View style={styles.gradientBlue2} />
            <View style={styles.gradientIndigo} />
          </View>
          <View style={styles.contentContainer}>
            {/* 送信完了メッセージ */}
            {submitted && (
              <Animated.View 
                style={[
                  styles.successCard,
                  {
                    opacity: fadeAnim,
                    transform: [{ scale: scaleAnim }],
                  }
                ]}
              >
                <LinearGradient
                  colors={['#26c0cbff', '#4a34d7ff']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={styles.successGradient}
                >
                  <Ionicons name="checkmark-circle" size={64} color="#FFFFFF" />
                  <Text style={styles.successTitle}>送信が完了しました!</Text>
                  <Text style={styles.successMessage}>
                    管理者が確認するまでしばらくお待ちください。
                  </Text>
                  <Text style={styles.successSubMessage}>
                    「お知らせ」画面に通知が追加されました
                  </Text>
                </LinearGradient>
              </Animated.View>
            )}

            {/* 落とし物情報セクション */}
            {item && item.name ? (
              <View style={styles.searchCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="information-circle" size={24} color="#1E40AF" />
                  <Text style={styles.sectionTitle}>落とし物情報</Text>
                </View>
                <View style={styles.itemInfoContainer}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <View style={styles.itemDetailRow}>
                    <Ionicons name="pricetag-outline" size={16} color="#64748B" />
                    <Text style={styles.itemDetailText}>{item.genre} / {item.color}</Text>
                  </View>
                  <View style={styles.itemDetailRow}>
                    <Ionicons name="time-outline" size={16} color="#64748B" />
                    <Text style={styles.itemDetailText}>
                      {item.date || `${item.month}月${item.day}日 ${item.hour?.padStart(2, "0")}時${item.minute?.padStart(2, "0")}分`}
                    </Text>
                  </View>
                  <View style={styles.itemDetailRow}>
                    <Ionicons name="location-outline" size={16} color="#64748B" />
                    <Text style={styles.itemDetailText}>{item.managementLocation}</Text>
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.searchCard}>
                <Text style={styles.placeholder}>落とし物情報が見つかりません。</Text>
              </View>
            )}

            {/* 入力フォームセクション */}
            {!submitted && (
              <View style={styles.searchCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="create-outline" size={24} color="#1E40AF" />
                  <Text style={styles.sectionTitle}>特徴を入力</Text>
                </View>
                <Text style={styles.inputLabel}>持ち主確認用の特徴を記入してください</Text>
                <TextInput
                  style={styles.searchInput}
                  placeholder="例: 財布の内側に『H』のイニシャルが刻印されています"
                  placeholderTextColor="#94A3B8"
                  value={details}
                  onChangeText={setDetails}
                  multiline
                />
                <TouchableOpacity style={styles.searchButtonContainer} onPress={handleSubmit}>
                  <LinearGradient
                    colors={['#1E40AF', '#3B82F6']}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 0}}
                    style={styles.searchButton}
                  >
                    <Ionicons name="send" size={20} color="#FFF" style={{ marginRight: 8 }} />
                    <Text style={styles.searchButtonText}>申請を送信</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {/* 申請一覧セクション */}
            {submitted && (
              <View style={styles.searchCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="list-outline" size={24} color="#1E40AF" />
                  <Text style={styles.sectionTitle}>あなたの申請一覧</Text>
                </View>
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <Text style={styles.placeholder}>読み込み中...</Text>
                  </View>
                ) : requests.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="document-outline" size={48} color="#CBD5E1" />
                    <Text style={styles.placeholder}>まだ申請はありません。</Text>
                  </View>
                ) : (
                  <FlatList
                    data={requests}
                    keyExtractor={(item) => item.id}
                    scrollEnabled={false}
                    renderItem={renderItem}
                  />
                )}
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EFF6FF'
  },
  container: {
    flex: 1,
    paddingTop: 60,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  gradientBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 400,
    overflow: "hidden",
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  gradientBlue1: {
    position: "absolute",
    top: -50,
    left: -50,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "#1E40AF",
    opacity: 0.4,
  },
  gradientBlue2: {
    position: "absolute",
    top: 50,
    right: -80,
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: "#3B82F6",
    opacity: 0.5,
  },
  gradientIndigo: {
    position: "absolute",
    bottom: -100,
    left: "30%",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "#7C3AED",
    opacity: 0.45,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  successCard: {
    borderRadius: 24,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: "#26c0cbff",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  successGradient: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  successMessage: {
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    opacity: 0.95,
  },
  successSubMessage: {
    fontSize: 14,
    color: '#FFFFFF',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    opacity: 0.85,
  },
  searchCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1E40AF",
    marginLeft: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  itemInfoContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.1)',
  },
  itemName: {
    fontWeight: '800',
    fontSize: 22,
    marginBottom: 16,
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  itemDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  itemDetailText: {
    fontSize: 15,
    color: '#475569',
    marginLeft: 8,
    flex: 1,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  inputLabel: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 12,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  searchInput: {
    fontSize: 16,
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.2)',
    borderRadius: 16,
    padding: 16,
    minHeight: 120,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  searchButtonContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  searchButton: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderRadius: 16,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  card: {
    marginBottom: 12,
    backgroundColor: "rgba(255, 255, 255, 0.98)",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.15)',
  },
  info: { flex: 1 },
  cardHeader: { 
    flexDirection: "row", 
    alignItems: "center", 
    marginBottom: 8,
  },
  cardTitle: { 
    fontSize: 15, 
    fontWeight: "700", 
    color: "#1E293B",
    flex: 1,
  },
  detailsText: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 4,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  statusApproved: { color: "#3fa728ff", fontWeight: "700" },
  statusRejected: { color: "#dc3545", fontWeight: "700" },
  statusPending: { color: "#ff9800", fontWeight: "700" },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 30,
  },
  placeholder: {
    textAlign: 'center',
    color: '#94A3B8',
    marginTop: 12,
    fontSize: 15,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});