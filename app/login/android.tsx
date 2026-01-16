import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { get, getDatabase, ref } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { app } from "../../firebaseConfig";
import { getUserSession, setUserSession } from "../userSession";

export default function AndroidLoginScreen() {
  const router = useRouter();
  const db = getDatabase(app);

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [isSessionChecked, setIsSessionChecked] = useState(false);
  const [isEasyLoginMode, setIsEasyLoginMode] = useState(false);
  const [easyPasswordInput, setEasyPasswordInput] = useState("");
  const [storedEasyPassword, setStoredEasyPassword] = useState<string | undefined>(undefined);
  const [storedRole, setStoredRole] = useState<"admin" | "resident">("resident");

  // PIN設定モーダル
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pendingLogin, setPendingLogin] = useState<{ id: string; role: "admin" | "resident" } | null>(null);

  // アニメーション
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  const [gradientAnim] = useState(new Animated.Value(0));

  const finalizeLogin = async (id: string, role: "admin" | "resident", easyPassword?: string) => {
    try {
      await setUserSession(id, role, easyPassword);
      setLoading(false);

      const path = role === "admin" ? "/management" : "/client";
      router.replace(path);

      Alert.alert(
        "ログイン成功",
        `${role === "admin" ? "管理者" : "住人"}としてログインしました。`
      );
    } catch (e) {
      console.error("ログイン後処理エラー:", e);
      Alert.alert("エラー", "ログイン処理中に問題が発生しました。");
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkSession = async () => {
      const session = await getUserSession();

      if (session?.easyPassword && session?.userId && session?.role) {
        setUserId(session.userId);
        setStoredRole(session.role);
        setStoredEasyPassword(session.easyPassword);
        setIsEasyLoginMode(true);
      } else if (session?.userId && !session.easyPassword) {
        setUserId(session.userId);
      }
      setIsSessionChecked(true);
    };
    checkSession();
  }, []);

  // アニメーション初期化
  useEffect(() => {
    if (isSessionChecked) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isSessionChecked]);

  // グラデーションアニメーション
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(gradientAnim, {
          toValue: 1,
          duration: 4000,
          useNativeDriver: false,
        }),
        Animated.timing(gradientAnim, {
          toValue: 0,
          duration: 4000,
          useNativeDriver: false,
        }),
      ])
    ).start();
  }, []);

  const handleLogin = async () => {
    if (isEasyLoginMode) {
      if (!easyPasswordInput.trim()) {
        Alert.alert("エラー", "簡易パスワードを入力してください。");
        return;
      }

      if (easyPasswordInput.trim() === storedEasyPassword?.trim()) {
        await finalizeLogin(userId, storedRole, storedEasyPassword);
      } else {
        Alert.alert("エラー", "簡易パスワードが間違っています。");
        setEasyPasswordInput("");
      }
      return;
    }

    if (!userId.trim() || !password.trim()) {
      Alert.alert("エラー", "ユーザーIDとパスワードを入力してください。");
      return;
    }

    let userData: any = null;
    let role: "admin" | "resident" | null = null;

    try {
      setLoading(true);

      const [adminsSnap, residentSnap] = await Promise.all([
        get(ref(db, "users/admin")),
        get(ref(db, "users/resident")),
      ]);

      if (adminsSnap.exists()) {
        const admins = adminsSnap.val();
        for (const key in admins) {
          if (admins[key].id?.trim() === userId.trim()) {
            userData = admins[key];
            role = "admin";
            break;
          }
        }
      }

      if (!userData && residentSnap.exists()) {
        const residents = residentSnap.val();
        for (const key in residents) {
          if (residents[key].id?.trim() === userId.trim()) {
            userData = residents[key];
            role = "resident";
            break;
          }
        }
      }

      if (!userData || !role) {
        Alert.alert("エラー", "このユーザーIDは登録されていません。");
        return;
      }

      if (userData.password?.trim() !== password.trim()) {
        Alert.alert("エラー", "パスワードが間違っています。");
        return;
      }

      // PIN設定モーダル
      setPendingLogin({ id: userData.id, role });
      setShowPinModal(true);
      setPinInput("");

    } catch (error) {
      console.error("ログインエラー:", error);
      Alert.alert("エラー", "ログイン中に問題が発生しました。");
    } finally {
      if (!userData || (userData && userData.password?.trim() !== password.trim())) {
        setLoading(false);
      }
    }
  };

  const handlePinSubmit = async () => {
    if (!pendingLogin) return;
    if (pinInput.trim().length >= 4) {
      await finalizeLogin(pendingLogin.id, pendingLogin.role, pinInput.trim());
    } else {
      await finalizeLogin(pendingLogin.id, pendingLogin.role, undefined);
    }
    setShowPinModal(false);
    setPendingLogin(null);
  };

  const handlePinSkip = async () => {
    if (!pendingLogin) return;
    await finalizeLogin(pendingLogin.id, pendingLogin.role, undefined);
    setShowPinModal(false);
    setPendingLogin(null);
  };

  if (!isSessionChecked) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <View style={styles.gradientBackground}>
            <View style={styles.gradientPurple} />
            <View style={styles.gradientCyan} />
            <View style={styles.gradientPink} />
          </View>
          <Animated.View style={[styles.loadingContent, { opacity: fadeAnim }]}>
            <Ionicons name="phone-portrait" size={60} color="#3DDC84" />
            <Text style={styles.loadingText}>セッションを確認中...</Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.gradientBackground}>
          <Animated.View style={[styles.gradientPurple, {
            transform: [{
              translateX: gradientAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-50, -30]
              })
            }]
          }]} />
          <Animated.View style={[styles.gradientCyan, {
            transform: [{
              translateY: gradientAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [50, 30]
              })
            }]
          }]} />
          <Animated.View style={[styles.gradientPink, {
            transform: [{
              scale: gradientAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.1]
              })
            }]
          }]} />
        </View>

        <Animated.View style={[
          styles.contentContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}>
          {/* 戻るボタン */}
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#3DDC84" />
            <Text style={styles.backButtonText}>端末選択に戻る</Text>
          </TouchableOpacity>

          {/* ロゴ・タイトル部分 */}
          <View style={styles.headerSection}>
            <View style={styles.logoContainer}>
              <Ionicons name="phone-portrait" size={60} color="#3DDC84" />
            </View>
            <Text style={styles.appTitle}>Android ログイン</Text>
            <Text style={styles.loginSubtitle}>
              {isEasyLoginMode ? "簡易ログイン" : "Android最適化ログイン"}
            </Text>
          </View>

          {/* ログインフォーム */}
          <View style={styles.loginCard}>
            {isEasyLoginMode ? (
              <>
                <View style={styles.userInfoSection}>
                  <Ionicons name="person-circle" size={40} color="#3DDC84" />
                  <Text style={styles.userInfoText}>
                    {userId}
                  </Text>
                </View>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed" size={20} color="#3DDC84" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="簡易パスワード（PIN）"
                    placeholderTextColor="#999"
                    secureTextEntry
                    keyboardType="numeric"
                    maxLength={6}
                    value={easyPasswordInput}
                    onChangeText={setEasyPasswordInput}
                    autoCorrect={false}
                    textContentType="password"
                    returnKeyType="done"
                  />
                </View>
              </>
            ) : (
              <>
                <View style={styles.inputContainer}>
                  <Ionicons name="person" size={20} color="#3DDC84" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="ユーザーID"
                    placeholderTextColor="#999"
                    value={userId}
                    onChangeText={setUserId}
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="username"
                    returnKeyType="next"
                  />
                </View>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed" size={20} color="#3DDC84" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="パスワード"
                    placeholderTextColor="#999"
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="password"
                    returnKeyType="done"
                  />
                </View>
              </>
            )}

            <TouchableOpacity
              style={[styles.loginButton, loading && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              <Text style={styles.loginButtonText}>
                {loading ? "処理中..." : (isEasyLoginMode ? "簡易ログイン" : "ログイン")}
              </Text>
              {!loading && <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />}
            </TouchableOpacity>

            {isEasyLoginMode && (
              <TouchableOpacity
                style={styles.switchModeButton}
                onPress={() => {
                  setIsEasyLoginMode(false);
                  setUserId("");
                  setPassword("");
                  setEasyPasswordInput("");
                }}
              >
                <Text style={styles.switchModeText}>別のアカウントで通常ログイン</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </ScrollView>

      {/* PIN設定モーダル */}
      <Modal visible={showPinModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Ionicons name="key" size={40} color="#3DDC84" />
              <Text style={styles.modalTitle}>簡易パスワード設定</Text>
            </View>
            <Text style={styles.modalText}>
              次回以降のログインを簡略化するため、4桁程度の簡単なパスワード（PIN）を設定しますか？
            </Text>
            <View style={styles.pinInputContainer}>
              <Ionicons name="lock-closed" size={20} color="#3DDC84" style={styles.inputIcon} />
              <TextInput
                style={styles.pinInput}
                placeholder="PIN（4桁以上）"
                placeholderTextColor="#999"
                secureTextEntry
                keyboardType="numeric"
                maxLength={6}
                value={pinInput}
                onChangeText={setPinInput}
                autoFocus
                autoCorrect={false}
                textContentType="password"
                returnKeyType="done"
              />
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalButtonSkip} onPress={handlePinSkip}>
                <Text style={styles.modalButtonTextSkip}>スキップ</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalButtonSubmit} onPress={handlePinSubmit}>
                <Text style={styles.modalButtonText}>設定する</Text>
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#e5f4f5ff",
  },
  scrollContent: {
    flexGrow: 1,
    minHeight: Dimensions.get('window').height,
  },
  gradientBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
  },
  gradientPurple: {
    position: "absolute",
    top: -100,
    left: -100,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: "#9dc3dbff",
    opacity: 0.4,
  },
  gradientCyan: {
    position: "absolute",
    top: 100,
    right: -150,
    width: 500,
    height: 500,
    borderRadius: 250,
    backgroundColor: "#81D4FA",
    opacity: 0.5,
  },
  gradientPink: {
    position: "absolute",
    bottom: -200,
    left: "20%",
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: "#bbccf8ff",
    opacity: 0.45,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContent: {
    alignItems: 'center',
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 40,
    shadowColor: "#3DDC84",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  loadingText: {
    fontSize: 16,
    color: "#3DDC84",
    fontWeight: "600",
    marginTop: 16,
    fontFamily: 'Roboto',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 20,
    shadowColor: "#3DDC84",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  backButtonText: {
    color: "#3DDC84",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 4,
    fontFamily: 'Roboto',
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: "#3DDC84",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#3DDC84",
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: 'Roboto',
  },
  loginSubtitle: {
    fontSize: 16,
    color: "#3DDC84",
    fontWeight: "600",
    opacity: 0.8,
    fontFamily: 'Roboto',
  },
  loginCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 30,
    shadowColor: "#3DDC84",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  userInfoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    padding: 16,
    backgroundColor: "rgba(61, 220, 132, 0.1)",
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "rgba(61, 220, 132, 0.3)",
  },
  userInfoText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#3DDC84",
    marginLeft: 12,
    fontFamily: 'Roboto',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(61, 220, 132, 0.3)',
    marginBottom: 20,
    paddingHorizontal: 16,
    shadowColor: "#3DDC84",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    minHeight: 56,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 56,
    fontSize: 16,
    color: '#3DDC84',
    fontWeight: '600',
    fontFamily: 'Roboto',
  },
  loginButton: {
    backgroundColor: '#3DDC84',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3DDC84',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
    marginTop: 10,
  },
  loginButtonDisabled: {
    backgroundColor: '#B0BEC5',
    shadowOpacity: 0.1,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginRight: 8,
    fontFamily: 'Roboto',
  },
  switchModeButton: {
    marginTop: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  switchModeText: {
    color: '#3DDC84',
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
    fontFamily: 'Roboto',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: "rgba(255, 255, 255, 0.98)",
    borderRadius: 24,
    padding: 30,
    width: "100%",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#3DDC84",
    textAlign: "center",
    marginTop: 12,
    fontFamily: 'Roboto',
  },
  modalText: {
    fontSize: 15,
    marginBottom: 25,
    textAlign: "center",
    color: "#555",
    lineHeight: 22,
    fontFamily: 'Roboto',
  },
  pinInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(61, 220, 132, 0.3)',
    marginBottom: 25,
    paddingHorizontal: 16,
    shadowColor: "#3DDC84",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    minHeight: 56,
  },
  pinInput: {
    flex: 1,
    height: 56,
    fontSize: 18,
    color: '#3DDC84',
    fontWeight: '600',
    textAlign: 'center',
    fontFamily: 'Roboto',
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  modalButtonSkip: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
    alignItems: "center",
    backgroundColor: 'rgba(61, 220, 132, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(61, 220, 132, 0.3)',
  },
  modalButtonSubmit: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
    alignItems: "center",
    backgroundColor: '#3DDC84',
    flexDirection: 'row',
    justifyContent: 'center',
    shadowColor: '#3DDC84',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  modalButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 16,
    marginRight: 6,
    fontFamily: 'Roboto',
  },
  modalButtonTextSkip: {
    color: "#3DDC84",
    fontWeight: "700",
    fontSize: 16,
    fontFamily: 'Roboto',
  },
});