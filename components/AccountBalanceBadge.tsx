interface AccountBalanceBadgeProps {
  balance: number | null;
  error: string | null;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function AccountBalanceBadge({
  balance,
  error,
  isRefreshing,
  onRefresh,
}: AccountBalanceBadgeProps) {
  const label =
    typeof balance === "number"
      ? `${balance.toLocaleString()} credits`
      : error
        ? "Unavailable"
        : "Loading...";

  return (
    <div className="balance-badge">
      <div>
        <span className="metric-label">Account balance</span>
        <strong>{label}</strong>
      </div>
      <button
        className="ghost-button"
        disabled={isRefreshing}
        onClick={onRefresh}
        type="button"
      >
        {isRefreshing ? "Refreshing..." : "Refresh"}
      </button>
    </div>
  );
}
