import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { PixelCharacter, PixelPet } from './src/components/pixel';
import { PET_SPRITES } from './src/pixel/sprites.js';

// 홈 화면(DL-8)이 생기기 전까지 캐릭터 컴포넌트를 확인하는 임시 화면
export default function App() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>기본색</Text>
      <View style={styles.row}>
        <PixelCharacter parts={{ body: 'FEMALE', hair: 'BOB', outfit: 'TEE_FEMALE' }} scale={5} />
        <PixelCharacter parts={{ body: 'MALE', hair: 'SHORT', outfit: 'TEE_MALE', bottom: 'SHORTS' }} scale={5} />
      </View>

      <Text style={styles.title}>사용자 색</Text>
      <View style={styles.row}>
        <PixelCharacter
          parts={{ body: 'FEMALE', hair: 'BOB', outfit: 'TEE_FEMALE' }}
          colors={{ skinColor: '#C68642', hairColor: '#F2C14E', outfitColor: '#7FB3FF' }}
          scale={5}
        />
        <PixelCharacter
          parts={{ body: 'MALE', hair: 'SHORT', outfit: 'TEE_MALE', bottom: 'SHORTS' }}
          colors={{ skinColor: '#FFE4CC', hairColor: '#2B2B2B', outfitColor: '#FF8FA3' }}
          scale={5}
        />
      </View>

      <Text style={styles.title}>같은 조합 여러 번 (합성 1번)</Text>
      <View style={styles.row}>
        {[1, 2, 3, 4].map((n) => (
          <PixelCharacter key={n} parts={{ body: 'FEMALE', hair: 'BOB', outfit: 'TEE_FEMALE' }} scale={2} />
        ))}
      </View>

      <Text style={styles.title}>펫</Text>
      <View style={styles.row}>
        {Object.keys(PET_SPRITES).map((pet) => (
          <PixelPet key={pet} pet={pet} scale={3} />
        ))}
      </View>
      <StatusBar style="auto" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 64,
    paddingBottom: 32,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  title: {
    marginTop: 16,
    marginBottom: 8,
    fontWeight: 'bold',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
});
