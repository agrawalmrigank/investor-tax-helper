const PRICES = [40, 52, 46, 58, 70, 62, 55, 68, 80, 92, 84, 76, 90, 104, 98, 112, 126, 116, 130, 146]

export function MarketChart() {
  return (
    <div className="chart">
      {PRICES.slice(1).map((close, day) => {
        const open = PRICES[day]
        const height = Math.abs(close - open) * 1.5
        const marginBottom = Math.min(open, close) * 1.5
        return <i key={day} className={close > open ? 'up' : 'down'} style={{ height, marginBottom, animationDelay: `${day * 80}ms` }} />
      })}
    </div>
  )
}