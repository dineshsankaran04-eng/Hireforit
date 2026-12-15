/** The feed, with image details opening in a modal slot over it (docs/ARCHITECTURE.md). */
export default function ExploreLayout({ children, modal }: LayoutProps<"/explore">) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
