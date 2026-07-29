import { ScrollView, Text } from 'react-native';

import { Button, Card, Input } from '../../../components/ui';
import { useForgotPassword } from '../hooks/useForgotPassword';

export function ForgotPasswordScreen({ onBack }: { onBack: () => void }) {
  const form = useForgotPassword();

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerClassName="gap-4 p-6"
      keyboardShouldPersistTaps="handled"
    >
      <Text className="text-3xl font-semibold text-text-primary">
        Reset your password
      </Text>

      {form.sent ? (
        <Card>
          {/*
            Wording matters here. The endpoint responds identically whether or not
            the address is registered (FR-010), so this must not imply an account
            was found — "if there is an account" is doing real work.
          */}
          <Text className="text-base text-text-primary">
            If there is an account for that address, a reset link is on its way.
            The link works once and expires after 24 hours.
          </Text>
        </Card>
      ) : (
        <>
          <Text className="text-base text-text-secondary">
            Enter the address you signed up with and we will send a link.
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

          {form.formError ? (
            <Text className="text-sm text-danger">{form.formError}</Text>
          ) : null}

          <Button
            label="Send reset link"
            onPress={form.submit}
            loading={form.isSubmitting}
          />
        </>
      )}

      <Button label="Back to sign in" variant="secondary" onPress={onBack} />
    </ScrollView>
  );
}
