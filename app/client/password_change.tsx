import { useRouter } from "expo-router";
import { equalTo, get, getDatabase, orderByChild, query, ref, update } from "firebase/database";
import React, { useEffect, useState } from "react";
import { Alert, Button, StyleSheet, Text, TextInput, View } from "react-native";
import { app } from "../../firebaseConfig";
import { getUserSession } from "../userSession";

export default function PasswordChange() {
  const db = getDatabase(app);
  const router = useRouter();

  const [role, setRole] = useState<string | null>(null);
  const [firebaseKey, setFirebaseKey] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    const init = async () => {
      const session = await getUserSession();
      if (!session?.userId || !session?.role) {
        Alert.alert("エラー", "ログイン情報がありません。再ログインしてください。");
        router.replace("/");
        return;
      }

      setRole(session.role);

      // 🔍 Firebaseキーを検索 (修正: クエリを使用して対象ユーザーのみを取得)
      try {
        const usersRef = ref(db, `users/${session.role}`);
        const q = query(usersRef, orderByChild("id"), equalTo(session.userId));
        
        get(q).then((snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.val();
            // クエリ結果はオブジェクト形式 { key: userObj } なのでキーを取得
            const keys = Object.keys(data);
            if (keys.length > 0) {
              setFirebaseKey(keys[0]);
            }
          }
        });
      } catch (error) {
        console.error("ユーザー情報の取得に失敗しました", error);
      }
    };
    init();
  }, [db, router]);

  const handleChangePassword = async () => {
    if (!firebaseKey || !role) {
      Alert.alert("エラー", "ユーザー情報が見つかりません。");
      return;
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("エラー", "すべての項目を入力してください。");
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert("エラー", "新しいパスワードが一致していません。");
      return;
    }

    try {
      const userRef = ref(db, `users/${role}/${firebaseKey}`);
      const snapshot = await get(userRef);

      if (!snapshot.exists()) {
        Alert.alert("エラー", "ユーザーが見つかりません。");
        return;
      }

      const userData = snapshot.val();

      if (userData.password !== currentPassword) {
        Alert.alert("エラー", "現在のパスワードが正しくありません。");
        return;
      }

      await update(userRef, { password: newPassword, updatedAt: new Date().toISOString() });

      Alert.alert("✅ 完了", "パスワードが正常に変更されました。");
      router.replace("/client"); // ✅ ログアウトせずクライアント画面へ戻る

    } catch (error) {
      console.error("パスワード変更エラー:", error);
      Alert.alert("エラー", "変更中に問題が発生しました。");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔒 パスワード変更</Text>
      <TextInput
        style={styles.input}
        placeholder="現在のパスワード"
        secureTextEntry
        value={currentPassword}
        onChangeText={setCurrentPassword}
      />
      <TextInput
        style={styles.input}
        placeholder="新しいパスワード"
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
      />
      <TextInput
        style={styles.input}
        placeholder="新しいパスワード（確認）"
        secureTextEntry
        value={confirmPassword}
        onChangeText={setConfirmPassword}
      />
      <Button title="変更する" color="#4B0082" onPress={handleChangePassword} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#fff" },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 30, textAlign: "center" },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 12, marginBottom: 15 },
});
