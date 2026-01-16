// resident_item/header.tsx
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Dimensions, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface HeaderProps {}

const HEADER_HEIGHT = 70; // index.tsx のカード感に合わせ高さを少し増やす
const { width } = Dimensions.get('window');

const Header: React.FC<HeaderProps> = () => {
  const router = useRouter();
  const pathname = usePathname();

  const getFileNameFromPath = (path: string): string => {
    if (!path || path === '/' || path === '') return 'index.tsx';
    const segments = path.split('/').filter(Boolean);
    const lastSegment = segments[segments.length - 1];

    const routeMap: { [key: string]: string } = {
      '': 'index.tsx',
      '/': 'index.tsx',
      'search_home': 'search_home.tsx',
      'osirase': 'osirase.tsx',
      'qrcode': 'qrcode.tsx',
      'apply_request_input': 'apply_request_input.tsx',
      'contact_send': 'contact_send.tsx',
    };

    return routeMap[path] || routeMap[lastSegment] || `${lastSegment}.tsx`;
  };

  const currentFile = getFileNameFromPath(pathname);
  const isHome = currentFile === 'index.tsx';

  const getPageName = (file: string): string => {
    const map: { [key: string]: string } = {
      'client.tsx': 'ホーム',
      'search_home.tsx': '落とし物検索',
      'osirase.tsx': 'お知らせ',
      'qrcode.tsx': 'QRコード生成',
      'apply_request_input.tsx': '受け取り申請',
      'contact_send.tsx': 'お問い合わせ',
      'fixed_qrcode_issuance.tsx': '紙印刷用QRコード発行',
      'number_input.tsx': '宅配など入場用',
      'large_qrcode.tsx': 'QRコード拡大',
      'kansi.tsx': '異常感知記録',
    };

    if (map[file]) return map[file];

    return file
      .replace('.tsx', '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const pageName = getPageName(currentFile);

  const handleGoBack = () => {
    router.replace('/client');
  };

  return (
    <>
      {/* ヘッダー本体：index.tsx のカードスタイルに統一 */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          {/* 戻るボタン：iconCircle 風の丸い水色背景 */}
          {!isHome && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleGoBack}
              activeOpacity={0.8}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            >
              <View style={styles.backIconCircle}>
                <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          )}

          {/* タイトル：中央揃え、太字、紫 */}
          <View style={[styles.titleContainer, !isHome && styles.titleWithBack]}>
            <Text style={styles.headerText} numberOfLines={1}>
              {pageName}
            </Text>
          </View>
        </View>
      </View>

      {/* 下部スペーサー：コンテンツがヘッダーに隠れないように */}
      <View style={styles.headerSpacer} />
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    height: HEADER_HEIGHT,
    backgroundColor: 'rgba(255, 255, 255, 0.95)', // indexのカードと同じ半透明白
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    shadowColor: '#5774c2ff',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(179, 157, 219, 0.3)',
    zIndex: 1000,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
  },
  backButton: {
    marginRight: 12,
  },
  backIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#81D4FA', // indexのアイコンと同じ水色
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#5957c2ff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingRight: 50, // 戻るボタン分の余白
  },
  titleWithBack: {
    paddingRight: 0,
    paddingLeft: 12,
  },
  headerText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#353db1ff', // indexと同じ濃い紫
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    letterSpacing: 0.5,
  },
  headerSpacer: {
    height: HEADER_HEIGHT,
    width: '100%',
  },
});

export default Header;