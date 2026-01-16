import CryptoJS from 'crypto-js';
import { get, getDatabase, ref } from 'firebase/database';
import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { app } from '../../../firebaseConfig'; // パスを調整
import { getUserSession } from '../../userSession'; // Index.tsxと同じパスを調整

const QR_SECRET_KEY = "my-super-secret-key-that-should-be-very-long-and-random";

interface PersonalQRCodeDisplayProps {
  size?: number; // これでTypeScriptエラーが解決
}

const PersonalQRCodeDisplay: React.FC<PersonalQRCodeDisplayProps> = ({ size = 200 }) => {
  const [qrValue, setQrValue] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const db = getDatabase(app);

  const generateSignature = (data: string): string => {
    return CryptoJS.HmacSHA256(data, QR_SECRET_KEY).toString();
  };

  useEffect(() => {
    const fetchAndGenerateQR = async () => {
      try {
        setLoading(true);
        const session = await getUserSession();
        if (!session?.userId || !session?.role) {
          setQrValue('');
          setLoading(false);
          return;
        }
        const { userId, role } = session;
        const userRef = ref(db, `users/${role}/${userId}`);
        const snapshot = await get(userRef);
        if (snapshot.exists()) {
          const data = snapshot.val();
          // qrcode.tsxのsingle生成を基に、ユーザー固有データを追加
          const payload = {
            type: 'single',
            people: 1,
            userId,
            role,
            name: data.name || 'ゲスト',
            timestamp: new Date().toISOString()
          };
          const payloadString = JSON.stringify(payload);
          const signature = generateSignature(payloadString);
          const signedData = { payload: payloadString, signature };
          setQrValue(JSON.stringify(signedData));
        } else {
          setQrValue('');
        }
      } catch (error) {
        console.error('QR生成エラー:', error);
        setQrValue('');
      } finally {
        setLoading(false);
      }
    };
    fetchAndGenerateQR();
  }, [db]);

  if (loading) {
    return (
      <View style={[styles.container, { width: size, height: size }]}>
        <Text style={styles.loadingText}>生成中...</Text>
      </View>
    );
  }

  if (!qrValue) {
    return (
      <View style={[styles.container, { width: size, height: size }]}>
        <Text style={styles.errorText}>QR未生成</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <QRCode value={qrValue} size={size - 32} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: 'rgba(129, 212, 250, 0.3)',
  },
  loadingText: {
    fontSize: 14,
    color: '#81D4FA',
    fontWeight: '600',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  errorText: {
    fontSize: 14,
    color: '#FF6B6B',
    fontWeight: '600',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});

export default PersonalQRCodeDisplay;