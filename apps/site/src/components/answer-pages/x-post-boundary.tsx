"use client";
import { Component, type ReactNode } from "react";

// The guides' copy of apps/blog/src/components/TweetBoundary.tsx: one degraded
// state for an X post that cannot be fetched or rendered, and an error boundary
// so a payload react-tweet chokes on breaks only that embed, not the page.

export function XPostFallbackLink({ id }: { id: string }) {
  return (
    <a
      href={`https://x.com/i/status/${id}`}
      target="_blank"
      rel="noopener noreferrer"
      className="block w-full rounded-square-high border border-stroke-neutral bg-paper p-6 text-center text-sm text-foreground-neutral-weak no-underline transition-colors duration-300 hover:border-stroke-neutral-strong hover:text-foreground-neutral motion-reduce:transition-none"
    >
      View this post on X →
    </a>
  );
}

export class XPostBoundary extends Component<
  { id: string; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return <XPostFallbackLink id={this.props.id} />;
    return this.props.children;
  }
}
