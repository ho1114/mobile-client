import { useRouter } from "expo-router";
import { get, getDatabase, ref } from "firebase/database";
import React, { useEffect, useRef, useState } from "react";
import { Alert, Button, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { app } from "../../firebaseConfig";
import { getUserSession, setUserSession } from "../userSession";

export default function IPhoneSimpleLoginScreen() {
  const router = useRouter();
  const db = getDatabase(app);
  const passwordInputRef = useRef<TextInput>(null);

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [isSessionChecked, setIsSessionChecked] = useState(false);
  const [isEasyLoginMode, setIsEasyLoginMode] = useState(false);
  const [easyPasswordInput, setEasyPasswordInput] = useState("");
  const [storedEasyPassword, setStoredEasyPassword] = useState<string | undefined>(undefined);
  const [storedRole, setStoredRole] = useState<'admin' | 'resident' | null>(null);

  const finalizeLogin = async (id: string, role: "admin" | "resident", easyPassword?: string) => {
    try {
      await setUserSession(id, role, easyPassword);
      setLoading(false);

      const path = role === "admin" ? "/management" : "/client";
      console.log(`✅ ${role === "admin" ? "管理者" : "住民"}ログイン成功:`, id);
      router.replace(path);

      Alert.alert(
        "ログイン成功",
        `${role === "admin" ? "管理者" : "住民"}としてログインしました。`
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

      if (Platform.OS !== 'web' && session && session.easyPassword && session.userId) {
        setUserId(session.userId);
        setStoredRole(session.role);
        setStoredEasyPassword(session.easyPassword);
        setIsEasyLoginMode(true);
        console.log("💡 簡易ログインモードに移行");
      } else if (session && session.userId && !session.easyPassword) {
        setUserId(session.userId);
      }
      setIsSessionChecked(true);
    };
    checkSession();
  }, []);

  const handleLogin = async () => {
    if (isEasyLoginMode) {
      if (!easyPasswordInput.trim()) {
        Alert.alert("エラー", "簡易パスワードを入力してください。");
        return;
      }

      if (easyPasswordInput.trim() === storedEasyPassword?.trim()) {
        await finalizeLogin(userId, storedRole!, storedEasyPassword);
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

      if (!userData) {
        Alert.alert("エラー", "このユーザーIDは登録されていません。");
        return;
      }

      if (userData.password?.trim() !== password.trim()) {
        Alert.alert("エラー", "パスワードが間違っています。");
        return;
      }

      // PIN設定をAlert.promptで行う
      Alert.prompt(
        "簡易パスワード設定",
        "次回以降のログインを簡略化するため、4桁程度の簡単なパスワード（PIN）を設定しますか？",
        [
          { 
            text: "スキップ", 
            onPress: () => finalizeLogin(userData.id, role!, undefined) 
          },
          {
            text: "設定する",
            onPress: async (pin: string | undefined) => {
              if (pin && pin.trim().length >= 4) {
                await finalizeLogin(userData.id, role!, pin.trim());
              } else {
                Alert.alert("設定エラー", "簡易パスワードは4文字以上で入力してください。設定をスキップします。");
                await finalizeLogin(userData.id, role!, undefined);
              }
            },
          },
        ],
        "secure-text"
      );

    } catch (error) {
      console.error("ログインエラー:", error);
      Alert.alert("エラー", "ログイン中に問題が発生しました。");
    } finally {
      if (!userData || (userData && userData.password?.trim() !== password.trim())) {
        setLoading(false);
      }
    }
  };

  if (!isSessionChecked) {
    return (
      <View style={styles.container}>
        <Text style={{textAlign: "center"}}>セッションを確認中...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>iPhone ログイン</Text>

      {isEasyLoginMode ? (
        <>
          <Text style={styles.easyLoginText}>
            簡易ログインモード: {userId}
          </Text>
          <TextInput
            key="easy-password-input"
            style={styles.input}
            placeholder="簡易パスワード（PIN）"
            secureTextEntry
            keyboardType="numeric"
            maxLength={6}
            value={easyPasswordInput}
            onChangeText={setEasyPasswordInput}
            editable={true}
          />
        </>
      ) : (
        <>
          <TextInput
            key="user-id-input"
            style={styles.input}
            placeholder="ユーザーID"
            value={userId}
            onChangeText={setUserId}
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="username"
            returnKeyType="next"
            onSubmitEditing={() => passwordInputRef.current?.focus()}
            editable={true}
          />
          <TextInput
            key="password-input"
            ref={passwordInputRef}
            style={styles.input}
            placeholder="パスワード"
            value={password}
            onChangeText={(text) => {
              console.log("Password input:", text.length, "chars");
              setPassword(text);
            }}
            secureTextEntry={true}
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="oneTimeCode"
            returnKeyType="done"
            onSubmitEditing={handleLogin}
            keyboardType="default"
            editable={true}
            importantForAutofill="no"
          />
        </>
      )}

      <Button
        title={loading ? "処理中..." : (isEasyLoginMode ? "簡易ログイン" : "ログイン")}
        color="#007AFF"
        onPress={handleLogin}
        disabled={loading}
      />

      {isEasyLoginMode && (
        <View style={{ marginTop: 10 }}>
          <Button
            title="別のアカウントで通常ログイン"
            color="#A9A9A9"
            onPress={() => {
              setIsEasyLoginMode(false);
              setUserId("");
              setPassword("");
              setEasyPasswordInput("");
            }}
          />
        </View>
      )}

      <View style={{ marginTop: 20 }}>
        <Button
          title="← 端末選択に戻る"
          color="#999"
          onPress={() => router.back()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 30,
    textAlign: "center",
    color: "#007AFF",
  },
  input: {
    height: 50,
    borderColor: "#ccc",
    borderWidth: 1,
    marginBottom: 15,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  easyLoginText: {
    textAlign: "center",
    marginBottom: 15,
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "600",
  },
});
