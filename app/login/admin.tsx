import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { get, getDatabase, ref } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
    Alert,
    Animated,
    Dimensions,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { app } from "../../firebaseConfig";
import { getUserSession, setUserSession } from "../userSession";

export default function AdminLoginScreen() {
  const router = useRouter();
  const db = getDatabase(app);

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSessionChecked, setIsSessionChecked] = useState(false);

  // アニメーション
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  const [gradientAnim] = useState(new Animated.Value(0));

  // レスポンシブ対応
  const { width } = Dimensions.get('window');
  const isDesktop = width > 1024;
  const isTablet = width > 768;

  const finalizeLogin = async (id: string, role: "admin" | "resident") => {
    try {
      console.log("finalizeLogin開始:", { id, role });
      await setUserSession(id, role, undefined); // 管理者はPIN設定なし
      console.log("セッション保存完了");
      setLoading(false);

      const path = role === "admin" ? "/management" : "/client";
      console.log("画面遷移先:", path);
      
      router.replace(path);
      console.log("router.replace実行完了");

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
      if (session?.userId && !session.easyPassword) {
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
    if (!userId.trim() || !password.trim()) {
      Alert.alert("エラー", "ユーザーIDとパスワードを入力してください。");
      return;
    }

    let userData: any = null;
    let role: "admin" | "resident" | null = null;

    try {
      setLoading(true);

      // 複数のデータベースパスを試す
      const adminPaths = ["users/admin", "users/admins"];
      const residentPaths = ["users/resident", "users/residents"];

      let userData: any = null;
      let role: "admin" | "resident" | null = null;

      // 管理者データを検索
      for (const adminPath of adminPaths) {
        try {
          const adminSnap = await get(ref(db, adminPath));
          if (adminSnap.exists()) {
            const admins = adminSnap.val();
            for (const key in admins) {
              if (admins[key].id?.trim() === userId.trim()) {
                userData = admins[key];
                role = "admin";
                console.log(`管理者データが見つかりました: ${adminPath}`);
                break;
              }
            }
            if (userData) break;
          }
        } catch (error) {
          console.log(`${adminPath} でエラー:`, error);
        }
      }

      // 住人データを検索（管理者が見つからなかった場合）
      if (!userData) {
        for (const residentPath of residentPaths) {
          try {
            const residentSnap = await get(ref(db, residentPath));
            if (residentSnap.exists()) {
              const residents = residentSnap.val();
              for (const key in residents) {
                if (residents[key].id?.trim() === userId.trim()) {
                  userData = residents[key];
                  role = "resident";
                  console.log(`住人データが見つかりました: ${residentPath}`);
                  break;
                }
              }
              if (userData) break;
            }
          } catch (error) {
            console.log(`${residentPath} でエラー:`, error);
          }
        }
      }

      console.log("ユーザーデータ:", userData);
      console.log("ロール:", role);

      if (!userData || !role) {
        Alert.alert("エラー", "このユーザーIDは登録されていません。");
        return;
      }

      console.log("入力パスワード:", password.trim());
      console.log("保存パスワード:", userData.password?.trim());

      if (userData.password?.trim() !== password.trim()) {
        Alert.alert("エラー", "パスワードが間違っています。");
        return;
      }

      console.log("ログイン成功、画面遷移開始");
      // 管理者ログインは直接完了（PIN設定なし）
      await finalizeLogin(userData.id, role);

    } catch (error) {
      console.error("ログインエラー:", error);
      Alert.alert("エラー", "ログイン中に問題が発生しました。");
    } finally {
      setLoading(false);
    }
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
            <Ionicons name="desktop" size={60} color="#FF6B35" />
            <Text style={styles.loadingText}>セッションを確認中...</Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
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
          (isDesktop || isTablet) && styles.contentContainerDesktop,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}>
          {/* 戻るボタン */}
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#FF6B35" />
            <Text style={styles.backButtonText}>端末選択に戻る</Text>
          </TouchableOpacity>

          {/* ロゴ・タイトル部分 */}
          <View style={styles.headerSection}>
            <View style={styles.logoContainer}>
              <Ionicons name="desktop" size={80} color="#FF6B35" />
            </View>
            <Text style={styles.appTitle}>管理者ログイン</Text>
            <Text style={styles.loginSubtitle}>PC最適化ログイン</Text>
          </View>

          {/* ログインフォーム */}
          <View style={[styles.loginCard, (isDesktop || isTablet) && styles.loginCardDesktop]}>
            <View style={styles.inputContainer}>
              <Ionicons name="person" size={24} color="#FF6B35" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="管理者ID"
                placeholderTextColor="#999"
                value={userId}
                onChangeText={setUserId}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="username"
                returnKeyType="next"
                onSubmitEditing={() => {
                  // パスワードフィールドにフォーカスを移動
                }}
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed" size={24} color="#FF6B35" style={styles.inputIcon} />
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
                onSubmitEditing={handleLogin}
              />
            </View>

            <TouchableOpacity
              style={[styles.loginButton, loading && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              <Text style={styles.loginButtonText}>
                {loading ? "認証中..." : "管理者ログイン"}
              </Text>
              {!loading && <Ionicons name="arrow-forward" size={24} color="#FFFFFF" />}
            </TouchableOpacity>

            {/* 管理者向け注意事項 */}
            <View style={styles.noticeContainer}>
              <Ionicons name="information-circle" size={20} color="#FF6B35" />
              <Text style={styles.noticeText}>
                管理者アカウントでのログインです。セキュリティにご注意ください。
              </Text>
            </View>
          </View>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#e5f4f5ff",
  },
  container: {
    flex: 1,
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
    shadowColor: "#FF6B35",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  loadingText: {
    fontSize: 16,
    color: "#FF6B35",
    fontWeight: "600",
    marginTop: 16,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  contentContainerDesktop: {
    maxWidth: 500,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: 40,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 30,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 25,
    shadowColor: "#FF6B35",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  backButtonText: {
    color: "#FF6B35",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 6,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 50,
  },
  logoContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 25,
    shadowColor: "#FF6B35",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  appTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: "#FF6B35",
    textAlign: 'center',
    marginBottom: 10,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  loginSubtitle: {
    fontSize: 18,
    color: "#FF6B35",
    fontWeight: "600",
    opacity: 0.8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  loginCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 28,
    padding: 35,
    shadowColor: "#FF6B35",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  loginCardDesktop: {
    padding: 45,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 107, 53, 0.3)',
    marginBottom: 25,
    paddingHorizontal: 20,
    shadowColor: "#FF6B35",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    minHeight: 64,
  },
  inputIcon: {
    marginRight: 16,
  },
  input: {
    flex: 1,
    height: 64,
    fontSize: 18,
    color: '#FF6B35',
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  loginButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
    marginTop: 15,
  },
  loginButtonDisabled: {
    backgroundColor: '#B0BEC5',
    shadowOpacity: 0.1,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginRight: 10,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  noticeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 25,
    padding: 16,
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 53, 0.2)',
  },
  noticeText: {
    flex: 1,
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '500',
    marginLeft: 10,
    lineHeight: 20,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});