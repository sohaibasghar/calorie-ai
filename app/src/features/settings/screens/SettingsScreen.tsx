import { Pressable, Text, View } from 'react-native';

import { Card, Screen } from '../../../components/ui';
import { HIT_SLOP_MIN } from '../../../theme';
import { useAppearance } from '../hooks/useAppearance';

/**
 * Settings, which in this release means the appearance control (FR-032).
 *
 * The rows are Pressables with `radio` semantics rather than a Switch: there are
 * three states, and a two-state control cannot express "match device" — the state
 * that has to be reachable, since it is the default.
 */
export function SettingsScreen() {
  const appearance = useAppearance();

  return (
    <Screen edges={{ top: false }}>
      <Text className="text-3xl font-semibold text-text-primary">
        Appearance
      </Text>
      <Text className="text-base text-text-secondary">
        Currently showing {appearance.resolvedLabel.toLowerCase()}.
      </Text>

      <Card>
        <View className="gap-1">
          {appearance.options.map(option => {
            const selected = option.value === appearance.preference;

            return (
              <Pressable
                key={option.value}
                onPress={() => appearance.setPreference(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={option.label}
                accessibilityHint={option.hint}
                style={{ minHeight: HIT_SLOP_MIN }}
                className="flex-row items-center justify-between rounded-lg px-2"
              >
                <View className="flex-1 pr-3">
                  <Text className="text-base text-text-primary">
                    {option.label}
                  </Text>
                  <Text className="text-sm text-text-muted">{option.hint}</Text>
                </View>

                {/*
                  Not a tick glyph: the release ships no icon set, and a bare
                  Unicode check renders differently on each platform. A filled
                  ring is drawn from tokens and is correct in both appearances.
                */}
                <View
                  className={`h-5 w-5 rounded-full border-2 ${
                    selected
                      ? 'border-accent bg-accent'
                      : 'border-border-strong'
                  }`}
                />
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Text className="text-sm text-text-muted">
        Your choice is kept on this device and applies the next time you open
        the app.
      </Text>
    </Screen>
  );
}
