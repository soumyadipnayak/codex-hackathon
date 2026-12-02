import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useBrandPalette } from '@/hooks/use-brand-palette';

export function ProfileAvatar({ initials, urls }: { initials: string; urls: string[] }) {
  const colors = useBrandPalette();
  const [index, setIndex] = useState(0);
  const [displayedImage, setDisplayedImage] = useState<string>();
  const uri = urls[index];

  return (
    <View style={[styles.avatar, { backgroundColor: colors.softGreen }]}>
      {(!uri || displayedImage !== uri) && (
        <Text style={[styles.initials, { color: colors.ink }]} accessible={false}>
          {initials}
        </Text>
      )}
      {uri && (
        <Image
          key={uri}
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          accessible={false}
          onDisplay={() => setDisplayedImage(uri)}
          onError={() => setIndex(index + 1)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 48, height: 48, borderRadius: 24, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  initials: { fontSize: 15, fontWeight: '700' },
});
