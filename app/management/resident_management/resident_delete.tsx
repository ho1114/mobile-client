// app/management/resident_management/resident_delete.tsx
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ref, remove } from 'firebase/database';
import React, { useState } from 'react';
import { Alert, Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from '../../../firebaseConfig';
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';

const AnimatedButton: React.FC<{
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradientColors: readonly [string, string];
  onPress: () => void;
  disabled?: boolean;
}> = ({ title, icon, gradientColors, onPress, disabled }) => {
  const scaleAnim = new Animated.Value(1);

  const handlePressIn = () => {
    if (!disabled) {
      Animated.spring(scaleAnim, {
        toValue: 0.97,
        useNativeDriver: true,
        speed: 50,
        bounciness: 10,
      }).start();
    }
  };

  const handlePressOut = () => {
    if (!disabled) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 50,
        bounciness: 10,
      }).start();
    }
  };

  return (
    <Animated.View style={[styles.buttonWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
      >
        <LinearGradient
          colors={disabled ? ['#9CA3AF', '#D1D5DB'] as const : gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.button, disabled && styles.disabledButton]}
        >
          <Ionicons name={icon} size={22} color="#fff" />
          <Text style={styles.buttonText}>{title}</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const ResidentDelete: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const userId = Array.isArray(params.userId) ? params.userId[0] : params.userId;
  const name = Array.isArray(params.name) ? params.name[0] : params.name;
  const adminId = Array.isArray(params.adminId) ? params.adminId[0] : params.adminId;

  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!userId) return;

    setLoading(true);
    try {
      await remove(ref(db, `users/resident/${userId}`));
      Alert.alert('成功', `${name}さんのデータを完全に削除しました。`);
      router.push({
        pathname: '/management/resident_management/resident_list',
        params: { adminId },
      });
    } catch (error: any) {
      Alert.alert('エラー', `削除に失敗しました: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header currentPageLink="resident_delete.tsx" />
      <Sidebar adminId={adminId} />
      <View style={styles.mainContainer}>
        <LinearGradient
          colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
          style={styles.gradientBackground}
        >
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />

          <View style={styles.content}>
            <View style={styles.warningCard}>
              <View style={styles.iconCircle}>
                <Ionicons name="warning" size={64} color="#EF4444" />
              </View>

              <Text style={styles.title}>削除確認</Text>
              
              <View style={styles.messageCard}>
                <Ionicons name="person-outline" size={24} color="#8B5CF6" />
                <Text style={styles.confirmMessage}>
                  <Text style={styles.nameHighlight}>{name}</Text>
                  <Text>さんのデータを完全に削除します。</Text>
                </Text>
              </View>

              <View style={styles.warningBox}>
                <Ionicons name="alert-circle" size={20} color="#EF4444" />
                <Text style={styles.warning}>
                  ※住人情報とログインアカウントの両方が削除されます。
                </Text>
              </View>

              <View style={styles.noteBox}>
                <Ionicons name="information-circle-outline" size={18} color="#6B7280" />
                <Text style={styles.note}>
                  この操作は取り消すことができません。慎重に判断してください。
                </Text>
              </View>
            </View>

            <View style={styles.buttonContainer}>
              <AnimatedButton
                title={loading ? '削除中...' : 'はい、削除します'}
                icon="trash"
                gradientColors={['#EF4444', '#DC2626'] as const}
                onPress={handleDelete}
                disabled={loading}
              />
              <AnimatedButton
                title="いいえ、戻ります"
                icon="arrow-back"
                gradientColors={['#6B7280', '#9CA3AF'] as const}
                onPress={() =>
                  router.push({
                    pathname: '/management/resident_management/resident_detail',
                    params: { userId, adminId },
                  })
                }
                disabled={loading}
              />
            </View>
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
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -150,
    left: -100,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  content: {
    flex: 1,
    padding: 40,
    justifyContent: 'center',
    zIndex: 1,
  },
  warningCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 32,
    marginBottom: 32,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
    alignItems: 'center',
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 3,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 24,
    letterSpacing: 0.5,
  },
  messageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
    width: '100%',
  },
  confirmMessage: {
    fontSize: 16,
    color: '#374151',
    marginLeft: 12,
    flex: 1,
    lineHeight: 22,
  },
  nameHighlight: {
    fontWeight: '700',
    color: '#8B5CF6',
    fontSize: 17,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    width: '100%',
  },
  warning: {
    fontSize: 14,
    color: '#DC2626',
    marginLeft: 10,
    fontWeight: '700',
    flex: 1,
    lineHeight: 20,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(107, 114, 128, 0.05)',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(107, 114, 128, 0.15)',
    width: '100%',
  },
  note: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 8,
    flex: 1,
    lineHeight: 18,
    fontStyle: 'italic',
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
    padding: 18,
    borderRadius: 12,
    gap: 10,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default ResidentDelete;