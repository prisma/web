"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTreeContext } from "@fumadocs/base-ui/contexts/tree";
import { useRef, type KeyboardEvent } from "react";

import {
  getCliVersionFromPathname,
  getGettingStartedVersionFromPathname,
  getGuidesVersionFromPathname,
  getOrmVersionFromPathname,
  getVersionLabel,
  getVersionSwitchPathname,
  isCliVersionPathname,
  isGettingStartedVersionPathname,
  isGuidesVersionPathname,
  LATEST_VERSION,
  type Version,
} from "@/lib/version";

export function VersionSwitcher({
  versions,
  availablePathnames,
}: {
  versions: Version[];
  availablePathnames?: string[];
}) {
  const pathname = usePathname() as string;
  const router = useRouter();
  const { root } = useTreeContext();
  const groupRef = useRef<HTMLDivElement>(null);
  // The version a click or arrow key has asked for while the route is still
  // changing, and the page it was asked from. It lapses once the page changes.
  const pendingRef = useRef<{ version: Version; from: string } | null>(null);
  // A page from another section shown inside ORM (ORM's menu links the
  // Guides upgrade guides): it keeps ORM's toggle, on Latest, so the sidebar
  // does not change under the reader. Switching version opens that version's
  // ORM docs.
  const shownInOrm = root.name === "ORM" && getOrmVersionFromPathname(pathname) === null;

  const isGettingStartedVersion = !shownInOrm && isGettingStartedVersionPathname(pathname);
  const isCliVersion = !shownInOrm && isCliVersionPathname(pathname);
  const isGuidesVersion = !shownInOrm && isGuidesVersionPathname(pathname);

  const detectedVersion = shownInOrm
    ? LATEST_VERSION
    : (getGettingStartedVersionFromPathname(pathname) ??
      getCliVersionFromPathname(pathname) ??
      getGuidesVersionFromPathname(pathname) ??
      getOrmVersionFromPathname(pathname));
  const currentVersion = detectedVersion ?? null;
  // Getting Started, Guides, and the CLI exist only for Latest (Prisma 8) and
  // v7; the ORM section lists every version, including v6.
  const visibleVersions =
    isGettingStartedVersion || isGuidesVersion || isCliVersion
      ? versions.filter((version) => version === LATEST_VERSION || version === "v7")
      : versions;
  const label = isGettingStartedVersion
    ? "Docs version"
    : isCliVersion
      ? "CLI version"
      : isGuidesVersion
        ? "Guides version"
        : "ORM version";

  if (!currentVersion || !visibleVersions.includes(currentVersion)) {
    return null;
  }

  const pending = pendingRef.current?.from === pathname ? pendingRef.current.version : null;

  const handleVersionChange = (newVersion: Version) => {
    if (newVersion === (pending ?? currentVersion)) return;

    if (newVersion === currentVersion) {
      // Back to the version this page is on before the switch finished:
      // navigating to the page itself supersedes the pending switch.
      pendingRef.current = null;
      router.push(pathname);
      return;
    }

    pendingRef.current = { version: newVersion, from: pathname };
    router.push(
      getVersionSwitchPathname(shownInOrm ? "/orm" : pathname, newVersion, availablePathnames),
    );
  };

  // Arrow keys move between versions, as in any radio group; the focused
  // version is the only one in the tab order.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    // Step from the focused version, not the page's: a second press before
    // the route changes keeps moving instead of landing on the same one.
    const focused = (event.target as HTMLElement).closest<HTMLElement>("[data-version]")?.dataset
      .version as Version | undefined;
    const from = focused && visibleVersions.includes(focused) ? focused : currentVersion;
    const index = visibleVersions.indexOf(from);
    const next = visibleVersions[(index + step + visibleVersions.length) % visibleVersions.length];
    groupRef.current?.querySelector<HTMLButtonElement>(`[data-version="${next}"]`)?.focus();
    handleVersionChange(next);
  };

  return (
    // Eclipse's Toggle group (global.css, `.eclipse-toggle-group`): every
    // version visible, one click to switch, the current one pressed.
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="eclipse-toggle-group"
    >
      {visibleVersions.map((version) => {
        const checked = version === currentVersion;
        return (
          <button
            key={version}
            type="button"
            role="radio"
            aria-checked={checked}
            data-version={version}
            tabIndex={checked ? 0 : -1}
            onClick={() => handleVersionChange(version)}
          >
            {getVersionLabel(version)}
          </button>
        );
      })}
    </div>
  );
}
