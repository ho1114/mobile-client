// app/management/resident_management/resident_list.tsx
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onValue, ref } from 'firebase/database';
import React, { useEffect, useState } from 'react';
import { Alert, Animated, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from '../../../firebaseConfig';
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';

interface Resident {
  id: string;
  name: string;
  roomNumber: string;
  residentCount?: number;
}

// アニメーション付き住人カード
const ResidentCard: React.FC<{
  resident: Resident;
  onPress: () => void;
}> = ({ resident, onPress }) => {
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
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.85)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.residentCard}
        >
          <View style={styles.cardLeft}>
            <View style={styles.avatarContainer}>
              <LinearGradient
                colors={['#8B5CF6', '#A78BFA']}
                style={styles.avatar}
              >
                <Ionicons name="person" size={24} color="#fff" />
              </LinearGradient>
            </View>
            <View style={styles.residentInfo}>
              <Text style={styles.residentName}>{resident.name}</Text>
              <View style={styles.roomInfo}>
                <Ionicons name="home" size={16} color="#8B5CF6" />
                <Text style={styles.roomNumber}>
                  部屋番号: {resident.roomNumber}
                </Text>
              </View>
              <View style={styles.countInfo}>
                <Ionicons name="people" size={16} color="#A78BFA" />
                <Text style={styles.residentCount}>
                  {resident.residentCount || 1}人
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.cardRight}>
            <View style={styles.detailButton}>
              <Text style={styles.detailButtonText}>詳細</Text>
              <Ionicons name="arrow-forward" size={18} color="#8B5CF6" />
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const ResidentList: React.FC = () => {
  const router = useRouter();
  const { adminId } = useLocalSearchParams();
  const [residents, setResidents] = useState<Resident[]>([]);

  useEffect(() => {
    const residentRef = ref(db, 'users/resident');
    const unsubscribe = onValue(
      residentRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const list: Resident[] = Object.keys(data).map((key) => ({
            id: key,
            name: data[key].name || '',
            roomNumber: data[key].roomNumber || '',
            residentCount: data[key].residentCount,
          }));
          list.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }));
          setResidents(list);
        } else {
          setResidents([]);
        }
      },
      (error) => {
        console.error('データ取得エラー:', error);
        Alert.alert('エラー', '住人データの取得に失敗しました。');
      }
    );

    return () => unsubscribe();
  }, []);

  return (
    <>
      <Header currentPageLink="resident_list.tsx" />
      <Sidebar adminId={adminId as string} />

      <View style={styles.mainContainer}>
        <LinearGradient
          colors={['#F9FAFB', '#F3F4F6', '#E5E7EB']}
          style={styles.gradientBackground}
        >
          {/* 装飾的な円 */}
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />

          <View style={styles.content}>
            <View style={styles.headerSection}>
              <View style={styles.titleContainer}>
                <Ionicons name="list-circle" size={40} color="#8B5CF6" />
                <Text style={styles.title}>住人一覧</Text>
              </View>
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{residents.length}名</Text>
              </View>
            </View>

            {residents.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={64} color="#D1D5DB" />
                <Text style={styles.noData}>住人データがありません</Text>
              </View>
            ) : (
              <ScrollView
                style={styles.scrollContainer}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={true}
              >
                {residents.map((resident) => (
                  <ResidentCard
                    key={resident.id}
                    resident={resident}
                    onPress={() =>
                      router.push({
                        pathname: '/management/resident_management/resident_detail',
                        params: { userId: resident.id, adminId: String(adminId) },
                      })
                    }
                  />
                ))}
              </ScrollView>
            )}
          </View>
        </LinearGradient>
      </View>
    </>
  );
};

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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4B5563',
    marginLeft: 12,
    letterSpacing: 0.5,
  },
  countBadge: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  countText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noData: {
    fontSize: 18,
    color: '#9CA3AF',
    marginTop: 16,
    fontWeight: '600',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  cardWrapper: {
    marginBottom: 16,
  },
  residentCard: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  cardLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    marginRight: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  residentInfo: {
    flex: 1,
  },
  residentName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  roomInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  roomNumber: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
    fontWeight: '600',
  },
  countInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  residentCount: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
    fontWeight: '600',
  },
  cardRight: {
    justifyContent: 'center',
  },
  detailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  detailButtonText: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '700',
    marginRight: 6,
  },
});

export default ResidentList;