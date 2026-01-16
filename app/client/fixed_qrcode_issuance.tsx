// app/client/fixed_qrcode_issuance.tsx
import { Ionicons } from '@expo/vector-icons';
import CryptoJS from 'crypto-js';
import { LinearGradient } from 'expo-linear-gradient';
import * as MediaLibrary from 'expo-media-library';
import { Stack, useRouter } from 'expo-router';
import { get, onValue, push, ref, remove, set, update } from 'firebase/database';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { captureRef } from 'react-native-view-shot';
import { db } from '../../firebaseConfig';
import { getUserSession } from '../userSession';
import Header from './resident_item/header';

// index.tsxと同じ秘密鍵を使用
const QR_SECRET_KEY = "my-super-secret-key-that-should-be-very-long-and-random";

// index.tsxと同じ署名生成関数
const generateSignature = (data: string) => {
  return CryptoJS.HmacSHA256(data, QR_SECRET_KEY).toString();
};

export default function FixedQRCodeIssuance() {
  const router = useRouter();
  const [residentCount, setResidentCount] = useState(0);
  const [activeQRs, setActiveQRs] = useState(0);
  const [fixedQRs, setFixedQRs] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [qrName, setQrName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string>('');
  const qrRefs = useRef<{ [key: string]: View | null }>({});
  const [enlargedId, setEnlargedId] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const session = await getUserSession();
      if (!session?.userId || session.role !== 'resident') {
        Alert.alert('エラー', 'ログインが必要です');
        router.replace('/');
        return;
      }
      setUserId(session.userId);

      const userRef = ref(db, `users/resident/${session.userId}`);
      const snapshot = await get(userRef);
      if (snapshot.exists()) {
        const data = snapshot.val();
        setResidentCount(data.residentCount || 0);
      }

      const qrsRef = ref(db, `users/resident/${session.userId}/fixedQRCodes`);
      const unsubscribe = onValue(qrsRef, (snap) => {
        const data = snap.val() || {};
        const list = Object.entries(data).map(([id, val]: any) => ({
          id,
          ...val,
        }));
        setFixedQRs(list);
        setActiveQRs(list.filter(q => q.isActive).length);
      });

      return () => unsubscribe();
    };
    init();
  }, [router]);

  const canIssueMore = activeQRs < residentCount;

  const generateFixedQR = async () => {
    if (!qrName.trim()) {
      Alert.alert('エラー', 'QRコードの名前を入力してください');
      return;
    }
    if (!canIssueMore) {
      Alert.alert('上限', `発行上限は${residentCount}個です`);
      return;
    }

    // index.tsxと同じ構造でデータを作成
    const payload = {
      type: 'fixed',
      userId: userId,
      name: qrName.trim(),
      timestamp: Date.now(),
    };
    
    const payloadString = JSON.stringify(payload);
    const signature = generateSignature(payloadString);
    
    // index.tsxと同じ形式で署名付きデータを作成
    const signedData = {
      payload: payloadString,
      signature: signature
    };
    
    const qrValue = JSON.stringify(signedData);
    
    // デバッグ用ログ
    console.log('生成されたQRコードデータ:', {
      payload,
      payloadString,
      signature,
      qrValue: qrValue.substring(0, 100) + '...'
    });

    const newRef = push(ref(db, `users/resident/${userId}/fixedQRCodes`));
    await set(newRef, {
      name: qrName.trim(),
      qrValue,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    setQrName('');
    setShowForm(false);
    Alert.alert('発行完了', `${qrName.trim()}用のQRコードを発行しました`);
  };

  const toggleActive = async (id: string, current: boolean) => {
    await update(ref(db, `users/resident/${userId}/fixedQRCodes/${id}`), {
      isActive: !current,
    });
  };

  const deleteQR = async (id: string) => {
    Alert.alert('削除', 'このQRコードを完全に削除しますか?', [
      { text: 'キャンセル' },
      { text: '削除', style: 'destructive', onPress: async () => {
        await remove(ref(db, `users/resident/${userId}/fixedQRCodes/${id}`));
      }},
    ]);
  };

  const startEdit = (id: string, name: string) => {
    setEditingId(id);
    setQrName(name);
    setShowForm(true);
  };

  const saveEdit = async () => {
    if (!editingId || !qrName.trim()) return;
    
    // 名前を変更した場合、QRコードも再生成
    const payload = {
      type: 'fixed',
      userId: userId,
      name: qrName.trim(),
      timestamp: Date.now(),
    };
    
    const payloadString = JSON.stringify(payload);
    const signature = generateSignature(payloadString);
    const signedData = {
      payload: payloadString,
      signature: signature
    };
    const qrValue = JSON.stringify(signedData);
    
    await update(ref(db, `users/resident/${userId}/fixedQRCodes/${editingId}`), {
      name: qrName.trim(),
      qrValue,
      payload: payloadString,
      signature: signature,
    });
    
    setEditingId(null);
    setQrName('');
    setShowForm(false);
  };

  const downloadQR = async (id: string, name: string) => {
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync(false);
      if (status !== 'granted') {
        Alert.alert('権限エラー', '写真へのアクセス許可が必要です');
        return;
      }

      setEnlargedId(id);

      const viewRef = qrRefs.current[id];
      if (!viewRef) {
        setEnlargedId(null);
        Alert.alert('エラー', 'QRコードが見つかりません');
        return;
      }

      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 1,
      });

      const asset = await MediaLibrary.createAssetAsync(uri);
      await MediaLibrary.createAlbumAsync('QRコード', asset, false);

      setTimeout(() => {
        setEnlargedId(null);
        Alert.alert('保存完了', `${name}のQRコードを端末に保存しました`);
      }, 1500);

    } catch (error) {
      setEnlargedId(null);
      console.error('ダウンロードエラー:', error);
      Alert.alert('エラー', '保存に失敗しました');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <Header />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          style={styles.content}
        >
          <View style={styles.gradientBackground}>
            <View style={styles.gradientBlue1} />
            <View style={styles.gradientBlue2} />
            <View style={styles.gradientIndigo} />
          </View>

          <View style={styles.contentContainer}>
            <View style={styles.headerCard}>
              <Text style={styles.pageTitle}>固定QRコード管理</Text>
              <Text style={styles.pageSubtitle}>印刷用の固定QRコードを発行・管理できます</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={styles.summaryContent}>
                <View>
                  <Text style={styles.summaryLabel}>有効QR</Text>
                  <Text style={styles.summaryValue}>{activeQRs} / {residentCount} 個</Text>
                </View>
                <TouchableOpacity 
                  style={[styles.addButton, !canIssueMore && styles.addButtonDisabled]}
                  onPress={() => { setEditingId(null); setQrName(''); setShowForm(true); }}
                  disabled={!canIssueMore}
                >
                  <Ionicons name="add-circle-outline" size={24} color={canIssueMore ? "#FFF" : "#999"} />
                  <Text style={[styles.addButtonText, !canIssueMore && styles.addButtonTextDisabled]}>新規発行</Text>
                </TouchableOpacity>
              </View>
            </View>

            {fixedQRs.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="qr-code-outline" size={60} color="#1E40AF" />
                <Text style={styles.noData}>まだQRコードを発行していません</Text>
                <Text style={styles.noDataSub}>家族用や印刷用のQRコードを発行できます</Text>
              </View>
            ) : (
              fixedQRs.map((qr) => (
                <View key={qr.id} style={[styles.qrCard, !qr.isActive && styles.inactiveCard]}>
                  <View style={styles.qrHeader}>
                    <Text style={styles.qrName}>{qr.name}</Text>
                    <View style={[styles.statusBadge, qr.isActive ? styles.activeBadge : styles.disabledBadge]}>
                      <Text style={styles.statusText}>
                        {qr.isActive ? '有効' : '無効'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.qrActions}>
                    <TouchableOpacity 
                      style={[styles.actionButton, qr.isActive ? styles.deactivateButton : styles.activateButton]}
                      onPress={() => toggleActive(qr.id, qr.isActive)}
                    >
                      <Text style={styles.actionButtonText}>
                        {qr.isActive ? '無効化' : '有効化'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.editButton]}
                      onPress={() => startEdit(qr.id, qr.name)}
                    >
                      <Text style={styles.actionButtonText}>編集</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.deleteButton]}
                      onPress={() => deleteQR(qr.id)}
                    >
                      <Text style={styles.actionButtonText}>削除</Text>
                    </TouchableOpacity>
                  </View>

                  {qr.isActive ? (
                    <>
                      <View
                        collapsable={false}
                        ref={(ref) => {
                          if (ref) {
                            qrRefs.current[qr.id] = ref;
                          }
                        }}
                        style={[
                          styles.qrWrapper,
                          enlargedId === qr.id && styles.qrWrapperEnlarged,
                        ]}
                      >
                        <TouchableOpacity
                          style={styles.qrCodeContainer}
                          onPress={() => router.push({
                            pathname: "/client/large_qrcode",
                            params: { qrValue: qr.qrValue },
                          })}
                        >
                          <QRCode
                            value={qr.qrValue}
                            size={enlargedId === qr.id ? 180 : 120}
                          />
                        </TouchableOpacity>
                      </View>
                      <TouchableOpacity
                        style={styles.downloadButtonContainer}
                        onPress={() => downloadQR(qr.id, qr.name)}
                      >
                        <LinearGradient
                          colors={['#1E40AF', '#3B82F6']}
                          start={{x: 0, y: 0}}
                          end={{x: 1, y: 0}}
                          style={styles.downloadButton}
                        >
                          <Ionicons name="download-outline" size={20} color="#FFF" />
                          <Text style={styles.downloadButtonText}>ダウンロード</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    </>
                  ) : null}
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </View>

      <Modal visible={showForm} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingId ? 'QRコード名を編集' : '新規QRコード発行'}
            </Text>
            <Text style={styles.modalDescription}>
              {editingId ? 'QRコードの表示名を変更します' : '家族用や印刷用のQRコードを発行します'}
            </Text>
            <TextInput
              style={styles.input}
              value={qrName}
              onChangeText={setQrName}
              placeholder="例: 長女、次女、おじいちゃん"
              placeholderTextColor="#64748B"
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => { setShowForm(false); setEditingId(null); setQrName(''); }}
              >
                <Text style={styles.cancelButtonText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={editingId ? saveEdit : generateFixedQR}
              >
                <Text style={styles.confirmButtonText}>
                  {editingId ? "保存" : "発行"}
                </Text>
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
    backgroundColor: "#1E40AF",
    opacity: 0.4,
  },
  gradientBlue2: {
    position: "absolute",
    top: 50,
    right: -80,
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: "#3B82F6",
    opacity: 0.5,
  },
  gradientIndigo: {
    position: "absolute",
    bottom: -100,
    left: "30%",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "#7C3AED",
    opacity: 0.45,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  headerCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1E40AF",
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  pageSubtitle: {
    fontSize: 14,
    color: "#64748B",
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  summaryCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  summaryContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 4,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E40AF',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
  },
  addButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },
  addButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  addButtonTextDisabled: {
    color: '#64748B',
  },
  emptyState: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 24,
    padding: 40,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    alignItems: 'center',
  },
  noData: {
    textAlign: 'center',
    color: '#1E40AF',
    marginTop: 16,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  noDataSub: {
    textAlign: 'center',
    color: '#64748B',
    marginTop: 8,
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  qrCard: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  inactiveCard: {
    opacity: 0.6,
    backgroundColor: 'rgba(241, 245, 249, 0.95)',
  },
  qrHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  qrName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  activeBadge: {
    backgroundColor: '#1dafdfff',
  },
  disabledBadge: {
    backgroundColor: '#ef4466ff',
  },
  statusText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  qrActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  actionButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  deactivateButton: {
    backgroundColor: '#ef4466ff',
  },
  activateButton: {
    backgroundColor: '#1dc8dfff',
  },
  editButton: {
    backgroundColor: '#3B82F6',
  },
  deleteButton: {
    backgroundColor: '#64748B',
  },
  actionButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  qrWrapper: {
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    marginBottom: 12,
  },
  qrWrapperEnlarged: {
    padding: 20,
    backgroundColor: '#E0F2FE',
    borderWidth: 2,
    borderColor: '#1E40AF',
  },
  qrCodeContainer: {
    alignItems: 'center',
    padding: 10,
  },
  downloadButtonContainer: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  downloadButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    width: '88%',
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  modalDescription: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    fontSize: 16,
    backgroundColor: '#F1F5F9',
    color: '#1E40AF',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#E5E7EB',
  },
  confirmButton: {
    backgroundColor: '#1E40AF',
  },
  cancelButtonText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  confirmButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});