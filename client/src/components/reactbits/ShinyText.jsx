export default function ShinyText({ children, className = '' }) {
  return (
    <span className={`aab-shiny-text inline-block ${className}`}>
      {children}
    </span>
  );
}
