// app/client/notifications/osirase.tsx
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { getDatabase, onValue, ref, update } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { app } from "../../../firebaseConfig";
import { getUserSession } from "../../userSession";
import Header from "../resident_item/header";

interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}

export default function NotificationList() {
  const router = useRouter();
  const db = getDatabase(app);
  const [userId, setUserId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<Notification | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      const session = await getUserSession();
      if (session && session.userId) {
        setUserId(session.userId);
      } else {
        alert("ユーザー情報が確認できません。再ログインしてください。");
        router.replace("/");
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    if (!userId) return;

    const notifRef = ref(db, "notifications");
    onValue(notifRef, (snap) => {
      const data = snap.val() || {};
      const list = Object.entries(data)
        .map(([id, val]: [string, any]) => ({ id, ...val }))
        .filter((n) => n.userId === userId || n.userId === "all")
        .sort((a, b) => b.timestamp - a.timestamp);

      setNotifications(list);
      setLoading(false);
    });
  }, [db, userId]);

  const markAsRead = async (id: string) => {
    await update(ref(db, `notifications/${id}`), { read: true });
  };

  const handleOpenModal = (item: Notification) => {
    setSelectedItem(item);
    setModalVisible(true);
    markAsRead(item.id);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedItem(null);
  };

  const renderItem = ({ item }: { item: Notification }) => (
    <TouchableOpacity
      style={[styles.card, !item.read && styles.unread]}
      onPress={() => handleOpenModal(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.iconWrapper, !item.read && styles.iconWrapperUnread]}>
          <Ionicons
            name={item.read ? "mail-open" : "mail"}
            size={20}
            color={item.read ? "#94A3B8" : "#3B82F6"}
          />
        </View>
        <View style={styles.cardTitleContainer}>
          <Text style={[styles.title, !item.read && styles.unreadTitle]} numberOfLines={1}>
            {item.title}
          </Text>
          {!item.read && <View style={styles.unreadBadge} />}
        </View>
      </View>
      <Text style={styles.message} numberOfLines={2}>
        {item.message}
      </Text>
      <View style={styles.cardFooter}>
        <Text style={styles.time}>
          {new Date(item.timestamp).toLocaleString("ja-JP", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
          })}
        </Text>
        <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <Header />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          style={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.gradientBackground}>
            <View style={styles.gradientBlue1} />
            <View style={styles.gradientBlue2} />
            <View style={styles.gradientPurple} />
          </View>

          <View style={styles.contentContainer}>
            <View style={styles.headerSection}>
              <View style={styles.headerIconCircle}>
                <Ionicons name="notifications" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.pageTitle}>お知らせ</Text>
              <Text style={styles.pageSubtitle}>
                {notifications.filter(n => !n.read).length > 0 
                  ? `未読 ${notifications.filter(n => !n.read).length}件`
                  : "すべて既読"}
              </Text>
            </View>

            {loading ? (
              <View style={styles.loadingCard}>
                <View style={styles.loadingSpinner}>
                  <Ionicons name="hourglass-outline" size={32} color="#3B82F6" />
                </View>
                <Text style={styles.loading}>読み込み中...</Text>
              </View>
            ) : (
              <View style={styles.listSection}>
                {notifications.length === 0 ? (
                  <View style={styles.emptyState}>
                    <View style={styles.emptyIconCircle}>
                      <Ionicons name="notifications-off-outline" size={48} color="#3B82F6" />
                    </View>
                    <Text style={styles.emptyTitle}>お知らせはありません</Text>
                    <Text style={styles.emptySubtitle}>
                      新しいお知らせが届くとここに表示されます
                    </Text>
                  </View>
                ) : (
                  notifications.map((item) => (
                    <View key={item.id}>
                      {renderItem({ item })}
                    </View>
                  ))
                )}
              </View>
            )}
          </View>
        </ScrollView>
      </View>

      <Modal visible={modalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedItem && (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.modalIconCircle}>
                    <Ionicons name="mail-open" size={24} color="#3B82F6" />
                  </View>
                  <TouchableOpacity
                    onPress={handleCloseModal}
                    style={styles.modalCloseButton}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="close" size={24} color="#64748B" />
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.modalTitle}>{selectedItem.title}</Text>
                
                <View style={styles.modalDivider} />
                
                <ScrollView style={styles.modalMessageContainer} showsVerticalScrollIndicator={false}>
                  <Text style={styles.modalMessage}>{selectedItem.message}</Text>
                </ScrollView>
                
                <View style={styles.modalFooter}>
                  <Ionicons name="time-outline" size={14} color="#94A3B8" />
                  <Text style={styles.modalTime}>
                    {new Date(selectedItem.timestamp).toLocaleString("ja-JP")}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={handleCloseModal}
                  style={styles.modalCloseButtonLarge}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalCloseText}>閉じる</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { 
    flex: 1, 
    backgroundColor: '#F8FAFC' 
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
    height: 320,
    overflow: "hidden",
  },
  gradientBlue1: {
    position: "absolute",
    top: -80,
    left: -40,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "#3B82F6",
    opacity: 0.15,
  },
  gradientBlue2: {
    position: "absolute",
    top: 20,
    right: -60,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "#60A5FA",
    opacity: 0.12,
  },
  gradientPurple: {
    position: "absolute",
    bottom: -80,
    left: "25%",
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "#8B5CF6",
    opacity: 0.1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  headerSection: {
    alignItems: "center",
    marginBottom: 28,
  },
  headerIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#3B82F6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 6,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    letterSpacing: 0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: "#64748B",
    fontWeight: "500",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  listSection: {
    gap: 12,
  },
  loadingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 48,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  loadingSpinner: {
    marginBottom: 16,
  },
  loading: { 
    textAlign: 'center', 
    color: '#64748B',
    fontSize: 15,
    fontWeight: "500",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  unread: { 
    backgroundColor: "#EFF6FF",
    borderColor: "#DBEAFE",
    shadowColor: "#3B82F6",
    shadowOpacity: 0.08,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  iconWrapperUnread: {
    backgroundColor: "#DBEAFE",
  },
  cardTitleContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: { 
    flex: 1,
    fontSize: 16, 
    fontWeight: "700", 
    color: "#334155",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  unreadTitle: { 
    color: "#1E40AF",
  },
  unreadBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#3B82F6",
  },
  message: { 
    fontSize: 14, 
    color: '#64748B', 
    lineHeight: 20,
    marginBottom: 10,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  time: { 
    fontSize: 12, 
    color: '#94A3B8',
    fontWeight: "500",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  emptyState: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 48,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  emptyIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#94A3B8",
    textAlign: "center",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  modalIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: { 
    fontSize: 20, 
    fontWeight: "800", 
    color: "#1E293B",
    marginBottom: 16,
    lineHeight: 28,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  modalDivider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginBottom: 16,
  },
  modalMessageContainer: {
    maxHeight: 300,
    marginBottom: 16,
  },
  modalMessage: { 
    fontSize: 15, 
    color: "#475569",
    lineHeight: 24,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  modalFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    marginBottom: 16,
  },
  modalTime: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: "500",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  modalCloseButtonLarge: {
    alignItems: "center",
    backgroundColor: "#3B82F6",
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  modalCloseText: { 
    color: "#FFFFFF", 
    fontSize: 16, 
    fontWeight: "700",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});