import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type ListMenuButtonProps = {
  icon: string;
  text: string;
  onPress: () => void;
};

const ListMenuButton: React.FC<ListMenuButtonProps> = ({ icon, text, onPress }) => (
  <TouchableOpacity style={styles.menuButton} onPress={onPress}>
    <View style={styles.iconWrapper}>
      <Ionicons name={icon as any} size={30} color="#000" /> 
      {/* as any を付けることで Ionicons の型エラー回避 */}
    </View>
    <Text style={styles.buttonText}>{text}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  menuButton: { 
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 10,
    paddingVertical: 18,
    paddingHorizontal: 10,
    marginBottom: 10,
    borderWidth: 1, 
    borderColor: '#F0F0F0',
  },
  iconWrapper: { marginRight: 15, width: 40, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#333', marginLeft: 10 },
});

export default ListMenuButton;
