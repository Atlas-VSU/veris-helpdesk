"use client";

import { useScrolled } from "../hooks/useScrolled";
import { cn } from "@/lib/utils";
import MobileDrawer from "./MobileDrawer";
import DesktopNavigation from "./DesktopNavigation";
import styles from "./PublicMotion.module.css";

export function ClientNavbar() {
  const scrolled = useScrolled();

  return (
    <header
      className={cn(
        styles.navbar,
        "sticky top-0 z-sticky border-b motion-safe:transition-colors",
        scrolled
          ? "border-border/60 bg-background/90 backdrop-blur-md supports-backdrop-filter:bg-background/85 lg:backdrop-blur-xl lg:supports-backdrop-filter:bg-background/75"
          : "border-transparent bg-background",
      )}
    >
      <div className="mx-auto flex h-16 w-[92%] max-w-6xl items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] lg:h-20">
        {/* Desktop navigation */}
        <DesktopNavigation />

        {/* Mobile navigation */}
        <MobileDrawer />
      </div>
    </header>
  );
}

export default ClientNavbar;
