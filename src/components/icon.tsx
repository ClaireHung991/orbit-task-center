// Original V11 outline paths; static trusted design assets, not user HTML.
const icons: Record<string, string> = {
  home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
  inbox:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 14h6l2 3h2l2-3h6"/>',
  today:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 10h18M8 15l2 2 4-4"/>',
  upcoming:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 10h18M8 15h3M14 15h3"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 10h18"/>',
  resources: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  projects:
    '<path d="M3 6.5 12 3l9 3.5-9 3.5z"/><path d="M3 12l9 3.5 9-3.5"/><path d="M3 17.5 12 21l9-3.5"/>',
  completed: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  labels: '<path d="M4 9h16M3 15h16M10 3 7 21M17 3l-3 18"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.9l-1.7 1.7a1.7 1.7 0 0 0-1.9-.34l-1.4.6-.7 2.1h-2.4l-.7-2.1-1.4-.6a1.7 1.7 0 0 0-1.9.34l-1.7-1.7a1.7 1.7 0 0 0 .34-1.9l-.6-1.4L3.5 13v-2l2.1-.7.6-1.4a1.7 1.7 0 0 0-.34-1.9l1.7-1.7a1.7 1.7 0 0 0 1.9.34l1.4-.6.7-2.1h2.4l.7 2.1 1.4.6a1.7 1.7 0 0 0 1.9-.34l1.7 1.7a1.7 1.7 0 0 0-.34 1.9l.6 1.4 2.1.7v2l-2.1.7z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  ai: '<path d="m12 2 2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7z"/>',
  mic: '<path d="M12 15a4 4 0 0 0 4-4V7a4 4 0 1 0-8 0v4a4 4 0 0 0 4 4Z"/><path d="M19 11a7 7 0 0 1-14 0"/><path d="M12 18v4"/><path d="M9 22h6"/>',
};
export function Icon({ name }: { name: string }) {
  return (
    <svg
      className="nav-svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: icons[name] || icons.home }}
    />
  );
}
