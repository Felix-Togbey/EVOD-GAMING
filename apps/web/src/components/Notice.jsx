export default function Notice({ message, type = 'info' }) {
  if (!message) return null;
  return <p className={`notice notice-${type}`} role="status">{message}</p>;
}
