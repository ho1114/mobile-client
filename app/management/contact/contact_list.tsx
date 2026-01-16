import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from "expo-router";
import { getDatabase, onValue, ref, update } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
  Animated,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { app } from "../../../firebaseConfig";
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';
interface Contact {
  id: string;
  userId: string;
  userName: string;
  roomNumber: string;
  senderLabel: string;
  title: string;
  message: string;
  timestamp: number;
  status: "unread" | "read" | "answered";
  reply?: string;
}
const AnimatedCard: React.FC<{
  children: React.ReactNode;
  onPress: () => void;
  isUnread?: boolean;
}> = ({ children, onPress, isUnread }) => {
  const scaleAnim = new Animated.Value(1);
  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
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
    <Animated.View style={[styles.cardWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
};
export default function ContactListScreen() {
  const db = getDatabase(app);
  const router = useRouter();
  const { adminId } = useLocalSearchParams();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortMode, setSortMode] = useState<"all" | "unread" | "answered">("all");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  useEffect(() => {
    const contactRef = ref(db, "contacts");
    onValue(contactRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const list = Object.entries(data)
          .map(([id, val]: [string, any]) => ({ id, ...val }))
          .sort((a, b) => b.timestamp - a.timestamp);
        setContacts(list);
      } else {
        setContacts([]);
      }
      setLoading(false);
    });
    // 未読のお問い合わせを確認済みに更新
    const unreadContacts = contacts.filter(c => c.status === "unread");
    unreadContacts.forEach(async (contact) => {
      await update(ref(db, `contacts/${contact.id}`), { status: "read" });
    });
  }, [db]);
  const openModal = (item: Contact) => {
    setSelectedContact(item);
    setModalVisible(true);
  };
  const closeModal = () => {
    setModalVisible(false);
    setSelectedContact(null);
  };
  const handleReply = () => {
    if (!selectedContact) return;
    router.push({
      pathname: "/management/contact/contact_reply",
      params: {
        contactId: selectedContact.id,
        userId: selectedContact.userId,
        title: selectedContact.title,
        senderLabel: selectedContact.senderLabel,
        message: selectedContact.message,
        reply: selectedContact.reply || "",
        adminId: adminId as string,
      },
    });
    closeModal();
  };
  const filteredContacts = contacts.filter((item) => {
    if (sortMode === "unread") return item.status === "unread" || item.status === "read";
    if (sortMode === "answered") return item.status === "answered";
    return true;
  });
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return `${date.getFullYear()}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  };
  const renderItem = ({ item }: { item: Contact }) => (
    <AnimatedCard onPress={() => openModal(item)} isUnread={item.status === "unread"}>
      <View style={[
        styles.contactCard,
        item.status === "unread" && styles.unreadCard
      ]}>
        <View style={styles.cardHeader}>
          <View style={styles.senderInfo}>
            <Ionicons
              name="person-circle"
              size={20}
              color={item.status === "unread" ? "#8B5CF6" : "#6B7280"}
            />
            <Text style={styles.sender}>{item.senderLabel}</Text>
          </View>
          <Text style={styles.time}>{formatDate(item.timestamp)}</Text>
        </View>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.message} numberOfLines={2}>
          {item.message}
        </Text>
        <View style={styles.statusBadgeContainer}>
          {item.status === "unread" && (
            <View style={styles.unreadBadge}>
              <Ionicons name="mail-unread" size={12} color="#fff" />
              <Text style={styles.badgeText}>未読</Text>
            </View>
          )}
          {item.status === "answered" && (
            <View style={styles.answeredBadge}>
              <Ionicons name="checkmark-done" size={12} color="#fff" />
              <Text style={styles.badgeText}>返信済み</Text>
            </View>
          )}
        </View>
      </View>
    </AnimatedCard>
  );
  return (
    <>
      <Header currentPageLink="contact_list.tsx" />
      <Sidebar adminId={adminId as string} />
      <View style={styles.mainContainer}>
        <LinearGradient
          colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
          style={styles.gradientBackground}
        >
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />
          <View style={styles.content}>
            {/* ヘッダーセクション */}
            <View style={styles.headerSection}>
              <Ionicons name="chatbubbles" size={40} color="#8B5CF6" />
              <Text style={styles.pageTitle}>お問い合わせ一覧</Text>
            </View>
            {/* ソートバー */}
            <View style={styles.sortCard}>
              <TouchableOpacity
                style={[
                  styles.sortButton,
                  sortMode === "all" && styles.sortButtonActive,
                ]}
                onPress={() => setSortMode("all")}
              >
                <Ionicons
                  name="list"
                  size={18}
                  color={sortMode === "all" ? "#fff" : "#8B5CF6"}
                />
                <Text
                  style={[
                    styles.sortText,
                    sortMode === "all" && styles.sortTextActive,
                  ]}
                >
                  全て
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.sortButton,
                  sortMode === "unread" && styles.sortButtonActive,
                ]}
                onPress={() => setSortMode("unread")}
              >
                <Ionicons
                  name="mail-unread"
                  size={18}
                  color={sortMode === "unread" ? "#fff" : "#8B5CF6"}
                />
                <Text
                  style={[
                    styles.sortText,
                    sortMode === "unread" && styles.sortTextActive,
                  ]}
                >
                  未返信
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.sortButton,
                  sortMode === "answered" && styles.sortButtonActive,
                ]}
                onPress={() => setSortMode("answered")}
              >
                <Ionicons
                  name="checkmark-done"
                  size={18}
                  color={sortMode === "answered" ? "#fff" : "#8B5CF6"}
                />
                <Text
                  style={[
                    styles.sortText,
                    sortMode === "answered" && styles.sortTextActive,
                  ]}
                >
                  返信済み
                </Text>
              </TouchableOpacity>
            </View>
            {/* リスト */}
            {loading ? (
              <View style={styles.loadingContainer}>
                <Ionicons name="hourglass-outline" size={48} color="#8B5CF6" />
                <Text style={styles.loadingText}>読み込み中...</Text>
              </View>
            ) : (
              <FlatList
                data={filteredContacts}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Ionicons name="mail-open-outline" size={64} color="#9CA3AF" />
                    <Text style={styles.emptyText}>お問い合わせはありません。</Text>
                  </View>
                }
              />
            )}
          </View>
          {/* 詳細モーダル */}
          <Modal visible={modalVisible} animationType="fade" transparent>
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                {selectedContact && (
                  <ScrollView>
                    <View style={styles.modalHeader}>
                      <View style={styles.modalTitleContainer}>
                        <Ionicons name="mail" size={24} color="#8B5CF6" />
                        <Text style={styles.modalTitle}>{selectedContact.title}</Text>
                      </View>
                      <TouchableOpacity onPress={closeModal}>
                        <Ionicons name="close-circle" size={28} color="#6B7280" />
                      </TouchableOpacity>
                    </View>
                    <View style={styles.modalBody}>
                      <View style={styles.senderRow}>
                        <Ionicons name="person" size={18} color="#8B5CF6" />
                        <Text style={styles.modalSender}>{selectedContact.senderLabel}</Text>
                      </View>
                      <View style={styles.timeRow}>
                        <Ionicons name="time" size={18} color="#8B5CF6" />
                        <Text style={styles.modalTime}>
                          {formatDate(selectedContact.timestamp)}
                        </Text>
                      </View>
                      <View style={styles.messageContainer}>
                        <Text style={styles.messageLabel}>お問い合わせ内容</Text>
                        <Text style={styles.modalMessage}>{selectedContact.message}</Text>
                      </View>
                      {selectedContact.reply && (
                        <View style={styles.replyContainer}>
                          <View style={styles.replyHeader}>
                            <Ionicons name="arrow-undo" size={16} color="#10B981" />
                            <Text style={styles.replyLabel}>返信内容</Text>
                          </View>
                          <Text style={styles.replyText}>{selectedContact.reply}</Text>
                        </View>
                      )}
                      <TouchableOpacity style={styles.replyButton} onPress={handleReply}>
                        <LinearGradient
                          colors={['#8B5CF6', '#A78BFA'] as const}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={styles.replyButtonGradient}
                        >
                          <Ionicons name="send" size={20} color="#fff" />
                          <Text style={styles.replyButtonText}>返信する</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  </ScrollView>
                )}
              </View>
            </View>
          </Modal>
        </LinearGradient>
      </View>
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
  sortCard: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 24,
    paddingVertical: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.15)',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  sortButtonActive: {
    backgroundColor: '#8B5CF6',
    borderColor: '#8B5CF6',
  },
  sortText: {
    color: '#8B5CF6',
    fontWeight: '700',
    fontSize: 14,
  },
  sortTextActive: {
    color: '#fff',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8B5CF6',
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 20,
  },
  cardWrapper: {
    marginBottom: 16,
  },
  contactCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.15)',
  },
  unreadCard: {
    backgroundColor: 'rgba(139, 92, 246, 0.05)',
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  senderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sender: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  time: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#8B5CF6',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  statusBadgeContainer: {
    flexDirection: 'row',
  },
  unreadBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  answeredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#22b9d0ff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '100%',
    maxWidth: 600,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#374151',
    flex: 1,
  },
  modalBody: {
    padding: 20,
  },
  senderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  modalSender: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  modalTime: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  messageContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  messageLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8B5CF6',
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
  },
  replyContainer: {
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  replyLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6db910ff',
  },
  replyText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  replyButton: {
    marginTop: 8,
  },
  replyButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 10,
  },
  replyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});