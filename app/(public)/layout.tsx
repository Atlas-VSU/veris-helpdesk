import { ClientNavbar, Footer, LandingBackdrop } from "@/features/shared";
import styles from "@/features/shared/components/PublicMotion.module.css";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <ClientNavbar />
      <div className={`relative isolate flex flex-1 flex-col overflow-clip ${styles.routeContent}`}>
        <LandingBackdrop />
        {children}
      </div>
      <Footer />
    </>
  );
}
