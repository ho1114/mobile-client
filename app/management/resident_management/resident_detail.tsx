// app/management/resident_management/resident_detail.tsx
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { get, ref } from 'firebase/database';
import React, { useEffect, useState } from 'react';
import { Alert, Animated, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from '../../../firebaseConfig';
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';

interface Resident {
  name: string;
  roomNumber: string;
  personalPhoneNumber: string;
  emergencyPhoneNumber: string;
  createdAt: string;
  updated_at?: string;
  last_name_kana?: string;
  first_name_kana?: string;
  birth_year?: number;
  birth_month?: number;
  birth_day?: number;
  movein_year?: number;
  movein_month?: number;
  movein_day?: number;
  residentCount?: number;
}

const AnimatedButton: React.FC<{
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradientColors: readonly [string, string];
  onPress: () => void;
}> = ({ title, icon, gradientColors, onPress }) => {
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
    <Animated.View style={[styles.buttonWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.button}
        >
          <Ionicons name={icon} size={22} color="#fff" />
          <Text style={styles.buttonText}>{title}</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const ResidentDetail: React.FC = () => {
  const router = useRouter();
  const { userId, adminId } = useLocalSearchParams();
  const [resident, setResident] = useState<Resident | null>(null);

  const safeUserId = Array.isArray(userId) ? userId[0] : userId;
  const safeAdminId = Array.isArray(adminId) ? adminId[0] : adminId;

  useEffect(() => {
    if (safeUserId) {
      const residentRef = ref(db, `users/resident/${safeUserId}`);
      get(residentRef)
        .then((snapshot) => {
          if (snapshot.exists()) {
            setResident(snapshot.val());
          } else {
            Alert.alert('エラー', '住人データが見つかりません。');
          }
        })
        .catch((error) => {
          console.error('データ取得エラー:', error);
          Alert.alert('エラー', '住人データの取得に失敗しました。');
        });
    }
  }, [safeUserId]);

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return `${date.getFullYear()}年${(date.getMonth() + 1).toString().padStart(2, '0')}月${date.getDate().toString().padStart(2, '0')}日 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  };

  if (!resident) {
    return (
      <>
        <Header currentPageLink="resident_detail.tsx" />
        <Sidebar adminId={safeAdminId} />
        <View style={styles.mainContainer}>
          <LinearGradient
            colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
            style={styles.gradientBackground}
          >
            <View style={styles.loadingContainer}>
              <Ionicons name="hourglass-outline" size={48} color="#8B5CF6" />
              <Text style={styles.loadingText}>読み込み中...</Text>
            </View>
          </LinearGradient>
        </View>
      </>
    );
  }

  return (
    <>
      <Header currentPageLink="resident_detail.tsx" />
      <Sidebar adminId={safeAdminId} />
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
                <Ionicons name="person-circle-outline" size={40} color="#8B5CF6" />
                <Text style={styles.pageTitle}>住人詳細情報</Text>
              </View>

              <View style={styles.detailCard}>
                {/* 基本情報セクション */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="person" size={20} color="#8B5CF6" />
                    <Text style={styles.sectionTitle}>基本情報</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={styles.iconLabel}>
                      <Ionicons name="person-outline" size={18} color="#8B5CF6" />
                      <Text style={styles.label}>氏名</Text>
                    </View>
                    <Text style={styles.value}>{resident.name}</Text>
                  </View>

                  {(resident.last_name_kana || resident.first_name_kana) && (
                    <View style={styles.infoRow}>
                      <View style={styles.iconLabel}>
                        <Ionicons name="text-outline" size={18} color="#8B5CF6" />
                        <Text style={styles.label}>カナ</Text>
                      </View>
                      <Text style={styles.value}>
                        {resident.last_name_kana || ''} {resident.first_name_kana || ''}
                      </Text>
                    </View>
                  )}

                  {resident.birth_year && (
                    <View style={styles.infoRow}>
                      <View style={styles.iconLabel}>
                        <Ionicons name="calendar-outline" size={18} color="#8B5CF6" />
                        <Text style={styles.label}>生年月日</Text>
                      </View>
                      <Text style={styles.value}>
                        {resident.birth_year}年 {resident.birth_month}月 {resident.birth_day}日
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.divider} />

                {/* 部屋情報セクション */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="home" size={20} color="#8B5CF6" />
                    <Text style={styles.sectionTitle}>部屋情報</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={styles.iconLabel}>
                      <Ionicons name="business-outline" size={18} color="#8B5CF6" />
                      <Text style={styles.label}>部屋番号</Text>
                    </View>
                    <Text style={styles.value}>{resident.roomNumber}</Text>
                  </View>

                  {resident.residentCount !== undefined && (
                    <View style={styles.infoRow}>
                      <View style={styles.iconLabel}>
                        <Ionicons name="people-outline" size={18} color="#8B5CF6" />
                        <Text style={styles.label}>住人数</Text>
                      </View>
                      <Text style={styles.value}>{resident.residentCount}人</Text>
                    </View>
                  )}

                  {resident.movein_year && (
                    <View style={styles.infoRow}>
                      <View style={styles.iconLabel}>
                        <Ionicons name="log-in-outline" size={18} color="#8B5CF6" />
                        <Text style={styles.label}>入居日</Text>
                      </View>
                      <Text style={styles.value}>
                        {resident.movein_year}年 {resident.movein_month}月 {resident.movein_day}日
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.divider} />

                {/* 連絡先セクション */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="call" size={20} color="#8B5CF6" />
                    <Text style={styles.sectionTitle}>連絡先</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={styles.iconLabel}>
                      <Ionicons name="call-outline" size={18} color="#10B981" />
                      <Text style={styles.label}>本人電話</Text>
                    </View>
                    <Text style={styles.value}>{resident.personalPhoneNumber}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={styles.iconLabel}>
                      <Ionicons name="alert-circle-outline" size={18} color="#EF4444" />
                      <Text style={styles.label}>緊急連絡先</Text>
                    </View>
                    <Text style={styles.value}>{resident.emergencyPhoneNumber}</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* システム情報セクション */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="information-circle" size={20} color="#8B5CF6" />
                    <Text style={styles.sectionTitle}>システム情報</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={styles.iconLabel}>
                      <Ionicons name="time-outline" size={18} color="#8B5CF6" />
                      <Text style={styles.label}>登録日時</Text>
                    </View>
                    <Text style={styles.valueSmall}>{formatDate(resident.createdAt)}</Text>
                  </View>

                  {resident.updated_at && (
                    <View style={styles.infoRow}>
                      <View style={styles.iconLabel}>
                        <Ionicons name="create-outline" size={18} color="#8B5CF6" />
                        <Text style={styles.label}>更新日時</Text>
                      </View>
                      <Text style={styles.valueSmall}>{formatDate(resident.updated_at)}</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={styles.buttonContainer}>
                <AnimatedButton
                  title="編集"
                  icon="create-outline"
                  gradientColors={['#8B5CF6', '#A78BFA'] as const}
                  onPress={() =>
                    router.push({
                      pathname: '/management/resident_management/resident_update',
                      params: { userId: safeUserId, adminId: safeAdminId },
                    })
                  }
                />
                <AnimatedButton
                  title="削除"
                  icon="trash-outline"
                  gradientColors={['#EF4444', '#F87171'] as const}
                  onPress={() =>
                    router.push({
                      pathname: '/management/resident_management/resident_delete',
                      params: { userId: safeUserId, name: resident.name, adminId: safeAdminId },
                    })
                  }
                />
              </View>
            </View>
          </ScrollView>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8B5CF6',
    fontWeight: '600',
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
  detailCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 28,
    marginBottom: 24,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  section: {
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#8B5CF6',
    marginLeft: 8,
  },
  infoRow: {
    marginBottom: 16,
  },
  iconLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 6,
  },
  value: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '600',
    marginLeft: 24,
  },
  valueSmall: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
    marginLeft: 24,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    marginVertical: 16,
  },
  buttonContainer: {
    gap: 16,
  },
  buttonWrapper: {
    marginBottom: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 10,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default ResidentDetail;