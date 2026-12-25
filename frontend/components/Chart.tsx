import Card from "@/components/Card";

type Point = {
  label: string;
  value: number;
};

type ChartProps = {
  title: string;
  data: Point[];
  type: "line" | "bar";
  subtitle?: string;
};

export default function Chart({ title, data, type, subtitle = "Live data" }: ChartProps) {
  const max = Math.max(...data.map((item) => item.value), 1);

  const toCoords = (index: number, value: number) => ({
    x: data.length === 1 ? 50 : (index / (data.length - 1)) * 100,
    y: 100 - (value / max) * 78 - 8,
  });

  const points = data
    .map((item, index) => {
      const { x, y } = toCoords(index, item.value);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <Card className="p-5">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-[11px] font-medium uppercase tracking-widest text-slate-400">
          {title}
        </h2>
        <span className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-400 dark:border-slate-700 dark:text-slate-500">
          {subtitle}
        </span>
      </div>

      {type === "line" ? (
        <div className="h-64">
          <svg
            className="h-[calc(100%-28px)] w-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {/* Gradient fill under line */}
            <defs>
              <linearGradient id="line-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(15 23 42)" stopOpacity="0.08" />
                <stop offset="100%" stopColor="rgb(15 23 42)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Area fill */}
            <polyline
              points={`0,100 ${points} 100,100`}
              fill="url(#line-fill)"
              stroke="none"
              className="dark:[fill:url(#line-fill-dark)]"
            />

            {/* Line */}
            <polyline
              points={points}
              fill="none"
              stroke="rgb(15 23 42)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              strokeLinecap="round"
              className="dark:stroke-white"
            />

            {/* Dots */}
            {data.map((item, index) => {
              const { x, y } = toCoords(index, item.value);
              return (
                <circle
                  key={item.label}
                  cx={x}
                  cy={y}
                  r="1.8"
                  vectorEffect="non-scaling-stroke"
                  className="fill-white stroke-slate-950 dark:fill-slate-900 dark:stroke-white"
                >
                  <title>{`${item.label}: ${item.value}`}</title>
                </circle>
              );
            })}
          </svg>

          {/* X labels */}
          <div className="mt-2 flex justify-between gap-1 text-[10px] text-slate-400">
            {data.map((item) => (
              <span key={item.label} className="truncate">
                {item.label}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="h-64">
          <svg
            className="h-[calc(100%-28px)] w-full"
            viewBox="0 0 120 100"
            preserveAspectRatio="none"
          >
            {data.map((item, index) => {
              const width = 120 / data.length - 3;
              const height = Math.max(4, (item.value / max) * 92);
              const x = index * (120 / data.length) + 1.5;
              return (
                <rect
                  key={item.label}
                  x={x}
                  y={100 - height}
                  width={width}
                  height={height}
                  rx="2.5"
                  className="fill-slate-950 transition-all duration-300 dark:fill-white"
                >
                  <title>{`${item.label}: ${item.value}`}</title>
                </rect>
              );
            })}
          </svg>

          {/* X labels */}
          <div className="mt-2 flex text-[10px] text-slate-400">
            {data.map((item) => (
              <span key={item.label} className="flex-1 truncate text-center">
                {item.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}