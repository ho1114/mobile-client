import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { limitToLast, onValue, orderByKey, query, ref } from 'firebase/database';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { database } from '../../firebaseConfig';
import Header from './management_item/header';
import Sidebar from './management_item/sidebar';

interface AlertData {
  key: string;
  timestamp_jst: string;
  net_count: number;
  max_capacity: number;
  status: string;
  video_storage_path?: string;
  image_base64?: string;
}

const AnimatedCard: React.FC<{
  children: React.ReactNode;
  onPress?: () => void;
}> = ({ children, onPress }) => {
  const scaleAnim = new Animated.Value(1);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
      speed: 50,
      bounciness: 10,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 10,
    }).start();
  };

  if (onPress) {
    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
          {children}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return <View>{children}</View>;
};

const RecordingViewer: React.FC = () => {
  const { adminId } = useLocalSearchParams();
  const [recordings, setRecordings] = useState<AlertData[]>([]);
  const [filteredRecordings, setFilteredRecordings] = useState<AlertData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<AlertData | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');

  const [cameraFilter, setCameraFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    setLoading(true);
    setError('');

    try {
      const alertsRef = ref(database, 'alerts');
      const alertsQuery = query(alertsRef, orderByKey(), limitToLast(100));

      const unsubscribe = onValue(
        alertsQuery,
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const alertsList: AlertData[] = Object.entries(data)
              .map(([key, value]: [string, any]) => ({
                key,
                ...value
              }))
              .filter(item => item.video_storage_path)
              .reverse();

            setRecordings(alertsList);
            setLoading(false);
          } else {
            setRecordings([]);
            setLoading(false);
          }
        },
        (error) => {
          console.error('Firebase読み込みエラー:', error);
          setError('データの読み込みに失敗しました');
          setLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (err) {
      console.error('Firebase接続エラー:', err);
      setError('Firebaseへの接続に失敗しました');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let filtered = [...recordings];

    if (cameraFilter !== 'all') {
      filtered = filtered.filter(rec => rec.status.includes(`CAM ${cameraFilter}`));
    }

    if (typeFilter === 'tailgating') {
      filtered = filtered.filter(rec => rec.status.includes('TAILGATING'));
    } else if (typeFilter === 'overlimit') {
      filtered = filtered.filter(rec => rec.status.includes('LIMIT REACHED'));
    }

    if (dateFilter) {
      filtered = filtered.filter(rec => rec.timestamp_jst.startsWith(dateFilter));
    }

    setFilteredRecordings(filtered);
  }, [recordings, cameraFilter, typeFilter, dateFilter]);

  const handleVideoPlay = async (recording: AlertData) => {
    setSelectedVideo(recording);
    if (recording.video_storage_path) {
      const storageUrl = `https://firebasestorage.googleapis.com/v0/b/fir-f6f2f.firebasestorage.app/o/${encodeURIComponent(recording.video_storage_path)}?alt=media`;
      setVideoUrl(storageUrl);
    }
  };

  const handleDownload = (recording: AlertData) => {
    if (recording.video_storage_path) {
      const storageUrl = `https://firebasestorage.googleapis.com/v0/b/fir-f6f2f.firebasestorage.app/o/${encodeURIComponent(recording.video_storage_path)}?alt=media`;
      // Note: React Nativeでは外部リンクを開く場合はLinkingを使用
      console.log('Download URL:', storageUrl);
    }
  };

  const extractCameraId = (status: string): string => {
    const match = status.match(/CAM (\d+)/);
    return match ? match[1] : 'N/A';
  };

  const isTailgating = (status: string): boolean => status.includes('TAILGATING');

  const formatDateTime = (timestamp: string): string => {
    return timestamp.replace('T', ' ').substring(0, 19);
  };

  const resetFilters = () => {
    setCameraFilter('all');
    setTypeFilter('all');
    setDateFilter('');
  };

  return (
    <>
      <Header currentPageLink="kansi.tsx" />
      <Sidebar adminId={adminId as string} />

      <View style={styles.mainContainer}>
        <LinearGradient
          colors={['#F9FAFB', '#F3F4F6', '#E5E7EB'] as const}
          style={styles.gradientBackground}
        >
          <View style={styles.decorativeCircle1} />
          <View style={styles.decorativeCircle2} />

          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.content}>
              {/* ヘッダーセクション */}
              <View style={styles.headerSection}>
                <Ionicons name="videocam" size={40} color="#8B5CF6" />
                <Text style={styles.pageTitle}>録画動画アーカイブ</Text>
              </View>
              <Text style={styles.subtitle}>アラート発生時に記録された動画を確認できます</Text>

              {/* エラー表示 */}
              {error ? (
                <View style={styles.errorContainer}>
                  <Ionicons name="alert-circle" size={24} color="#EF4444" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* フィルターカード */}
              <View style={styles.filterCard}>
                <View style={styles.filterHeader}>
                  <Ionicons name="options-outline" size={20} color="#8B5CF6" />
                  <Text style={styles.filterTitle}>検索フィルター</Text>
                </View>

                <View style={styles.filterRow}>
                  <View style={styles.filterGroup}>
                    <View style={styles.labelContainer}>
                      <Ionicons name="camera-outline" size={16} color="#8B5CF6" />
                      <Text style={styles.filterLabel}>カメラ</Text>
                    </View>
                    <View style={styles.pickerWrapper}>
                      <TextInput
                        style={styles.pickerInput}
                        value={cameraFilter === 'all' ? 'すべて' : `カメラ ${cameraFilter}`}
                        editable={false}
                      />
                    </View>
                  </View>

                  <View style={styles.filterGroup}>
                    <View style={styles.labelContainer}>
                      <Ionicons name="alert-circle-outline" size={16} color="#8B5CF6" />
                      <Text style={styles.filterLabel}>アラートタイプ</Text>
                    </View>
                    <View style={styles.pickerWrapper}>
                      <TextInput
                        style={styles.pickerInput}
                        value={
                          typeFilter === 'all' ? 'すべて' :
                          typeFilter === 'overlimit' ? '人数オーバー' : 'すり抜け'
                        }
                        editable={false}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.filterGroup}>
                  <View style={styles.labelContainer}>
                    <Ionicons name="calendar-outline" size={16} color="#8B5CF6" />
                    <Text style={styles.filterLabel}>日付</Text>
                  </View>
                  <TextInput
                    style={styles.dateInput}
                    value={dateFilter}
                    onChangeText={setDateFilter}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>

                <View style={styles.filterFooter}>
                  <Text style={styles.resultCount}>
                    {filteredRecordings.length} 件の録画が見つかりました
                  </Text>
                  <TouchableOpacity onPress={resetFilters}>
                    <Text style={styles.resetButton}>フィルターをリセット</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* 録画リスト */}
              {loading ? (
                <View style={styles.loadingContainer}>
                  <Ionicons name="hourglass-outline" size={48} color="#8B5CF6" />
                  <Text style={styles.loadingText}>読み込み中...</Text>
                </View>
              ) : filteredRecordings.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="videocam-off-outline" size={64} color="#9CA3AF" />
                  <Text style={styles.emptyText}>録画が見つかりませんでした</Text>
                </View>
              ) : (
                <View style={styles.gridContainer}>
                  {filteredRecordings.map((rec) => (
                    <AnimatedCard key={rec.key} onPress={() => handleVideoPlay(rec)}>
                      <View style={styles.recordingCard}>
                        <View style={styles.thumbnailContainer}>
                          {rec.image_base64 ? (
                            <Image
                              source={{ uri: `data:image/jpeg;base64,${rec.image_base64}` }}
                              style={styles.thumbnail}
                            />
                          ) : (
                            <View style={styles.thumbnailPlaceholder}>
                              <Ionicons name="play-circle" size={48} color="#9CA3AF" />
                            </View>
                          )}
                          <View style={[
                            styles.alertBadge,
                            isTailgating(rec.status) ? styles.tailgatingBadge : styles.overlimitBadge
                          ]}>
                            <Text style={styles.badgeText}>
                              {isTailgating(rec.status) ? 'すり抜け検知' : '人数超過'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.cardContent}>
                          <View style={styles.infoRow}>
                            <View style={styles.infoItem}>
                              <Ionicons name="camera" size={14} color="#8B5CF6" />
                              <Text style={styles.infoText}>カメラ {extractCameraId(rec.status)}</Text>
                            </View>
                            <View style={styles.infoItem}>
                              <Ionicons name="time" size={14} color="#8B5CF6" />
                              <Text style={styles.infoText}>
                                {formatDateTime(rec.timestamp_jst).split(' ')[1]}
                              </Text>
                            </View>
                          </View>

                          <Text style={styles.dateText}>
                            {formatDateTime(rec.timestamp_jst).split(' ')[0]}
                          </Text>

                          <View style={styles.countRow}>
                            <Ionicons name="people" size={16} color="#e31746ff" />
                            <Text style={styles.countText}>
                              人数: <Text style={styles.countValue}>{rec.net_count}</Text> / {rec.max_capacity}
                            </Text>
                          </View>

                          <View style={styles.buttonRow}>
                            <TouchableOpacity style={styles.playButton}>
                              <Ionicons name="play" size={16} color="#fff" />
                              <Text style={styles.playButtonText}>再生</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                              style={styles.downloadButton}
                              onPress={() => handleDownload(rec)}
                            >
                              <Ionicons name="download-outline" size={18} color="#6B7280" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </AnimatedCard>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          {/* モーダル再生 */}
          <Modal visible={!!selectedVideo} transparent animationType="fade">
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <View style={styles.modalTitleContainer}>
                    <Ionicons name="videocam" size={20} color="#8B5CF6" />
                    <Text style={styles.modalTitle}>
                      カメラ {selectedVideo ? extractCameraId(selectedVideo.status) : ''} - 
                      {selectedVideo ? formatDateTime(selectedVideo.timestamp_jst) : ''}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedVideo(null)}>
                    <Ionicons name="close-circle" size={28} color="#6B7280" />
                  </TouchableOpacity>
                </View>
                <View style={styles.videoContainer}>
                  <Text style={styles.videoPlaceholder}>
                    動画再生機能はWebビューで実装してください
                  </Text>
                  <Text style={styles.videoUrl}>{videoUrl}</Text>
                </View>
              </View>
            </View>
          </Modal>
        </LinearGradient>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    marginTop: 60,
    marginLeft: 240,
  },
  gradientBackground: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -100,
    right: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -150,
    left: -100,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(167, 139, 250, 0.08)',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    padding: 30,
    zIndex: 1,
  },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4B5563',
    marginLeft: 12,
    letterSpacing: 0.5,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 30,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 12,
    flex: 1,
  },
  filterCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  filterTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#8B5CF6',
    marginLeft: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  filterGroup: {
    flex: 1,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 6,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
  },
  pickerInput: {
    padding: 14,
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
  },
  dateInput: {
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    backgroundColor: '#F9FAFB',
    color: '#374151',
  },
  filterFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 92, 246, 0.1)',
  },
  resultCount: {
    fontSize: 13,
    color: '#6B7280',
  },
  resetButton: {
    fontSize: 13,
    color: '#8B5CF6',
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8B5CF6',
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  recordingCard: {
    width: 280,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.15)',
  },
  thumbnailContainer: {
    position: 'relative',
    height: 160,
    backgroundColor: '#F3F4F6',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  tailgatingBadge: {
    backgroundColor: '#EF4444',
  },
  overlimitBadge: {
    backgroundColor: '#F59E0B',
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  cardContent: {
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  dateText: {
    fontSize: 11,
    color: '#9CA3AF',
    marginBottom: 12,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  countText: {
    fontSize: 13,
    color: '#6B7280',
  },
  countValue: {
    fontWeight: '700',
    color: '#e31746ff',
    fontSize: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  playButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  playButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  downloadButton: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '100%',
    maxWidth: 800,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    flex: 1,
  },
  videoContainer: {
    padding: 20,
    backgroundColor: '#000',
    minHeight: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPlaceholder: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 12,
  },
  videoUrl: {
    color: '#9CA3AF',
    fontSize: 11,
  },
});

export default RecordingViewer;