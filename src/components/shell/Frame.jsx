export function Frame({ children }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-app md:max-w-2xl lg:max-w-2xl flex-col bg-page shadow-xl">
      {children}
    </div>
  );
}
