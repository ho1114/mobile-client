import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { getDatabase, push, ref, set } from "firebase/database";
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { app } from "./../../firebaseConfig";
import { getUserSession } from './../userSession';
import Header from './management_item/header';
import Sidebar from './management_item/sidebar';

/**
 * 異常検知送信確認画面
 * パス: app/management/anomaly_send_confirm.tsx
 */
const AnomalySendConfirm: React.FC = () => {
  const router = useRouter();
  const [adminId, setAdminId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [scaleAnim] = useState(new Animated.Value(0.9));
  const [fadeAnim] = useState(new Animated.Value(0));
  const db = getDatabase(app);
  const currentPage = 'anomaly_send_confirm.tsx';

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

  // 異常検知送信処理
  const handleConfirmSend = async () => {
    if (!adminId || isProcessing) return;

    setIsProcessing(true);

    try {
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      
      // 管理者のイベントに異常を記録
      const eventRef = ref(db, `admins/${adminId}/events/${today}`);
      const newEvent = push(eventRef);
      const eventId = newEvent.key;
      
      await set(newEvent, {
        timestamp: Date.now(),
        time: timeStr,
        status: '異常あり',
        resolved: false,
        eventId: eventId,
      });

      console.log("異常イベント記録完了:", eventId);

      // 全住人に通知を送信
      const notifRef = ref(db, "notifications");
      const newNotif = push(notifRef);
      await set(newNotif, {
        userId: "all",
        title: "異常を検知しました",
        message: `${timeStr}ごろにオートロックすり抜けを検知しました。`,
        timestamp: Date.now(),
        read: false,
        eventId: eventId,
        type: 'anomaly',
        resolved: false,
      });

      console.log("住人への通知送信完了");
      Alert.alert("検知完了", "異常を検知し、住人に通知しました。");

      // 成功後、お知らせ送信画面に戻る
      setTimeout(() => {
        router.back();
      }, 1000);
    } catch (error) {
      console.error("異常検知エラー:", error);
      Alert.alert("エラー", "異常検知の記録に失敗しました。");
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
      <Sidebar adminId={adminId || ''} />
      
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
              colors={['#FEE2E2', '#FCA5A5']}
              style={styles.iconBackground}
            >
              <View style={styles.iconPulse} />
              <Ionicons name="warning" size={80} color="#EF4444" />
            </LinearGradient>
          </View>

          {/* タイトル */}
          <Text style={styles.title}>異常検知を送信しますか？</Text>

          {/* 説明文 */}
          <View style={styles.descriptionBox}>
            <LinearGradient
              colors={['#FEE2E2', '#FEF2F2']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.descriptionGradient}
            >
              <View style={styles.descriptionContent}>
                <Ionicons name="information-circle" size={24} color="#EF4444" style={{ marginRight: 12 }} />
                <View style={styles.descriptionText}>
                  <Text style={styles.descriptionTitle}>送信について</Text>
                  <Text style={styles.descriptionMessage}>
                    この操作により、全住人に異常検知の通知が送信され、管理画面のタイムラインに記録されます。
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </View>

          {/* 送信内容 */}
          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <Ionicons name="people-outline" size={20} color="#6B7280" />
              <Text style={styles.infoLabel}>送信対象:</Text>
              <Text style={styles.infoValue}>全住人</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="mail-outline" size={20} color="#6B7280" />
              <Text style={styles.infoLabel}>通知内容:</Text>
              <Text style={styles.infoValue}>オートロックすり抜け検知</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={20} color="#6B7280" />
              <Text style={styles.infoLabel}>送信時刻:</Text>
              <Text style={styles.infoValue}>
                {new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          </View>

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

            {/* 送信ボタン */}
            <TouchableOpacity
              style={styles.confirmButtonWrapper}
              onPress={handleConfirmSend}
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
                    <Ionicons name="alert-circle" size={22} color="#fff" />
                    <Text style={styles.confirmButtonText}>送信する</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* 注意事項 */}
          <View style={styles.warningBox}>
            <Ionicons name="warning-outline" size={18} color="#EF4444" style={{ marginRight: 8 }} />
            <Text style={styles.warningText}>
              この操作により全住人に緊急通知が送信されます。慎重に確認してください。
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
    shadowColor: '#EF4444',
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
    backgroundColor: '#FEE2E2',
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
    color: '#991B1B',
    marginBottom: 6,
  },
  descriptionMessage: {
    fontSize: 14,
    color: '#7F1D1D',
    lineHeight: 22,
    fontWeight: '500',
  },
  infoBox: {
    width: '100%',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 8,
    marginRight: 12,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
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
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    width: '100%',
  },
  warningText: {
    fontSize: 13,
    color: '#991B1B',
    fontWeight: '600',
    flex: 1,
  },
});

export default AnomalySendConfirm;
