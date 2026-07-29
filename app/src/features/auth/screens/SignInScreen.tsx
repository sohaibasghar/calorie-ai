import { ScrollView, Text, View } from 'react-native';

import { Button, Card, Input } from '../../../components/ui';
import { useSignIn } from '../hooks/useSignIn';

export function SignInScreen({
  onCreateAccount,
  onForgotPassword,
}: {
  onCreateAccount: () => void;
  onForgotPassword: () => void;
}) {
  const form = useSignIn();

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerClassName="gap-4 p-6"
      keyboardShouldPersistTaps="handled"
    >
      <Text className="text-3xl font-semibold text-text-primary">
        Welcome back
      </Text>

      <Input
        label="Email"
        value={form.email}
        onChangeText={form.setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />

      <Input
        label="Password"
        value={form.password}
        onChangeText={form.setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
      />

      {/*
        The one failure that must name a route rather than say "sign-in failed":
        this person registered with a password and chose Google, and retrying the
        same button can never work (FR-008, SC-012).
      */}
      {form.routeConflict ? (
        <Card>
          <Text className="text-base text-text-primary">
            {form.routeConflict}
          </Text>
        </Card>
      ) : null}

      {form.formError ? (
        <Text className="text-sm text-danger">{form.formError}</Text>
      ) : null}

      <Button
        label="Sign in"
        onPress={form.submit}
        loading={form.isSubmitting}
      />

      <View className="gap-3 pt-2">
        <Button
          label="Create an account"
          variant="secondary"
          onPress={onCreateAccount}
        />
        <Button
          label="Forgot your password?"
          variant="secondary"
          onPress={onForgotPassword}
        />
      </View>
    </ScrollView>
  );
}
