import { router } from "expo-router";
import { getDatabase, ref, set } from "firebase/database";
import React, { useState } from "react";
import { Alert, Button, StyleSheet, Text, TextInput, View } from "react-native";
import { app } from "../../firebaseConfig";

export default function ClientAddScreen() {
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCreateUser = async () => {
    if (!newUsername.trim() || !newPassword.trim()) {
      Alert.alert("エラー", "ユーザー名とパスワードを入力してください。");
      return;
    }

    try {
      setLoading(true);
      const db = getDatabase(app);
      const userRef = ref(db, `users/${newUsername}`);

      // Firebase に書き込み
      await set(userRef, { password: newPassword });

      Alert.alert("成功", `ユーザー「${newUsername}」を作成しました。`);
      setNewUsername("");
      setNewPassword("");

      // ✅ 登録後に管理者トップ（index.tsx）へ戻る
      router.replace("/management");
    } catch (error) {
      console.error("Firebase error:", error);
      Alert.alert("エラー", "ユーザー作成に失敗しました。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>新規ユーザー作成</Text>

      <TextInput
        style={styles.input}
        placeholder="ユーザー名"
        value={newUsername}
        onChangeText={setNewUsername}
        autoCapitalize="none"
      />

      <TextInput
        style={styles.input}
        placeholder="パスワード"
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
      />

      <Button
        title={loading ? "作成中..." : "ユーザー作成"}
        onPress={handleCreateUser}
        disabled={loading}
        color="#800080"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#fff",
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#000080",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
  },
});
