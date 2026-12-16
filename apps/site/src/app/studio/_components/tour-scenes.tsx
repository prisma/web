"use client";

// The feature tour's six stops: Studio rebuilt in HTML (studio-ui.tsx), each
// drawn at Studio's native panel size and scaled to its frame.
import { cn } from "@/lib/utils";

import { StudioFrame, TOUR_SCENES } from "./studio-ui";

export type TourScene = keyof typeof TOUR_SCENES;

/** One tour stop's scene, filling its frame. With `height`, that many px of
 *  the panel fill the frame's height and the panel widens to its width. */
export function TourSceneView({ scene, height }: { scene: TourScene; height?: number }) {
  const Scene = TOUR_SCENES[scene];
  return (
    // On the wide stage the panel is exactly the stage's height and stands
    // on the section's hairline: square bottom corners, and the hairline
    // stands in for its bottom border.
    <StudioFrame
      className={cn(
        "absolute inset-0",
        height !== undefined &&
          "[&_.studio-panel]:!h-full [&_.studio-panel]:rounded-b-none [&_.studio-panel]:border-b-0",
      )}
      height={height}
    >
      <Scene />
    </StudioFrame>
  );
}
