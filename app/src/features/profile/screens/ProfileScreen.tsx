import { useEffect, useRef } from 'react';
import { Text, View } from 'react-native';

import { useToast } from '../../../components/ToastHost';
import { Button, Card, Input, Screen, Skeleton } from '../../../components/ui';
import { useProfile } from '../hooks/useProfile';

/**
 * The reference vertical slice: screen → feature hook → query hook → service
 * (Principle I). It imports exactly one feature hook, plus UI components.
 *
 * Also where the failure contract is demonstrated end to end (US4): a save that
 * cannot reach the server reports itself, offers a retry, and leaves the heading
 * showing the value the server actually holds.
 */
export function ProfileScreen() {
  const profile = useProfile();
  const showToast = useToast();

  // Surfacing lives in the screen because a feature hook may not import UI
  // (Principle I, enforced by the boundaries rule). The ref stops the same
  // failure re-announcing on every unrelated re-render.
  const announced = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (profile.saveError && profile.saveError !== announced.current) {
      announced.current = profile.saveError;
      showToast({
        text: profile.saveError,
        tone: 'danger',
        onRetry: profile.canRetry ? profile.save : undefined,
      });
    }
    if (!profile.saveError) {
      announced.current = undefined;
    }
  }, [profile.saveError, profile.canRetry, profile.save, showToast]);

  // Cache-first: only shown when there is genuinely nothing stored to render
  // (FR-022). A background refresh over cached content must not blank the screen.
  if (profile.isLoading) {
    return (
      <Screen edges={{ top: false, bottom: false }}>
        <Skeleton height={32} width="60%" />
        <Skeleton height={20} width="80%" />
        <Skeleton height={140} />
      </Screen>
    );
  }

  if (profile.loadError) {
    return (
      <Screen edges={{ top: false, bottom: false }}>
        <Text className="text-2xl font-semibold text-text-primary">
          Profile unavailable
        </Text>
        <Text className="text-base text-text-secondary">
          {profile.loadError}
        </Text>
        {/* refetch returns a promise; the result is handled by the query state,
            so it is deliberately not awaited here. */}
        <Button
          label="Try again"
          onPress={() => {
            profile.reload().catch(() => undefined);
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen edges={{ top: false, bottom: false }}>
      {/* Reads the stored value, never the draft — see useProfile. */}
      <Text className="text-3xl font-semibold text-text-primary">
        {profile.displayName}
      </Text>
      <Text className="text-base text-text-secondary">{profile.email}</Text>

      <Card>
        <View className="gap-4">
          <Input
            label="Display name"
            value={profile.draft}
            onChangeText={profile.setDraft}
            autoCapitalize="words"
            autoComplete="name"
            error={profile.fieldError}
            maxLength={120}
          />
          <Text className="text-sm text-text-muted">
            Leave it empty to use no name.
          </Text>

          {/* Inline as well as the toast: a toast is transient, and the reason a
              save failed must still be readable after it has gone (FR-025). */}
          {profile.saveError ? (
            <Text className="text-sm text-danger">{profile.saveError}</Text>
          ) : null}

          <Button
            label="Save"
            onPress={profile.save}
            disabled={!profile.canSave}
            loading={profile.isSaving}
          />

          {profile.isDirty ? (
            <Button
              label="Discard changes"
              variant="secondary"
              onPress={profile.discard}
            />
          ) : null}
        </View>
      </Card>

      {/*
        No sign-out button here. Sign-out is a drawer destination, and FR-018
        forbids the same action appearing in both the tabs and the drawer.
      */}
    </Screen>
  );
}
