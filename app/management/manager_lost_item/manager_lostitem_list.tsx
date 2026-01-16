import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from "expo-router";
import { onValue, ref } from "firebase/database";
import React, { useEffect, useState } from "react";
import { Animated, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { db } from "../../../firebaseConfig";
import Header from "../management_item/header";
import Sidebar from "../management_item/sidebar";

interface LostItem {
  id: string;
  name: string;
  color: string;
  genre: string;
  date?: string;
  month?: string;
  day?: string;
  hour?: string;
  minute?: string;
  managementLocation: string;
  details?: string;
  image?: string;
}

// アニメーション付きボタンコンポーネント
const AnimatedActionButton: React.FC<{
  onPress: () => void;
  label: string;
  colors: readonly [string, string];
  icon: string;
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
    <Animated.View style={{ transform: [{ scale: scaleAnim }], marginBottom: 8 }}>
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
          <Ionicons name={icon as any} size={18} color="#fff" />
          <Text style={styles.actionButtonText}>{label}</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

// 登録ボタンコンポーネント
const FloatingButton: React.FC<{ onPress: () => void }> = ({ onPress }) => {
  const scaleAnim = new Animated.Value(1);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.92,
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
    <Animated.View style={[styles.floatingButton, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <LinearGradient
          colors={['#8B5CF6', '#A78BFA'] as const}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.floatingButtonGradient}
        >
          <Ionicons name="add-circle" size={24} color="#fff" />
          <Text style={styles.floatingButtonText}>落とし物登録</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function ManagerLostItemList() {
  const router = useRouter();
  const { adminId } = useLocalSearchParams();
  const [lostItems, setLostItems] = useState<LostItem[]>([]);

  useEffect(() => {
    const itemsRef = ref(db, "lost_items");
    const unsubscribe = onValue(itemsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const itemsArray = Object.entries(data).map(([id, value]: any) => ({
          id,
          ...value,
        }));
        setLostItems(itemsArray.reverse());
      } else {
        setLostItems([]);
      }
    });
    return () => unsubscribe();
  }, []);

  return (
    <>
      <Header currentPageLink="manager_lostitem_list.tsx" />
      <Sidebar adminId={adminId as string} />

      <View style={styles.mainContainer}>
        <LinearGradient
          colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
          style={styles.gradientBackground}
        >
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />

          <View style={styles.content}>
            <View style={styles.headerSection}>
              <Ionicons name="search-outline" size={40} color="#8B5CF6" />
              <Text style={styles.pageTitle}>落とし物管理</Text>
            </View>

            {lostItems.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="folder-open-outline" size={80} color="#D1D5DB" />
                <Text style={styles.emptyText}>落とし物は登録されていません。</Text>
              </View>
            ) : (
              <FlatList
                data={lostItems}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                  <View style={styles.card}>
                    <View style={styles.cardContent}>
                      <View style={styles.imageContainer}>
                        {item.image ? (
                          <Image source={{ uri: item.image }} style={styles.image} />
                        ) : (
                          <View style={styles.noImage}>
                            <Ionicons name="briefcase-outline" size={32} color="#8B5CF6" />
                          </View>
                        )}
                      </View>

                      <View style={styles.info}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        
                        <View style={styles.infoRow}>
                          <Ionicons name="pricetag-outline" size={14} color="#6B7280" />
                          <Text style={styles.infoText}>
                            {item.genre} / {item.color}
                          </Text>
                        </View>

                        <View style={styles.infoRow}>
                          <Ionicons name="calendar-outline" size={14} color="#6B7280" />
                          <Text style={styles.infoText}>
                            {item.date
                              ? item.date
                              : `${item.month}月${item.day}日 ${item.hour?.padStart(2, "0")}時${item.minute?.padStart(2, "0")}分`}
                          </Text>
                        </View>

                        <View style={styles.infoRow}>
                          <Ionicons name="location-outline" size={14} color="#6B7280" />
                          <Text style={styles.infoText}>
                            保管場所: {item.managementLocation}
                          </Text>
                        </View>

                        {item.details ? (
                          <View style={styles.infoRow}>
                            <Ionicons name="document-text-outline" size={14} color="#6B7280" />
                            <Text style={styles.infoText} numberOfLines={2}>
                              詳細: {item.details}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.buttonGroup}>
                        <AnimatedActionButton
                          onPress={() =>
                            router.push({
                              pathname: "/management/manager_lost_item/lostitem_edit",
                              params: {
                                id: item.id,
                                name: item.name,
                                color: item.color,
                                genre: item.genre,
                                date: item.date || `${item.month}月${item.day}日 ${item.hour?.padStart(2, "0")}時${item.minute?.padStart(2, "0")}分`,
                                managementLocation: item.managementLocation,
                                details: item.details || "",
                                image: item.image || "",
                              },
                            })
                          }
                          label="編集"
                          colors={['#3B82F6', '#60A5FA']}
                          icon="create-outline"
                        />
                        <AnimatedActionButton
                          onPress={() =>
                            router.push({
                              pathname: "/management/manager_lost_item/lostitem_delete",
                              params: { id: item.id, name: item.name },
                            })
                          }
                          label="削除"
                          colors={['#EF4444', '#F87171']}
                          icon="trash-outline"
                        />
                      </View>
                    </View>
                  </View>
                )}
              />
            )}
          </View>

          <FloatingButton
            onPress={() =>
              router.push("/management/manager_lost_item/lostitem_registration")
            }
          />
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
  listContent: {
    paddingBottom: 100,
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
    marginBottom: 20,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  imageContainer: {
    marginRight: 16,
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: 16,
  },
  noImage: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  info: {
    flex: 1,
    gap: 8,
  },
  itemName: {
    fontWeight: '700',
    fontSize: 18,
    marginBottom: 4,
    color: '#374151',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
  },
  buttonGroup: {
    marginLeft: 12,
    justifyContent: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 6,
    minWidth: 90,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 0.3,
  },
  floatingButton: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    zIndex: 100,
  },
  floatingButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 50,
    gap: 10,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  floatingButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});