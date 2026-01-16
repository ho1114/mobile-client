import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, FlatList, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// 🚨 録画データをシミュレート (実際にはAPIから取得します)
// サーバーのセキュリティマネージャーが保存したログと関連付けられます
const DUMMY_RECORDS = [
    { id: '1', date: '2025/10/14', time: '10:30', reason: '許容人数超過 (4/2)', filename: 'footage_20251014_103000.mp4' },
    { id: '2', date: '2025/10/13', time: '18:15', reason: 'ドア開放超過', filename: 'footage_20251013_181500.mp4' },
    { id: '3', date: '2025/10/12', time: '09:00', reason: '許容人数超過 (3/1)', filename: 'footage_20251012_090000.mp4' },
    { id: '4', date: '2025/10/11', time: '22:45', reason: '許容人数超過 (5/3)', filename: 'footage_20251011_224500.mp4' },
    { id: '5', date: '2025/10/10', time: '13:00', reason: '許容人数超過 (2/1)', filename: 'footage_20251010_130000.mp4' },
];

// --- 共通コンポーネント: HeaderBar (シンプル版) ---
type HeaderBarProps = {
    title: string;
    onBack: () => void;
};

const HeaderBar: React.FC<HeaderBarProps> = ({ title, onBack }) => (
    <View style={headerStyles.container}>
        <TouchableOpacity onPress={onBack} style={headerStyles.backButton}>
            <Ionicons name="arrow-back-outline" size={30} color="white" />
        </TouchableOpacity>
        <Text style={headerStyles.title}>{title}</Text>
    </View>
);

const headerStyles = StyleSheet.create({
    container: {
        height: 100, 
        backgroundColor: '#0064B4', 
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 30,
    },
    title: {
        color: 'white',
        fontSize: 20,
        fontWeight: 'bold',
    },
    backButton: {
        position: 'absolute',
        left: 20,
        bottom: 15,
        zIndex: 10,
    }
});
// --------------------------------------------------


const RecordItem: React.FC<{ item: typeof DUMMY_RECORDS[0] }> = ({ item }) => {
    const handlePress = () => {
        // 実際にはここで動画再生画面に遷移し、動画URLを渡します
        Alert.alert(
            "動画再生",
            `録画ファイル:\n${item.filename}\n\n⚠️ このデモでは、動画ファイルの再生機能は実装されていません。`,
            [{ text: "OK" }]
        );
    };

    return (
        <TouchableOpacity style={itemStyles.card} onPress={handlePress}>
            <View style={itemStyles.left}>
                <Text style={itemStyles.dateText}>{item.date}</Text>
                <Text style={itemStyles.timeText}>{item.time}</Text>
            </View>
            <View style={itemStyles.center}>
                <Text style={itemStyles.reasonText}>{item.reason}</Text>
            </View>
            <Ionicons name="chevron-forward-outline" size={24} color="#888" />
        </TouchableOpacity>
    );
};

const itemStyles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 15,
        backgroundColor: 'white',
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        marginHorizontal: 10,
    },
    left: {
        width: 100,
        marginRight: 10,
    },
    center: {
        flex: 1,
    },
    dateText: {
        fontSize: 12,
        color: '#888',
    },
    timeText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    reasonText: {
        fontSize: 16,
        color: '#D32F2F', // 赤色で理由を強調
        fontWeight: '600',
    },
});


export default function RecordsScreen() {
    const router = useRouter();
    
    // 実際にはここでAPIを叩いて録画リストを取得します
    const [records, setRecords] = useState(DUMMY_RECORDS);

    return (
        <SafeAreaView style={styles.safeArea}>
            {/* HeaderBar をカスタマイズしてバックボタンを実装 */}
            <Stack.Screen options={{ headerShown: false }} /> 
            
            <HeaderBar 
                title="録画イベント一覧" 
                onBack={() => router.back()} // 戻るボタンで前の画面に戻る
            />

            <View style={styles.content}>
                <FlatList
                    data={records}
                    renderItem={({ item }) => <RecordItem item={item} />}
                    keyExtractor={item => item.id}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    content: {
        flex: 1,
        paddingTop: 10,
    },
});