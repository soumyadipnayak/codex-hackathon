import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useBrandPalette } from '@/hooks/use-brand-palette';

export function ProfileAvatar({ initials, urls, size = 48 }: { initials: string; urls: string[]; size?: number }) {
  const colors = useBrandPalette();
  const [index, setIndex] = useState(0);
  const [displayedImage, setDisplayedImage] = useState<string>();
  const uri = urls[index];

  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.softGreen }]}>
      {(!uri || displayedImage !== uri) && (
        <Text style={[styles.initials, { color: colors.ink, fontSize: size * 15 / 48 }]} accessible={false}>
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
    overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  initials: { fontWeight: '700' },
});
