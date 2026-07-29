import { Text, View } from 'react-native';

import { Screen } from '../components/ui';

/**
 * Placeholder destinations for the shell (FR-037).
 *
 * The shell must be complete and navigable now — that is what US3 delivers — but
 * this release contains **no food, meal, camera, or nutrition capability**. Each
 * placeholder names the feature that will fill it, so an empty screen reads as
 * planned rather than broken.
 */
function Placeholder({
  title,
  arrivesWith,
}: {
  title: string;
  arrivesWith: string;
}) {
  return (
    <Screen edges={{ top: false }}>
      <View className="flex-1 items-center justify-center gap-2">
        <Text className="text-2xl font-semibold text-text-primary">
          {title}
        </Text>
        <Text className="text-center text-base text-text-secondary">
          Arrives with {arrivesWith}.
        </Text>
      </View>
    </Screen>
  );
}

export const TodayScreen = () => (
  <Placeholder title="Today" arrivesWith="003-daily-log" />
);
export const StatsScreen = () => (
  <Placeholder title="Stats" arrivesWith="007-stats-dashboard" />
);
export const CaptureScreen = () => (
  <Placeholder title="Capture" arrivesWith="004-photo-upload" />
);
/** Replaced by the real profile screen in T081 — the reference vertical slice. */
export const ProfilePlaceholderScreen = () => (
  <Placeholder title="Profile" arrivesWith="T081, the reference slice" />
);
/** Replaced by the real settings screen in T088, which adds the appearance control. */
export const SettingsPlaceholderScreen = () => (
  <Placeholder title="Settings" arrivesWith="T088, the appearance control" />
);
export const GoalsScreen = () => (
  <Placeholder title="Goals" arrivesWith="010-weight-planning" />
);
export const FoodDatabaseScreen = () => (
  <Placeholder title="Food database" arrivesWith="002-food-catalog" />
);
export const ExportScreen = () => (
  <Placeholder title="Export" arrivesWith="a later release" />
);
export const HelpScreen = () => (
  <Placeholder title="Help" arrivesWith="a later release" />
);
