import { Pressable } from 'react-native';

import { HIT_SLOP_MIN } from '../../theme';
import { Icons, type IconName } from './icons';

type Props = {
  icon: IconName;
  /** Spoken by assistive technology, so it names the action, not the shape. */
  label: string;
  onPress: () => void;
  /**
   * React Navigation passes its header tint to `headerLeft`/`headerRight`. Taking
   * it means the button matches the header title without this component knowing
   * which appearance is active (constitution XVI).
   */
  tintColor?: string;
};

/**
 * An icon button for a navigator header.
 *
 * Presentational: it takes an `onPress`, so it can live in the UI layer while the
 * navigator supplies the navigation action. A component that dispatched the action
 * itself would have to import from `navigation`, which the boundary rules forbid
 * and which would make it useless anywhere else.
 *
 * The padding is horizontal-only. A header has a fixed height, so vertical padding
 * cannot enlarge the target; `hitSlop` extends it past the visible bounds instead,
 * which is what gets a 24px glyph to a 44px touch area.
 */
export function HeaderIconButton({ icon, label, onPress, tintColor }: Props) {
  const Icon = Icons[icon];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={12}
      style={{ minWidth: HIT_SLOP_MIN }}
      className="items-center justify-center px-4"
    >
      <Icon color={tintColor} size={24} />
    </Pressable>
  );
}
