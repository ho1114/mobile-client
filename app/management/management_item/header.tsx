// header.tsx
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface HeaderProps {
  currentPageLink: string;
}

const Header: React.FC<HeaderProps> = ({ currentPageLink }) => {
  let pageName: string;
  let iconName: keyof typeof Ionicons.glyphMap = 'home';

  if (currentPageLink === 'index.tsx') {
    pageName = 'ホーム';
    iconName = 'home';
  } else if (currentPageLink === 'monitor.tsx') {
    pageName = '監視';
    iconName = 'videocam';
  } else if (currentPageLink === 'manager_lostitem_list.tsx') {
    pageName = '落とし物管理';
    iconName = 'search';
  } else if (currentPageLink === 'ma_screen.tsx') {
    pageName = '住人管理';
    iconName = 'people';
  } else if (currentPageLink === 'lostitem_registration.tsx') {
    pageName = '落とし物登録';
    iconName = 'add-circle';
  } else if (currentPageLink === 'lostitem_registration_result.tsx') {
    pageName = '落とし物登録';
    iconName = 'add-circle';
  } else if (currentPageLink === 'lostitem_delete.tsx') {
    pageName = '落とし物削除';
    iconName = 'trash';
  } else if (currentPageLink === 'lostitem_delete_result.tsx') {
    pageName = '落とし物削除';
    iconName = 'trash';
  } else if (currentPageLink === 'resident_registration.tsx') {
    pageName = '住人管理';
    iconName = 'person-add';
  } else if (currentPageLink === 'resident_list.tsx') {
    pageName = '住人管理';
    iconName = 'people';
  } else if (currentPageLink === 'resident_registration_result.tsx') {
    pageName = '住人管理';
    iconName = 'people';
  } else if (currentPageLink === 'resident_detail.tsx') {
    pageName = '住人管理';
    iconName = 'person';
  } else if (currentPageLink === 'resident_update.tsx') {
    pageName = '住人管理';
    iconName = 'create';
  } else if (currentPageLink === 'resident_delete.tsx') {
    pageName = '住人管理';
    iconName = 'person-remove';
  } else if (currentPageLink === 'contact_list.tsx') {
    pageName = 'お問い合わせ確認';
    iconName = 'chatbubbles';
  } else if (currentPageLink === 'contact_reply.tsx') {
    pageName = 'お問い合わせ確認';
    iconName = 'chatbubble-ellipses';
  } else if (currentPageLink === 'apply_request_confirm.tsx') {
    pageName = '申請確認';
    iconName = 'document-text';
  } else if (currentPageLink === 'send.tsx') {
    pageName = 'お知らせ送信';
    iconName = 'notifications';
  } else if (currentPageLink === 'anomaly_resolve_confirm.tsx') {
    pageName = '異常通知解除確認';
    iconName = 'notifications';
  } else {
    pageName = currentPageLink.replace('.tsx', '');
    iconName = 'document';
  }

  return (
    <View style={styles.headerWrapper}>
      <LinearGradient
        colors={['#7C3AED', '#8B5CF6', '#A78BFA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        {/* 装飾的な円 */}
        <View style={styles.decorativeCircle1} />
        <View style={styles.decorativeCircle2} />

        <View style={styles.headerContent}>
          <View style={styles.iconCircle}>
            <Ionicons name={iconName} size={24} color="#fff" />
          </View>
          <Text style={styles.headerText}>{pageName}</Text>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  headerWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    height: 60,
  },
  header: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -30,
    right: 100,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -40,
    left: 150,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  headerText: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    letterSpacing: 1,
  },
});

export default Header;