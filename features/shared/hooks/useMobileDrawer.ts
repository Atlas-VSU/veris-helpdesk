import { useEffect, useState } from "react";

export function useMobileDrawer(desktopQuery: string) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia(desktopQuery);
    const close = () => setOpen(false);
    window.addEventListener("popstate", close);
    desktop.addEventListener("change", close);
    return () => {
      window.removeEventListener("popstate", close);
      desktop.removeEventListener("change", close);
    };
  }, [open, desktopQuery]);

  return { open, setOpen };
}
