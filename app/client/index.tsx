import { Ionicons } from "@expo/vector-icons";
import CryptoJS from 'crypto-js';
import format from 'date-fns/format';
import { Stack, useRouter } from "expo-router";
import { get, getDatabase, onValue, ref } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
    Alert,
    Animated,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import QRCode from 'react-native-qrcode-svg';
import { app } from "../../firebaseConfig";
import PersonalQRCodeDisplay from "../components/PersonalQRCodeDisplay";
import { clearUserSession, getUserSession } from "../userSession";
import Header from "./resident_item/header";
 
type ListMenuButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  onPress: () => void;
  isContact?: boolean;
  badgeCount?: number;
};
 
type ReturnLog = {
  type: string;
  people: number;
  name?: string;  // ← 追加: 印刷用QRの名前
  date: string;
  time: string;
  timestamp: number;
};
 
const ListMenuButton: React.FC<ListMenuButtonProps> = ({ icon, text, onPress, isContact = false, badgeCount }) => {
  const [scaleAnim] = useState(new Animated.Value(1));
  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };
  return (
    <TouchableOpacity
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <Animated.View style={[styles.menuButton, { transform: [{ scale: scaleAnim }] }]}>
        <View style={[styles.iconCircle, isContact && styles.iconCircleContact]}>
          <Ionicons name={icon} size={24} color="#FFFFFF" />
          {typeof badgeCount === 'number' && badgeCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badgeCount > 99 ? '99+' : badgeCount}</Text>
            </View>
          )}
        </View>
        <Text style={styles.buttonText}>{text}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
};
 
