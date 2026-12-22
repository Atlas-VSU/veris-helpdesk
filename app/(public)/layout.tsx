import { ClientNavbar, Footer, LandingBackdrop } from "@/features/shared";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <ClientNavbar />
      <div className="relative isolate flex flex-1 flex-col overflow-clip">
        <LandingBackdrop />
        {children}
      </div>
      <Footer />
    </>
  );
}
