import { Link } from 'expo-router';
import { StyleSheet, View, Text } from 'react-native';
import { TravelTheme } from '../constants/TravelTheme';

const T = TravelTheme.colors;

export default function ModalScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Travel·Lingua Pop Modal</Text>
        <Link href="/" dismissTo style={styles.link}>
          <Text style={styles.linkText}>Return Home →</Text>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: T.cream,
  },
  card: {
    backgroundColor: T.white,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: T.slate,
    padding: 24,
    alignItems: 'center',
    ...TravelTheme.shadows.popMd,
  },
  title: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 22,
    color: T.slate,
  },
  link: {
    marginTop: 18,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  linkText: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 14,
    color: T.slate,
  },
});
