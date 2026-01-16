import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { clearUserSession } from "./userSession";

export default function LoginSelectionScreen() {
  const router = useRouter();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));
  const [gradientAnim] = useState(new Animated.Value(0));
  const [isSessionChecked, setIsSessionChecked] = useState(false);

  // レスポンシブ対応
  const { width } = Dimensions.get('window');
  const isDesktop = width > 1024;

  useEffect(() => {
    const checkSession = async () => {
      // 開発・テスト用: 常にログイン選択画面を表示
      // 本番環境では以下のコメントアウトを外してセッション自動ログインを有効化
      /*
      const session = await getUserSession();
      if (session?.userId && session?.role) {
        // 既存セッションがある場合は直接該当画面へ
        const path = session.role === "admin" ? "/management" : "/client";
        router.replace(path);
        return;
      }
      */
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
            <Ionicons name="shield-checkmark" size={60} color="#252862ff" />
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
          isDesktop && styles.contentContainerDesktop,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}>
          {/* ロゴ・タイトル部分 */}
          <View style={styles.headerSection}>
            <View style={styles.logoContainer}>
              <Ionicons name="shield-checkmark" size={80} color="#252862ff" />
            </View>
            <Text style={styles.appTitle}>セキュリティシステム</Text>
            <Text style={styles.subtitle}>ご利用の端末を選択してください</Text>
          </View>

          {/* 選択ボタン */}
          <View style={[styles.buttonContainer, isDesktop && styles.buttonContainerDesktop]}>
            <TouchableOpacity
              style={styles.selectionButton}
              onPress={() => router.push("/login/iphone")}
            >
              <View style={[styles.buttonIconContainer, styles.iphoneButton]}>
                <Ionicons name="phone-portrait" size={40} color="#FFFFFF" />
              </View>
              <Text style={styles.buttonTitle}>iPhone端末の方はこちら</Text>
              <Text style={styles.buttonSubtitle}>iOS最適化ログイン</Text>
              <Ionicons name="chevron-forward" size={24} color="#81D4FA" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.selectionButton}
              onPress={() => router.push("/login/android")}
            >
              <View style={[styles.buttonIconContainer, styles.androidButton]}>
                <Ionicons name="phone-portrait" size={40} color="#FFFFFF" />
              </View>
              <Text style={styles.buttonTitle}>Android端末の方はこちら</Text>
              <Text style={styles.buttonSubtitle}>Android最適化ログイン</Text>
              <Ionicons name="chevron-forward" size={24} color="#81D4FA" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.selectionButton}
              onPress={() => router.push("/login/admin")}
            >
              <View style={[styles.buttonIconContainer, styles.adminButton]}>
                <Ionicons name="desktop" size={40} color="#FFFFFF" />
              </View>
              <Text style={styles.buttonTitle}>管理者の方はこちら</Text>
              <Text style={styles.buttonSubtitle}>PC最適化ログイン</Text>
              <Ionicons name="chevron-forward" size={24} color="#81D4FA" />
            </TouchableOpacity>
          </View>

          {/* デバッグ用セッションクリアボタン（開発時のみ表示） */}
          {__DEV__ && (
            <TouchableOpacity
              style={styles.debugButton}
              onPress={async () => {
                await clearUserSession();
                console.log("セッションをクリアしました");
              }}
            >
              <Ionicons name="refresh" size={16} color="#999" />
              <Text style={styles.debugButtonText}>セッションクリア（開発用）</Text>
            </TouchableOpacity>
          )}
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
    shadowColor: "#81D4FA",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  loadingText: {
    fontSize: 16,
    color: "#252862ff",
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
    maxWidth: 600,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: 40,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 50,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: "#81D4FA",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#252862ff",
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  subtitle: {
    fontSize: 16,
    color: "#7591cdff",
    fontWeight: "600",
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  buttonContainer: {
    gap: 20,
  },
  buttonContainerDesktop: {
    gap: 25,
  },
  selectionButton: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 25,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: "#81D4FA",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 2,
    borderColor: "rgba(129, 212, 250, 0.2)",
  },
  buttonIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  iphoneButton: {
    backgroundColor: "#007AFF",
  },
  androidButton: {
    backgroundColor: "#3DDC84",
  },
  adminButton: {
    backgroundColor: "#FF6B35",
  },
  buttonTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: "#252862ff",
    marginBottom: 4,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  buttonSubtitle: {
    flex: 1,
    fontSize: 14,
    color: "#7591cdff",
    fontWeight: "500",
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  debugButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 30,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: "rgba(255, 255, 255, 0.7)",
    borderRadius: 20,
    alignSelf: 'center',
  },
  debugButtonText: {
    fontSize: 12,
    color: "#999",
    marginLeft: 6,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});