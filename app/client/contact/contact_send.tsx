// app/client/contact/contact_send.tsx
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from "expo-router";
import { get, getDatabase, push, ref, set } from "firebase/database";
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
  View,
} from "react-native";
import { app } from "../../../firebaseConfig";
import { getUserSession } from "../../userSession";
import Header from "../resident_item/header";

export default function ContactSendScreen() {
  const db = getDatabase(app);
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.8));

  // 送信完了アニメーション
  useEffect(() => {
    if (submitted) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [submitted]);

  // お問い合わせ送信処理
  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      Alert.alert("入力エラー", "件名と内容を入力してください。");
      return;
    }

    setLoading(true);
    try {
      const session = await getUserSession();
      if (!session?.userId) {
        Alert.alert("エラー", "ログイン情報が見つかりません。再ログインしてください。");
        router.replace("/");
        return;
      }

      const userId = session.userId;
      // 住民データをDBから取得
      const userRef = ref(db, `users/resident/${userId}`);
      const snap = await get(userRef);
      let userName = "不明";
      let roomNumber = "未登録";

      if (snap.exists()) {
        const userData = snap.val();
        userName = userData.name || "不明";
        roomNumber = userData.roomNumber || "未登録";
      }

      const senderLabel = `${roomNumber}号室 ${userName}`;

      // Firebaseへ保存
      const contactRef = push(ref(db, "contacts"));
      await set(contactRef, {
        id: contactRef.key,
        userId,
        userName,
        roomNumber,
        senderLabel,
        title,
        message,
        timestamp: Date.now(),
        status: "unread",
      });

      // お知らせ登録
      const notifRef = push(ref(db, "notifications"));
      await set(notifRef, {
        userId,
        title: "お問い合わせを送りました",
        message: `「${title}」を送信しました。確認し次第返信いたします。`,
        timestamp: Date.now(),
        read: false,
      });

      setSubmitted(true);
      setTitle("");
      setMessage("");
    } catch (e) {
      console.error("送信エラー:", e);
      Alert.alert("エラー", "送信中に問題が発生しました。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <Header />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          style={styles.content}
        >
          {/* マーブルグラデーション背景 */}
          <View style={styles.gradientBackground}>
            <View style={styles.gradientBlue1} />
            <View style={styles.gradientBlue2} />
            <View style={styles.gradientIndigo} />
          </View>

          <View style={styles.contentContainer}>
            {/* 送信完了メッセージ */}
            {submitted && (
              <Animated.View 
                style={[
                  styles.successCard,
                  {
                    opacity: fadeAnim,
                    transform: [{ scale: scaleAnim }],
                  }
                ]}
              >
                <LinearGradient
                  colors={['#8cec2cff', '#6bc91eff']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={styles.successGradient}
                >
                  <Ionicons name="checkmark-circle" size={64} color="#FFFFFF" />
                  <Text style={styles.successTitle}>送信が完了しました!</Text>
                  <Text style={styles.successMessage}>
                    管理者が確認するまでしばらくお待ちください。
                  </Text>
                  <Text style={styles.successSubMessage}>
                    「お知らせ」画面に通知が追加されました
                  </Text>
                </LinearGradient>
              </Animated.View>
            )}

            {/* 入力フォームセクション */}
            {!submitted && (
              <View style={styles.searchCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="mail-outline" size={24} color="#6bc91eff" />
                  <Text style={styles.sectionTitle}>お問い合わせ</Text>
                </View>
                <Text style={styles.inputLabel}>件名</Text>
                <TextInput
                  style={styles.titleInput}
                  placeholder="例: エントランスの照明について"
                  placeholderTextColor="#94A3B8"
                  value={title}
                  onChangeText={setTitle}
                />
                <Text style={styles.inputLabel}>内容</Text>
                <TextInput
                  style={styles.searchInput}
                  placeholder="お問い合わせ内容を詳しく入力してください"
                  placeholderTextColor="#94A3B8"
                  value={message}
                  onChangeText={setMessage}
                  multiline
                />
                <TouchableOpacity 
                  style={styles.searchButtonContainer} 
                  onPress={handleSend}
                  disabled={loading}
                >
                  <LinearGradient
                    colors={['#8cec2cff', '#6bc91eff']}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 0}}
                    style={styles.searchButton}
                  >
                    <Ionicons name="send" size={20} color="#FFF" style={{ marginRight: 8 }} />
                    <Text style={styles.searchButtonText}>
                      {loading ? "送信中..." : "送信する"}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {/* 送信後の案内 */}
            {submitted && (
              <View style={styles.searchCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="information-circle" size={24} color="#6bc91eff" />
                  <Text style={styles.sectionTitle}>次のステップ</Text>
                </View>
                <View style={styles.infoBox}>
                  <View style={styles.infoRow}>
                    <Ionicons name="time-outline" size={20} color="#64748B" />
                    <Text style={styles.infoText}>
                      通常1-2営業日以内に返信いたします
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="notifications-outline" size={20} color="#64748B" />
                    <Text style={styles.infoText}>
                      返信は「お知らせ」に届きます
                    </Text>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.backToHomeButton}
                  onPress={() => router.replace('/client')}
                >
                  <Ionicons name="home" size={20} color="#6bc91eff" />
                  <Text style={styles.backToHomeText}>ホームに戻る</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EFF6FF'
  },
  container: {
    flex: 1,
    paddingTop: 60,
  },
  content: {
    flex: 1,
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
  gradientBlue1: {
    position: "absolute",
    top: -50,
    left: -50,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "#8cec2cff",
    opacity: 0.4,
  },
  gradientBlue2: {
    position: "absolute",
    top: 50,
    right: -80,
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: "#a8f76aff",
    opacity: 0.5,
  },
  gradientIndigo: {
    position: "absolute",
    bottom: -100,
    left: "30%",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "#6bc91eff",
    opacity: 0.45,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  successCard: {
    borderRadius: 24,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: "#8cec2cff",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  successGradient: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  successMessage: {
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    opacity: 0.95,
  },
  successSubMessage: {
    fontSize: 14,
    color: '#FFFFFF',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    opacity: 0.85,
  },
  searchCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    shadowColor: "#8cec2cff",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#6bc91eff",
    marginLeft: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  inputLabel: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 12,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  titleInput: {
    fontSize: 16,
    color: '#6bc91eff',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: 'rgba(140, 236, 44, 0.2)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  searchInput: {
    fontSize: 16,
    color: '#6bc91eff',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    backgroundColor: '#F1F5F9',
    borderWidth: 2,
    borderColor: 'rgba(140, 236, 44, 0.2)',
    borderRadius: 16,
    padding: 16,
    minHeight: 150,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  searchButtonContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#8cec2cff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  searchButton: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderRadius: 16,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  infoBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(140, 236, 44, 0.1)',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 15,
    color: '#475569',
    marginLeft: 12,
    flex: 1,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  backToHomeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(140, 236, 44, 0.1)',
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: 'rgba(140, 236, 44, 0.2)',
  },
  backToHomeText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6bc91eff',
    marginLeft: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});