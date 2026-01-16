import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getDatabase, onValue, ref } from "firebase/database";
import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { app } from "../../firebaseConfig";
import { getUserSession } from '../userSession';
import Header from './management_item/header';
import Sidebar from './management_item/sidebar';
import Timeline from './timeline';

/**
 * SidebarとHeaderとコンテンツを結合した最終レイアウトコンポーネント
 */
const TimelineComponent: React.FC = () => {
  const router = useRouter();
  const { adminId: paramAdminId } = useLocalSearchParams();
  const [adminId, setAdminId] = useState<string | null>(null);
  const [hasAnomaly, setHasAnomaly] = useState(false);
  const [currentAnomalyId, setCurrentAnomalyId] = useState<string | null>(null);
  const [anomalyTime, setAnomalyTime] = useState<string>("");
  const [unreadApplies, setUnreadApplies] = useState(0);
  const [unreadContacts, setUnreadContacts] = useState(0);
  const db = getDatabase(app);
  const currentPage = 'index.tsx';

  useEffect(() => {
    const checkSession = async () => {
      const session = await getUserSession();
      if (session?.userId && session.role === 'admin') {
        setAdminId(session.userId);
      } else {
        setAdminId(null);
      }
    };
    checkSession();
    if (paramAdminId && !adminId) {
      setAdminId(paramAdminId as string);
    }
  }, [paramAdminId]);

  // 未読申請数の監視
  useEffect(() => {
    if (!adminId) return;
    const applyRef = ref(db, "apply_requests");
    onValue(applyRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const unreadCount = Object.values(data).filter((req: any) => req.status === "pending" && !req.read).length;
        setUnreadApplies(unreadCount);
      } else {
        setUnreadApplies(0);
      }
    });
  }, [db, adminId]);

  // 未読問い合わせ数の監視
  useEffect(() => {
    if (!adminId) return;
    const contactRef = ref(db, "contacts");
    onValue(contactRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const unreadCount = Object.values(data).filter((c: any) => c.status === "unread").length;
        setUnreadContacts(unreadCount);
      } else {
        setUnreadContacts(0);
      }
    });
  }, [db, adminId]);

  // 異常検知の監視
  useEffect(() => {
    if (!adminId) return;
    const today = new Date().toISOString().split('T')[0];
    const eventsRef = ref(db, `admins/${adminId}/events/${today}`);
    
    onValue(eventsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const unresolvedEvents = Object.entries(data).filter(
          ([key, event]: [string, any]) => event.status === '異常あり' && event.resolved === false
        );
        
        if (unresolvedEvents.length > 0) {
          const [eventId, eventData] = unresolvedEvents[0] as [string, any];
          setHasAnomaly(true);
          setCurrentAnomalyId(eventId);
          setAnomalyTime(eventData.time || "");
        } else {
          setHasAnomaly(false);
          setCurrentAnomalyId(null);
          setAnomalyTime("");
        }
      } else {
        setHasAnomaly(false);
        setCurrentAnomalyId(null);
        setAnomalyTime("");
      }
    });
  }, [db, adminId]);

  // 異常検知解除確認画面へ遷移
  const handleNavigateToResolveConfirm = () => {
    router.push('/management/anomaly_resolve_confirm');
  };

  // 通知カードコンポーネント
  const NotificationCard: React.FC<{
    type: 'apply' | 'contact';
    count: number;
    onPress: () => void;
  }> = ({ type, count, onPress }) => {
    const [scaleAnim] = useState(new Animated.Value(0.95));
    const [fadeAnim] = useState(new Animated.Value(0));

    useEffect(() => {
      if (count > 0) {
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 4,
            tension: 40,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
        ]).start();
      }
    }, [count]);

    const isApply = type === 'apply';
    const colors: [string, string] = isApply ? ['#6366F1', '#2cb9ecff'] : ['#2cb9ecff', '#8cec2cff'];
    const icon = isApply ? 'document-text' : 'mail-unread';
    const title = isApply ? '新しい申請' : '新しいお問い合わせ';
    const message = isApply ? '住人から受け取り申請が届いています' : '住人からお問い合わせが届いています';

    return (
      <Animated.View
        style={[
          styles.notificationCardWrapper,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={onPress}
          style={styles.notificationCardTouchable}
        >
          <LinearGradient
            colors={colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.notificationCard}
          >
            <View style={[styles.decorativeBg, { opacity: 0.15 }]} />
            <View style={[styles.decorativeBg2, { opacity: 0.1 }]} />

            <View style={styles.notificationContent}>
              <View style={styles.iconSection}>
                <View style={styles.iconCircle}>
                  <Ionicons name={icon} size={32} color="#fff" />
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{count}</Text>
                </View>
              </View>

              <View style={styles.textSection}>
                <View style={styles.titleRow}>
                  <Ionicons name="notifications" size={18} color="#fff" style={{ marginRight: 6 }} />
                  <Text style={styles.notificationTitle}>{title}</Text>
                </View>
                <Text style={styles.notificationMessage}>{message}</Text>
                <View style={styles.actionRow}>
                  <Text style={styles.actionText}>確認する</Text>
                  <Ionicons name="arrow-forward" size={16} color="#fff" />
                </View>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // 異常通知カード
  const AnomalyNotificationCard: React.FC = () => {
    const [fadeAnim] = useState(new Animated.Value(0));
    const [scaleAnim] = useState(new Animated.Value(0.9));

    useEffect(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    }, []);

    return (
      <Animated.View
        style={[
          styles.anomalyCard,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          }
        ]}
      >
        <LinearGradient
            colors={['#EF4444', '#DC2626']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.anomalyGradient}
          >
            <View style={styles.anomalyContent}>
              <View style={styles.iconSection}>
                <View style={styles.iconCircle}>
                  <Ionicons name="warning" size={32} color="#fff" />
                </View>
              </View>

              <View style={styles.textSection}>
                <View style={styles.titleRow}>
                  <Ionicons name="alert-circle" size={18} color="#fff" style={{ marginRight: 6 }} />
                  <Text style={styles.notificationTitle}>異常を検知しました</Text>
                </View>
                <Text style={styles.notificationMessage}>
                  {anomalyTime}ごろにオートロックすり抜けを検知しました
                </Text>
              </View>
            </View>
          </LinearGradient>
      </Animated.View>
    );
  };

  return (
    <>
      <Header currentPageLink={currentPage} />
      <Sidebar 
        adminId={adminId || ''} 
        unreadApplies={unreadApplies}
        unreadContacts={unreadContacts}
      />
      
      <View style={styles.mainLayoutContainer}>
        <Timeline adminId={adminId || ''} />
        <View style={styles.mainContent}>
          <View style={styles.headerRow}>
            <View style={styles.leftSection}>
              <LinearGradient
                colors={hasAnomaly ? ['#EF4444', '#DC2626'] : ['#A78BFA', '#C4B5FD']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.bubble}
              >
                <Ionicons 
                  name={hasAnomaly ? "warning" : "checkmark-circle"} 
                  size={20} 
                  color="#fff" 
                  style={{ marginRight: 8 }} 
                />
                <Text style={styles.bubbleText}>
                  {hasAnomaly ? '異常を検知しました' : '現在異常はありません'}
                </Text>
              </LinearGradient>
              
              {/* 解除ボタン - 確認画面へ遷移 */}
              <TouchableOpacity
                style={styles.manualResolveButtonContainer}
                onPress={handleNavigateToResolveConfirm}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#EF4444', '#DC2626']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 0}}
                  style={styles.manualResolveButton}
                >
                  <Ionicons name="close-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.manualResolveButtonText}>異常検知を解除する</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
            
            <View style={styles.userInfo}>
              <LinearGradient
                colors={['#8B5CF6', '#A78BFA']}
                style={styles.userIcon}
              >
                <Ionicons name="person" size={20} color="#fff" />
              </LinearGradient>
              <Text style={styles.userName}>
                {adminId ? `管理者: ${adminId}` : '管理者 未ログイン'}
              </Text>
            </View>
          </View>

          <View style={styles.notificationSection}>
            {hasAnomaly && <AnomalyNotificationCard />}
            {unreadApplies > 0 && (
              <NotificationCard
                type="apply"
                count={unreadApplies}
                onPress={() => router.push('/management/apply/apply_request_confirm')}
              />
            )}
            {unreadContacts > 0 && (
              <NotificationCard
                type="contact"
                count={unreadContacts}
                onPress={() => router.push('/management/contact/contact_list')}
              />
            )}
          </View>
        </View>
      </View>
    </>
  );
};

