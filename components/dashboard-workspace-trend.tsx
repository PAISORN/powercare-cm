export type DashboardTrendPoint = {
  key: string;
  label: string;
  first: number;
  second: number;
  details: { label: string; value: number }[];
};

export function DashboardTrend({ points, firstLabel, secondLabel }: {
  points: DashboardTrendPoint[];
  firstLabel: string;
  secondLabel: string;
}) {
  const max = Math.max(1, ...points.flatMap(({ first, second }) => [first, second]));
  const axisMax = Math.max(5, Math.ceil(max / 10) * 10);
  const axisLabels = Array.from({ length: 6 }, (_, index) => axisMax - (axisMax / 5) * index);

  return (
    <div className="dashboard-trend">
      <div className="dashboard-trend-legend">
        <span><i /> {firstLabel}</span>
        <span><i /> {secondLabel}</span>
      </div>
      <div className="dashboard-trend-chart">
        <div aria-hidden="true" className="dashboard-trend-axis">
          {axisLabels.map((label) => <span key={label}>{label}</span>)}
        </div>
        <div className="dashboard-trend-plot">
          <div aria-hidden="true" className="dashboard-trend-chart-grid">
            {axisLabels.map((label) => <span key={label} />)}
          </div>
          <div className="dashboard-trend-months">
            {points.map((point, index) => (
              <div
                aria-label={[point.label, ...point.details.map(({ label, value }) => `${label} ${value}`)].join(", ")}
                className="dashboard-trend-month"
                data-mobile-hidden={index < points.length - 3 || undefined}
                key={point.key}
                role="img"
                tabIndex={0}
              >
                <div aria-hidden="true" className="dashboard-trend-month-bars">
                  <i className="cm-monthly-bar" style={{ height: `${(point.first / axisMax) * 100}%` }} />
                  <i className="cm-monthly-bar" style={{ height: `${(point.second / axisMax) * 100}%` }} />
                </div>
                <span className="dashboard-trend-month-label">{point.label}</span>
                <div aria-hidden="true" className="dashboard-trend-tooltip">
                  <strong>{point.label}</strong>
                  {point.details.map(({ label, value }) => <span key={label}>{label}<b>{value}</b></span>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
