interface PageHeaderProps {
  title: string;
  description?: string;
}

/** The heading of a page. It also sets the title of the browser tab. */
export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <div className="mb-6 space-y-1">
      <title>{`${title} · ewm-pulse`}</title>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {description && <p className="text-muted-foreground max-w-prose text-sm">{description}</p>}
    </div>
  );
}
