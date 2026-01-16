import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Header from '../management_item/header';
import Sidebar from '../management_item/sidebar';

// アニメーション付きボタンコンポーネント
const AnimatedCard: React.FC<{
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradientColors: readonly [string, string, ...string[]];
  onPress: () => void;
}> = ({ title, description, icon, gradientColors, onPress }) => {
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
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          <View style={styles.cardHeader}>
            <View style={styles.iconContainer}>
              <Ionicons name={icon} size={32} color="#fff" />
            </View>
            <Text style={styles.cardTitle}>{title}</Text>
          </View>
          <Text style={styles.cardDescription}>{description}</Text>
          <View style={styles.arrowContainer}>
            <Ionicons name="arrow-forward-circle" size={24} color="rgba(255, 255, 255, 0.8)" />
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const MaScreen: React.FC = () => {
  const router = useRouter();
  const { adminId } = useLocalSearchParams();

  return (
    <>
      <Header currentPageLink="ma_screen.tsx" />
      <Sidebar adminId={adminId as string} />

      <View style={styles.mainContainer}>
        <LinearGradient
          colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
          style={styles.gradientBackground}
        >
          {/* 装飾的な円 */}
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />

          <View style={styles.content}>
            <View style={styles.titleContainer}>
              <Ionicons name="people-circle" size={48} color="#8B5CF6" />
              <Text style={styles.pageTitle}>住人管理</Text>
              <Text style={styles.pageSubtitle}>住人アカウントの管理を行います</Text>
            </View>

            <View style={styles.cardsContainer}>
              <AnimatedCard
                title="住人新規登録"
                description="住人が新しく来た時に使用します。住人の個人アカウントを作成し、作成後に該当の住人にアカウントを譲渡します。"
                icon="person-add"
                gradientColors={['#8B5CF6', '#A78BFA', '#C4B5FD'] as const}
                onPress={() =>
                  router.push({
                    pathname: '/management/resident_management/resident_registration',
                    params: { adminId: String(adminId) },
                  })
                }
              />

              <AnimatedCard
                title="住人一覧"
                description="登録されている住人の一覧が閲覧できます。一覧から住人の情報更新・削除ができます。"
                icon="list"
                gradientColors={['#7C3AED', '#8B5CF6', '#A78BFA'] as const}
                onPress={() =>
                  router.push({
                    pathname: '/management/resident_management/resident_list',
                    params: { adminId: String(adminId) },
                  })
                }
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
    zIndex: 1,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#4B5563',
    marginTop: 12,
    letterSpacing: 0.5,
  },
  pageSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 8,
    letterSpacing: 0.3,
  },
  cardsContainer: {
    flex: 1,
    gap: 24,
  },
  cardWrapper: {
    marginBottom: 20,
  },
  card: {
    borderRadius: 20,
    padding: 28,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    position: 'relative',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  cardDescription: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 24,
    letterSpacing: 0.3,
  },
  arrowContainer: {
    position: 'absolute',
    bottom: 20,
    right: 20,
  },
});

export default MaScreen;