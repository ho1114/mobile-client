// app/components/PersonalQRCodeDisplay.tsx
import CryptoJS from "crypto-js"; // ✅ サブモジュールを使わずに全体import
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

// ⚠️ 実際の運用では秘密鍵は安全に保管してください（例：Remote Config やバックエンド側で生成）
const QR_SECRET_KEY = "my-super-secret-key-that-should-be-very-long-and-random";

// ✅ 安定した署名生成関数
const generateSignature = (data: string): string => {
  // HMAC-SHA256 + Hexエンコードで署名を生成
  return CryptoJS.HmacSHA256(data, QR_SECRET_KEY).toString(CryptoJS.enc.Hex);
};

export default function PersonalQRCodeDisplay() {
  const [personalQrCodeValue, setPersonalQrCodeValue] = useState<string>("");
  const router = useRouter();

  useEffect(() => {
    const data = { type: "single", people: 1 };
    const dataString = JSON.stringify(data);
    const signature = generateSignature(dataString);
    const signedData = { payload: dataString, signature };
    setPersonalQrCodeValue(JSON.stringify(signedData));
  }, []);

  const handlePressQRCode = () => {
    if (!personalQrCodeValue) return;
    router.push({
      pathname: "/client/large_qrcode",
      params: { qrValue: personalQrCodeValue },
    });
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handlePressQRCode}>
      <Text style={styles.title}>個人用QRコード</Text>
      <View style={styles.qrCodeContainer}>
        {personalQrCodeValue ? (
          <QRCode value={personalQrCodeValue} size={150} />
        ) : (
          <Text>QRコード生成中...</Text>
        )}
        <Text style={styles.qrCodeLabel}>タップして拡大</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginVertical: 20,
    padding: 15,
    backgroundColor: "#fff",
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
  },
  qrCodeContainer: {
    alignItems: "center",
  },
  qrCodeLabel: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
  },
});
