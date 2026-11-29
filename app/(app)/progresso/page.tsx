import { LoadChart, WaistChart, WeightChart } from "@/components/progress/charts";
import { Card, CardTitle } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import { getProgressData } from "@/server/progress-data";
import { requireUser } from "@/server/session";

export const metadata = { title: "Progresso" };

const weekLabel = (iso: string) => `Semana de ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export default async function ProgressPage() {
  const user = await requireUser();
  const { weights, waists, loads, reports } = await getProgressData(user.id);
  const last = weights.at(-1);
  const lastWaist = waists.at(-1);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Progresso</h1>

      <Card className="space-y-3" data-testid="weight-section">
        <CardTitle className="mb-0">Peso</CardTitle>
        {last ? (
          <>
            <p data-testid="weight-summary">
              Último: {formatNumber(last.value, 1)} kg · média de 7 dias:{" "}
              {formatNumber(last.average, 1)} kg
            </p>
            <WeightChart data={weights} />
          </>
        ) : (
          <p className="text-muted-foreground">
            Registre seu peso na tela Hoje para ver o gráfico.
          </p>
        )}
      </Card>

      <Card className="space-y-3" data-testid="waist-section">
        <CardTitle className="mb-0">Cintura</CardTitle>
        {lastWaist ? (
          <>
            <p data-testid="waist-summary">Última: {formatNumber(lastWaist.value, 1)} cm</p>
            <WaistChart data={waists} />
          </>
        ) : (
          <p className="text-muted-foreground">
            Meça a cintura na segunda-feira para ver o gráfico.
          </p>
        )}
      </Card>

      <Card className="space-y-3" data-testid="load-section">
        <CardTitle className="mb-0">Cargas</CardTitle>
        {loads.length > 0 ? (
          <LoadChart series={loads} />
        ) : (
          <p className="text-muted-foreground">Faça treinos para ver a evolução das cargas.</p>
        )}
      </Card>

      <section aria-label="Relatórios anteriores" className="space-y-3">
        <h2 className="text-2xl font-bold">Relatórios semanais</h2>
        {reports.length === 0 ? (
          <p className="text-muted-foreground">
            O primeiro relatório sai na primeira segunda-feira.
          </p>
        ) : (
          reports.map((report) => (
            <Card key={report.id} data-testid="past-report">
              <p className="mb-2 font-semibold">{weekLabel(report.weekStart)}</p>
              <ul className="space-y-1">
                {report.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </Card>
          ))
        )}
      </section>
    </div>
  );
}
