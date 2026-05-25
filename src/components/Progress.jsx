export default function Progress({ text, percentage }) {
  percentage = percentage ?? 0;
  return (
    <div className="progress-container">
      <div className="progress-bar" style={{ width: `${percentage}%` }}>
        <span className="progress-text">
          {text} ({`${percentage.toFixed(2)}%`})
        </span>
      </div>
    </div>
  );
}
