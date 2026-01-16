import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Animated, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface SidebarProps {
  adminId?: string;
  unreadApplies?: number;
  unreadContacts?: number;
}

type NavLink =
  | '/management'
  | '/management/kansi'
  | '/management/manager_lost_item/manager_lostitem_list'
  | '/management/apply/apply_request_confirm'
  | '/management/resident_management/ma_screen'
  | '/management/resident_management/resident_list'
  | '/management/resident_management/resident_registration'
  | '/management/resident_management/resident_registration_result'
  | '/management/notifications/send'
  | '/management/contact/contact_list';

interface NavItem {
  label: string;
  link: NavLink;
  icon: keyof typeof Ionicons.glyphMap | keyof typeof MaterialCommunityIcons.glyphMap;
  iconLibrary: 'ionicons' | 'material';
  badgeKey?: 'apply' | 'contact';
}

const navItems: NavItem[] = [
  { label: 'ホーム', link: '/management', icon: 'home', iconLibrary: 'ionicons' },
  { label: '監視', link: '/management/kansi', icon: 'videocam', iconLibrary: 'ionicons' },
  { label: '落とし物管理', link: '/management/manager_lost_item/manager_lostitem_list', icon: 'search', iconLibrary: 'ionicons' },
  { label: '申請確認', link: '/management/apply/apply_request_confirm', icon: 'document-text', iconLibrary: 'ionicons', badgeKey: 'apply' },
  { label: '住人管理', link: '/management/resident_management/ma_screen', icon: 'people', iconLibrary: 'ionicons' },
  { label: 'お知らせ送信', link: '/management/notifications/send', icon: 'notifications', iconLibrary: 'ionicons' },
  { label: 'お問い合わせ', link: '/management/contact/contact_list', icon: 'chatbubbles', iconLibrary: 'ionicons', badgeKey: 'contact' },
];

const formatTime = (date: Date): string => {
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
};

// アニメーション付きボタンコンポーネント
const AnimatedButton: React.FC<{
  item: NavItem;
  onPress: () => void;
  badgeCount?: number;
}> = ({ item, onPress, badgeCount }) => {
  const scaleAnim = new Animated.Value(1);
  const [pulseAnim] = useState(new Animated.Value(1));

  // バッジがある場合のパルスアニメーション
  useEffect(() => {
    if (badgeCount && badgeCount > 0) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [badgeCount]);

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
    <Animated.View style={[styles.navButtonWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={styles.navButton}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.25)', 'rgba(255, 255, 255, 0.15)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.navButtonGradient}
        >
          <View style={styles.iconContainer}>
            {item.iconLibrary === 'ionicons' ? (
              <Ionicons name={item.icon as any} size={20} color="#fff" />
            ) : (
              <MaterialCommunityIcons name={item.icon as any} size={20} color="#fff" />
            )}
          </View>
          <Text style={styles.navButtonText}>{item.label}</Text>
          {/* バッジ表示 */}
          {badgeCount !== undefined && badgeCount > 0 && (
            <Animated.View
              style={[
                styles.navBadge,
                {
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            >
              <Text style={styles.navBadgeText}>{badgeCount > 99 ? '99+' : badgeCount}</Text>
            </Animated.View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const Sidebar: React.FC<SidebarProps> = ({ adminId, unreadApplies = 0, unreadContacts = 0 }) => {
  const router = useRouter();
  const [currentTime, setCurrentTime] = useState(formatTime(new Date()));

  useEffect(() => {
    const timerId = setInterval(() => {
      setCurrentTime(formatTime(new Date()));
    }, 1000);

    return () => clearInterval(timerId);
  }, []);

  const handleNavigation = (link: NavLink) => {
    try {
      if (
        link === '/management/resident_management/ma_screen' ||
        link === '/management/resident_management/resident_registration' ||
        link === '/management/resident_management/resident_list' ||
        link === '/management/resident_management/resident_registration_result'
      ) {
        router.push({
          pathname: link,
          params: { adminId: String(adminId) },
        });
      } else {
        router.push(link as any);
      }
    } catch (error: any) {
      console.error('ナビゲーションエラー:', {
        link,
        adminId,
        message: error.message,
        stack: error.stack,
      });
      Alert.alert('エラー', `ページ遷移に失敗しました: ${error.message || '不明なエラー'}`);
    }
  };

  // バッジ数を取得
  const getBadgeCount = (badgeKey?: 'apply' | 'contact'): number => {
    if (badgeKey === 'apply') return unreadApplies;
    if (badgeKey === 'contact') return unreadContacts;
    return 0;
  };

  return (
    <View style={styles.sidebar}>
      <LinearGradient
        colors={['#7C3AED', '#8B5CF6', '#A78BFA', '#C4B5FD']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.gradientBackground}
      >
        {/* 装飾的な円形グラデーション */}
        <View style={styles.decorativeCircle1} />
        <View style={styles.decorativeCircle2} />
        <View style={styles.decorativeCircle3} />

        {/* ヘッダーセクション */}
        <View style={styles.headerContainer}>
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Ionicons name="shield-checkmark" size={28} color="#fff" />
            </View>
          </View>
          <Text style={styles.secureText}>SECURE</Text>
          <Text style={styles.secureTitle}>管理システム</Text>
        </View>

        {/* 時計セクション */}
        <View style={styles.timeContainer}>
          <LinearGradient
            colors={['rgba(255, 255, 255, 0.25)', 'rgba(255, 255, 255, 0.15)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.timeCard}
          >
            <Ionicons name="time-outline" size={18} color="#fff" style={styles.timeIcon} />
            <Text style={styles.time}>{currentTime}</Text>
          </LinearGradient>
        </View>

        {/* ナビゲーションボタン - スクロール可能 */}
        <ScrollView 
          style={styles.navScrollView}
          contentContainerStyle={styles.navContainer}
          showsVerticalScrollIndicator={false}
        >
          {navItems.map((item, index) => (
            <AnimatedButton
              key={index}
              item={item}
              onPress={() => handleNavigation(item.link)}
              badgeCount={getBadgeCount(item.badgeKey)}
            />
          ))}
        </ScrollView>

        {/* フッター装飾 */}
        <View style={styles.footer}>
          <View style={styles.footerDot} />
          <View style={[styles.footerDot, { opacity: 0.6 }]} />
          <View style={[styles.footerDot, { opacity: 0.3 }]} />
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 240,
    height: '100%',
    zIndex: 100,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  gradientBackground: {
    flex: 1,
    paddingVertical: 20,
    paddingHorizontal: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: 100,
    left: -60,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  decorativeCircle3: {
    position: 'absolute',
    top: '50%',
    right: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 16,
    zIndex: 1,
  },
  logoContainer: {
    marginBottom: 10,
  },
  logoCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  secureText: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    letterSpacing: 3,
    marginBottom: 3,
  },
  secureTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 1,
  },
  timeContainer: {
    marginBottom: 16,
    zIndex: 1,
  },
  timeCard: {
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  timeIcon: {
    marginBottom: 6,
  },
  time: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 2,
  },
  navScrollView: {
    flex: 1,
    zIndex: 1,
  },
  navContainer: {
    paddingBottom: 10,
  },
  navButtonWrapper: {
    marginBottom: 8,
  },
  navButton: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  navButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    position: 'relative',
  },
  iconContainer: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  navButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    letterSpacing: 0.3,
    flex: 1,
  },
  navBadge: {
    backgroundColor: '#2cb9ecff',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#2cb9ecff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
  navBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
    zIndex: 1,
  },
  footerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
  },
});

export default Sidebar;