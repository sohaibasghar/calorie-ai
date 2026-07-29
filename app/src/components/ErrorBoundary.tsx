import { Component, type ErrorInfo, type PropsWithChildren } from 'react';
import { Text, View } from 'react-native';

import { Button } from './ui';

type State = { error: Error | null };

/**
 * The recovery screen itself, separated from the boundary that decides when to
 * show it.
 *
 * Split out so it can be rendered without throwing. Triggering a real render
 * failure to look at this screen brings up the dev LogBox overlay, which covers
 * the very thing being checked — so in development the fallback was effectively
 * unviewable. It is also the only part worth reusing if another surface ever needs
 * the same treatment.
 */
export function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-surface p-6">
      <Text className="text-2xl font-semibold text-text-primary">
        Something went wrong
      </Text>
      <Text className="text-center text-base text-text-secondary">
        The screen could not be displayed. Nothing you logged has been lost.
      </Text>
      <Button label="Try again" onPress={onRetry} />
    </View>
  );
}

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

    return <ErrorFallback onRetry={() => this.setState({ error: null })} />;
  }
}
