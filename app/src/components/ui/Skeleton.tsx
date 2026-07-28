import { View } from 'react-native';

type Props = { height?: number; width?: number | `${number}%` };

/**
 * Placeholder for content being retrieved. Static rather than animated: a
 * shimmer would be the only animation in the release and animating opacity on a
 * list of these is the classic way to lose frames for no information gained.
 */
export function Skeleton({ height = 16, width = '100%' }: Props) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      className="rounded-md bg-skeleton"
      style={{ height, width }}
    />
  );
}
