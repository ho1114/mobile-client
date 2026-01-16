import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from "expo-router";
import { getDatabase, onValue, ref } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
  Animated,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { app } from "../../../firebaseConfig";
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';

interface DeletedLostItem {
  id: string;
  name: string;
  color: string;
  genre: string;
  managementLocation: string;
  pickupDate?: string;
  pickupTime?: string;
  pickupPlace?: string;
  storageDays?: number;
  remark?: string;
  deletedAt: string;
  approvedBy?: string;
  approvedUserId?: string;
}

// アニメーション付きカードコンポーネント
const AnimatedCard: React.FC<{
  item: DeletedLostItem;
  onPress: () => void;
}> = ({ item, onPress }) => {
  const scaleAnim = new Animated.Value(1);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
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
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.9)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          <View style={styles.cardHeader}>
            <View style={styles.iconCircle}>
              <Ionicons name="archive-outline" size={24} color="#8B5CF6" />
            </View>
            <View style={styles.cardHeaderText}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.dateText}>
                {new Date(item.deletedAt).toLocaleDateString("ja-JP")}
              </Text>
            </View>
          </View>
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Ionicons name="hourglass-outline" size={16} color="#6B7280" />
              <Text style={styles.infoLabel}>保管期間:</Text>
              <Text style={styles.infoValue}>{item.storageDays || 0}日</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={16} color="#6B7280" />
              <Text style={styles.infoLabel}>受け取り場所:</Text>
              <Text style={styles.infoValue}>{item.pickupPlace || "未設定"}</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="person-outline" size={16} color="#6B7280" />
              <Text style={styles.infoLabel}>削除担当者ID:</Text>
              <Text style={styles.infoValue}>{item.approvedBy || "不明"}</Text>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function DeletedLostItemListScreen() {
  const router = useRouter();
  const db = getDatabase(app);
  const [items, setItems] = useState<DeletedLostItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<DeletedLostItem | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const deletedRef = ref(db, "deleted_lost_items");
    onValue(deletedRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const arr = Object.entries(data).map(([id, val]: [string, any]) => ({ id, ...val }));
        setItems(arr.sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()));
      } else {
        setItems([]);
      }
    });
  }, [db]);

  const openModal = (item: DeletedLostItem) => {
    setSelectedItem(item);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedItem(null);
  };

  return (
    <>
      <Header currentPageLink="lost item.tsx" />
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
                <Ionicons name="archive-outline" size={40} color="#8B5CF6" />
                <Text style={styles.pageTitle}>削除済み落とし物履歴</Text>
              </View>

              {items.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="folder-open-outline" size={80} color="#D1D5DB" />
                  <Text style={styles.emptyText}>削除済みの落とし物はありません。</Text>
                </View>
              ) : (
                <FlatList
                  data={items}
                  renderItem={({ item }) => (
                    <AnimatedCard item={item} onPress={() => openModal(item)} />
                  )}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                />
              )}
            </View>
          </ScrollView>
        </LinearGradient>
      </View>

      <Modal visible={modalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Ionicons name="information-circle" size={40} color="#8B5CF6" />
              <Text style={styles.modalTitle}>
                {selectedItem?.name}
              </Text>
            </View>

            <ScrollView style={styles.modalScroll}>
              {selectedItem && (
                <>
                  <View style={styles.detailGroup}>
                    <Text style={styles.detailGroupTitle}>
                      <Ionicons name="pricetag" size={16} color="#8B5CF6" /> 基本情報
                    </Text>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>色:</Text>
                      <Text style={styles.detailValue}>{selectedItem.color}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>種類:</Text>
                      <Text style={styles.detailValue}>{selectedItem.genre}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>管理場所:</Text>
                      <Text style={styles.detailValue}>{selectedItem.managementLocation}</Text>
                    </View>
                  </View>

                  <View style={styles.detailGroup}>
                    <Text style={styles.detailGroupTitle}>
                      <Ionicons name="calendar" size={16} color="#8B5CF6" /> 受け取り情報
                    </Text>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>受け取り期限:</Text>
                      <Text style={styles.detailValue}>
                        {selectedItem.pickupDate} {selectedItem.pickupTime}
                      </Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>受け取り場所:</Text>
                      <Text style={styles.detailValue}>{selectedItem.pickupPlace}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>保管期間:</Text>
                      <Text style={styles.detailValue}>{selectedItem.storageDays}日</Text>
                    </View>
                    {selectedItem.remark ? (
                      <View style={styles.detailItem}>
                        <Text style={styles.detailLabel}>備考:</Text>
                        <Text style={styles.detailValue}>{selectedItem.remark}</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.detailGroup}>
                    <Text style={styles.detailGroupTitle}>
                      <Ionicons name="person" size={16} color="#8B5CF6" /> 管理情報
                    </Text>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>承認者ID:</Text>
                      <Text style={styles.detailValue}>{selectedItem.approvedBy || "不明"}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>削除日時:</Text>
                      <Text style={styles.detailValue}>
                        {new Date(selectedItem.deletedAt).toLocaleString("ja-JP")}
                      </Text>
                    </View>
                  </View>
                </>
              )}
            </ScrollView>

            <TouchableOpacity onPress={closeModal}>
              <LinearGradient
                colors={['#8B5CF6', '#A78BFA'] as const}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.closeButton}
              >
                <Ionicons name="close-circle" size={24} color="#fff" />
                <Text style={styles.closeText}>閉じる</Text>
              </LinearGradient>
            </TouchableOpacity>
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
  cardWrapper: {
    marginBottom: 16,
  },
  card: {
    borderRadius: 20,
    padding: 24,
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
    marginBottom: 16,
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
  itemName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
  },
  dateText: {
    fontSize: 13,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  infoSection: {
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 8,
    marginRight: 8,
  },
  infoValue: {
    fontSize: 14,
    color: '#374151',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  modalContent: {
    backgroundColor: "#fff",
    margin: 20,
    borderRadius: 24,
    padding: 28,
    width: '90%',
    maxWidth: 500,
    maxHeight: "80%",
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
  detailGroup: {
    marginBottom: 24,
    padding: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  detailGroupTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#8B5CF6',
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    width: 120,
  },
  detailValue: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  closeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    gap: 10,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  closeText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});