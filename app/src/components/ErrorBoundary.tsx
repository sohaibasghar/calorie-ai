import { Component, type ErrorInfo, type PropsWithChildren } from 'react';
import { Text, View } from 'react-native';

import { Button } from './ui';

type State = { error: Error | null };

/**
 * Presents a recoverable screen for an unanticipated failure, rather than a blank
 * screen or a termination (FR-026).
 *
 * "Recoverable" is the point: the reset below clears the error and re-renders the
 * tree, so a transient render failure does not require force-quitting the app.
 * A class component because there is still no hook equivalent for
 * componentDidCatch.
 */
export class ErrorBoundary extends Component<PropsWithChildren, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Console only: there is no crash reporter in this release (spec
    // Assumptions), and inventing one here would be scope creep. The message is
    // deliberately not shown to the person — it is written for us.
    console.error('Unhandled render error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <View className="flex-1 items-center justify-center gap-4 bg-surface p-6">
        <Text className="text-2xl font-semibold text-text-primary">
          Something went wrong
        </Text>
        <Text className="text-center text-base text-text-secondary">
          The screen could not be displayed. Nothing you logged has been lost.
        </Text>
        <Button
          label="Try again"
          onPress={() => this.setState({ error: null })}
        />
      </View>
    );
  }
}
