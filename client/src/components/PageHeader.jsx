/**
 * Page title with an optional subtitle and actions on the right.
 * @module components/PageHeader
 */

/**
 * @param {{title: string, subtitle: string, children: React.ReactNode}} props - Header content.
 * @returns {JSX.Element} Header.
 */
export default function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}
