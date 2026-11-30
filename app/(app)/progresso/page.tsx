import { LoadChart, WaistChart, WeightChart } from "@/components/progress/charts";
import { MeasurementsSection } from "@/components/progress/measurements-section";
import { SectionCard } from "@/components/ui/section-card";
import { formatNumber } from "@/lib/format";
import { todayInSaoPaulo } from "@/lib/profile/age";
import { getProgressData } from "@/server/progress-data";
import { requireUser } from "@/server/session";
import { getWeighInState, listRecentMeasurements } from "@/server/weigh-in";

export const metadata = { title: "Progresso" };

const weekLabel = (iso: string) => `Semana de ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export default async function ProgressPage() {
  const user = await requireUser();
  const [{ weights, waists, loads, reports }, recent, weighIn] = await Promise.all([
    getProgressData(user.id),
    listRecentMeasurements(user.id),
    getWeighInState(user.id),
  ]);
  const last = weights.at(-1);
  const lastWaist = waists.at(-1);
  return (
    <div className="space-y-2">
      <h1 className="mb-2 text-3xl font-bold">Progresso</h1>

      <MeasurementsSection
        rows={recent}
        today={todayInSaoPaulo()}
        needWeight={weighIn.needWeight}
        needWaist={weighIn.needWaist}
      />

      <SectionCard
        data-testid="weight-section"
        title="Peso"
        summary={
          last ? (
            <span data-testid="weight-summary">
              Último: {formatNumber(last.value, 1)} kg · média de 7 dias:{" "}
              {formatNumber(last.average, 1)} kg
            </span>
          ) : (
            "Ainda sem registros"
          )
        }
      >
        {last ? (
          <WeightChart data={weights} />
        ) : (
          <p className="text-muted-foreground">
            Registre seu peso na tela Hoje para ver o gráfico.
          </p>
        )}
      </SectionCard>

      <SectionCard
        data-testid="waist-section"
        title="Cintura"
        summary={
          lastWaist ? (
            <span data-testid="waist-summary">Última: {formatNumber(lastWaist.value, 1)} cm</span>
          ) : (
            "Ainda sem registros"
          )
        }
      >
        {lastWaist ? (
          <WaistChart data={waists} />
        ) : (
          <p className="text-muted-foreground">
            Meça a cintura na segunda-feira para ver o gráfico.
          </p>
        )}
      </SectionCard>

      <SectionCard
        data-testid="load-section"
        title="Cargas"
        summary={
          loads.length > 0 ? `${loads.length} exercícios com carga registrada` : "Ainda sem treinos"
        }
      >
        {loads.length > 0 ? (
          <LoadChart series={loads} />
        ) : (
          <p className="text-muted-foreground">Faça treinos para ver a evolução das cargas.</p>
        )}
      </SectionCard>

      <section aria-label="Relatórios anteriores" className="space-y-2 pt-2">
        <h2 className="text-2xl font-bold">Relatórios semanais</h2>
        {reports.length === 0 ? (
          <p className="text-muted-foreground">
            O primeiro relatório sai na primeira segunda-feira.
          </p>
        ) : (
          reports.map((report) => (
            <SectionCard
              key={report.id}
              data-testid="past-report"
              title={weekLabel(report.weekStart)}
            >
              <ul className="space-y-1">
                {report.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </SectionCard>
          ))
        )}
      </section>
    </div>
  );
}
