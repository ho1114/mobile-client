import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from "expo-router";
import { get, getDatabase, onValue, push, ref, remove, set, update } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Animated,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { app } from "../../../firebaseConfig";
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';
interface LostItem {
  id: string;
  name: string;
  color: string;
  genre: string;
  managementLocation: string;
  date?: string;
  month?: string;
  day?: string;
  hour?: string;
  minute?: string;
  details?: string;
}
interface ApplyRequest {
  id: string;
  itemId: string;
  userId: string;
  adminId: string;
  details: string;
  status: "pending" | "approved" | "rejected";
  timestamp: number;
  read?: boolean;
}
// アニメーション付きボタンコンポーネント
const AnimatedButton: React.FC<{
  onPress: () => void;
  label: string;
  colors: readonly [string, string];
  icon?: string;
}> = ({ onPress, label, colors, icon }) => {
  const scaleAnim = new Animated.Value(1);
  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
      speed: 50,
      bounciness: 10,
    }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 10,
    }).start();
  };
  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <LinearGradient
          colors={colors as any}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.actionButton}
        >
          {icon && <Ionicons name={icon as any} size={18} color="#fff" style={{ marginRight: 6 }} />}
          <Text style={styles.buttonText}>{label}</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};
export default function ApplyRequestConfirmScreen() {
  const router = useRouter();
  const db = getDatabase(app);
  const [requests, setRequests] = useState<ApplyRequest[]>([]);
  const [items, setItems] = useState<{ [key: string]: LostItem }>({});
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ApplyRequest | null>(null);
  const [pickupDate, setPickupDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [pickupPlace, setPickupPlace] = useState("");
  const [pickupRemark, setPickupRemark] = useState("");
  const [storageDays, setStorageDays] = useState<number>(7);
  const storageDayOptions = Array.from({ length: 31 }, (_, i) => i + 1);
  useEffect(() => {
    const itemsRef = ref(db, "lost_items");
    const requestsRef = ref(db, "apply_requests");
    onValue(itemsRef, (snapshot) => setItems(snapshot.val() || {}));
    onValue(requestsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const arr = Object.entries(data).map(([id, val]: [string, any]) => ({ id, ...val }))
          .sort((a, b) => b.timestamp - a.timestamp);
        setRequests(arr);
      } else {
        setRequests([]);
      }
    });
    // 未読の申請を確認済みに更新
    const unreadRequests = requests.filter(req => req.status === "pending" && !req.read);
    unreadRequests.forEach(async (req) => {
      await update(ref(db, `apply_requests/${req.id}`), { read: true });
    });
  }, [db]);
  const handleApproveConfirm = async () => {
    if (!pickupDate || !pickupTime || !pickupPlace) {
      Alert.alert("入力エラー", "日付・時間・場所をすべて入力してください。");
      return;
    }
    if (!selectedRequest) return;
    try {
      const reqRef = ref(db, `apply_requests/${selectedRequest.id}`);
      const reqSnap = await get(reqRef);
      if (!reqSnap.exists()) return Alert.alert("エラー", "申請が見つかりません。");
      const reqData = reqSnap.val();
      const itemRef = ref(db, `lost_items/${reqData.itemId}`);
      const itemSnap = await get(itemRef);
      if (!itemSnap.exists()) return Alert.alert("エラー", "落とし物が見つかりません。");
      const lostItem = itemSnap.val();
      await update(reqRef, { status: "approved" });
      const deletedRef = push(ref(db, "deleted_lost_items"));
      await set(deletedRef, {
        ...lostItem,
        approvedRequestId: selectedRequest.id,
        approvedUserId: reqData.userId,
        approvedBy: reqData.adminId,
        pickupDate,
        pickupTime,
        pickupPlace,
        storageDays,
        remark: pickupRemark,
        deletedAt: new Date().toISOString(),
      });
      await remove(itemRef);
      const notifRef = push(ref(db, "notifications"));
      const notifData = {
        userId: reqData.userId,
        title: "落とし物受け取り案内",
        message:
          `落とし物「${lostItem.name}」の受け取りが承認されました。\n\n` +
          `📅 受け取り期限:${pickupDate} ${pickupTime}\n` +
          `📍 受け取り場所:${pickupPlace}\n` +
          `⚠️ この落とし物は${storageDays}日間保管されます。\n` +
          (pickupRemark ? `📝 備考:${pickupRemark}\n` : "") +
          `\n上記日時までにお越しください。`,
        timestamp: Date.now(),
        read: false,
      };
      await set(notifRef, notifData);
      Alert.alert("完了", "申請を承認し、履歴に保存しました。");
      setModalVisible(false);
      setPickupDate("");
      setPickupTime("");
      setPickupPlace("");
      setPickupRemark("");
      setStorageDays(7);
    } catch (err) {
      console.error("承認エラー:", err);
      Alert.alert("エラー", "承認処理中に問題が発生しました。");
    }
  };
  const handleReject = async (id: string, userId: string) => {
    try {
      const reqRef = ref(db, `apply_requests/${id}`);
      await update(reqRef, { status: "rejected" });
      const notifRef = push(ref(db, "notifications"));
      await set(notifRef, {
        userId,
        title: "落とし物申請が拒否されました",
        message: "申し訳ありませんが、申請は承認されませんでした。",
        timestamp: Date.now(),
        read: false,
      });
      Alert.alert("完了", "拒否通知を送信しました。");
    } catch (err) {
      console.error("拒否エラー:", err);
    }
  };
  const getStatusLabel = (status: string) => {
    switch (status) {
      case "approved":
        return "承認済み";
      case "rejected":
        return "拒否済み";
      default:
        return "保留中";
    }
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "#1eb0d8ff";
      case "rejected":
        return "#EF4444";
      default:
        return "#F59E0B";
    }
  };
  return (
    <>
      <Header currentPageLink="apply_request_confirm.tsx" />
      <Sidebar />
      <View style={styles.mainContainer}>
        <LinearGradient
          colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
          style={styles.gradientBackground}
        >
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.content}>
              <View style={styles.headerSection}>
                <Ionicons name="document-text-outline" size={40} color="#8B5CF6" />
                <Text style={styles.pageTitle}>申請確認</Text>
              </View>
              {requests.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="folder-open-outline" size={80} color="#D1D5DB" />
                  <Text style={styles.emptyText}>申請はありません</Text>
                </View>
              ) : (
                <FlatList
                  data={requests}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                  renderItem={({ item }) => (
                    <View style={styles.card}>
                      <View style={styles.cardHeader}>
                        <View style={styles.iconCircle}>
                          <Ionicons name="briefcase-outline" size={24} color="#8B5CF6" />
                        </View>
                        <View style={styles.cardHeaderText}>
                          <Text style={styles.itemTitle}>
                            {items[item.itemId]?.name || "落とし物"}
                          </Text>
                          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                            <Text style={styles.statusText}>{getStatusLabel(item.status)}</Text>
                          </View>
                        </View>
                      </View>
                      <View style={styles.detailsSection}>
                        <View style={styles.detailRow}>
                          <Ionicons name="person-outline" size={16} color="#6B7280" />
                          <Text style={styles.detailLabel}>申請者ID:</Text>
                          <Text style={styles.detailValue}>{item.userId}</Text>
                        </View>
                        <View style={styles.detailRow}>
                          <Ionicons name="document-text-outline" size={16} color="#6B7280" />
                          <Text style={styles.detailLabel}>申請詳細:</Text>
                          <Text style={styles.detailValue}>{item.details}</Text>
                        </View>
                      </View>
                      {item.status === "pending" && (
                        <View style={styles.buttonRow}>
                          <View style={styles.buttonWrapper}>
                            <AnimatedButton
                              onPress={() => {
                                setSelectedRequest(item);
                                setModalVisible(true);
                              }}
                              label="承認"
                              colors={['#1083b9ff', '#053a96ff']}
                              icon="checkmark-circle"
                            />
                          </View>
                          <View style={styles.buttonWrapper}>
                            <AnimatedButton
                              onPress={() => handleReject(item.id, item.userId)}
                              label="拒否"
                              colors={['#EF4444', '#DC2626']}
                              icon="close-circle"
                            />
                          </View>
                        </View>
                      )}
                    </View>
                  )}
                />
              )}
            </View>
          </ScrollView>
        </LinearGradient>
      </View>
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Ionicons name="calendar-outline" size={32} color="#8B5CF6" />
              <Text style={styles.modalTitle}>受け取り案内入力</Text>
            </View>
            <ScrollView style={styles.modalScroll}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  <Ionicons name="calendar" size={14} color="#8B5CF6" /> 日付
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="例: 11月12日"
                  value={pickupDate}
                  onChangeText={setPickupDate}
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  <Ionicons name="time" size={14} color="#8B5CF6" /> 時間
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="例: 午後3時"
                  value={pickupTime}
                  onChangeText={setPickupTime}
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  <Ionicons name="location" size={14} color="#8B5CF6" /> 場所
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="例: 管理棟1階受付"
                  value={pickupPlace}
                  onChangeText={setPickupPlace}
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  <Ionicons name="hourglass" size={14} color="#8B5CF6" /> 保管期間
                </Text>
                <View style={styles.pickerWrapper}>
                  <Picker
                    selectedValue={storageDays}
                    onValueChange={(v) => setStorageDays(v)}
                    style={styles.picker}
                  >
                    {storageDayOptions.map((d) => (
                      <Picker.Item key={d} label={`${d}日`} value={d} />
                    ))}
                  </Picker>
                </View>
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  <Ionicons name="create" size={14} color="#8B5CF6" /> 備考
                </Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="例: 身分証を持参"
                  value={pickupRemark}
                  onChangeText={setPickupRemark}
                  multiline
                  numberOfLines={3}
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              <View style={styles.noticeBox}>
                <Ionicons name="information-circle" size={24} color="#8B5CF6" />
                <Text style={styles.noticeText}>
                  この落とし物は{storageDays}日間保管されます。
                </Text>
              </View>
            </ScrollView>
            <View style={styles.modalButtons}>
              <View style={styles.modalButtonWrapper}>
                <AnimatedButton
                  onPress={() => setModalVisible(false)}
                  label="キャンセル"
                  colors={['#9CA3AF', '#6B7280']}
                />
              </View>
              <View style={styles.modalButtonWrapper}>
                <AnimatedButton
                  onPress={handleApproveConfirm}
                  label="送信"
                  colors={['#8B5CF6', '#A78BFA']}
                  icon="send"
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    marginTop: 60,
    marginLeft: 240,
  },
  gradientBackground: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -100,
    right: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -150,
    left: -100,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(167, 139, 250, 0.08)',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    padding: 30,
    zIndex: 1,
  },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    justifyContent: 'center',
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4B5563',
    marginLeft: 12,
    letterSpacing: 0.5,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: 18,
    color: '#9CA3AF',
    marginTop: 16,
    fontWeight: '600',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardHeaderText: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  detailsSection: {
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingLeft: 8,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 8,
    marginRight: 8,
  },
  detailValue: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  buttonWrapper: {
    flex: 1,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    width: '90%',
    maxWidth: 500,
    maxHeight: '85%',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#374151',
    marginTop: 12,
    letterSpacing: 0.5,
  },
  modalScroll: {
    maxHeight: 400,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8B5CF6',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    backgroundColor: '#F9FAFB',
    color: '#374151',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  noticeText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 12,
    flex: 1,
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  modalButtonWrapper: {
    flex: 1,
  },
});