const SIDEBAR_WIDTH = 240;
const HEADER_HEIGHT = 60;

const styles = StyleSheet.create({
  mainLayoutContainer: {
    position: 'absolute',
    top: HEADER_HEIGHT,
    left: SIDEBAR_WIDTH,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
  },
  mainContent: {
    width: '80%',
    padding: 24,
    backgroundColor: '#F9FAFB',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 18,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  bubbleText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  manualResolveButtonContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  manualResolveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 8,
  },
  manualResolveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4B5563',
    letterSpacing: 0.3,
  },
  notificationSection: {
    gap: 16,
  },
  notificationCardWrapper: {
    marginBottom: 0,
  },
  notificationCardTouchable: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  notificationCard: {
    borderRadius: 20,
    padding: 20,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  anomalyCard: {
    shadowColor: '#EF4444',
  },
  anomalyGradient: {
    borderRadius: 20,
    padding: 20,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  anomalyContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  decorativeBg: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#fff',
  },
  decorativeBg2: {
    position: 'absolute',
    bottom: -30,
    left: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#fff',
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1,
  },
  iconSection: {
    position: 'relative',
    marginRight: 20,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#fff',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  badgeText: {
    color: '#2cb9ecff',
    fontSize: 12,
    fontWeight: '800',
  },
  textSection: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  notificationTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  notificationMessage: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 12,
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    marginRight: 6,
    letterSpacing: 0.5,
  },
});

export default TimelineComponent;