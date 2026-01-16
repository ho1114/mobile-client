import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';

const AnimatedButton: React.FC<{
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradientColors: readonly [string, string, ...string[]];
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
          <Ionicons name={icon} size={24} color="#fff" />
          <Text style={styles.buttonText}>{title}</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const ResidentRegistrationResult: React.FC = () => {
  const router = useRouter();
  const { userId, password, adminId } = useLocalSearchParams();

  return (
    <>
      <Header currentPageLink="resident_registration_result.tsx" />
      <Sidebar adminId={adminId as string} />

      <View style={styles.mainContainer}>
        <LinearGradient
          colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
          style={styles.gradientBackground}
        >
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />

          <View style={styles.content}>
            <View style={styles.successContainer}>
              <View style={styles.iconCircle}>
                <Ionicons name="checkmark-circle" size={80} color="#10B981" />
              </View>
              <Text style={styles.title}>住人登録完了</Text>
              <Text style={styles.subtitle}>アカウントの作成に成功しました</Text>
            </View>

            <View style={styles.resultCard}>
              <View style={styles.infoRow}>
                <View style={styles.labelContainer}>
                  <Ionicons name="person-outline" size={20} color="#8B5CF6" />
                  <Text style={styles.label}>ユーザーID</Text>
                </View>
                <Text style={styles.value}>{userId || "未設定"}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <View style={styles.labelContainer}>
                  <Ionicons name="key-outline" size={20} color="#8B5CF6" />
                  <Text style={styles.label}>パスワード</Text>
                </View>
                <Text style={styles.value}>{password || "未設定"}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <View style={styles.labelContainer}>
                  <Ionicons name="shield-checkmark-outline" size={20} color="#8B5CF6" />
                  <Text style={styles.label}>登録者</Text>
                </View>
                <Text style={styles.value}>{adminId || "未設定"}</Text>
              </View>
            </View>

            <View style={styles.noteCard}>
              <Ionicons name="information-circle" size={24} color="#8B5CF6" />
              <Text style={styles.noteText}>
                上記のユーザーIDとパスワードを住人に伝えてください。
              </Text>
            </View>

            <View style={styles.buttonContainer}>
              <AnimatedButton
                title="さらに住人を登録"
                icon="person-add"
                gradientColors={['#8B5CF6', '#A78BFA'] as const}
                onPress={() =>
                  router.push({
                    pathname: "/management/resident_management/resident_registration",
                    params: { adminId },
                  })
                }
              />

              <AnimatedButton
                title="管理画面に戻る"
                icon="home"
                gradientColors={['#6B7280', '#9CA3AF'] as const}
                onPress={() => router.push({ pathname: "/management", params: { adminId } })}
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
    padding: 40,
    justifyContent: 'center',
    zIndex: 1,
  },
  successContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 3,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    letterSpacing: 0.3,
  },
  resultCard: {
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
  infoRow: {
    paddingVertical: 16,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8B5CF6',
    marginLeft: 8,
  },
  value: {
    fontSize: 18,
    color: '#374151',
    fontWeight: '600',
    marginLeft: 28,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
  },
  noteCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  noteText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    marginLeft: 12,
    lineHeight: 20,
    fontWeight: '500',
  },
  buttonContainer: {
    gap: 16,
  },
  buttonWrapper: {
    marginBottom: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 12,
    gap: 12,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default ResidentRegistrationResult;