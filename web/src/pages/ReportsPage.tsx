import { useState } from 'react';
import { ErrorMessage, Loading } from '../components/Status';
import { formatMoney, formatMonth } from '../format';
import { useReportsOverview, useRevenueReport } from '../hooks';

function Overview() {
  const overview = useReportsOverview();
  if (overview.isPending) return <Loading />;
  if (overview.isError) return <ErrorMessage error={overview.error} />;

  const figures = [
    { label: 'Open pipeline', value: formatMoney(overview.data.openPipelineCents) },
    { label: 'Weighted pipeline', value: formatMoney(overview.data.weightedPipelineCents) },
    { label: 'Open deals', value: String(overview.data.openDealCount) },
  ];
  return (
    <div className="figures">
      {figures.map((figure) => (
        <div key={figure.label} className="panel">
          <div className="muted">{figure.label}</div>
          <strong>{figure.value}</strong>
        </div>
      ))}
    </div>
  );
}

function Revenue() {
  const [year, setYear] = useState<number>();
  const revenue = useRevenueReport(year);
  if (revenue.isPending) return <Loading />;
  if (revenue.isError) return <ErrorMessage error={revenue.error} />;
  const report = revenue.data;

  return (
    <section className="panel">
      <header className="row">
        <h2 className="grow">Revenue by month</h2>
        <select
          aria-label="Year"
          value={year ?? report.year}
          onChange={(event) => setYear(Number(event.target.value))}
        >
          {report.availableYears.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </header>
      <table>
        <thead>
          <tr>
            <th>Month</th>
            <th className="num">Deals won</th>
            <th className="num">Revenue</th>
          </tr>
        </thead>
        <tbody>
          {report.months.map((row) => (
            <tr key={row.month}>
              <td>{formatMonth(row.month)}</td>
              <td className="num">{row.dealsWon}</td>
              <td className="num">{formatMoney(row.revenueCents)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th>Total</th>
            <th className="num">{report.totalDealsWon}</th>
            <th className="num">{formatMoney(report.totalRevenueCents)}</th>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}

export function ReportsPage() {
  return (
    <>
      <h1>Reports</h1>
      <Overview />
      <Revenue />
    </>
  );
}
