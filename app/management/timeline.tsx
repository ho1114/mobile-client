import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getDatabase, onValue, ref } from 'firebase/database';
import React, { useEffect, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';

// タイムラインのデータ型を定義 (TypeScript)
interface TimelineItem {
  time: string;
  status: string;
  isAnomaly?: boolean;  // 異常の場合に true
}

// Props の型定義
interface TimelineProps {
  adminId: string;
}

const Timeline: React.FC<TimelineProps> = ({ adminId }) => {
  const [timelineItems, setTimelineItems] = useState<TimelineItem[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  // 現在時刻を1分ごとに更新（3時間おきの表示判定用）
  useEffect(() => {
    const timerId = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // 1分ごと

    return () => clearInterval(timerId);
  }, []);

  // Firebaseからイベントデータを取得（リアルタイム監視）
  useEffect(() => {
    if (!adminId) return;

    const db = getDatabase();
    const today = new Date().toISOString().split('T')[0];  // 今日の日付 (YYYY-MM-DD)
    const eventsRef = ref(db, `admins/${adminId}/events/${today}`);

    // Realtime DB でイベントをリアルタイム監視（異常検知を即座に反映）
    const unsubscribe = onValue(eventsRef, (snapshot) => {
      const data = snapshot.val();
      generateTimeline(data);
    });

    // クリーンアップ
    return () => unsubscribe();
  }, [adminId, currentTime]);

  const generateTimeline = (eventsData: { [key: string]: { timestamp: number; time: string; status: string; resolved?: boolean } } | null) => {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const items: TimelineItem[] = [];

    // 異常イベントを配列に変換（timestamp でソート）- 解決済みも含める
    const anomalies: TimelineItem[] = [];
    if (eventsData) {
      Object.values(eventsData).forEach((event) => {
        // すべての異常を表示（解決済みも含む）
        if (event.status === '異常あり') {
          anomalies.push({
            time: event.time,  // 例: "12:38"
            status: event.resolved ? '異常を検知しました (解決済み)' : '異常を検知しました',
            isAnomaly: !event.resolved,  // 解決済みは通常表示
          });
        }
      });
      // timestamp でソート（昇順）
      anomalies.sort((a, b) => {
        const [aHour, aMin] = a.time.split(':').map(Number);
        const [bHour, bMin] = b.time.split(':').map(Number);
        return aHour * 60 + aMin - (bHour * 60 + bMin);
      });
    }

    console.log("タイムライン生成:", { anomaliesCount: anomalies.length, eventsData });

    // 0時から3時間ごとのスロットを生成（現在の時刻まで）
    for (let hour = 0; hour <= 21; hour += 3) {
      // 現在時刻より未来のスロットはスキップ
      if (hour > currentHour) continue;

      const slotTime = `${hour.toString().padStart(2, '0')}:00`;
      
      // 既に追加済みの異常イベント（このスロット内）
      const anomaliesInSlot = anomalies.filter((anomaly) => {
        const anomalyHour = parseInt(anomaly.time.split(':')[0]);
        return anomalyHour >= hour && anomalyHour < hour + 3;
      });

      // このスロット内の異常をすべて追加
      if (anomaliesInSlot.length > 0) {
        anomaliesInSlot.forEach((anomaly) => {
          const anomalyHour = parseInt(anomaly.time.split(':')[0]);
          const anomalyMinute = parseInt(anomaly.time.split(':')[1]);
          const anomalyTotalMinutes = anomalyHour * 60 + anomalyMinute;
          const currentTotalMinutes = currentHour * 60 + currentMinute;
          
          // 異常が現在時刻より前の場合のみ追加
          if (anomalyTotalMinutes <= currentTotalMinutes) {
            items.push(anomaly);
          }
        });
      } else {
        // スロットに異常がなければ「異常なし」を追加
        items.push({ time: slotTime, status: '異常なし' });
      }
    }

    console.log("タイムラインアイテム:", items);
    setTimelineItems(items);
  };

  // タイムラインアイテムのアニメーションコンポーネント
  const TimelineItemComponent: React.FC<{ item: TimelineItem; index: number }> = ({ item, index }) => {
    const [fadeAnim] = useState(new Animated.Value(0));
    const [slideAnim] = useState(new Animated.Value(-20));

    useEffect(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          delay: index * 100,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          delay: index * 100,
          useNativeDriver: true,
        }),
      ]).start();
    }, []);

    return (
      <Animated.View
        style={[
          styles.timelineItemContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        <View style={styles.timelineItem}>
          {/* 時間表示 */}
          <View style={styles.timeContainer}>
            <LinearGradient
              colors={item.isAnomaly ? ['#EF4444', '#DC2626'] : ['rgba(167, 139, 250, 0.25)', 'rgba(196, 181, 253, 0.15)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.timeChip}
            >
              <Ionicons 
                name="time-outline" 
                size={14} 
                color={item.isAnomaly ? '#fff' : '#7C3AED'} 
                style={{ marginRight: 6 }} 
              />
              <Text style={[styles.timelineTime, item.isAnomaly && styles.timelineTimeAnomaly]}>
                {item.time}
              </Text>
            </LinearGradient>
          </View>

          {/* ステータス表示 */}
          <View style={styles.statusContainer}>
            <View style={[styles.statusDot, item.isAnomaly && styles.statusDotAnomaly]} />
            <View style={styles.statusLine} />
          </View>

          {/* ステータスカード */}
          <View style={styles.statusCardContainer}>
            {item.isAnomaly ? (
              <LinearGradient
                colors={['#FEE2E2', '#FECACA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.statusCard, styles.anomalyCard]}
              >
                <View style={styles.statusCardContent}>
                  <Ionicons name="warning" size={20} color="#DC2626" style={{ marginRight: 8 }} />
                  <Text style={styles.anomalyText}>{item.status}</Text>
                </View>
              </LinearGradient>
            ) : (
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.95)', 'rgba(249, 250, 251, 0.95)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.statusCard}
              >
                <View style={styles.statusCardContent}>
                  <Ionicons name="checkmark-circle" size={20} color="#26c0cbff" style={{ marginRight: 8 }} />
                  <Text style={styles.normalText}>{item.status}</Text>
                </View>
              </LinearGradient>
            )}
          </View>
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={styles.timelineColumn}>
      <LinearGradient
        colors={['#F9FAFB', '#FFFFFF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.gradientBackground}
      >
        {/* ヘッダー */}
        <View style={styles.headerContainer}>
          <LinearGradient
            colors={['#7C3AED', '#8B5CF6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.headerGradient}
          >
            <Ionicons name="time" size={22} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.timelineTitle}>タイムライン</Text>
          </LinearGradient>
        </View>

        {/* タイムラインアイテム */}
        <ScrollView 
          style={styles.itemsContainer}
          contentContainerStyle={styles.itemsContentContainer}
          showsVerticalScrollIndicator={true}
        >
          {timelineItems.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={40} color="#CBD5E1" />
              <Text style={styles.emptyText}>データがありません</Text>
            </View>
          ) : (
            timelineItems.map((item, index) => (
              <TimelineItemComponent key={`${item.time}-${index}`} item={item} index={index} />
            ))
          )}
        </ScrollView>

        {/* フッター装飾 */}
        <View style={styles.footer}>
          <View style={styles.footerLine} />
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  timelineColumn: {
    width: '20%',
    backgroundColor: '#F9FAFB',
    borderRightWidth: 2,
    borderRightColor: 'rgba(167, 139, 250, 0.3)',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  gradientBackground: {
    flex: 1,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  headerContainer: {
    marginBottom: 24,
  },
  headerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  timelineTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  currentTimeContainer: {
    backgroundColor: 'rgba(167, 139, 250, 0.1)',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.2)',
  },
  currentTimeLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  currentTimeText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#7C3AED',
    letterSpacing: 1,
  },
  itemsContainer: {
    flex: 1,
  },
  itemsContentContainer: {
    paddingBottom: 20,
  },
  timelineItemContainer: {
    marginBottom: 20,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timeContainer: {
    width: 80,
    marginRight: 12,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.2)',
  },
  timelineTime: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7C3AED',
    letterSpacing: 0.3,
  },
  timelineTimeAnomaly: {
    color: '#fff',
  },
  statusContainer: {
    alignItems: 'center',
    marginRight: 12,
    paddingTop: 4,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#26c0cbff',
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#26c0cbff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  statusDotAnomaly: {
    backgroundColor: '#EF4444',
    shadowColor: '#EF4444',
  },
  statusLine: {
    width: 2,
    flex: 1,
    minHeight: 40,
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
    marginTop: 4,
  },
  statusCardContainer: {
    flex: 1,
  },
  statusCard: {
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.15)',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  anomalyCard: {
    borderColor: '#EF4444',
    shadowColor: '#EF4444',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  statusCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  normalText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  anomalyText: {
    fontSize: 13,
    color: '#DC2626',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 12,
    fontWeight: '600',
  },
  footer: {
    paddingTop: 16,
    alignItems: 'center',
  },
  footerLine: {
    width: '60%',
    height: 2,
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
    borderRadius: 1,
  },
});

export default Timeline;