import type { ReactNode } from "react";

type ReviewStudioLayoutProps = {
  header?: ReactNode;
  main: ReactNode;
  vnPanel: ReactNode;
  className?: string;
};

export function ReviewStudioLayout({
  header,
  main,
  vnPanel,
  className = "",
}: ReviewStudioLayoutProps) {
  return (
    <div className={`flex min-h-screen flex-col bg-[var(--vn-bg)] ${className}`}>
      {header}
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 lg:flex-row lg:gap-6 lg:p-6">
        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:max-w-[55%]">{main}</div>
        <div className="flex min-w-0 flex-1 flex-col lg:min-w-[380px]">{vnPanel}</div>
      </div>
    </div>
  );
}
