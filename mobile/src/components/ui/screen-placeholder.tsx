// // src/components/ui/screen-placeholder.tsx
// // A temporary "coming soon" screen, used until each real screen is built.
// import { StyleSheet, Text, View } from 'react-native';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';

// import { colors, fontSize, spacing } from '../../constants/design';

// type Props = { emoji: string; title: string; description: string };

// export function ScreenPlaceholder({ emoji, title, description }: Props) {
//   const insets = useSafeAreaInsets();

//   return (
//     <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
//       <Text style={styles.title}>{title}</Text>
//       <View style={styles.center}>
//         <Text style={styles.emoji}>{emoji}</Text>
//         <Text style={styles.heading}>Coming soon</Text>
//         <Text style={styles.description}>{description}</Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg },
//   title: { fontSize: fontSize.title, fontWeight: '800', color: colors.primary },
//   center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: spacing.xxl },
//   emoji: { fontSize: 56, marginBottom: spacing.md },
//   heading: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
//   description: {
//     fontSize: fontSize.body,
//     color: colors.textMuted,
//     textAlign: 'center',
//     marginTop: spacing.sm,
//     paddingHorizontal: spacing.xl,
//   },
// });