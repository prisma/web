import Link from "next/link";
import defaultMdxComponents from "fumadocs-ui/mdx";
import { Quotes } from "@/components/Quote";
import { Hex } from "@/components/Hex";
import type { MDXComponents } from "mdx/types";
import type { ComponentProps } from "react";
import { cn } from "@prisma-docs/ui/lib/cn";
import { ImageZoom } from "fumadocs-ui/components/image-zoom";
import * as icons from "lucide-react";
import { Mermaid } from "@/components/Mermaid";
import { Heading } from "@/components/Heading";
import {
  Accordion,
  Accordions,
  Alert,
  Button,
  CodeBlock,
  CodeBlockTabs,
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
  CodeBlockTab,
  Pre,
  Tab,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Steps,
  Step,
} from "@prisma/eclipse";
import { Youtube } from "@prisma-docs/ui/components/youtube";
import { TweetEmbedComp } from "@/components/TweetEmbed";
import { TweetColumns } from "@/components/TweetColumns";
import { Meetup, MeetupList } from "@/components/Meetup";
import { Employee } from "@/components/Employee";
import { AutoplayYoutubeEmbed } from "@/components/AutoplayYoutubeEmbed";
import { AgentPrompt } from "@/components/AgentPrompt";
import { ServerlessPostgresChooser } from "@/components/ServerlessPostgresChooser";
import { needsLightTile } from "@/lib/pictures-on-light";
import { withBlogBasePath, withBlogBasePathForImageSrc } from "@/lib/url";
// A button placed in a post (`<Button asChild variant="ink">` around a link)
// sizes to its label instead of stretching across the column, keeps clear of
// the prose link underline (`data-card` opts out, as card links do), and gets
// the room a paragraph would (client, 2026-11-25: "that button. it is
// ridiculous").
function ProseButton({ className, ...props }: ComponentProps<typeof Button>) {
  return <Button {...props} data-card="" className={cn("not-prose my-6 w-fit", className)} />;
}

/**
 * `<Image>` in a post, for a picture that needs its own size or position. A
 * plain `<img>`, since images here are not optimized and posts give no width.
 */
function PostImage({
  src,
  className,
  ...props
}: Omit<ComponentProps<"img">, "src"> & { src: string }) {
  return (
    <img
      loading="lazy"
      decoding="async"
      {...props}
      src={withBlogBasePathForImageSrc(src)}
      className={cn("post-picture", className, needsLightTile(src) && "picture-on-light")}
    />
  );
}

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  const mdxComponents = {
    ...(icons as unknown as MDXComponents),
    ...defaultMdxComponents,
    h1: (props: ComponentProps<"h2">) => <Heading as="h1" {...props} />,
    h2: (props: ComponentProps<"h2">) => <Heading as="h2" {...props} />,
    h3: (props: ComponentProps<"h2">) => <Heading as="h3" {...props} />,
    h4: (props: ComponentProps<"h2">) => <Heading as="h4" {...props} />,
    h5: (props: ComponentProps<"h2">) => <Heading as="h5" {...props} />,
    h6: (props: ComponentProps<"h2">) => <Heading as="h6" {...props} />,
    Accordion,
    Accordions,
    Button: ProseButton,
    Image: PostImage,
    Link,
    Quotes,
    Hex,
    // Fumadocs tabs for manual usage (with items prop)
    Tab,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    ...components,
    // Eclipse CodeBlock tab components - globally available for code blocks
    CodeBlockTabs,
    CodeBlockTabsList,
    CodeBlockTabsTrigger,
    CodeBlockTab,
    TweetEmbedComp,
    TweetColumns,
    Youtube,
    Meetup,
    MeetupList,
    Employee,
    AutoplayYoutubeEmbed,
    AgentPrompt,
    ServerlessPostgresChooser,
    Steps,
    Step,
    img: (props: any) => (
      <ImageZoom
        {...(props as any)}
        className={cn(props.className, needsLightTile(props.src) && "picture-on-light")}
        zoomInProps={{ className: needsLightTile(props.src) ? "picture-on-light" : undefined }}
        src={withBlogBasePathForImageSrc((props as any).src)}
      />
    ),
    video: (props: any) => (
      <video {...(props as any)} src={withBlogBasePathForImageSrc((props as any).src)} />
    ),
    Mermaid,
  };

  return {
    ...mdxComponents,
    pre: ({ ref: _ref, ...props }) => (
      <CodeBlock {...props}>
        <Pre>{props.children}</Pre>
      </CodeBlock>
    ),
    // Override Fumadocs Callout components with Eclipse Alert for alerts (:::ppg, :::error, :::success, :::warning)
    CalloutTitle: ({ children }: any) => <>{children}</>,
    CalloutDescription: ({ children }: any) => <>{children}</>,
    CalloutContainer: ({ type, children, icon, ...props }: any) => {
      const variantMap: Record<string, "ppg" | "note" | "error" | "success" | "warning"> = {
        ppg: "ppg",
        error: "error",
        success: "success",
        warning: "warning",
        info: "note",
        note: "note",
        tip: "success",
        danger: "error",
      };

      return (
        <Alert variant={variantMap[type] || "ppg"} icon={icon} {...props}>
          {children}
        </Alert>
      );
    },
  };
}