export default function IndexScreen() {
  const router = useRouter();
  const db = getDatabase(app);
  const [userName, setUserName] = useState<string>("ゲスト");
  const [userId, setUserId] = useState<string>("");
  const [adminId, setAdminId] = useState<string>(""); // 新規追加
  const [hasAnomaly, setHasAnomaly] = useState(false); // 新規追加
  const [currentTime, setCurrentTime] = useState<string>("");
  const [returnLogs, setReturnLogs] = useState<ReturnLog[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const gradientAnim = useState(new Animated.Value(0))[0];
  const [notificationBannerAnim] = useState(new Animated.Value(-100));
 
  // QR切り替え関連の状態
  const [isMultipleMode, setIsMultipleMode] = useState(false);
  const [numberOfPeople, setNumberOfPeople] = useState('');
  const [qrCodeValueMultiple, setQrCodeValueMultiple] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
 
  // ユーザー情報取得
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const session = await getUserSession();
        if (!session || !session.userId || !session.role) {
          setUserName("ゲスト");
          return;
        }
        const { userId: uid, role } = session;
        setUserId(uid);
       
        const userRef = ref(db, `users/${role}/${uid}`);
        const snapshot = await get(userRef);
        if (snapshot.exists()) {
          const data = snapshot.val();
          setUserName(data.name || "ゲスト");

          // 管理者IDを取得 (新規追加)
  const adminsSnapshot = await get(ref(db, 'admins'));
  if (adminsSnapshot.exists()) {
    const adminsData = adminsSnapshot.val();
    const firstAdminId = Object.keys(adminsData)[0];
    setAdminId(firstAdminId);
  }
        } else {
          setUserName("ゲスト");
        }
      } catch (error) {
        console.error("ユーザー情報取得エラー:", error);
        setUserName("ゲスト");
      }
    };
    fetchUserData();
  }, [db]);
 
  // 未読通知の監視
  useEffect(() => {
    if (!userId) return;
 
    const notifRef = ref(db, "notifications");
    const unsubscribe = onValue(notifRef, (snap) => {
      const data = snap.val() || {};
      const list = Object.entries(data)
        .map(([id, val]: [string, any]) => ({ id, ...val }))
        .filter((n: any) => (n.userId === userId || n.userId === "all") && !n.read);
     
      const count = list.length;
      setUnreadCount(count);
 
      // 未読通知がある場合、バナーをアニメーション表示
      if (count > 0) {
        Animated.spring(notificationBannerAnim, {
          toValue: 0,
          tension: 100,
          friction: 10,
          useNativeDriver: true,
        }).start();
      } else {
        Animated.timing(notificationBannerAnim, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }
    });
 
    return () => unsubscribe();
  }, [userId, db]);

  // 異常検知の監視 (新規追加)
useEffect(() => {
  if (!adminId) return;
  
  const today = new Date().toISOString().split('T')[0];
  const eventsRef = ref(db, `admins/${adminId}/events/${today}`);
  
  const unsubscribe = onValue(eventsRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      const hasUnresolved = Object.values(data).some(
        (event: any) => event.status === '異常あり' && event.resolved === false
      );
      setHasAnomaly(hasUnresolved);
    } else {
      setHasAnomaly(false);
    }
  });
  
  return () => unsubscribe();
}, [adminId, db]);
 
  // リアルタイム帰宅ログ取得
  useEffect(() => {
    if (!userId) return;
 
    const returnLogsRef = ref(db, `return_logs/${userId}`);
    const unsubscribe = onValue(returnLogsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const logs: ReturnLog[] = Object.values(data);
        logs.sort((a, b) => b.timestamp - a.timestamp);
        const today = format(new Date(), 'yyyy-MM-dd');
        const todayLogs = logs.filter(log => log.date === today);
        setReturnLogs(todayLogs);
      } else {
        setReturnLogs([]);
      }
    });
 
    return () => unsubscribe();
  }, [userId, db]);
 
  // リアルタイム現在時刻
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, "0");
      const minutes = String(now.getMinutes()).padStart(2, "0");
      setCurrentTime(`${hours}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);
 
  // グラデーションアニメーション
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(gradientAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: false,
        }),
        Animated.timing(gradientAnim, {
          toValue: 0,
          duration: 3000,
          useNativeDriver: false,
        }),
      ])
    ).start();
  }, []);
 
  const handleLogout = () => {
    clearUserSession();
    Alert.alert("ログアウト", "セッションを終了しました。");
    router.replace("/");
  };
 
  const generateMultiplePeopleQRCode = () => {
    if (!numberOfPeople || parseInt(numberOfPeople) <= 0) {
      Alert.alert('エラー', '有効な人数を入力してください。');
      return;
    }
    if (/[^0-9]/.test(numberOfPeople)) {
      setErrorMessage('半角数字で入力してください');
      return;
    }
    if (!userId) {
      Alert.alert('エラー', 'ユーザーIDが取得できません。');
      return;
    }
   
    const data = {
      type: 'multiple',
      people: parseInt(numberOfPeople),
      userId: userId
    };
    const dataString = JSON.stringify(data);
    const signature = CryptoJS.HmacSHA256(dataString, "my-super-secret-key-that-should-be-very-long-and-random").toString();
    const signedData = { payload: dataString, signature: signature };
    setQrCodeValueMultiple(JSON.stringify(signedData));
    setErrorMessage('');
  };
 

 
  const displayTime = currentTime || "00:00";
  const currentStatus = hasAnomaly ? "異常を\n検知しました" : "現在異常は\nありません"; // 条件分岐に変更
  const todayLabel = format(new Date(), 'yyyy年M月d日');
 
  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <Header />
       
        {/* 未読通知バナー */}
        {unreadCount > 0 && (
          <Animated.View
            style={[
              styles.notificationBanner,
              { transform: [{ translateY: notificationBannerAnim }] }
            ]}
          >
            <TouchableOpacity
              style={styles.notificationBannerContent}
              onPress={() => router.push("/client/notifications/osirase")}
              activeOpacity={0.8}
            >
              <View style={styles.notificationBannerIcon}>
                <Ionicons name="notifications" size={20} color="#FFFFFF" />
              </View>
              <Text style={styles.notificationBannerText}>
                新規通知が届きました ({unreadCount}件)
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </Animated.View>
        )}
 
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.gradientBackground}>
            <View style={styles.gradientPurple} />
            <View style={styles.gradientCyan} />
            <View style={styles.gradientPink} />
          </View>
         
          <View style={styles.contentContainer}>
            <View style={styles.welcomeCard}>
              <Text style={styles.welcomeText}>ようこそ</Text>
              <Text style={styles.userNameText}>{userName} さん!</Text>
            </View>
            <View style={styles.timeStatusCard}>
              <View style={styles.timeSection}>
                <Text style={styles.timeLabel}>現在時刻</Text>
                <Text style={styles.timeText}>{displayTime}</Text>
              </View>
              <View style={styles.statusSection}>
  <View style={[
    styles.statusBadge,
    hasAnomaly && styles.statusBadgeAnomaly  // 条件追加
  ]}>
    <Ionicons 
      name={hasAnomaly ? "warning" : "checkmark-circle"} 
      size={20} 
      color={hasAnomaly ? "#EF4444" : "#81D4FA"} 
    />
    <Text style={[
      styles.statusText,
      hasAnomaly && styles.statusTextAnomaly  // 条件追加
    ]}>
      {currentStatus}
    </Text>
  </View>
</View>
            </View>
            <View style={styles.qrSection}>
              <View style={styles.qrSwitchButtons}>
                <TouchableOpacity
                  style={[styles.switchButton, !isMultipleMode && styles.switchButtonActive]}
                  onPress={() => {
                    setIsMultipleMode(false);
                    setNumberOfPeople('');
                    setQrCodeValueMultiple('');
                    setErrorMessage('');
                  }}
                >
                  <Ionicons 
                    name="person" 
                    size={20} 
                    color={!isMultipleMode ? "#fff" : "#81D4FA"} 
                  />
                  <Text style={[styles.switchButtonText, !isMultipleMode && styles.switchButtonTextActive]}>
                    1人用
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.switchButton, isMultipleMode && styles.switchButtonActive]}
                  onPress={() => setIsMultipleMode(true)}
                >
                  <Ionicons 
                    name="people" 
                    size={20} 
                    color={isMultipleMode ? "#fff" : "#81D4FA"} 
                  />
                  <Text style={[styles.switchButtonText, isMultipleMode && styles.switchButtonTextActive]}>
                    複数人用
                  </Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.qrContainer}>
                {!isMultipleMode ? (
                  <PersonalQRCodeDisplay />
                ) : (
                  <View style={styles.multipleQRContent}>
                    <Text style={styles.sectionTitle}>複数人用QRコード生成</Text>
                    <Text style={styles.label}>人数を入力してください:</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={numberOfPeople}
                      onChangeText={(text) => {
                        setNumberOfPeople(text);
                        if (errorMessage) setErrorMessage('');
                      }}
                      placeholder="例: 5"
                      placeholderTextColor="#999"
                    />
                    {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
                    <TouchableOpacity style={styles.generateButton} onPress={generateMultiplePeopleQRCode}>
                      <Text style={styles.generateButtonText}>生成する</Text>
                    </TouchableOpacity>
                    {qrCodeValueMultiple && (
                      <View style={styles.qrCodeContainer}>
                        <QRCode value={qrCodeValueMultiple} size={200} />
                        <TouchableOpacity
                          style={styles.largeQRButton}
                          onPress={() => router.push({
                            pathname: "/client/large_qrcode",
                            params: { qrValue: qrCodeValueMultiple },
                          })}
                        >
                          <Text style={styles.largeQRButtonText}>拡大表示</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}
              </View>
            </View>
            <View style={styles.menuGrid}>
              <ListMenuButton
                icon="search-outline"
                text="落とし物検索"
                onPress={() => router.push("/client/search/search_home")}
              />
              <ListMenuButton
                icon="notifications-outline"
                text="お知らせ"
                onPress={() => router.push("/client/notifications/osirase")}
                badgeCount={unreadCount}
              />
              <ListMenuButton
                icon="qr-code-outline"
                text="入場QRコード"
                onPress={() => router.push("/qrcode")}
              />
              <ListMenuButton
                icon="people-outline"
                text="宅配など入場用"
                onPress={() => router.push("./client/pass/number_input")}
              />
              <ListMenuButton
                icon="print-outline"
                text="印刷用QRコード"
                onPress={() => router.push("./client/fixed_qrcode_issuance")}
              />
              <ListMenuButton
                icon="log-out-outline"
                text="ログアウト"
                onPress={handleLogout}
              />
              <ListMenuButton
                icon="mail-outline"
                text="お問い合わせ"
                onPress={() => router.push("/client/contact/contact_send")}
                isContact={true}
              />
            </View>
            <View style={styles.notificationCard}>
  <View style={styles.notificationHeader}>
    <Ionicons name="home" size={20} color="#7591cdff" />
    <Text style={styles.notificationTitle}>{todayLabel} の帰宅記録</Text>
  </View>
  <View style={styles.notificationContent}>
    {returnLogs.length > 0 ? (
      returnLogs.map((log, i) => (
        <View key={i} style={styles.notificationItem}>
          <View style={styles.notificationDot} />
          <Text style={styles.notificationText}>
            {log.name 
              ? `${log.name} が ${log.time} に帰宅` 
              : `${log.time} に帰宅${log.people > 1 ? ` (${log.people}人)` : ''}`
            }
          </Text>
        </View>
      ))
    ) : (
      <View style={styles.emptyState}>
        <Ionicons name="information-circle-outline" size={40} color="#7591cdff" />
        <Text style={styles.noDataText}>今日の帰宅記録はありません</Text>
      </View>
    )}
  </View>
</View>
          </View>
        </ScrollView>
      </SafeAreaView>
  );
}
 
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#e5f4f5ff"
  },
  notificationBanner: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    zIndex: 1000,
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  notificationBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  notificationBannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notificationBannerText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  gradientBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 400,
    overflow: "hidden",
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  gradientPurple: {
    position: "absolute",
    top: -50,
    left: -50,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "#9dc3dbff",
    opacity: 0.4,
  },
  gradientCyan: {
    position: "absolute",
    top: 50,
    right: -80,
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: "#81D4FA",
    opacity: 0.5,
  },
  gradientPink: {
    position: "absolute",
    bottom: -100,
    left: "30%",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "#bbccf8ff",
    opacity: 0.45,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  welcomeCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    shadowColor: "#7595cdff",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  welcomeText: {
    fontSize: 16,
    color: "#252862ff",
    fontWeight: "600",
    marginBottom: 4,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  userNameText: {
    fontSize: 28,
    fontWeight: "800",
    color: "#252862ff",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  timeStatusCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#81D4FA",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  timeSection: {
    marginBottom: 16,
  },
  timeLabel: {
    fontSize: 12,
    color: "#252862ff",
    fontWeight: "600",
    marginBottom: 4,
    letterSpacing: 1,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  timeText: {
    fontSize: 52,
    fontWeight: "900",
    color: "#252862ff",
    letterSpacing: 2,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  statusSection: {
    alignItems: "flex-start",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(129, 212, 250, 0.15)",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "rgba(129, 212, 250, 0.3)",
  },
  statusText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#252862ff",
    marginLeft: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  // 以下を新規追加
statusBadgeAnomaly: {
  backgroundColor: "rgba(239, 68, 68, 0.15)",
  borderColor: "rgba(239, 68, 68, 0.3)",
},
statusTextAnomaly: {
  color: "#DC2626",
},
  qrSection: {
    marginBottom: 16,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 20,
    shadowColor: "#81D4FA",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  qrSwitchButtons: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12,
  },
  switchButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#81D4FA',
    backgroundColor: '#fff',
    gap: 8,
  },
  switchButtonActive: {
    backgroundColor: '#81D4FA',
    borderColor: '#81D4FA',
  },
  switchButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#81D4FA',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  switchButtonTextActive: {
    color: '#fff',
  },
  qrContainer: {
    minHeight: 400,
    justifyContent: 'center',
    alignItems: 'center',
  },
  multipleQRContent: {
    width: '100%',
    alignItems: 'center',
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#252862ff",
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    color: '#3548b1ff',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  input: {
    height: 56,
    borderColor: 'rgba(129, 212, 250, 0.5)',
    borderWidth: 2,
    borderRadius: 16,
    paddingHorizontal: 20,
    marginBottom: 20,
    width: '100%',
    textAlign: 'center',
    fontSize: 18,
    backgroundColor: '#FFFFFF',
    color: '#3548b1ff',
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginBottom: 10,
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  generateButton: {
    backgroundColor: '#81D4FA',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    minWidth: 120,
    alignItems: 'center',
    shadowColor: '#5775c2ff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
    marginBottom: 20,
  },
  generateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  qrCodeContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(129, 212, 250, 0.3)',
    marginBottom: 20,
  },
  largeQRButton: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(129, 212, 250, 0.2)',
    borderRadius: 12,
  },
  largeQRButtonText: {
    color: '#354eb1ff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: 'rgba(129, 212, 250, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(129, 212, 250, 0.3)',
  },
  backButtonText: {
    color: '#81D4FA',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 12,
  },
  menuButton: {
    width: "48%",
    minWidth: 150,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 20,
    padding: 20,
    marginBottom: 0,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#7587cdff",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 2,
    borderColor: "rgba(179, 157, 219, 0.3)",
    overflow: "hidden",
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#3b46dfff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#5957c2ff",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 3,
    borderColor: "rgba(255, 255, 255, 0.5)",
  },
  iconCircleContact: {
    backgroundColor: "#8cec2cff",
    shadowColor: "#8cec2cff",
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#2cb9ecff',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#2cb9ecff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 6,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  buttonText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#252862ff",
    textAlign: "center",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    lineHeight: 18,
  },
  notificationCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 20,
    shadowColor: "#7588cdff",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  notificationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: "rgba(179, 157, 219, 0.3)",
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#252862ff",
    marginLeft: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  notificationContent: {
    minHeight: 100,
  },
  notificationItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(179, 157, 219, 0.2)",
  },
  notificationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#7775cdff",
    marginRight: 12,
  },
  notificationText: {
    fontSize: 14,
    color: "#3564b1ff",
    fontWeight: "600",
    flex: 1,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 30,
  },
  noDataText: {
    fontSize: 14,
    color: "#7587cdff",
    marginTop: 12,
    fontWeight: "600",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});
 