"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChoiceButton } from "@/components/ui/choice-button";
import type { AveragedPoint, WeekPoint } from "@/lib/progress/series";

const GREEN = "#4ade80";
const GREY = "#a3a3a3";
const AXIS = { fontSize: 14, fill: "#d4d4d4" } as const;

/** "2026-03-02" -> "02/03" */
const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function Frame({ label, children }: { label: string; children: React.ReactElement }) {
  return (
    <div role="img" aria-label={label} className="h-56 w-full" data-testid="chart">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

const domain = (values: number[]): [number, number] => {
  const low = Math.min(...values);
  const high = Math.max(...values);
  return [Math.floor(low - 1), Math.ceil(high + 1)];
};

/** Daily weight with the line of the 7-day average. */
export function WeightChart({ data }: { data: AveragedPoint[] }) {
  return (
    <Frame label="Gráfico do peso diário e da média de 7 dias">
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke="#404040" strokeDasharray="3 3" />
        <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS} minTickGap={24} />
        <YAxis domain={domain(data.flatMap((p) => [p.value, p.average]))} tick={AXIS} />
        <Tooltip
          labelFormatter={(d) => shortDate(String(d))}
          contentStyle={{ background: "#262626", border: "1px solid #525252" }}
        />
        <Line
          dataKey="value"
          name="Peso (kg)"
          stroke={GREY}
          dot={{ r: 3 }}
          strokeWidth={1.5}
          isAnimationActive={false}
        />
        <Line
          dataKey="average"
          name="Média de 7 dias (kg)"
          stroke={GREEN}
          dot={false}
          strokeWidth={3}
          isAnimationActive={false}
        />
      </LineChart>
    </Frame>
  );
}

/** Waist, one point per week. */
export function WaistChart({ data }: { data: WeekPoint[] }) {
  return (
    <Frame label="Gráfico da cintura semanal">
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke="#404040" strokeDasharray="3 3" />
        <XAxis dataKey="week" tickFormatter={shortDate} tick={AXIS} />
        <YAxis domain={domain(data.map((p) => p.value))} tick={AXIS} />
        <Tooltip
          labelFormatter={(d) => `Semana de ${shortDate(String(d))}`}
          contentStyle={{ background: "#262626", border: "1px solid #525252" }}
        />
        <Line
          dataKey="value"
          name="Cintura (cm)"
          stroke={GREEN}
          dot={{ r: 4 }}
          strokeWidth={3}
          isAnimationActive={false}
        />
      </LineChart>
    </Frame>
  );
}

export type LoadChartSeries = { slug: string; name: string; points: WeekPoint[] };

/** Heaviest load of each week for one main lift at a time. */
export function LoadChart({ series }: { series: LoadChartSeries[] }) {
  const [slug, setSlug] = useState(series[0]?.slug);
  const current = series.find((s) => s.slug === slug) ?? series[0];
  if (!current) return null;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Exercício">
        {series.map((s) => (
          <ChoiceButton
            key={s.slug}
            selected={s.slug === current.slug}
            className="min-h-12 w-auto px-3 py-1 text-base"
            onClick={() => setSlug(s.slug)}
          >
            {s.name}
          </ChoiceButton>
        ))}
      </div>
      <Frame label={`Gráfico da carga semanal: ${current.name}`}>
        <LineChart data={current.points} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#404040" strokeDasharray="3 3" />
          <XAxis dataKey="week" tickFormatter={shortDate} tick={AXIS} />
          <YAxis domain={domain(current.points.map((p) => p.value))} tick={AXIS} />
          <Tooltip
            labelFormatter={(d) => `Semana de ${shortDate(String(d))}`}
            contentStyle={{ background: "#262626", border: "1px solid #525252" }}
          />
          <Line
            dataKey="value"
            name="Maior carga (kg)"
            stroke={GREEN}
            dot={{ r: 4 }}
            strokeWidth={3}
            isAnimationActive={false}
          />
        </LineChart>
      </Frame>
    </div>
  );
}
