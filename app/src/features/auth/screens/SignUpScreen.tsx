import { ScrollView, Text, View } from 'react-native';

import { Button, Input } from '../../../components/ui';
import { useSignUp } from '../hooks/useSignUp';

/**
 * Presentation only. Imports exactly one feature hook plus UI components
 * (Principle I) — no axios, no query hook, no service.
 *
 * Every colour comes from a semantic token, so this is correct in both
 * appearances by construction (constitution XVI). Signed-out screens are the
 * easiest to leave light-only, which is why quickstart step 25 checks them.
 */
export function SignUpScreen() {
  const form = useSignUp();

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerClassName="gap-4 p-6"
      keyboardShouldPersistTaps="handled"
    >
      <View className="gap-1">
        <Text className="text-3xl font-semibold text-text-primary">
          Create an account
        </Text>
        <Text className="text-base text-text-secondary">
          You will be signed in straight away — there is no email to confirm.
        </Text>
      </View>

      <Input
        label="Email"
        value={form.email}
        onChangeText={form.setEmail}
        error={form.emailError}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />

      <Input
        label="Password"
        value={form.password}
        onChangeText={form.setPassword}
        error={form.passwordError}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />

      {form.formError ? (
        <Text className="text-sm text-danger">{form.formError}</Text>
      ) : null}

      <Button
        label="Create account"
        onPress={form.submit}
        loading={form.isSubmitting}
      />
    </ScrollView>
  );
}
