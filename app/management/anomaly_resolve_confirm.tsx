import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { get, getDatabase, onValue, ref, update } from "firebase/database";
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { app } from "./../../firebaseConfig";
import { getUserSession } from './../userSession';
import Header from './management_item/header';
import Sidebar from './management_item/sidebar';

/**
 * 異常通知解除確認画面
 * パス: app/management/anomaly_resolve_confirm.tsx
 */
const AnomalyResolveConfirm: React.FC = () => {
  const router = useRouter();
  const [adminId, setAdminId] = useState<string | null>(null);
  const [hasAnomaly, setHasAnomaly] = useState(false);
  const [anomalyTime, setAnomalyTime] = useState<string>("");
  const [anomalyCount, setAnomalyCount] = useState<number>(0);
  const [unreadApplies, setUnreadApplies] = useState(0);
  const [unreadContacts, setUnreadContacts] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [scaleAnim] = useState(new Animated.Value(0.9));
  const [fadeAnim] = useState(new Animated.Value(0));
  const db = getDatabase(app);
  const currentPage = 'anomaly_resolve_confirm.tsx';

  useEffect(() => {
    const checkSession = async () => {
      const session = await getUserSession();
      if (session?.userId && session.role === 'admin') {
        setAdminId(session.userId);
      } else {
        router.replace('/management');
      }
    };
    checkSession();
  }, []);

  // アニメーション開始
  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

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
          setAnomalyTime(eventData.time || "");
          setAnomalyCount(unresolvedEvents.length);
        } else {
          setHasAnomaly(false);
          setAnomalyTime("");
          setAnomalyCount(0);
        }
      } else {
        setHasAnomaly(false);
        setAnomalyTime("");
        setAnomalyCount(0);
      }
    });
  }, [db, adminId]);

  // 異常通知解除処理
  const handleConfirmResolve = async () => {
    if (!adminId || isProcessing) return;

    // 異常がない場合は警告を表示
    if (!hasAnomaly) {
      Alert.alert("エラー", "現在、検知されている異常はありません。");
      return;
    }

    setIsProcessing(true);

    try {
      const today = new Date().toISOString().split('T')[0];
      const eventsRef = ref(db, `admins/${adminId}/events/${today}`);
      
      // 全ての未解決イベントを取得して解決済みに更新
      const snapshot = await get(eventsRef);
      if (snapshot.exists()) {
        const data = snapshot.val();
        const updates: any = {};
        const resolvedEventIds: string[] = [];
        
        Object.entries(data).forEach(([eventId, eventData]: [string, any]) => {
          if (eventData.status === '異常あり' && eventData.resolved === false) {
            updates[`${eventId}/resolved`] = true;
            updates[`${eventId}/resolvedAt`] = Date.now();
            resolvedEventIds.push(eventId);
          }
        });
        
        if (Object.keys(updates).length > 0) {
          await update(eventsRef, updates);
          console.log("イベント解決完了:", resolvedEventIds);
        }

        // 住人側の通知も更新（resolved: true に設定）
        const notifRef = ref(db, "notifications");
        const notifSnapshot = await get(notifRef);
        if (notifSnapshot.exists()) {
          const notifData = notifSnapshot.val();
          const notifUpdates: any = {};
          
          Object.entries(notifData).forEach(([notifId, notif]: [string, any]) => {
            if (notif.type === 'anomaly' && notif.resolved === false && resolvedEventIds.includes(notif.eventId)) {
              notifUpdates[`${notifId}/resolved`] = true;
              notifUpdates[`${notifId}/resolvedAt`] = Date.now();
            }
          });
          
          if (Object.keys(notifUpdates).length > 0) {
            await update(notifRef, notifUpdates);
            console.log("住人側通知更新完了");
          }
        }
      }

      // 住人に解決通知を送信
      const { push, set } = await import("firebase/database");
      const notifRef = ref(db, "notifications");
      const newNotif = push(notifRef);
      await set(newNotif, {
        userId: "all",
        title: "異常が解決されました",
        message: "検知された異常は解決致しました。",
        timestamp: Date.now(),
        read: false,
        type: 'resolved',
      });

      console.log("解決通知送信完了");
      Alert.alert("解除完了", "異常を解除し、住人に通知しました。");

      // 成功後、管理画面に戻る
      setTimeout(() => {
        router.replace('/management');
      }, 1000);
    } catch (error) {
      console.error("異常解除エラー:", error);
      Alert.alert("エラー", "異常解除処理中に問題が発生しました。");
      setIsProcessing(false);
    }
  };

  // キャンセルして戻る
  const handleCancel = () => {
    router.back();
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
        <Animated.View
          style={[
            styles.confirmContainer,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* 警告アイコン */}
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={['#FEF3C7', '#FDE68A']}
              style={styles.iconBackground}
            >
              <View style={styles.iconPulse} />
              <Ionicons name="alert-circle" size={80} color="#F59E0B" />
            </LinearGradient>
          </View>

          {/* タイトル */}
          <Text style={styles.title}>異常通知を解除しますか？</Text>

          {/* 説明文 */}
          <View style={styles.descriptionBox}>
            <LinearGradient
              colors={['#FEF3C7', '#FEFCE8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.descriptionGradient}
            >
              <View style={styles.descriptionContent}>
                <Ionicons name="information-circle" size={24} color="#F59E0B" style={{ marginRight: 12 }} />
                <View style={styles.descriptionText}>
                  <Text style={styles.descriptionTitle}>解除について</Text>
                  <Text style={styles.descriptionMessage}>
                    この操作により、現在検知されている異常通知が解除され、住人へ解決通知が送信されます。
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </View>

          {/* 異常情報 */}
          {hasAnomaly ? (
            <View style={styles.anomalyInfoBox}>
              <View style={styles.anomalyInfoRow}>
                <Ionicons name="time-outline" size={20} color="#6B7280" />
                <Text style={styles.anomalyInfoLabel}>検知時刻:</Text>
                <Text style={styles.anomalyInfoValue}>{anomalyTime}</Text>
              </View>
              <View style={styles.anomalyInfoRow}>
                <Ionicons name="alert-circle-outline" size={20} color="#6B7280" />
                <Text style={styles.anomalyInfoLabel}>未解決件数:</Text>
                <Text style={styles.anomalyInfoValue}>{anomalyCount}件</Text>
              </View>
            </View>
          ) : (
            <View style={styles.noAnomalyInfoBox}>
              <Ionicons name="checkmark-circle" size={24} color="#15c1d7ff" style={{ marginRight: 12 }} />
              <Text style={styles.noAnomalyText}>現在、検知されている異常はありません</Text>
            </View>
          )}

          {/* ボタンエリア */}
          <View style={styles.buttonContainer}>
            {/* キャンセルボタン */}
            <TouchableOpacity
              style={styles.cancelButtonWrapper}
              onPress={handleCancel}
              activeOpacity={0.8}
              disabled={isProcessing}
            >
              <LinearGradient
                colors={['#E5E7EB', '#D1D5DB']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.cancelButton}
              >
                <Ionicons name="close-circle-outline" size={22} color="#4B5563" />
                <Text style={styles.cancelButtonText}>キャンセル</Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* 解除ボタン - 常に押せるように変更 */}
            <TouchableOpacity
              style={styles.confirmButtonWrapper}
              onPress={handleConfirmResolve}
              activeOpacity={0.8}
              disabled={isProcessing}
            >
              <LinearGradient
                colors={['#EF4444', '#DC2626']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.confirmButton}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={22} color="#fff" />
                    <Text style={styles.confirmButtonText}>解除する</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* 注意事項 */}
          <View style={styles.warningBox}>
            <Ionicons name="warning-outline" size={18} color="#F59E0B" style={{ marginRight: 8 }} />
            <Text style={styles.warningText}>
              この操作は取り消せません。慎重に確認してください。
            </Text>
          </View>
        </Animated.View>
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
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  confirmContainer: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 48,
    maxWidth: 600,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 30,
    elevation: 10,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 32,
    position: 'relative',
  },
  iconBackground: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  iconPulse: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#FEF3C7',
    opacity: 0.3,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 24,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  descriptionBox: {
    width: '100%',
    marginBottom: 32,
    borderRadius: 16,
    overflow: 'hidden',
  },
  descriptionGradient: {
    padding: 20,
  },
  descriptionContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  descriptionText: {
    flex: 1,
  },
  descriptionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 6,
  },
  descriptionMessage: {
    fontSize: 14,
    color: '#78350F',
    lineHeight: 22,
    fontWeight: '500',
  },
  anomalyInfoBox: {
    width: '100%',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  anomalyInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  anomalyInfoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 8,
    marginRight: 12,
  },
  anomalyInfoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  noAnomalyInfoBox: {
    width: '100%',
    backgroundColor: '#ecfdfdff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#a7eef3ff',
    flexDirection: 'row',
    alignItems: 'center',
  },
  noAnomalyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#064a5fff',
    flex: 1,
  },
  buttonContainer: {
    flexDirection: 'row',
    width: '100%',
    gap: 16,
    marginBottom: 24,
  },
  cancelButtonWrapper: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  cancelButtonText: {
    color: '#4B5563',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  confirmButtonWrapper: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
    width: '100%',
  },
  warningText: {
    fontSize: 13,
    color: '#92400E',
    fontWeight: '600',
    flex: 1,
  },
});

export default AnomalyResolveConfirm;