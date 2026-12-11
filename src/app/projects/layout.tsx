import { AppHeader } from "@/components/AppHeader";

export default function ProjectsLayout({ children }: LayoutProps<"/projects">) {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8 sm:py-10">{children}</main>
    </>
  );
}
